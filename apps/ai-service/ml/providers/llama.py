import httpx
from typing import Optional, List, Dict, Any
from ml.providers.base import LLMProviderBase


class LlamaProvider(LLMProviderBase):
    provider_name = "llama"

    def __init__(self, api_key: str = "", model: str = "llama-3-70b", endpoint: str = "http://localhost:8080/v1"):
        super().__init__(api_key, model, endpoint)
        self.client = httpx.AsyncClient(timeout=120.0)

    async def _post(self, payload: dict) -> dict:
        response = await self.client.post(f"{self.endpoint}/chat/completions", json=payload)
        response.raise_for_status()
        return response.json()

    async def generate(self, prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        payload = {"model": self.model, "messages": [{"role": "user", "content": prompt}], "temperature": temperature, "max_tokens": max_tokens}
        data = await self._post(payload)
        return data["choices"][0]["message"]["content"]

    async def generate_with_system(self, system_prompt: str, user_prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        payload = {"model": self.model, "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}], "temperature": temperature, "max_tokens": max_tokens}
        data = await self._post(payload)
        return data["choices"][0]["message"]["content"]

    async def analyze(self, text: str, task: str, **kwargs) -> Dict[str, Any]:
        system = f"You are a security intelligence analyst. Perform the following task and return JSON: {task}"
        payload = {"model": self.model, "messages": [{"role": "system", "content": system}, {"role": "user", "content": f"{text}\n\nReturn ONLY valid JSON."}], "temperature": 0.1, "max_tokens": 2000}
        data = await self._post(payload)
        content = data["choices"][0]["message"]["content"]
        import json
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            return {"raw": content}

    async def embed(self, texts: List[str]) -> List[List[float]]:
        return [[0.0] * 768 for _ in texts]
