"""
Forecasting Agent.

Predicts pharmaceutical demand using multiple ML models:
- Facebook Prophet (time-series decomposition)
- TensorFlow LSTM (deep learning sequence model)
- Moving Average (baseline)

This agent is the first in the LangGraph pipeline and provides
demand predictions that feed into inventory and route optimization.
"""

from typing import Dict, Any, List

from services.forecast_service import (
    forecast_prophet,
    forecast_lstm,
    forecast_moving_average,
)
from utils.logger import get_logger

logger = get_logger(__name__)


class ForecastingAgent:
    """
    AI Agent for pharmaceutical demand forecasting.

    Orchestrates multiple forecasting models and selects
    the best performing model based on evaluation metrics.
    """

    def __init__(self) -> None:
        """Initialize the Forecasting Agent."""
        self.name = "Forecasting Agent"
        self.supported_models = ["prophet", "lstm", "moving_average"]
        logger.info(f"{self.name} initialized")

    async def run(
        self,
        medicine_id: str,
        branch_id: str,
        horizon: int = 30,
        models: List[str] | None = None,
    ) -> Dict[str, Any]:
        """
        Execute demand forecasting for a medicine-branch combination.

        Args:
            medicine_id: Medicine identifier.
            branch_id: Branch identifier.
            horizon: Forecast horizon in days.
            models: List of model names to use.

        Returns:
            Dictionary containing forecasts from all models,
            metrics, and best model recommendation.
        """
        logger.info(
            f"{self.name}: Forecasting {medicine_id} at {branch_id}, "
            f"horizon={horizon} days"
        )

        if models is None:
            models = self.supported_models

        results: List[Dict[str, Any]] = []

        for model_name in models:
            try:
                if model_name == "prophet":
                    result = await forecast_prophet(medicine_id, branch_id, horizon)
                elif model_name == "lstm":
                    result = await forecast_lstm(medicine_id, branch_id, horizon)
                elif model_name == "moving_average":
                    result = await forecast_moving_average(medicine_id, branch_id, horizon)
                else:
                    logger.warning(f"Unknown model: {model_name}, skipping")
                    continue

                results.append(result)
                logger.info(
                    f"{self.name}: {model_name} completed - "
                    f"MAPE: {result['metrics']['mape']}%"
                )
            except Exception as e:
                logger.error(f"{self.name}: {model_name} failed - {e}")
                results.append({
                    "model": model_name,
                    "forecasts": [],
                    "metrics": {"mape": 999, "rmse": 999, "mae": 999},
                })

        # Select best model
        best_model = min(results, key=lambda r: r["metrics"]["mape"])

        output = {
            "medicine_id": medicine_id,
            "branch_id": branch_id,
            "horizon": horizon,
            "results": results,
            "best_model": best_model["model"],
            "best_mape": best_model["metrics"]["mape"],
        }

        logger.info(
            f"{self.name}: Best model = {best_model['model']} "
            f"(MAPE: {best_model['metrics']['mape']}%)"
        )

        return output

    async def batch_forecast(
        self,
        medicine_ids: List[str],
        branch_ids: List[str],
        horizon: int = 30,
    ) -> List[Dict[str, Any]]:
        """
        Run forecasting for multiple medicine-branch combinations.

        Args:
            medicine_ids: List of medicine IDs.
            branch_ids: List of branch IDs.
            horizon: Forecast horizon in days.

        Returns:
            List of forecast results.
        """
        logger.info(
            f"{self.name}: Batch forecast for {len(medicine_ids)} medicines "
            f"x {len(branch_ids)} branches"
        )

        all_results: List[Dict[str, Any]] = []
        for med_id in medicine_ids:
            for branch_id in branch_ids:
                result = await self.run(med_id, branch_id, horizon)
                all_results.append(result)

        return all_results