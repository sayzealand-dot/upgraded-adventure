from workers.celery_app import celery_app
from core.logging import get_logger

logger = get_logger(__name__)


@celery_app.task(bind=True, max_retries=3)
def analyze_incident_batch(self, incident_ids: list[str]):
    logger.info(f"Processing incident batch: {len(incident_ids)} incidents")
    for inc_id in incident_ids:
        try:
            logger.info(f"Analyzing incident: {inc_id}")
        except Exception as exc:
            raise self.retry(exc=exc, countdown=60)


@celery_app.task
def generate_incident_report(incident_id: str):
    logger.info(f"Generating report for incident: {incident_id}")
    return {"incident_id": incident_id, "status": "report_generated"}


@celery_app.task
def correlate_incidents_batch(incident_ids: list[str]):
    logger.info(f"Correlating {len(incident_ids)} incidents")
    return {"processed": len(incident_ids)}
