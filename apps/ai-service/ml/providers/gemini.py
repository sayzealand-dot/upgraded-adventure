import google.generativeai as genai
from typing import Optional, List, Dict, Any
from ml.providers.base import LLMProviderBase


class GeminiProvider(LLMProviderBase):
    provider_name = "gemini"

    def __init__(self, api_key: str, model: str = "gemini-pro", endpoint: str = ""):
        super().__init__(api_key, model, endpoint)
        if api_key:
            genai.configure(api_key=api_key)

    async def generate(self, prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        if not self.api_key:
            return "Gemini not configured"
        model = genai.GenerativeModel(self.model)
        response = await model.generate_content_async(prompt, generation_config={"temperature": temperature, "max_output_tokens": max_tokens})
        return response.text

    async def generate_with_system(self, system_prompt: str, user_prompt: str, temperature: float = 0.7, max_tokens: int = 2000, **kwargs) -> str:
        if not self.api_key:
            return "Gemini not configured"
        model = genai.GenerativeModel(self.model, system_instruction=system_prompt)
        response = await model.generate_content_async(user_prompt, generation_config={"temperature": temperature, "max_output_tokens": max_tokens})
        return response.text

    async def analyze(self, text: str, task: str, **kwargs) -> Dict[str, Any]:
        if not self.api_key:
            return {"error": "Gemini not configured"}
        system = f"You are a security intelligence analyst. Perform the following task and return JSON: {task}"
        model = genai.GenerativeModel(self.model, system_instruction=system)
        response = await model.generate_content_async(
            f"{text}\n\nReturn ONLY valid JSON.",
            generation_config={"temperature": 0.1},
        )
        import json
        try:
            return json.loads(response.text)
        except json.JSONDecodeError:
            return {"raw": response.text}

    async def embed(self, texts: List[str]) -> List[List[float]]:
        if not self.api_key:
            return [[0.0] * 768 for _ in texts]
        result = await genai.embed_content_async(model="models/embedding-001", content=texts)
        return result["embedding"]
