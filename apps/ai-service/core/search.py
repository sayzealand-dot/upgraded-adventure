from typing import Optional, Any, Dict, List
from elasticsearch import AsyncElasticsearch

from config.settings import get_settings
from core.logging import get_logger

logger = get_logger(__name__)


class SearchService:
    _instance: Optional["SearchService"] = None
    _client: Optional[AsyncElasticsearch] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    async def init(self):
        if self._client is None:
            settings = get_settings()
            self._client = AsyncElasticsearch(settings.elasticsearch_url)

    async def close(self):
        if self._client:
            await self._client.close()
            self._client = None

    async def index(self, index: str, doc_id: str, body: Dict[str, Any]) -> None:
        if not self._client:
            await self.init()
        await self._client.index(index=index, id=doc_id, body=body, refresh="wait_for")

    async def search(self, index: str, query: Dict[str, Any], size: int = 20) -> List[Dict[str, Any]]:
        if not self._client:
            await self.init()
        response = await self._client.search(index=index, body={"query": query}, size=size)
        return [hit["_source"] for hit in response["hits"]["hits"]]

    async def delete(self, index: str, doc_id: str) -> None:
        if not self._client:
            await self.init()
        await self._client.delete(index=index, id=doc_id)

    async def bulk_index(self, index: str, documents: List[Dict[str, Any]]) -> None:
        if not self._client:
            await self.init()
        actions = []
        for doc in documents:
            actions.append({"index": {"_index": index, "_id": doc.get("id")}})
            actions.append(doc)
        await self._client.bulk(operations=actions, refresh="wait_for")


search_service = SearchService()
