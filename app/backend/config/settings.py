"""
Application configuration settings.

Loads environment variables and provides centralized configuration
for the Pharmaceutical Supply Chain Optimization platform.
"""

import os
from typing import Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Application
    APP_NAME: str = "PharmaChain AI - Supply Chain Optimization"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # MongoDB
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    MONGODB_DB_NAME: str = "pharma_supply_chain"

    # OpenAI
    OPENAI_API_KEY: Optional[str] = os.getenv("OPENAI_API_KEY", None)
    OPENAI_MODEL: str = "gpt-4o-mini"

    # Forecasting
    FORECAST_DEFAULT_HORIZON: int = 30
    FORECAST_MAX_HORIZON: int = 90

    # Route Optimization
    MAX_VEHICLES: int = 10
    VEHICLE_CAPACITY: int = 5000
    MAX_ROUTE_TIME: int = 480  # minutes

    # Monitoring
    ALERT_CHECK_INTERVAL: int = 300  # seconds
    CRITICAL_STOCK_THRESHOLD: float = 0.3
    OVERSTOCK_THRESHOLD: float = 1.5

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()