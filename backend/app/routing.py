"""
Real road-network routing via the public OSRM demo server.

Provides two primitives used across the platform:
  - osrm_table(waypoints)  -> distance matrix (km) + duration matrix (min)
  - osrm_route / build_route_geometry -> ordered geometry (lng/lat) for map drawing

Every function degrades gracefully to a haversine (straight-line) estimate when the
OSRM service is unreachable, and always reports `source` so the UI can be honest
about whether the numbers are real road geometry or a straight-line fallback.
"""
import urllib.request
import json
import math
from typing import List, Dict, Any, Optional

OSRM_HOST = "https://router.project-osrm.org"
USER_AGENT = "AetherFleet-Logistics/2.0"
_TIMEOUT = 5.0
# Conservative urban avg speed used only for the straight-line fallback duration estimate.
_FALLBACK_AVG_KMH = 45.0


def _http_get_json(url: str) -> Any:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=_TIMEOUT) as res:
        return json.loads(res.read().decode("utf-8"))


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


def _pts(waypoints: List[Dict[str, Any]]) -> List[str]:
    # OSRM uses "lon,lat" ordering.
    return [f"{w['lng']:.6f},{w['lat']:.6f}" for w in waypoints]


def osrm_table(waypoints: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Returns a distance matrix (km) and duration matrix (min) between all ordered
    waypoint pairs, computed from the real road network.
    Raises on network/parse failure so callers can fall back to haversine.
    """
    if len(waypoints) < 2:
        raise ValueError("Need at least 2 waypoints")
    coords = _pts(waypoints)
    url = (
        f"{OSRM_HOST}/table/v1/driving/{';'.join(coords)}"
        "?annotations=distance,duration"
    )
    data = _http_get_json(url)
    distances_m = data.get("distances")
    durations_s = data.get("durations")
    if distances_m is None:
        raise ValueError("OSRM table response missing distances")
    n = len(waypoints)
    dist_km = [[(distances_m[i][j] if distances_m[i][j] is not None else haversine_km(
        waypoints[i]["lat"], waypoints[i]["lng"], waypoints[j]["lat"], waypoints[j]["lng"]
    )) / 1000.0 for j in range(n)] for i in range(n)]
    dur_min = []
    for i in range(n):
        row = []
        for j in range(n):
            v = durations_s[i][j] if (durations_s and durations_s[i][j] is not None) else (dist_km[i][j] / _FALLBACK_AVG_KMH) * 60.0
            row.append(v / 60.0)  # seconds -> minutes
        dur_min.append(row)
    return {"dist_km": dist_km, "dur_min": dur_min, "source": "osrm"}


def osrm_route(lat1: float, lng1: float, lat2: float, lng2: float) -> Dict[str, Any]:
    """
    Returns a single road route between two points: distance (km), duration (min),
    and the ordered geometry as a list of [lng, lat] pairs. Raises on failure.
    """
    url = (
        f"{OSRM_HOST}/route/v1/driving/{lng1:.6f},{lat1:.6f};{lng2:.6f},{lat2:.6f}"
        "?overview=full&geometries=geojson"
    )
    data = _http_get_json(url)
    route = data["routes"][0]
    geometry = [list(c) for c in route["geometry"]["coordinates"]]  # [lng, lat]
    return {
        "distance_km": route["distance"] / 1000.0,
        "duration_min": route["duration"] / 60.0,
        "geometry": geometry,
        "source": "osrm",
    }


def build_route_geometry(waypoints: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Builds the combined road geometry for an ordered list of waypoints by stitching
    per-segment OSRM routes. Falls back to a straight-line polyline if any segment
    fails, and reports the worst-case source used.
    """
    if not waypoints:
        return {"distance_km": 0.0, "duration_min": 0.0, "geometry": [], "source": "none"}

    total_km = 0.0
    total_min = 0.0
    geometry: List[List[float]] = []
    source = "osrm"

    for i in range(len(waypoints) - 1):
        a, b = waypoints[i], waypoints[i + 1]
        try:
            seg = osrm_route(a["lat"], a["lng"], b["lat"], b["lng"])
            if i == 0:
                geometry = list(seg["geometry"])
            else:
                # Drop the duplicate join vertex to keep the polyline continuous.
                geometry.extend(seg["geometry"][1:])
            total_km += seg["distance_km"]
            total_min += seg["duration_min"]
        except Exception:
            source = "haversine_fallback"
            straight = haversine_km(a["lat"], a["lng"], b["lat"], b["lng"])
            total_km += straight
            total_min += (straight / _FALLBACK_AVG_KMH) * 60.0
            if not geometry:
                geometry = [[a["lng"], a["lat"]]]
            geometry.append([b["lng"], b["lat"]])

    if geometry and geometry[0] != [waypoints[0]["lng"], waypoints[0]["lat"]]:
        geometry.insert(0, [waypoints[0]["lng"], waypoints[0]["lat"]])

    return {
        "distance_km": round(total_km, 3),
        "duration_min": round(total_min, 2),
        "geometry": geometry,
        "source": source,
    }
