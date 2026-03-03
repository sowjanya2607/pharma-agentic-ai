"""
Inventory Matching Agent.

Detects overstock and understock across pharmacy branches,
predicts stockout risks, and recommends inventory transfers.

Uses GPT-4o-mini for generating natural language explanations
of transfer recommendations.
"""

from typing import Dict, Any, List, Optional

from services.inventory_service import (
    get_inventory_levels,
    generate_transfer_recommendations,
    get_inventory_summary,
)
from utils.logger import get_logger
from config.settings import settings

logger = get_logger(__name__)


class InventoryMatchingAgent:
    """
    AI Agent for inventory matching and balancing.

    Analyzes inventory levels across all branches, detects
    imbalances, and generates transfer recommendations.
    """

    def __init__(self) -> None:
        """Initialize the Inventory Matching Agent."""
        self.name = "Inventory Matching Agent"
        logger.info(f"{self.name} initialized")

    async def run(
        self,
        medicine_ids: Optional[List[str]] = None,
        branch_ids: Optional[List[str]] = None,
        forecast_data: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Execute inventory analysis and matching.

        Args:
            medicine_ids: Optional filter for specific medicines.
            branch_ids: Optional filter for specific branches.
            forecast_data: Optional forecast data from Forecasting Agent.

        Returns:
            Dictionary containing inventory levels, transfer
            recommendations, and summary statistics.
        """
        logger.info(f"{self.name}: Analyzing inventory levels...")

        # Get current inventory status
        inventory_levels = await get_inventory_levels(medicine_ids, branch_ids)

        # Generate transfer recommendations
        transfers = await generate_transfer_recommendations(inventory_levels)

        # Enhance recommendations with AI explanations if available
        if settings.OPENAI_API_KEY:
            transfers = await self._enhance_with_ai(transfers, forecast_data)

        # Generate summary
        summary = await get_inventory_summary(inventory_levels)

        output = {
            "inventory_levels": inventory_levels,
            "transfer_recommendations": transfers,
            "summary": summary,
            "total_items_analyzed": len(inventory_levels),
            "critical_count": summary.get("critical", 0),
            "transfers_recommended": len(transfers),
        }

        logger.info(
            f"{self.name}: Analyzed {len(inventory_levels)} items, "
            f"generated {len(transfers)} transfer recommendations, "
            f"{summary.get('critical', 0)} critical items found"
        )

        return output

    async def _enhance_with_ai(
        self,
        transfers: List[Dict[str, Any]],
        forecast_data: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Enhance transfer recommendations with GPT-4o-mini explanations.

        Args:
            transfers: Raw transfer recommendations.
            forecast_data: Optional forecast context.

        Returns:
            Enhanced transfer recommendations with AI-generated reasons.
        """
        try:
            from openai import AsyncOpenAI

            client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

            for transfer in transfers:
                prompt = (
                    f"You are a pharmaceutical supply chain expert. "
                    f"Explain why transferring {transfer['quantity']} units of "
                    f"{transfer['medicine_name']} from {transfer['from_branch']} "
                    f"to {transfer['to_branch']} is recommended. "
                    f"Current reason: {transfer['reason']}. "
                    f"Keep the explanation concise (2-3 sentences) and professional."
                )

                response = await client.chat.completions.create(
                    model=settings.OPENAI_MODEL,
                    messages=[{"role": "user", "content": prompt}],
                    max_tokens=150,
                    temperature=0.3,
                )

                if response.choices:
                    transfer["ai_explanation"] = response.choices[0].message.content
                    logger.debug(f"AI explanation generated for transfer {transfer['id']}")

        except ImportError:
            logger.warning("OpenAI package not installed, skipping AI enhancement")
        except Exception as e:
            logger.warning(f"AI enhancement failed: {e}")

        return transfers

    async def detect_anomalies(
        self, inventory_levels: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Detect inventory anomalies beyond simple threshold checks.

        Args:
            inventory_levels: Current inventory data.

        Returns:
            List of detected anomalies.
        """
        anomalies: List[Dict[str, Any]] = []

        for item in inventory_levels:
            # Rapid depletion check
            if item.get("days_until_stockout") and item["days_until_stockout"] < 3:
                anomalies.append({
                    "type": "rapid_depletion",
                    "severity": "critical",
                    "medicine": item["medicine_name"],
                    "branch": item["branch_name"],
                    "details": f"Only {item['days_until_stockout']} days of stock remaining",
                })

            # Extreme overstock
            if item["current_stock"] > item["optimal_stock"] * 2:
                anomalies.append({
                    "type": "extreme_overstock",
                    "severity": "warning",
                    "medicine": item["medicine_name"],
                    "branch": item["branch_name"],
                    "details": f"Stock at {round(item['current_stock'] / item['optimal_stock'] * 100)}% of optimal",
                })

        logger.info(f"{self.name}: Detected {len(anomalies)} anomalies")
        return anomalies