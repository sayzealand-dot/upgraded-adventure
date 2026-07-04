from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from api.deps import get_db
from services.osint.service import OSINTIntelligenceService
from schemas.osint import OSINTCollectRequest, OSINTSourceConfigureRequest

router = APIRouter()


@router.post("/collect")
async def collect_osint(req: OSINTCollectRequest, db: AsyncSession = Depends(get_db)):
    svc = OSINTIntelligenceService(db)
    source_handlers = {
        "twitter": svc.collect_twitter,
        "telegram": svc.collect_telegram,
        "facebook": svc.collect_facebook,
        "tiktok": svc.collect_tiktok,
        "youtube": svc.collect_youtube,
        "rss": svc.collect_rss,
        "news": svc.collect_news,
        "government": svc.collect_government,
    }
    handler = source_handlers.get(req.source_type.value)
    if handler:
        result = await handler(req.query or req.keywords[0] if req.keywords else "security", req.limit)
    else:
        result = await svc.collect_news(req.query or "security", req.limit)
    return {"items": result, "source_type": req.source_type.value}


@router.post("/sources/configure")
async def configure_source(req: OSINTSourceConfigureRequest, db: AsyncSession = Depends(get_db)):
    svc = OSINTIntelligenceService(db)
    return {"status": "configured", "source": req.name, "source_type": req.source_type.value}


@router.get("/sources/{source_id}/reliability")
async def source_reliability(source_id: str, db: AsyncSession = Depends(get_db)):
    svc = OSINTIntelligenceService(db)
    return await svc.assess_source_reliability(source_id)


@router.post("/fusion")
async def fuse_intelligence(collections: list[list[dict]], db: AsyncSession = Depends(get_db)):
    svc = OSINTIntelligenceService(db)
    return await svc.fuse_intelligence(collections)
