from fastapi import FastAPI
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware
from database.mongodb import DatabaseManager
import os
from dotenv import load_dotenv
from api.dashboard_routes import router as dashboard_router
# Import API routers
from api.forecast_routes import router as forecast_router
from api.inventory_routes import router as inventory_router
from api.route_routes import router as route_router
from api.monitor_routes import router as monitor_router
from api.workflow_routes import router as workflow_router

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")

@asynccontextmanager
async def lifespan(app: FastAPI):
    await DatabaseManager.connect_to_database(MONGO_URI)
    yield
    await DatabaseManager.close_database_connection()

# Create FastAPI app
app = FastAPI(
    title="Pharmaceutical Supply Chain AI",
    lifespan=lifespan
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Pharma Supply Chain AI Backend Running"}

@app.get("/api/config")
async def get_config():
    return {
        "system": "Pharma Supply Chain Agentic AI",
        "version": "1.0",
        "agents": [
            "forecasting_agent",
            "inventory_matching_agent",
            "route_optimization_agent",
            "monitoring_agent"
        ]
    }

# Register API routers
app.include_router(forecast_router, prefix="/api", tags=["Forecast"])
app.include_router(inventory_router, prefix="/api", tags=["Inventory"])
app.include_router(route_router, prefix="/api", tags=["Routes"])
app.include_router(monitor_router, prefix="/api", tags=["Monitoring"])
app.include_router(workflow_router, prefix="/api", tags=["Workflow"])
app.include_router(dashboard_router, prefix="/api")