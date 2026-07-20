from datetime import datetime
from typing import List, Optional
from sqlmodel import Field, Relationship, SQLModel

# 1. User table
class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(unique=True, index=True)
    email: str = Field(unique=True)
    hashed_password: str
    is_active: bool = Field(default=True)
    
    # Relationship to link the user to their scan history
    scans: List["ScanHistory"] = Relationship(back_populates="user")

# 2. Scan History table 
class ScanHistory(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    filename: str                                       # Nome do ficheiro de log upload/ enviado
    log_content: str                                    # O conteúdo do log que foi lido (Fase 1)
    ai_result: Optional[str] = Field(default=None)      # O veredito que virá da IA (Fase 2)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Foreign Key to link to the User table and relationship
    user_id: Optional[int] = Field(default=None, foreign_key="user.id")
    user: Optional[User] = Relationship(back_populates="scans")