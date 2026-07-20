"""File security utilities for upload validation and sanitization."""

import re
import uuid
from pathlib import Path
from typing import Optional

# Allowed file types for upload
ALLOWED_MIME_TYPES = {
    "text/plain": [".txt", ".log"],
    "text/csv": [".csv"],
    "application/json": [".json"],
    "application/pdf": [".pdf"],
    "image/png": [".png"],
    "image/jpeg": [".jpg", ".jpeg"],
    "image/svg+xml": [".svg"],
}

# Maximum file size: 10 MB
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024

# MIME type signatures (magic bytes) for extra validation
MIME_SIGNATURES = {
    b"\x25\x50\x44\x46": "application/pdf",  # PDF
    b"\x89\x50\x4E\x47": "image/png",  # PNG
    b"\xFF\xD8\xFF": "image/jpeg",  # JPEG
    b"\x3C\x3F\x78\x6D\x6C": "application/json",  # XML/JSON-like
}


class FileValidationError(Exception):
    """Raised when file validation fails."""

    pass


def validate_file_type(filename: str, content: bytes, mime_type: Optional[str] = None) -> bool:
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

    # Method 1: Extension validation
    allowed_extensions = {ext for exts in ALLOWED_MIME_TYPES.values() for ext in exts}
    if file_ext not in allowed_extensions:
        raise FileValidationError(f"File extension '{file_ext}' is not allowed. Allowed: {allowed_extensions}")

    # Method 2: MIME type validation (if provided by upload)
    if mime_type:
        if mime_type not in ALLOWED_MIME_TYPES:
            raise FileValidationError(f"MIME type '{mime_type}' is not allowed")

        # Check if extension matches the MIME type
        allowed_exts_for_mime = ALLOWED_MIME_TYPES.get(mime_type, [])
        if file_ext not in allowed_exts_for_mime:
            raise FileValidationError(f"Extension '{file_ext}' does not match MIME type '{mime_type}'")

    # Method 3: Magic bytes validation (file signature)
    for signature, detected_mime in MIME_SIGNATURES.items():
        if content.startswith(signature):
            # If we have a declared mime type, verify it matches
            if mime_type and mime_type != detected_mime:
                raise FileValidationError(f"File content does not match declared MIME type. Expected {mime_type}, detected {detected_mime}")
            return True

    # For text files, just check they're not binary
    if file_ext in [".txt", ".log", ".csv", ".json"]:
        try:
            content.decode("utf-8", errors="strict")
            return True
        except UnicodeDecodeError:
            raise FileValidationError(f"File '{filename}' is not a valid text file")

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
