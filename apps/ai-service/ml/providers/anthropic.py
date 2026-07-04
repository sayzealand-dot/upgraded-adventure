from anthropic import AsyncAnthropic
from typing import Optional, List, Dict, Any
from ml.providers.base import LLMProviderBase


class AnthropicProvider(LLMProviderBase):
    provider_name = "anthropic"

    def __init__(self, api_key: str, model: str = "claude-3-5-sonnet-20241022", endpoint: str = ""):
        super().__init__(api_key, model, endpoint)
        self.client = AsyncAnthropic(api_key=api_key) if api_key else None

    async def generate(self, prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        if not self.client:
            return "Anthropic not configured"
        response = await self.client.messages.create(
            model=self.model,
            max_tokens=max_tokens,
            temperature=temperature,
            messages=[{"role": "user", "content": prompt}],
        )
        return response.content[0].text if response.content else ""

    async def generate_with_system(self, system_prompt: str, user_prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        if not self.client:
            return "Anthropic not configured"
        response = await self.client.messages.create(
            model=self.model,
            max_tokens=max_tokens,
            temperature=temperature,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
        )
        return response.content[0].text if response.content else ""

    async def analyze(self, text: str, task: str, **kwargs) -> Dict[str, Any]:
        if not self.client:
            return {"error": "Anthropic not configured"}
        system = f"You are a security intelligence analyst. Perform the following task and return JSON: {task}"
        response = await self.client.messages.create(
            model=self.model,
            max_tokens=2000,
            system=system,
            messages=[{"role": "user", "content": text}],
        )
        import json
        content = response.content[0].text if response.content else "{}"
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            return {"raw": content}

    async def embed(self, texts: List[str]) -> List[List[float]]:
        return [[0.0] * 768 for _ in texts]
