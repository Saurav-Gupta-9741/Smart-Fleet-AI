import math
import time
from typing import List, Dict, Any

def haversine_distance_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates distance in meters between two lat/lng coordinates."""
    R = 6371000.0 # Earth radius in meters
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

# Pan-India Major Logistics Highways & Expressways Corridors
DELHI_EXPRESSWAY = [
    {"lat": 28.6139, "lng": 77.2090, "city": "Delhi Central"},
    {"lat": 28.5800, "lng": 77.2300, "city": "DND Flyway"},
    {"lat": 28.5355, "lng": 77.3410, "city": "Noida Sector 18"},
    {"lat": 28.4744, "lng": 77.5040, "city": "Greater Noida Expressway"}
]

MUMBAI_PUNE_EXPRESSWAY = [
    {"lat": 19.0760, "lng": 72.8777, "city": "Mumbai JNPT Port"},
    {"lat": 19.0330, "lng": 73.0297, "city": "Navi Mumbai Hub"},
    {"lat": 18.7546, "lng": 73.4062, "city": "Lonavala Tunnel"},
    {"lat": 18.5204, "lng": 73.8567, "city": "Pune Chakan Logistics Park"}
]

BENGALURU_CHENNAI_CORRIDOR = [
    {"lat": 12.9716, "lng": 77.5946, "city": "Bengaluru Electronic City"},
    {"lat": 12.8399, "lng": 77.9472, "city": "Hosur Industrial Zone"},
    {"lat": 12.9165, "lng": 79.1325, "city": "Vellore Freight Hub"},
    {"lat": 13.0827, "lng": 80.2707, "city": "Chennai Sriperumbudur Port"}
]

HYDERABAD_ORR = [
    {"lat": 17.3850, "lng": 78.4867, "city": "Hyderabad Gachibowli Hub"},
    {"lat": 17.2403, "lng": 78.4294, "city": "Shamshabad Cargo Terminal"},
    {"lat": 16.5062, "lng": 80.6480, "city": "Vijayawada Logistics Corridor"}
]

KOLKATA_EXPRESSWAY = [
    {"lat": 22.5726, "lng": 88.3639, "city": "Kolkata Port Terminal"},
    {"lat": 22.6800, "lng": 88.3200, "city": "Dankuni Logistics Park"},
    {"lat": 23.5204, "lng": 87.3119, "city": "Durgapur Freight Hub"}
]

INITIAL_VEHICLES = [
    {
        "id": "V-101",
        "name": "Tata Prima 3530.K (Heavy Hauler)",
        "driver_name": "Rajesh Kumar",
        "lat": 28.6139,
        "lng": 77.2090,
        "speed_kmh": 62.5,
        "battery_charge_pct": 88,
        "fuel_level_pct": 74,
        "cargo_weight_kg": 3400,
        "capacity_kg": 4000,
        "cargo_temp_c": 22.5,
        "driver_fatigue": "ALERT",
        "status": "EN_ROUTE",
        "current_destination": "Greater Noida Expressway",
        "signal_status": "ONLINE_4G",
        "platoon_id": "PLATOON-ALPHA",
        "route_index": 0,
        "corridor_name": "DELHI"
    },
    {
        "id": "V-102",
        "name": "Ashok Leyland Ecomet 1215",
        "driver_name": "Vikram Singh",
        "lat": 28.6120,
        "lng": 77.2070,
        "speed_kmh": 62.0,
        "battery_charge_pct": 92,
        "fuel_level_pct": 65,
        "cargo_weight_kg": 2100,
        "capacity_kg": 3000,
        "cargo_temp_c": -18.2,
        "driver_fatigue": "ALERT",
        "status": "EN_ROUTE",
        "current_destination": "Greater Noida Expressway",
        "signal_status": "ONLINE_5G",
        "platoon_id": "PLATOON-ALPHA",
        "route_index": 0,
        "corridor_name": "DELHI"
    },
    {
        "id": "V-103",
        "name": "BharatBenz 2823C (Mumbai Reefer)",
        "driver_name": "Sanjay Patil",
        "lat": 19.0760,
        "lng": 72.8777,
        "speed_kmh": 55.0,
        "battery_charge_pct": 84,
        "fuel_level_pct": 71,
        "cargo_weight_kg": 2400,
        "capacity_kg": 3500,
        "cargo_temp_c": -17.5,
        "driver_fatigue": "ALERT",
        "status": "EN_ROUTE",
        "current_destination": "Pune Chakan Logistics Park",
        "signal_status": "ONLINE_5G",
        "platoon_id": None,
        "route_index": 0,
        "corridor_name": "MUMBAI"
    },
    {
        "id": "V-104",
        "name": "Mahindra Blazo X (Bengaluru Reefer)",
        "driver_name": "Karthik Reddy",
        "lat": 12.9716,
        "lng": 77.5946,
        "speed_kmh": 48.0,
        "battery_charge_pct": 79,
        "fuel_level_pct": 68,
        "cargo_weight_kg": 1950,
        "capacity_kg": 2800,
        "cargo_temp_c": -18.0,
        "driver_fatigue": "DROWSY_WARNING",
        "status": "ATTENTION_REQUIRED",
        "current_destination": "Chennai Sriperumbudur Port",
        "signal_status": "ONLINE_4G",
        "platoon_id": None,
        "route_index": 0,
        "corridor_name": "BENGALURU"
    },
    {
        "id": "V-105",
        "name": "Eicher Pro 6055 (Hyderabad Express)",
        "driver_name": "Venkatesh Rao",
        "lat": 17.3850,
        "lng": 78.4867,
        "speed_kmh": 65.0,
        "battery_charge_pct": 91,
        "fuel_level_pct": 80,
        "cargo_weight_kg": 3100,
        "capacity_kg": 4500,
        "cargo_temp_c": 24.0,
        "driver_fatigue": "ALERT",
        "status": "EN_ROUTE",
        "current_destination": "Vijayawada Logistics Corridor",
        "signal_status": "ONLINE_5G",
        "platoon_id": None,
        "route_index": 0,
        "corridor_name": "HYDERABAD"
    }
]

POTHOLE_HAZARDS = [
    {"id": "POT-001", "lat": 28.5800, "lng": 77.2300, "g_force": 3.8, "severity": "HIGH", "reported_by": "V-101", "timestamp": "14:32:10"},
    {"id": "POT-002", "lat": 18.7546, "lng": 73.4062, "g_force": 4.5, "severity": "SEVERE_DANGER", "reported_by": "V-103", "timestamp": "14:45:22"},
    {"id": "POT-003", "lat": 12.8399, "lng": 77.9472, "g_force": 3.1, "severity": "MODERATE", "reported_by": "V-104", "timestamp": "15:01:05"}
]

class FleetManager:
    def __init__(self):
        self.vehicles = [dict(v) for v in INITIAL_VEHICLES]
        self.potholes = list(POTHOLE_HAZARDS)
        self.step_count = 0

    def get_corridor_waypoints(self, name: str):
        if name == "MUMBAI": return MUMBAI_PUNE_EXPRESSWAY
        if name == "BENGALURU": return BENGALURU_CHENNAI_CORRIDOR
        if name == "HYDERABAD": return HYDERABAD_ORR
        if name == "KOLKATA": return KOLKATA_EXPRESSWAY
        return DELHI_EXPRESSWAY

    def tick(self) -> List[Dict[str, Any]]:
        """Moves Pan-India vehicles along real highway waypoints."""
        self.step_count += 1
        
        for v in self.vehicles:
            if v["status"] in ["EN_ROUTE", "DELIVERING", "ATTENTION_REQUIRED"]:
                waypoints = self.get_corridor_waypoints(v.get("corridor_name", "DELHI"))
                curr_idx = v.get("route_index", 0)
                next_idx = (curr_idx + 1) % len(waypoints)

                target = waypoints[next_idx]
                v["current_destination"] = target["city"]

                curr_lat, curr_lng = v["lat"], v["lng"]

                d_lat = target["lat"] - curr_lat
                d_lng = target["lng"] - curr_lng
                dist_step = math.sqrt(d_lat*d_lat + d_lng*d_lng)

                if dist_step < 0.004:
                    v["route_index"] = next_idx
                else:
                    # Smooth visible movement step
                    step_size = 0.0008 if v["status"] != "ATTENTION_REQUIRED" else 0.0005
                    v["lat"] = round(curr_lat + (d_lat / dist_step) * step_size, 6)
                    v["lng"] = round(curr_lng + (d_lng / dist_step) * step_size, 6)

                v["speed_kmh"] = round(max(35.0, min(80.0, v["speed_kmh"] + (0.5 if self.step_count % 2 == 0 else -0.5))), 1)

                if v["battery_charge_pct"] > 5 and self.step_count % 15 == 0:
                    v["battery_charge_pct"] -= 1

        return self.vehicles

    def get_v2v_platoons(self) -> List[Dict[str, Any]]:
        v101 = next(v for v in self.vehicles if v["id"] == "V-101")
        v102 = next(v for v in self.vehicles if v["id"] == "V-102")

        distance_meters = round(haversine_distance_m(v101["lat"], v101["lng"], v102["lat"], v102["lng"]), 1)
        drag_reduction_pct = round(max(0.0, min(35.0, 38.0 * (1.0 - min(1.0, distance_meters / 150.0)))), 1)
        fuel_saved_l100km = round((drag_reduction_pct / 100.0) * 13.5, 2)

        link_quality = "EXCELLENT_BLE_98%" if distance_meters < 50.0 else ("GOOD_BLE_85%" if distance_meters < 120.0 else "WEAK_MESH_SIGNAL")

        return [
            {
                "platoon_id": "PLATOON-ALPHA",
                "leader_vehicle_id": "V-101",
                "leader_vehicle_name": v101["name"],
                "follower_vehicle_id": "V-102",
                "follower_vehicle_name": v102["name"],
                "corridor": "Yamuna & Noida Expressway Corridor",
                "drafting_distance_meters": distance_meters,
                "drag_reduction_pct": drag_reduction_pct,
                "fuel_savings_liters_per_100km": fuel_saved_l100km,
                "v2v_link_quality": link_quality,
                "status": "PLATOON_ACTIVE" if distance_meters < 150.0 else "DRAFT_DISTANCE_EXCEEDED"
            }
        ]

fleet_manager = FleetManager()
