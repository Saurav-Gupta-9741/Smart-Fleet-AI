import React, { useState, useEffect } from 'react';
import { Box, ShieldCheck, AlertCircle, RefreshCw, Layers, Plus, Trash2, Info, CheckCircle2, Scale, ArrowRight } from 'lucide-react';

interface CargoItem {
  id: string;
  name: string;
  l: number; // Length in cm
  w: number; // Width in cm
  h: number; // Height in cm
  weight_kg: number;
  color: string;
}

export const Cargo3DPacker: React.FC = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [packData, setPackData] = useState<any>(null);
  const [showJudgeInfo, setShowJudgeInfo] = useState<boolean>(false);

  // Dynamic Cargo Items List
  const [items, setItems] = useState<CargoItem[]>([
    { id: "PKG-01", name: "Pharma Pallet A", l: 120, w: 100, h: 100, weight_kg: 450, color: "#3B82F6" },
    { id: "PKG-02", name: "Pharma Pallet B", l: 120, w: 100, h: 100, weight_kg: 450, color: "#3B82F6" },
    { id: "PKG-03", name: "Electronics Crate 1", l: 100, w: 80, h: 90, weight_kg: 320, color: "#10B981" },
    { id: "PKG-04", name: "Electronics Crate 2", l: 100, w: 80, h: 90, weight_kg: 320, color: "#10B981" },
    { id: "PKG-05", name: "Heavy Engine Component", l: 140, w: 110, h: 80, weight_kg: 850, color: "#F59E0B" }
  ]);

  // Full Dimension Input States (L, W, H, Weight)
  const [newName, setNewName] = useState<string>('Automotive Engine Crate');
  const [newL, setNewL] = useState<number>(120);
  const [newW, setNewW] = useState<number>(90);
  const [newH, setNewH] = useState<number>(80);
  const [newWeight, setNewWeight] = useState<number>(450);

  const sampleContainer = { length_cm: 600, width_cm: 240, height_cm: 240 };

  const runPacking = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/pack-3d', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          container_dim: sampleContainer,
          max_weight_kg: 4000,
          items: items
        })
      });
      const data = await res.json();
      setPackData(data);
    } catch (err) {
      console.error('3D Packing error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runPacking();
  }, [items]);

  const addCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const colors = ["#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899", "#06B6D4", "#E11D48"];
    const randomColor = colors[items.length % colors.length];

    const newItem: CargoItem = {
      id: `PKG-${(items.length + 1).toString().padStart(2, '0')}`,
      name: newName.trim(),
      l: Number(newL) || 100,
      w: Number(newW) || 80,
      h: Number(newH) || 80,
      weight_kg: Number(newWeight) || 300,
      color: randomColor
    };
    setItems(prev => [...prev, newItem]);
  };

  const applyPreset = (name: string, l: number, w: number, h: number, weight: number) => {
    setNewName(name);
    setNewL(l);
    setNewW(w);
    setNewH(h);
    setNewWeight(weight);
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Box className="w-6 h-6 text-emerald-400" />
            <h2 className="text-xl font-bold font-['Outfit'] text-white">Dynamic 3D Cargo Bin-Packing & Axle Balance Optimizer</h2>
            <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800 rounded-full">
              3D Shelf Heuristic + CoG Balance
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Dynamically insert custom package dimensions (L × W × H) and weights to compute 3D volumetric layout, center of gravity (CoG X, Y, Z), and front/rear axle weight distributions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Info Button for Judges */}
          <button
            onClick={() => setShowJudgeInfo(!showJudgeInfo)}
            aria-label="Show Judge Technical Brief"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/40 transition shadow"
          >
            <Info className="w-4 h-4 text-cyan-400" />
            <span>{showJudgeInfo ? 'Hide Explanation' : 'ℹ️ How It Works (For Judges)'}</span>
          </button>

          <button
            onClick={runPacking}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-emerald-600/30"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Recalculate 3D Layout
          </button>
        </div>
      </div>

      {/* JUDGE'S EXPLANATION MODAL / ACCORDION */}
      {showJudgeInfo && (
        <div className="p-5 rounded-2xl bg-cyan-950/40 border-2 border-cyan-500/50 space-y-3 text-xs text-slate-200 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-cyan-800 pb-2">
            <div className="flex items-center gap-2 text-cyan-300 font-bold font-['Outfit'] text-sm">
              <Scale className="w-4 h-4 text-cyan-400" />
              JUDGES' TECHNICAL EVALUATION BRIEF: 3D BIN PACKING & AXLE MOMENT PHYSICS
            </div>
            <span className="text-[10px] font-mono bg-cyan-900 px-2 py-0.5 rounded text-cyan-200">
              MORTH & NHAI LEGAL COMPLIANCE
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-emerald-400">1. 3D Bottom-Left-Front Heuristic</h4>
              <p className="text-[11px] text-slate-400">
                Sorts incoming cargo items by weight and volume (L × W × H) in descending order. Places heaviest crates at the floor bottom-left to lower vertical Center of Gravity (CoG) and maximize volume density.
              </p>
            </div>

            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-cyan-400">2. Center of Gravity (CoG X, Y, Z)</h4>
              <p className="text-[11px] text-slate-400">
                Calculates mass centroid across 3 axes. Evaluates lateral offset from container centerline. If offset exceeds 40cm, triggers HAZARD ROLLOVER RISK alert for highway turns.
              </p>
            </div>

            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-amber-400">3. Axle Moment Equilibrium</h4>
              <p className="text-[11px] text-slate-400">
                Applies static moment equilibrium across front and rear tandem axles. Prevents front axle under-steering lift or rear axle overload, guaranteeing legal NHAI / MORTH compliance.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Input Form & Cargo List (5 Cols) */}
        <div className="lg:col-span-5 glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="text-base font-bold font-['Outfit'] text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" /> Insert Package Dimensions (L, W, H, Weight)
          </h3>

          {/* Quick Preset Buttons */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase text-slate-400">Quick Dimension Presets:</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => applyPreset('Standard Euro Pallet', 120, 80, 100, 450)}
                className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-slate-900 hover:bg-slate-800 text-blue-300 border border-slate-800"
              >
                📦 Euro Pallet (120×80×100)
              </button>
              <button
                onClick={() => applyPreset('Heavy Engine Block', 140, 110, 90, 850)}
                className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-800"
              >
                ⚙️ Engine Crate (140×110×90)
              </button>
              <button
                onClick={() => applyPreset('Pharma Cold Crate', 90, 70, 70, 280)}
                className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-slate-900 hover:bg-slate-800 text-purple-300 border border-slate-800"
              >
                ❄️ Pharma Crate (90×70×70)
              </button>
            </div>
          </div>

          {/* Full Custom Dimension Inputs Form */}
          <form onSubmit={addCustomItem} className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
            <div>
              <label className="text-[10px] font-bold text-slate-400">Package Name / Cargo Description:</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Automotive Engine Crate"
                className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 mt-1 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* 3D Dimension Inputs: Length, Width, Height */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="text-[10px] font-bold text-blue-400">Length (L cm):</label>
                <input
                  type="number"
                  value={newL}
                  onChange={(e) => setNewL(Number(e.target.value))}
                  placeholder="L (cm)"
                  className="w-full bg-slate-900 border border-slate-700 text-white font-mono rounded-lg px-2.5 py-1.5 mt-1 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-purple-400">Width (W cm):</label>
                <input
                  type="number"
                  value={newW}
                  onChange={(e) => setNewW(Number(e.target.value))}
                  placeholder="W (cm)"
                  className="w-full bg-slate-900 border border-slate-700 text-white font-mono rounded-lg px-2.5 py-1.5 mt-1 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-emerald-400">Height (H cm):</label>
                <input
                  type="number"
                  value={newH}
                  onChange={(e) => setNewH(Number(e.target.value))}
                  placeholder="H (cm)"
                  className="w-full bg-slate-900 border border-slate-700 text-white font-mono rounded-lg px-2.5 py-1.5 mt-1 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Weight & Submit Button */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="text-[10px] font-bold text-amber-400">Payload Weight (kg):</label>
                <input
                  type="number"
                  value={newWeight}
                  onChange={(e) => setNewWeight(Number(e.target.value))}
                  placeholder="Weight (kg)"
                  className="w-full bg-slate-900 border border-slate-700 text-white font-mono rounded-lg px-2.5 py-1.5 mt-1 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition shadow"
                >
                  <Plus className="w-4 h-4" /> Add to Container
                </button>
              </div>
            </div>
          </form>

          {/* Active Items Queue */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-slate-300">
              <span>Active Cargo Queue ({items.length} Items):</span>
              <span className="font-mono text-emerald-400">
                Total: {items.reduce((a, c) => a + c.weight_kg, 0)} kg
              </span>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 text-xs">
              {items.map((i) => (
                <div key={i.id} className="flex items-center justify-between p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: i.color || '#3B82F6' }} />
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-200">{i.id} • {i.name}</span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {i.l} × {i.w} × {i.h} cm • <strong className="text-amber-400">{i.weight_kg} kg</strong>
                      </span>
                    </div>
                  </div>
                  <button 
                    onClick={() => removeItem(i.id)} 
                    aria-label={`Remove package ${i.name}`}
                    className="text-slate-500 hover:text-rose-400 p-1 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: 3D Isometric Projection & Axle Physics Dashboard (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* 3D Isometric View */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col justify-between h-[420px]">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold font-['Outfit'] text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" /> Container Isometric 3D Cargo Layout
              </h3>
              <span className="text-xs text-slate-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                Truck Cargo Bay: 6.0m (L) × 2.4m (W) × 2.4m (H)
              </span>
            </div>

            {/* SVG 3D Container Projection Canvas */}
            <div className="relative flex-1 bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden flex items-center justify-center p-4">
              {packData && (
                <svg className="w-full h-full" viewBox="0 0 700 320">
                  {/* Container Wireframe Outlines */}
                  <path d="M 120 180 L 480 80 L 620 130 L 260 230 Z" fill="rgba(30, 41, 59, 0.4)" stroke="#334155" strokeWidth="2" />
                  <path d="M 120 180 L 120 100 L 480 0 L 480 80 Z" fill="rgba(15, 23, 42, 0.6)" stroke="#334155" strokeWidth="2" />
                  <path d="M 480 80 L 480 0 L 620 50 L 620 130 Z" fill="rgba(15, 23, 42, 0.8)" stroke="#334155" strokeWidth="2" />

                  {/* Placed Packages Isometric Boxes */}
                  {packData.placed_boxes.map((b: any, idx: number) => {
                    const isoX = 140 + (b.x / 600.0) * 340 + (b.y / 240.0) * 120;
                    const isoY = 170 - (b.x / 600.0) * 90 + (b.y / 240.0) * 45 - (b.z / 240.0) * 70;
                    const wIso = (b.dx / 600.0) * 320;
                    const hIso = (b.dz / 240.0) * 60;

                    return (
                      <g key={idx} className="hover:opacity-90 transition cursor-pointer">
                        <rect 
                          x={isoX} 
                          y={isoY} 
                          width={Math.max(25, wIso)} 
                          height={Math.max(20, hIso)} 
                          fill={b.color || '#3B82F6'} 
                          opacity="0.85" 
                          stroke="#ffffff" 
                          strokeWidth="1.5" 
                          rx="3" 
                        />
                        <text x={isoX + wIso/2} y={isoY + hIso/2 + 3} fill="#ffffff" fontSize="9" fontWeight="bold" textAnchor="middle">
                          {b.id}
                        </text>
                      </g>
                    );
                  })}

                  {/* Dynamic Center of Gravity (CoG) Indicator */}
                  {packData.metrics && packData.metrics.center_of_gravity && (
                    <g>
                      <circle 
                        cx={140 + (packData.metrics.center_of_gravity.x_cm / 600.0) * 340} 
                        cy={170 - (packData.metrics.center_of_gravity.x_cm / 600.0) * 90} 
                        r="8" 
                        fill="#ef4444" 
                        className="animate-ping" 
                        opacity="0.7" 
                      />
                      <circle 
                        cx={140 + (packData.metrics.center_of_gravity.x_cm / 600.0) * 340} 
                        cy={170 - (packData.metrics.center_of_gravity.x_cm / 600.0) * 90} 
                        r="4" 
                        fill="#ef4444" 
                      />
                      <text 
                        x={140 + (packData.metrics.center_of_gravity.x_cm / 600.0) * 340} 
                        y={155 - (packData.metrics.center_of_gravity.x_cm / 600.0) * 90} 
                        fill="#ef4444" 
                        fontSize="10" 
                        fontWeight="black" 
                        textAnchor="middle"
                      >
                        CoG ({packData.metrics.center_of_gravity.x_cm}cm)
                      </text>
                    </g>
                  )}
                </svg>
              )}
            </div>
          </div>

          {/* Axle Load & Volume Metrics Bar */}
          {packData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Volume Utilization */}
              <div className="glass-panel p-4 rounded-2xl border border-slate-800 space-y-2">
                <div className="flex justify-between items-center text-slate-400 font-medium">
                  <span>Volume Utilization</span>
                  <span className="font-mono text-emerald-400 font-bold text-sm">{packData.metrics.volume_utilization_pct}%</span>
                </div>
                <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-800">
                  <div 
                    className="bg-gradient-to-r from-emerald-500 to-blue-500 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${packData.metrics.volume_utilization_pct}%` }} 
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Weight: <strong className="text-slate-300">{packData.metrics.total_cargo_weight_kg} kg</strong></span>
                  <span>Max Limit: <strong className="text-slate-300">{packData.container.max_weight_kg} kg</strong></span>
                </div>
              </div>

              {/* Axle Load Split & Rollover Stability */}
              <div className="glass-panel p-4 rounded-2xl border border-slate-800 space-y-2">
                <div className="flex justify-between items-center font-bold text-slate-300">
                  <span>Axle Split & Balance:</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-mono border ${
                    packData.metrics.axle_distribution.balance_status === 'OPTIMAL'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                      : 'bg-rose-950 text-rose-300 border-rose-800 animate-pulse'
                  }`}>
                    {packData.metrics.axle_distribution.balance_status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-blue-400 font-semibold">Front Axle</span>
                    <div className="font-mono text-slate-200 font-bold">
                      {packData.metrics.axle_distribution.front_axle_weight_kg} kg ({packData.metrics.axle_distribution.front_axle_pct}%)
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-purple-400 font-semibold">Rear Axle</span>
                    <div className="font-mono text-slate-200 font-bold">
                      {packData.metrics.axle_distribution.rear_axle_weight_kg} kg ({packData.metrics.axle_distribution.rear_axle_pct}%)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
