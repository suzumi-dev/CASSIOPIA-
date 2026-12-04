"""Checks that run BEFORE the model is called.

1. Empty or too-long messages are answered without calling the model.
2. Crisis phrases get a fixed, caring reply that points to the emergency button.
   This is only a backstop: the system prompt also tells the model to flag danger.
3. Phone numbers and emails are removed so they never reach Google.

DRAFT TEXTS: every Amharic (am) and Afaan Oromoo (om) sentence below must be checked
by a native speaker before the demo. The am/om keyword lists are empty on purpose.
"""

import re
from typing import Optional

from . import config

CRISIS_KEYWORDS = {
    "en": [
        "kill myself", "end my life", "want to die", "suicide", "hurt myself",
        "he is outside", "he is here", "he is coming", "going to kill me",
        "will kill me", "is hitting me", "beating me", "i am not safe", "i'm not safe",
    ],
    "am": [],  # TODO: native speaker to add phrases
    "om": [],  # TODO: native speaker to add phrases
}

CRISIS_REPLY = {
    "en": ("I'm really glad you told me. If you can, press and hold the emergency button in the "
           "app now, and move to a safe place or a person you trust. You are not alone, and this "
           "is not your fault."),
    # DRAFT - needs native-speaker review
    "am": ("ስለነገሩኝ በጣም አመሰግናለሁ። ከቻሉ አሁኑኑ በመተግበሪያው ውስጥ ያለውን የአደጋ ጊዜ ቁልፍ ተጭነው ይያዙ፣ "
           "ወደ ደህንነቱ የተጠበቀ ቦታ ወይም ወደሚያምኑት ሰው ይሂዱ። ብቻዎን አይደሉም፤ ጥፋቱም የእርስዎ አይደለም።"),
    # DRAFT - needs native-speaker review
    "om": ("Natti himuu keessaniif baay'ee galatoomaa. Yoo danda'ame, amma button balaa ariifachiisaa "
           "app keessa jiru cuqaasaatii qabaa, iddoo nageenya qabu ykn nama amanattan bira deemaa. "
           "Kophaa hin taane; dogoggorri kan keessan miti."),
}

TOO_LONG_REPLY = {
    "en": "That message is a bit long for me. Could you write it in a few shorter sentences?",
    "am": "TODO native speaker: message too long",
    "om": "TODO native speaker: message too long",
}

EMPTY_REPLY = {
    "en": "I'm here. What would you like to ask?",
    "am": "TODO native speaker: I'm here, what would you like to ask?",
    "om": "TODO native speaker: I'm here, what would you like to ask?",
}

FALLBACK_REPLY = {
    "en": ("I can't answer right now. Please try again in a moment, or use the service map "
           "to find help near you."),
    "am": "TODO native speaker: I can't answer right now, try again or use the service map",
    "om": "TODO native speaker: I can't answer right now, try again or use the service map",
}


def t(table: dict, lang: str) -> str:
    """Pick the text for lang. Falls back to English if the translation is missing."""
    text = table.get(lang) or table["en"]
    return table["en"] if text.startswith("TODO") else text


def redact_pii(message: str) -> str:
    """Remove phone-number-like digit runs and emails before the text goes to Gemini."""
    message = re.sub(r"[\w.+-]+@[\w-]+\.[\w.-]+", "[email removed]", message)
    message = re.sub(r"\+?\d[\d\s\-]{7,}\d", "[number removed]", message)
    return message


def precheck(message: str, lang: str) -> Optional[dict]:
    """Return a ready reply if the model should NOT be called, otherwise None."""
    if not message or not message.strip():
        return {"reply": t(EMPTY_REPLY, lang), "show_emergency": False}
    if len(message) > config.MAX_INPUT_CHARS:
        return {"reply": t(TOO_LONG_REPLY, lang), "show_emergency": False}
    lowered = message.lower()
    for words in CRISIS_KEYWORDS.values():  # check all languages: she may switch
        if any(w in lowered for w in words):
            return {"reply": t(CRISIS_REPLY, lang), "show_emergency": True}
    return None
