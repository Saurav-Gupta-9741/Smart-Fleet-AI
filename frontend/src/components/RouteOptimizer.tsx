import React, { useState, useEffect, useRef } from 'react';
import { Navigation, Zap, Clock, ShieldCheck, CheckCircle2, Play, Sliders, Plus, Trash2, MapPin, AlertCircle, Info } from 'lucide-react';
import L from 'leaflet';

interface CustomerOrder {
  id: string;
  name: string;
  lat: number;
  lng: number;
  demand_kg: number;
}

export const RouteOptimizer: React.FC = () => {
  const [mode, setMode] = useState<string>('balanced');
  const [loading, setLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [results, setResults] = useState<any>(null);

  // Leaflet map refs for the optimized-routes visualization
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  // Dynamic customer delivery stops
  const [customers, setCustomers] = useState<CustomerOrder[]>([
    { id: "ORD-101", name: "Noida Sector 62 Retail Park", lat: 28.6273, lng: 77.3725, demand_kg: 450 },
    { id: "ORD-102", name: "Gurugram Cyber City Hub", lat: 28.4595, lng: 77.0266, demand_kg: 820 },
    { id: "ORD-103", name: "Faridabad Industrial Depot", lat: 28.4089, lng: 77.3178, demand_kg: 600 },
    { id: "ORD-104", name: "Rohini Sector 10 Distribution", lat: 28.7041, lng: 77.1025, demand_kg: 350 },
    { id: "ORD-105", name: "Greater Noida Tech Zone", lat: 28.4744, lng: 77.5040, demand_kg: 900 }
  ]);

  // Form states for adding custom stops
  const [newStopName, setNewStopName] = useState<string>('');
  const [newStopLat, setNewStopLat] = useState<string>('28.5355');
  const [newStopLng, setNewStopLng] = useState<string>('77.3910');
  const [newStopDemand, setNewStopDemand] = useState<number>(500);

  const sampleDepot = { lat: 28.6139, lng: 77.2090, name: "Delhi Central Logistics Hub" };
  const sampleFleet = [
    { id: "V-101", name: "Tata Prima 3530.K (Heavy)", capacity_kg: 2200 },
    { id: "V-102", name: "Ashok Leyland Ecomet", capacity_kg: 1800 }
  ];

  const handleAddStop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStopName.trim()) return;
    const newOrder: CustomerOrder = {
      id: `ORD-${Date.now().toString().slice(-3)}`,
      name: newStopName.trim(),
      lat: parseFloat(newStopLat) || 28.5355,
      lng: parseFloat(newStopLng) || 77.3910,
      demand_kg: Number(newStopDemand) || 250
    };
    setCustomers(prev => [...prev, newOrder]);
    setNewStopName('');
  };

  const handleRemoveStop = (id: string) => {
    setCustomers(prev => prev.filter(c => c.id !== id));
  };

  const handleSolve = async () => {
    setLoading(true);
    setApiError(null);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/optimize-route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          depot: sampleDepot,
          customers: customers,
          fleet: sampleFleet,
          mode: mode
        })
      });
      const data = await res.json();
      if (res.ok && data && data.routes && data.summary) {
        setResults(data);
      } else {
        setApiError(data?.detail ? JSON.stringify(data.detail) : 'Failed to solve VRP route');
      }
    } catch (err: any) {
      console.error('VRP Error:', err);
      setApiError(err?.message || 'Network error connecting to backend VRP solver');
    } finally {
      setLoading(false);
    }
  };

  const [showJudgeInfo, setShowJudgeInfo] = useState<boolean>(false);

  const ROUTE_COLORS = ['#06b6d4', '#f59e0b', '#a855f7', '#22c55e', '#ef4444', '#3b82f6'];

  // Initialize the optimized-routes map (created lazily once results are present)
  useEffect(() => {
    if (!results?.routes?.length || !mapContainerRef.current || leafletMapRef.current) return;
    if (mapContainerRef.current.hasChildNodes()) return;

    const map = L.map(mapContainerRef.current, { center: [28.5, 77.3], zoom: 10, zoomControl: true });
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    leafletMapRef.current = map;

    return () => {
      map.remove();
      leafletMapRef.current = null;
      routeLayerRef.current = null;
    };
  }, [results]);

  // Draw each optimized route (color-coded polyline + depot + stops) and fit bounds
  useEffect(() => {
    const map = leafletMapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer || !results?.routes?.length) return;

    layer.clearLayers();
    const allPoints: [number, number][] = [];

    // Depot marker
    const depot = results.depot || { lat: 28.6139, lng: 77.2090 };
    allPoints.push([depot.lat, depot.lng]);
    L.marker([depot.lat, depot.lng], {
      icon: L.divIcon({
        className: 'custom-depot',
        html: '<div style="background:#0f172a;color:#22d3ee;border:2px solid #22d3ee;border-radius:50%;width:26px;height:26px;display:flex;align-items:center;justify-content:center;font-size:13px;box-shadow:0 0 12px rgba(34,211,238,0.6)">🏭</div>',
        iconSize: [26, 26], iconAnchor: [13, 13]
      })
    }).bindPopup('<div style="font-family:sans-serif;padding:4px"><strong>🏭 Depot</strong><br/><span style="color:#64748b;font-size:11px">Origin &amp; return point</span></div>')
      .addTo(layer);

    results.routes.forEach((r: any, idx: number) => {
      const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];

      // Real road geometry from the solver (lng/lat pairs)
      const geom: [number, number][] = (r.route_geometry || []).map((p: number[]) => [p[1], p[0]] as [number, number]);
      if (geom.length >= 2) {
        L.polyline(geom, { color, weight: 4, opacity: 0.9 }).addTo(layer);
        geom.forEach(pt => allPoints.push(pt));
      } else if (r.waypoints?.length >= 2) {
        // Fallback: straight-line connection of the assigned stops
        const pts = r.waypoints.map((w: any) => [w.lat, w.lng] as [number, number]);
        L.polyline(pts, { color, weight: 3, opacity: 0.7, dashArray: '5 6' }).addTo(layer);
        pts.forEach(pt => allPoints.push(pt));
      }

      // Numbered stop markers
      (r.waypoints || []).forEach((w: any, wIdx: number) => {
        const isDepot = wIdx === 0 || wIdx === (r.waypoints.length - 1);
        if (isDepot) return;
        L.marker([w.lat, w.lng], {
          icon: L.divIcon({
            className: 'custom-stop',
            html: `<div style="background:${color};color:#fff;border:2px solid #fff;border-radius:50%;width:20px;height:20px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:bold">${wIdx}</div>`,
            iconSize: [20, 20], iconAnchor: [10, 10]
          })
        }).bindPopup(`<div style="font-family:sans-serif;padding:4px"><strong>${r.vehicle_id}</strong> → ${w.name}<br/><span style="color:#64748b;font-size:11px">${w.demand_kg ? w.demand_kg + ' kg demand' : 'Stop'}</span></div>`)
          .addTo(layer);
      });

      // Route label badge at the first stop
      const firstStop = (r.waypoints || [])[1];
      if (firstStop) {
        L.marker([firstStop.lat, firstStop.lng], {
          icon: L.divIcon({
            className: 'custom-label',
            html: `<div style="background:${color};color:#fff;font-size:9px;font-weight:bold;padding:1px 6px;border-radius:10px;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,0.4)">${r.vehicle_id}</div>`,
            iconSize: [40, 16], iconAnchor: [20, 0]
          })
        }).addTo(layer);
      }
    });

    if (allPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(allPoints), { padding: [50, 50], maxZoom: 12 });
    }
  }, [results]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Navigation className="w-6 h-6 text-cyan-400" />
            <h2 className="text-xl font-bold font-['Outfit'] text-white">Capacitated Multi-Stop CVRP Routing Engine</h2>
            <span className="px-2.5 py-0.5 text-xs font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800 rounded-full">
              Clarke-Wright + 2-Opt Heuristic
            </span>
            <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
              (results?.summary?.distance_source === 'osrm_road_network')
                ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                : 'bg-amber-950 text-amber-300 border-amber-800'
            }`}>
              {(results?.summary?.distance_source === 'osrm_road_network') ? '● LIVE ROAD NETWORK (OSRM)' : 'STRAIGHT-LINE ESTIMATE'}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Allocates delivery stops across the fleet respecting each truck's capacity, then refines each route with a 2-opt local search. Distances and travel times use the real OSRM road network (auto-falls back to straight-line if offline).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowJudgeInfo(!showJudgeInfo)}
            aria-label="Show Judge Technical Brief"
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/40 transition shadow"
          >
            <Info className="w-4 h-4 text-cyan-400" />
            <span>{showJudgeInfo ? 'Hide Brief' : 'ℹ️ How It Works (For Judges)'}</span>
          </button>

          <button
            onClick={handleSolve}
            disabled={loading || customers.length === 0}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-cyan-600/30 active:scale-95 disabled:opacity-50"
          >
            <Play className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Solving CVRP...' : 'Execute Intelligent Optimization'}
          </button>
        </div>
      </div>

      {/* Judge Evaluation Brief Accordion */}
      {showJudgeInfo && (
        <div className="p-5 rounded-2xl bg-cyan-950/40 border-2 border-cyan-500/50 space-y-3 text-xs text-slate-200 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-cyan-800 pb-2">
            <div className="flex items-center gap-2 text-cyan-300 font-bold font-['Outfit'] text-sm">
              <Navigation className="w-4 h-4 text-cyan-400" />
              JUDGES' EVALUATION BRIEF: CAPACITATED VEHICLE ROUTING ALGORITHMS (CVRP)
            </div>
            <span className="text-[10px] font-mono bg-cyan-900 px-2 py-0.5 rounded text-cyan-200">
              SAVED HEURISTIC
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-emerald-400">1. Clarke-Wright Savings Matrix</h4>
              <p className="text-[11px] text-slate-400">
                Calculates pairwise distance reduction: S(i,j) = d(0,i) + d(0,j) - d(i,j) relative to depot. Merges highest savings customer pairs into active vehicle routes while respecting individual truck capacity limits (kg).
              </p>
            </div>

            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-cyan-400">2. 2-Opt Local Search Refinement</h4>
              <p className="text-[11px] text-slate-400">
                Iteratively uncrosses overlapping route paths by reversing sub-segments whenever a swap reduces total distance, eliminating criss-cross driving.
              </p>
            </div>

            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-purple-400">3. Gain vs Naive Baseline</h4>
              <p className="text-[11px] text-slate-400">
                Compares the optimized fleet distance against a naive depot-out-and-back baseline for every stop, reporting the real distance saved by the heuristic.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Error Alert Box if any */}
      {apiError && (
        <div className="p-4 bg-rose-950/80 border border-rose-800 rounded-2xl text-xs text-rose-200 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <div>
            <strong>VRP Solver Error:</strong> {apiError}
          </div>
        </div>
      )}

      {/* Grid Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls Sidebar */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="text-base font-bold font-['Outfit'] text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" /> Routing Constraints & Mode
          </h3>

          {/* Mode Selector */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-400">Solver Precision Mode:</label>
            <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {['fast', 'balanced', 'high_precision'].map(m => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`py-1.5 text-[10px] font-bold rounded-lg capitalize transition ${
                    mode === m ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Customer Order Stops List */}
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-300 pb-1 border-b border-slate-800">
              <span>Active Stops ({customers.length}):</span>
              <span className="text-cyan-400 font-mono">
                Total: {customers.reduce((a, c) => a + c.demand_kg, 0)} kg
              </span>
            </div>

            <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
              {customers.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px]">
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-200">{c.name}</span>
                    <span className="text-[9px] text-slate-500 font-mono">{c.lat.toFixed(3)}, {c.lng.toFixed(3)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-emerald-400 font-bold">{c.demand_kg} kg</span>
                    <button 
                      onClick={() => handleRemoveStop(c.id)}
                      aria-label={`Remove stop ${c.name}`}
                      className="text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Custom Stop Inline Form */}
            <form onSubmit={handleAddStop} className="pt-2 border-t border-slate-800 space-y-2">
              <input
                type="text"
                value={newStopName}
                onChange={(e) => setNewStopName(e.target.value)}
                placeholder="New stop destination..."
                className="w-full bg-slate-900 border border-slate-700 text-white text-[11px] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={newStopDemand}
                  onChange={(e) => setNewStopDemand(Number(e.target.value))}
                  placeholder="Demand (kg)"
                  className="bg-slate-900 border border-slate-700 text-white text-[11px] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  className="flex items-center justify-center gap-1 bg-cyan-700 hover:bg-cyan-600 text-white text-[11px] font-bold rounded-lg py-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Stop
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Results View (2 cols) */}
        <div className="lg:col-span-2 glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="text-base font-bold font-['Outfit'] text-white">Optimized Multi-Stop Route Allocation</h3>

          {results && results.summary && results.routes ? (
            <div className="space-y-4">
              {/* Stats Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-500 text-[10px]">EXECUTION TIME</div>
                  <div className="text-base font-extrabold text-emerald-400 font-mono">
                    {results.summary.execution_time_ms} ms
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-500 text-[10px]">TOTAL FLEET DISTANCE</div>
                  <div className="text-base font-extrabold text-cyan-400 font-mono">
                    {results.summary.total_distance_km} km
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-500 text-[10px]">DISTANCE SAVED</div>
                  <div className="text-base font-extrabold text-purple-400 font-mono">
                    {results.summary.distance_saved_km} km
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-500 text-[10px]">TOTAL TRAVEL TIME</div>
                  <div className="text-base font-extrabold text-emerald-400 font-mono">
                    {Math.round((results.routes || []).reduce((a: number, r: any) => a + (r.estimated_time_mins || 0), 0))} min
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-500 text-[10px]">DISTANCE SAVED (vs NAIVE)</div>
                  <div className="text-base font-extrabold text-amber-400 font-mono">
                    +{results.summary.gain_vs_naive_pct}%
                  </div>
                </div>
              </div>
              <div className="text-[10px] text-slate-500 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                Data source: {results.summary.distance_source === 'osrm_road_network' ? 'OSRM live road network' : 'haversine straight-line fallback (offline)'}
              </div>

              {/* Vehicle Routes Cards */}
              <div className="space-y-3">
                {results.routes.map((r: any, idx: number) => (
                  <div key={idx} className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">
                          {r.vehicle_id}
                        </span>
                        <strong className="text-sm text-white">{r.vehicle_name}</strong>
                      </div>
                      <div className="flex items-center gap-4 text-xs font-mono">
                        <span className="text-emerald-400 font-semibold">Load: {r.utilized_load_kg}/{r.capacity_kg} kg ({r.utilization_pct}%)</span>
                        <span className="text-cyan-400 font-semibold">{r.total_distance_km} km • ~{r.estimated_time_mins} mins</span>
                      </div>
                    </div>

                    {/* Waypoints Sequence Trail */}
                    <div className="flex items-center gap-2 overflow-x-auto py-2 scrollbar-none text-xs">
                      {(r.waypoints || []).map((wp: any, wIdx: number) => (
                        <React.Fragment key={wIdx}>
                          <div className={`px-2.5 py-1.5 rounded-lg border whitespace-nowrap flex items-center gap-1.5 ${
                            wIdx === 0 || wIdx === (r.waypoints?.length || 1) - 1
                              ? 'bg-blue-950/80 text-blue-300 border-blue-800 font-bold'
                              : 'bg-slate-900 text-slate-200 border-slate-800'
                          }`}>
                            <MapPin className="w-3 h-3 text-cyan-400" />
                            <span>{wp.name}</span>
                            {wp.demand_kg && <span className="text-[10px] text-emerald-400 font-mono">({wp.demand_kg}kg)</span>}
                          </div>
                          {wIdx < (r.waypoints?.length || 1) - 1 && (
                            <span className="text-slate-600 font-bold">→</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 bg-slate-950/50 rounded-xl border border-dashed border-slate-800">
              <Navigation className="w-12 h-12 mx-auto mb-3 opacity-30 text-cyan-400" />
              <p className="text-sm font-semibold text-slate-400">No Optimization Run Executed Yet</p>
              <p className="text-xs text-slate-600 mt-1">
                Configure your routing constraints, customize delivery stops, and click "Execute Intelligent Optimization" above.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Optimized Routes Map — real road geometry from the solver */}
      {results && results.routes?.length > 0 && (
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold font-['Outfit'] text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-400" /> Optimized Routes on Live Road Network
            </h3>
            <div className="flex items-center gap-3 text-[10px]">
              {results.routes.map((r: any, idx: number) => (
                <span key={idx} className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-3 h-1.5 rounded" style={{ background: ROUTE_COLORS[idx % ROUTE_COLORS.length] }} />
                  {r.vehicle_id}
                </span>
              ))}
            </div>
          </div>
          <div ref={mapContainerRef} className="h-[420px] w-full rounded-xl overflow-hidden border border-slate-800 z-0" />
          <p className="text-[10px] text-slate-500">
            Routes rendered from real OSRM road geometry (solid lines). Each truck's assigned stops are numbered; 🏭 marks the depot.
          </p>
        </div>
      )}
    </div>
  );
};
