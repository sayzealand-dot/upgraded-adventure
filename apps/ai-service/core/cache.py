import json
from typing import Optional, Any
from redis.asyncio import Redis

from config.settings import get_settings


class CacheService:
    _instance: Optional["CacheService"] = None
    _redis: Optional[Redis] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    async def init(self):
        if self._redis is None:
            settings = get_settings()
            self._redis = Redis.from_url(settings.redis_url, decode_responses=True)

    async def close(self):
        if self._redis:
            await self._redis.close()
            self._redis = None

    async def get(self, key: str) -> Optional[Any]:
        if not self._redis:
            return None
        val = await self._redis.get(key)
        if val:
            return json.loads(val)
        return None

    async def set(self, key: str, value: Any, ttl: int = 300) -> None:
        if not self._redis:
            return
        await self._redis.setex(key, ttl, json.dumps(value, default=str))

    async def delete(self, key: str) -> None:
        if not self._redis:
            return
        await self._redis.delete(key)

    async def exists(self, key: str) -> bool:
        if not self._redis:
            return False
        return bool(await self._redis.exists(key))

    async def publish(self, channel: str, message: Any) -> None:
        if not self._redis:
            return
        await self._redis.publish(channel, json.dumps(message, default=str))


cache_service = CacheService()
