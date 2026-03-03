"""
Forecast API routes.

Provides REST endpoints for pharmaceutical demand forecasting
using multiple ML models (Prophet, LSTM, Moving Average).
"""

from datetime import datetime
from typing import List

from fastapi import APIRouter, HTTPException

from models.api_models import (
    ForecastRequest,
    ForecastResponse,
    ModelForecastResult,
    ForecastPoint,
    ForecastMetrics,
)
from agents.forecasting_agent import ForecastingAgent
from utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/forecast", tags=["Forecasting"])


@router.post("/predict", response_model=ForecastResponse)
async def predict_demand(request: ForecastRequest) -> ForecastResponse:
    """
    Generate demand forecasts using multiple ML models.

    Args:
        request: Forecast request with medicine_id, branch_id, horizon, and models.

    Returns:
        ForecastResponse with predictions from all requested models.

    Raises:
        HTTPException: If forecasting fails.
    """
    logger.info(
        f"Forecast request: medicine={request.medicine_id}, "
        f"branch={request.branch_id}, horizon={request.horizon}"
    )

    try:
        agent = ForecastingAgent()
        model_names = [m.value for m in request.models]

        result = await agent.run(
            medicine_id=request.medicine_id,
            branch_id=request.branch_id,
            horizon=request.horizon,
            models=model_names,
        )

        # Convert to response model
        model_results: List[ModelForecastResult] = []
        for r in result.get("results", []):
            forecasts = [
                ForecastPoint(
                    date=f["date"],
                    predicted=f["predicted"],
                    lower=f["lower"],
                    upper=f["upper"],
                    actual=f.get("actual"),
                )
                for f in r.get("forecasts", [])
            ]
            metrics = ForecastMetrics(**r.get("metrics", {"mape": 0, "rmse": 0, "mae": 0}))
            model_results.append(
                ModelForecastResult(model=r["model"], forecasts=forecasts, metrics=metrics)
            )

        response = ForecastResponse(
            medicine_id=request.medicine_id,
            branch_id=request.branch_id,
            horizon=request.horizon,
            results=model_results,
            best_model=result.get("best_model", "N/A"),
            generated_at=datetime.utcnow(),
        )

        logger.info(f"Forecast completed: best_model={response.best_model}")
        return response

    except Exception as e:
        logger.error(f"Forecast failed: {e}")
        raise HTTPException(status_code=500, detail=f"Forecasting failed: {str(e)}")