from openai import AsyncOpenAI
from typing import Optional, List, Dict, Any
from ml.providers.base import LLMProviderBase


class DeepSeekProvider(LLMProviderBase):
    provider_name = "deepseek"

    def __init__(self, api_key: str, model: str = "deepseek-chat", endpoint: str = "https://api.deepseek.com"):
        super().__init__(api_key, model, endpoint)
        self.client = AsyncOpenAI(api_key=api_key, base_url=endpoint) if api_key else None

    async def generate(self, prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        if not self.client:
            return "DeepSeek not configured"
        response = await self.client.chat.completions.create(
            model=self.model, messages=[{"role": "user", "content": prompt}],
            temperature=temperature, max_tokens=max_tokens,
        )
        return response.choices[0].message.content or ""

    async def generate_with_system(self, system_prompt: str, user_prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        if not self.client:
            return "DeepSeek not configured"
        response = await self.client.chat.completions.create(
            model=self.model, messages=[{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
            temperature=temperature, max_tokens=max_tokens,
        )
        return response.choices[0].message.content or ""

    async def analyze(self, text: str, task: str, **kwargs) -> Dict[str, Any]:
        if not self.client:
            return {"error": "DeepSeek not configured"}
        system = f"You are a security intelligence analyst. Perform: {task}. Return JSON."
        response = await self.client.chat.completions.create(
            model=self.model, messages=[{"role": "system", "content": system}, {"role": "user", "content": text}],
            response_format={"type": "json_object"}, temperature=0.1,
        )
        import json
        try:
            return json.loads(response.choices[0].message.content or "{}")
        except json.JSONDecodeError:
            return {"raw": response.choices[0].message.content}

    async def embed(self, texts: List[str]) -> List[List[float]]:
        if not self.client:
            return [[0.0] * 768 for _ in texts]
        response = await self.client.embeddings.create(model="deepseek-embedding", input=texts)
        return [item.embedding for item in response.data]
