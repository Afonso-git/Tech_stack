"""Pydantic schemas for API responses."""

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

Severity = Literal["NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL", "UNKNOWN"]


class Analysis(BaseModel):
    detected_vulnerability: str = "None"
    severity: Severity = "UNKNOWN"
    description: str = ""
    remediation_steps: str = ""


class ScanResult(BaseModel):
    message: str
    scan_id: int
    filename: str
    secure_filename: str
    analysis: Analysis


class ScanSummary(BaseModel):
    id: int
    filename: str
    created_at: datetime
    analysis: Analysis

    @field_validator("created_at")
    @classmethod
    def assume_utc(cls, value: datetime) -> datetime:
        # SQLite drops the timezone: stored values are always UTC.
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


class ScanDetail(ScanSummary):
    log_content: str


class HealthStatus(BaseModel):
    status: str
    model: str = Field(description="Ollama model used for the analysis")


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=32, pattern=r"^[A-Za-z0-9_.-]+$")
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
