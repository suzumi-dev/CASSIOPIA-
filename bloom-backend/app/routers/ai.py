"""AI guide. Uses Gemini when a key is set, otherwise a safe fixed reply. Nothing is saved."""

import httpx
from fastapi import APIRouter

from app.config import settings
from app.schemas import AIChatRequest, AIChatResponse

router = APIRouter(prefix="/ai", tags=["AI Guide"])

LANG_NAMES = {"en": "English", "am": "Amharic", "om": "Afaan Oromoo", "ti": "Tigrinya"}

SYSTEM_PROMPT = """You are the guide inside a private safe space app for women who may have experienced violence.
- Be warm and calm. Never judge or blame her. Use short, simple sentences.
- Explain her options (medical care, legal help, counseling, shelter) in plain words.
- Reply in the language named at the start of her message.
- You are not a doctor, lawyer or police. Say clearly what you cannot do, and send her to a human
  (a clinic, her case manager, or the Emergency button) for anything serious or urgent.
- If she may be in danger right now, tell her to use the Emergency button or reach a safe place first.
- HIV-prevention medicine works best within 72 hours and emergency contraception within 120 hours.
  Encourage going to a clinic, and say care is still worth seeking after those times.
- Never ask for her name, address or other identifying details."""

LIMITS_NOTICE = "I am an AI guide, not a doctor or lawyer. For serious help, please speak to a person."

# DRAFT translations: have a native speaker review them before real use (Tigrinya is partial in the SRS).
FALLBACK_REPLIES = {
    "en": "You are safe here. I can explain your options: medical care, legal help, counseling and shelter. "
          "If this is serious or urgent, please go to a clinic or use the Emergency button.",
    "am": "እዚህ ደህንነትዎ የተጠበቀ ነው። ምርጫዎችዎን ላብራራልዎ እችላለሁ፤ የጤና እንክብካቤ፣ የሕግ ድጋፍ፣ ምክር አገልግሎት እና መጠለያ። "
          "ጉዳዩ ከባድ ወይም አስቸኳይ ከሆነ እባክዎ ወደ ጤና ተቋም ይሂዱ ወይም የአደጋ ጊዜ አዝራርን ይጠቀሙ።",
    "om": "Asitti nagaan keessan eegameera. Filannoowwan keessan ibsuu nan danda'a: kunuunsa fayyaa, gargaarsa seeraa, "
          "gorsa fi bakka dhokataa. Dhimmi kun cimaa yookaan t'aa'ee ta'e, mee gara buufata fayyaa deemaa yookaan "
          "button Balaa fayyadamaa.",
    "ti": "ኣብዚ ውሑስ ኢኹም። ኣማራጺታትኩም ክገልጸልኩም እኽእል፡ ክንክን ጥዕና፣ ሕጋዊ ሓገዝ፣ ምኽሪ፣ መዕቆቢ። "
          "ጉዳዩ ኣገዳሲ ወይ ህጹጽ እንተኾነ፡ በጃኹም ናብ ሕክምና ጣቢያ ኪዱ ወይ ናይ ህጹጽ ቁልፊ ተጠቐሙ።",
}


def _fallback(lang: str) -> AIChatResponse:
    return AIChatResponse(reply=FALLBACK_REPLIES.get(lang, FALLBACK_REPLIES["en"]), language=lang,
                          limits_notice=LIMITS_NOTICE, source="fallback")


@router.post("/chat", response_model=AIChatResponse)
async def chat_with_guide(payload: AIChatRequest) -> AIChatResponse:
    if not settings.gemini_api_key:
        return _fallback(payload.language)

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    contents = [{"role": t.role, "parts": [{"text": t.text}]} for t in payload.history]
    contents.append({"role": "user",
                     "parts": [{"text": f"[Language: {LANG_NAMES[payload.language]}] {payload.message}"}]})
    body = {"system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]}, "contents": contents}
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            # The key goes in a header, not in the URL, so it never shows up in logs.
            res = await client.post(url, json=body, headers={"x-goog-api-key": settings.gemini_api_key})
            res.raise_for_status()
            text = res.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
            return AIChatResponse(reply=text, language=payload.language,
                                  limits_notice=LIMITS_NOTICE, source="gemini")
    except Exception:
        return _fallback(payload.language)  # weak network or quota: the UI still works
