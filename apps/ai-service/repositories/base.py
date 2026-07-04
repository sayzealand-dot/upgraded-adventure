from typing import Generic, TypeVar, Type, Optional, List, Dict, Any
from sqlalchemy import select, update, delete
from sqlalchemy.ext.asyncio import AsyncSession
from models.base import Base

ModelType = TypeVar("ModelType", bound=Base)


class BaseRepository(Generic[ModelType]):
    def __init__(self, model: Type[ModelType], session: AsyncSession):
        self.model = model
        self.session = session

    async def create(self, **kwargs) -> ModelType:
        instance = self.model(**kwargs)
        self.session.add(instance)
        await self.session.flush()
        return instance

    async def get(self, id: str) -> Optional[ModelType]:
        result = await self.session.execute(select(self.model).where(self.model.id == id))
        return result.scalar_one_or_none()

    async def get_many(self, skip: int = 0, limit: int = 100, **filters) -> tuple[List[ModelType], int]:
        query = select(self.model)
        for key, value in filters.items():
            if value is not None and hasattr(self.model, key):
                query = query.where(getattr(self.model, key) == value)
        count_query = select(self.model.id)
        for key, value in filters.items():
            if value is not None and hasattr(self.model, key):
                count_query = count_query.where(getattr(self.model, key) == value)
        total_result = await self.session.execute(count_query)
        total = len(total_result.all())
        query = query.offset(skip).limit(limit).order_by(self.model.created_at.desc())
        result = await self.session.execute(query)
        return list(result.scalars().all()), total

    async def update(self, id: str, **kwargs) -> Optional[ModelType]:
        kwargs.pop("id", None)
        kwargs.pop("created_at", None)
        stmt = update(self.model).where(self.model.id == id).values(**kwargs).returning(self.model)
        result = await self.session.execute(stmt)
        await self.session.flush()
        return result.scalar_one_or_none()

    async def delete(self, id: str) -> bool:
        stmt = delete(self.model).where(self.model.id == id)
        result = await self.session.execute(stmt)
        await self.session.flush()
        return result.rowcount > 0

    async def count(self, **filters) -> int:
        query = select(self.model.id)
        for key, value in filters.items():
            if value is not None and hasattr(self.model, key):
                query = query.where(getattr(self.model, key) == value)
        result = await self.session.execute(query)
        return len(result.all())
