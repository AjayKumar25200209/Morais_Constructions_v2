from urllib.parse import quote, unquote, urlparse
from uuid import UUID, uuid4

import boto3
from boto3.exceptions import Boto3Error
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import HTTPException, UploadFile, status

from core.config import settings


ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024
IMAGE_SIGNATURES = {
    "image/jpeg": lambda header: header.startswith(b"\xff\xd8\xff"),
    "image/png": lambda header: header.startswith(b"\x89PNG\r\n\x1a\n"),
    "image/webp": lambda header: header.startswith(b"RIFF") and header[8:12] == b"WEBP",
}
IMAGE_EXTENSIONS = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def _s3_client():
    if not settings.aws_s3_bucket:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Project image storage is not configured",
        )
    access_key = settings.aws_access_key_id
    secret_key = settings.aws_secret_access_key
    if bool(access_key) != bool(secret_key):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Both AWS access-key settings must be configured together",
        )

    client_options = {
        "region_name": settings.aws_region,
        "config": Config(s3={"addressing_style": settings.aws_s3_addressing_style}),
    }
    # Empty/whitespace optional env vars must behave like unset. Botocore rejects
    # endpoint_url="" instead of falling back to the normal AWS regional endpoint.
    endpoint_url = (settings.aws_s3_endpoint_url or "").strip()
    if endpoint_url:
        client_options["endpoint_url"] = endpoint_url
    if access_key and secret_key:
        client_options["aws_access_key_id"] = access_key.get_secret_value()
        client_options["aws_secret_access_key"] = secret_key.get_secret_value()
    return boto3.client("s3", **client_options)


def _public_url(object_key: str) -> str:
    encoded_key = quote(object_key, safe="/")
    public_base_url = (settings.aws_s3_public_base_url or "").strip()
    endpoint_url = (settings.aws_s3_endpoint_url or "").strip()
    if public_base_url:
        return f"{public_base_url.rstrip('/')}/{encoded_key}"
    if endpoint_url:
        return (
            f"{endpoint_url.rstrip('/')}/"
            f"{settings.aws_s3_bucket}/{encoded_key}"
        )
    return (
        f"https://{settings.aws_s3_bucket}.s3.{settings.aws_region}.amazonaws.com/"
        f"{encoded_key}"
    )


def upload_project_image(upload: UploadFile, project_id: UUID, image_type: str) -> str:
    if upload.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Images must be JPEG, PNG, or WebP",
        )

    upload.file.seek(0, 2)
    file_size = upload.file.tell()
    upload.file.seek(0)
    if file_size <= 0 or file_size > MAX_IMAGE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Each image must be between 1 byte and 10 MB",
        )
    header = upload.file.read(12)
    upload.file.seek(0)
    if not IMAGE_SIGNATURES[upload.content_type](header):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Image content does not match its declared file type",
        )

    extension = IMAGE_EXTENSIONS[upload.content_type]
    object_key = f"projects/{project_id}/{image_type}/{uuid4().hex}{extension}"

    try:
        _s3_client().upload_fileobj(
            upload.file,
            settings.aws_s3_bucket,
            object_key,
            ExtraArgs={"ContentType": upload.content_type},
        )
    except (BotoCoreError, ClientError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to upload project image to object storage",
        ) from exc
    return _public_url(object_key)


def _object_key_from_public_url(image_url: str, project_id: UUID) -> str:
    parsed = urlparse(image_url)
    public_base_url = (settings.aws_s3_public_base_url or "").strip()
    endpoint_url = (settings.aws_s3_endpoint_url or "").strip()
    if public_base_url:
        base = urlparse(public_base_url)
        base_path = base.path.rstrip("/")
        if parsed.scheme != base.scheme or parsed.netloc != base.netloc:
            raise ValueError("Project image URL is outside the configured S3 base URL")
        if not parsed.path.startswith(base_path + "/"):
            raise ValueError("Project image URL is outside the configured S3 base URL")
        key = parsed.path[len(base_path) + 1 :]
    elif endpoint_url:
        endpoint = urlparse(endpoint_url)
        bucket_prefix = f"/{settings.aws_s3_bucket}/"
        if parsed.scheme != endpoint.scheme or parsed.netloc != endpoint.netloc:
            raise ValueError("Project image URL is outside the configured S3 endpoint")
        if not parsed.path.startswith(bucket_prefix):
            raise ValueError("Project image URL is outside the configured S3 bucket")
        key = parsed.path[len(bucket_prefix) :]
    else:
        expected_host = (
            f"{settings.aws_s3_bucket}.s3.{settings.aws_region}.amazonaws.com"
        )
        if parsed.netloc != expected_host:
            raise ValueError("Project image URL is outside the configured S3 bucket")
        key = parsed.path.lstrip("/")

    key = unquote(key)
    if not key.startswith(f"projects/{project_id}/"):
        raise ValueError("Project image URL does not belong to this project")
    return key


def delete_project_images(image_urls: list[str], project_id: UUID) -> None:
    if not image_urls:
        return
    try:
        object_keys = [
            _object_key_from_public_url(url, project_id) for url in image_urls
        ]
        client = _s3_client()
        for offset in range(0, len(object_keys), 1000):
            response = client.delete_objects(
                Bucket=settings.aws_s3_bucket,
                Delete={
                    "Objects": [
                        {"Key": key} for key in object_keys[offset : offset + 1000]
                    ],
                    "Quiet": True,
                },
            )
            if response.get("Errors"):
                raise RuntimeError("S3 reported project image deletion errors")
    except (Boto3Error, BotoCoreError, ClientError, ValueError, RuntimeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to delete project images from object storage",
        ) from exc