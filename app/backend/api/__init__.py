"""API routes package."""

from .forecast_routes import router as forecast_router
from .inventory_routes import router as inventory_router
from .route_routes import router as route_router
from .monitor_routes import router as monitor_router
from .workflow_routes import router as workflow_router

__all__ = [
    "forecast_router",
    "inventory_router",
    "route_router",
    "monitor_router",
    "workflow_router",
]