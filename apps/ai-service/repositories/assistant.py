from repositories.base import BaseRepository
from models.assistant import AssistantSession, AssistantMessage, BriefModel, ReportModel
from typing import Optional


class AssistantSessionRepository(BaseRepository[AssistantSession]):
    def __init__(self, session):
        super().__init__(AssistantSession, session)

    async def find_by_user(self, user_id: str) -> list[AssistantSession]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(AssistantSession).where(
                AssistantSession.user_id == user_id,
                AssistantSession.is_active == True,
            ).order_by(AssistantSession.created_at.desc())
        )
        return list(result.scalars().all())


class AssistantMessageRepository(BaseRepository[AssistantMessage]):
    def __init__(self, session):
        super().__init__(AssistantMessage, session)

    async def find_by_session(self, session_id: str) -> list[AssistantMessage]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(AssistantMessage).where(AssistantMessage.session_id == session_id)
            .order_by(AssistantMessage.created_at.asc())
        )
        return list(result.scalars().all())


class BriefRepository(BaseRepository[BriefModel]):
    def __init__(self, session):
        super().__init__(BriefModel, session)

    async def find_by_type(self, brief_type: str) -> list[BriefModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(BriefModel).where(BriefModel.brief_type == brief_type)
            .order_by(BriefModel.created_at.desc())
        )
        return list(result.scalars().all())


class ReportRepository(BaseRepository[ReportModel]):
    def __init__(self, session):
        super().__init__(ReportModel, session)

    async def find_by_type(self, report_type: str) -> list[ReportModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(ReportModel).where(ReportModel.report_type == report_type)
            .order_by(ReportModel.created_at.desc())
        )
        return list(result.scalars().all())
