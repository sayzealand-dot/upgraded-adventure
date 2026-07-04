from fastapi import Request, Depends, HTTPException, status
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_session
from config.settings import get_settings, Settings
from core.security import verify_token, verify_api_key


async def get_settings_dep() -> Settings:
    return get_settings()


async def get_current_user(request: Request):
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:]
        payload = verify_token(token, get_settings())
        if payload:
            request.state.user = payload
            return payload
    api_key = request.headers.get("X-API-Key", "")
    if api_key and verify_api_key(api_key, get_settings()):
        request.state.user = {"role": "service", "permissions": ["*"]}
        return request.state.user
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")


def require_permission(*permissions: str):
    async def checker(request: Request):
        user = getattr(request.state, "user", None)
        if not user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
        user_perms = user.get("permissions", [])
        if "*" not in user_perms:
            for p in permissions:
                if p not in user_perms:
                    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)
        return True
    return checker


def get_db(request: Request) -> AsyncSession:
    return request.state.db


async def common_parameters(
    request: Request,
    db: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings_dep),
):
    return {"request": request, "db": db, "settings": settings}
