import json
import logging
from typing import Annotated

from fastapi import APIRouter, File, HTTPException, Query, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import select

from app.auth import CurrentUser
from app.dependencies import SessionDep
from app.models.scan_history import ScanHistory, User
from app.schemas import Analysis, ScanDetail, ScanResult, ScanSummary
from app.security import (
    MAX_FILE_SIZE_BYTES,
    FileValidationError,
    generate_secure_filename,
    sanitize_filename,
    validate_file_size,
    validate_file_type,
)
from app.services.ai_service import AIServiceError, analyze_log_with_ai

logger = logging.getLogger("log_analyzer")
router = APIRouter(tags=["scans"])

CHUNK_SIZE = 64 * 1024


async def read_limited(file: UploadFile, limit: int = MAX_FILE_SIZE_BYTES) -> bytes:
    """Read the upload in chunks and stop as soon as it exceeds the limit."""
    chunks: list[bytes] = []
    total = 0
    while chunk := await file.read(CHUNK_SIZE):
        total += len(chunk)
        if total > limit:
            raise HTTPException(
                status_code=413,  # Content Too Large
                detail=f"File is larger than the {limit // (1024 * 1024)} MB limit",
            )
        chunks.append(chunk)
    return b"".join(chunks)


def _stored_analysis(scan: ScanHistory) -> Analysis:
    try:
        return Analysis.model_validate(json.loads(scan.ai_result or "{}"))
    except (json.JSONDecodeError, ValueError):
        return Analysis(description=scan.ai_result or "")


def _get_own_scan(session: SessionDep, scan_id: int, user: User) -> ScanHistory:
    scan = session.get(ScanHistory, scan_id)
    # Another user's scan answers 404, not 403, so ids of other users' scans are not revealed.
    if scan is None or scan.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found")
    return scan


@router.post("/scan", response_model=ScanResult)
async def scan_log(file: Annotated[UploadFile, File()], session: SessionDep, user: CurrentUser) -> ScanResult:
    content = await read_limited(file)
    original_name = file.filename or ""

    try:
        validate_file_size(content)
        validate_file_type(original_name, content, file.content_type)
    except FileValidationError as exc:
        logger.info("Rejected upload %r: %s", original_name, exc)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"File validation failed: {exc}") from exc

    secure_filename = generate_secure_filename(original_name)
    display_name = sanitize_filename(original_name)[:255] or secure_filename
    log_text = content.decode("utf-8")

    # The Ollama client is blocking: run it in a worker thread so the event loop stays free.
    try:
        analysis = await run_in_threadpool(analyze_log_with_ai, log_text)
    except AIServiceError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    scan = ScanHistory(
        filename=display_name,
        log_content=log_text,
        ai_result=analysis.model_dump_json(),
        user_id=user.id,
    )
    session.add(scan)
    session.commit()
    session.refresh(scan)
    logger.info("Scan %s by user %s: %s (%s)", scan.id, user.id, analysis.detected_vulnerability, analysis.severity)

    return ScanResult(
        message="Analysis completed and saved to history!",
        scan_id=scan.id,
        filename=scan.filename,
        secure_filename=secure_filename,
        analysis=analysis,
    )


@router.get("/scans", response_model=list[ScanSummary])
def list_scans(
    session: SessionDep, user: CurrentUser, limit: Annotated[int, Query(ge=1, le=200)] = 50
) -> list[ScanSummary]:
    scans = session.execute(
        select(ScanHistory)
        .where(ScanHistory.user_id == user.id)
        .order_by(ScanHistory.created_at.desc(), ScanHistory.id.desc())
        .limit(limit)
    ).scalars()
    return [
        ScanSummary(id=s.id, filename=s.filename, created_at=s.created_at, analysis=_stored_analysis(s)) for s in scans
    ]


@router.get("/scans/{scan_id}", response_model=ScanDetail)
def get_scan(scan_id: int, session: SessionDep, user: CurrentUser) -> ScanDetail:
    scan = _get_own_scan(session, scan_id, user)
    return ScanDetail(
        id=scan.id,
        filename=scan.filename,
        created_at=scan.created_at,
        log_content=scan.log_content,
        analysis=_stored_analysis(scan),
    )


@router.delete("/scans/{scan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scan(scan_id: int, session: SessionDep, user: CurrentUser) -> None:
    session.delete(_get_own_scan(session, scan_id, user))
    session.commit()
