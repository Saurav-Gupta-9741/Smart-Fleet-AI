import math
import time
from typing import List, Dict, Any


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
        "status": "EN_ROUTE",
        "current_destination": "Greater Noida Expressway",
        "signal_status": "ONLINE_4G",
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
        "status": "EN_ROUTE",
        "current_destination": "Greater Noida Expressway",
        "signal_status": "ONLINE_5G",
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
        "status": "EN_ROUTE",
        "current_destination": "Pune Chakan Logistics Park",
        "signal_status": "ONLINE_5G",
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
        "status": "ATTENTION_REQUIRED",
        "current_destination": "Chennai Sriperumbudur Port",
        "signal_status": "ONLINE_4G",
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
        "status": "EN_ROUTE",
        "current_destination": "Vijayawada Logistics Corridor",
        "signal_status": "ONLINE_5G",
        "route_index": 0,
        "corridor_name": "HYDERABAD"
    }
]

POTHOLE_HAZARDS = [
    {"id": "POT-001", "lat": 28.5800, "lng": 77.2300, "g_force": 3.8, "severity": "HIGH", "reported_by": "V-101", "timestamp": "14:32:10"},
    {"id": "POT-002", "lat": 18.7546, "lng": 73.4062, "g_force": 4.5, "severity": "SEVERE_DANGER", "reported_by": "V-103", "timestamp": "14:45:22"},
    {"id": "POT-003", "lat": 12.8399, "lng": 77.9472, "g_force": 3.1, "severity": "MODERATE", "reported_by": "V-104", "timestamp": "15:01:05"}
]

def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2)
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _interpolate_polyline(geometry: List[List[float]], fraction: float) -> List[float]:
    """
    Returns the [lat, lng] point at the given fraction (0..1) of total arc length
    along a polyline stored as [[lat, lng], ...]. Clamped to the ends.
    """
    if not geometry:
        return [0.0, 0.0]
    if len(geometry) == 1 or fraction <= 0:
        return [geometry[0][0], geometry[0][1]]
    if fraction >= 1:
        last = geometry[-1]
        return [last[0], last[1]]

    cum = [0.0]
    for i in range(1, len(geometry)):
        cum.append(cum[-1] + _haversine_km(geometry[i-1][0], geometry[i-1][1], geometry[i][0], geometry[i][1]))
    total = cum[-1]
    if total <= 0:
        return [geometry[0][0], geometry[0][1]]
    target = fraction * total

    for i in range(1, len(geometry)):
        if cum[i] >= target:
            seg_len = cum[i] - cum[i-1]
            if seg_len <= 0:
                return [geometry[i][0], geometry[i][1]]
            local = (target - cum[i-1]) / seg_len
            lat = geometry[i-1][0] + (geometry[i][0] - geometry[i-1][0]) * local
            lng = geometry[i-1][1] + (geometry[i][1] - geometry[i-1][1]) * local
            return [round(lat, 6), round(lng, 6)]
    return [geometry[-1][0], geometry[-1][1]]


# How much real-world time elapses per 2s telemetry tick (so demo motion is visible
# but still proportional to each vehicle's actual speed).
SIMULATION_TIME_SCALE = 120.0
TICK_INTERVAL_S = 2.0


class FleetManager:
    def __init__(self):
        self.vehicles = [dict(v) for v in INITIAL_VEHICLES]
        self.potholes = list(POTHOLE_HAZARDS)
        self.step_count = 0
        for v in self.vehicles:
            self._build_route_for_vehicle(v)

    def get_corridor_waypoints(self, name: str):
        if name == "MUMBAI": return MUMBAI_PUNE_EXPRESSWAY
        if name == "BENGALURU": return BENGALURU_CHENNAI_CORRIDOR
        if name == "HYDERABAD": return HYDERABAD_ORR
        if name == "KOLKATA": return KOLKATA_EXPRESSWAY
        return DELHI_EXPRESSWAY

    def _build_route_for_vehicle(self, v: Dict[str, Any]) -> None:
        """
        Builds a real road-network route (OSRM) from the vehicle's origin to the
        corridor's destination, and records the intermediate city stops. Falls back
        to a straight-line polyline through the corridor cities if OSRM is offline.
        """
        corridor = self.get_corridor_waypoints(v.get("corridor_name", "DELHI"))
        if not corridor:
            v["route_geometry"] = []
            v["route_stops"] = []
            v["route_total_km"] = 0.0
            v["route_progress"] = 0.0
            v["route_distance_remaining_km"] = 0.0
            return

        origin = {"lat": corridor[0]["lat"], "lng": corridor[0]["lng"]}
        destination = {"lat": corridor[-1]["lat"], "lng": corridor[-1]["lng"]}
        stops = [{"lat": c["lat"], "lng": c["lng"], "name": c["city"]} for c in corridor[1:]]

        waypoints = [origin] + [{"lat": c["lat"], "lng": c["lng"]} for c in corridor[1:]]
        geometry: List[List[float]] = []
        total_km = 0.0
        source = "straight-line"

        try:
            from app.routing import build_route_geometry
            route = build_route_geometry(waypoints)
            if route and route.get("geometry"):
                # convert [lng, lat] -> [lat, lng] for the map
                geometry = [[pt[1], pt[0]] for pt in route["geometry"]]
                total_km = route.get("distance_km") or sum(
                    _haversine_km(geometry[i][0], geometry[i][1], geometry[i+1][0], geometry[i+1][1])
                    for i in range(len(geometry) - 1)
                )
                source = route.get("source", "osrm")
        except Exception:
            geometry = [[c["lat"], c["lng"]] for c in corridor]
            total_km = sum(_haversine_km(geometry[i][0], geometry[i][1], geometry[i+1][0], geometry[i+1][1])
                           for i in range(len(geometry) - 1))

        v["route_geometry"] = geometry
        v["route_stops"] = stops
        v["route_origin"] = origin
        v["route_destination"] = destination
        v["route_total_km"] = round(total_km, 2)
        v["route_source"] = source
        v["route_progress"] = 0.0
        v["route_distance_remaining_km"] = round(total_km, 2)

    def tick(self) -> List[Dict[str, Any]]:
        """Moves each active vehicle along its real road-network route geometry."""
        self.step_count += 1

        for v in self.vehicles:
            if v["status"] not in ["EN_ROUTE", "DELIVERING", "ATTENTION_REQUIRED"]:
                continue

            geometry = v.get("route_geometry") or []
            total_km = v.get("route_total_km") or 0.0
            if len(geometry) < 2 or total_km <= 0:
                continue

            dt_real_s = TICK_INTERVAL_S * SIMULATION_TIME_SCALE
            # Slower apparent progress when flagged for attention.
            factor = 1.0 if v["status"] != "ATTENTION_REQUIRED" else 0.6
            progress_step = ((v.get("speed_kmh", 50.0) / 3600.0) * dt_real_s * factor) / total_km
            new_progress = v.get("route_progress", 0.0) + progress_step

            if new_progress >= 1.0:
                # Reached the destination: reset to the origin and continue the loop.
                new_progress = 0.0
                v["current_destination"] = (v.get("route_destination") or {}).get("name", v.get("current_destination"))

            v["route_progress"] = round(new_progress, 4)
            point = _interpolate_polyline(geometry, new_progress)
            v["lat"], v["lng"] = point
            v["route_distance_remaining_km"] = round(total_km * (1.0 - new_progress), 2)

            # Next upcoming stop along the corridor.
            stops = v.get("route_stops") or []
            if stops:
                remaining_frac = 1.0 - new_progress
                est_stops_remaining = remaining_frac * len(geometry)
                v["current_destination"] = stops[min(len(stops) - 1, max(0, int(est_stops_remaining * 0.7)))]["name"]

            v["speed_kmh"] = round(max(35.0, min(80.0, v["speed_kmh"] + (0.5 if self.step_count % 2 == 0 else -0.5))), 1)

            if v["battery_charge_pct"] > 5 and self.step_count % 15 == 0:
                v["battery_charge_pct"] -= 1

        return self.vehicles


fleet_manager = FleetManager()
