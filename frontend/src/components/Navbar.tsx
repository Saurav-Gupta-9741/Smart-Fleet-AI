import React from 'react';
import { 
  Truck, 
  MapPin, 
  Navigation, 
  Radio, 
  Box, 
  Activity, 
  Eye, 
  Zap, 
  AlertTriangle,
  User,
  Thermometer,
  LayoutDashboard,
  Smartphone,
  Cpu
} from 'lucide-react';

export type WorkspaceType = 'operations' | 'driver_hud' | 'edge_lab';

interface NavbarProps {
  activeWorkspace: WorkspaceType;
  setActiveWorkspace: (ws: WorkspaceType) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  wsConnected: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  activeWorkspace, 
  setActiveWorkspace, 
  activeTab, 
  setActiveTab, 
  wsConnected 
}) => {
  // Operations Hub sub-tabs
  const operationsTabs = [
    { id: 'command', label: 'Command Map Hub', icon: MapPin },
    { id: 'vrp', label: 'VRP Route Optimizer', icon: Navigation },
    { id: 'cargo_3d', label: '3D Cargo & Axle Load', icon: Box },
    { id: 'customer', label: 'Live Consignee Track', icon: User },
  ];

  // Edge Telematics Lab sub-tabs
  const edgeLabTabs = [
    { id: 'dead_reckoning', label: 'EKF Dead Reckoning', icon: Radio },
    { id: 'cold_chain', label: 'Predictive Cold Chain', icon: Thermometer },
    { id: 'acoustic', label: 'FFT Engine Diagnostic', icon: Activity },
    { id: 'fatigue', label: 'Driver Fatigue AI', icon: Eye },
    { id: 'platoon', label: 'V2V Platooning Hub', icon: Zap },
    { id: 'hazards', label: 'Road Hazard Radar', icon: AlertTriangle },
  ];

  return (
    <header className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-xl border-b border-slate-800/80">
      {/* Top Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
        
        {/* Brand Logo & Platform Title */}
        <div className="flex items-center justify-between w-full md:w-auto">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-2xl text-white shadow-lg shadow-cyan-500/20">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black font-['Outfit'] tracking-wider text-white">
                  AETHER<span className="text-cyan-400">FLEET</span> <span className="text-[10px] font-bold text-cyan-400 bg-cyan-950/80 border border-cyan-800 px-1.5 py-0.5 rounded">AI</span>
                </h1>
              </div>
              <p className="text-[10px] text-slate-400 font-medium">Smart Fleet Coordination & Pervasive Logistics Platform</p>
            </div>
          </div>

          {/* Mobile Live Status Indicator */}
          <div className="md:hidden flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[10px] font-mono">
            <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <span className="text-slate-300">{wsConnected ? 'LIVE' : 'SIM'}</span>
          </div>
        </div>

        {/* Core Role-Based Workspace Switcher (Pill Toggle) */}
        <div className="flex items-center bg-slate-900/90 p-1 rounded-2xl border border-slate-800/90 shadow-inner w-full md:w-auto justify-center">
          
          {/* Workspace 1: Fleet Operations Hub */}
          <button
            onClick={() => {
              setActiveWorkspace('operations');
              if (!['command', 'vrp', 'cargo_3d', 'customer'].includes(activeTab)) {
                setActiveTab('command');
              }
            }}
            aria-label="Switch to Fleet Operations Workspace"
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeWorkspace === 'operations'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-500/20 border border-cyan-400/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Fleet Operations</span>
          </button>

          {/* Workspace 2: In-Cab Driver Cockpit HUD (Primary Driver Mode) */}
          <button
            onClick={() => {
              setActiveWorkspace('driver_hud');
              setActiveTab('driver_hud');
            }}
            aria-label="Switch to In-Cab Driver Cockpit HUD"
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeWorkspace === 'driver_hud'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/20 border border-emerald-400/40 animate-pulse'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-emerald-300">Driver In-Cab HUD</span>
          </button>

          {/* Workspace 3: Edge Telematics Lab */}
          <button
            onClick={() => {
              setActiveWorkspace('edge_lab');
              if (!['dead_reckoning', 'cold_chain', 'acoustic', 'fatigue', 'platoon', 'hazards'].includes(activeTab)) {
                setActiveTab('dead_reckoning');
              }
            }}
            aria-label="Switch to Edge AI & Telematics Lab"
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeWorkspace === 'edge_lab'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/20 border border-purple-400/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-purple-300" />
            <span>Edge AI Lab</span>
          </button>
        </div>

        {/* Desktop Telemetry WebSocket Connection Indicator */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
          <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          <span className="text-slate-300 font-mono font-bold text-[11px]">
            {wsConnected ? 'TELEMETRY: CONNECTED' : 'TELEMETRY: OFFLINE'}
          </span>
        </div>
      </div>

      {/* Sub-Tabs Bar (Rendered when inside Operations Hub or Edge Lab) */}
      {activeWorkspace !== 'driver_hud' && (
        <div className="bg-slate-950/70 border-t border-slate-900 px-4 py-1.5">
          <div className="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {(activeWorkspace === 'operations' ? operationsTabs : edgeLabTabs).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  aria-label={`Open ${tab.label}`}
                  aria-selected={isActive}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                    isActive
                      ? 'bg-slate-800 text-cyan-300 border border-cyan-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};
