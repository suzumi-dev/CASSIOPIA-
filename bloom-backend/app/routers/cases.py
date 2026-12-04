"""Case creation and status endpoints."""

from fastapi import APIRouter, Header, HTTPException

from app.schemas import CaseCreateRequest, CaseCreatedResponse, CaseResponse
from app.store import store

router = APIRouter(prefix="/cases", tags=["Cases"])


@router.post("", response_model=CaseCreatedResponse, status_code=201)
def create_case(payload: CaseCreateRequest) -> CaseCreatedResponse:
    """Create an anonymous case. The response includes the secret access_token ONCE."""
    try:
        return store.create_case(payload)
    except RuntimeError:
        raise HTTPException(status_code=500, detail="Could not create the case. Try again.")


@router.get("/{case_id}/status", response_model=CaseResponse)
def get_case_status(case_id: str, x_case_token: str = Header(...)) -> CaseResponse:
    """Case progress. Needs the access token, so a guessed case ID shows nothing."""
    case = store.get_case(case_id, x_case_token)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")  # same answer for wrong ID or token
    return case
