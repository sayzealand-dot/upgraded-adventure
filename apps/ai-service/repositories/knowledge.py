from repositories.base import BaseRepository
from models.knowledge import EmbeddingModel, KnowledgeGraphModel, CitationModel, QARecord
from typing import Optional


class EmbeddingRepository(BaseRepository[EmbeddingModel]):
    def __init__(self, session):
        super().__init__(EmbeddingModel, session)

    async def find_by_content(self, content_id: str) -> list[EmbeddingModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(EmbeddingModel).where(EmbeddingModel.content_id == content_id)
        )
        return list(result.scalars().all())


class KnowledgeGraphRepository(BaseRepository[KnowledgeGraphModel]):
    def __init__(self, session):
        super().__init__(KnowledgeGraphModel, session)

    async def find_by_domain(self, domain: str) -> list[KnowledgeGraphModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(KnowledgeGraphModel).where(KnowledgeGraphModel.domain == domain)
        )
        return list(result.scalars().all())


class CitationRepository(BaseRepository[CitationModel]):
    def __init__(self, session):
        super().__init__(CitationModel, session)

    async def find_by_content(self, content_id: str) -> list[CitationModel]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(CitationModel).where(CitationModel.content_id == content_id)
        )
        return list(result.scalars().all())


class QARepository(BaseRepository[QARecord]):
    def __init__(self, session):
        super().__init__(QARecord, session)

    async def find_by_session(self, session_id: str) -> list[QARecord]:
        from sqlalchemy import select
        result = await self.session.execute(
            select(QARecord).where(QARecord.session_id == session_id)
            .order_by(QARecord.created_at.desc())
        )
        return list(result.scalars().all())
