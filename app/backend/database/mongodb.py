from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel
import logging

logger = logging.getLogger(__name__)
# Collection names
MEDICINES = "medicines"
BRANCHES = "branches"
SALES_HISTORY = "sales_history"
INVENTORY_LEVELS = "inventory_levels"
DELIVERY_ROUTES = "delivery_routes"
ALERTS = "alerts"
class DatabaseManager:
    client: AsyncIOMotorClient = None
    db = None

    @classmethod
    async def connect_to_database(cls, uri: str, db_name: str = "pharma_supply_chain"):
        """
        Initialize the async MongoDB connection.
        Call this on FastAPI startup event.
        """
        try:
            logger.info(f"Connecting to MongoDB at {uri}...")
            cls.client = AsyncIOMotorClient(uri)
            cls.db = cls.client[db_name]
            
            # Verify connection
            await cls.client.admin.command('ping')
            logger.info("Successfully connected to MongoDB.")
            
            # Setup indexes for performance
            await cls.create_indexes()
            
        except Exception as e:
            logger.error(f"Failed to connect to MongoDB: {e}")
            raise e

    @classmethod
    async def close_database_connection(cls):
        """
        Close the MongoDB connection.
        Call this on FastAPI shutdown event.
        """
        if cls.client is not None:
            logger.info("Closing MongoDB connection...")
            cls.client.close()
            logger.info("MongoDB connection closed.")

    @classmethod
    async def create_indexes(cls):
        """
        Create necessary indexes for faster queries across massive datasets.
        """
        if cls.db is not None:
            # Sales history is heavily queried by date, medicine, and branch
            await cls.db.sales_history.create_index(
                [("date", -1), ("medicine_id", 1), ("branch_id", 1)]
            )
            
            # Inventory is queried by branch and medicine
            await cls.db.inventory_levels.create_index(
                [("branch_id", 1), ("medicine_id", 1), ("date", 1)]
            )
            
            # Alerts are often filtered by unresolved status and severity
            await cls.db.alerts.create_index(
                [("is_resolved", 1), ("severity", 1), ("timestamp", -1)]
            )
            logger.info("Database indexes verified/created successfully.")

    @classmethod
    def get_db(cls):
        """
        Dependency injector for FastAPI routes.
        Usage: db = Depends(DatabaseManager.get_db)
        """
        if cls.db is None:
            raise Exception("Database not initialized. Call connect_to_database first.")
        return cls.db


# Global instance getter (optional utility)
def get_database():
    return DatabaseManager.get_db()
def get_db():
    return DatabaseManager.get_db()