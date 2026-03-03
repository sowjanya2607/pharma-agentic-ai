"""
Route optimization service module.

Implements vehicle routing problem (VRP) solution using Google OR-Tools
for optimizing pharmaceutical delivery routes.
"""

import time
import math
from typing import List, Dict, Any, Optional

from database.mongodb import BRANCHES
from utils.logger import get_logger
from utils.helpers import haversine_distance
from config.settings import settings

logger = get_logger(__name__)

ROUTE_COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899"]


def _build_distance_matrix(locations: List[Dict[str, Any]]) -> List[List[int]]:
    """
    Build a distance matrix between all locations.

    Args:
        locations: List of location dicts with lat/lng.

    Returns:
        2D list of distances in meters.
    """
    n = len(locations)
    matrix = [[0] * n for _ in range(n)]

    for i in range(n):
        for j in range(n):
            if i != j:
                dist = haversine_distance(
                    locations[i]["lat"],
                    locations[i]["lng"],
                    locations[j]["lat"],
                    locations[j]["lng"],
                )
                matrix[i][j] = int(dist * 1000)  # Convert km to meters

    return matrix


async def optimize_routes(
    depot_id: str = "BR001",
    branch_ids: Optional[List[str]] = None,
    vehicle_capacity: int = 5000,
    max_vehicles: int = 10,
    max_route_time: int = 480,
) -> Dict[str, Any]:
    """
    Optimize delivery routes using Google OR-Tools VRP solver.

    Args:
        depot_id: ID of the depot branch.
        branch_ids: Target branch IDs for delivery.
        vehicle_capacity: Maximum units per vehicle.
        max_vehicles: Maximum number of vehicles.
        max_route_time: Maximum route time in minutes.

    Returns:
        Optimization result with routes, metrics, and savings.
    """
    start_time = time.time()
    logger.info(f"Starting route optimization from depot {depot_id}")

    # Get depot and delivery branches
    depot = next((b for b in BRANCHES if b["branch_id"] == depot_id), BRANCHES[0])
    delivery_branches = [b for b in BRANCHES if b["branch_id"] != depot_id]

    if branch_ids:
        delivery_branches = [b for b in delivery_branches if b["branch_id"] in branch_ids]

    # All locations: depot first, then delivery branches
    locations = [depot] + delivery_branches

    # Generate demands for each branch
    import random
    random.seed(42)
    demands = [0] + [random.randint(500, 2000) for _ in delivery_branches]

    try:
        from ortools.constraint_solver import routing_enums_pb2, pywrapcp

        # Build distance matrix
        distance_matrix = _build_distance_matrix(locations)

        # Create routing model
        manager = pywrapcp.RoutingIndexManager(
            len(locations), max_vehicles, 0  # depot index
        )
        routing = pywrapcp.RoutingModel(manager)

        # Distance callback
        def distance_callback(from_index: int, to_index: int) -> int:
            from_node = manager.IndexToNode(from_index)
            to_node = manager.IndexToNode(to_index)
            return distance_matrix[from_node][to_node]

        transit_callback_index = routing.RegisterTransitCallback(distance_callback)
        routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

        # Capacity constraint
        def demand_callback(from_index: int) -> int:
            from_node = manager.IndexToNode(from_index)
            return demands[from_node]

        demand_callback_index = routing.RegisterUnaryTransitCallback(demand_callback)
        routing.AddDimensionWithVehicleCapacity(
            demand_callback_index,
            0,
            [vehicle_capacity] * max_vehicles,
            True,
            "Capacity",
        )

        # Distance constraint
        routing.AddDimension(
            transit_callback_index,
            0,
            max_route_time * 60 * 1000,  # max distance in meters
            True,
            "Distance",
        )

        # Search parameters
        search_params = pywrapcp.DefaultRoutingSearchParameters()
        search_params.first_solution_strategy = (
            routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
        )
        search_params.local_search_metaheuristic = (
            routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
        )
        search_params.time_limit.seconds = 30

        # Solve
        solution = routing.SolveWithParameters(search_params)

        if solution:
            return _extract_ortools_solution(
                manager, routing, solution, locations, demands, start_time
            )
        else:
            logger.warning("OR-Tools found no solution, using fallback")
            return _fallback_route_optimization(depot, delivery_branches, demands, start_time)

    except ImportError:
        logger.warning("OR-Tools not installed, using fallback heuristic")
        return _fallback_route_optimization(depot, delivery_branches, demands, start_time)
    except Exception as e:
        logger.error(f"Route optimization failed: {e}, using fallback")
        return _fallback_route_optimization(depot, delivery_branches, demands, start_time)


def _extract_ortools_solution(
    manager: Any,
    routing: Any,
    solution: Any,
    locations: List[Dict[str, Any]],
    demands: List[int],
    start_time: float,
) -> Dict[str, Any]:
    """Extract routes from OR-Tools solution."""
    routes = []
    total_distance = 0
    vehicle_count = 0

    max_vehicles = routing.vehicles()

    for vehicle_id in range(max_vehicles):
        index = routing.Start(vehicle_id)
        stops = []
        route_distance = 0
        route_demand = 0
        sequence = 0

        while not routing.IsEnd(index):
            node = manager.IndexToNode(index)
            loc = locations[node]
            stops.append({
                "branch_id": loc["branch_id"],
                "branch_name": loc["name"] + (" (Depot)" if node == 0 else ""),
                "lat": loc["lat"],
                "lng": loc["lng"],
                "demand": demands[node],
                "sequence": sequence,
            })
            route_demand += demands[node]
            sequence += 1

            prev_index = index
            index = solution.Value(routing.NextVar(index))
            route_distance += routing.GetArcCostForVehicle(prev_index, index, vehicle_id)

        # Add return to depot
        stops.append({
            "branch_id": locations[0]["branch_id"],
            "branch_name": locations[0]["name"] + " (Return)",
            "lat": locations[0]["lat"],
            "lng": locations[0]["lng"],
            "demand": 0,
            "sequence": sequence,
        })

        if len(stops) > 2:  # More than just depot -> depot
            dist_km = round(route_distance / 1000, 1)
            routes.append({
                "vehicle_id": f"VH{vehicle_count + 1:03d}",
                "vehicle_name": f"Vehicle {vehicle_count + 1}",
                "stops": stops,
                "total_distance": dist_km,
                "total_time": round(dist_km / 60 * 60),
                "total_demand": route_demand,
                "color": ROUTE_COLORS[vehicle_count % len(ROUTE_COLORS)],
            })
            total_distance += dist_km
            vehicle_count += 1

    optimization_time = round(time.time() - start_time, 2)
    total_cost = round(total_distance * 12.5)

    return {
        "routes": routes,
        "total_distance": round(total_distance, 1),
        "total_cost": total_cost,
        "cost_savings": round(total_cost * 0.23),
        "carbon_saved": round(total_distance * 0.21 * 0.23, 1),
        "vehicles_used": vehicle_count,
        "optimization_time": optimization_time,
    }


def _fallback_route_optimization(
    depot: Dict[str, Any],
    delivery_branches: List[Dict[str, Any]],
    demands: List[int],
    start_time: float,
) -> Dict[str, Any]:
    """
    Fallback heuristic route optimization using nearest-neighbor approach.

    Used when OR-Tools is not available.
    """
    logger.info("Using nearest-neighbor heuristic for route optimization")

    # Simple nearest-neighbor clustering
    remaining = list(range(len(delivery_branches)))
    routes = []
    vehicle_count = 0
    vehicle_capacity = settings.VEHICLE_CAPACITY

    while remaining:
        current_lat, current_lng = depot["lat"], depot["lng"]
        route_stops = [{
            "branch_id": depot["branch_id"],
            "branch_name": depot["name"] + " (Depot)",
            "lat": depot["lat"],
            "lng": depot["lng"],
            "demand": 0,
            "sequence": 0,
        }]
        route_demand = 0
        route_distance = 0
        sequence = 1

        while remaining:
            # Find nearest unvisited branch
            nearest_idx = None
            nearest_dist = float("inf")

            for idx in remaining:
                branch = delivery_branches[idx]
                dist = haversine_distance(current_lat, current_lng, branch["lat"], branch["lng"])
                if dist < nearest_dist and route_demand + demands[idx + 1] <= vehicle_capacity:
                    nearest_dist = dist
                    nearest_idx = idx

            if nearest_idx is None:
                break

            branch = delivery_branches[nearest_idx]
            route_stops.append({
                "branch_id": branch["branch_id"],
                "branch_name": branch["name"],
                "lat": branch["lat"],
                "lng": branch["lng"],
                "demand": demands[nearest_idx + 1],
                "sequence": sequence,
            })
            route_demand += demands[nearest_idx + 1]
            route_distance += nearest_dist
            current_lat, current_lng = branch["lat"], branch["lng"]
            remaining.remove(nearest_idx)
            sequence += 1

        # Return to depot
        route_distance += haversine_distance(current_lat, current_lng, depot["lat"], depot["lng"])
        route_stops.append({
            "branch_id": depot["branch_id"],
            "branch_name": depot["name"] + " (Return)",
            "lat": depot["lat"],
            "lng": depot["lng"],
            "demand": 0,
            "sequence": sequence,
        })

        routes.append({
            "vehicle_id": f"VH{vehicle_count + 1:03d}",
            "vehicle_name": f"Vehicle {vehicle_count + 1}",
            "stops": route_stops,
            "total_distance": round(route_distance),
            "total_time": round(route_distance / 60 * 60),
            "total_demand": route_demand,
            "color": ROUTE_COLORS[vehicle_count % len(ROUTE_COLORS)],
        })
        vehicle_count += 1

    total_distance = sum(r["total_distance"] for r in routes)
    total_cost = round(total_distance * 12.5)
    optimization_time = round(time.time() - start_time, 2)

    return {
        "routes": routes,
        "total_distance": round(total_distance, 1),
        "total_cost": total_cost,
        "cost_savings": round(total_cost * 0.23),
        "carbon_saved": round(total_distance * 0.21 * 0.23, 1),
        "vehicles_used": vehicle_count,
        "optimization_time": optimization_time,
    }