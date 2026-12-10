import pytest

from app.security import (
    MAX_FILE_SIZE_BYTES,
    FileValidationError,
    generate_secure_filename,
    sanitize_filename,
    validate_file_size,
    validate_file_type,
)


@pytest.mark.parametrize(
    "name,mime",
    [
        ("access.log", "text/plain"),
        ("access.log", "application/octet-stream"),  # what many browsers send for .log
        ("access.log", None),
        ("events.json", "application/json"),
        ("events.csv", "text/csv"),
        ("notes.TXT", "text/plain; charset=utf-8"),
    ],
)
def test_accepts_text_logs(name, mime):
    assert validate_file_type(name, b"GET /index.html 200\n", mime)


@pytest.mark.parametrize(
    "name,content,mime",
    [
        ("photo.png", b"\x89PNG....", "image/png"),  # extension not allowed
        ("noextension", b"text", "text/plain"),
        ("", b"text", "text/plain"),
        ("access.log", b"text", "image/png"),  # MIME not allowed
        ("access.log", b"%PDF-1.7 ...", "text/plain"),  # PDF renamed to .log
        ("access.log", b"PK\x03\x04zip", "text/plain"),  # ZIP renamed to .log
        ("access.log", b"\xff\xfe\xfa invalid utf8", "text/plain"),
        ("access.log", b"line\x00with nul", "text/plain"),
    ],
)
def test_rejects_invalid_files(name, content, mime):
    with pytest.raises(FileValidationError):
        validate_file_type(name, content, mime)


def test_size_limits():
    assert validate_file_size(b"x")
    with pytest.raises(FileValidationError):
        validate_file_size(b"")
    with pytest.raises(FileValidationError):
        validate_file_size(b"x" * (MAX_FILE_SIZE_BYTES + 1))


def test_secure_filename_keeps_only_extension():
    secure = generate_secure_filename("../../etc/passwd.log")
    assert secure.endswith(".log")
    assert "/" not in secure and ".." not in secure


def test_sanitize_filename_strips_traversal_and_symbols():
    assert sanitize_filename("../../etc/passwd") == "etcpasswd"
    assert sanitize_filename("my  report<>.log") == "my report.log"
