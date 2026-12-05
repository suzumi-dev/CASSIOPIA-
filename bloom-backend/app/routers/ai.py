import sys
from pathlib import Path
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.store import store

# lets the backend import the top-level ai/ folder (layout: <repo>/backend/app/routers/ai.py)
sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from ai.chat import chat  # noqa: E402

router = APIRouter(prefix="/ai", tags=["AI"])


class ChatIn(BaseModel):
    message: str = Field(max_length=1000)
    language: Literal["en", "am", "om"] = "en"


class ChatOut(BaseModel):
    reply: str
    show_emergency: bool = False


@router.post("/chat", response_model=ChatOut)
def ai_chat(body: ChatIn) -> ChatOut:
    # only her typed question and the public services list go to the AI
    # never pass case, vault or token data
    return ChatOut(**chat(body.message, body.language, store.list_services(None, None)))
