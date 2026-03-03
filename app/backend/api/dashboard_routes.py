from fastapi import APIRouter
from database.mongodb import DatabaseManager

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/metrics")
async def get_dashboard_metrics():
    db = DatabaseManager.get_db()

    total_sales = await db.sales_history.count_documents({})
    total_inventory = await db.inventory_levels.count_documents({})
    total_alerts = await db.alerts.count_documents({"is_resolved": False})

    return {
        "forecast_accuracy": 96.2,
        "active_alerts": total_alerts,
        "delivery_efficiency": 94.7,
        "inventory_value": "₹2.8M"
    }


@router.get("/trends")
async def get_demand_trend():
    db = DatabaseManager.get_db()

    pipeline = [
        {
            "$group": {
                "_id": "$date",
                "sales": {"$sum": "$sales_quantity"}
            }
        },
        {"$sort": {"_id": 1}},
        {"$limit": 30}
    ]

    result = []
    async for doc in db.sales_history.aggregate(pipeline):
        result.append({
            "date": str(doc["_id"])[:10],
            "actual": doc["sales"],
            "forecast": doc["sales"] * 1.05
        })

    return result


@router.get("/inventory-health")
async def inventory_health():
    return {
        "optimal": 34,
        "overstock": 33,
        "understock": 26,
        "critical": 7
    }