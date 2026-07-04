import pytest


@pytest.mark.asyncio
async def test_health_endpoint(client):
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "SafeTrack AI Service"
    assert data["version"] == "2.0.0"
    assert data["model"] == "safetrack-ai-v2"


@pytest.mark.asyncio
async def test_providers_endpoint(client):
    response = await client.get("/providers")
    assert response.status_code == 200
    data = response.json()
    assert "default" in data
    assert "available" in data
    assert "all" in data


@pytest.mark.asyncio
async def test_capabilities_endpoint(client):
    response = await client.get("/api/v1/capabilities")
    assert response.status_code == 200
    data = response.json()
    assert data["total_modules"] == 150
    assert len(data["modules"]) == 10
