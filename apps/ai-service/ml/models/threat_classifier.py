import json
from typing import Dict, Any, List, Optional
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.preprocessing import LabelEncoder
import numpy as np
import joblib


THREAT_TYPES = [
    "terrorism", "insurgency", "organized_crime", "cyber_attack",
    "political_violence", "clan_conflict", "piracy", "kidnapping_for_ransom",
    "ied_campaign", "vehicle_attack", "armed_robbery", "human_trafficking",
    "disinformation", "foreign_interference", "espionage", "other",
]


class ThreatClassifier:
    def __init__(self):
        self.vectorizer = TfidfVectorizer(max_features=3000, ngram_range=(1, 2))
        self.classifier = GradientBoostingClassifier(n_estimators=150, random_state=42)
        self.encoder = LabelEncoder()
        self.is_trained = False

    def train(self, texts: List[str], labels: List[str]):
        X = self.vectorizer.fit_transform(texts)
        y = self.encoder.fit_transform(labels)
        self.classifier.fit(X, y)
        self.is_trained = True

    def predict(self, text: str) -> Dict[str, Any]:
        if not self.is_trained:
            return {"threat_type": "other", "confidence": 0.0, "probabilities": {}}
        X = self.vectorizer.transform([text])
        probs = self.classifier.predict_proba(X)[0]
        idx = int(np.argmax(probs))
        label = str(self.encoder.inverse_transform([idx])[0])
        conf = float(probs[idx])
        dist = {}
        for i, cls in enumerate(self.encoder.classes_):
            if i < len(probs):
                dist[str(cls)] = float(probs[i])
        return {"threat_type": label, "confidence": conf, "probabilities": dist}

    def save(self, path: str):
        import os
        os.makedirs(os.path.dirname(path), exist_ok=True)
        joblib.dump({"vectorizer": self.vectorizer, "classifier": self.classifier, "encoder": self.encoder}, path)

    def load(self, path: str):
        data = joblib.load(path)
        self.vectorizer = data["vectorizer"]
        self.classifier = data["classifier"]
        self.encoder = data["encoder"]
        self.is_trained = True
