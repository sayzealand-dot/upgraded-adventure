import pytest


@pytest.mark.asyncio
async def test_detect_threat(client, sample_threat):
    response = await client.post("/api/v1/threats/detect", json=sample_threat)
    assert response.status_code == 200
    data = response.json()
    assert "is_threat" in data
    assert "confidence" in data


@pytest.mark.asyncio
async def test_analyze_iocs(client):
    response = await client.post("/api/v1/threats/iocs", json={"text": "Suspicious IP 192.168.1.1 and domain malicious.com detected"})
    assert response.status_code == 200
    data = response.json()
    assert "iocs" in data


@pytest.mark.asyncio
async def test_emerging_threats(client):
    response = await client.post("/api/v1/threats/emerging", json={"texts": ["New threat activity detected in Banadir region"]})
    assert response.status_code == 200
