from abc import ABC, abstractmethod
from typing import Optional, List, Dict, Any


class LLMProviderBase(ABC):
    provider_name: str = "base"

    def __init__(self, api_key: str, model: str = "", endpoint: str = ""):
        self.api_key = api_key
        self.model = model
        self.endpoint = endpoint

    @abstractmethod
    async def generate(self, prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        pass

    @abstractmethod
    async def generate_with_system(self, system_prompt: str, user_prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        pass

    @abstractmethod
    async def analyze(self, text: str, task: str, **kwargs) -> Dict[str, Any]:
        pass

    @abstractmethod
    async def embed(self, texts: List[str]) -> List[List[float]]:
        pass

    async def chat(self, messages: List[Dict[str, str]], temperature: float = 0.7, max_tokens: int = 2000) -> str:
        return await self.generate_with_system(
            system_prompt=messages[0]["content"] if messages and messages[0]["role"] == "system" else "",
            user_prompt=messages[-1]["content"] if messages else "",
            temperature=temperature,
            max_tokens=max_tokens,
        )

    def _safe_call(self, func, default_return=None):
        try:
            return func
        except Exception as e:
            from core.logging import get_logger
            get_logger(__name__).error(f"Provider {self.provider_name} error: {e}", exc_info=True)
            return default_return
