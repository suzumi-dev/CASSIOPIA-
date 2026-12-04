"""Emergency alert endpoint. Dispatch is SIMULATED in this demo."""

import secrets
import time

from fastapi import APIRouter

from app.schemas import EmergencyRequest, EmergencyResponse
from app.store import store

router = APIRouter(prefix="/emergency", tags=["Emergency"])


@router.post("", response_model=EmergencyResponse, status_code=201)
def send_emergency_alert(payload: EmergencyRequest) -> EmergencyResponse:
    names = [c.name for c in payload.trusted_contacts if c.name] or ["Mother", "Sara"]
    if payload.latitude is not None and payload.longitude is not None:
        acc = f" (within {round(payload.accuracy_m)} m)" if payload.accuracy_m else ""
        loc = f"{payload.latitude:.4f}, {payload.longitude:.4f}{acc}"
    else:
        loc = "Location unavailable; last known location would be sent"

    # Phone numbers and names are NOT stored, only the location and how many people were alerted.
    store.add_emergency(payload.latitude, payload.longitude, payload.accuracy_m, len(names))
    return EmergencyResponse(
        alert_id=f"EM-{secrets.token_hex(3).upper()}",
        status="dispatched (demo)",
        notified_contacts=names,
        location_summary=loc,
        timestamp=int(time.time() * 1000),
    )
