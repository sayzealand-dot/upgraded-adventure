from openai import AsyncOpenAI
from typing import Optional, List, Dict, Any
from ml.providers.base import LLMProviderBase


class OpenAIProvider(LLMProviderBase):
    provider_name = "openai"

    def __init__(self, api_key: str, model: str = "gpt-4o", endpoint: str = ""):
        super().__init__(api_key, model, endpoint)
        default_model = "gpt-4o"
        self.client = AsyncOpenAI(api_key=api_key) if api_key else None
        self.embed_model = "text-embedding-3-large"

    async def generate(self, prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        if not self.client:
            return "OpenAI not configured"
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=temperature,
            max_tokens=max_tokens,
        )
        return response.choices[0].message.content or ""

    async def generate_with_system(self, system_prompt: str, user_prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        if not self.client:
            return "OpenAI not configured"
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=temperature,
            max_tokens=max_tokens,
        )
        return response.choices[0].message.content or ""

    async def analyze(self, text: str, task: str, **kwargs) -> Dict[str, Any]:
        if not self.client:
            return {"error": "OpenAI not configured"}
        system = f"You are a security intelligence analyst. Perform the following task: {task}"
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": text},
            ],
            response_format={"type": "json_object"},
        )
        import json
        try:
            return json.loads(response.choices[0].message.content or "{}")
        except json.JSONDecodeError:
            return {"raw": response.choices[0].message.content}

    async def embed(self, texts: List[str]) -> List[List[float]]:
        if not self.client:
            return [[0.0] * 768 for _ in texts]
        response = await self.client.embeddings.create(model=self.embed_model, input=texts)
        return [item.embedding for item in response.data]
