from typing import Optional, Dict, Any, List
from services.base import BaseService
from config.constants import DocumentType
from core.security import hash_content
from repositories.document import DocumentRepository, DocumentOCRMetaRepository, DocumentClassificationRepository, TableExtractionRepository


class DocumentIntelligenceService(BaseService):
    def __init__(self, session=None):
        super().__init__(session)
        self.doc_repo = DocumentRepository(session) if session else None
        self.ocr_repo = DocumentOCRMetaRepository(session) if session else None
        self.class_repo = DocumentClassificationRepository(session) if session else None
        self.table_repo = TableExtractionRepository(session) if session else None

    # 76. OCR
    async def perform_ocr(self, image_data: bytes, filename: str = "document") -> Dict[str, Any]:
        start = self._start_timer()
        try:
            import cv2
            import numpy as np
            from paddleocr import PaddleOCR
            nparr = np.frombuffer(image_data, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            ocr = PaddleOCR(use_angle_cls=True, lang='en', show_log=False)
            result = ocr.ocr(img)
            text = ""
            pages = []
            for line in result:
                for word_info in line:
                    text += word_info[1][0] + " "
            return {"text": text.strip(), "confidence": 0.85, "pages": [{"page": 1, "text": text.strip(), "confidence": 0.85}], "detected_language": "en", "ocr_engine": "paddleocr", "processing_time_ms": self._end_timer(start)}
        except ImportError:
            return {"text": "OCR libraries not installed. Install paddleocr and opencv-python.", "confidence": 0.0, "pages": [], "detected_language": None, "ocr_engine": "none", "processing_time_ms": self._end_timer(start)}

    # 77. PDF Analysis
    async def analyze_pdf(self, pdf_data: bytes) -> Dict[str, Any]:
        try:
            import PyPDF2
            from io import BytesIO
            reader = PyPDF2.PdfReader(BytesIO(pdf_data))
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            return {"text": text.strip(), "page_count": len(reader.pages), "metadata": {"title": reader.metadata.title if reader.metadata else None, "author": reader.metadata.author if reader.metadata else None, "pages": len(reader.pages)}, "success": True}
        except ImportError:
            return {"text": "PDF extraction not available", "page_count": 0, "metadata": {}, "success": False}

    # 78. Image Text Extraction
    async def extract_image_text(self, image_data: bytes) -> Dict[str, Any]:
        return await self.perform_ocr(image_data)

    # 79. Document Classification
    async def classify_document(self, text: str, filename: str = "") -> Dict[str, Any]:
        result = await self.llm.analyze(f"Filename: {filename}\n\nContent: {text[:3000]}", "classify this document into: INTELLIGENCE_REPORT, INCIDENT_REPORT, SITUATION_REPORT, TRAVEL_ADVISORY, THREAT_ASSESSMENT, RISK_ASSESSMENT, NEWS_ARTICLE, SOCIAL_MEDIA, OFFICIAL_COMMUNIQUE, ADMINISTRATIVE, OTHER. Return JSON with category, confidence, subcategories.")
        return {"classifier": "llm", "category": result.get("category", "OTHER"), "confidence": result.get("confidence", 0.5), "subcategories": result.get("subcategories", []), "probabilities": result.get("probabilities", {}), "model_version": "2.0.0"}

    # 80. Metadata Extraction
    async def extract_metadata(self, text: str, filename: str = "") -> Dict[str, Any]:
        result = await self.llm.analyze(text[:3000], f"extract metadata from this document (filename: {filename}). Return JSON with: title, author, date, document_type, language, keywords, summary.")
        return {"title": result.get("title", filename), "author": result.get("author"), "created_date": result.get("date"), "page_count": None, "language": result.get("language", "en"), "keywords": result.get("keywords", []), "additional": {}}

    # 81. Form Extraction
    async def extract_form_fields(self, text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(text[:5000], "extract form fields and their values from this document. Return JSON with fields list (each with name, value, confidence) and form_type.")
        return {"fields": result.get("fields", []), "confidence": result.get("confidence", 0.6), "form_type": result.get("form_type", "unknown")}

    # 82. Table Extraction
    async def extract_tables(self, text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(text[:5000], "extract any tables from this text. For each table provide: headers, rows, and table type. Return JSON.")
        return {"tables": result.get("tables", []), "table_count": len(result.get("tables", [])), "confidence": result.get("confidence", 0.5)}

    # 83. Duplicate Detection
    async def find_duplicate_documents(self, doc_id: str, candidate_ids: List[str]) -> Dict[str, Any]:
        if not self.doc_repo:
            return {"is_duplicate": False}
        doc = await self.doc_repo.get(doc_id)
        if not doc:
            return {"error": "Document not found"}
        for cid in candidate_ids:
            candidate = await self.doc_repo.get(cid)
            if candidate and doc.hash and candidate.hash and doc.hash == candidate.hash:
                return {"is_duplicate": True, "duplicate_of": cid, "similarity_score": 1.0, "matching_method": "exact_hash"}
        return {"is_duplicate": False, "similarity_score": 0.0}

    # 84. Compliance Analysis
    async def analyze_compliance(self, text: str, standards: List[str]) -> Dict[str, Any]:
        result = await self.llm.analyze(text[:5000], f"analyze compliance with these standards: {', '.join(standards)}. Return JSON with compliance_status, gaps list, recommendations.")
        return {"compliance_status": result.get("status", "unknown"), "gaps": result.get("gaps", []), "recommendations": result.get("recommendations", []), "standards_checked": standards}

    # 85. Policy Analysis
    async def analyze_policy(self, policy_text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(policy_text[:5000], "analyze this policy document. Return JSON with: summary, key_requirements, implications, risk_level, recommendations.")
        return {"summary": result.get("summary", ""), "key_requirements": result.get("requirements", []), "implications": result.get("implications", []), "risk_level": result.get("risk_level", "medium"), "recommendations": result.get("recommendations", [])}

    # 86. Report Validation
    async def validate_report(self, report_text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(report_text[:5000], "validate this intelligence report for: completeness, consistency, credibility, and actionable insights. Return JSON with validation_score, issues, strengths, suggestions.")
        return {"validation_score": result.get("score", 0.7), "issues": result.get("issues", []), "strengths": result.get("strengths", []), "suggestions": result.get("suggestions", [])}

    # 87. Report Comparison
    async def compare_reports(self, report_a: str, report_b: str) -> Dict[str, Any]:
        result = await self.llm.analyze(f"Report A: {report_a[:2000]}\n\nReport B: {report_b[:2000]}", "compare these two reports. Return JSON with: similarity_score, differences, common_sections, unique_sections.")
        return {"similarity_score": result.get("similarity", 0.5), "differences": result.get("differences", []), "common_sections": result.get("common", []), "unique_sections": result.get("unique", [])}

    # 88. Auto Tagging
    async def auto_tag(self, text: str, existing_tags: Optional[List[str]] = None) -> Dict[str, Any]:
        result = await self.llm.analyze(text[:3000], f"generate relevant tags for this document. Existing tags: {existing_tags or []}. Return JSON with tags list and confidence scores.")
        return {"tags": result.get("tags", []), "tag_count": len(result.get("tags", []))}

    # 89. Smart Search
    async def smart_search(self, query: str, documents: List[Dict]) -> List[Dict]:
        results = []
        for doc in documents:
            text = doc.get("text", "")
            if query.lower() in text.lower():
                idx = text.lower().index(query.lower())
                start = max(0, idx - 100)
                end = min(len(text), idx + len(query) + 100)
                snippet = ("..." if start > 0 else "") + text[start:end] + ("..." if end < len(text) else "")
                results.append({"document_id": doc.get("id"), "title": doc.get("title", "Untitled"), "snippet": snippet, "relevance_score": 0.8, "highlights": [query]})
        return sorted(results, key=lambda x: x["relevance_score"], reverse=True)[:20]

    # 90. Document Recommendation
    async def recommend_documents(self, query: str, available_docs: List[Dict]) -> List[Dict]:
        result = await self.llm.analyze(f"Query: {query}\n\nAvailable documents: {json.dumps([{'id': d.get('id'), 'title': d.get('title')} for d in available_docs[:50]])}", "recommend the most relevant documents for this query. Return JSON with recommendations list of document IDs and relevance scores.")
        recommended_ids = [r.get("id") for r in result.get("recommendations", [])]
        return [d for d in available_docs if d.get("id") in recommended_ids][:10]
