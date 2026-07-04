from typing import Optional, Any, Dict, List
from qdrant_client import QdrantClient
from qdrant_client.http import models
from qdrant_client.http.models import Distance, VectorParams

from config.settings import get_settings
from core.logging import get_logger

logger = get_logger(__name__)


class VectorStoreService:
    _instance: Optional["VectorStoreService"] = None
    _client: Optional[QdrantClient] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    async def init(self):
        if self._client is None:
            settings = get_settings()
            self._client = QdrantClient(url=settings.qdrant_url)

    def _ensure_collection(self, collection_name: str, vector_size: int = 768):
        collections = self._client.get_collections().collections
        existing = {c.name for c in collections}
        if collection_name not in existing:
            self._client.create_collection(
                collection_name=collection_name,
                vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE),
            )

    async def upsert(self, collection_name: str, point_id: str, vector: List[float], payload: Dict[str, Any] = None) -> None:
        settings = get_settings()
        self._ensure_collection(collection_name, len(vector))
        self._client.upsert(
            collection_name=collection_name,
            points=[models.PointStruct(id=point_id, vector=vector, payload=payload or {})],
        )

    async def search(self, collection_name: str, vector: List[float], top_k: int = 10) -> List[Dict[str, Any]]:
        settings = get_settings()
        self._ensure_collection(collection_name, len(vector))
        results = self._client.search(
            collection_name=collection_name,
            query_vector=vector,
            limit=top_k,
            with_payload=True,
        )
        return [
            {
                "id": r.id,
                "score": r.score,
                "payload": r.payload,
            }
            for r in results
        ]

    async def delete(self, collection_name: str, point_id: str) -> None:
        if self._client:
            self._client.delete(
                collection_name=collection_name,
                points_selector=models.PointIdsList(points=[point_id]),
            )

    async def bulk_upsert(self, collection_name: str, points: List[Dict[str, Any]]) -> None:
        if not points:
            return
        settings = get_settings()
        vector_size = len(points[0]["vector"])
        self._ensure_collection(collection_name, vector_size)
        self._client.upsert(
            collection_name=collection_name,
            points=[
                models.PointStruct(id=p["id"], vector=p["vector"], payload=p.get("payload", {}))
                for p in points
            ],
        )


vector_store = VectorStoreService()
