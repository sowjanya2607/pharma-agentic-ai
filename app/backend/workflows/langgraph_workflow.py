"""
LangGraph Workflow Orchestration.

Defines the multi-agent collaborative workflow using LangGraph StateGraph.
Pipeline: Forecasting → Inventory Matching → Route Optimization → Monitoring.

Each agent processes its stage and passes results to the next agent
through a shared state dictionary.
"""

import time
import uuid
from datetime import datetime
from typing import Dict, Any, List, Optional, TypedDict

from utils.logger import get_logger

logger = get_logger(__name__)


class WorkflowState(TypedDict, total=False):
    """Shared state passed between agents in the workflow."""
    workflow_id: str
    status: str
    medicine_ids: List[str]
    branch_ids: List[str]
    forecast_horizon: int
    include_route_optimization: bool
    forecast_results: Dict[str, Any]
    inventory_results: Dict[str, Any]
    route_results: Dict[str, Any]
    monitoring_results: Dict[str, Any]
    errors: List[str]
    start_time: float
    total_execution_time: float


async def forecasting_node(state: WorkflowState) -> WorkflowState:
    """
    Forecasting Agent node in the workflow.

    Runs demand forecasting for specified medicines and branches.

    Args:
        state: Current workflow state.

    Returns:
        Updated state with forecast results.
    """
    from agents.forecasting_agent import ForecastingAgent

    logger.info("Workflow: Running Forecasting Agent...")
    agent = ForecastingAgent()

    try:
        medicine_ids = state.get("medicine_ids", ["MED001"])
        branch_ids = state.get("branch_ids", ["BR001"])
        horizon = state.get("forecast_horizon", 30)

        # Run forecast for first medicine-branch pair as representative
        result = await agent.run(
            medicine_id=medicine_ids[0],
            branch_id=branch_ids[0],
            horizon=horizon,
        )

        state["forecast_results"] = result
        state["status"] = "forecasting_complete"
        logger.info("Workflow: Forecasting Agent completed successfully")

    except Exception as e:
        logger.error(f"Workflow: Forecasting Agent failed - {e}")
        state["errors"] = state.get("errors", []) + [f"Forecasting: {str(e)}"]
        state["forecast_results"] = {}

    return state


async def inventory_node(state: WorkflowState) -> WorkflowState:
    """
    Inventory Matching Agent node in the workflow.

    Analyzes inventory and generates transfer recommendations.

    Args:
        state: Current workflow state.

    Returns:
        Updated state with inventory analysis results.
    """
    from agents.inventory_matching_agent import InventoryMatchingAgent

    logger.info("Workflow: Running Inventory Matching Agent...")
    agent = InventoryMatchingAgent()

    try:
        result = await agent.run(
            medicine_ids=state.get("medicine_ids"),
            branch_ids=state.get("branch_ids"),
            forecast_data=state.get("forecast_results"),
        )

        state["inventory_results"] = result
        state["status"] = "inventory_complete"
        logger.info("Workflow: Inventory Matching Agent completed successfully")

    except Exception as e:
        logger.error(f"Workflow: Inventory Matching Agent failed - {e}")
        state["errors"] = state.get("errors", []) + [f"Inventory: {str(e)}"]
        state["inventory_results"] = {}

    return state


async def route_node(state: WorkflowState) -> WorkflowState:
    """
    Route Optimization Agent node in the workflow.

    Optimizes delivery routes based on inventory needs.

    Args:
        state: Current workflow state.

    Returns:
        Updated state with optimized routes.
    """
    if not state.get("include_route_optimization", True):
        logger.info("Workflow: Route optimization skipped (disabled)")
        state["route_results"] = {}
        return state

    from agents.route_optimization_agent import RouteOptimizationAgent

    logger.info("Workflow: Running Route Optimization Agent...")
    agent = RouteOptimizationAgent()

    try:
        result = await agent.run(
            inventory_data=state.get("inventory_results"),
        )

        state["route_results"] = result
        state["status"] = "route_complete"
        logger.info("Workflow: Route Optimization Agent completed successfully")

    except Exception as e:
        logger.error(f"Workflow: Route Optimization Agent failed - {e}")
        state["errors"] = state.get("errors", []) + [f"Route: {str(e)}"]
        state["route_results"] = {}

    return state


async def monitoring_node(state: WorkflowState) -> WorkflowState:
    """
    Monitoring Agent node in the workflow.

    Analyzes all results and generates alerts.

    Args:
        state: Current workflow state.

    Returns:
        Updated state with monitoring results and alerts.
    """
    from agents.monitoring_agent import MonitoringAgent

    logger.info("Workflow: Running Monitoring Agent...")
    agent = MonitoringAgent()

    try:
        result = await agent.run(
            inventory_data=state.get("inventory_results"),
            route_data=state.get("route_results"),
            forecast_data=state.get("forecast_results"),
        )

        state["monitoring_results"] = result
        state["status"] = "monitoring_complete"
        logger.info("Workflow: Monitoring Agent completed successfully")

    except Exception as e:
        logger.error(f"Workflow: Monitoring Agent failed - {e}")
        state["errors"] = state.get("errors", []) + [f"Monitoring: {str(e)}"]
        state["monitoring_results"] = {}

    # Finalize
    state["status"] = "completed"
    state["total_execution_time"] = round(time.time() - state.get("start_time", time.time()), 2)

    return state


async def execute_workflow(
    medicine_ids: Optional[List[str]] = None,
    branch_ids: Optional[List[str]] = None,
    forecast_horizon: int = 30,
    include_route_optimization: bool = True,
) -> Dict[str, Any]:
    """
    Execute the full agent workflow pipeline.

    Attempts to use LangGraph StateGraph for orchestration.
    Falls back to sequential execution if LangGraph is unavailable.

    Args:
        medicine_ids: Medicine IDs to process.
        branch_ids: Branch IDs to process.
        forecast_horizon: Forecast horizon in days.
        include_route_optimization: Whether to include route optimization.

    Returns:
        Complete workflow execution results.
    """
    workflow_id = f"WF-{uuid.uuid4().hex[:8].upper()}"
    logger.info(f"Starting workflow {workflow_id}")

    initial_state: WorkflowState = {
        "workflow_id": workflow_id,
        "status": "started",
        "medicine_ids": medicine_ids or ["MED001"],
        "branch_ids": branch_ids or ["BR001"],
        "forecast_horizon": forecast_horizon,
        "include_route_optimization": include_route_optimization,
        "forecast_results": {},
        "inventory_results": {},
        "route_results": {},
        "monitoring_results": {},
        "errors": [],
        "start_time": time.time(),
        "total_execution_time": 0.0,
    }

    try:
        from langgraph.graph import StateGraph, END

        logger.info("Using LangGraph StateGraph for workflow orchestration")

        # Build the graph
        workflow = StateGraph(WorkflowState)

        # Add nodes
        workflow.add_node("forecasting", forecasting_node)
        workflow.add_node("inventory", inventory_node)
        workflow.add_node("route", route_node)
        workflow.add_node("monitoring", monitoring_node)

        # Define edges (sequential pipeline)
        workflow.set_entry_point("forecasting")
        workflow.add_edge("forecasting", "inventory")
        workflow.add_edge("inventory", "route")
        workflow.add_edge("route", "monitoring")
        workflow.add_edge("monitoring", END)

        # Compile and run
        app = workflow.compile()
        final_state = await app.ainvoke(initial_state)

        logger.info(
            f"Workflow {workflow_id} completed via LangGraph in "
            f"{final_state.get('total_execution_time', 0)}s"
        )
        return _format_workflow_response(final_state)

    except ImportError:
        logger.warning("LangGraph not available, using sequential execution")
        return await _sequential_execution(initial_state)
    except Exception as e:
        logger.error(f"LangGraph execution failed: {e}, falling back to sequential")
        return await _sequential_execution(initial_state)


async def _sequential_execution(state: WorkflowState) -> Dict[str, Any]:
    """
    Fallback sequential execution of the agent pipeline.

    Args:
        state: Initial workflow state.

    Returns:
        Complete workflow results.
    """
    logger.info("Executing workflow sequentially...")

    state = await forecasting_node(state)
    state = await inventory_node(state)
    state = await route_node(state)
    state = await monitoring_node(state)

    return _format_workflow_response(state)


def _format_workflow_response(state: WorkflowState) -> Dict[str, Any]:
    """Format the workflow state into a clean response."""
    forecast = state.get("forecast_results", {})
    inventory = state.get("inventory_results", {})
    route = state.get("route_results", {})
    monitoring = state.get("monitoring_results", {})

    return {
        "workflow_id": state.get("workflow_id", ""),
        "status": state.get("status", "unknown"),
        "forecast_summary": {
            "best_model": forecast.get("best_model", "N/A"),
            "best_mape": forecast.get("best_mape", 0),
            "models_evaluated": len(forecast.get("results", [])),
        } if forecast else None,
        "inventory_summary": {
            "items_analyzed": inventory.get("total_items_analyzed", 0),
            "critical_items": inventory.get("critical_count", 0),
            "transfers_recommended": inventory.get("transfers_recommended", 0),
            "status_breakdown": inventory.get("summary", {}),
        } if inventory else None,
        "route_summary": {
            "vehicles_used": route.get("vehicles_used", 0),
            "total_distance": route.get("total_distance", 0),
            "cost_savings": route.get("cost_savings", 0),
            "carbon_saved": route.get("carbon_saved", 0),
        } if route else None,
        "alerts_generated": monitoring.get("alert_summary", {}).get("total", 0) if monitoring else 0,
        "errors": state.get("errors", []),
        "total_execution_time": state.get("total_execution_time", 0),
        "generated_at": datetime.utcnow().isoformat(),
    }