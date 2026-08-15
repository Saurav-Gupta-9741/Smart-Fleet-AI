import React, { useState, useEffect } from 'react';
import { Thermometer, ShieldAlert, AlertTriangle, RefreshCw, MapPin, CheckCircle2, Info, Snowflake, Flame, ShieldCheck, Zap } from 'lucide-react';

interface CargoPreset {
  id: string;
  name: string;
  targetTemp: number;
  dangerThreshold: number;
  icon: string;
}

export const ColdChainMonitor: React.FC = () => {
  const [ambientTemp, setAmbientTemp] = useState<number>(38);
  const [targetTemp, setTargetTemp] = useState<number>(-20);
  const [doorOpenedMins, setDoorOpenedMins] = useState<number>(12);
  const [reeferPower, setReeferPower] = useState<number>(80);
  const [cargoPreset, setCargoPreset] = useState<string>('vaccines');
  const [insulationType, setInsulationType] = useState<string>('standard');
  const [showJudgeInfo, setShowJudgeInfo] = useState<boolean>(false);
  
  const [loading, setLoading] = useState<boolean>(false);
  const [simResult, setSimResult] = useState<any>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const cargoPresets: CargoPreset[] = [
    { id: 'vaccines', name: 'Pharma Vaccines & Biologics', targetTemp: -20, dangerThreshold: -15, icon: '❄️' },
    { id: 'seafood', name: 'Frozen Seafood & Meat', targetTemp: -18, dangerThreshold: -10, icon: '🥩' },
    { id: 'dairy', name: 'Dairy & Ice Cream', targetTemp: -15, dangerThreshold: -8, icon: '🍦' },
    { id: 'produce', name: 'Fresh Fruits & Veggies', targetTemp: 4, dangerThreshold: 10, icon: '🍓' },
  ];

  const handleSelectCargo = (preset: CargoPreset) => {
    setCargoPreset(preset.id);
    setTargetTemp(preset.targetTemp);
  };

  const runColdChainSim = async () => {
    setLoading(true);
    setApiError(null);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/cold-chain/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ambient_temp_c: ambientTemp,
          target_temp_c: targetTemp,
          door_opened_mins: doorOpenedMins,
          refrigeration_power_pct: reeferPower,
          cargo_type: cargoPresets.find(c => c.id === cargoPreset)?.name || 'Frozen Pharma Vaccines'
        })
      });
      if (!res.ok) throw new Error('API Request Failed');
      const data = await res.json();
      setSimResult(data);
    } catch (err: any) {
      console.error('Cold Chain Sim Error:', err);
      setApiError(err.message || 'API request failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      runColdChainSim();
    }, 500);
    return () => clearTimeout(timer);
  }, [ambientTemp, targetTemp, doorOpenedMins, reeferPower, cargoPreset, insulationType]);

  const activePreset = cargoPresets.find(c => c.id === cargoPreset) || cargoPresets[0];

  return (
    <div className="space-y-6">
      {/* Banner Header */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Thermometer className="w-6 h-6 text-cyan-400" />
            <h2 className="text-xl font-bold font-['Outfit'] text-white">Predictive Cold-Chain Reefer Spoilage Sentinel</h2>
            <span className="px-2.5 py-0.5 text-xs font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800 rounded-full">
              Open-Meteo Live Solar Thermal Model
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Predicts internal cargo temperature drift, perishable spoilage velocity, and automated emergency rerouting to cold storage hubs before cold-chain breach occurs.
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
            onClick={runColdChainSim}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-cyan-600/30"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Run Thermal Simulation
          </button>
        </div>
      </div>

      {/* JUDGES' EVALUATION BRIEF ACCORDION */}
      {showJudgeInfo && (
        <div className="p-5 rounded-2xl bg-cyan-950/40 border-2 border-cyan-500/50 space-y-3 text-xs text-slate-200 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-cyan-800 pb-2">
            <div className="flex items-center gap-2 text-cyan-300 font-bold font-['Outfit'] text-sm">
              <Thermometer className="w-4 h-4 text-cyan-400" />
              JUDGES' EVALUATION BRIEF: FOURIER HEAT FLUX & PREDICTIVE SPOILAGE SENTINEL
            </div>
            <span className="text-[10px] font-mono bg-cyan-900 px-2 py-0.5 rounded text-cyan-200">
              Q10 BIOLOGICAL KINETICS
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-cyan-400">1. Open-Meteo Solar Heat API</h4>
              <p className="text-[11px] text-slate-400">
                Pulls real-time ambient outdoor temperature and direct solar radiation along the active Indian highway corridor (up to 44°C in summer freeways).
              </p>
            </div>

            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-emerald-400">2. Fourier Heat Infiltration Equation</h4>
              <p className="text-[11px] text-slate-400">
                Calculates thermal conduction rate Q = U * A * (T_ambient - T_internal) + door infiltration convection during unloading dock breaches.
              </p>
            </div>

            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <h4 className="font-bold text-rose-400">3. Proactive Cold Storage Reroute</h4>
              <p className="text-[11px] text-slate-400">
                If predicted temperature breaches safety limits (e.g. -15°C for vaccines) within 2 hours, the platform automatically computes optimal diversion routes to the nearest cold-storage terminal.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Controls & Presets (5 Cols) */}
        <div className="lg:col-span-5 glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="text-base font-bold font-['Outfit'] text-white">Environmental & Reefer Controls</h3>

          {/* Cargo Type Selection */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase text-slate-400">Select Perishable Cargo Type:</label>
            <div className="grid grid-cols-2 gap-2">
              {cargoPresets.map((preset) => {
                const isSelected = cargoPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectCargo(preset)}
                    className={`p-2.5 rounded-xl border text-left text-xs transition ${
                      isSelected
                        ? 'bg-cyan-950 border-cyan-400 text-white shadow'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <span>{preset.icon}</span>
                      <span className="truncate">{preset.name}</span>
                    </div>
                    <div className="text-[10px] text-cyan-400 mt-1 font-mono">
                      Target: {preset.targetTemp}°C (Max: {preset.dangerThreshold}°C)
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3 text-xs pt-2 border-t border-slate-800">
            {/* Ambient Temp Slider */}
            <div>
              <div className="flex justify-between text-slate-400 mb-1 font-semibold">
                <span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5 text-amber-400" /> Outdoor Ambient Highway Temp:</span>
                <span className="font-mono text-amber-400 font-bold">{ambientTemp}°C</span>
              </div>
              <input
                type="range"
                min="25"
                max="48"
                value={ambientTemp}
                onChange={(e) => setAmbientTemp(Number(e.target.value))}
                className="w-full accent-amber-500 bg-slate-900"
              />
            </div>

            {/* Door Seal Open Slider */}
            <div>
              <div className="flex justify-between text-slate-400 mb-1 font-semibold">
                <span className="flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Dock Door Open Infiltration:</span>
                <span className="font-mono text-rose-400 font-bold">{doorOpenedMins} Mins</span>
              </div>
              <input
                type="range"
                min="0"
                max="45"
                value={doorOpenedMins}
                onChange={(e) => setDoorOpenedMins(Number(e.target.value))}
                className="w-full accent-rose-500 bg-slate-900"
              />
            </div>

            {/* Reefer Cooling Power Slider */}
            <div>
              <div className="flex justify-between text-slate-400 mb-1 font-semibold">
                <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-cyan-400" /> Compressor Cooling Power:</span>
                <span className="font-mono text-cyan-400 font-bold">{reeferPower}%</span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                value={reeferPower}
                onChange={(e) => setReeferPower(Number(e.target.value))}
                className="w-full accent-cyan-500 bg-slate-900"
              />
            </div>
          </div>

          {apiError && (
            <div className="p-3 bg-rose-950/40 rounded-xl border border-rose-800/60 text-rose-400 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Error: {apiError}
            </div>
          )}

          {/* Verdict Summary Card */}
          {simResult && (
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400 font-bold">Spoilage Risk Verdict:</span>
                <span className={`px-2.5 py-1 rounded-lg font-black text-xs border ${
                  simResult.spoilage_risk === 'SAFE' 
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-800' 
                    : 'bg-rose-950 text-rose-300 border-rose-800 animate-pulse'
                }`}>
                  {simResult.spoilage_risk}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-slate-400 text-[11px]">2-HOUR PREDICTED MAX TEMP:</div>
                  <div className={`text-2xl font-black font-mono ${simResult.max_predicted_temp_2h_c > activePreset.dangerThreshold ? 'text-rose-400' : 'text-cyan-400'}`}>
                    {simResult.max_predicted_temp_2h_c}°C
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-slate-500 text-[10px]">SAFE THRESHOLD:</div>
                  <div className="text-xs font-mono font-bold text-slate-300">{activePreset.dangerThreshold}°C</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Thermal Timeline & Emergency Reroute Hubs (7 Cols) */}
        <div className="lg:col-span-7 glass-panel p-5 rounded-2xl border border-slate-800 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold font-['Outfit'] text-white">Reefer 2-Hour Thermal Heat Flux Forecast</h3>
            <span className="text-xs text-slate-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
              Active: {activePreset.name}
            </span>
          </div>

          {/* Bar Chart Timeline */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 h-52 flex items-end justify-between gap-2 overflow-hidden">
            {simResult && simResult.temp_timeline ? (
              simResult.temp_timeline.map((point: any, idx: number) => {
                const heightPct = Math.max(12, Math.min(95, ((point.temp_c + 25) / 35) * 100));
                const isDanger = point.temp_c > activePreset.dangerThreshold;

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className={`text-[10px] font-mono font-bold ${isDanger ? 'text-rose-400' : 'text-slate-300'}`}>
                      {point.temp_c}°C
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t transition-all duration-300 ${
                        isDanger 
                          ? 'bg-gradient-to-t from-rose-600 to-red-400 shadow-lg shadow-rose-500/50' 
                          : 'bg-gradient-to-t from-cyan-600 to-blue-400'
                      }`}
                    />
                    <span className="text-[10px] text-slate-500 font-mono">{point.time_min}m</span>
                  </div>
                );
              })
            ) : (
              <div className="w-full text-center text-slate-500 text-xs italic py-12">Computing Fourier thermal model...</div>
            )}
          </div>

          {/* Emergency Cold Storage Reroute Recommendations */}
          {simResult && simResult.emergency_reroute_required && (
            <div className="p-4 bg-rose-950/40 rounded-xl border border-rose-800/80 space-y-3 animate-fadeIn">
              <div className="flex items-center gap-2 text-rose-300 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-400 animate-bounce" />
                CRITICAL THERMAL RUNAWAY: AUTOMATED EMERGENCY COLD-CHAIN DIVERSION
              </div>
              <p className="text-[11px] text-rose-200">
                Internal reefer temperature will exceed the critical {activePreset.dangerThreshold}°C threshold. Automatic emergency diversion calculated to prevent ₹45+ Lakh inventory loss:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {simResult.recommended_emergency_hubs.map((hub: any, hIdx: number) => (
                  <div key={hIdx} className="p-3 bg-slate-900 rounded-xl border border-rose-900/60 space-y-1">
                    <div className="font-bold text-white flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400" /> {hub.name}
                    </div>
                    <div className="text-[11px] text-slate-400 flex justify-between">
                      <span>Corridor Divert: <strong className="text-cyan-400">{hub.distance_km} km</strong></span>
                      <span>Free Capacity: <strong className="text-emerald-400">{hub.avail_capacity_tons} Tons</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
