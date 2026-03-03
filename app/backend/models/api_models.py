"""
Pydantic API request/response models.

Defines all request and response schemas for the REST API endpoints
used in the Pharmaceutical Supply Chain Optimization platform.
"""

from datetime import datetime
from typing import List, Optional, Dict, Any
from enum import Enum

from pydantic import BaseModel, Field


# ============================================================================
# Enums
# ============================================================================

class ForecastModel(str, Enum):
    """Supported forecasting models."""
    PROPHET = "prophet"
    LSTM = "lstm"
    MOVING_AVERAGE = "moving_average"


class InventoryStatus(str, Enum):
    """Inventory status categories."""
    OPTIMAL = "optimal"
    OVERSTOCK = "overstock"
    UNDERSTOCK = "understock"
    CRITICAL = "critical"


class AlertSeverity(str, Enum):
    """Alert severity levels."""
    CRITICAL = "critical"
    WARNING = "warning"
    INFO = "info"


class TransferPriority(str, Enum):
    """Transfer recommendation priority."""
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


# ============================================================================
# Forecast Models
# ============================================================================

class ForecastRequest(BaseModel):
    """Request schema for demand forecasting."""
    medicine_id: str = Field(..., description="Medicine identifier")
    branch_id: str = Field(..., description="Branch identifier")
    horizon: int = Field(default=30, ge=7, le=90, description="Forecast horizon in days")
    models: List[ForecastModel] = Field(
        default=[ForecastModel.PROPHET, ForecastModel.LSTM, ForecastModel.MOVING_AVERAGE],
        description="Models to use for forecasting",
    )


class ForecastPoint(BaseModel):
    """Single forecast data point."""
    date: str
    predicted: float
    lower: float
    upper: float
    actual: Optional[float] = None


class ForecastMetrics(BaseModel):
    """Forecast evaluation metrics."""
    mape: float = Field(..., description="Mean Absolute Percentage Error")
    rmse: float = Field(..., description="Root Mean Squared Error")
    mae: float = Field(..., description="Mean Absolute Error")


class ModelForecastResult(BaseModel):
    """Forecast result for a single model."""
    model: str
    forecasts: List[ForecastPoint]
    metrics: ForecastMetrics


class ForecastResponse(BaseModel):
    """Response schema for demand forecasting."""
    medicine_id: str
    branch_id: str
    horizon: int
    results: List[ModelForecastResult]
    best_model: str
    generated_at: datetime = Field(default_factory=datetime.utcnow)


# ============================================================================
# Inventory Models
# ============================================================================

class InventoryMatchRequest(BaseModel):
    """Request schema for inventory matching."""
    medicine_ids: Optional[List[str]] = Field(default=None, description="Filter by medicine IDs")
    branch_ids: Optional[List[str]] = Field(default=None, description="Filter by branch IDs")
    include_transfers: bool = Field(default=True, description="Include transfer recommendations")


class InventoryLevelItem(BaseModel):
    """Single inventory level record."""
    medicine_id: str
    medicine_name: str
    branch_id: str
    branch_name: str
    current_stock: int
    optimal_stock: int
    status: InventoryStatus
    stockout_risk: float = Field(..., ge=0, le=100)
    days_until_stockout: Optional[int] = None


class TransferRecommendation(BaseModel):
    """Inventory transfer recommendation."""
    id: str
    medicine_name: str
    from_branch: str
    to_branch: str
    quantity: int
    priority: TransferPriority
    reason: str
    estimated_savings: float


class InventoryMatchResponse(BaseModel):
    """Response schema for inventory matching."""
    inventory_levels: List[InventoryLevelItem]
    transfer_recommendations: List[TransferRecommendation]
    summary: Dict[str, int]
    generated_at: datetime = Field(default_factory=datetime.utcnow)


# ============================================================================
# Route Models
# ============================================================================

class RouteOptimizeRequest(BaseModel):
    """Request schema for route optimization."""
    depot_id: str = Field(default="BR001", description="Depot branch ID")
    branch_ids: Optional[List[str]] = Field(default=None, description="Target branch IDs")
    vehicle_capacity: int = Field(default=5000, description="Vehicle capacity in units")
    max_vehicles: int = Field(default=10, description="Maximum number of vehicles")
    max_route_time: int = Field(default=480, description="Maximum route time in minutes")


class RouteStop(BaseModel):
    """Single stop in a delivery route."""
    branch_id: str
    branch_name: str
    lat: float
    lng: float
    demand: int
    sequence: int


class DeliveryRoute(BaseModel):
    """Optimized delivery route for a vehicle."""
    vehicle_id: str
    vehicle_name: str
    stops: List[RouteStop]
    total_distance: float
    total_time: float
    total_demand: int
    color: str


class RouteOptimizeResponse(BaseModel):
    """Response schema for route optimization."""
    routes: List[DeliveryRoute]
    total_distance: float
    total_cost: float
    cost_savings: float
    carbon_saved: float
    vehicles_used: int
    optimization_time: float
    generated_at: datetime = Field(default_factory=datetime.utcnow)


# ============================================================================
# Alert / Monitor Models
# ============================================================================

class AlertItem(BaseModel):
    """Single alert record."""
    id: str
    timestamp: datetime
    severity: AlertSeverity
    category: str
    title: str
    message: str
    mitigation: str
    resolved: bool = False


class AlertsResponse(BaseModel):
    """Response schema for alerts."""
    alerts: List[AlertItem]
    total: int
    critical_count: int
    warning_count: int
    info_count: int


class MonitorHealthResponse(BaseModel):
    """Response schema for system health monitoring."""
    status: str
    agents: List[Dict[str, Any]]
    kpis: Dict[str, Any]
    last_check: datetime = Field(default_factory=datetime.utcnow)


# ============================================================================
# Workflow Models
# ============================================================================

class WorkflowExecuteRequest(BaseModel):
    """Request schema for full workflow execution."""
    medicine_ids: Optional[List[str]] = None
    branch_ids: Optional[List[str]] = None
    forecast_horizon: int = Field(default=30, ge=7, le=90)
    include_route_optimization: bool = True


class WorkflowExecuteResponse(BaseModel):
    """Response schema for full workflow execution."""
    workflow_id: str
    status: str
    forecast_summary: Optional[Dict[str, Any]] = None
    inventory_summary: Optional[Dict[str, Any]] = None
    route_summary: Optional[Dict[str, Any]] = None
    alerts_generated: int = 0
    total_execution_time: float = 0.0
    generated_at: datetime = Field(default_factory=datetime.utcnow)