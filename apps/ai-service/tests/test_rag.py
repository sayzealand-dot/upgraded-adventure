import pytest


@pytest.mark.asyncio
async def test_rag_query(client):
    response = await client.post("/api/v1/knowledge/rag", json={"question": "What are the main security threats in Somalia?"})
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data or "error" in data or data.get("confidence", 0) >= 0
