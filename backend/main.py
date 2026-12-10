import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import SECRET_KEY_GENERATED, settings
from app.database import init_db
from app.routers import auth, scans
from app.schemas import HealthStatus

logging.basicConfig(level=logging.DEBUG if settings.debug else logging.INFO)
logger = logging.getLogger("log_analyzer")


@asynccontextmanager
async def lifespan(app: FastAPI):
    if SECRET_KEY_GENERATED:
        logger.warning("SECRET_KEY is not set: using a random key, so sessions end when the server restarts.")
    init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    description="API for detecting security vulnerabilities in server logs with a local LLM",
    version="0.4.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(scans.router)


@app.get("/", response_model=HealthStatus, tags=["health"])
def read_root() -> HealthStatus:
    return HealthStatus(status="ok", model=settings.ollama_model)
