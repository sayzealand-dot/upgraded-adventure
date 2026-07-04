from repositories.base import BaseRepository
from models.incident import IncidentModel, IncidentClassification, IncidentTimeline
from typing import Optional, List, Dict, Any
from datetime import datetime


class IncidentRepository(BaseRepository[IncidentModel]):
    def __init__(self, session):
        super().__init__(IncidentModel, session)

    async def find_by_hash(self, hash_value: str) -> Optional[IncidentModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(IncidentModel).where(IncidentModel.hash == hash_value)
        )
        return result.scalar_one_or_none()

    async def find_by_region(self, region: str, skip: int = 0, limit: int = 50) -> list[IncidentModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(IncidentModel).where(IncidentModel.region == region)
            .offset(skip).limit(limit).order_by(IncidentModel.created_at.desc())
        )
        return list(result.scalars().all())

    async def find_by_date_range(self, start: datetime, end: datetime) -> list[IncidentModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(IncidentModel).where(IncidentModel.occurred_at.between(start, end))
        )
        return list(result.scalars().all())

    async def find_by_severity(self, severity: str) -> list[IncidentModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(IncidentModel).where(IncidentModel.severity == severity)
        )
        return list(result.scalars().all())


class IncidentClassificationRepository(BaseRepository[IncidentClassification]):
    def __init__(self, session):
        super().__init__(IncidentClassification, session)

    async def find_by_incident(self, incident_id: str) -> list[IncidentClassification]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(IncidentClassification).where(IncidentClassification.incident_id == incident_id)
        )
        return list(result.scalars().all())


class IncidentTimelineRepository(BaseRepository[IncidentTimeline]):
    def __init__(self, session):
        super().__init__(IncidentTimeline, session)

    async def find_by_incident(self, incident_id: str) -> list[IncidentTimeline]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(IncidentTimeline).where(IncidentTimeline.incident_id == incident_id)
            .order_by(IncidentTimeline.timestamp.asc())
        )
        return list(result.scalars().all())
