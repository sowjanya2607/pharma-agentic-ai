from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime
from enum import Enum

class SeverityEnum(str, Enum):
    INFO = "Info"
    WARNING = "Warning"
    CRITICAL = "Critical"

class RouteStatusEnum(str, Enum):
    PENDING = "Pending"
    IN_TRANSIT = "In Transit"
    COMPLETED = "Completed"

# 1. Medicines Collection
class MedicineDoc(BaseModel):
    medicine_id: str = Field(..., description="Unique identifier for the medicine")
    name: str = Field(..., description="Name of the pharmaceutical product")
    category: str = Field(..., description="E.g., Analgesic, Antibiotic, Vaccine")
    manufacturer: str = Field(..., description="Name of the manufacturing company")
    unit_price: float = Field(..., description="Cost per unit in INR")
    shelf_life_days: int = Field(default=365, description="Standard shelf life in days")

    model_config = ConfigDict(populate_by_name=True)

# 2. Branches Collection
class BranchDoc(BaseModel):
    branch_id: str = Field(..., description="Unique identifier for the branch")
    name: str = Field(..., description="Branch name (e.g., Apollo Pharmacy - Andheri)")
    city: str = Field(..., description="City location (e.g., Mumbai, Delhi)")
    latitude: float = Field(..., ge=-90, le=90, description="Geographical latitude")
    longitude: float = Field(..., ge=-180, le=180, description="Geographical longitude")
    capacity: int = Field(default=10000, description="Maximum storage capacity in units")

    model_config = ConfigDict(populate_by_name=True)

# 3. Sales History Collection
class SalesHistoryDoc(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    date: datetime = Field(..., description="Date of the sales record")
    medicine_id: str = Field(..., description="Reference to MedicineDoc")
    branch_id: str = Field(..., description="Reference to BranchDoc")
    units_sold: int = Field(..., ge=0, description="Number of units sold")
    revenue: float = Field(..., ge=0.0, description="Total revenue generated from these units")

    model_config = ConfigDict(populate_by_name=True)

# 4. Inventory Levels Collection
class InventoryLevelDoc(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    medicine_id: str = Field(..., description="Reference to MedicineDoc")
    branch_id: str = Field(..., description="Reference to BranchDoc")
    stock_level: int = Field(..., ge=0, description="Current units in stock")
    reorder_point: int = Field(..., ge=0, description="Threshold to trigger restocking alert")
    last_updated: datetime = Field(default_factory=datetime.utcnow)

    model_config = ConfigDict(populate_by_name=True)

# 5. Delivery Routes Collection
class RouteStop(BaseModel):
    branch_id: str = Field(..., description="Reference to BranchDoc")
    sequence: int = Field(..., description="Order of the stop in the route")
    delivery_quantity: int = Field(..., description="Units to deliver at this stop")

class DeliveryRouteDoc(BaseModel):
    route_id: str = Field(..., description="Unique identifier for the route")
    vehicle_id: str = Field(..., description="Identifier for the delivery vehicle")
    depot_id: str = Field(..., description="Starting point (Main Warehouse ID)")
    stops: List[RouteStop] = Field(..., description="Ordered list of stops")
    total_distance_km: float = Field(..., description="Total calculated distance")
    estimated_cost: float = Field(..., description="Estimated transit cost in INR")
    status: RouteStatusEnum = Field(default=RouteStatusEnum.PENDING)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = ConfigDict(populate_by_name=True)

# 6. Alerts Collection
class AlertDoc(BaseModel):
    alert_id: str = Field(..., description="Unique identifier for the alert")
    severity: SeverityEnum = Field(..., description="Info, Warning, or Critical")
    message: str = Field(..., description="Detailed alert message (e.g., Stockout predicted for Paracetamol)")
    related_medicine_id: Optional[str] = Field(default=None)
    related_branch_id: Optional[str] = Field(default=None)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    is_resolved: bool = Field(default=False)

    model_config = ConfigDict(populate_by_name=True)