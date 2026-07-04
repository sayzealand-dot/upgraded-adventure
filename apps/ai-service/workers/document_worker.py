from workers.celery_app import celery_app
from core.logging import get_logger

logger = get_logger(__name__)


@celery_app.task(bind=True, max_retries=3)
def process_document(self, document_id: str, file_path: str):
    logger.info(f"Processing document: {document_id}")
    return {"document_id": document_id, "status": "processed"}


@celery_app.task
def extract_document_metadata(document_id: str):
    logger.info(f"Extracting metadata for document: {document_id}")
    return {"document_id": document_id}


@celery_app.task
def classify_document_batch(document_ids: list[str]):
    logger.info(f"Classifying {len(document_ids)} documents")
    return {"classified": len(document_ids)}
