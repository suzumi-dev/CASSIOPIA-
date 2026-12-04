"""Application configuration loaded from environment variables."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Bloom API"
    env: str = "development"
    cors_origins: str = "http://localhost:3000,http://localhost:5173,http://127.0.0.1:5500,http://localhost:5500"
    staff_api_key: str = "dev-staff-key"
    supabase_url: str = ""
    supabase_key: str = ""
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def is_dev(self) -> bool:
        return self.env.lower() == "development"

    @property
    def cors_origin_list(self) -> list[str]:
        origins = [o.strip() for o in self.cors_origins.split(",") if o.strip()]
        if self.is_dev and "null" not in origins:
            origins.append("null")  # index.html opened by double-click sends Origin: null (dev only)
        return origins

    @property
    def use_supabase(self) -> bool:
        return bool(self.supabase_url and self.supabase_key)


settings = Settings()
