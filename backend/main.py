import json
from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_session, init_db
from app.models.scan_history import ScanHistory
from app.services.ai_service import analyze_log_with_ai
from app.security import validate_file_type, validate_file_size, generate_secure_filename, FileValidationError


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="AI Log Analyzer",
    description="API for detecting security vulnerabilities in server logs",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"status": "API Operational", "phase": "2 - Local AI Integration"}


@app.post("/scan")
async def scan_log(
    file: UploadFile = File(...), session: Session = Depends(get_session)
) -> dict[str, object]:
    try:
        # Read file content
        content = await file.read()

        # Security check 1: Validate file size to prevent DDoS
        validate_file_size(content)

        # Security check 2: Validate file type using multiple methods
        validate_file_type(file.filename, content, file.content_type)

        # Security check 3: Generate secure filename to prevent path traversal
        secure_filename = generate_secure_filename(file.filename)

        # Decode content to text
        log_text = content.decode("utf-8", errors="replace")

        # Run AI analysis
        ai_verdict = analyze_log_with_ai(log_text)

        try:
            analysis_payload = json.loads(ai_verdict)
        except json.JSONDecodeError:
            analysis_payload = {
                "detected_vulnerability": "Unknown",
                "severity": "LOW",
                "description": ai_verdict,
                "remediation_steps": "",
            }

        # Store scan record with original filename for display but secure name for storage
        new_scan = ScanHistory(
            filename=file.filename,  # Store original for display
            log_content=log_text,
            ai_result=ai_verdict,
            user_id=1,
        )

        session.add(new_scan)
        session.commit()
        session.refresh(new_scan)

        return {
            "message": "Analysis completed and saved to history!",
            "scan_id": new_scan.id,
            "filename": new_scan.filename,
            "secure_filename": secure_filename,
            "analysis": analysis_payload,
        }

    except FileValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File validation failed: {str(e)}",
        )


@app.get("/scans")
def get_scans(session: Session = Depends(get_session)) -> list[dict[str, object]]:
    results = session.execute(
        select(ScanHistory).order_by(ScanHistory.created_at.desc())
    ).scalars().all()
    return [
        {
            "id": scan.id,
            "filename": scan.filename,
            "log_content": scan.log_content,
            "ai_result": scan.ai_result,
            "created_at": scan.created_at.isoformat() if scan.created_at else None,
            "user_id": scan.user_id,
        }
        for scan in results
    ]