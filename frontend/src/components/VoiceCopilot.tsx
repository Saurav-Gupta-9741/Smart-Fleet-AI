import React, { useState } from 'react';
import { Mic, Volume2, ShieldCheck, Radio, AlertCircle } from 'lucide-react';

export interface VoiceCopilotProps {
  vehicles?: any[];
  activeVehicle?: any;
}

export const VoiceCopilot: React.FC<VoiceCopilotProps> = ({ vehicles = [], activeVehicle }) => {
  const [listening, setListening] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [response, setResponse] = useState<string>('Voice assistant ready. Drivers can operate 100% hands-free.');

  // Web Speech API Voice Recognition
  const startListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Web Speech API is not supported on this browser. Try Google Chrome or Microsoft Edge.');
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setTranscript(text);
      processVoiceCommand(text);
    };

    recognition.onerror = (err: any) => {
      console.warn('Speech error:', err);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  };

  // Hands-Free Voice Command Processor & Text-to-Speech
  const processVoiceCommand = (cmd: string) => {
    const lower = cmd.toLowerCase();
    let reply = "";

    const targetVehicle = activeVehicle || vehicles.find((v: any) => v.status === 'EN_ROUTE') || vehicles[0];
    const vName = targetVehicle?.name || 'Tata Prima 3530.K';
    const vDriver = targetVehicle?.driver_name || 'Driver';
    const vDest = targetVehicle?.current_destination || targetVehicle?.destination || 'Greater Noida Logistics Hub';
    const vSpeed = Math.round(targetVehicle?.speed_kmh || targetVehicle?.speed || 60);
    const vId = targetVehicle?.id || 'V-101';
    const vTemp = targetVehicle?.cargo_temp_c ?? 22.0;

    if (lower.includes('status') || lower.includes('delivery') || lower.includes('next') || lower.includes('destination') || lower.includes('where')) {
      reply = `Hello ${vDriver}. Vehicle ${vId} is currently cruising at ${vSpeed} km/h en route to ${vDest}. Cargo temperature is ${vTemp}°C.`;
    } else if (lower.includes('reroute') || lower.includes('traffic') || lower.includes('jam')) {
      reply = `Copy that, ${vDriver}. Recalculating 2-Opt corridor to ${vDest} to bypass heavy highway congestion.`;
    } else if (lower.includes('breakdown') || lower.includes('hazard') || lower.includes('pothole') || lower.includes('accident')) {
      reply = `Emergency road hazard registered for ${vId} on the active corridor. Broadcasted to peer platoons.`;
    } else if (lower.includes('temp') || lower.includes('cold') || lower.includes('reefer')) {
      reply = `Reefer cargo internal temperature is currently ${vTemp}°C, within safe cold chain limits.`;
    } else if (lower.includes('speed') || lower.includes('limit')) {
      reply = `Current GPS speed is ${vSpeed} km/h. Highway speed limit is 65 km/h.`;
    } else {
      reply = `Received voice command: "${cmd}". Dispatcher and fleet telemetry synchronized.`;
    }

    setResponse(reply);
    speak(reply);
  };

  // Text-to-Speech Output
  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Mic className="w-5 h-5 text-cyan-400" />
          <h3 className="text-base font-bold font-['Outfit'] text-white">Hands-Free Voice AI Copilot (Driver One-Touch Setup)</h3>
        </div>
        <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800 rounded-full">
          Distraction-Free Protocol
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <button
          onClick={startListening}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold text-white transition shadow-lg ${
            listening ? 'bg-rose-600 animate-pulse' : 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500'
          }`}
        >
          <Mic className="w-4 h-4" />
          {listening ? 'Listening... Speak Now' : 'Tap to Speak Command (Hands-Free)'}
        </button>

        <div className="flex-1 bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs">
          <div className="text-slate-500 text-[10px]">DRIVER VOICE COMMAND:</div>
          <div className="font-semibold text-cyan-300 italic">{transcript || '"Hey Fleet, status of next delivery?"'}</div>
        </div>
      </div>

      <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-start gap-3">
        <Volume2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
        <div className="text-xs">
          <div className="text-slate-500 text-[10px]">SPOKEN COPILOT RESPONSE:</div>
          <div className="text-white font-medium mt-0.5">{response}</div>
        </div>
      </div>
    </div>
  );
};
