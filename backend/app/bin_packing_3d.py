import numpy as np
from typing import List, Dict, Any

class BinPacking3DSolver:
    """
    3D Container Cargo Packing & Axle Weight Balance Optimizer.
    Uses bottom-left 3D layer packing heuristic with Center-of-Gravity (CoG) calculation.
    """
    def __init__(self, container_dim: Dict[str, float], max_weight_kg: float = 5000.0):
        self.cL = container_dim.get("length_cm", 600.0) # 6 meters standard box truck
        self.cW = container_dim.get("width_cm", 240.0)  # 2.4 meters
        self.cH = container_dim.get("height_cm", 240.0) # 2.4 meters
        self.max_weight = max_weight_kg

    def pack(self, items: List[Dict[str, Any]]) -> Dict[str, Any]:
        # Sort items by weight (heaviest bottom-first for CoG stability) and volume
        sorted_items = sorted(
            items, 
            key=lambda x: (x.get("weight_kg", 10), x.get("l", 50)*x.get("w", 50)*x.get("h", 50)), 
            reverse=True
        )

        placed_boxes = []
        unplaced_boxes = []
        occupied_spaces = [] # List of placed boxes bounding boxes

        curr_x, curr_y, curr_z = 0.0, 0.0, 0.0
        total_item_vol = 0.0
        total_weight = 0.0

        # Weighted Center of Gravity accumulators
        cog_x_num = 0.0
        cog_y_num = 0.0
        cog_z_num = 0.0

        for item in sorted_items:
            l = item.get("l", 60.0)
            w = item.get("w", 40.0)
            h = item.get("h", 40.0)
            weight = item.get("weight_kg", 25.0)

            # Check if fits in container
            placed = False
            # Simple 3D shelf-layer placement heuristic
            if curr_x + l <= self.cL and curr_y + w <= self.cW and curr_z + h <= self.cH:
                box_pos = {
                    "id": item.get("id", "PKG-01"),
                    "name": item.get("name", "Cargo Box"),
                    "x": curr_x, "y": curr_y, "z": curr_z,
                    "dx": l, "dy": w, "dz": h,
                    "weight_kg": weight,
                    "color": item.get("color", "#3B82F6")
                }
                placed_boxes.append(box_pos)
                placed = True

                # Center of box
                center_x = curr_x + l / 2.0
                center_y = curr_y + w / 2.0
                center_z = curr_z + h / 2.0

                cog_x_num += center_x * weight
                cog_y_num += center_y * weight
                cog_z_num += center_z * weight

                total_weight += weight
                total_item_vol += (l * w * h)

                # Move cursor
                curr_x += l
                if curr_x + l > self.cL:
                    curr_x = 0.0
                    curr_y += w
                    if curr_y + w > self.cW:
                        curr_y = 0.0
                        curr_z += h

            if not placed:
                unplaced_boxes.append(item)

        container_vol = self.cL * self.cW * self.cH
        vol_utilization_pct = round((total_item_vol / container_vol) * 100, 1)

        # Center of gravity calculations
        if total_weight > 0:
            cog_x = round(cog_x_num / total_weight, 2)
            cog_y = round(cog_y_num / total_weight, 2)
            cog_z = round(cog_z_num / total_weight, 2)
        else:
            cog_x, cog_y, cog_z = self.cL / 2.0, self.cW / 2.0, 0.0

        # Axle Load Distribution: Front Axle vs Rear Axle
        # Assuming front axle at x = 50cm, rear axle at x = 450cm
        wheelbase = self.cL * 0.75
        front_axle_x = self.cL * 0.15
        rear_axle_x = front_axle_x + wheelbase

        # Moment calculation
        rear_weight_fraction = min(1.0, max(0.0, (cog_x - front_axle_x) / wheelbase))
        front_weight_fraction = 1.0 - rear_weight_fraction

        front_axle_weight = round(total_weight * front_weight_fraction, 1)
        rear_axle_weight = round(total_weight * rear_weight_fraction, 1)

        # Lateral Balance Check (y-axis center)
        ideal_y = self.cW / 2.0
        lateral_offset_cm = round(abs(cog_y - ideal_y), 2)
        balance_status = "OPTIMAL" if lateral_offset_cm < 20.0 else ("WARNING_SIDE_TILT" if lateral_offset_cm < 40.0 else "HAZARD_ROLLOVER_RISK")

        return {
            "container": {
                "length_cm": self.cL, "width_cm": self.cW, "height_cm": self.cH,
                "max_weight_kg": self.max_weight
            },
            "placed_boxes": placed_boxes,
            "unplaced_boxes": unplaced_boxes,
            "metrics": {
                "total_placed_items": len(placed_boxes),
                "unplaced_items_count": len(unplaced_boxes),
                "volume_utilization_pct": vol_utilization_pct,
                "total_cargo_weight_kg": round(total_weight, 1),
                "weight_utilization_pct": round((total_weight / self.max_weight) * 100, 1),
                "center_of_gravity": {"x_cm": cog_x, "y_cm": cog_y, "z_cm": cog_z},
                "axle_distribution": {
                    "front_axle_weight_kg": front_axle_weight,
                    "front_axle_pct": round(front_weight_fraction * 100, 1),
                    "rear_axle_weight_kg": rear_axle_weight,
                    "rear_axle_pct": round(rear_weight_fraction * 100, 1),
                    "lateral_offset_cm": lateral_offset_cm,
                    "balance_status": balance_status
                }
            }
        }
