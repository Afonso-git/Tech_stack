from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.models.base import Base
from app.models.scan_history import ScanHistory, User

engine = create_engine(settings.database_url, echo=settings.debug)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def init_db() -> None:
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)

    with SessionLocal() as session:
        user = session.get(User, 1)
        if user is None:
            user = User(
                id=1,
                username="system",
                email="system@example.com",
                hashed_password="placeholder",
            )
            session.add(user)
            session.commit()
            session.refresh(user)


def get_session() -> Generator[Session, None, None]:
    with SessionLocal() as session:
        yield session
