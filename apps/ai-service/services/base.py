import time
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession

from config.settings import get_settings
from core.logging import get_logger
from ml.registry import model_registry


class BaseService:
    def __init__(self, session: Optional[AsyncSession] = None):
        self.session = session
        self.settings = get_settings()
        self.logger = get_logger(self.__class__.__name__)
        self._init_provider()

    def _init_provider(self):
        self.llm = model_registry.get_provider()

    def _start_timer(self) -> float:
        return time.time()

    def _end_timer(self, start: float) -> float:
        return (time.time() - start) * 1000

    def _get_model_name(self) -> str:
        return self.llm.provider_name if self.llm else "unknown"

    async def _ensure_provider(self, provider_name: Optional[str] = None):
        if provider_name and provider_name != self.llm.provider_name:
            self.llm = model_registry.get_provider(provider_name)
