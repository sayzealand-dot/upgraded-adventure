import pytest


@pytest.mark.asyncio
async def test_geocode(client):
    response = await client.post("/api/v1/geospatial/geocode", json={"query": "Mogadishu"})
    assert response.status_code == 200
    data = response.json()
    assert "latitude" in data
    assert "longitude" in data


@pytest.mark.asyncio
async def test_reverse_geocode(client):
    response = await client.post("/api/v1/geospatial/reverse-geocode", json={"latitude": 2.0469, "longitude": 45.3182})
    assert response.status_code == 200
    data = response.json()
    assert "region" in data


@pytest.mark.asyncio
async def test_clusters(client):
    incidents = [
        {"id": "1", "latitude": 2.04, "longitude": 45.31, "severity": "high"},
        {"id": "2", "latitude": 2.05, "longitude": 45.32, "severity": "medium"},
        {"id": "3", "latitude": 2.06, "longitude": 45.33, "severity": "high"},
    ]
    response = await client.post("/api/v1/geospatial/clusters?radius_km=5.0", json=incidents)
    assert response.status_code == 200
    data = response.json()
    assert "clusters" in data
