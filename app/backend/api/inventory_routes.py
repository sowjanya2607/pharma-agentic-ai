"""
Inventory API routes.

Provides REST endpoints for inventory analysis, overstock/understock
detection, and transfer recommendation generation.
"""

from datetime import datetime
from typing import List

from fastapi import APIRouter, HTTPException

from models.api_models import (
    InventoryMatchRequest,
    InventoryMatchResponse,
    InventoryLevelItem,
    TransferRecommendation,
    InventoryStatus,
    TransferPriority,
)
from agents.inventory_matching_agent import InventoryMatchingAgent
from utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.post("/match", response_model=InventoryMatchResponse)
async def match_inventory(request: InventoryMatchRequest) -> InventoryMatchResponse:
    """
    Analyze inventory levels and generate transfer recommendations.

    Args:
        request: Inventory match request with optional filters.

    Returns:
        InventoryMatchResponse with levels, transfers, and summary.

    Raises:
        HTTPException: If inventory analysis fails.
    """
    logger.info(
        f"Inventory match request: medicines={request.medicine_ids}, "
        f"branches={request.branch_ids}"
    )

    try:
        agent = InventoryMatchingAgent()
        result = await agent.run(
            medicine_ids=request.medicine_ids,
            branch_ids=request.branch_ids,
        )

        # Convert inventory levels
        levels: List[InventoryLevelItem] = []
        for item in result.get("inventory_levels", []):
            levels.append(
                InventoryLevelItem(
                    medicine_id=item["medicine_id"],
                    medicine_name=item["medicine_name"],
                    branch_id=item["branch_id"],
                    branch_name=item["branch_name"],
                    current_stock=item["current_stock"],
                    optimal_stock=item["optimal_stock"],
                    status=InventoryStatus(item["status"]),
                    stockout_risk=item["stockout_risk"],
                    days_until_stockout=item.get("days_until_stockout"),
                )
            )

        # Convert transfers
        transfers: List[TransferRecommendation] = []
        if request.include_transfers:
            for t in result.get("transfer_recommendations", []):
                transfers.append(
                    TransferRecommendation(
                        id=t["id"],
                        medicine_name=t["medicine_name"],
                        from_branch=t["from_branch"],
                        to_branch=t["to_branch"],
                        quantity=t["quantity"],
                        priority=TransferPriority(t["priority"]),
                        reason=t.get("ai_explanation", t["reason"]),
                        estimated_savings=t["estimated_savings"],
                    )
                )

        response = InventoryMatchResponse(
            inventory_levels=levels,
            transfer_recommendations=transfers,
            summary=result.get("summary", {}),
            generated_at=datetime.utcnow(),
        )

        logger.info(
            f"Inventory match completed: {len(levels)} items, "
            f"{len(transfers)} transfers"
        )
        return response

    except Exception as e:
        logger.error(f"Inventory match failed: {e}")
        raise HTTPException(status_code=500, detail=f"Inventory analysis failed: {str(e)}")