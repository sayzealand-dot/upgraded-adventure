from repositories.base import BaseRepository
from models.threat import ThreatModel, ThreatActorModel, CampaignModel, IOCModel, MITREMapping
from typing import Optional


class ThreatRepository(BaseRepository[ThreatModel]):
    def __init__(self, session):
        super().__init__(ThreatModel, session)

    async def find_by_hash(self, hash_value: str) -> Optional[ThreatModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(ThreatModel).where(ThreatModel.hash == hash_value)
        )
        return result.scalar_one_or_none()

    async def find_active(self, region: Optional[str] = None) -> list[ThreatModel]:
        from sqlalchemy import select
        query = select(ThreatModel).where(ThreatModel.status == "active")
        if region:
            query = query.where(ThreatModel.region == region)
        result = await self.session.execute(query.order_by(ThreatModel.last_observed.desc()))
        return list(result.scalars().all())


class ThreatActorRepository(BaseRepository[ThreatActorModel]):
    def __init__(self, session):
        super().__init__(ThreatActorModel, session)

    async def find_by_name(self, name: str) -> Optional[ThreatActorModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(ThreatActorModel).where(ThreatActorModel.name == name)
        )
        return result.scalar_one_or_none()


class CampaignRepository(BaseRepository[CampaignModel]):
    def __init__(self, session):
        super().__init__(CampaignModel, session)


class IOCRepository(BaseRepository[IOCModel]):
    def __init__(self, session):
        super().__init__(IOCModel, session)

    async def find_by_value(self, value: str) -> Optional[IOCModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(IOCModel).where(IOCModel.value == value)
        )
        return result.scalar_one_or_none()


class MITREMappingRepository(BaseRepository[MITREMapping]):
    def __init__(self, session):
        super().__init__(MITREMapping, session)
