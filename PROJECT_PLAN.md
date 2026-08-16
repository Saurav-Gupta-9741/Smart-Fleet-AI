# 📋 AETHERFLEET AI — Project Plan & Implementation Tracker

> **Goal:** Rebuild a focused, working platform around the SIH 2026 problem statement:
> *"Real-time fleet monitoring, route optimization, load allocation, and shipment tracking to improve operational efficiency and resource utilization across logistics networks."*

---

## 🎯 Core Feature Map (Problem Statement → Deliverables)

| # | Problem Requirement | Deliverable | Status |
|---|---|---|---|
| 1 | Real-time fleet monitoring | Live map, vehicle status, speed, fuel, cargo | ⚠️ Partial |
| 2 | Route optimization | CVRP solver, road-aware, cost-based | 🔴 Broken / Naive |
| 3 | Load allocation | Cargo-to-vehicle assignment (weight + volume) | ⚠️ Over-engineered |
| 4 | Shipment tracking | Order lifecycle, milestones, ETA | 🔴 Missing |

---

## 🗑️ Section A: Features to REMOVE

> These features are **unrelated to the problem statement** and dilute the project's focus.
> Removing them frees ~60% of backend modules and ~8 frontend components.

| # | Feature | Files to Remove | Reason |
|---|---|---|---|
| A1 | **Acoustic Engine Diagnostics (FFT)** | `backend/app/acoustic_diagnostics.py`, `frontend/src/components/AcousticDiagnostics.tsx` | Predictive maintenance — not logistics coordination. Fake FFT data, no real audio processing. |
| A2 | **V2V Aerodynamic Platooning** | `V2VPlatooning.tsx`, platooning logic in `data_generator.py` | Autonomous driving / fuel-efficiency research. Zero relation to fleet coordination. |
| A3 | **Voice AI Copilot** | `VoiceCopilot.tsx` | Driver HMI convenience. Not in problem statement. Web Speech API only, no real AI. |
| A4 | **Driver Fatigue Sentinel (EAR/PERCLOS)** | `EdgeFatigueMonitor.tsx` | Biometric safety compliance — separate domain. Simulated, no real video processing. |
| A5 | **EKF Dead Reckoning Simulator** | `backend/app/dead_reckoning.py`, `DeadReckoningSim.tsx` | Research-grade signal processing. "Real-time monitoring" needs simple last-position + speed×time interpolation, not EKF. |

**After removals:**
- Backend: 6 modules → **2 modules** (`vrp_solver.py`, `bin_packing_3d.py`) + core (`main.py`, `data_generator.py`, `database.py`)
- Frontend: 13 components → **5 components** (`CommandCenter`, `RouteOptimizer`, `Cargo3DPacker`, `CustomerTracking`, `Navbar`)

---

## 🔧 Section B: Over-Engineered Features to SIMPLIFY

> These serve the problem statement but are implemented with unnecessary complexity.
> Simplify them to be **real, working, and focused**.

| # | Feature | Current State | Simplified Target |
|---|---|---|---|
| B1 | **3D Isometric Bin Packing** | Shelf packing + CoG + axle moments + lateral tilt — a warehouse robotics problem | **Weight & volume allocation** — assign cargo items to vehicles by weight capacity + volume fit. 2D check (weight, volume) is sufficient. Keep simple 3D fit check for realism but drop axle/CoG math. |
| B2 | **Cold-Chain Thermal Model** | Fourier heat-transfer with conduction + infiltration coefficients | **Temperature threshold alerts** — track cargo temp per shipment, alert when out of range. Simple rule-based, not a physics simulation. |
| B3 | **Road Hazard Radar** | Crowdsourced 3-axis accelerometer pothole detection + OBD-II CAN | **Road segment flags** — simple `avoid: true/false` per road segment in routing input. No accelerometer. |
| B4 | **Global Event Ticker** | `GlobalEventTicker.tsx` — decorative event feed | **Alert feed** — real operational alerts (temp breach, delay, reassignment) pushed via WebSocket. |

---

## 🔴 Section C: Missing / Under-Baked Features to BUILD

> These are **required by the problem statement** but currently missing or non-functional.

### C1. Fix the VRP Route Optimizer 🔴

**Current bugs:**
- Each vehicle gets only ONE savings pair (due to `break` after first match)
- Uses straight-line haversine distances, not road network
- `avoidTraffic` / `avoidLowBridges` fields accepted but ignored
- No time-window constraints
- 2-Opt recalculates full route distance O(n) per swap → O(n³) total

**Target implementation:**
```
┌─────────────────────────────────────────────────────────┐
│  POST /api/optimize-route                               │
│  Input:  depot, customers[], fleet[], mode              │
│  Output: routes[], summary{distance, time, cost}        │
│                                                         │
│  Algorithm:                                             │
│  1. Build distance matrix (OSRM/Valhalla or haversine)  │
│  2. Clarke-Wright savings — build full routes per       │
│     vehicle (no early break, iterate all savings)        │
│  3. 2-Opt local search (delta evaluation, not full)      │
│  4. 3-Opt cross-route move (optional for high_precision) │
│  5. Time-window feasibility check                        │
│  6. Cost model: distance × fuel_rate + service_time      │
└─────────────────────────────────────────────────────────┘
```

**Implementation steps:**
1. [ ] Fix `solve_vrp_problem`: remove `break`, build multi-stop routes per vehicle
2. [ ] Implement delta-based 2-Opt evaluation (O(1) per swap, not O(n))
3. [ ] Add time-window feasibility pruning
4. [ ] Add cost model (fuel rate, service time, toll)
5. [ ] Add `POST /api/re-route` endpoint for dynamic re-planning
6. [ ] Test with 50+ customer orders

---

### C2. Shipment Tracking State Machine 🔴

**Currently missing entirely.** No order/shipment entity exists.

**Target implementation:**
```
┌─────────────────────────────────────────────────────────────┐
│  Shipment State Machine                                      │
│                                                             │
│  CREATED → ASSIGNED → PICKED_UP → IN_TRANSIT →             │
│  AT_HUB → OUT_FOR_DELIVERY → DELIVERED                     │
│                                  ↘ FAILED                   │
│                                                             │
│  Each transition stores:                                     │
│  - timestamp, vehicle_id, driver_id, location, notes        │
│  - ETA (calculated from current position + speed)           │
│  - SLA deadline (customer-specified)                        │
│                                                             │
│  DB Table: shipments                                         │
│  - id, customer_id, origin_lat/lng, dest_lat/lng            │
│  - status, assigned_vehicle, created_at                      │
│  - eta_minutes, sla_deadline, priority                       │
│                                                             │
│  DB Table: shipment_events                                   │
│  - id, shipment_id, status, timestamp, vehicle_id            │
│  - lat, lng, notes, triggered_by                             │
└─────────────────────────────────────────────────────────────┘
```

**Implementation steps:**
1. [ ] Define `shipment` and `shipment_events` tables in `database.py`
2. [ ] Add API: `POST /api/shipments` (create), `GET /api/shipments/{id}` (track), `PATCH /api/shipments/{id}/status` (advance state)
3. [ ] Add ETA calculation (current position → destination, using speed)
4. [ ] Add milestone geofence: trigger status change when vehicle enters radius
5. [ ] Build `CustomerTracking.tsx`: timeline view of shipment milestones
6. [ ] Push shipment status changes via WebSocket alert channel

---

### C3. Bidirectional WebSocket Control 🔴

**Currently:** Server → Client only (2s broadcast). Clients cannot send commands.

**Target implementation:**
```
┌─────────────────────────────────────────────────────────────┐
│  WebSocket Protocol: /ws/telemetry                          │
│                                                             │
│  Server → Client (broadcast, 2s):                            │
│  { "type": "telemetry", "vehicles": [...], "alerts": [...] }│
│                                                             │
│  Client → Server (commands):                                 │
│  { "type": "assign_vehicle", "shipment_id": "...",          │
│    "vehicle_id": "..." }                                     │
│  { "type": "reroute", "shipment_id": "...",                 │
│    "avoid": ["segment_3"] }                                  │
│  { "type": "report_status", "shipment_id": "...",           │
│    "status": "PICKED_UP", "lat": ..., "lng": ... }          │
│  { "type": "acknowledge_alert", "alert_id": "..." }          │
│                                                             │
│  Server → Client (event-driven, immediate):                  │
│  { "type": "alert", "severity": "critical",                 │
│    "message": "Cargo temp 4.2°C — exceeds 2°C limit",       │
│    "shipment_id": "..." }                                    │
└─────────────────────────────────────────────────────────────┘
```

**Implementation steps:**
1. [ ] Refactor WebSocket to accept and parse client messages
2. [ ] Add command handlers: `assign_vehicle`, `reroute`, `report_status`
3. [ ] Add event-driven alert channel (separate from 2s broadcast)
4. [ ] Add client-side command dispatch in `CommandCenter.tsx`
5. [ ] Test: dispatcher assigns vehicle → driver HUD shows new route

---

### C4. Load Allocation (Simplified) ⚠️

**Current:** Full 3D packing with axle moments — overkill.
**Target:** Weight + volume constraint solver.

**Implementation steps:**
1. [ ] Simplify `bin_packing_3d.py` → `load_allocator.py`
2. [ ] Input: vehicles with capacity, cargo items with weight + volume
3. [ ] Output: which items go on which vehicle, utilization %
4. [ ] Add: "does it fit?" check (2D: weight ≤ capacity, volume ≤ container vol)
5. [ ] Keep basic 3D fit for realism (l×w×h check) but drop CoG/axle math
6. [ ] Update `Cargo3DPacker.tsx` to show weight/volume allocation per vehicle

---

### C5. Real-Time Fleet Monitoring (Complete) ⚠️

**Currently:** Basic map + vehicle dots. Missing:
- No fuel/battery depletion prediction
- No speed trend / anomaly detection
- No "vehicle offline" detection with last-known-position fallback
- No vehicle health summary

**Implementation steps:**
1. [ ] Add fuel/battery range prediction (current level × efficiency × route distance)
2. [ ] Add "vehicle offline" status with last-seen timestamp
3. [ ] Add speed anomaly flag (sudden spike/drop > 30% in 10s window)
4. [ ] Add vehicle health card: fuel, battery, cargo temp, last ping
5. [ ] Build dashboard KPIs: total vehicles online, avg speed, active shipments, delays

---

### C6. Authentication & Role Isolation ⚠️

**Currently:** Zero auth. `allow_origins=["*"]`. All endpoints public.

**Target:** 3 roles per problem statement (dispatcher, driver, consignee).

**Implementation steps:**
1. [ ] Add JWT auth: `POST /api/auth/login` → token
2. [ ] Role-based access:
   - **Dispatcher**: full access (create shipments, assign, re-route, view all)
   - **Driver**: own vehicle data, accept/reject assignment, report status
   - **Consignee**: read-only tracking of their shipments
3. [ ] Add middleware to validate JWT + role per endpoint
4. [ ] Build simple login page + role selector

---

### C7. Re-Routing API 🆕

**Problem statement:** "delays" is explicitly mentioned. Zero re-routing exists.

**Implementation steps:**
1. [ ] `POST /api/re-route` — input: shipment_id, disruption (traffic/breakdown/weather)
2. [ ] Re-run VRP solver with current position as new depot
3. [ ] Return updated waypoints + new ETA
4. [ ] Push re-route notification to driver HUD via WebSocket

---

## 📐 Section D: Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| **DB** | SQLite → keep for demo, add PostgreSQL for production | SQLite is fine for SIH demo (single server, < 10k pings). Note in README that production needs TimescaleDB. |
| **Routing distances** | Haversine (straight-line) for demo + OSRM for production | OSRM requires a server; haversine × 1.3 (detour factor) is a reasonable demo approximation |
| **WebSocket** | Single `/ws/telemetry` endpoint, bidirectional | Simple, works for demo. Split into `/ws/telemetry` + `/ws/commands` only if needed |
| **Alerts** | Event-driven (immediate) + periodic broadcast (2s) | Two channels: critical alerts pushed immediately, telemetry on 2s cycle |
| **Frontend** | Keep Vite + React + Tailwind | Already working, no need to change |
| **Testing** | `test_all_endpoints.py` + pytest for solver | Keep existing test file, add unit tests for VRP solver edge cases |

---

## 📅 Section E: Implementation Phases

### Phase 1: Cleanup & Core Fixes (Days 1-2)
- [ ] Remove 5 irrelevant features (Section A)
- [ ] Simplify 3D packing → load allocation (B1)
- [ ] Fix VRP solver: multi-stop routes, delta 2-Opt, cost model (C1)
- [ ] Update `data_generator.py`: remove platooning, add shipments
- [ ] Update `main.py`: remove deleted endpoints, add shipment endpoints

### Phase 2: Shipment Tracking & Monitoring (Days 3-4)
- [ ] Build shipment state machine + DB tables (C2)
- [ ] Build `CustomerTracking.tsx` timeline (C2)
- [ ] Complete fleet monitoring dashboard KPIs (C5)
- [ ] Build alert feed (replace GlobalEventTicker) (B4)

### Phase 3: Control & Coordination (Days 5-6)
- [ ] Bidirectional WebSocket (C3)
- [ ] Re-routing API (C7)
- [ ] Driver assignment workflow (C3)
- [ ] Load allocation API (C4)

### Phase 4: Auth & Polish (Day 7)
- [ ] JWT auth + role-based access (C6)
- [ ] Login page + role selector
- [ ] Update README with accurate feature list
- [ ] End-to-end test: create shipment → assign → track → deliver
- [ ] Clean up dead code, fix imports, lint

---

## 📊 Section F: Success Metrics (vs. Problem Statement)

| Metric | Target |
|---|---|
| Real-time fleet monitoring | ✅ Live map + KPIs + alerts + vehicle health |
| Route optimization | ✅ CVRP with < 50ms solve time for 50 orders, 15%+ distance savings |
| Load allocation | ✅ Weight + volume assignment across fleet, utilization > 80% |
| Shipment tracking | ✅ 7-state lifecycle, milestones, ETA, customer view |
| Stakeholder coordination | ✅ 3 roles, bidirectional commands, alerting |
| Code focus | ✅ < 10 frontend components, < 6 backend modules |

---

## 📝 Notes & References

- Problem statement: `problem_statement.md`
- Current backend: `backend/app/`
- Current frontend: `frontend/src/components/`
- SIH 2026 submission deadline: TBD
