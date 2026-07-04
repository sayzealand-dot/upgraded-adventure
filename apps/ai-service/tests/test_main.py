from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


def test_health_check_model():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert "model" in data
    assert data["model"] == "safetrack-ai-v1"


def test_analyze_endpoint_missing_text():
    response = client.post("/analyze", json={})
    assert response.status_code == 422


def test_analyze_endpoint_valid():
    response = client.post("/analyze", json={"text": "Test incident analysis"})
    assert response.status_code == 200
    data = response.json()
    assert "analysis" in data


def test_analyze_batch_empty():
    response = client.post("/analyze/batch", json={"texts": []})
    assert response.status_code == 200
    data = response.json()
    assert data["results"] == []


def test_root_redirect():
    response = client.get("/")
    assert response.status_code == 200
