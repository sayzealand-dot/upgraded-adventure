from celery import Celery
from config.settings import get_settings

settings = get_settings()

celery_app = Celery(
    "safetrack_ai",
    broker=settings.rabbitmq_url,
    backend=settings.redis_url,
    include=[
        "workers.incident_worker",
        "workers.threat_worker",
        "workers.osint_worker",
        "workers.document_worker",
        "workers.predictive_worker",
        "workers.assistant_worker",
    ],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=3600,
    task_soft_time_limit=3000,
    worker_max_tasks_per_child=100,
    worker_prefetch_multiplier=1,
)
