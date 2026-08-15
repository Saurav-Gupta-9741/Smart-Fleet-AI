import numpy as np
from typing import List, Dict, Any

class EKFDeadReckoning:
    """
    Extended Kalman Filter for 2D Vehicle State Estimation & GPS Loss Dead Reckoning.
    State x = [px, py, v, heading]^T
    Input u = [accel, yaw_rate]^T
    """
    def __init__(self, dt: float = 0.5):
        self.dt = dt
        # State vector [x, y, v, theta]
        self.x = np.array([0.0, 0.0, 15.0, 0.0])
        # State covariance P
        self.P = np.diag([1.0, 1.0, 0.5, 0.05])
        # Process noise covariance Q
        self.Q = np.diag([0.1, 0.1, 0.2, 0.01])
        # Measurement noise covariance R (GPS)
        self.R = np.diag([4.0, 4.0])

    def predict(self, accel: float, yaw_rate: float):
        """EKF Prediction Step based on IMU inputs."""
        px, py, v, theta = self.x
        dt = self.dt

        # Non-linear motion model
        new_px = px + v * np.cos(theta) * dt
        new_py = py + v * np.sin(theta) * dt
        new_v = max(0.0, v + accel * dt)
        new_theta = (theta + yaw_rate * dt) % (2 * np.pi)

        self.x = np.array([new_px, new_py, new_v, new_theta])

        # Jacobian F_k
        F = np.array([
            [1.0, 0.0, np.cos(theta) * dt, -v * np.sin(theta) * dt],
            [0.0, 1.0, np.sin(theta) * dt,  v * np.cos(theta) * dt],
            [0.0, 0.0, 1.0,               0.0],
            [0.0, 0.0, 0.0,               1.0]
        ])

        self.P = F @ self.P @ F.T + self.Q

    def update_gps(self, gps_x: float, gps_y: float):
        """EKF Update Step when GPS lock is available."""
        z = np.array([gps_x, gps_y])
        H = np.array([
            [1.0, 0.0, 0.0, 0.0],
            [0.0, 1.0, 0.0, 0.0]
        ])
        
        y = z - H @ self.x
        S = H @ self.P @ H.T + self.R
        K = self.P @ H.T @ np.linalg.inv(S)

        self.x = self.x + K @ y
        self.P = (np.eye(4) - K @ H) @ self.P

def simulate_gps_tunnel_scenario(total_steps: int = 60, tunnel_start: int = 20, tunnel_end: int = 40) -> Dict[str, Any]:
    """
    Simulates vehicle driving through a route with a tunnel (GPS blackout between tunnel_start and tunnel_end).
    Returns Ground Truth, Raw GPS (with outages & noise), and EKF Dead Reckoning estimation.
    """
    dt = 0.5
    ekf = EKFDeadReckoning(dt=dt)

    # Initial position centered near New Delhi map coordinates for realistic demo
    base_lat, base_lng = 28.6139, 77.2090
    meters_to_lat = 1.0 / 111000.0
    meters_to_lng = 1.0 / (111000.0 * np.cos(np.radians(base_lat)))

    true_path = []
    raw_gps = []
    ekf_path = []
    imureadings = []

    # True state initialization
    curr_x, curr_y, curr_v, curr_theta = 0.0, 0.0, 18.0, 0.35

    for t in range(total_steps):
        # Motion control simulation (slight curve)
        accel = np.sin(t * 0.1) * 0.2
        yaw_rate = 0.03 if (10 <= t <= 35) else -0.01

        # Ground truth propagation
        curr_x += curr_v * np.cos(curr_theta) * dt
        curr_y += curr_v * np.sin(curr_theta) * dt
        curr_v = max(5.0, curr_v + accel * dt)
        curr_theta += yaw_rate * dt

        true_lat = base_lat + curr_y * meters_to_lat
        true_lng = base_lng + curr_x * meters_to_lng

        true_path.append({
            "step": t,
            "lat": round(true_lat, 6),
            "lng": round(true_lng, 6),
            "speed_kmh": round(curr_v * 3.6, 1),
            "heading": round(np.degrees(curr_theta), 1)
        })

        # IMU measurements with noise
        imu_accel = accel + np.random.normal(0, 0.1)
        imu_yaw = yaw_rate + np.random.normal(0, 0.005)
        imureadings.append({"accel": round(imu_accel, 3), "yaw_rate": round(imu_yaw, 4)})

        # EKF Predict
        ekf.predict(imu_accel, imu_yaw)

        # GPS Measurement (Outage inside tunnel)
        in_tunnel = (tunnel_start <= t <= tunnel_end)
        if not in_tunnel:
            gps_noise_x = np.random.normal(0, 3.5)
            gps_noise_y = np.random.normal(0, 3.5)
            meas_x = curr_x + gps_noise_x
            meas_y = curr_y + gps_noise_y

            gps_lat = base_lat + meas_y * meters_to_lat
            gps_lng = base_lng + meas_x * meters_to_lng
            raw_gps.append({"step": t, "lat": round(gps_lat, 6), "lng": round(gps_lng, 6), "status": "LOCKED"})

            # EKF Update
            ekf.update_gps(meas_x, meas_y)
        else:
            raw_gps.append({"step": t, "lat": None, "lng": None, "status": "GPS_OUTAGE_TUNNEL"})

        # EKF state to lat/lng
        ekf_x, ekf_y = ekf.x[0], ekf.x[1]
        ekf_lat = base_lat + ekf_y * meters_to_lat
        ekf_lng = base_lng + ekf_x * meters_to_lng
        ekf_path.append({
            "step": t,
            "lat": round(ekf_lat, 6),
            "lng": round(ekf_lng, 6),
            "in_tunnel": in_tunnel,
            "variance": round(float(np.trace(ekf.P)), 3)
        })

    # Clamp tunnel_end to valid index range to prevent IndexError
    safe_end = min(tunnel_end, total_steps - 1)

    return {
        "true_path": true_path,
        "raw_gps": raw_gps,
        "ekf_path": ekf_path,
        "tunnel_window": {"start": tunnel_start, "end": tunnel_end},
        "max_drift_meters": round(float(np.sqrt((ekf_path[safe_end]["lat"] - true_path[safe_end]["lat"])**2 + 
                                                (ekf_path[safe_end]["lng"] - true_path[safe_end]["lng"])**2) * 111000), 2)
    }
