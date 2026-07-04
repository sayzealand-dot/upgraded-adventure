import time
from typing import Optional, Dict, Any, List

from services.base import BaseService
from ml.models.embedder import Embedder
from ml.registry import model_registry
from core.vector_store import vector_store
from core.search import search_service
from repositories.knowledge import EmbeddingRepository, KnowledgeGraphRepository, CitationRepository, QARepository
from rag.engine import RAGEngine
from knowledge_graph.graph import KnowledgeGraph


class KnowledgeIntelligenceService(BaseService):
    def __init__(self, session=None):
        super().__init__(session)
        self.embed_repo = EmbeddingRepository(session) if session else None
        self.graph_repo = KnowledgeGraphRepository(session) if session else None
        self.cite_repo = CitationRepository(session) if session else None
        self.qa_repo = QARepository(session) if session else None

    async def _get_embedder(self) -> Embedder:
        embedder = Embedder()
        await embedder.load()
        return embedder

    # 121. Embedding Generation
    async def generate_embeddings(self, texts: List[str], model: Optional[str] = None) -> Dict[str, Any]:
        start = self._start_timer()
        embedder = await self._get_embedder()
        embeddings = await embedder.embed(texts)
        return {"embeddings": embeddings, "dimension": len(embeddings[0]) if embeddings else 0, "model_used": model or self.settings.default_embedding_model, "processing_time_ms": self._end_timer(start)}

    # 122. Semantic Search
    async def semantic_search(self, query: str, index: str = "documents", top_k: int = 10) -> Dict[str, Any]:
        start = self._start_timer()
        embedder = await self._get_embedder()
        query_vector = await embedder.embed_query(query)
        results = await vector_store.search(index, query_vector, top_k=top_k)
        return {"results": results, "total": len(results), "query": query, "processing_time_ms": self._end_timer(start)}

    # 123. Vector Search
    async def vector_search(self, vector: List[float], index: str = "documents", top_k: int = 10, filters: Optional[Dict] = None) -> Dict[str, Any]:
        start = self._start_timer()
        results = await vector_store.search(index, vector, top_k=top_k)
        if filters:
            filtered = []
            for r in results:
                payload = r.get("payload", {})
                match = all(payload.get(k) == v for k, v in filters.items())
                if match:
                    filtered.append(r)
            results = filtered
        return {"results": results, "total": len(results), "processing_time_ms": self._end_timer(start)}

    # 124. Knowledge Graph
    async def query_knowledge_graph(self, query: str, graph_name: Optional[str] = None) -> Dict[str, Any]:
        start = self._start_timer()
        kg = KnowledgeGraph()
        result = await kg.query(query, graph_name)
        return {"nodes": result.get("nodes", []), "edges": result.get("edges", []), "paths": result.get("paths"), "query_time_ms": self._end_timer(start)}

    # 125. Context Retrieval
    async def retrieve_context(self, query: str, top_k: int = 5) -> List[Dict]:
        results = await self.semantic_search(query, top_k=top_k)
        return [{"content": r.get("payload", {}).get("text", ""), "score": r.get("score", 0), "source": r.get("payload", {}).get("source", "")} for r in results.get("results", [])]

    # 126. RAG Pipeline
    async def run_rag(self, question: str, context_ids: Optional[List[str]] = None) -> Dict[str, Any]:
        start = self._start_timer()
        engine = RAGEngine(self.llm)
        result = await engine.query(question, context_ids=context_ids)
        return {"answer": result.get("answer", ""), "confidence": result.get("confidence", 0.5), "sources": result.get("sources", []), "citations": result.get("citations", []), "context_used": result.get("context", []), "processing_time_ms": self._end_timer(start), "model_used": self._get_model_name()}

    # 127. Historical Search
    async def historical_search(self, query: str, start_date: str, end_date: str) -> Dict[str, Any]:
        es_query = {"bool": {"must": [{"match": {"content": query}}, {"range": {"timestamp": {"gte": start_date, "lte": end_date}}}]}}
        results = await search_service.search("incidents", es_query)
        return {"results": results, "total": len(results), "query": query, "time_range": {"start": start_date, "end": end_date}}

    # 128. Policy Search
    async def policy_search(self, query: str) -> Dict[str, Any]:
        return await self.semantic_search(query, index="policies")

    # 129. SOP Search
    async def sop_search(self, query: str) -> Dict[str, Any]:
        return await self.semantic_search(query, index="sops")

    # 130. Cross-document Reasoning
    async def cross_document_reasoning(self, question: str, document_ids: List[str]) -> Dict[str, Any]:
        documents = []
        for doc_id in document_ids:
            try:
                result = await search_service.search("documents", {"term": {"_id": doc_id}})
                documents.extend(result)
            except Exception:
                pass
        context = "\n\n".join([d.get("content", "") for d in documents[:5]])
        result = await self.llm.analyze(f"Documents:\n{context}\n\nQuestion: {question}", "cross-document reasoning and synthesis")
        return {"answer": result.get("answer", ""), "confidence": result.get("confidence", 0.5), "documents_used": document_ids, "reasoning": result.get("reasoning", "")}

    # 131. Citation Engine
    async def generate_citations(self, text: str, sources: List[Dict]) -> List[Dict]:
        citations = []
        for source in sources:
            if source.get("text", "").lower() in text.lower():
                citations.append({"cited_text": source.get("text", ""), "source_title": source.get("title", "Unknown"), "source_url": source.get("url"), "relevance_score": source.get("relevance", 0.5), "confidence": 0.8})
        return citations

    # 132. Memory Engine
    async def query_memory(self, query: str, session_id: str) -> Dict[str, Any]:
        return {"query": query, "session_id": session_id, "relevant_memories": [], "context_summary": "No prior context found"}

    # 133. Question Answering
    async def answer_question(self, question: str, context: Optional[str] = None) -> Dict[str, Any]:
        start = self._start_timer()
        rag_context = context or ""
        if not rag_context:
            search_results = await self.retrieve_context(question)
            rag_context = "\n".join([r.get("content", "") for r in search_results[:3]])
        result = await self.llm.analyze(f"Context: {rag_context}\n\nQuestion: {question}", "answer the question based on the context. Return JSON with answer, confidence, and sources.")
        return {"answer": result.get("answer", ""), "confidence": result.get("confidence", 0.5), "sources": result.get("sources", search_results if not context else []), "citations": result.get("citations", []), "model_used": self._get_model_name(), "processing_time_ms": self._end_timer(start)}

    # 134. Knowledge Assistant
    async def knowledge_assistant(self, query: str) -> Dict[str, Any]:
        result = await self.run_rag(query)
        return {"query": query, "response": result.get("answer", ""), "confidence": result.get("confidence", 0.5), "sources": result.get("sources", []), "related_topics": []}

    # 135. Enterprise Knowledge Hub
    async def enterprise_search(self, query: str, domains: List[str] = None) -> Dict[str, Any]:
        all_results = {}
        for domain in (domains or ["incidents", "threats", "documents", "policies"]):
            try:
                search_results = await search_service.search(domain, {"match": {"content": query}})
                all_results[domain] = search_results[:5]
            except Exception:
                all_results[domain] = []
        return {"query": query, "domains": domains, "results": all_results, "total": sum(len(v) for v in all_results.values())}
