from typing import Optional
from fastapi import Request, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_session
from core.dependencies import get_current_user


async def get_db(request: Request) -> AsyncSession:
    async for session in get_session():
        request.state.db = session
        yield session


async def get_current_user_dep(request: Request):
    return await get_current_user(request)
