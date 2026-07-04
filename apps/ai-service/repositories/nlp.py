from repositories.base import BaseRepository
from models.nlp import NLPAnalysisModel, EntityModel, RelationModel, TranslationModel, SummaryModel
from typing import Optional


class NLPAnalysisRepository(BaseRepository[NLPAnalysisModel]):
    def __init__(self, session):
        super().__init__(NLPAnalysisModel, session)

    async def find_by_content(self, content_id: str) -> Optional[NLPAnalysisModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(NLPAnalysisModel).where(NLPAnalysisModel.content_id == content_id)
            .order_by(NLPAnalysisModel.created_at.desc())
        )
        return result.scalar_one_or_none()


class EntityRepository(BaseRepository[EntityModel]):
    def __init__(self, session):
        super().__init__(EntityModel, session)

    async def find_by_analysis(self, analysis_id: str) -> list[EntityModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(EntityModel).where(EntityModel.analysis_id == analysis_id)
        )
        return list(result.scalars().all())


class RelationRepository(BaseRepository[RelationModel]):
    def __init__(self, session):
        super().__init__(RelationModel, session)


class TranslationRepository(BaseRepository[TranslationModel]):
    def __init__(self, session):
        super().__init__(TranslationModel, session)


class SummaryRepository(BaseRepository[SummaryModel]):
    def __init__(self, session):
        super().__init__(SummaryModel, session)

    async def find_by_content(self, content_id: str) -> Optional[SummaryModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(SummaryModel).where(SummaryModel.content_id == content_id)
            .order_by(SummaryModel.created_at.desc())
        )
        return result.scalar_one_or_none()
