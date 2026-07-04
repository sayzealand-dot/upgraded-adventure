from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from core.security import verify_token, verify_api_key
from config.settings import get_settings

PUBLIC_PATHS = {"/health", "/providers", "/docs", "/redoc", "/openapi.json"}


class AuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS" or request.url.path in PUBLIC_PATHS or request.url.path.startswith("/webhooks/"):
            return await call_next(request)
        auth = request.headers.get("Authorization", "")
        api_key = request.headers.get("X-API-Key", "")
        settings = get_settings()
        if auth.startswith("Bearer "):
            payload = verify_token(auth[7:], settings)
            if payload:
                request.state.user = payload
                return await call_next(request)
        if api_key and verify_api_key(api_key, settings):
            request.state.user = {"role": "service", "permissions": ["*"]}
            return await call_next(request)
        from fastapi.responses import JSONResponse
        return JSONResponse(status_code=401, content={"detail": "Invalid or missing authentication"})
