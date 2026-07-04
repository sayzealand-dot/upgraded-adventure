from repositories.base import BaseRepository
from models.document import DocumentModel, DocumentOCRMeta, DocumentClassification, TableExtraction


class DocumentRepository(BaseRepository[DocumentModel]):
    def __init__(self, session):
        super().__init__(DocumentModel, session)

    async def find_by_hash(self, hash_value: str):
        from sqlalchemy import select
        result = await self.session.execute(
            select(DocumentModel).where(DocumentModel.hash == hash_value)
        )
        return result.scalar_one_or_none()


class DocumentOCRMetaRepository(BaseRepository[DocumentOCRMeta]):
    def __init__(self, session):
        super().__init__(DocumentOCRMeta, session)

    async def find_by_document(self, document_id: str):
        from sqlalchemy import select
        result = await self.session.execute(
            select(DocumentOCRMeta).where(DocumentOCRMeta.document_id == document_id)
        )
        return list(result.scalars().all())


class DocumentClassificationRepository(BaseRepository[DocumentClassification]):
    def __init__(self, session):
        super().__init__(DocumentClassification, session)


class TableExtractionRepository(BaseRepository[TableExtraction]):
    def __init__(self, session):
        super().__init__(TableExtraction, session)
