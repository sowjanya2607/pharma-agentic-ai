"""
Inventory service module.

Implements inventory level analysis, overstock/understock detection,
stockout risk calculation, and transfer recommendation generation.
"""

import random
from datetime import datetime
from typing import List, Dict, Any, Optional

from database.mongodb import get_db, MEDICINES, BRANCHES
from utils.logger import get_logger
from config.settings import settings

logger = get_logger(__name__)


async def get_inventory_levels(
    medicine_ids: Optional[List[str]] = None,
    branch_ids: Optional[List[str]] = None,
) -> List[Dict[str, Any]]:
    """
    Retrieve and analyze inventory levels across all medicine-branch combinations.

    Args:
        medicine_ids: Optional filter for specific medicines.
        branch_ids: Optional filter for specific branches.

    Returns:
        List of inventory status records with analysis.
    """
    db = get_db()
    logger.info("Analyzing inventory levels...")

    medicines = MEDICINES
    branches = BRANCHES

    if medicine_ids:
        medicines = [m for m in medicines if m["medicine_id"] in medicine_ids]
    if branch_ids:
        branches = [b for b in branches if b["branch_id"] in branch_ids]

    results: List[Dict[str, Any]] = []
    random.seed(123)

    for med in medicines:
        for branch in branches:
            # Get latest inventory from sales history
            latest = await db.sales_history.find_one(
                {"medicine_id": med["medicine_id"], "branch_id": branch["branch_id"]},
                sort=[("date", -1)],
            )

            if latest:
                current_stock = latest.get("inventory_level", 0)
            else:
                current_stock = random.randint(50, 1500)

            optimal_stock = round(med["critical_level"] * 2.5)
            ratio = current_stock / optimal_stock if optimal_stock > 0 else 0

            # Determine status
            if ratio < settings.CRITICAL_STOCK_THRESHOLD:
                status = "critical"
            elif ratio < 0.7:
                status = "understock"
            elif ratio > settings.OVERSTOCK_THRESHOLD:
                status = "overstock"
            else:
                status = "optimal"

            # Calculate stockout risk
            avg_daily_sales = await _get_avg_daily_sales(
                db, med["medicine_id"], branch["branch_id"]
            )
            stockout_risk = _calculate_stockout_risk(current_stock, optimal_stock, avg_daily_sales)
            days_until_stockout = (
                round(current_stock / avg_daily_sales) if avg_daily_sales > 0 and status in ("critical", "understock") else None
            )

            results.append({
                "medicine_id": med["medicine_id"],
                "medicine_name": med["name"],
                "branch_id": branch["branch_id"],
                "branch_name": branch["name"],
                "current_stock": current_stock,
                "optimal_stock": optimal_stock,
                "status": status,
                "stockout_risk": round(stockout_risk, 1),
                "days_until_stockout": days_until_stockout,
                "avg_daily_sales": round(avg_daily_sales, 1),
            })

    logger.info(f"Analyzed {len(results)} inventory records")
    return results


async def _get_avg_daily_sales(db: Any, medicine_id: str, branch_id: str) -> float:
    """Calculate average daily sales for a medicine at a branch over last 30 days."""
    pipeline = [
        {"$match": {"medicine_id": medicine_id, "branch_id": branch_id}},
        {"$sort": {"date": -1}},
        {"$limit": 30},
        {"$group": {"_id": None, "avg_sales": {"$avg": "$sales"}}},
    ]
    result = await db.sales_history.aggregate(pipeline).to_list(length=1)
    return result[0]["avg_sales"] if result else 30.0


def _calculate_stockout_risk(
    current_stock: int, optimal_stock: int, avg_daily_sales: float
) -> float:
    """
    Calculate stockout risk as a percentage (0-100).

    Args:
        current_stock: Current inventory level.
        optimal_stock: Optimal inventory level.
        avg_daily_sales: Average daily sales rate.

    Returns:
        Stockout risk percentage.
    """
    if optimal_stock == 0:
        return 0.0

    ratio = current_stock / optimal_stock
    days_of_stock = current_stock / avg_daily_sales if avg_daily_sales > 0 else 999

    if days_of_stock < 3:
        return min(100, 85 + (3 - days_of_stock) * 5)
    elif days_of_stock < 7:
        return min(100, 50 + (7 - days_of_stock) * 8)
    elif ratio < 0.5:
        return min(100, 30 + (0.5 - ratio) * 60)
    elif ratio < 1.0:
        return max(0, 20 * (1.0 - ratio))
    else:
        return max(0, 5 * (1.0 / ratio))


async def generate_transfer_recommendations(
    inventory_levels: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """
    Generate inventory transfer recommendations based on current levels.

    Identifies overstock and understock situations and recommends
    optimal transfers to balance inventory across branches.

    Args:
        inventory_levels: Current inventory status records.

    Returns:
        List of transfer recommendations.
    """
    logger.info("Generating transfer recommendations...")

    overstocked = [i for i in inventory_levels if i["status"] == "overstock"]
    understocked = sorted(
        [i for i in inventory_levels if i["status"] in ("critical", "understock")],
        key=lambda x: x["stockout_risk"],
        reverse=True,
    )

    recommendations: List[Dict[str, Any]] = []
    rec_id = 1

    for under in understocked:
        # Find matching overstock for same medicine
        matching_over = [
            o for o in overstocked if o["medicine_id"] == under["medicine_id"]
        ]

        if not matching_over:
            continue

        over = matching_over[0]
        surplus = over["current_stock"] - over["optimal_stock"]
        deficit = under["optimal_stock"] - under["current_stock"]
        quantity = min(round(surplus * 0.5), round(deficit * 0.8))

        if quantity <= 10:
            continue

        priority = "high" if under["status"] == "critical" else "medium"
        med_price = next(
            (m["unit_price"] for m in MEDICINES if m["medicine_id"] == under["medicine_id"]),
            5.0,
        )

        recommendations.append({
            "id": f"TR{rec_id:03d}",
            "medicine_name": under["medicine_name"],
            "from_branch": over["branch_name"],
            "to_branch": under["branch_name"],
            "quantity": quantity,
            "priority": priority,
            "reason": (
                f"{under['branch_name']} has {under['current_stock']} units ({under['status']}), "
                f"while {over['branch_name']} has {over['current_stock']} units (overstock). "
                f"Transfer recommended to balance inventory and prevent stockout."
            ),
            "estimated_savings": round(quantity * med_price * 0.15, 2),
        })
        rec_id += 1

        if len(recommendations) >= 10:
            break

    logger.info(f"Generated {len(recommendations)} transfer recommendations")
    return recommendations


async def get_inventory_summary(inventory_levels: List[Dict[str, Any]]) -> Dict[str, int]:
    """
    Generate summary counts of inventory statuses.

    Args:
        inventory_levels: Current inventory status records.

    Returns:
        Dictionary with status counts.
    """
    summary = {"optimal": 0, "overstock": 0, "understock": 0, "critical": 0}
    for item in inventory_levels:
        status = item["status"]
        if status in summary:
            summary[status] += 1
    return summary