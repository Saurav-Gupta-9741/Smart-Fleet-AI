import sqlite3
import os
from typing import List, Dict, Any

# Keep runtime data out of the source tree: backend/data/fleet_storage.db
DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
os.makedirs(DATA_DIR, exist_ok=True)
DB_PATH = os.path.join(DATA_DIR, "fleet_storage.db")

def init_db():
    """Initializes persistent SQLite database tables for real fleet telemetry and trip logs."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Vehicles table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS vehicles (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            driver_name TEXT NOT NULL,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            speed_kmh REAL NOT NULL,
            battery_charge_pct INTEGER NOT NULL,
            cargo_weight_kg REAL NOT NULL,
            cargo_temp_c REAL NOT NULL,
            status TEXT NOT NULL,
            current_destination TEXT NOT NULL,
            signal_status TEXT NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Persistent Trip Telemetry History
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS telemetry_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            vehicle_id TEXT NOT NULL,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            speed_kmh REAL NOT NULL,
            battery_pct INTEGER NOT NULL,
            recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Crowdsourced Potholes
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS potholes (
            id TEXT PRIMARY KEY,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            g_force REAL NOT NULL,
            severity TEXT NOT NULL,
            reported_by TEXT NOT NULL,
            timestamp TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()

def save_vehicle_ping(vehicle_id: str, lat: float, lng: float, speed_kmh: float, battery_pct: int):
    """Saves real-time vehicle location ping to persistent SQLite database with automatic rotation."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO telemetry_logs (vehicle_id, lat, lng, speed_kmh, battery_pct)
        VALUES (?, ?, ?, ?, ?)
    """, (vehicle_id, lat, lng, speed_kmh, battery_pct))
    
    # Auto-rotate: keep only last 10000 rows per vehicle to prevent infinite DB growth
    cursor.execute("""
        DELETE FROM telemetry_logs WHERE id NOT IN (
            SELECT id FROM telemetry_logs WHERE vehicle_id = ? ORDER BY id DESC LIMIT 10000
        ) AND vehicle_id = ?
    """, (vehicle_id, vehicle_id))
    
    conn.commit()
    conn.close()

def fetch_recent_telemetry_logs(vehicle_id: str, limit: int = 50) -> List[Dict[str, Any]]:
    """Retrieves real trip history log points from SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        SELECT vehicle_id, lat, lng, speed_kmh, battery_pct, recorded_at 
        FROM telemetry_logs 
        WHERE vehicle_id = ? 
        ORDER BY id DESC LIMIT ?
    """, (vehicle_id, limit))
    rows = cursor.fetchall()
    conn.close()

    return [
        {
            "vehicle_id": r[0],
            "lat": r[1],
            "lng": r[2],
            "speed_kmh": r[3],
            "battery_pct": r[4],
            "recorded_at": r[5]
        }
        for r in rows
    ]

# Auto-initialize DB on import
init_db()
