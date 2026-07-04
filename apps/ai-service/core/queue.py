import json
from typing import Optional, Callable, Awaitable, Any, Dict
from aio_pika import connect_robust, IncomingMessage, Message, ExchangeType

from config.settings import get_settings
from core.logging import get_logger

logger = get_logger(__name__)


class QueueService:
    _instance: Optional["QueueService"] = None
    _connection = None
    _channel = None
    _exchange = None
    _consumers: Dict[str, Callable] = {}

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    async def init(self):
        if self._connection is None:
            settings = get_settings()
            self._connection = await connect_robust(settings.rabbitmq_url)
            self._channel = await self._connection.channel()
            self._exchange = await self._channel.declare_exchange("safetrack", ExchangeType.TOPIC, durable=True)

    async def close(self):
        if self._connection:
            await self._connection.close()
            self._connection = None
            self._channel = None
            self._exchange = None

    async def publish(self, routing_key: str, message: Dict[str, Any]) -> None:
        if not self._exchange:
            await self.init()
        msg = Message(
            body=json.dumps(message, default=str).encode(),
            delivery_mode=2,
            content_type="application/json",
        )
        await self._exchange.publish(msg, routing_key=routing_key)
        logger.info("Published message", extra={"routing_key": routing_key, "message_type": type(message).__name__})

    async def subscribe(self, routing_key: str, callback: Callable[[Dict[str, Any]], Awaitable[None]]) -> None:
        if not self._channel:
            await self.init()
        queue = await self._channel.declare_queue(exclusive=True)
        await queue.bind(self._exchange, routing_key=routing_key)

        async def on_message(message: IncomingMessage):
            async with message.process():
                try:
                    data = json.loads(message.body.decode())
                    await callback(data)
                except Exception as e:
                    logger.error(f"Consumer error: {e}", exc_info=True)

        await queue.consume(on_message)
        self._consumers[routing_key] = callback
        logger.info(f"Subscribed to {routing_key}")


queue_service = QueueService()
