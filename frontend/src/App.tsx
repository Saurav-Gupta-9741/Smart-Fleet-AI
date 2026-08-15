import React, { useState, useEffect } from 'react';
import { Navbar, WorkspaceType } from './components/Navbar';
import { GlobalEventTicker } from './components/GlobalEventTicker';
import { DriverCockpit } from './components/DriverCockpit';
import { CommandCenter } from './components/CommandCenter';
import { RouteOptimizer } from './components/RouteOptimizer';
import { DeadReckoningSim } from './components/DeadReckoningSim';
import { Cargo3DPacker } from './components/Cargo3DPacker';
import { ColdChainMonitor } from './components/ColdChainMonitor';
import { AcousticDiagnostics } from './components/AcousticDiagnostics';
import { EdgeFatigueMonitor } from './components/EdgeFatigueMonitor';
import { V2VPlatooning } from './components/V2VPlatooning';
import { RoadHazardRadar } from './components/RoadHazardRadar';
import { CustomerTracking } from './components/CustomerTracking';

export function App() {
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceType>('operations');
  const [activeTab, setActiveTab] = useState<string>('command');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('V-101');
  const [wsConnected, setWsConnected] = useState<boolean>(false);

  // Initial vehicles fetch
  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/fleet/vehicles')
      .then(res => res.json())
      .then(data => {
        const vList = data.vehicles || [];
        setVehicles(vList);
        if (vList.length > 0) {
          setSelectedVehicleId(vList[0].id);
        }
      })
      .catch(err => console.error('Fetch vehicles error:', err));
  }, []);

  // Real-time WebSocket Telemetry stream
  useEffect(() => {
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket('ws://127.0.0.1:8000/ws/telemetry');
      
      ws.onopen = () => {
        setWsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.vehicles) {
            setVehicles(payload.vehicles);
          }
        } catch (e) {
          console.error('WS parse error:', e);
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
      };
    } catch (err) {
      console.warn('WebSocket connection not available, using fallback:', err);
    }

    return () => {
      if (ws) ws.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 flex flex-col font-['Inter'] selection:bg-cyan-500 selection:text-white">
      {/* Dynamic Header & Role-Based Navigation */}
      <Navbar 
        activeWorkspace={activeWorkspace}
        setActiveWorkspace={setActiveWorkspace}
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        wsConnected={wsConnected} 
      />

      {/* Global Real-Time Event Ticker */}
      <GlobalEventTicker vehicles={vehicles} wsConnected={wsConnected} />

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* WORKSPACE 1: IN-CAB DRIVER COCKPIT HUD */}
        {activeWorkspace === 'driver_hud' && (
          <DriverCockpit 
            vehicles={vehicles}
            selectedVehicleId={selectedVehicleId}
            onSelectVehicle={(v) => setSelectedVehicleId(v.id)}
          />
        )}

        {/* WORKSPACE 2: FLEET OPERATIONS HUB */}
        {activeWorkspace === 'operations' && (
          <>
            {activeTab === 'command' && (
              <CommandCenter 
                vehicles={vehicles} 
                onSelectVehicle={(v) => setSelectedVehicleId(v.id)} 
              />
            )}
            {activeTab === 'vrp' && <RouteOptimizer />}
            {activeTab === 'cargo_3d' && <Cargo3DPacker />}
            {activeTab === 'customer' && <CustomerTracking vehicles={vehicles} />}
          </>
        )}

        {/* WORKSPACE 3: EDGE AI & TELEMATICS LAB */}
        {activeWorkspace === 'edge_lab' && (
          <>
            {activeTab === 'dead_reckoning' && <DeadReckoningSim />}
            {activeTab === 'cold_chain' && <ColdChainMonitor />}
            {activeTab === 'acoustic' && <AcousticDiagnostics />}
            {activeTab === 'fatigue' && <EdgeFatigueMonitor />}
            {activeTab === 'platoon' && <V2VPlatooning />}
            {activeTab === 'hazards' && <RoadHazardRadar />}
          </>
        )}
      </main>

      {/* Enterprise Platform Footer */}
      <footer className="glass-panel border-t border-slate-800/80 py-4 px-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>AETHERFLEET AI Platform • Smart India Hackathon & Pervasive Logistics Platform</span>
          <span className="text-[11px] font-mono text-cyan-400">Time-Series Telemetry Engine v2.5</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
