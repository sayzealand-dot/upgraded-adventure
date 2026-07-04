import pytest


@pytest.mark.asyncio
async def test_detect_incident(client, sample_incident):
    response = await client.post("/api/v1/incidents/detect", json=sample_incident)
    assert response.status_code == 200
    data = response.json()
    assert "is_incident" in data
    assert "confidence" in data
    assert "processing_time_ms" in data


@pytest.mark.asyncio
async def test_classify_incident(client, sample_incident):
    response = await client.post("/api/v1/incidents/classify", json=sample_incident)
    assert response.status_code == 200
    data = response.json()
    assert "category" in data
    assert "confidence" in data


@pytest.mark.asyncio
async def test_predict_severity(client, sample_incident):
    response = await client.post("/api/v1/incidents/severity", json=sample_incident)
    assert response.status_code == 200
    data = response.json()
    assert "severity" in data
    assert "confidence" in data


@pytest.mark.asyncio
async def test_deduplicate(client, sample_incident):
    response = await client.post("/api/v1/incidents/deduplicate", json=sample_incident)
    assert response.status_code == 200
    data = response.json()
    assert "is_duplicate" in data
    assert "similarity_score" in data


@pytest.mark.asyncio
async def test_full_analysis(client, sample_incident):
    response = await client.post("/api/v1/incidents/analyze", json=sample_incident)
    assert response.status_code == 200
    data = response.json()
    assert "detection" in data or "incident_id" in data


@pytest.mark.asyncio
async def test_analysis_processing_time(client, sample_incident):
    response = await client.post("/api/v1/incidents/analyze", json=sample_incident)
    assert response.status_code == 200
    data = response.json()
    assert data["processing_time_ms"] > 0
    assert isinstance(data["processing_time_ms"], (int, float))


@pytest.mark.asyncio
async def test_analysis_incident_id(client, sample_incident):
    payload = {**sample_incident, "incident_id": "test-uuid-123"}
    response = await client.post("/api/v1/incidents/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["incident_id"] == "test-uuid-123"


@pytest.mark.asyncio
async def test_analysis_metadata(client, sample_incident):
    response = await client.post("/api/v1/incidents/analyze", json=sample_incident)
    assert response.status_code == 200
    data = response.json()
    assert "model_used" in data
    assert data["model_used"] == "safetrack-ai-v2"
    assert "analysis_timestamp" in data
    assert data["analysis_timestamp"] is not None


@pytest.mark.asyncio
async def test_priority_scoring(client, sample_incident):
    response = await client.post("/api/v1/incidents/priority", json=sample_incident)
    assert response.status_code == 200
    data = response.json()
    assert "priority_score" in data
