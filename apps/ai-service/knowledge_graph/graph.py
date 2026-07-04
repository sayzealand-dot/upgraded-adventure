from typing import Optional, Dict, Any, List
from core.vector_store import vector_store
from ml.models.embedder import Embedder


class KnowledgeGraph:
    def __init__(self):
        self.embedder = Embedder()

    async def query(self, query: str, graph_name: Optional[str] = None) -> Dict[str, Any]:
        collection = graph_name or "knowledge_graph"
        await self.embedder.load()
        query_vector = await self.embedder.embed_query(query)
        results = await vector_store.search(collection, query_vector, top_k=50)
        nodes = {}
        edges = []
        for r in results:
            payload = r.get("payload", {})
            if payload.get("type") == "node":
                node_id = payload.get("id", r.get("id"))
                nodes[node_id] = {"id": node_id, "label": payload.get("label", ""), "type": payload.get("node_type", "entity"), "properties": payload.get("properties", {}), "score": r.get("score", 0)}
            elif payload.get("type") == "edge":
                edges.append({"source": payload.get("source"), "target": payload.get("target"), "relation": payload.get("relation", "connected_to"), "properties": payload.get("properties", {}), "score": r.get("score", 0)})
        return {
            "nodes": list(nodes.values()),
            "edges": edges,
            "paths": self._find_paths(list(nodes.keys()), edges),
        }

    def _find_paths(self, node_ids: List[str], edges: List[Dict]) -> List[List[str]]:
        if len(node_ids) < 2:
            return []
        adjacency = {n: [] for n in node_ids}
        for e in edges:
            s, t = e.get("source"), e.get("target")
            if s in adjacency and t in adjacency:
                adjacency[s].append(t)
        paths = []
        for start in node_ids:
            for end in node_ids:
                if start != end:
                    path = self._bfs(start, end, adjacency)
                    if path:
                        paths.append(path)
        return paths[:10]

    def _bfs(self, start: str, end: str, adjacency: Dict) -> Optional[List[str]]:
        from collections import deque
        visited = {start}
        queue = deque([(start, [start])])
        while queue:
            node, path = queue.popleft()
            for neighbor in adjacency.get(node, []):
                if neighbor == end:
                    return path + [neighbor]
                if neighbor not in visited:
                    visited.add(neighbor)
                    queue.append((neighbor, path + [neighbor]))
        return None

    async def add_node(self, node_id: str, label: str, node_type: str = "entity", properties: Optional[Dict] = None) -> None:
        text = f"{label} {node_type} {' '.join(str(v) for v in (properties or {}).values())}"
        await self.embedder.load()
        vector = await self.embedder.embed_query(text)
        await vector_store.upsert("knowledge_graph", node_id, vector, {"type": "node", "id": node_id, "label": label, "node_type": node_type, "properties": properties or {}})

    async def add_edge(self, source: str, target: str, relation: str = "connected_to", properties: Optional[Dict] = None) -> None:
        text = f"{source} {relation} {target}"
        await self.embedder.load()
        vector = await self.embedder.embed_query(text)
        edge_id = f"{source}_{relation}_{target}"
        await vector_store.upsert("knowledge_graph", edge_id, vector, {"type": "edge", "source": source, "target": target, "relation": relation, "properties": properties or {}})
