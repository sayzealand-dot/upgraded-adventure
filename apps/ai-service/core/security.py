import jwt
import hashlib
import hmac
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any

from config.settings import Settings


def create_token(payload: Dict[str, Any], settings: Settings, expires_delta: timedelta = timedelta(hours=1)) -> str:
    to_encode = payload.copy()
    to_encode.update({
        "exp": datetime.now(timezone.utc) + expires_delta,
        "iat": datetime.now(timezone.utc),
        "iss": settings.app_name,
    })
    return jwt.encode(to_encode, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def verify_token(token: str, settings: Settings) -> Optional[Dict[str, Any]]:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


def verify_api_key(api_key: str, settings: Settings) -> bool:
    return hmac.compare_digest(api_key, settings.api_key)


def hash_content(content: str) -> str:
    return hashlib.sha256(content.encode()).hexdigest()


def compute_confidence(scores: list[float]) -> float:
    if not scores:
        return 0.0
    return sum(scores) / len(scores)
