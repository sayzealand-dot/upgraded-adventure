from repositories.base import BaseRepository
from models.geospatial import GeocodingModel, HeatmapModel, GeofenceModel, ClusterModel
from typing import Optional


class GeocodingRepository(BaseRepository[GeocodingModel]):
    def __init__(self, session):
        super().__init__(GeocodingModel, session)

    async def find_by_query(self, query: str) -> Optional[GeocodingModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(GeocodingModel).where(GeocodingModel.query == query)
            .order_by(GeocodingModel.created_at.desc())
        )
        return result.scalar_one_or_none()


class HeatmapRepository(BaseRepository[HeatmapModel]):
    def __init__(self, session):
        super().__init__(HeatmapModel, session)

    async def find_by_region(self, region: str, heatmap_type: str) -> Optional[HeatmapModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(HeatmapModel).where(
                HeatmapModel.region == region,
                HeatmapModel.heatmap_type == heatmap_type,
            ).order_by(HeatmapModel.created_at.desc())
        )
        return result.scalar_one_or_none()


class GeofenceRepository(BaseRepository[GeofenceModel]):
    def __init__(self, session):
        super().__init__(GeofenceModel, session)

    async def find_active(self) -> list[GeofenceModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(GeofenceModel).where(GeofenceModel.is_active == True)
        )
        return list(result.scalars().all())

    async def find_by_region(self, region: str) -> list[GeofenceModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(GeofenceModel).where(GeofenceModel.region == region)
        )
        return list(result.scalars().all())


class ClusterRepository(BaseRepository[ClusterModel]):
    def __init__(self, session):
        super().__init__(ClusterModel, session)

    async def find_by_region(self, region: str) -> list[ClusterModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(ClusterModel).where(ClusterModel.region == region)
            .order_by(ClusterModel.density.desc())
        )
        return list(result.scalars().all())
