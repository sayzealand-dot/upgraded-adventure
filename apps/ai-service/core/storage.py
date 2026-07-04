import io
from typing import Optional, BinaryIO
from minio import Minio
from minio.error import S3Error

from config.settings import get_settings
from core.logging import get_logger

logger = get_logger(__name__)


class StorageService:
    _instance: Optional["StorageService"] = None
    _client: Optional[Minio] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    async def init(self):
        if self._client is None:
            settings = get_settings()
            self._client = Minio(
                settings.minio_endpoint,
                access_key=settings.minio_access_key,
                secret_key=settings.minio_secret_key,
                secure=False,
            )
            if not self._client.bucket_exists(settings.minio_bucket):
                self._client.make_bucket(settings.minio_bucket)

    async def upload(self, key: str, data: bytes, content_type: str = "application/octet-stream") -> str:
        settings = get_settings()
        if not self._client:
            await self.init()
        self._client.put_object(
            settings.minio_bucket,
            key,
            io.BytesIO(data),
            length=len(data),
            content_type=content_type,
        )
        return f"{settings.minio_endpoint}/{settings.minio_bucket}/{key}"

    async def download(self, key: str) -> Optional[bytes]:
        settings = get_settings()
        if not self._client:
            await self.init()
        try:
            response = self._client.get_object(settings.minio_bucket, key)
            return response.read()
        except S3Error:
            return None

    async def delete(self, key: str) -> bool:
        settings = get_settings()
        if not self._client:
            await self.init()
        try:
            self._client.remove_object(settings.minio_bucket, key)
            return True
        except S3Error:
            return False

    async def list(self, prefix: str = "") -> list[str]:
        settings = get_settings()
        if not self._client:
            await self.init()
        objects = self._client.list_objects(settings.minio_bucket, prefix=prefix, recursive=True)
        return [obj.object_name for obj in objects]


storage_service = StorageService()
