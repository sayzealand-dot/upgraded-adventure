import asyncio
import logging
import traceback
from datetime import datetime
from typing import Any, Dict, List, Optional

logger = logging.getLogger("safetrack-ai")

try:
    from collectors.osint_collector import OSINTCollector
    HAS_COLLECTOR = True
except ImportError:
    HAS_COLLECTOR = False

try:
    from classifiers.threat_classifier import ThreatClassifier
    HAS_CLASSIFIER = True
except ImportError:
    HAS_CLASSIFIER = False

try:
    from extractors.entity_extractor import EntityExtractor
    HAS_EXTRACTOR = True
except ImportError:
    HAS_EXTRACTOR = False


class AnalysisPipeline:

    def __init__(self):
        self._collector = OSINTCollector() if HAS_COLLECTOR else None
        self._classifier = ThreatClassifier() if HAS_CLASSIFIER else None
        self._extractor = EntityExtractor() if HAS_EXTRACTOR else None

    async def run_full_pipeline(self, incident_data: dict) -> dict:
        pipeline_log = {"steps": [], "started_at": datetime.utcnow().isoformat()}

        try:
            pipeline_log["steps"].append({"step": "collect", "status": "running"})
            collection_result = await self._run_collect(incident_data)
            pipeline_log["steps"][-1]["status"] = "complete"
            pipeline_log["steps"][-1]["items_collected"] = len(collection_result.get("items", []))
        except Exception as e:
            logger.error(f"Pipeline collect step failed: {e}\n{traceback.format_exc()}")
            pipeline_log["steps"][-1]["status"] = "failed"
            pipeline_log["steps"][-1]["error"] = str(e)
            collection_result = {"items": [], "sources": []}

        try:
            pipeline_log["steps"].append({"step": "extract", "status": "running"})
            extraction_result = await self._run_extract(incident_data, collection_result)
            pipeline_log["steps"][-1]["status"] = "complete"
            pipeline_log["steps"][-1]["entities_count"] = len(extraction_result.get("entities", []))
        except Exception as e:
            logger.error(f"Pipeline extract step failed: {e}\n{traceback.format_exc()}")
            pipeline_log["steps"][-1]["status"] = "failed"
            pipeline_log["steps"][-1]["error"] = str(e)
            extraction_result = {"entities": [], "source_entities": []}

        try:
            pipeline_log["steps"].append({"step": "classify", "status": "running"})
            classification_result = await self._run_classify(incident_data)
            pipeline_log["steps"][-1]["status"] = "complete"
        except Exception as e:
            logger.error(f"Pipeline classify step failed: {e}\n{traceback.format_exc()}")
            pipeline_log["steps"][-1]["status"] = "failed"
            pipeline_log["steps"][-1]["error"] = str(e)
            classification_result = {"category": "GENERIC", "confidence": 0.0, "indicators": []}

        try:
            pipeline_log["steps"].append({"step": "analyze", "status": "running"})
            analysis_result = await self._run_analyze(incident_data, classification_result, extraction_result)
            pipeline_log["steps"][-1]["status"] = "complete"
        except Exception as e:
            logger.error(f"Pipeline analyze step failed: {e}\n{traceback.format_exc()}")
            pipeline_log["steps"][-1]["status"] = "failed"
            pipeline_log["steps"][-1]["error"] = str(e)
            analysis_result = {"threat_score": 0.0, "risk_level": "UNKNOWN", "summary": ""}

        try:
            pipeline_log["steps"].append({"step": "enrich", "status": "running"})
            enrichment_result = await self._run_enrich(incident_data, analysis_result)
            pipeline_log["steps"][-1]["status"] = "complete"
        except Exception as e:
            logger.error(f"Pipeline enrich step failed: {e}\n{traceback.format_exc()}")
            pipeline_log["steps"][-1]["status"] = "failed"
            pipeline_log["steps"][-1]["error"] = str(e)
            enrichment_result = {"enriched_data": {}, "external_sources": []}

        try:
            pipeline_log["steps"].append({"step": "verify", "status": "running"})
            verification_result = await self._run_verify(incident_data, classification_result, analysis_result)
            pipeline_log["steps"][-1]["status"] = "complete"
        except Exception as e:
            logger.error(f"Pipeline verify step failed: {e}\n{traceback.format_exc()}")
            pipeline_log["steps"][-1]["status"] = "failed"
            pipeline_log["steps"][-1]["error"] = str(e)
            verification_result = {"verified": False, "confidence": 0.0, "notes": []}

        try:
            pipeline_log["steps"].append({"step": "report", "status": "running"})
            report = await self._run_report(incident_data, {
                "collection": collection_result,
                "extraction": extraction_result,
                "classification": classification_result,
                "analysis": analysis_result,
                "enrichment": enrichment_result,
                "verification": verification_result,
            })
            pipeline_log["steps"][-1]["status"] = "complete"
        except Exception as e:
            logger.error(f"Pipeline report step failed: {e}\n{traceback.format_exc()}")
            pipeline_log["steps"][-1]["status"] = "failed"
            pipeline_log["steps"][-1]["error"] = str(e)
            report = {"report": "Report generation failed", "error": str(e)}

        pipeline_log["completed_at"] = datetime.utcnow().isoformat()
        pipeline_log["all_steps_complete"] = all(
            s["status"] == "complete" for s in pipeline_log["steps"]
        )

        logger.info(
            f"AnalysisPipeline: Full pipeline completed for "
            f"incident {incident_data.get('incident_id', 'unknown')} "
            f"({pipeline_log['all_steps_complete']})"
        )

        return {
            "incident_id": incident_data.get("incident_id"),
            "pipeline_log": pipeline_log,
            "collection": collection_result,
            "extraction": extraction_result,
            "classification": classification_result,
            "analysis": analysis_result,
            "enrichment": enrichment_result,
            "verification": verification_result,
            "report": report,
            "status": "complete" if pipeline_log["all_steps_complete"] else "partial",
        }

    async def run_classification_pipeline(self, text: str) -> dict:
        if not text or not text.strip():
            return {"category": "GENERIC", "confidence": 0.0, "indicators": [], "error": "No text provided"}

        if not self._classifier:
            return self._fallback_classify(text)

        try:
            result = await asyncio.to_thread(self._classifier.classify, text)
            return {
                "category": result.get("category", "GENERIC"),
                "confidence": result.get("confidence", 0.0),
                "indicators": result.get("indicators", []),
                "subcategories": result.get("subcategories", []),
                "pipeline": "classification_only",
            }
        except Exception as e:
            logger.error(f"Classification pipeline failed: {e}")
            return self._fallback_classify(text)

    async def run_entity_pipeline(self, text: str) -> dict:
        if not text or not text.strip():
            return {"entities": [], "error": "No text provided"}

        if not self._extractor:
            return self._fallback_extract(text)

        try:
            entities = await asyncio.to_thread(self._extractor.extract_all, text)
            return {
                "entities": entities,
                "total_count": sum(len(v) for v in entities.values()),
                "pipeline": "entity_only",
            }
        except Exception as e:
            logger.error(f"Entity pipeline failed: {e}")
            return self._fallback_extract(text)

    async def run_verification_pipeline(self, incident_data: dict) -> dict:
        text = f"{incident_data.get('title', '')}. {incident_data.get('description', '')}".strip()
        if not text:
            return {"verified": False, "confidence": 0.0, "cross_references": [], "notes": ["No text to verify"]}

        cross_refs = []
        verification_notes = []
        red_flags = []

        lower_text = text.lower()
        red_flag_keywords = ["unconfirmed", "rumor", "alleged", "unverified", "possibly", "maybe", "source said"]
        for kw in red_flag_keywords:
            if kw in lower_text:
                red_flags.append(kw)

        if self._classifier:
            try:
                classification = await asyncio.to_thread(self._classifier.classify, text)
                category = classification.get("category", "SUSPICIOUS_ACTIVITY")
                indicators = classification.get("indicators", [])
                cross_refs.append({
                    "source": "threat_classifier",
                    "category": category,
                    "indicator_count": len(indicators),
                })
                verification_notes.append(f"Classification cross-reference: {category}")
            except Exception as e:
                logger.warning(f"Verification classification cross-ref failed: {e}")

        if self._extractor:
            try:
                entities = await asyncio.to_thread(self._extractor.extract_all, text)
                total_entities = sum(len(v) for v in entities.values())
                cross_refs.append({
                    "source": "entity_extractor",
                    "entity_count": total_entities,
                })
                verification_notes.append(f"Entity cross-reference: {total_entities} entities found")
            except Exception as e:
                logger.warning(f"Verification entity cross-ref failed: {e}")

        if incident_data.get("source_data"):
            cross_refs.append({
                "source": "source_data",
                "data_points": len(incident_data["source_data"]),
            })

        has_cross_refs = len(cross_refs) >= 2
        no_red_flags = len(red_flags) == 0

        confidence = 0.5
        if has_cross_refs and no_red_flags:
            confidence = 0.8
        elif has_cross_refs:
            confidence = 0.6
        elif no_red_flags:
            confidence = 0.4

        if red_flags:
            verification_notes.append(f"Red flags detected: {', '.join(red_flags)}")
        else:
            verification_notes.append("No red flags detected in text")

        verified = confidence >= 0.6

        return {
            "verified": verified,
            "confidence": round(confidence, 2),
            "cross_references": cross_refs,
            "red_flags": red_flags,
            "notes": verification_notes,
        }

    async def _run_collect(self, incident_data: dict) -> dict:
        if not self._collector:
            return {"items": [], "sources": []}

        text = f"{incident_data.get('title', '')} {incident_data.get('description', '')}"
        if not text.strip():
            return {"items": [], "sources": []}

        words = text.split()
        keywords = [w for w in words if len(w) > 3][:10]

        news = await asyncio.to_thread(self._collector.collect_news, text, days=7)
        social = await asyncio.to_thread(self._collector.collect_social_media, keywords)
        web = await asyncio.to_thread(self._collector.search_web, text)

        all_items = news + social + web
        seen_urls = set()
        unique_items = []
        for item in all_items:
            if item["url"] not in seen_urls:
                seen_urls.add(item["url"])
                unique_items.append(item)

        sources = list(set(item["source"] for item in unique_items))

        return {
            "items": unique_items,
            "sources": sources,
            "total_items": len(unique_items),
        }

    async def _run_extract(self, incident_data: dict, collection_result: dict) -> dict:
        text = f"{incident_data.get('title', '')}. {incident_data.get('description', '')}".strip()
        entities = {"persons": [], "organizations": [], "locations": [], "dates": [], "events": [], "vehicles": [], "weapons": []}
        source_entities = []

        if self._extractor and text:
            entities = await asyncio.to_thread(self._extractor.extract_all, text)

        for item in collection_result.get("items", []):
            if item.get("entities"):
                source_entities.extend(item["entities"])

        return {
            "entities": entities,
            "source_entities": source_entities,
            "total_unique": sum(len(v) for v in entities.values()) if isinstance(entities, dict) else 0,
        }

    async def _run_classify(self, incident_data: dict) -> dict:
        text = f"{incident_data.get('title', '')}. {incident_data.get('description', '')}".strip()
        if not text:
            return {"category": "GENERIC", "confidence": 0.0, "indicators": []}

        if not self._classifier:
            return self._fallback_classify(text)

        try:
            return await asyncio.to_thread(self._classifier.classify, text)
        except Exception as e:
            logger.warning(f"Classification failed: {e}")
            return self._fallback_classify(text)

    async def _run_analyze(self, incident_data: dict, classification: dict, extraction: dict) -> dict:
        text = f"{incident_data.get('title', '')}. {incident_data.get('description', '')}".strip()

        category = classification.get("category", "GENERIC")
        confidence = classification.get("confidence", 0.0)
        indicators = classification.get("indicators", [])

        base_scores = {
            "TERRORIST_ATTACK": 95, "KIDNAPPING": 90, "ROBBERY": 60, "ASSAULT": 65,
            "VEHICLE_HIJACKING": 80, "BOMB_THREAT": 92, "IED": 95, "ARMED_CONFLICT": 90,
            "CIVIL_UNREST": 55, "NATURAL_DISASTER": 70, "CYBER_ATTACK": 80,
            "SURVEILLANCE": 40, "SUSPICIOUS_ACTIVITY": 30,
        }
        base_score = base_scores.get(category, 30)

        severity_multiplier = 1.0
        severity_keywords = [
            "explosive", "weapon", "mass casualty", "imminent", "active shooter",
            "chemical", "biological", "nuclear", "radiological", "cbrn",
            "coordinated", "simultaneous", "multiple", "casualt", "fatality",
            "critical", "severe", "emergency", "code red", "lockdown",
        ]
        for kw in severity_keywords:
            if kw in text.lower():
                severity_multiplier += 0.05

        indicator_bonus = min(0.3, len(indicators) * 0.05)
        entity_count = 0
        if isinstance(extraction.get("entities"), dict):
            entity_count = sum(len(v) for v in extraction["entities"].values())

        threat_score = min(100.0, base_score * severity_multiplier * (1.0 + indicator_bonus))
        overall_confidence = min(0.95, confidence + indicator_bonus + min(0.1, entity_count * 0.01))

        if threat_score >= 80:
            risk_level = "CRITICAL"
        elif threat_score >= 60:
            risk_level = "HIGH"
        elif threat_score >= 40:
            risk_level = "MEDIUM"
        elif threat_score >= 20:
            risk_level = "LOW"
        else:
            risk_level = "INFORMATIONAL"

        summary = self._generate_analysis_summary(category, threat_score, risk_level, entity_count, indicators)

        return {
            "threat_score": round(threat_score, 1),
            "risk_level": risk_level,
            "confidence": round(overall_confidence, 2),
            "category": category,
            "summary": summary,
            "indicator_count": len(indicators),
            "entity_count": entity_count,
        }

    async def _run_enrich(self, incident_data: dict, analysis_result: dict) -> dict:
        enriched = {}
        external_sources = []

        enriched["base_analysis"] = analysis_result

        location = incident_data.get("location", "")
        if location:
            enriched["geo_context"] = {
                "location": location,
                "region_hints": self._derive_region_hints(location),
            }
            external_sources.append("geo_database")

        enriched["temporal_context"] = {
            "reported_at": incident_data.get("timestamp", datetime.utcnow().isoformat()),
            "analysis_time": datetime.utcnow().isoformat(),
        }

        enriched["category_context"] = self._get_category_context(analysis_result.get("category", "GENERIC"))

        return {
            "enriched_data": enriched,
            "external_sources": list(set(external_sources)),
            "enrichment_count": len(enriched),
        }

    async def _run_verify(self, incident_data: dict, classification: dict, analysis: dict) -> dict:
        return await self.run_verification_pipeline(incident_data)

    async def _run_report(self, incident_data: dict, pipeline_results: dict) -> dict:
        analysis = pipeline_results.get("analysis", {})
        classification = pipeline_results.get("classification", {})
        verification = pipeline_results.get("verification", {})

        title = incident_data.get("title", "Untitled Incident")
        category = classification.get("category", "GENERIC")
        risk = analysis.get("risk_level", "UNKNOWN")
        score = analysis.get("threat_score", 0)
        confidence = analysis.get("confidence", 0)
        verified = verification.get("verified", False)

        entity_section = "No entities extracted"
        entities = pipeline_results.get("extraction", {}).get("entities", {})
        if isinstance(entities, dict):
            entity_lines = []
            for etype, elist in entities.items():
                if elist:
                    names = ", ".join(e["text"] for e in elist[:3])
                    entity_lines.append(f"  {etype}: {names}")
            if entity_lines:
                entity_section = "\n".join(entity_lines)

        collection_count = pipeline_results.get("collection", {}).get("total_items", 0)

        report_body = (
            f"INCIDENT: {title}\n"
            f"CLASSIFICATION: {category}\n"
            f"RISK LEVEL: {risk} ({score}/100)\n"
            f"CONFIDENCE: {confidence * 100:.0f}%\n"
            f"VERIFIED: {'Yes' if verified else 'No'}\n"
            f"OSINT ITEMS: {collection_count}\n"
            f"ENTITIES:\n{entity_section}"
        )

        return {
            "report": report_body,
            "generated_at": datetime.utcnow().isoformat(),
            "format": "text",
        }

    def _generate_analysis_summary(self, category: str, score: float, risk: str, entity_count: int, indicators: list) -> str:
        indicator_text = f"{len(indicators)} threat indicators" if indicators else "no specific threat indicators"
        return (
            f"Analysis classified as {category} with {risk} risk level ({score:.1f}/100). "
            f"Found {entity_count} entities and {indicator_text}."
        )

    def _derive_region_hints(self, location: str) -> list:
        hints = []
        known_regions = {
            "mogadishu": "Banadir", "hargeisa": "Maroodi Jeex", "kismayo": "Lower Juba",
            "baidoa": "Bay", "galkayo": "Mudug", "bosaso": "Bari", "garowe": "Nugaal",
            "berbera": "Sahil", "jowhar": "Middle Shabelle", "beledweyne": "Hiran",
        }
        lower_loc = location.lower()
        for city, region in known_regions.items():
            if city in lower_loc:
                hints.append(region)
        return hints

    def _get_category_context(self, category: str) -> dict:
        contexts = {
            "TERRORIST_ATTACK": {"typical_actors": ["Al-Shabaab", "ISIS", "Local militias"], "modus_operandi": ["VBIED", "Suicide bombing", "Armed assault"]},
            "KIDNAPPING": {"typical_actors": ["Criminal gangs", "Militant groups"], "modus_operandi": ["Roadside abduction", "Home invasion", "Vehicle ambush"]},
            "IED": {"typical_actors": ["Al-Shabaab", "Insurgent groups"], "modus_operandi": ["Roadside IED", "VBIED", "Pressure plate"]},
            "ARMED_CONFLICT": {"typical_actors": ["Clan militias", "Government forces", "AMISOM"], "modus_operandi": ["Ambush", "Firefight", "Siege"]},
            "CIVIL_UNREST": {"typical_actors": ["Civilians", "Protest groups"], "modus_operandi": ["Demonstration", "Riot", "Property damage"]},
        }
        return contexts.get(category, {"typical_actors": ["Unknown"], "modus_operandi": ["Unknown"]})

    def _fallback_classify(self, text: str) -> dict:
        lower_text = text.lower()
        category_scores = {}
        fallback_categories = {
            "TERRORIST_ATTACK": ["bomb", "explos", "terror", "attack", "jihad", "isis", "al-qaeda", "ied", "suicide"],
            "KIDNAPPING": ["kidnap", "hostage", "abduct", "ransom", "captive"],
            "ARMED_ASSAULT": ["shooting", "gun", "armed", "assault", "weapon", "rifle", "pistol"],
            "CYBER_ATTACK": ["cyber", "hack", "breach", "malware", "ransomware", "phishing", "ddos"],
            "NATURAL_DISASTER": ["earthquake", "flood", "hurricane", "tsunami", "wildfire", "tornado"],
            "SUSPICIOUS_ACTIVITY": ["suspicious", "unusual", "unidentified", "unknown"],
        }
        for cat, keywords in fallback_categories.items():
            score = sum(10 for kw in keywords if kw in lower_text)
            if score > 0:
                category_scores[cat] = score
        best_category = max(category_scores, key=category_scores.get) if category_scores else "GENERIC"
        return {"category": best_category, "confidence": 0.5, "indicators": []}

    def _fallback_extract(self, text: str) -> dict:
        return {"entities": [], "total_count": 0}
