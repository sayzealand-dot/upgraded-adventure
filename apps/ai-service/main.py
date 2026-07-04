from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config.settings import get_settings
from core.database import init_db, close_db
from core.logging import setup_logging
from core.tracing import setup_tracing
from core.events import EventBus
from middleware.auth import AuthMiddleware
from middleware.logging import LoggingMiddleware
from middleware.rate_limit import RateLimitMiddleware
from api.v1.router import api_router
from webhooks.handlers import webhook_router
from config.constants import LLMProvider


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    setup_logging(settings)
    tracer = setup_tracing(settings)
    await init_db(settings)
    await EventBus.init(settings)
    app.state.tracer = tracer
    yield
    await close_db()
    await EventBus.close()


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        lifespan=lifespan,
        docs_url="/docs" if settings.debug else None,
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(RateLimitMiddleware)
    app.add_middleware(LoggingMiddleware)
    app.add_middleware(AuthMiddleware)

    app.include_router(api_router, prefix="/api/v1")
    app.include_router(webhook_router, prefix="/webhooks")

    @app.get("/health")
    async def health():
        return {
            "status": "healthy",
            "service": settings.app_name,
            "version": settings.app_version,
            "model": "safetrack-ai-v2",
        }

    llm_providers = {p.value for p in LLMProvider}
    available = []
    for p in sorted(llm_providers):
        key_attr = f"{p}_api_key"
        if hasattr(settings, key_attr):
            val = getattr(settings, key_attr)
            if val:
                available.append(p)
    if settings.llama_endpoint and settings.llama_endpoint != "http://localhost:8080/v1":
        available.append("llama")

    @app.get("/providers")
    async def list_providers():
        return {
            "default": settings.default_llm_provider,
            "available": available,
            "all": sorted(llm_providers),
        }

    return app
