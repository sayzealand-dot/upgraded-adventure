from repositories.base import BaseRepository
from models.risk import RiskScoreModel, RegionalRiskModel, TravelRiskModel, RiskAlert
from typing import Optional


class RiskScoreRepository(BaseRepository[RiskScoreModel]):
    def __init__(self, session):
        super().__init__(RiskScoreModel, session)

    async def find_by_entity(self, entity_id: str, entity_type: str) -> Optional[RiskScoreModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(RiskScoreModel).where(
                RiskScoreModel.entity_id == entity_id,
                RiskScoreModel.entity_type == entity_type,
            ).order_by(RiskScoreModel.created_at.desc())
        )
        return result.scalar_one_or_none()

    async def find_by_region(self, region: str) -> list[RiskScoreModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(RiskScoreModel).where(RiskScoreModel.region == region)
            .order_by(RiskScoreModel.created_at.desc())
        )
        return list(result.scalars().all())


class RegionalRiskRepository(BaseRepository[RegionalRiskModel]):
    def __init__(self, session):
        super().__init__(RegionalRiskModel, session)

    async def find_by_region(self, region: str) -> Optional[RegionalRiskModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(RegionalRiskModel).where(RegionalRiskModel.region == region)
            .order_by(RegionalRiskModel.created_at.desc())
        )
        return result.scalar_one_or_none()


class TravelRiskRepository(BaseRepository[TravelRiskModel]):
    def __init__(self, session):
        super().__init__(TravelRiskModel, session)


class RiskAlertRepository(BaseRepository[RiskAlert]):
    def __init__(self, session):
        super().__init__(RiskAlert, session)

    async def find_active(self) -> list[RiskAlert]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(RiskAlert).where(RiskAlert.is_active == True)
            .order_by(RiskAlert.created_at.desc())
        )
        return list(result.scalars().all())
