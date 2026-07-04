import pytest


@pytest.mark.asyncio
async def test_analyze_text(client):
    response = await client.post("/api/v1/nlp/analyze", json={"text": "Al-Shabaab attacked the military base near Mogadishu yesterday."})
    assert response.status_code == 200
    data = response.json()
    assert "language" in data or "entities" in data


@pytest.mark.asyncio
async def test_extract_entities(client):
    response = await client.post("/api/v1/nlp/entities", json={"text": "SNA forces clashed with Al-Shabaab near Baidoa."})
    assert response.status_code == 200
    data = response.json()
    assert "entities" in data


@pytest.mark.asyncio
async def test_sentiment(client):
    response = await client.post("/api/v1/nlp/sentiment", json={"text": "The security situation has improved significantly this month."})
    assert response.status_code == 200
    data = response.json()
    assert "score" in data
    assert "label" in data


@pytest.mark.asyncio
async def test_translate(client):
    response = await client.post("/api/v1/nlp/translate", json={"text": "Hello, how are you?", "target_language": "so"})
    assert response.status_code == 200
    data = response.json()
    assert "translated_text" in data


@pytest.mark.asyncio
async def test_summarize(client):
    response = await client.post("/api/v1/nlp/summarize", json={"text": "A long report about security incidents in Somalia during the month of June 2026. Multiple attacks were reported across various regions including Banadir, Lower Juba, and Gedo. The security forces responded promptly." * 10})
    assert response.status_code == 200
    data = response.json()
    assert "summary" in data
