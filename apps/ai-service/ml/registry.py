from typing import Optional, Dict, Any
from config.settings import get_settings
from config.constants import LLMProvider
from ml.providers.base import LLMProviderBase
from ml.providers.openai import OpenAIProvider
from ml.providers.anthropic import AnthropicProvider
from ml.providers.gemini import GeminiProvider
from ml.providers.llama import LlamaProvider
from ml.providers.deepseek import DeepSeekProvider
from ml.providers.mistral import MistralProvider


class ModelRegistry:
    _instance: Optional["ModelRegistry"] = None
    _providers: Dict[str, LLMProviderBase] = {}
    _models: Dict[str, Any] = {}

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def initialize(self):
        settings = get_settings()
        configs = {
            LLMProvider.OPENAI: (OpenAIProvider, settings.openai_api_key, "gpt-4o", ""),
            LLMProvider.ANTHROPIC: (AnthropicProvider, settings.anthropic_api_key, "claude-3-5-sonnet-20241022", ""),
            LLMProvider.GEMINI: (GeminiProvider, settings.gemini_api_key, "gemini-pro", ""),
            LLMProvider.LLAMA: (LlamaProvider, "", "llama-3-70b", settings.llama_endpoint),
            LLMProvider.DEEPSEEK: (DeepSeekProvider, settings.deepseek_api_key, "deepseek-chat", "https://api.deepseek.com"),
            LLMProvider.MISTRAL: (MistralProvider, settings.mistral_api_key, "mistral-large-latest", ""),
        }
        for provider_name, (cls, key, model, endpoint) in configs.items():
            if key or provider_name == LLMProvider.LLAMA:
                self._providers[provider_name.value] = cls(api_key=key, model=model, endpoint=endpoint)

    def get_provider(self, name: Optional[str] = None) -> LLMProviderBase:
        settings = get_settings()
        target = name or settings.default_llm_provider
        if target in self._providers:
            return self._providers[target]
        if self._providers:
            return list(self._providers.values())[0]
        return OpenAIProvider(api_key="")

    def register_model(self, name: str, model: Any):
        self._models[name] = model

    def get_model(self, name: str) -> Optional[Any]:
        return self._models.get(name)

    def list_providers(self) -> list[str]:
        return list(self._providers.keys())

    def list_models(self) -> list[str]:
        return list(self._models.keys())


model_registry = ModelRegistry()
