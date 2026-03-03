"""
generate_dataset.py

This script generates 100,000 synthetic records for a pharmaceutical supply chain system.
It simulates realistic sales patterns (weekend spikes, winter flu, monsoon dengue) and 
inserts the data asynchronously into a local MongoDB instance using the motor driver.
"""

import asyncio
import random
import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any

from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import IndexModel, ASCENDING, DESCENDING

# Configure Logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

# --- Configuration & Constants ---
MONGO_URI = "mongodb://localhost:27017"
DB_NAME = "pharma_supply_chain"
TOTAL_RECORDS = 100000

# Medicines Definition with traits for pattern generation
MEDICINES =[
    {"_id": "M001", "name": "Paracetamol", "is_flu": True, "is_dengue": True},
    {"_id": "M002", "name": "Ibuprofen", "is_flu": False, "is_dengue": True},
    {"_id": "M003", "name": "Metformin", "is_flu": False, "is_dengue": False},
    {"_id": "M004", "name": "Amoxicillin", "is_flu": True, "is_dengue": False},
    {"_id": "M005", "name": "Atorvastatin", "is_flu": False, "is_dengue": False},
    {"_id": "M006", "name": "Aspirin", "is_flu": False, "is_dengue": False},
    {"_id": "M007", "name": "Omeprazole", "is_flu": False, "is_dengue": False},
    {"_id": "M008", "name": "Cetirizine", "is_flu": True, "is_dengue": False},
    {"_id": "M009", "name": "Azithromycin", "is_flu": True, "is_dengue": False},
    {"_id": "M010", "name": "Insulin", "is_flu": False, "is_dengue": False},
]

# Branches Definition with coordinates
BRANCHES =[
    {"_id": "B001", "name": "Delhi", "latitude": 28.7041, "longitude": 77.1025},
    {"_id": "B002", "name": "Mumbai", "latitude": 19.0760, "longitude": 72.8777},
    {"_id": "B003", "name": "Chennai", "latitude": 13.0827, "longitude": 80.2707},
    {"_id": "B004", "name": "Hyderabad", "latitude": 17.3850, "longitude": 78.4867},
    {"_id": "B005", "name": "Bangalore", "latitude": 12.9716, "longitude": 77.5946},
    {"_id": "B006", "name": "Kolkata", "latitude": 22.5726, "longitude": 88.3639},
    {"_id": "B007", "name": "Pune", "latitude": 18.5204, "longitude": 73.8567},
    {"_id": "B008", "name": "Ahmedabad", "latitude": 23.0225, "longitude": 72.5714},
]

def generate_data_payloads() -> tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Generates synthetic sales and inventory data based on realistic seasonal patterns."""
    logger.info("Generating synthetic data in memory...")
    
    sales_history =[]
    inventory_levels =[]
    
    combinations_per_day = len(MEDICINES) * len(BRANCHES)  # 10 * 8 = 80
    total_days = TOTAL_RECORDS // combinations_per_day     # 100,000 / 80 = 1250 days
    
    # Start date ~3.4 years ago from today to get exactly 100,000 records
    start_date = datetime.now() - timedelta(days=total_days)
    
    for day_offset in range(total_days):
        current_date = start_date + timedelta(days=day_offset)
        month = current_date.month
        weekday = current_date.weekday()
        
        # Patterns
        is_winter = month in [11, 12, 1]  # Nov, Dec, Jan
        is_monsoon = month in[6, 7, 8, 9] # Jun, Jul, Aug, Sep
        is_weekend = weekday in [5, 6]    # Saturday, Sunday

        for branch in BRANCHES:
            for medicine in MEDICINES:
                base_demand = random.randint(15, 60)
                multiplier = 1.0
                
                # Apply Weekend Spike
                if is_weekend:
                    multiplier *= 1.25
                
                # Apply Winter Flu Spike
                if is_winter and medicine["is_flu"]:
                    multiplier *= 1.8
                
                # Apply Monsoon Dengue Spike
                if is_monsoon and medicine["is_dengue"]:
                    multiplier *= 1.9
                
                # Calculate final sales quantity with slight random daily variance
                variance = random.uniform(0.9, 1.1)
                sales_qty = int(base_demand * multiplier * variance)
                
                # Simulate inventory level & delivery time
                # Ensure inventory is usually larger than daily sales, occasionally dipping low
                inventory_qty = max(0, random.randint(50, 500) - (sales_qty // 2))
                delivery_hours = round(random.uniform(12.0, 72.0), 1)

                # Append to Sales Collection list
                sales_history.append({
                    "date": current_date,
                    "medicine_id": medicine["_id"],
                    "branch_id": branch["_id"],
                    "sales_quantity": sales_qty
                })
                
                # Append to Inventory Collection list
                inventory_levels.append({
                    "date": current_date,
                    "medicine_id": medicine["_id"],
                    "branch_id": branch["_id"],
                    "inventory_level": inventory_qty,
                    "delivery_time_hours": delivery_hours
                })

    return sales_history, inventory_levels

async def setup_database(db):
    """Cleans existing collections and sets up required indexes."""
    logger.info("Dropping existing collections for a clean slate...")
    await db.medicines.drop()
    await db.branches.drop()
    await db.sales_history.drop()
    await db.inventory_levels.drop()

    logger.info("Creating indexes for fast querying...")
    
    # Sales History Indexes
    await db.sales_history.create_indexes([
        IndexModel([("date", DESCENDING)]),
        IndexModel([("medicine_id", ASCENDING), ("branch_id", ASCENDING)]),
        IndexModel([("branch_id", ASCENDING), ("date", DESCENDING)])
    ])
    
    # Inventory Levels Indexes
    await db.inventory_levels.create_indexes([
        IndexModel([("date", DESCENDING)]),
        IndexModel([("medicine_id", ASCENDING), ("branch_id", ASCENDING)]),
        IndexModel([("inventory_level", ASCENDING)])
    ])

async def main():
    logger.info("Connecting to MongoDB...")
    client = AsyncIOMotorClient(MONGO_URI)
    db = client[DB_NAME]
    
    # 1. Setup DB and Indexes
    await setup_database(db)
    
    # 2. Insert Master Data (Medicines & Branches)
    logger.info("Inserting master data (Medicines and Branches)...")
    # Clean up the dictionaries to drop our generation helper flags before inserting
    clean_medicines = [{"_id": m["_id"], "name": m["name"]} for m in MEDICINES]
    
    await db.medicines.insert_many(clean_medicines)
    await db.branches.insert_many(BRANCHES)
    
    # 3. Generate Time-Series Data
    sales_history, inventory_levels = generate_data_payloads()
    
    # 4. Bulk Insert Data in chunks to prevent memory/payload overload
    chunk_size = 10000
    
    logger.info(f"Inserting {len(sales_history)} sales records...")
    for i in range(0, len(sales_history), chunk_size):
        await db.sales_history.insert_many(sales_history[i:i + chunk_size])
        
    logger.info(f"Inserting {len(inventory_levels)} inventory records...")
    for i in range(0, len(inventory_levels), chunk_size):
        await db.inventory_levels.insert_many(inventory_levels[i:i + chunk_size])

    # 5. Verify counts
    sales_count = await db.sales_history.count_documents({})
    inv_count = await db.inventory_levels.count_documents({})
    
    logger.info("--- Data Generation Complete! ---")
    logger.info(f"Total Sales Records Inserted: {sales_count}")
    logger.info(f"Total Inventory Records Inserted: {inv_count}")
    
    # Close connection
    client.close()

if __name__ == "__main__":
    # Run the async main loop
    asyncio.run(main())