from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import asyncio
import json

from app.vrp_solver import solve_vrp_problem
from app.bin_packing_3d import BinPacking3DSolver
from app.cold_chain import simulate_cold_chain_thermal_loss
from app.data_generator import fleet_manager
from app.database import save_vehicle_ping, fetch_recent_telemetry_logs, init_db
from app.routing import build_route_geometry

app = FastAPI(
    title="AETHERFLEET AI Platform",
    description="Smart Fleet Coordination & Logistics platform: real-time fleet monitoring, route optimization, load allocation, and shipment tracking with SQLite Time-Series Persistence",
    version="2.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup event to ensure database is created
@app.on_event("startup")
def on_startup():
    init_db()

# Request Models
class VRPRequest(BaseModel):
    depot: Dict[str, Any]
    customers: List[Dict[str, Any]]
    fleet: List[Dict[str, Any]]
    mode: Optional[str] = "balanced"

class PackingRequest(BaseModel):
    container_dim: Dict[str, float]
    max_weight_kg: float
    items: List[Dict[str, Any]]

class ColdChainRequest(BaseModel):
    ambient_temp_c: float
    target_temp_c: float
    door_opened_mins: float
    refrigeration_power_pct: float
    cargo_type: str

class RouteWaypointsRequest(BaseModel):
    waypoints: List[Dict[str, Any]]  # [{"lat": float, "lng": float}, ...]

@app.get("/")
def read_root():
    return {
        "platform": "AETHERFLEET AI Logistics Platform",
        "status": "OPERATIONAL",
        "database": "SQLite Persistent Time-Series DB Connected"
    }

@app.get("/api/fleet/vehicles")
def get_vehicles():
    return {"vehicles": fleet_manager.vehicles}

@app.get("/api/telemetry/history/{vehicle_id}")
def get_telemetry_history(vehicle_id: str):
    """Fetches real persistent time-series trip logs from SQLite database."""
    logs = fetch_recent_telemetry_logs(vehicle_id)
    return {"vehicle_id": vehicle_id, "history_points": logs}

@app.get("/api/fleet/potholes")
def get_potholes():
    return {"potholes": fleet_manager.potholes}

@app.post("/api/optimize-route")
def optimize_route(req: VRPRequest):
    return solve_vrp_problem(req.depot, req.customers, req.fleet, req.mode)

@app.post("/api/pack-3d")
def pack_3d_cargo(req: PackingRequest):
    solver = BinPacking3DSolver(req.container_dim, req.max_weight_kg)
    return solver.pack(req.items)

@app.post("/api/cold-chain/simulate")
def cold_chain_sim(req: ColdChainRequest):
    return simulate_cold_chain_thermal_loss(
        req.ambient_temp_c, req.target_temp_c, req.door_opened_mins,
        req.refrigeration_power_pct, req.cargo_type
    )

@app.post("/api/route/waypoints")
def route_waypoints(req: RouteWaypointsRequest):
    """Real road-network distance, travel-time and turn geometry for an ordered
    list of waypoints (OSRM), with graceful straight-line fallback offline."""
    if len(req.waypoints) < 2:
        raise HTTPException(status_code=400, detail="Provide at least 2 waypoints")
    return build_route_geometry(req.waypoints)

@app.websocket("/ws/telemetry")
async def websocket_telemetry_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            updated_vehicles = fleet_manager.tick()
            
            # Persist pings into SQLite database
            for v in updated_vehicles:
                save_vehicle_ping(v["id"], v["lat"], v["lng"], v["speed_kmh"], v["battery_charge_pct"])

            payload = {
                "timestamp": asyncio.get_event_loop().time(),
                "vehicles": updated_vehicles,
                "potholes": fleet_manager.potholes
            }
            await websocket.send_text(json.dumps(payload))
            await asyncio.sleep(2.0)
    except WebSocketDisconnect:
        pass
