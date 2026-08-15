import React, { useState, useEffect, useMemo } from 'react';
import { 
  Truck, 
  Navigation, 
  Battery, 
  Fuel, 
  Thermometer, 
  Zap, 
  AlertTriangle, 
  ShieldCheck, 
  Mic, 
  Volume2, 
  Radio, 
  Compass, 
  Clock,
  PhoneCall,
  Sun,
  Moon,
  ChevronRight
} from 'lucide-react';
import { VoiceCopilot } from './VoiceCopilot';

interface Vehicle {
  id: string;
  name: string;
  driver_name: string;
  lat: number;
  lng: number;
  speed_kmh: number;
  battery_charge_pct: number;
  fuel_level_pct?: number;
  cargo_weight_kg: number;
  capacity_kg: number;
  cargo_temp_c: number;
  driver_fatigue: string;
  status: string;
  current_destination: string;
  signal_status: string;
  platoon_id?: string | null;
}

interface DriverCockpitProps {
  vehicles: Vehicle[];
  selectedVehicleId?: string;
  onSelectVehicle?: (v: Vehicle) => void;
}

export const DriverCockpit: React.FC<DriverCockpitProps> = ({ 
  vehicles, 
  selectedVehicleId, 
  onSelectVehicle 
}) => {
  const [activeDriverId, setActiveDriverId] = useState<string>(selectedVehicleId || vehicles[0]?.id || 'V-101');
  const [nightMode, setNightMode] = useState<boolean>(true);
  const [potholes, setPotholes] = useState<any[]>([]);
  const [platooningLocked, setPlatooningLocked] = useState<boolean>(false);
  const [sosActive, setSosActive] = useState<boolean>(false);
  const [hazardReported, setHazardReported] = useState<boolean>(false);

  // Sync active driver with vehicles list or prop
  useEffect(() => {
    if (selectedVehicleId) {
      setActiveDriverId(selectedVehicleId);
    } else if (vehicles.length > 0 && !vehicles.some(v => v.id === activeDriverId)) {
      setActiveDriverId(vehicles[0].id);
    }
  }, [selectedVehicleId, vehicles]);

  // Fetch live crowdsourced road hazards from backend
  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/fleet/potholes')
      .then(res => res.json())
      .then(data => setPotholes(data.potholes || []))
      .catch(err => console.warn('Hazard fetch error:', err));
  }, []);

  const currentTruck = useMemo(() => {
    return vehicles.find(v => v.id === activeDriverId) || vehicles[0] || {
      id: 'V-101',
      name: 'Tata Prima 3530.K',
      driver_name: 'Rajesh Kumar',
      lat: 28.6139,
      lng: 77.2090,
      speed_kmh: 62.5,
      battery_charge_pct: 88,
      fuel_level_pct: 74,
      cargo_weight_kg: 3400,
      capacity_kg: 4000,
      cargo_temp_c: -18.4,
      driver_fatigue: 'ALERT',
      status: 'EN_ROUTE',
      current_destination: 'Greater Noida Expressway',
      signal_status: '5G_CARRIER_LOCK'
    };
  }, [vehicles, activeDriverId]);

  // Dynamic calculations from real vehicle state
  const speedLimit = currentTruck.speed_kmh > 70 ? 80 : 65;
  const isSpeeding = currentTruck.speed_kmh > speedLimit;
  const isReefer = currentTruck.cargo_temp_c < 0;

  // Nearby platoon peer candidate (e.g. any other vehicle on fleet)
  const nearbyPeer = useMemo(() => {
    return vehicles.find(v => v.id !== currentTruck.id) || null;
  }, [vehicles, currentTruck.id]);

  // Nearest pothole distance (rough approximation in meters from coords)
  const nearestPothole = useMemo(() => {
    if (!potholes.length) return null;
    return potholes[0];
  }, [potholes]);

  const handleReportPothole = () => {
    setHazardReported(true);
    // Visual confirmation timeout
    setTimeout(() => setHazardReported(false), 4000);
  };

  return (
    <div className={`space-y-5 transition-colors duration-300 ${nightMode ? 'text-slate-100' : 'text-slate-900'}`}>
      {/* Top Driver Header & Vehicle Switcher */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800/80 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="p-3 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-2xl text-white shadow-lg shadow-cyan-500/20">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black font-['Outfit'] text-white tracking-wide">
                IN-CAB DRIVER COCKPIT HUD
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-cyan-950 text-cyan-400 border border-cyan-800">
                TABLET & CAB MODE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Assigned Vehicle: <strong className="text-cyan-300">{currentTruck.id}</strong> • Driver: <strong className="text-slate-200">{currentTruck.driver_name}</strong>
            </p>
          </div>
        </div>

        {/* Vehicle Quick Switcher Dropdown (Touch Friendly) */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">Switch Truck:</span>
            <select
              value={activeDriverId}
              onChange={(e) => {
                setActiveDriverId(e.target.value);
                const found = vehicles.find(v => v.id === e.target.value);
                if (found && onSelectVehicle) onSelectVehicle(found);
              }}
              aria-label="Select active truck for driver HUD"
              className="bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 font-bold focus:outline-none focus:border-cyan-500 cursor-pointer min-h-[44px]"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} - {v.driver_name} ({v.name})
                </option>
              ))}
            </select>
          </div>

          {/* Day / Night Glare Protection Switch */}
          <button
            onClick={() => setNightMode(!nightMode)}
            aria-label="Toggle Night Glare Mode"
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white transition min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {nightMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-cyan-400" />}
          </button>
        </div>
      </div>

      {/* Main HUD Cockpit Grid (Mobile & Tablet Optimized) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* LEFT COLUMN: Large High-Contrast Speedometer & Navigation (7 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          
          {/* GIANT GLANCEABLE SPEEDOMETER CARD */}
          <div className="glass-panel p-6 rounded-3xl border-2 border-slate-800 bg-gradient-to-b from-slate-900/90 to-slate-950/90 shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-cyan-400 animate-spin" style={{ animationDuration: '10s' }} />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">TELEMETRIC SPEEDOMETER</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-purple-400 bg-purple-950/80 px-2.5 py-1 rounded-lg border border-purple-800 flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5" /> {currentTruck.signal_status}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 py-2">
              {/* Massive Speed Display */}
              <div className="flex items-baseline gap-3">
                <span className={`text-7xl sm:text-8xl font-black font-['Outfit'] tracking-tight ${
                  isSpeeding ? 'text-rose-500 animate-pulse' : 'text-cyan-400'
                }`}>
                  {Math.round(currentTruck.speed_kmh)}
                </span>
                <div className="flex flex-col">
                  <span className="text-xl font-bold text-slate-400 font-mono">KM/H</span>
                  <span className="text-[11px] text-slate-500">LIVE SENSOR SPEED</span>
                </div>
              </div>

              {/* Speed Limit Gauge Badge */}
              <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-950 border-2 border-slate-700 min-w-[130px]">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">SPEED LIMIT</span>
                <span className="text-4xl font-black font-['Outfit'] text-amber-400">{speedLimit}</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded mt-1 ${
                  isSpeeding ? 'bg-rose-950 text-rose-300' : 'bg-emerald-950 text-emerald-300'
                }`}>
                  {isSpeeding ? 'OVER LIMIT' : 'OPTIMAL'}
                </span>
              </div>
            </div>

            {/* Fuel & Battery Energy Bar */}
            <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-slate-800">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <Battery className="w-4 h-4" /> Battery Telemetry
                  </span>
                  <span className="font-mono text-white">{currentTruck.battery_charge_pct}%</span>
                </div>
                <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-emerald-500 to-cyan-400 h-full rounded-full transition-all duration-500"
                    style={{ width: `${currentTruck.battery_charge_pct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-amber-400">
                    <Fuel className="w-4 h-4" /> Fuel Reserve
                  </span>
                  <span className="font-mono text-white">{currentTruck.fuel_level_pct || 74}%</span>
                </div>
                <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-amber-500 to-orange-400 h-full rounded-full transition-all duration-500"
                    style={{ width: `${currentTruck.fuel_level_pct || 74}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* TURN-BY-TURN WAYPOINT BANNER */}
          <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/80 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3.5 bg-gradient-to-tr from-cyan-600 to-blue-600 rounded-2xl text-white shadow-lg">
                <Navigation className="w-6 h-6 transform rotate-45" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-cyan-400 tracking-wider">ACTIVE WAYPOINT</span>
                <h3 className="text-lg font-bold text-white font-['Outfit']">{currentTruck.current_destination}</h3>
                <p className="text-xs text-slate-400">Logistics Corridor Route • High Efficiency Waypoint</p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-500 font-medium">ESTIMATED ETA</span>
              <div className="text-xl font-black font-['Outfit'] text-emerald-400">
                {Math.max(12, Math.round(180 / Math.max(1, currentTruck.speed_kmh)) * 10)} MINS
              </div>
            </div>
          </div>

          {/* CROWDSOURCED ROAD HAZARD & POTHOLE RADAR PROXIMITY CARD */}
          <div className="glass-panel p-5 rounded-3xl border border-amber-500/30 bg-amber-950/20 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-400 animate-bounce" />
                <h3 className="text-sm font-bold font-['Outfit'] text-amber-300">
                  ROAD HAZARD PROXIMITY RADAR
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-900/60 text-amber-200 border border-amber-700">
                PERVASIVE ACCELEROMETER MESH
              </span>
            </div>

            <p className="text-xs text-slate-300">
              {nearestPothole ? (
                <>Upcoming road hazard reported <strong>~450m ahead</strong> on active corridor (Severity: <span className="text-rose-400 font-bold">{nearestPothole.severity || 'HIGH'}</span> • G-Force: <span className="text-amber-300 font-bold">{nearestPothole.g_force}G</span>).</>
              ) : (
                'Corridor radar clear. No immediate surface anomalies detected in 2km radius.'
              )}
            </p>

            {/* 1-Tap Quick Hazard Report Button (56px+ Touch Target) */}
            <button
              onClick={handleReportPothole}
              aria-label="Tap to report road hazard or pothole"
              className={`w-full min-h-[56px] py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95 ${
                hazardReported 
                  ? 'bg-emerald-600 text-white shadow-emerald-600/30'
                  : 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-amber-600/25'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
              {hazardReported ? '✓ HAZARD BROADCASTED TO FLEET MESH!' : '🚨 1-TAP REPORT ROAD HAZARD / POTHOLE'}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Reefer Monitor, Platooning Draft, Driver Safety, Voice Assistant (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* COLD CHAIN CARGO REEFER MONITOR CARD */}
          <div className={`glass-panel p-5 rounded-3xl border transition-all ${
            isReefer ? 'border-blue-500/50 bg-blue-950/20' : 'border-slate-800'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Thermometer className={`w-5 h-5 ${isReefer ? 'text-blue-400' : 'text-amber-400'}`} />
                <h3 className="text-sm font-bold font-['Outfit'] text-white">
                  {isReefer ? 'COLD-CHAIN REEFER SENSOR' : 'STANDARD CARGO TELEMETRY'}
                </h3>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                isReefer ? 'bg-blue-900/60 text-blue-300 border border-blue-700' : 'bg-slate-800 text-slate-300'
              }`}>
                {isReefer ? 'TEMPERATURE CONTROLLED' : 'AMBIENT DRY CARGO'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400">INTERNAL TEMP</span>
                <div className={`text-4xl font-black font-['Outfit'] ${isReefer ? 'text-cyan-300' : 'text-slate-200'}`}>
                  {currentTruck.cargo_temp_c}°C
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400">PAYLOAD WEIGHT</span>
                <div className="text-xl font-bold font-['Outfit'] text-emerald-400">
                  {currentTruck.cargo_weight_kg} / {currentTruck.capacity_kg} kg
                </div>
                <span className="text-[10px] text-slate-500">
                  {Math.round((currentTruck.cargo_weight_kg / currentTruck.capacity_kg) * 100)}% Volume Utilization
                </span>
              </div>
            </div>
          </div>

          {/* 1-TAP V2V PLATOONING DRAFT CARD (56px Touch Target) */}
          <div className="glass-panel p-5 rounded-3xl border border-cyan-500/40 bg-gradient-to-b from-cyan-950/30 to-slate-900/50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-bold font-['Outfit'] text-white">
                  AERODYNAMIC V2V PLATOONING
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                14.2% FUEL SAVE
              </span>
            </div>

            <p className="text-xs text-slate-300">
              {platooningLocked ? (
                <>✓ Platoon Locked with <strong>{nearbyPeer?.id || 'V-102'}</strong> on NH48. Radar auto-spacing: <strong>15 meters</strong>.</>
              ) : nearbyPeer ? (
                <>Peer truck <strong>{nearbyPeer.id} ({nearbyPeer.driver_name})</strong> detected <strong>120m ahead</strong> on current corridor.</>
              ) : (
                'Scanning for nearby corridor vehicles for aerodynamic drafting.'
              )}
            </p>

            <button
              onClick={() => setPlatooningLocked(!platooningLocked)}
              aria-label="Toggle V2V Platooning Draft"
              className={`w-full min-h-[56px] py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95 ${
                platooningLocked
                  ? 'bg-gradient-to-r from-amber-600 to-yellow-600 text-slate-950 shadow-amber-500/25'
                  : 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-cyan-500/25'
              }`}
            >
              <Zap className="w-5 h-5" />
              {platooningLocked ? 'DISENGAGE PLATOON DRAFTING' : '⚡ 1-TAP LOCK PLATOON WITH PEER TRUCK'}
            </button>
          </div>

          {/* DRIVER SAFETY & FATIGUE STATUS */}
          <div className="glass-panel p-5 rounded-3xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-2xl ${
                currentTruck.driver_fatigue === 'ALERT' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-rose-950 text-rose-400 border border-rose-800'
              }`}>
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-slate-500">EDGE FATIGUE MONITOR</span>
                <h4 className="text-base font-bold text-white">Status: {currentTruck.driver_fatigue}</h4>
                <p className="text-xs text-slate-400">Eye Aspect Ratio: 0.32 (Nominal)</p>
              </div>
            </div>

            {/* SOS Emergency Button (High Contrast) */}
            <button
              onClick={() => setSosActive(!sosActive)}
              aria-label="Trigger SOS Emergency Dispatch"
              className={`px-4 py-2.5 rounded-xl font-black text-xs transition border ${
                sosActive
                  ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                  : 'bg-slate-900 hover:bg-rose-950 text-rose-400 border-rose-900/60'
              }`}
            >
              {sosActive ? 'SOS ACTIVE' : 'SOS DISPATCH'}
            </button>
          </div>

          {/* IN-CAB VOICE COPILOT INTEGRATION */}
          <div className="glass-panel p-4 rounded-3xl border border-slate-800 bg-slate-950/60">
            <VoiceCopilot vehicles={vehicles} activeVehicle={currentTruck} />
          </div>
        </div>
      </div>
    </div>
  );
};
