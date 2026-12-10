"""File security utilities for upload validation and sanitization."""

import re
import uuid
from pathlib import Path

# Only text-based log formats are accepted: the content is sent to the AI model as text.
ALLOWED_EXTENSIONS = {".txt", ".log", ".csv", ".json"}

# MIME types browsers commonly send for those files. Browsers often send a generic
# type (or none) for .log files, so the extension and the content are what really count.
ALLOWED_MIME_TYPES = {
    "text/plain",
    "text/x-log",
    "text/csv",
    "application/csv",
    "application/vnd.ms-excel",  # how Windows browsers often label .csv files
    "application/json",
    "application/octet-stream",
}

# Maximum file size: 10 MB
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024

# Signatures (magic bytes) of common binary formats that must never be accepted,
# even when renamed to a text extension.
BINARY_SIGNATURES = {
    b"%PDF": "PDF document",
    b"\x89PNG": "PNG image",
    b"\xff\xd8\xff": "JPEG image",
    b"GIF8": "GIF image",
    b"PK\x03\x04": "ZIP archive",
    b"\x1f\x8b": "GZIP archive",
    b"\x7fELF": "Linux executable",
}


class FileValidationError(Exception):
    """Raised when file validation fails."""

    pass


def validate_file_type(filename: str, content: bytes, mime_type: str | None = None) -> bool:
    """
    Validate file type using multiple methods.

    Args:
        filename: Original filename
        content: File content bytes
        mime_type: MIME type from upload (if available)

    Returns:
        True if file is valid

    Raises:
        FileValidationError: If file fails validation
    """
    if not filename:
        raise FileValidationError("Filename is empty")

    # Get file extension
    file_ext = Path(filename).suffix.lower()
    if not file_ext:
        raise FileValidationError("File has no extension")

    # Method 1: extension allow-list
    if file_ext not in ALLOWED_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_EXTENSIONS))
        raise FileValidationError(f"File extension '{file_ext}' is not allowed. Allowed: {allowed}")

    # Method 2: MIME type declared by the client
    if mime_type:
        base_mime = mime_type.split(";")[0].strip().lower()
        if base_mime not in ALLOWED_MIME_TYPES:
            raise FileValidationError(f"MIME type '{mime_type}' is not allowed")

    # Method 3: magic bytes, to catch binary files renamed to a text extension
    for signature, description in BINARY_SIGNATURES.items():
        if content.startswith(signature):
            raise FileValidationError(f"File content looks like a {description}, not a text log")

    # Method 4: the content must be valid UTF-8 text without NUL bytes
    try:
        text = content.decode("utf-8", errors="strict")
    except UnicodeDecodeError as exc:
        raise FileValidationError(f"File '{filename}' is not a valid UTF-8 text file") from exc
    if "\x00" in text:
        raise FileValidationError(f"File '{filename}' contains binary data")

    return True


def validate_file_size(content: bytes) -> bool:
    """
    Validate file size to prevent DDoS attacks.

    Args:
        content: File content bytes

    Returns:
        True if file size is within limits

    Raises:
        FileValidationError: If file is too large
    """
    file_size = len(content)
    if file_size > MAX_FILE_SIZE_BYTES:
        max_mb = MAX_FILE_SIZE_BYTES / (1024 * 1024)
        raise FileValidationError(f"File size ({file_size} bytes) exceeds maximum allowed size ({max_mb:.1f} MB)")

    if file_size == 0:
        raise FileValidationError("File is empty")

    return True


def generate_secure_filename(original_filename: str) -> str:
    """
    Generate a secure filename using UUID while preserving extension.

    Args:
        original_filename: Original filename from upload

    Returns:
        Secure filename with UUID and original extension
    """
    file_ext = Path(original_filename).suffix.lower()

    # Generate UUID-based filename
    secure_name = f"{uuid.uuid4()}{file_ext}"

    return secure_name


def sanitize_filename(filename: str) -> str:
    """
    Sanitize filename by removing potentially dangerous characters.

    Args:
        filename: Filename to sanitize

    Returns:
        Sanitized filename
    """
    # Remove path traversal attempts
    filename = filename.replace("..", "").replace("/", "").replace("\\", "")

    # Keep only alphanumeric, dots, and hyphens
    filename = re.sub(r"[^\w\s.-]", "", filename)

    # Remove multiple spaces
    filename = re.sub(r"\s+", " ", filename)

    return filename.strip()
