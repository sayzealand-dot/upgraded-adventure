from typing import List, Optional
import numpy as np


class Embedder:
    def __init__(self, model_name: str = "intfloat/e5-large-v2"):
        self.model_name = model_name
        self.model = None
        self.tokenizer = None
        self.dimension = 768
        self.is_loaded = False

    async def load(self):
        if not self.is_loaded:
            try:
                from sentence_transformers import SentenceTransformer
                self.model = SentenceTransformer(self.model_name)
                self.dimension = self.model.get_sentence_embedding_dimension()
                self.is_loaded = True
            except Exception:
                self.is_loaded = False

    async def embed(self, texts: List[str], normalize: bool = True) -> List[List[float]]:
        await self.load()
        if not self.is_loaded or self.model is None:
            return [[0.0] * self.dimension for _ in texts]
        embeddings = self.model.encode(texts, normalize_embeddings=normalize, show_progress_bar=False)
        return embeddings.tolist()

    async def embed_query(self, query: str) -> List[float]:
        await self.load()
        if not self.is_loaded or self.model is None:
            return [0.0] * self.dimension
        emb = self.model.encode(query, normalize_embeddings=True, show_progress_bar=False)
        return emb.tolist()

    async def compute_similarity(self, text1: str, text2: str) -> float:
        emb1, emb2 = await self.embed([text1, text2])
        v1, v2 = np.array(emb1), np.array(emb2)
        return float(np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2)))
