from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import asyncio
import json

from app.dead_reckoning import simulate_gps_tunnel_scenario
from app.vrp_solver import solve_vrp_problem
from app.bin_packing_3d import BinPacking3DSolver
from app.acoustic_diagnostics import analyze_engine_audio_fft
from app.cold_chain import simulate_cold_chain_thermal_loss
from app.data_generator import fleet_manager
from app.database import save_vehicle_ping, fetch_recent_telemetry_logs, init_db

app = FastAPI(
    title="AETHERFLEET AI Platform",
    description="High-performance logistics platform with Edge AI, EKF Dead Reckoning, 3D Bin Packing, V2V Platooning, and SQLite Time-Series Persistence",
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
    avoidTraffic: Optional[bool] = True
    avoidLowBridges: Optional[bool] = True

class PackingRequest(BaseModel):
    container_dim: Dict[str, float]
    max_weight_kg: float
    items: List[Dict[str, Any]]

class AcousticScanRequest(BaseModel):
    sample_rate: Optional[int] = 44100
    duration_sec: Optional[float] = 2.0
    anomaly_type: Optional[str] = "normal"

class ColdChainRequest(BaseModel):
    ambient_temp_c: float
    target_temp_c: float
    door_opened_mins: float
    refrigeration_power_pct: float
    cargo_type: str

class DeadReckoningRequest(BaseModel):
    total_steps: Optional[int] = 60
    tunnel_start: Optional[int] = 20
    tunnel_end: Optional[int] = 40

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

@app.get("/api/v2v/platoons")
def get_v2v_platoons():
    return {"platoons": fleet_manager.get_v2v_platoons()}

@app.post("/api/optimize-route")
def optimize_route(req: VRPRequest):
    return solve_vrp_problem(req.depot, req.customers, req.fleet, req.mode)

@app.post("/api/dead-reckoning/simulate")
def dead_reckoning_sim(req: DeadReckoningRequest):
    return simulate_gps_tunnel_scenario(req.total_steps, req.tunnel_start, req.tunnel_end)

@app.post("/api/pack-3d")
def pack_3d_cargo(req: PackingRequest):
    solver = BinPacking3DSolver(req.container_dim, req.max_weight_kg)
    return solver.pack(req.items)

@app.post("/api/acoustic-scan")
def acoustic_scan(req: AcousticScanRequest):
    return analyze_engine_audio_fft(req.sample_rate, req.duration_sec, req.anomaly_type)

@app.post("/api/cold-chain/simulate")
def cold_chain_sim(req: ColdChainRequest):
    return simulate_cold_chain_thermal_loss(
        req.ambient_temp_c, req.target_temp_c, req.door_opened_mins,
        req.refrigeration_power_pct, req.cargo_type
    )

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
                "platoons": fleet_manager.get_v2v_platoons(),
                "potholes": fleet_manager.potholes
            }
            await websocket.send_text(json.dumps(payload))
            await asyncio.sleep(2.0)
    except WebSocketDisconnect:
        pass
