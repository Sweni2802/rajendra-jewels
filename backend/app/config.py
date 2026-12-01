import os
from pydantic_settings import BaseSettings

raw_db_url = os.getenv(
    "DATABASE_URL", 
    "postgresql+psycopg2://postgres:sweni@localhost:5432/rajendra_jewels"
)
# If provided as postgresql://, translate to postgresql+psycopg2:// for SQLAlchemy
if raw_db_url.startswith("postgresql://"):
    raw_db_url = raw_db_url.replace("postgresql://", "postgresql+psycopg2://", 1)

class Settings(BaseSettings):
    PROJECT_NAME: str = "Rajendra Diamond Jewels API"
    DATABASE_URL: str = raw_db_url
    SECRET_KEY: str = os.getenv("SECRET_KEY", "92ddf83489a48288acc7594f373512a06aac2979deeddde95dee2363d5d278fc")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7 # 7 days
    MEDIA_DIR: str = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads")

    # Production CORS Settings
    CORS_ORIGINS: str = os.getenv(
        "CORS_ORIGINS", 
        "http://localhost:5173,http://127.0.0.1:5173,https://rajendradiamondjewels.com,https://www.rajendradiamondjewels.com"
    )

    @property
    def cors_origins_list(self) -> list[str]:
        if not self.CORS_ORIGINS:
            return ["http://localhost:5173", "http://127.0.0.1:5173"]
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    # Admin Recovery & Free Email (Gmail SMTP)
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "rajendra.jewels24@gmail.com")
    SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "465"))
    SMTP_USER: str = os.getenv("SMTP_USER", "rajendra.jewels24@gmail.com")
    SMTP_PASS: str = os.getenv("SMTP_PASS", "")
    DEV_MOCK_OTP: bool = os.getenv("DEV_MOCK_OTP", "false").lower() in ("true", "1", "yes")

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()
