from workers.celery_app import celery_app
from core.logging import get_logger

logger = get_logger(__name__)


@celery_app.task
def generate_daily_brief():
    logger.info("Generating daily intelligence brief")
    return {"brief_type": "daily", "status": "generated"}


@celery_app.task
def generate_weekly_brief():
    logger.info("Generating weekly intelligence brief")
    return {"brief_type": "weekly", "status": "generated"}


@celery_app.task
def generate_monthly_brief():
    logger.info("Generating monthly intelligence brief")
    return {"brief_type": "monthly", "status": "generated"}


@celery_app.task
def schedule_report_generation(report_type: str, schedule: str):
    logger.info(f"Scheduled {report_type} report generation: {schedule}")
    return {"report_type": report_type, "scheduled": True}
