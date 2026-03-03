"""
Route Optimization API routes.

Provides REST endpoints for vehicle routing problem optimization
using Google OR-Tools.
"""

from datetime import datetime

from fastapi import APIRouter, HTTPException

from models.api_models import (
    RouteOptimizeRequest,
    RouteOptimizeResponse,
    DeliveryRoute,
    RouteStop,
)
from agents.route_optimization_agent import RouteOptimizationAgent
from utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/routes", tags=["Route Optimization"])


@router.post("/optimize", response_model=RouteOptimizeResponse)
async def optimize_routes(request: RouteOptimizeRequest) -> RouteOptimizeResponse:
    """
    Optimize delivery routes using VRP solver.

    Args:
        request: Route optimization request with depot, branches, and constraints.

    Returns:
        RouteOptimizeResponse with optimized routes and metrics.

    Raises:
        HTTPException: If route optimization fails.
    """
    logger.info(
        f"Route optimization request: depot={request.depot_id}, "
        f"vehicles={request.max_vehicles}, capacity={request.vehicle_capacity}"
    )

    try:
        agent = RouteOptimizationAgent()
        result = await agent.run(
            depot_id=request.depot_id,
            branch_ids=request.branch_ids,
            vehicle_capacity=request.vehicle_capacity,
            max_vehicles=request.max_vehicles,
            max_route_time=request.max_route_time,
        )

        # Convert routes
        routes = []
        for r in result.get("routes", []):
            stops = [
                RouteStop(
                    branch_id=s["branch_id"],
                    branch_name=s["branch_name"],
                    lat=s["lat"],
                    lng=s["lng"],
                    demand=s["demand"],
                    sequence=s["sequence"],
                )
                for s in r.get("stops", [])
            ]
            routes.append(
                DeliveryRoute(
                    vehicle_id=r["vehicle_id"],
                    vehicle_name=r["vehicle_name"],
                    stops=stops,
                    total_distance=r["total_distance"],
                    total_time=r["total_time"],
                    total_demand=r["total_demand"],
                    color=r["color"],
                )
            )

        response = RouteOptimizeResponse(
            routes=routes,
            total_distance=result.get("total_distance", 0),
            total_cost=result.get("total_cost", 0),
            cost_savings=result.get("cost_savings", 0),
            carbon_saved=result.get("carbon_saved", 0),
            vehicles_used=result.get("vehicles_used", 0),
            optimization_time=result.get("optimization_time", 0),
            generated_at=datetime.utcnow(),
        )

        logger.info(
            f"Route optimization completed: {response.vehicles_used} vehicles, "
            f"{response.total_distance} km"
        )
        return response

    except Exception as e:
        logger.error(f"Route optimization failed: {e}")
        raise HTTPException(status_code=500, detail=f"Route optimization failed: {str(e)}")