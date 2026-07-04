from fastapi import APIRouter
from api.v1.incident import router as incident_router
from api.v1.threat import router as threat_router
from api.v1.risk import router as risk_router
from api.v1.osint import router as osint_router
from api.v1.nlp import router as nlp_router
from api.v1.document import router as document_router
from api.v1.geospatial import router as geospatial_router
from api.v1.predictive import router as predictive_router
from api.v1.knowledge import router as knowledge_router
from api.v1.assistant import router as assistant_router

api_router = APIRouter()

api_router.include_router(incident_router, prefix="/incidents", tags=["Incident Intelligence"])
api_router.include_router(threat_router, prefix="/threats", tags=["Threat Intelligence"])
api_router.include_router(risk_router, prefix="/risk", tags=["Risk Intelligence"])
api_router.include_router(osint_router, prefix="/osint", tags=["OSINT Intelligence"])
api_router.include_router(nlp_router, prefix="/nlp", tags=["NLP Intelligence"])
api_router.include_router(document_router, prefix="/documents", tags=["Document Intelligence"])
api_router.include_router(geospatial_router, prefix="/geospatial", tags=["Geospatial Intelligence"])
api_router.include_router(predictive_router, prefix="/predictive", tags=["Predictive Intelligence"])
api_router.include_router(knowledge_router, prefix="/knowledge", tags=["Knowledge Intelligence"])
api_router.include_router(assistant_router, prefix="/assistant", tags=["AI Assistant & Automation"])


@api_router.get("/capabilities")
async def list_capabilities():
    return {
        "modules": {
            "incident_intelligence": 15,
            "threat_intelligence": 15,
            "risk_intelligence": 15,
            "osint_intelligence": 15,
            "nlp_intelligence": 15,
            "document_intelligence": 15,
            "geospatial_intelligence": 15,
            "predictive_intelligence": 15,
            "knowledge_intelligence": 15,
            "assistant_automation": 15,
        },
        "total_modules": 150,
        "version": "2.0.0",
    }
