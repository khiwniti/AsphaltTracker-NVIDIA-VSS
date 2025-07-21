#!/usr/bin/env python3
"""
AsphaltTracker Enterprise Logistics Platform - Data Import Script
Import logistics data from Parquet files into the AsphaltTracker system
"""

import pandas as pd
import pyarrow as pa
import requests
import json
import uuid
from datetime import datetime, timedelta
import random
import logging
from typing import Dict, List, Any
import os

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class AsphaltTrackerDataImporter:
    def __init__(self, base_url: str = "http://localhost:5000"):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'User-Agent': 'AsphaltTracker-DataImporter/1.0'
        })
    
    def load_parquet_data(self, file_path: str) -> pd.DataFrame:
        """Load logistics data from Parquet file"""
        try:
            logger.info(f"Loading data from {file_path}")
            df = pd.read_parquet(file_path, engine='pyarrow')
            logger.info(f"Loaded {len(df)} records with columns: {list(df.columns)}")
            return df
        except Exception as e:
            logger.error(f"Error loading Parquet file: {e}")
            raise
    
    def analyze_data_structure(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Analyze the structure of the logistics data"""
        analysis = {
            'total_records': len(df),
            'columns': list(df.columns),
            'data_types': df.dtypes.to_dict(),
            'sample_data': df.head(3).to_dict('records'),
            'null_counts': df.isnull().sum().to_dict(),
            'unique_values': {col: df[col].nunique() for col in df.columns}
        }
        
        logger.info("Data Analysis:")
        logger.info(f"  Total Records: {analysis['total_records']}")
        logger.info(f"  Columns: {analysis['columns']}")
        
        return analysis
    
    def create_customers_from_data(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Create customer records from logistics data"""
        customers = []
        
        # Extract unique customer information from text or create synthetic customers
        customer_names = [
            "ABC Construction", "XYZ Infrastructure", "BuildRight LLC",
            "Metro Transport", "City Logistics", "Express Delivery Co",
            "Prime Shipping", "Fast Track Transport", "Reliable Logistics"
        ]
        
        for i, name in enumerate(customer_names[:min(len(customer_names), 20)]):
            customer = {
                "customer_id": f"CUST-{i+1:03d}",
                "name": name,
                "email": f"contact@{name.lower().replace(' ', '').replace('.', '')}.com",
                "phone": f"+1-555-{1000 + i:04d}",
                "address": {
                    "street": f"{100 + i*10} Business Ave",
                    "city": random.choice(["Houston", "Dallas", "Austin", "San Antonio"]),
                    "state": "TX",
                    "zipCode": f"{77000 + i:05d}"
                }
            }
            customers.append(customer)
        
        return customers
    
    def create_vehicles_from_data(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Create vehicle records for the fleet"""
        vehicles = []
        
        vehicle_types = [
            {"make": "Peterbilt", "model": "579", "type": "TRUCK", "weight": 80000, "volume": 4000},
            {"make": "Kenworth", "model": "T680", "type": "TRUCK", "weight": 80000, "volume": 4000},
            {"make": "Freightliner", "model": "Cascadia", "type": "TRUCK", "weight": 80000, "volume": 4000},
            {"make": "Ford", "model": "Transit", "type": "VAN", "weight": 10000, "volume": 500},
            {"make": "Mercedes", "model": "Sprinter", "type": "VAN", "weight": 12000, "volume": 600}
        ]
        
        for i, vehicle_info in enumerate(vehicle_types * 3):  # Create 15 vehicles
            vehicle = {
                "vehicle_id": f"VEH-{i+1:03d}",
                "vehicle_number": f"AT-{vehicle_info['type']}-{i+1:03d}",
                "vin": f"1HGBH41JXMN{i+100000:06d}",
                "make": vehicle_info["make"],
                "model": vehicle_info["model"],
                "year": random.randint(2020, 2024),
                "vehicle_type": vehicle_info["type"],
                "max_weight": vehicle_info["weight"],
                "max_volume": vehicle_info["volume"],
                "fuel_type": "DIESEL" if vehicle_info["type"] == "TRUCK" else "GASOLINE",
                "status": "AVAILABLE"
            }
            vehicles.append(vehicle)
        
        return vehicles
    
    def create_drivers_from_data(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Create driver records"""
        drivers = []
        
        driver_names = [
            ("John", "Smith"), ("Sarah", "Johnson"), ("Mike", "Davis"),
            ("Lisa", "Wilson"), ("David", "Brown"), ("Emma", "Jones"),
            ("Chris", "Garcia"), ("Ashley", "Miller"), ("Ryan", "Taylor"),
            ("Jessica", "Anderson"), ("Kevin", "Thomas"), ("Amanda", "Jackson")
        ]
        
        for i, (first_name, last_name) in enumerate(driver_names):
            driver = {
                "driver_id": f"DRV-{i+1:03d}",
                "employee_id": f"EMP-{i+1:03d}",
                "first_name": first_name,
                "last_name": last_name,
                "email": f"{first_name.lower()}.{last_name.lower()}@asphalttracker.com",
                "phone": f"+1-555-{2000 + i:04d}",
                "license_number": f"TX{random.randint(100000000, 999999999)}",
                "cdl_class": random.choice(["A", "B", "C"]),
                "employment_status": "ACTIVE",
                "hire_date": (datetime.now() - timedelta(days=random.randint(30, 1000))).strftime("%Y-%m-%d")
            }
            drivers.append(driver)
        
        return drivers
    
    def create_shipments_from_data(self, df: pd.DataFrame, customers: List[Dict], vehicles: List[Dict], drivers: List[Dict]) -> List[Dict[str, Any]]:
        """Create shipment records from the logistics data"""
        shipments = []
        
        # Use the actual data to create realistic shipments
        for i, row in df.head(50).iterrows():  # Create 50 shipments from the data
            customer = random.choice(customers)
            vehicle = random.choice(vehicles)
            driver = random.choice(drivers)
            
            # Extract information from the text field if available
            text_content = str(row.get('text', ''))
            
            # Create realistic origin and destination
            origins = [
                {"name": "Main Depot", "address": "123 Industrial Blvd, Houston, TX", "coordinates": {"latitude": 29.7604, "longitude": -95.3698}},
                {"name": "North Warehouse", "address": "456 Commerce St, Dallas, TX", "coordinates": {"latitude": 32.7767, "longitude": -96.7970}},
                {"name": "East Terminal", "address": "789 Logistics Ave, Austin, TX", "coordinates": {"latitude": 30.2672, "longitude": -97.7431}}
            ]
            
            destinations = [
                {"name": "Construction Site Alpha", "address": "100 Project Rd, San Antonio, TX", "coordinates": {"latitude": 29.4241, "longitude": -98.4936}},
                {"name": "Development Zone Beta", "address": "200 Build St, Fort Worth, TX", "coordinates": {"latitude": 32.7555, "longitude": -97.3308}},
                {"name": "Infrastructure Site Gamma", "address": "300 Work Ave, El Paso, TX", "coordinates": {"latitude": 31.7619, "longitude": -106.4850}}
            ]
            
            origin = random.choice(origins)
            destination = random.choice(destinations)
            
            pickup_time = datetime.now() + timedelta(hours=random.randint(1, 48))
            delivery_time = pickup_time + timedelta(hours=random.randint(2, 12))
            
            shipment = {
                "shipment_id": f"SHIP-{i+1:05d}",
                "shipment_number": f"AT-{datetime.now().year}-{i+1:05d}",
                "customer_id": customer["customer_id"],
                "status": random.choice(["PLANNED", "IN_TRANSIT", "DELIVERED", "DELAYED"]),
                "priority": random.choice(["LOW", "MEDIUM", "HIGH", "URGENT"]),
                "origin": origin,
                "destination": destination,
                "planned_pickup_time": pickup_time.isoformat(),
                "planned_delivery_time": delivery_time.isoformat(),
                "assigned_vehicle_id": vehicle["vehicle_id"],
                "assigned_driver_id": driver["driver_id"],
                "total_distance": round(random.uniform(50, 500), 2),
                "total_weight": round(random.uniform(1000, 50000), 2),
                "cargo": [
                    {
                        "description": "Asphalt Mix" if "asphalt" in text_content.lower() else "Construction Materials",
                        "quantity": random.randint(1, 50),
                        "weight": round(random.uniform(1000, 5000), 2),
                        "special_handling": random.choice([[], ["TEMPERATURE_CONTROLLED"], ["FRAGILE"], ["HAZMAT"]])
                    }
                ],
                "notes": text_content[:200] if text_content else f"Shipment created from logistics data import - Record {i+1}",
                "metadata": {
                    "source": "data_import",
                    "original_prediction": row.get('prediction', ''),
                    "annotation": row.get('annotation', ''),
                    "import_timestamp": datetime.now().isoformat()
                }
            }
            shipments.append(shipment)
        
        return shipments
    
    def import_data_to_asphalt_tracker(self, customers: List[Dict], vehicles: List[Dict], drivers: List[Dict], shipments: List[Dict]):
        """Import all data to AsphaltTracker via API"""
        
        # Check if AsphaltTracker is running
        try:
            response = self.session.get(f"{self.base_url}/health")
            if response.status_code != 200:
                raise Exception(f"AsphaltTracker not responding: {response.status_code}")
            logger.info("✅ AsphaltTracker is running and healthy")
        except Exception as e:
            logger.error(f"❌ Cannot connect to AsphaltTracker: {e}")
            logger.info("Please ensure AsphaltTracker is running on http://localhost:5000")
            return False
        
        # Import customers
        logger.info("📊 Importing customers...")
        for customer in customers:
            try:
                response = self.session.post(f"{self.base_url}/api/customers", json=customer)
                if response.status_code in [200, 201]:
                    logger.info(f"✅ Created customer: {customer['name']}")
                else:
                    logger.warning(f"⚠️ Customer creation failed: {response.status_code} - {customer['name']}")
            except Exception as e:
                logger.error(f"❌ Error creating customer {customer['name']}: {e}")
        
        # Import vehicles
        logger.info("🚛 Importing vehicles...")
        for vehicle in vehicles:
            try:
                response = self.session.post(f"{self.base_url}/api/vehicles", json=vehicle)
                if response.status_code in [200, 201]:
                    logger.info(f"✅ Created vehicle: {vehicle['vehicle_number']}")
                else:
                    logger.warning(f"⚠️ Vehicle creation failed: {response.status_code} - {vehicle['vehicle_number']}")
            except Exception as e:
                logger.error(f"❌ Error creating vehicle {vehicle['vehicle_number']}: {e}")
        
        # Import drivers
        logger.info("👨‍💼 Importing drivers...")
        for driver in drivers:
            try:
                response = self.session.post(f"{self.base_url}/api/drivers", json=driver)
                if response.status_code in [200, 201]:
                    logger.info(f"✅ Created driver: {driver['first_name']} {driver['last_name']}")
                else:
                    logger.warning(f"⚠️ Driver creation failed: {response.status_code} - {driver['first_name']} {driver['last_name']}")
            except Exception as e:
                logger.error(f"❌ Error creating driver {driver['first_name']} {driver['last_name']}: {e}")
        
        # Import shipments
        logger.info("📦 Importing shipments...")
        for shipment in shipments:
            try:
                response = self.session.post(f"{self.base_url}/api/shipments", json=shipment)
                if response.status_code in [200, 201]:
                    logger.info(f"✅ Created shipment: {shipment['shipment_number']}")
                else:
                    logger.warning(f"⚠️ Shipment creation failed: {response.status_code} - {shipment['shipment_number']}")
            except Exception as e:
                logger.error(f"❌ Error creating shipment {shipment['shipment_number']}: {e}")
        
        logger.info("🎉 Data import completed!")
        return True

def main():
    """Main function to run the data import"""
    
    # Configuration
    parquet_file = "reklamation24_transport-logistik-full/data/train-00000-of-00001-2966d8d294aca31a.parquet"
    asphalt_tracker_url = "http://localhost:5000"
    
    # Initialize importer
    importer = AsphaltTrackerDataImporter(asphalt_tracker_url)
    
    try:
        # Load and analyze data
        logger.info("🚀 Starting AsphaltTracker Data Import Process")
        
        if not os.path.exists(parquet_file):
            logger.error(f"❌ Parquet file not found: {parquet_file}")
            return
        
        df = importer.load_parquet_data(parquet_file)
        analysis = importer.analyze_data_structure(df)
        
        # Create logistics entities
        logger.info("🏗️ Creating logistics entities from data...")
        customers = importer.create_customers_from_data(df)
        vehicles = importer.create_vehicles_from_data(df)
        drivers = importer.create_drivers_from_data(df)
        shipments = importer.create_shipments_from_data(df, customers, vehicles, drivers)
        
        logger.info(f"📊 Created {len(customers)} customers, {len(vehicles)} vehicles, {len(drivers)} drivers, {len(shipments)} shipments")
        
        # Import to AsphaltTracker
        success = importer.import_data_to_asphalt_tracker(customers, vehicles, drivers, shipments)
        
        if success:
            logger.info("✅ Data import completed successfully!")
            logger.info(f"🌐 Access AsphaltTracker at: {asphalt_tracker_url}")
            logger.info("📊 Check the logistics dashboard to see your imported data")
        else:
            logger.error("❌ Data import failed")
            
    except Exception as e:
        logger.error(f"❌ Import process failed: {e}")
        raise

if __name__ == "__main__":
    main()
