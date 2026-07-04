from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    app_name: str = "SafeTrack AI Service"
    app_version: str = "2.0.0"
    debug: bool = False
    environment: str = "production"

    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/safetrack_ai"
    redis_url: str = "redis://localhost:6379/0"
    rabbitmq_url: str = "amqp://safetrack:safetrack@localhost:5672/"
    elasticsearch_url: str = "http://localhost:9200"
    qdrant_url: str = "http://localhost:6333"
    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "safetrack"
    minio_secret_key: str = "safetrack123"
    minio_bucket: str = "ai-models"

    jwt_secret: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    api_key: str = "safetrack-ai-api-key"

    openai_api_key: str = ""
    anthropic_api_key: str = ""
    gemini_api_key: str = ""
    deepseek_api_key: str = ""
    mistral_api_key: str = ""
    llama_endpoint: str = "http://localhost:8080/v1"

    default_llm_provider: str = "openai"
    default_embedding_model: str = "intfloat/e5-large-v2"
    default_classifier_model: str = "safetrack-incident-classifier"
    max_batch_size: int = 100
    vector_dimension: int = 768
    chunk_size: int = 512
    chunk_overlap: int = 64
    top_k_retrieval: int = 10
    confidence_threshold: float = 0.7
    rate_limit_per_minute: int = 60
    log_level: str = "INFO"
    otel_endpoint: str = "http://otel-collector:4317"

    sentry_dsn: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache
def get_settings() -> Settings:
    return Settings()
