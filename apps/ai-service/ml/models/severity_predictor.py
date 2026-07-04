from typing import Dict, Any, List, Optional
import numpy as np
from sklearn.ensemble import RandomForestRegressor
import joblib


SEVERITY_FEATURES = [
    "incident_type_encoded", "historical_severity", "region_risk_score",
    "target_type_encoded", "weapon_type_encoded", "casualty_count_estimate",
    "location_type_encoded", "time_of_day", "day_of_week", "month",
    "previous_incidents_7d", "active_conflict_zone", "near_geofence_risk",
]


class SeverityPredictor:
    def __init__(self):
        self.model = RandomForestRegressor(n_estimators=200, max_depth=15, random_state=42)
        self.is_trained = False

    def train(self, features: List[List[float]], targets: List[float]):
        X = np.array(features)
        y = np.array(targets)
        self.model.fit(X, y)
        self.is_trained = True

    def predict(self, features: List[float]) -> Dict[str, Any]:
        if not self.is_trained:
            return {"severity_score": 0.5, "confidence": 0.0}
        X = np.array([features])
        score = float(self.model.predict(X)[0])
        score = max(0.0, min(1.0, score))
        if score >= 0.8:
            label = "critical"
        elif score >= 0.6:
            label = "high"
        elif score >= 0.4:
            label = "medium"
        elif score >= 0.2:
            label = "low"
        else:
            label = "info"
        return {"severity_score": score, "severity_label": label, "confidence": 0.85}

    def save(self, path: str):
        import os
        os.makedirs(os.path.dirname(path), exist_ok=True)
        joblib.dump(self.model, path)

    def load(self, path: str):
        self.model = joblib.load(path)
        self.is_trained = True
