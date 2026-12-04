"""Pydantic request and response models."""

from typing import Literal, Optional

from pydantic import BaseModel, Field

MAX_CT = 4_000_000  # about a 1.5 MB photo after base64

ReferralStatus = Literal["pending", "acknowledged", "scheduled", "completed", "declined"]


# ---------- Shared ----------
class Sealed(BaseModel):
    """What the browser's AES-GCM encryption makes (seal() in pieces.js). The server cannot read it."""
    salt: str = Field(max_length=100)
    iv: str = Field(max_length=100)
    ct: str = Field(max_length=MAX_CT)


# ---------- Cases ----------
class CaseCreateRequest(BaseModel):
    encrypted_story: Sealed
    services: list[str] = Field(min_length=1, max_length=4)
    contact_preference: str = Field(default="In the app only", max_length=200)


class CaseResponse(BaseModel):
    id: str
    step: int
    step_label: str
    services: list[str]
    contact_preference: str
    funded: bool = False
    messages: list[dict] = []
    created_at: int


class CaseCreatedResponse(CaseResponse):
    access_token: str  # shown ONCE. The phone keeps it. The server keeps only its hash.


# ---------- Vault ----------
class VaultBackupItem(BaseModel):
    client_id: str = Field(max_length=40)
    kind: Literal["note", "photo"]
    name: str = Field(max_length=200)
    content_hash: str = Field(min_length=64, max_length=64)
    client_ts: int
    salt: str
    iv: str
    ct: str = Field(max_length=MAX_CT)


class VaultBackupRequest(BaseModel):
    vault_id: str = Field(min_length=32, max_length=128)  # random secret made on the phone
    items: list[VaultBackupItem] = Field(max_length=200)


class VaultBackupResponse(BaseModel):
    saved_count: int
    backup_id: str
    timestamp: int  # server clock, ms


# ---------- Services ----------
class ServiceItem(BaseModel):
    id: str
    name: str
    category: str
    area: str
    note: str = ""
    available: bool = True


class AvailabilityUpdate(BaseModel):
    available: bool


# ---------- Referrals ----------
class ReferralCreateRequest(BaseModel):
    case_id: str
    service_id: str
    notes: Optional[str] = Field(default=None, max_length=500)


class ReferralUpdateRequest(BaseModel):
    status: ReferralStatus


class ReferralResponse(BaseModel):
    id: str
    case_id: str
    service_id: str
    status: ReferralStatus
    notes: Optional[str] = None
    updated_at: int


# ---------- Emergency ----------
class TrustedContact(BaseModel):
    name: str = Field(max_length=80)
    phone: str = Field(default="", max_length=30)


class EmergencyRequest(BaseModel):
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    accuracy_m: Optional[float] = None
    trusted_contacts: list[TrustedContact] = Field(default=[], max_length=3)


class EmergencyResponse(BaseModel):
    alert_id: str
    status: str
    notified_contacts: list[str]
    location_summary: str
    timestamp: int


# ---------- AI guide ----------
class ChatTurn(BaseModel):
    role: Literal["user", "model"]
    text: str = Field(max_length=2000)


class AIChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    language: Literal["en", "am", "om", "ti"] = "en"
    history: list[ChatTurn] = Field(default=[], max_length=20)


class AIChatResponse(BaseModel):
    reply: str
    language: str
    limits_notice: str
    source: Literal["gemini", "fallback"]
