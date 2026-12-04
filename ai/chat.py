"""The one function the backend calls: chat(message, lang, services).

Never log message content in this file or anywhere the message passes through.
"""

import logging
from typing import Optional

from . import config
from .safety import FALLBACK_REPLY, precheck, redact_pii, t

log = logging.getLogger("gizesened.ai")

EMERGENCY_MARK = "[[EMERGENCY]]"  # the system prompt tells the model to start with this when she is in danger


# ---------------------------------------------------------------- prompt pieces
def _load_system_prompt() -> str:
    return (config.AI_DIR / "prompts" / "system.md").read_text(encoding="utf-8")


def _read_knowledge_dir(folder) -> list[str]:
    """Read every .md file in a knowledge folder. Skips README, _drafts and UNVERIFIED files
    (unless AI_ALLOW_UNVERIFIED=1). A file's first line must be 'STATUS: VERIFIED' or 'STATUS: UNVERIFIED'."""
    parts: list[str] = []
    if not folder.is_dir():
        return parts
    for f in sorted(folder.glob("*.md")):
        if f.name.startswith("_") or f.name.lower() == "readme.md":
            continue
        text = f.read_text(encoding="utf-8").strip()
        first, _, rest = text.partition("\n")
        status = first.replace("STATUS:", "").strip().upper() if first.upper().startswith("STATUS:") else "UNVERIFIED"
        body = rest.strip() if first.upper().startswith("STATUS:") else text
        if status != "VERIFIED" and not config.allow_unverified():
            continue
        parts.append(f"## {f.stem}\n{body}")
    return parts


def load_knowledge(lang: str) -> str:
    """English knowledge is the base. Files in knowledge/<lang>/ (approved translations, glossary) are added on top."""
    base = config.AI_DIR / "knowledge"
    parts = _read_knowledge_dir(base / "en")
    if lang != "en":
        parts += _read_knowledge_dir(base / lang)
    return "\n\n".join(parts) if parts else "(no verified knowledge loaded)"


def format_services(services) -> str:
    """Turn the backend's service list (pydantic ServiceItem objects or dicts) into plain text."""
    if not services:
        return "(no services list provided)"
    lines = []
    for s in services:
        get = (lambda k, d="": s.get(k, d)) if isinstance(s, dict) else (lambda k, d="": getattr(s, k, d))
        state = "open / has space" if get("available", False) else "closed / full"
        note = f" - {get('note')}" if get("note") else ""
        lines.append(f"- {get('name')} ({get('category')}, {get('area')}){note} [{state}]")
    return "\n".join(lines)


def build_system_prompt(lang: str, services=None) -> str:
    return (
        f"{_load_system_prompt()}\n\n"
        f"LANGUAGE: {lang}\n\n"
        f"KNOWLEDGE:\n{load_knowledge(lang)}\n\n"
        f"SERVICES:\n{format_services(services)}\n"
    )


# ---------------------------------------------------------------- model call
_client = None


def _get_client():
    global _client
    if _client is None:
        from google import genai  # imported here so dry-run and tests need no install

        _client = genai.Client(api_key=config.api_key())
    return _client


def _call_gemini(system: str, user_message: str) -> str:
    from google.genai import types

    resp = _get_client().models.generate_content(
        model=config.model(),
        contents=user_message,
        config=types.GenerateContentConfig(
            system_instruction=system,
            temperature=config.TEMPERATURE,
            max_output_tokens=config.MAX_OUTPUT_TOKENS,
        ),
    )
    return (resp.text or "").strip()


# ---------------------------------------------------------------- public API
def chat(message: str, lang: str = "en", services: Optional[list] = None) -> dict:
    """Returns {"reply": str, "show_emergency": bool}. Never raises."""
    lang = lang if lang in config.LANGS else config.DEFAULT_LANG

    blocked = precheck(message, lang)
    if blocked:
        return blocked

    safe_message = redact_pii(message)
    system = build_system_prompt(lang, services)

    if config.dry_run():
        return {"reply": f"[dry run] prompt built ({len(system)} chars). Gemini was not called.",
                "show_emergency": False}

    if not config.api_key():
        log.warning("GEMINI_API_KEY is not set")
        return {"reply": t(FALLBACK_REPLY, lang), "show_emergency": False}

    try:
        text = _call_gemini(system, safe_message)
    except Exception as e:  # log the error TYPE only, never the message
        log.warning("Gemini call failed: %s", type(e).__name__)
        return {"reply": t(FALLBACK_REPLY, lang), "show_emergency": False}

    if not text:
        return {"reply": t(FALLBACK_REPLY, lang), "show_emergency": False}

    emergency = EMERGENCY_MARK in text
    text = text.replace(EMERGENCY_MARK, "").strip()
    return {"reply": text, "show_emergency": emergency}
