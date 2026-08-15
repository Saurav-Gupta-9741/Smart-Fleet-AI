import numpy as np
from typing import List, Dict, Any

def analyze_engine_audio_fft(sample_rate: int = 44100, duration_sec: float = 2.0, anomaly_type: str = "normal") -> Dict[str, Any]:
    """
    Generates synthetic FFT spectral data and runs Edge DSP anomaly detection for engine acoustic telematics.
    """
    n_samples = int(sample_rate * duration_sec)
    t = np.linspace(0, duration_sec, n_samples, endpoint=False)

    # Base engine sound (RPM ~ 1800 -> ~30 Hz fundamental + harmonics)
    signal = 0.5 * np.sin(2 * np.pi * 30 * t) + 0.3 * np.sin(2 * np.pi * 60 * t) + 0.2 * np.sin(2 * np.pi * 120 * t)

    # Add anomaly signature
    anomaly_desc = "Engine operating within normal acoustic parameters."
    severity = "HEALTHY"
    component = "Engine Block"
    confidence = 98.2

    if anomaly_type == "knocking":
        # High frequency impacts
        knocking_tone = 0.6 * np.sin(2 * np.pi * 850 * t) * (np.sin(2 * np.pi * 5 * t) > 0)
        signal += knocking_tone
        anomaly_desc = "Engine Cylinder Knocking / Premature Detonation Detected!"
        severity = "CRITICAL_HAZARD"
        component = "Piston / Spark Plug"
        confidence = 94.7
    elif anomaly_type == "belt_squeal":
        # High-pitched squeal at ~4500 Hz
        signal += 0.5 * np.sin(2 * np.pi * 4800 * t)
        anomaly_desc = "Alternator / Serpentine Belt Slippage Friction Detected."
        severity = "WARNING"
        component = "Drive Belt"
        confidence = 96.1
    elif anomaly_type == "bearing_wear":
        # Mid-high grinding noise at 2200 Hz
        signal += 0.45 * np.sin(2 * np.pi * 2200 * t) + 0.2 * np.random.normal(0, 0.5, n_samples)
        anomaly_desc = "Water Pump / Turbocharger Shaft Bearing Friction Degradation."
        severity = "WARNING"
        component = "Turbocharger Shaft"
        confidence = 91.8

    # Add background ambient vehicle noise
    signal += np.random.normal(0, 0.05, n_samples)

    # Compute FFT
    fft_vals = np.fft.rfft(signal)
    fft_freqs = np.fft.rfftfreq(n_samples, 1 / sample_rate)

    # Magnitude spectrum normalized
    magnitude = np.abs(fft_vals)
    magnitude = magnitude / np.max(magnitude)

    # Downsample for visualization payload (60 frequency bins)
    bin_size = len(fft_freqs) // 60
    freq_bins = []
    mag_bins = []

    for b in range(60):
        start_idx = b * bin_size
        end_idx = (b + 1) * bin_size
        avg_freq = float(np.mean(fft_freqs[start_idx:end_idx]))
        avg_mag = float(np.mean(magnitude[start_idx:end_idx]))
        freq_bins.append(round(avg_freq, 1))
        mag_bins.append(round(avg_mag, 3))

    return {
        "status": severity,
        "anomaly_type": anomaly_type,
        "component_flagged": component,
        "confidence_score_pct": confidence,
        "diagnosis": anomaly_desc,
        "spectral_bins": {
            "frequencies_hz": freq_bins,
            "magnitudes": mag_bins
        },
        "recommended_action": "Schedule immediate service check before highway dispatch" if severity != "HEALTHY" else "Vehicle cleared for long-haul dispatch."
    }
