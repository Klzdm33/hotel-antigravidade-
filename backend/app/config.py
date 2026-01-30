"""
Application configuration using pydantic-settings.
All settings are loaded from environment variables.
"""
from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # MongoDB
    MONGO_URL: str = "mongodb://localhost:27017"
    DB_NAME: str = "hotelflow"
    
    # Security
    SECRET_KEY: str  # Required - no default for security
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # CORS
    CORS_ORIGINS: str = "*"
    
    # Rate Limiting
    RATE_LIMIT_PER_MINUTE: int = 60
    
    # Stripe Configuration (Mock by default)
    STRIPE_SECRET_KEY: str = "sk_test_mock_key"
    STRIPE_PUBLISHABLE_KEY: str = "pk_test_mock_key"
    STRIPE_WEBHOOK_SECRET: str = "whsec_mock_secret"
    
    # Environment
    ENVIRONMENT: str = "development"
    
    @property
    def cors_origins_list(self) -> List[str]:
        """Parse CORS origins from comma-separated string."""
        if self.CORS_ORIGINS == "*":
            return ["*"]
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


def get_settings() -> Settings:
    """Get application settings. Uses environment variable for SECRET_KEY fallback in dev."""
    # In development, allow a default SECRET_KEY for convenience
    if os.environ.get("ENVIRONMENT", "development") == "development":
        if "SECRET_KEY" not in os.environ:
            os.environ["SECRET_KEY"] = "dev-secret-key-change-in-production"
    
    return Settings()


settings = get_settings()
