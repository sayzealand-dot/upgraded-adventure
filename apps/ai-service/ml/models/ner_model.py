from typing import Dict, Any, List, Optional
import re


SOMALI_LOCATIONS = [
    "Mogadishu", "Kismayo", "Baidoa", "Galkayo", "Beledweyne", "Jowhar",
    "Hargeisa", "Bosaso", "Berbera", "Marka", "Bardhere", "Luuq",
    "Buale", "Garbaharey", "Garoowe", "Laascaanood", "Burao", "Ceerigaabo",
]

SOMALI_ACTORS = [
    "Al-Shabaab", "SNA", "ATMIS", "AMISOM", "US AFRICOM", "ISIL", "ISIS",
    "Somali Police", "NISA", "Galmudug", "Jubbaland", "Puntland",
    "Somaliland", "South West State", "Hirshabelle", "Ethiopian Army",
    "Kenyan Army", "Djibouti Army",
]

WEAPON_PATTERNS = [
    r"\b(AK-47|AK-47s|M16|M4|RPK|PKM|RPG|RPG-7|mortar|IED|VBIED|suicide vest)\b",
    r"\b(grenade|rocket|missile|drone|UAV|shotgun|pistol|explosive)\b",
]

VEHICLE_PATTERNS = [
    r"\b(Toyota Hilux|technicals|SUV|sedan|motorcycle|boat|truck|bus|van)\b",
]


class NERModel:
    def __init__(self):
        self.location_patterns = re.compile(r"\b(" + "|".join(re.escape(l) for l in SOMALI_LOCATIONS) + r")\b", re.IGNORECASE)
        self.actor_patterns = re.compile(r"\b(" + "|".join(re.escape(a) for a in SOMALI_ACTORS) + r")\b", re.IGNORECASE)
        self.weapon_patterns = [re.compile(p, re.IGNORECASE) for p in WEAPON_PATTERNS]
        self.vehicle_patterns = [re.compile(p, re.IGNORECASE) for p in VEHICLE_PATTERNS]

    def extract(self, text: str) -> Dict[str, List[Dict[str, Any]]]:
        entities = []
        for match in self.actor_patterns.finditer(text):
            entities.append({"text": match.group(), "label": "THREAT_ACTOR", "start": match.start(), "end": match.end(), "confidence": 0.9})
        for match in self.location_patterns.finditer(text):
            entities.append({"text": match.group(), "label": "LOCATION", "start": match.start(), "end": match.end(), "confidence": 0.95})
        for pat in self.weapon_patterns:
            for match in pat.finditer(text):
                entities.append({"text": match.group(), "label": "WEAPON", "start": match.start(), "end": match.end(), "confidence": 0.85})
        for pat in self.vehicle_patterns:
            for match in pat.finditer(text):
                entities.append({"text": match.group(), "label": "VEHICLE", "start": match.start(), "end": match.end(), "confidence": 0.8})
        date_pattern = re.compile(r"\b(\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{4}[-/]\d{1,2}[-/]\d{1,2}|today|yesterday|last night|this morning)\b", re.IGNORECASE)
        for match in date_pattern.finditer(text):
            entities.append({"text": match.group(), "label": "DATE", "start": match.start(), "end": match.end(), "confidence": 0.7})
        entities.sort(key=lambda e: e["start"])
        return {"entities": entities, "entity_count": len(entities)}
