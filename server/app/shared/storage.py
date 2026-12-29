import asyncio
import secrets
import shutil
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path

from fastapi import UploadFile

from app.core.config import get_settings
from app.core.exceptions import BadRequestError
from app.shared.video_compress import compress_video_to_target


@dataclass(frozen=True)
class VideoUploadResult:
    url: str
    original_size_bytes: int
    final_size_bytes: int
    compressed: bool


@dataclass(frozen=True)
class PrivateImageUploadResult:
    filename: str
    mime_type: str
    size_bytes: int
    relative_path: str


ALLOWED_IMAGE_TYPES: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

ALLOWED_VIDEO_TYPES: dict[str, str] = {
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov",
}


def _detect_image_format(header: bytes) -> str | None:
    """Detect image MIME type from file magic bytes."""
    if header.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WEBP":
        return "image/webp"
    return None


def _detect_video_format(header: bytes) -> str | None:
    """Detect video container MIME type from magic bytes."""
    if len(header) >= 12 and header[4:8] == b"ftyp":
        brand = header[8:12]
        if brand == b"qt  ":
            return "video/quicktime"
        return "video/mp4"
    if header.startswith(b"\x1a\x45\xdf\xa3"):
        return "video/webm"
    return None


class StorageBackend(ABC):
    """Storage abstraction: local filesystem now, S3-compatible later."""

    @abstractmethod
    async def save_image(self, file: UploadFile, subdir: str = "products") -> str:
        """Persist validated image and return its public URL path."""

    @abstractmethod
    async def save_private_image(
        self, file: UploadFile, subdir: str = "produce_listings"
    ) -> PrivateImageUploadResult:
        """Persist validated image outside the public static mount."""

    @abstractmethod
    def resolve_private_path(self, relative_path: str) -> Path:
        """Resolve and verify a private storage relative path stays inside private_uploads."""

    @abstractmethod
    def copy_private_image_to_public(self, relative_path: str, subdir: str = "catalog") -> str:
        """Explicitly copy an approved private image into the public uploads directory."""

    @abstractmethod
    async def save_video(self, file: UploadFile, subdir: str = "videos") -> VideoUploadResult:
        """Persist validated video (auto-compressing if above target size) and return metadata."""

    @abstractmethod
    async def delete_file(self, url_path: str) -> None:
        """Delete a previously saved file if present."""


class LocalStorageBackend(StorageBackend):
    def __init__(
        self,
        base_dir: Path | None = None,
        private_dir: Path | None = None,
        max_bytes: int | None = None,
        max_video_bytes: int | None = None,
        max_raw_video_bytes: int | None = None,
    ) -> None:
        settings = get_settings()
        self.base_dir = (base_dir or settings.uploads_path).resolve()
        self.private_dir = (private_dir or settings.private_uploads_path).resolve()
        self.max_bytes = max_bytes if max_bytes is not None else settings.max_upload_size_bytes
        self.max_video_bytes = (
            max_video_bytes if max_video_bytes is not None else settings.max_video_upload_size_bytes
        )
        self.max_raw_video_bytes = (
            max_raw_video_bytes
            if max_raw_video_bytes is not None
            else settings.max_raw_video_upload_size_bytes
        )
        self.base_dir.mkdir(parents=True, exist_ok=True)
        self.private_dir.mkdir(parents=True, exist_ok=True)

    def _resolve_target_dir(self, root: Path, subdir: str) -> tuple[str, Path]:
        safe_subdir = Path(subdir).name
        target_dir = (root / safe_subdir).resolve()
        if root not in target_dir.parents and target_dir != root:
            raise BadRequestError("Invalid upload destination.", code="INVALID_DESTINATION")
        target_dir.mkdir(parents=True, exist_ok=True)
        return safe_subdir, target_dir

    async def _read_validated_image(self, file: UploadFile) -> tuple[bytes, str, str]:
        declared_type = (file.content_type or "").lower()
        if declared_type not in ALLOWED_IMAGE_TYPES:
            raise BadRequestError(
                "Only JPEG, PNG, and WebP images are allowed.",
                code="INVALID_IMAGE_TYPE",
            )

        data = await file.read(self.max_bytes + 1)
        if not data:
            raise BadRequestError("Uploaded file is empty.", code="EMPTY_FILE")
        if len(data) > self.max_bytes:
            max_mb = round(self.max_bytes / (1024 * 1024), 1)
            raise BadRequestError(
                f"Image exceeds maximum allowed size of {max_mb} MB.",
                code="FILE_TOO_LARGE",
            )

        detected_type = _detect_image_format(data[:16])
        if detected_type not in ALLOWED_IMAGE_TYPES:
            raise BadRequestError(
                "File content does not match a valid JPEG, PNG, or WebP image.",
                code="INVALID_IMAGE_CONTENT",
            )
        ext = ALLOWED_IMAGE_TYPES[detected_type]
        return data, detected_type, ext

    async def save_image(self, file: UploadFile, subdir: str = "products") -> str:
        data, _, ext = await self._read_validated_image(file)
        safe_subdir, target_dir = self._resolve_target_dir(self.base_dir, subdir)
        filename = f"{secrets.token_hex(16)}{ext}"
        (target_dir / filename).write_bytes(data)
        return f"/uploads/{safe_subdir}/{filename}"

    async def save_private_image(
        self, file: UploadFile, subdir: str = "produce_listings"
    ) -> PrivateImageUploadResult:
        data, detected_type, ext = await self._read_validated_image(file)
        safe_subdir, target_dir = self._resolve_target_dir(self.private_dir, subdir)
        filename = f"{secrets.token_hex(16)}{ext}"
        (target_dir / filename).write_bytes(data)
        return PrivateImageUploadResult(
            filename=filename,
            mime_type=detected_type,
            size_bytes=len(data),
            relative_path=f"{safe_subdir}/{filename}",
        )

    def resolve_private_path(self, relative_path: str) -> Path:
        cleaned = relative_path.lstrip("/\\")
        target = (self.private_dir / cleaned).resolve()
        if self.private_dir not in target.parents:
            raise BadRequestError("Invalid private file path.", code="INVALID_PATH")
        return target

    def copy_private_image_to_public(self, relative_path: str, subdir: str = "catalog") -> str:
        src = self.resolve_private_path(relative_path)
        if not src.is_file():
            raise BadRequestError("Source image file not found.", code="FILE_NOT_FOUND")
        safe_subdir, target_dir = self._resolve_target_dir(self.base_dir, subdir)
        filename = f"{secrets.token_hex(16)}{src.suffix.lower() or '.jpg'}"
        shutil.copy2(src, target_dir / filename)
        return f"/uploads/{safe_subdir}/{filename}"

    async def save_video(self, file: UploadFile, subdir: str = "videos") -> VideoUploadResult:
        declared_type = (file.content_type or "").lower()
        if declared_type not in ALLOWED_VIDEO_TYPES:
            raise BadRequestError(
                "Only MP4, WebM, and MOV videos are allowed.",
                code="INVALID_VIDEO_TYPE",
            )

        safe_subdir, target_dir = self._resolve_target_dir(self.base_dir, subdir)
        chunk_size = 1024 * 1024
        total_bytes = 0
        header = b""
        temp_path = target_dir / f".tmp-{secrets.token_hex(16)}"
        compressed_path = target_dir / f".cmp-{secrets.token_hex(16)}.mp4"

        try:
            with temp_path.open("wb") as out:
                while True:
                    chunk = await file.read(chunk_size)
                    if not chunk:
                        break
                    if not header:
                        header = chunk[:16]
                        detected_type = _detect_video_format(header)
                        if detected_type not in ALLOWED_VIDEO_TYPES:
                            raise BadRequestError(
                                "File content does not match a valid MP4, WebM, or MOV video.",
                                code="INVALID_VIDEO_CONTENT",
                            )
                    total_bytes += len(chunk)
                    if total_bytes > self.max_raw_video_bytes:
                        max_raw_mb = round(self.max_raw_video_bytes / (1024 * 1024), 1)
                        raise BadRequestError(
                            f"Raw video exceeds maximum upload ceiling of {max_raw_mb} MB.",
                            code="FILE_TOO_LARGE",
                        )
                    out.write(chunk)

            if total_bytes == 0:
                raise BadRequestError("Uploaded video file is empty.", code="EMPTY_FILE")

            detected_type = _detect_video_format(header)
            assert detected_type is not None

            if total_bytes > self.max_video_bytes:
                final_size = await asyncio.to_thread(
                    compress_video_to_target,
                    temp_path,
                    compressed_path,
                    self.max_video_bytes,
                )
                temp_path.unlink(missing_ok=True)
                filename = f"{secrets.token_hex(16)}.mp4"
                final_path = target_dir / filename
                compressed_path.replace(final_path)
                return VideoUploadResult(
                    url=f"/uploads/{safe_subdir}/{filename}",
                    original_size_bytes=total_bytes,
                    final_size_bytes=final_size,
                    compressed=True,
                )

            ext = ALLOWED_VIDEO_TYPES[detected_type]
            filename = f"{secrets.token_hex(16)}{ext}"
            final_path = target_dir / filename
            temp_path.replace(final_path)
            return VideoUploadResult(
                url=f"/uploads/{safe_subdir}/{filename}",
                original_size_bytes=total_bytes,
                final_size_bytes=total_bytes,
                compressed=False,
            )
        except Exception:
            temp_path.unlink(missing_ok=True)
            compressed_path.unlink(missing_ok=True)
            raise

    async def delete_file(self, url_path: str) -> None:
        prefix = "/uploads/"
        if not url_path.startswith(prefix):
            return
        relative = url_path[len(prefix) :].lstrip("/\\")
        target = (self.base_dir / relative).resolve()
        if self.base_dir in target.parents and target.is_file():
            target.unlink(missing_ok=True)


def get_storage_backend() -> StorageBackend:
    settings = get_settings()
    if settings.storage_backend == "local":
        return LocalStorageBackend()
    raise NotImplementedError("S3 storage backend is not configured yet.")
