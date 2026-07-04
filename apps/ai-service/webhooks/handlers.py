from fastapi import APIRouter, Request, HTTPException
from core.logging import get_logger

webhook_router = APIRouter()
logger = get_logger(__name__)


@webhook_router.post("/incidents")
async def incident_webhook(request: Request):
    payload = await request.json()
    logger.info(f"Incident webhook received: {payload.get('event', 'unknown')}")
    return {"status": "received", "event": payload.get("event")}


@webhook_router.post("/alerts")
async def alert_webhook(request: Request):
    payload = await request.json()
    logger.info(f"Alert webhook received: {payload.get('type', 'unknown')}")
    return {"status": "processed", "alert_type": payload.get("type")}


@webhook_router.post("/sources")
async def source_webhook(request: Request):
    payload = await request.json()
    logger.info(f"Source webhook received: {payload.get('source', 'unknown')}")
    return {"status": "acknowledged", "source": payload.get("source")}


@webhook_router.post("/generic")
async def generic_webhook(request: Request):
    payload = await request.json()
    logger.info(f"Generic webhook: {payload.get('event', 'unknown')}")
    return {"status": "received"}
