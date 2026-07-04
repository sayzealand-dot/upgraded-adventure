from typing import Any, Dict, Callable, Awaitable, Optional
from config.constants import EventType
from core.logging import get_logger

logger = get_logger(__name__)


class EventBus:
    _subscribers: Dict[str, list[Callable]] = {}
    _queue_service = None

    @classmethod
    async def init(cls, settings=None):
        from core.queue import queue_service
        cls._queue_service = queue_service
        if settings:
            await queue_service.init()

    @classmethod
    async def close(cls):
        if cls._queue_service:
            await cls._queue_service.close()

    @classmethod
    def subscribe(cls, event_type: EventType):
        def decorator(func: Callable[[Dict[str, Any]], Awaitable[None]]):
            if event_type.value not in cls._subscribers:
                cls._subscribers[event_type.value] = []
            cls._subscribers[event_type.value].append(func)
            return func
        return decorator

    @classmethod
    async def publish(cls, event_type: EventType, data: Dict[str, Any]) -> None:
        message = {"event": event_type.value, "data": data}
        if cls._queue_service:
            await cls._queue_service.publish(event_type.value, message)
        handlers = cls._subscribers.get(event_type.value, [])
        for handler in handlers:
            try:
                await handler(data)
            except Exception as e:
                logger.error(f"Event handler error: {e}", exc_info=True)
        logger.info(f"Event published: {event_type.value}")
