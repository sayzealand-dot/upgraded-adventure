import pytest


@pytest.mark.asyncio
async def test_chat(client):
    response = await client.post("/api/v1/assistant/chat", json={"message": "What is the current security situation in Mogadishu?"})
    assert response.status_code == 200
    data = response.json()
    assert "reply" in data
    assert "session_id" in data


@pytest.mark.asyncio
async def test_copilot(client):
    response = await client.post("/api/v1/assistant/copilot", json={"message": "Analyze recent IED attacks in Mogadishu"})
    assert response.status_code == 200
    data = response.json()
    assert "reply" in data


@pytest.mark.asyncio
async def test_daily_brief(client):
    response = await client.post("/api/v1/assistant/brief/daily?region=Mogadishu")
    assert response.status_code == 200
    data = response.json()
    assert "title" in data or "summary" in data


@pytest.mark.asyncio
async def test_weekly_brief(client):
    response = await client.post("/api/v1/assistant/brief/weekly?region=Somalia")
    assert response.status_code == 200
