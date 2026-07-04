import pytest
from typing import AsyncGenerator
from httpx import AsyncClient, ASGITransport
from main import create_app


@pytest.fixture
def app():
    return create_app()


@pytest.fixture
async def client(app) -> AsyncGenerator[AsyncClient, None]:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
def sample_incident():
    return {
        "title": "Armed attack on NGO convoy near Mogadishu",
        "description": "An armed group attacked a convoy of three vehicles belonging to an international NGO near Balcad district. Two guards injured, vehicles damaged.",
        "region": "Banadir",
        "source_type": "news",
    }


@pytest.fixture
def sample_threat():
    return {
        "text": "Al-Shabaab militants have been observed conducting reconnaissance near government buildings in Mogadishu. Multiple IEDs have been planted on main roads.",
    }
