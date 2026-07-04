from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from api.deps import get_db
from services.assistant.service import AssistantService
from schemas.assistant import ChatRequest, BriefGenerateRequest, ReportGenerateRequest, EmailDraftRequest, BlogGenerateRequest

router = APIRouter()


@router.post("/chat")
async def chat(req: ChatRequest, db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    return await svc.chat(req.message, req.session_id, req.context)


@router.post("/copilot")
async def copilot(req: ChatRequest, db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    return await svc.security_copilot(req.message, req.session_id)


@router.post("/brief")
async def generate_brief(req: BriefGenerateRequest, db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    data = {"brief_type": req.brief_type, "period": req.period, "region": req.region, "audience": req.audience, "classification": req.classification}
    return await svc.generate_executive_brief(data)


@router.post("/brief/daily")
async def daily_brief(region: str = "Somalia", db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    return await svc.daily_brief(region)


@router.post("/brief/weekly")
async def weekly_brief(region: str = "Somalia", db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    return await svc.weekly_brief(region)


@router.post("/brief/monthly")
async def monthly_brief(region: str = "Somalia", db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    return await svc.monthly_brief(region)


@router.post("/report")
async def generate_report(req: ReportGenerateRequest, db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    return await svc.generate_report(req.model_dump())


@router.post("/email")
async def draft_email(req: EmailDraftRequest, db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    return await svc.draft_email(req.subject, req.recipient, req.context, req.tone)


@router.post("/blog")
async def generate_blog(req: BlogGenerateRequest, db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    return await svc.generate_blog(req.topic, req.keywords, req.target_audience, req.tone)


@router.post("/decisions")
async def decision_support(scenario: str, options: list[dict], db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    return await svc.decision_support(scenario, options)


@router.post("/orchestrate")
async def orchestrate(task: str, agents: list[str], db: AsyncSession = Depends(get_db)):
    svc = AssistantService(db)
    return await svc.multi_agent_orchestrate(task, agents)
