"""Verified support services and live availability."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.schemas import AvailabilityUpdate, ServiceItem
from app.security import staff_auth
from app.store import store

router = APIRouter(prefix="/services", tags=["Services"])


@router.get("", response_model=list[ServiceItem])
def list_services(
    category: Optional[str] = Query(default=None, description="All, Health, Legal, Counseling or Shelter"),
    available: Optional[bool] = Query(default=None, description="Filter by current availability"),
) -> list[ServiceItem]:
    return store.list_services(category=category, available=available)


@router.patch("/{service_id}/availability", response_model=ServiceItem, dependencies=[Depends(staff_auth)])
def set_availability(service_id: str, payload: AvailabilityUpdate) -> ServiceItem:
    """Staff only: a provider marks itself open or full."""
    svc = store.set_availability(service_id, payload.available)
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found")
    return svc
