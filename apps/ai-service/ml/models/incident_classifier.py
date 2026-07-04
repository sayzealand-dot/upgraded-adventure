from typing import Optional, Dict, Any, List, Tuple
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
import joblib
import os


INCIDENT_TYPES = [
    "armed_attack", "ied_explosion", "kidnapping", "assassination",
    "protest", "riot", "looting", "vehicle_jacking", "burglary",
    "robbery", "sexual_assault", "human_trafficking", "smuggling",
    "natural_disaster", "flood", "fire", "disease_outbreak",
    "airstrike", "drone_strike", "shelling", "crossfire",
    "clan_conflict", "political_violence", "election_violence",
    "terrorist_attack", "suicide_bombing", "vbeid", "ambush",
    "roadside_bomb", "military_operation", "police_operation",
    "checkpoint", "arrest", "detention", "displacement",
    "humanitarian_access", "supply_chain_disruption",
    "cyber_attack", "disinformation", "other",
]

SEVERITY_LABELS = ["info", "low", "medium", "high", "critical"]


class IncidentClassifier:
    def __init__(self):
        self.vectorizer = TfidfVectorizer(max_features=5000, ngram_range=(1, 3))
        self.type_classifier = RandomForestClassifier(n_estimators=200, random_state=42)
        self.severity_classifier = RandomForestClassifier(n_estimators=200, random_state=42)
        self.type_encoder = LabelEncoder()
        self.severity_encoder = LabelEncoder()
        self.is_trained = False

    def train(self, texts: List[str], types: List[str], severities: List[str]):
        X = self.vectorizer.fit_transform(texts)
        y_types = self.type_encoder.fit_transform(types)
        y_sev = self.severity_encoder.fit_transform(severities)
        self.type_classifier.fit(X, y_types)
        self.severity_classifier.fit(X, y_sev)
        self.is_trained = True

    def predict(self, text: str) -> Dict[str, Any]:
        import json
        if not self.is_trained:
            return {"incident_type": "other", "confidence": 0.0, "severity": "medium", "probabilities": {}}
        X = self.vectorizer.transform([text])
        type_probs = self.type_classifier.predict_proba(X)[0]
        type_idx = int(np.argmax(type_probs))
        type_label = self.type_encoder.inverse_transform([type_idx])[0]
        type_conf = float(type_probs[type_idx])
        sev_probs = self.severity_classifier.predict_proba(X)[0]
        sev_idx = int(np.argmax(sev_probs))
        sev_label = self.severity_encoder.inverse_transform([sev_idx])[0]
        type_dist = {}
        try:
            for i, cls in enumerate(self.type_encoder.classes_):
                if i < len(type_probs):
                    type_dist[str(cls)] = float(type_probs[i])
        except Exception:
            pass
        return {
            "incident_type": str(type_label),
            "confidence": type_conf,
            "severity": str(sev_label),
            "probabilities": type_dist,
        }

    def save(self, path: str):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        joblib.dump({"vectorizer": self.vectorizer, "type_clf": self.type_classifier, "severity_clf": self.severity_classifier, "type_enc": self.type_encoder, "severity_enc": self.severity_encoder}, path)

    def load(self, path: str):
        data = joblib.load(path)
        self.vectorizer = data["vectorizer"]
        self.type_classifier = data["type_clf"]
        self.severity_classifier = data["severity_clf"]
        self.type_encoder = data["type_enc"]
        self.severity_encoder = data["severity_enc"]
        self.is_trained = True
