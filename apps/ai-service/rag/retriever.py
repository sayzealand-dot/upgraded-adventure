import os
import logging
from typing import Any, Optional

logger = logging.getLogger("safetrack-ai")

try:
    from qdrant_client import AsyncQdrantClient, QdrantClient
    from qdrant_client.http import models as qdrant_models
    HAS_QDRANT = True
except ImportError:
    HAS_QDRANT = False

from embeddings.embedder import get_embedder

COLLECTION_NAME = "safetrack_incidents"
VECTOR_SIZE = 1536


class RAGRetriever:

    def __init__(self):
        self._embedder = get_embedder()
        host = os.environ.get("QDRANT_HOST", "localhost")
        port = int(os.environ.get("QDRANT_PORT", "6333"))
        self._client = None
        self._async_client = None
        if HAS_QDRANT:
            self._client = QdrantClient(host=host, port=port)
            self._async_client = AsyncQdrantClient(host=host, port=port)
        else:
            logger.warning("Qdrant client not available")

    async def _ensure_collection(self):
        if not self._async_client:
            return
        try:
            collections = await self._async_client.get_collections()
            existing = {c.name for c in collections.collections}
            if COLLECTION_NAME not in existing:
                await self._async_client.create_collection(
                    collection_name=COLLECTION_NAME,
                    vectors_config=qdrant_models.VectorParams(
                        size=VECTOR_SIZE,
                        distance=qdrant_models.Distance.COSINE,
                    ),
                )
                logger.info(f"Created collection: {COLLECTION_NAME}")
        except Exception as e:
            logger.error(f"Failed to ensure collection: {e}")

    async def search(self, query: str, limit: int = 10) -> list:
        if not self._async_client:
            logger.warning("Qdrant unavailable, returning empty results")
            return []

        await self._ensure_collection()
        query_vector = self._embedder.embed_text(query)

        try:
            results = await self._async_client.search(
                collection_name=COLLECTION_NAME,
                query_vector=query_vector,
                limit=limit,
                with_payload=True,
                with_vectors=False,
            )
            return [
                {
                    "incident_id": r.payload.get("incident_id", ""),
                    "text": r.payload.get("text", ""),
                    "metadata": r.payload.get("metadata", {}),
                    "score": r.score,
                }
                for r in results
            ]
        except Exception as e:
            logger.error(f"Search failed: {e}")
            return []

    async def index(self, incident_id: str, text: str, metadata: dict = None):
        if not self._async_client:
            logger.warning("Qdrant unavailable, skipping index")
            return

        await self._ensure_collection()
        vector = self._embedder.embed_text(text)
        payload = {
            "incident_id": incident_id,
            "text": text,
            "metadata": metadata or {},
        }

        try:
            await self._async_client.upsert(
                collection_name=COLLECTION_NAME,
                points=[
                    qdrant_models.PointStruct(
                        id=hash(incident_id) % (2**63),
                        vector=vector,
                        payload=payload,
                    )
                ],
            )
            logger.info(f"Indexed incident: {incident_id}")
        except Exception as e:
            logger.error(f"Index failed for {incident_id}: {e}")

    async def delete(self, incident_id: str):
        if not self._async_client:
            logger.warning("Qdrant unavailable, skipping delete")
            return

        try:
            await self._async_client.delete(
                collection_name=COLLECTION_NAME,
                points_selector=qdrant_models.Filter(
                    must=[
                        qdrant_models.FieldCondition(
                            key="incident_id",
                            match=qdrant_models.MatchValue(value=incident_id),
                        )
                    ]
                ),
            )
            logger.info(f"Deleted incident: {incident_id}")
        except Exception as e:
            logger.error(f"Delete failed for {incident_id}: {e}")

    async def batch_index(self, incidents: list):
        if not self._async_client:
            logger.warning("Qdrant unavailable, skipping batch index")
            return

        await self._ensure_collection()
        points = []
        for item in incidents:
            incident_id = item.get("incident_id")
            text = item.get("text", "")
            metadata = item.get("metadata", {})
            vector = self._embedder.embed_text(text)
            point_id = hash(incident_id) % (2**63)
            points.append(
                qdrant_models.PointStruct(
                    id=point_id,
                    vector=vector,
                    payload={
                        "incident_id": incident_id,
                        "text": text,
                        "metadata": metadata,
                    },
                )
            )

        try:
            await self._async_client.upsert(
                collection_name=COLLECTION_NAME,
                points=points,
            )
            logger.info(f"Batch indexed {len(incidents)} incidents")
        except Exception as e:
            logger.error(f"Batch index failed: {e}")
