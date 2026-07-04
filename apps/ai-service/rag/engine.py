from typing import Optional, List, Dict, Any
from core.vector_store import vector_store
from core.search import search_service
from ml.models.embedder import Embedder
from ml.providers.base import LLMProviderBase


class RAGEngine:
    def __init__(self, llm_provider: Optional[LLMProviderBase] = None):
        self.llm = llm_provider
        self.embedder = Embedder()

    async def retrieve(self, question: str, top_k: int = 5, filters: Optional[Dict] = None) -> List[Dict]:
        await self.embedder.load()
        query_vector = await self.embedder.embed_query(question)
        vector_results = await vector_store.search("documents", query_vector, top_k=top_k)
        results = []
        for r in vector_results:
            payload = r.get("payload", {})
            if not filters or all(payload.get(k) == v for k, v in filters.items()):
                results.append({"content": payload.get("text", ""), "score": r.get("score", 0), "source": payload.get("source", ""), "title": payload.get("title", ""), "metadata": payload})
        try:
            es_results = await search_service.search("documents", {"match": {"content": question}}, size=top_k)
            seen_sources = {r.get("source") for r in results}
            for es_r in es_results:
                source = es_r.get("source", "")
                if source not in seen_sources:
                    results.append({"content": es_r.get("content", ""), "score": 0.5, "source": source, "title": es_r.get("title", ""), "metadata": es_r})
                    seen_sources.add(source)
        except Exception:
            pass
        results.sort(key=lambda x: x["score"], reverse=True)
        return results[:top_k]

    async def generate(self, question: str, context: List[Dict], system_prompt: Optional[str] = None) -> str:
        if not self.llm:
            return "No LLM provider configured"
        context_text = "\n\n".join([f"[Source: {c.get('source', 'Unknown')}]\n{c.get('content', '')}" for c in context])
        default_system = "You are a security intelligence RAG system. Answer questions based on the provided context. If the context doesn't contain enough information, say so. Always cite your sources."
        prompt = f"Context:\n{context_text}\n\nQuestion: {question}\n\nProvide a comprehensive answer based on the context above."
        return await self.llm.generate_with_system(system_prompt or default_system, prompt, temperature=0.3, max_tokens=2000)

    async def query(self, question: str, context_ids: Optional[List[str]] = None, top_k: int = 5) -> Dict[str, Any]:
        context = await self.retrieve(question, top_k=top_k)
        if context_ids:
            filtered = [c for c in context if c.get("metadata", {}).get("id") in context_ids]
            if filtered:
                context = filtered
        answer = await self.generate(question, context)
        return {
            "answer": answer,
            "confidence": context[0]["score"] if context else 0.0,
            "sources": [{"title": c.get("title", ""), "source": c.get("source", ""), "score": c.get("score", 0)} for c in context],
            "citations": [f"[{i+1}] {c.get('source', 'Unknown')}" for i, c in enumerate(context)],
            "context": [c.get("content", "") for c in context],
        }
