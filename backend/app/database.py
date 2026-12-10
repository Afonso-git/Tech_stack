from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.models.base import Base
from app.models.scan_history import User

connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, echo=settings.debug, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def init_db() -> None:
    """Create missing tables and the default user. Existing data is kept."""
    Base.metadata.create_all(engine)

    with SessionLocal() as session:
        if session.get(User, 1) is None:
            session.add(
                User(
                    id=1,
                    username="system",
                    email="system@example.com",
                    hashed_password="!",  # placeholder account until authentication is added
                )
            )
            session.commit()


def get_session() -> Generator[Session, None, None]:
    with SessionLocal() as session:
        yield session
