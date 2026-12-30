import secrets

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings, overridable with environment variables or a .env file."""

    app_name: str = "AI Log Analyzer"
    debug: bool = False
    database_url: str = "sqlite:///./app.db"

    # Local LLM served by Ollama
    ollama_host: str = "http://localhost:11434"
    ollama_model: str = "llama3"
    ollama_timeout_seconds: float = 300.0  # a full 12,000-character log takes over 100 s on a slow CPU

    # Authentication (JWT). When SECRET_KEY is not set, a random key is generated at startup:
    # safe, but every restart logs everyone out. Set it (32+ random characters) to keep sessions.
    secret_key: str = ""
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Comma-separated list of origins allowed to call the API
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
SECRET_KEY_GENERATED = not settings.secret_key
if SECRET_KEY_GENERATED:
    settings.secret_key = secrets.token_urlsafe(32)
