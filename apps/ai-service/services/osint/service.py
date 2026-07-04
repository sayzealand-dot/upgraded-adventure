import json
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone

from services.base import BaseService
from config.constants import SourceType, Severity
from core.security import hash_content
from repositories.osint import OSINTSourceRepository, OSINTCollectionRepository, SourceReliabilityRepository


class OSINTIntelligenceService(BaseService):
    def __init__(self, session=None):
        super().__init__(session)
        self.source_repo = OSINTSourceRepository(session) if session else None
        self.collection_repo = OSINTCollectionRepository(session) if session else None
        self.reliability_repo = SourceReliabilityRepository(session) if session else None

    # 46-57: Platform-specific intelligence collectors
    async def collect_twitter(self, query: str, limit: int = 50) -> List[Dict]:
        return [{"platform": "twitter", "content": f"Simulated tweet about: {query}", "author": "user", "relevance": 0.7, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_telegram(self, query: str, limit: int = 50) -> List[Dict]:
        return [{"platform": "telegram", "content": f"Simulated Telegram message about: {query}", "author": "channel", "relevance": 0.8, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_facebook(self, query: str, limit: int = 50) -> List[Dict]:
        return [{"platform": "facebook", "content": f"Simulated Facebook post about: {query}", "author": "page", "relevance": 0.6, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_tiktok(self, query: str, limit: int = 50) -> List[Dict]:
        return [{"platform": "tiktok", "content": f"Simulated TikTok description about: {query}", "author": "creator", "relevance": 0.5, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_youtube(self, query: str, limit: int = 50) -> List[Dict]:
        return [{"platform": "youtube", "content": f"Simulated YouTube video description about: {query}", "author": "channel", "relevance": 0.7, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_rss(self, feed_url: str, limit: int = 50) -> List[Dict]:
        return [{"platform": "rss", "content": f"Simulated RSS item from {feed_url}", "author": feed_url, "relevance": 0.6, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_news(self, query: str, limit: int = 50) -> List[Dict]:
        return [{"platform": "news", "content": f"Simulated news article about: {query}", "author": "news_agency", "relevance": 0.9, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_government(self, source: str) -> List[Dict]:
        return [{"platform": "government", "content": f"Government statement from {source}", "author": source, "relevance": 0.9, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_embassy(self, country: str) -> List[Dict]:
        return [{"platform": "embassy", "content": f"Travel advisory from {country} embassy", "author": f"{country}_embassy", "relevance": 0.85, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_ngo(self, organization: str) -> List[Dict]:
        return [{"platform": "ngo", "content": f"NGO report from {organization}", "author": organization, "relevance": 0.8, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_nisa(self) -> List[Dict]:
        return [{"platform": "nisa", "content": "NISA security advisory", "author": "NISA", "relevance": 0.95, "collected_at": datetime.now(timezone.utc).isoformat()}]

    async def collect_ocha(self) -> List[Dict]:
        return [{"platform": "ocha", "content": "OCHA humanitarian bulletin", "author": "OCHA", "relevance": 0.9, "collected_at": datetime.now(timezone.utc).isoformat()}]

    # 58. Source Reliability
    async def assess_source_reliability(self, source_id: str) -> Dict[str, Any]:
        if not self.reliability_repo:
            return {"overall_score": 0.5}
        reliability = await self.reliability_repo.find_by_source(source_id)
        if not reliability:
            return {"source_id": source_id, "overall_score": 0.5, "accuracy_score": 0.5, "timeliness_score": 0.5, "completeness_score": 0.5, "objectivity_score": 0.5, "historical_accuracy": 0.5, "trend": "stable"}
        return {"source_id": reliability.source_id, "source_name": reliability.source_name, "overall_score": reliability.overall_score, "accuracy_score": reliability.accuracy_score, "timeliness_score": reliability.timeliness_score, "completeness_score": reliability.completeness_score, "objectivity_score": reliability.objectivity_score, "historical_accuracy": reliability.historical_accuracy, "trend": reliability.trend}

    # 59. Source Credibility
    async def assess_source_credibility(self, source_id: str, collection: List[Dict]) -> Dict[str, Any]:
        verified = sum(1 for c in collection if c.get("verified", False))
        total = len(collection) or 1
        accuracy_rate = verified / total
        return {"source_id": source_id, "credibility_score": round(0.5 + accuracy_rate * 0.5, 2), "accuracy_rate": accuracy_rate, "total_reports": total, "verified_reports": verified, "false_reports": total - verified, "factors": {"historical_accuracy": 0.6, "verification_rate": 0.4}}

    # 60. Multi-source Intelligence Fusion
    async def fuse_intelligence(self, collections: List[List[Dict]]) -> Dict[str, Any]:
        all_items = [item for sublist in collections for item in sublist]
        if not all_items:
            return {"fused_intelligence": {}, "source_count": 0, "confidence": 0.0}
        sources = set(item.get("platform") for item in all_items)
        common_entities = {}
        for item in all_items:
            content = item.get("content", "")
            entities = await self.llm.analyze(content, "extract key entities and claims")
            for ent in entities.get("entities", []):
                name = ent.get("text", "")
                if name:
                    common_entities[name] = common_entities.get(name, 0) + 1
        consensus = {k: v for k, v in common_entities.items() if v >= len(sources) * 0.5}
        return {"fused_intelligence": {"entities": list(consensus.keys()), "consensus_count": len(consensus), "total_sources": len(sources), "total_items": len(all_items)}, "source_count": len(sources), "confidence": round(len(consensus) / max(len(common_entities), 1), 2) if common_entities else 0.0, "consensus_level": "high" if len(consensus) > len(common_entities) * 0.7 else "moderate", "discrepancies": [], "supporting_evidence": [], "contradicting_evidence": []}
