"""Settings for the AI guide. Reads the environment. Never hard-code the key here."""

import os
from pathlib import Path

AI_DIR = Path(__file__).resolve().parent
REPO_ROOT = AI_DIR.parent

# Load ai/.env, then <repo>/.env. Real environment variables always win.
# (Do not put GEMINI_API_KEY in backend/.env: the backend settings may reject unknown keys.)
try:
    from dotenv import load_dotenv

    for _p in (AI_DIR / ".env", REPO_ROOT / ".env"):
        load_dotenv(_p)
except ImportError:  # python-dotenv not installed: use real environment variables only
    pass


def _flag(name: str, default: str = "0") -> bool:
    return os.getenv(name, default).strip().lower() in ("1", "true", "yes")


def api_key() -> str:
    return os.getenv("GEMINI_API_KEY", "").strip()


def model() -> str:
    return os.getenv("GEMINI_MODEL", "gemini-flash-latest").strip()


def allow_unverified() -> bool:
    return _flag("AI_ALLOW_UNVERIFIED")


def dry_run() -> bool:
    return _flag("AI_DRY_RUN")


TEMPERATURE = 0.3          # low = steadier, more consistent answers
MAX_OUTPUT_TOKENS = 1024   # Amharic text uses many tokens; the prompt asks for short answers
MAX_INPUT_CHARS = 1000     # longer messages are refused (cost and abuse protection)

LANGS = ("en", "am", "om")  # English, Amharic, Afaan Oromoo
DEFAULT_LANG = "en"
