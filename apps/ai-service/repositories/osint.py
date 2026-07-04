from repositories.base import BaseRepository
from models.osint import OSINTSourceModel, OSINTCollection, SourceReliabilityModel
from typing import Optional


class OSINTSourceRepository(BaseRepository[OSINTSourceModel]):
    def __init__(self, session):
        super().__init__(OSINTSourceModel, session)

    async def find_by_type(self, source_type: str) -> list[OSINTSourceModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(OSINTSourceModel).where(OSINTSourceModel.source_type == source_type)
        )
        return list(result.scalars().all())


class OSINTCollectionRepository(BaseRepository[OSINTCollection]):
    def __init__(self, session):
        super().__init__(OSINTCollection, session)

    async def find_by_hash(self, hash_value: str) -> Optional[OSINTCollection]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(OSINTCollection).where(OSINTCollection.hash == hash_value)
        )
        return result.scalar_one_or_none()

    async def find_recent(self, limit: int = 100) -> list[OSINTCollection]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(OSINTCollection).order_by(OSINTCollection.collected_at.desc()).limit(limit)
        )
        return list(result.scalars().all())

    async def find_by_region(self, region: str) -> list[OSINTCollection]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(OSINTCollection).where(OSINTCollection.region == region)
            .order_by(OSINTCollection.collected_at.desc())
        )
        return list(result.scalars().all())


class SourceReliabilityRepository(BaseRepository[SourceReliabilityModel]):
    def __init__(self, session):
        super().__init__(SourceReliabilityModel, session)

    async def find_by_source(self, source_id: str) -> Optional[SourceReliabilityModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(SourceReliabilityModel).where(SourceReliabilityModel.source_id == source_id)
        )
        return result.scalar_one_or_none()
