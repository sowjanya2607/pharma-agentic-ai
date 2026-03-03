"""
Workflow API routes.

Provides REST endpoint for executing the full multi-agent
LangGraph workflow pipeline.
"""

from datetime import datetime

from fastapi import APIRouter, HTTPException

from models.api_models import WorkflowExecuteRequest, WorkflowExecuteResponse
from workflows.langgraph_workflow import execute_workflow
from utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/workflow", tags=["Workflow"])


@router.post("/execute", response_model=WorkflowExecuteResponse)
async def run_workflow(request: WorkflowExecuteRequest) -> WorkflowExecuteResponse:
    """
    Execute the full multi-agent optimization workflow.

    Pipeline: Forecasting → Inventory Matching → Route Optimization → Monitoring.

    Args:
        request: Workflow execution request with parameters.

    Returns:
        WorkflowExecuteResponse with results from all agents.

    Raises:
        HTTPException: If workflow execution fails.
    """
    logger.info(
        f"Workflow execution request: medicines={request.medicine_ids}, "
        f"branches={request.branch_ids}, horizon={request.forecast_horizon}"
    )

    try:
        result = await execute_workflow(
            medicine_ids=request.medicine_ids,
            branch_ids=request.branch_ids,
            forecast_horizon=request.forecast_horizon,
            include_route_optimization=request.include_route_optimization,
        )

        response = WorkflowExecuteResponse(
            workflow_id=result.get("workflow_id", ""),
            status=result.get("status", "unknown"),
            forecast_summary=result.get("forecast_summary"),
            inventory_summary=result.get("inventory_summary"),
            route_summary=result.get("route_summary"),
            alerts_generated=result.get("alerts_generated", 0),
            total_execution_time=result.get("total_execution_time", 0),
            generated_at=datetime.utcnow(),
        )

        logger.info(
            f"Workflow completed: {response.workflow_id}, "
            f"status={response.status}, "
            f"time={response.total_execution_time}s"
        )
        return response

    except Exception as e:
        logger.error(f"Workflow execution failed: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Workflow execution failed: {str(e)}",
        )