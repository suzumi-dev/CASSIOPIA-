"""Referral creation and status updates."""

from fastapi import APIRouter, Depends, Header, HTTPException

from app.schemas import ReferralCreateRequest, ReferralResponse, ReferralUpdateRequest
from app.security import staff_auth
from app.store import store

router = APIRouter(prefix="/referrals", tags=["Referrals"])


@router.post("", response_model=ReferralResponse, status_code=201)
def create_referral(payload: ReferralCreateRequest, x_case_token: str = Header(...)) -> ReferralResponse:
    """Link her case to a service. Needs her case token."""
    ref = store.create_referral(payload, x_case_token)
    if not ref:
        raise HTTPException(status_code=404, detail="Case or service not found")
    return ref


@router.patch("/{referral_id}", response_model=ReferralResponse, dependencies=[Depends(staff_auth)])
def update_referral_status(referral_id: str, payload: ReferralUpdateRequest) -> ReferralResponse:
    """Staff only: pending -> acknowledged -> scheduled -> completed."""
    ref = store.update_referral(referral_id, payload.status)
    if not ref:
        raise HTTPException(status_code=404, detail="Referral not found")
    return ref
