"""Bloom FastAPI application entry point."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.routers import ai, cases, emergency, referrals, services, vault

if not settings.is_dev and settings.staff_api_key == "dev-staff-key":
    raise RuntimeError("Set a real STAFF_API_KEY before running outside development.")

app = FastAPI(
    title=settings.app_name,
    version="0.2.0",
    description="Zero-knowledge backend API for the Bloom disguised support app.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Content-Type", "X-Case-Token", "X-Vault-Id", "X-Staff-Key"],
)

for r in (cases.router, vault.router, services.router, referrals.router, emergency.router, ai.router):
    app.include_router(r)


@app.get("/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """Connectivity check (SRS step two)."""
    return {"status": "ok", "service": settings.app_name,
            "storage": "supabase" if settings.use_supabase else "memory"}


FRONTEND_DIR = Path(__file__).resolve().parent.parent.parent / "Frontend"
if FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
