from repositories.base import BaseRepository
from models.predictive import PredictionModel, ForecastModel, AlertPredictionModel
from typing import Optional


class PredictionRepository(BaseRepository[PredictionModel]):
    def __init__(self, session):
        super().__init__(PredictionModel, session)

    async def find_by_entity(self, entity_id: str, prediction_type: str) -> list[PredictionModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(PredictionModel).where(
                PredictionModel.entity_id == entity_id,
                PredictionModel.prediction_type == prediction_type,
            ).order_by(PredictionModel.created_at.desc())
        )
        return list(result.scalars().all())


class ForecastRepository(BaseRepository[ForecastModel]):
    def __init__(self, session):
        super().__init__(ForecastModel, session)

    async def find_by_region(self, region: str, forecast_type: str) -> list[ForecastModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(ForecastModel).where(
                ForecastModel.region == region,
                ForecastModel.forecast_type == forecast_type,
            ).order_by(ForecastModel.created_at.desc())
        )
        return list(result.scalars().all())


class AlertPredictionRepository(BaseRepository[AlertPredictionModel]):
    def __init__(self, session):
        super().__init__(AlertPredictionModel, session)

    async def find_by_region(self, region: str) -> list[AlertPredictionModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(AlertPredictionModel).where(AlertPredictionModel.region == region)
            .order_by(AlertPredictionModel.probability.desc())
        )
        return list(result.scalars().all())
