import json
import logging
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_session, init_db
from app.models.scan_history import ScanHistory
from app.schemas import Analysis, HealthStatus, ScanDetail, ScanResult, ScanSummary
from app.security import (
    FileValidationError,
    generate_secure_filename,
    sanitize_filename,
    validate_file_size,
    validate_file_type,
)
from app.services.ai_service import AIServiceError, analyze_log_with_ai

logging.basicConfig(level=logging.DEBUG if settings.debug else logging.INFO)
logger = logging.getLogger("log_analyzer")

SessionDep = Annotated[Session, Depends(get_session)]


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    description="API for detecting security vulnerabilities in server logs with a local LLM",
    version="0.3.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _stored_analysis(scan: ScanHistory) -> Analysis:
    try:
        return Analysis.model_validate(json.loads(scan.ai_result or "{}"))
    except (json.JSONDecodeError, ValueError):
        return Analysis(description=scan.ai_result or "")


@app.get("/", response_model=HealthStatus)
def read_root() -> HealthStatus:
    return HealthStatus(status="ok", model=settings.ollama_model)


@app.post("/scan", response_model=ScanResult)
async def scan_log(file: Annotated[UploadFile, File()], session: SessionDep) -> ScanResult:
    content = await file.read()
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
        user_id=1,
    )
    session.add(scan)
    session.commit()
    session.refresh(scan)
    logger.info("Scan %s of %r: %s (%s)", scan.id, display_name, analysis.detected_vulnerability, analysis.severity)

    return ScanResult(
        message="Analysis completed and saved to history!",
        scan_id=scan.id,
        filename=scan.filename,
        secure_filename=secure_filename,
        analysis=analysis,
    )


@app.get("/scans", response_model=list[ScanSummary])
def list_scans(session: SessionDep, limit: Annotated[int, Query(ge=1, le=200)] = 50) -> list[ScanSummary]:
    scans = session.execute(
        select(ScanHistory).order_by(ScanHistory.created_at.desc(), ScanHistory.id.desc()).limit(limit)
    ).scalars()
    return [
        ScanSummary(id=s.id, filename=s.filename, created_at=s.created_at, analysis=_stored_analysis(s)) for s in scans
    ]


@app.get("/scans/{scan_id}", response_model=ScanDetail)
def get_scan(scan_id: int, session: SessionDep) -> ScanDetail:
    scan = session.get(ScanHistory, scan_id)
    if scan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found")
    return ScanDetail(
        id=scan.id,
        filename=scan.filename,
        created_at=scan.created_at,
        log_content=scan.log_content,
        analysis=_stored_analysis(scan),
    )


@app.delete("/scans/{scan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scan(scan_id: int, session: SessionDep) -> None:
    scan = session.get(ScanHistory, scan_id)
    if scan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found")
    session.delete(scan)
    session.commit()
