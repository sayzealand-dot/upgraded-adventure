import pytest


@pytest.mark.asyncio
async def test_embeddings(client):
    response = await client.post("/api/v1/knowledge/embeddings", json={"texts": ["Security incident in Mogadishu", "Threat assessment for Baidoa"]})
    assert response.status_code == 200
    data = response.json()
    assert "embeddings" in data
    assert len(data["embeddings"]) == 2


@pytest.mark.asyncio
async def test_qa(client):
    response = await client.post("/api/v1/knowledge/qa", json={"question": "What is the risk level in Mogadishu?"})
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data
