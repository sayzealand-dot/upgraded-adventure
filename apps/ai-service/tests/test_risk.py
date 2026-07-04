import pytest


@pytest.mark.asyncio
async def test_calculate_risk(client):
    response = await client.post("/api/v1/risk/score", json={"factors": {"security": 0.7, "political": 0.6}})
    assert response.status_code == 200
    data = response.json()
    assert "score" in data
    assert "risk_level" in data


@pytest.mark.asyncio
async def test_regional_risk(client):
    response = await client.get("/api/v1/risk/regional/Banadir")
    assert response.status_code == 200
    data = response.json()
    assert "region" in data
    assert "overall_risk" in data or "error" in data


@pytest.mark.asyncio
async def test_risk_heatmap(client):
    response = await client.post("/api/v1/risk/heatmap", json={"region": "Banadir"})
    assert response.status_code == 200
    data = response.json()
    assert "heatmap_type" in data or "data_points" in data
