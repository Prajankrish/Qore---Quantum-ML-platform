"""
Qore Backend Configuration
"""
from functools import lru_cache
from pathlib import Path
import secrets
from pydantic_settings import BaseSettings

ENV_PATH = Path(__file__).resolve().parent / ".env"


class Settings(BaseSettings):
    # Server
    secret_key: str = secrets.token_urlsafe(32)
    frontend_url: str = "http://localhost:3000"
    backend_url: str = "http://localhost:8000"

    # Optional Admin Bootstrap (set in backend/.env)
    admin_email: str = ""
    admin_password: str = ""
    admin_name: str = "Prajan Krish"

    # Google OAuth
    google_client_id: str = ""
    google_client_secret: str = ""

    # GitHub OAuth
    github_client_id: str = ""
    github_client_secret: str = ""

    # AI & Media Keys (server-side only)
    gemini_api_key: str = ""
    youtube_api_key: str = ""

    # JWT Settings
    jwt_algorithm: str = "HS256"
    jwt_expiration_hours: int = 24

    class Config:
        env_file = str(ENV_PATH)
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
