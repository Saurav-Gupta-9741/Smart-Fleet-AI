import urllib.request
import json

BASE_URL = "http://127.0.0.1:8000"

def test_get(endpoint):
    req = urllib.request.Request(f"{BASE_URL}{endpoint}")
    with urllib.request.urlopen(req) as res:
        data = json.loads(res.read().decode('utf-8'))
        print(f"[OK] GET {endpoint} -> Status 200 OK | Response keys: {list(data.keys())}")
        return data

def test_post(endpoint, payload):
    req_data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(f"{BASE_URL}{endpoint}", data=req_data, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req) as res:
        data = json.loads(res.read().decode('utf-8'))
        print(f"[OK] POST {endpoint} -> Status 200 OK | Response keys: {list(data.keys())}")
        return data

if __name__ == "__main__":
    print("Running End-to-End API Integration Tests...\n")
    test_get("/")
    test_get("/api/fleet/vehicles")
    test_get("/api/fleet/potholes")
    test_get("/api/v2v/platoons")
    
    # Test VRP
    test_post("/api/optimize-route", {
        "depot": {"lat": 28.6139, "lng": 77.2090},
        "customers": [{"id": "C1", "lat": 28.5355, "lng": 77.3410, "demand_kg": 400}],
        "fleet": [{"id": "V1", "capacity_kg": 1000}],
        "mode": "balanced"
    })
    
    # Test EKF
    test_post("/api/dead-reckoning/simulate", {"total_steps": 60, "tunnel_start": 20, "tunnel_end": 40})
    
    # Test 3D Packing
    test_post("/api/pack-3d", {
        "container_dim": {"length_cm": 600, "width_cm": 240, "height_cm": 240},
        "max_weight_kg": 4000,
        "items": [{"id": "P1", "l": 100, "w": 80, "h": 80, "weight_kg": 200}]
    })

    # Test Cold Chain
    test_post("/api/cold-chain/simulate", {
        "ambient_temp_c": 38.0, "target_temp_c": -18.0, "door_opened_mins": 10.0,
        "refrigeration_power_pct": 80.0, "cargo_type": "Pharma"
    })

    print("\nALL BACKEND ENDPOINTS PASSED END-TO-END VERIFICATION PERFECTLY!")
