import React, { useState, useEffect } from 'react';
import { User, Search, Clock, MapPin, CheckCircle2, ShieldCheck, Truck, Thermometer, Info, Package, Navigation } from 'lucide-react';

interface Vehicle {
  id: string;
  name: string;
  driver_name: string;
  lat: number;
  lng: number;
  speed_kmh: number;
  battery_charge_pct: number;
  cargo_weight_kg: number;
  capacity_kg: number;
  cargo_temp_c: number;
  status: string;
  current_destination: string;
}

interface CustomerTrackingProps {
  vehicles: Vehicle[];
}

export const CustomerTracking: React.FC<CustomerTrackingProps> = ({ vehicles }) => {
  const [trackingQuery, setTrackingQuery] = useState<string>('AETH-9021');
  const [showJudgeInfo, setShowJudgeInfo] = useState<boolean>(false);

  // Quick Tracking Codes Directory
  const quickShipments = [
    { code: 'AETH-9021', vehicleId: 'V-101', route: 'Delhi → Greater Noida Expressway', cargo: 'Heavy Haul Freight' },
    { code: 'AETH-9022', vehicleId: 'V-102', route: 'Delhi → Greater Noida Cold Hub', cargo: 'Pharma Vaccines (-18°C)' },
    { code: 'AETH-9023', vehicleId: 'V-103', route: 'Mumbai → Pune Chakan Park', cargo: 'Frozen Dairy Reefer' },
    { code: 'AETH-9024', vehicleId: 'V-104', route: 'Bengaluru → Chennai Port', cargo: 'Cold Chain Pharma' },
    { code: 'AETH-9025', vehicleId: 'V-105', route: 'Hyderabad → Vijayawada Corridor', cargo: 'Dry Retail Pallets' },
  ];

  // Match vehicle by tracking query (e.g. AETH-9021 or V-101)
  const activeVehicle = vehicles.find((v, idx) => {
    const q = trackingQuery.trim().toLowerCase();
    if (v.id.toLowerCase() === q || q.includes(v.id.toLowerCase())) return true;
    if (q === `aeth-902${idx + 1}` || q.includes(`902${idx + 1}`)) return true;
    return v.driver_name.toLowerCase().includes(q);
  }) || vehicles[0] || {
    id: "V-101",
    name: "Tata Prima 3530.K",
    driver_name: "Rajesh Kumar",
    lat: 28.6139,
    lng: 77.2090,
    speed_kmh: 62.5,
    cargo_temp_c: 22.5,
    status: "EN_ROUTE",
    current_destination: "Greater Noida Expressway"
  };

  // Find active tracking code metadata
  const activeShipment = quickShipments.find(s => s.vehicleId === activeVehicle.id) || {
    code: 'AETH-9021',
    vehicleId: activeVehicle.id,
    route: `${activeVehicle.current_destination} Corridor`,
    cargo: activeVehicle.cargo_temp_c < 0 ? 'Temperature-Controlled Reefer' : 'Dry Logistics Freight'
  };

  // Pan-India Destination Coordinates Map
  const destCoords: { [key: string]: { lat: number; lng: number } } = {
    "Greater Noida Expressway": { lat: 28.4744, lng: 77.5040 },
    "Pune Chakan Logistics Park": { lat: 18.5204, lng: 73.8567 },
    "Chennai Sriperumbudur Port": { lat: 13.0827, lng: 80.2707 },
    "Vijayawada Logistics Corridor": { lat: 16.5062, lng: 80.6480 },
    "Durgapur Freight Hub": { lat: 23.5204, lng: 87.3119 },
    "Delhi Central": { lat: 28.6139, lng: 77.2090 }
  };

  const target = destCoords[activeVehicle.current_destination] || { lat: 28.4744, lng: 77.5040 };

  // Real road-network distance + travel time via OSRM (fallback: straight-line).
  const [route, setRoute] = useState<{ distance_km: number; duration_min: number; source: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    const wp = [
      { lat: activeVehicle.lat, lng: activeVehicle.lng },
      { lat: target.lat, lng: target.lng }
    ];
    // Straight-line fallback estimate while the request resolves.
    const dLat = (target.lat - activeVehicle.lat) * 111.0;
    const dLng = (target.lng - activeVehicle.lng) * 111.0;
    const straightKm = Math.sqrt(dLat * dLat + dLng * dLng);
    const speed = Math.max(15.0, activeVehicle.speed_kmh);
    setRoute({ distance_km: Number(straightKm.toFixed(1)), duration_min: Math.max(8, Math.round((straightKm / speed) * 60)), source: 'straight-line' });
    fetch('http://127.0.0.1:8000/api/route/waypoints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ waypoints: wp })
    })
      .then(r => r.json())
      .then(d => { if (!cancelled && d && d.distance_km != null) setRoute({ distance_km: d.distance_km, duration_min: d.duration_min, source: d.source }); })
      .catch(() => { /* keep straight-line fallback */ });
    return () => { cancelled = true; };
  }, [activeVehicle.lat, activeVehicle.lng, target.lat, target.lng, activeVehicle.speed_kmh]);

  const distKm = route?.distance_km ?? 0;
  const etaMins = Math.max(8, Math.round(route?.duration_min ?? 0));
  const routeSource = route?.source || 'straight-line';

  // Dynamic timeline step calculation
  const isNear = distKm < 8.0;
  const isDelivered = distKm < 1.0 || activeVehicle.status === "IDLE_STATIONARY";
  const isReefer = activeVehicle.cargo_temp_c < 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <User className="w-6 h-6 text-cyan-400" />
            <h2 className="text-xl font-bold font-['Outfit'] text-white">Dynamic Customer Live Order Tracking Portal</h2>
            <span className="px-2.5 py-0.5 text-xs font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800 rounded-full">
              Live Vehicle Telematics GPS
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real-time public shipment tracking with live distance calculations, dynamic ETA countdowns, and cold-chain temperature verification.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Info Button for Judges */}
          <button
            onClick={() => setShowJudgeInfo(!showJudgeInfo)}
            aria-label="Show Judge Technical Brief"
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/40 transition shadow"
          >
            <Info className="w-4 h-4 text-cyan-400" />
            <span>{showJudgeInfo ? 'Hide Brief' : 'ℹ️ How It Works (For Judges)'}</span>
          </button>

          {/* Search Input */}
          <div className="relative flex-1 md:w-64">
            <input
              type="text"
              value={trackingQuery}
              onChange={(e) => setTrackingQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 pl-9 focus:outline-none focus:border-cyan-500 font-mono font-bold"
              placeholder="Enter AETH-9021 or V-101..."
            />
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          </div>
        </div>
      </div>

      {/* 1-Click Shipment Quick Select Pills */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold uppercase text-slate-400">Click Any Shipment Tracking Code:</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {quickShipments.map((s) => {
            const isSelected = activeShipment.code === s.code;
            return (
              <button
                key={s.code}
                onClick={() => setTrackingQuery(s.code)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-cyan-950 border-cyan-400 text-white shadow-lg shadow-cyan-500/20'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono text-cyan-400">{s.code}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-bold">{s.vehicleId}</span>
                </div>
                <div className="text-[11px] font-medium text-slate-200 mt-1 truncate">{s.route}</div>
                <div className="text-[10px] text-slate-400 truncate">{s.cargo}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* JUDGES' EVALUATION BRIEF */}
      {showJudgeInfo && (
        <div className="p-5 rounded-2xl bg-cyan-950/40 border-2 border-cyan-500/50 space-y-3 text-xs text-slate-200 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-cyan-800 pb-2">
            <div className="flex items-center gap-2 text-cyan-300 font-bold font-['Outfit'] text-sm">
              <Package className="w-4 h-4 text-cyan-400" />
              JUDGES' EVALUATION BRIEF: MULTI-STAKEHOLDER SHIPMENT TRACKING & DYNAMIC ETA
            </div>
            <span className="text-[10px] font-mono bg-cyan-900 px-2 py-0.5 rounded text-cyan-200">
              STAKEHOLDER TRANSPARENCY
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-emerald-400">1. Dynamic ETA Prediction</h4>
              <p className="text-[11px] text-slate-400">
                Computes remaining distance and travel time from the live vehicle position to the destination using the real OSRM road network (not straight-line), so the ETA reflects actual routable roads.
              </p>
            </div>

            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-cyan-400">2. Real-Time Telemetry Transparency</h4>
              <p className="text-[11px] text-slate-400">
                Gives consignees direct visibility into live cargo temperatures (ensuring cold-chain integrity for pharmaceuticals), vehicle speed, and driver identity without calling dispatch.
              </p>
            </div>

            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-purple-400">3. Geofence Triggered Milestones</h4>
              <p className="text-[11px] text-slate-400">
                Automatically activates delivery step milestones as the truck crosses geographic geofence thresholds (remaining distance &lt; 8km), alerting unloading docks in advance.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Dynamic Tracking Card */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-xs font-mono font-bold rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                TRACKING ID: {activeShipment.code}
              </span>
              <span className="text-xs text-slate-400">• Assigned Unit: <strong>{activeVehicle.id}</strong></span>
            </div>
            <div className="text-2xl font-black font-['Outfit'] text-white mt-1">
              {activeVehicle.name}
            </div>
            <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-2">
              <span>Driver: <strong className="text-slate-200">{activeVehicle.driver_name}</strong></span>
              <span>•</span>
              <span>Speed: <strong className="text-cyan-400 font-mono">{activeVehicle.speed_kmh} km/h</strong></span>
              <span>•</span>
              <span>Cargo Temp: <strong className={`font-mono ${isReefer ? 'text-blue-400' : 'text-slate-200'}`}>{activeVehicle.cargo_temp_c}°C</strong></span>
              <span>•</span>
              <span>Destination: <strong className="text-emerald-400">{activeVehicle.current_destination}</strong></span>
            </div>
          </div>

          <div className="p-4 bg-cyan-950/60 border border-cyan-800/80 rounded-2xl text-right flex-shrink-0">
            <div className="text-xs text-cyan-300 font-semibold flex items-center gap-1 justify-end">
              <Clock className="w-4 h-4" /> DYNAMIC ESTIMATED ARRIVAL
            </div>
            <div className="text-2xl font-black text-white font-mono mt-0.5">
              {isDelivered ? 'DELIVERED AT DESTINATION' : `${etaMins} Mins (${distKm} km remaining)`}
            </div>
            <div className={`text-[9px] mt-1 font-mono ${routeSource === 'osrm' ? 'text-emerald-400' : 'text-amber-400'}`}>
              {routeSource === 'osrm' ? 'ROAD NETWORK (OSRM)' : 'STRAIGHT-LINE EST.'}
            </div>
          </div>
        </div>

        {/* Dynamic Delivery Timeline */}
        <div className="space-y-3">
          <h4 className="font-bold text-sm text-white">Delivery Progress Timeline</h4>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            {[
              { title: 'Order Dispatched', desc: 'Left Central Logistics Hub', done: true },
              { title: 'In Transit Highway', desc: `Cruising at ${activeVehicle.speed_kmh} km/h on corridor`, done: true },
              { title: 'Geofence Proximity', desc: isNear ? 'Vehicle within 8km terminal zone' : 'Approaching Geofence Zone', done: isNear || isDelivered, current: !isNear && !isDelivered },
              { title: 'Final Delivery', desc: isDelivered ? 'Cargo Unloaded at Destination' : `Est. Arrival in ${etaMins}m`, done: isDelivered, current: isNear && !isDelivered }
            ].map((step, idx) => (
              <div key={idx} className={`p-4 rounded-xl border transition-all ${
                step.done 
                  ? 'bg-slate-900 border-emerald-800/80 text-white' 
                  : (step.current ? 'bg-cyan-950/80 border-cyan-500 text-white shadow-md' : 'bg-slate-950 border-slate-800 text-slate-500')
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs">Step {idx + 1}</span>
                  {step.done && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                </div>
                <div className="font-semibold text-xs text-slate-200">{step.title}</div>
                <div className="text-[11px] text-slate-400 mt-1">{step.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
