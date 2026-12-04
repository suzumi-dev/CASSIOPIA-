"""Data layer. Routers only talk to `store`.

MemoryStore   = demo data in RAM, no setup, resets on restart.
SupabaseStore = the same methods backed by Supabase (used when SUPABASE_URL + SUPABASE_KEY are set).
Privacy rule for both: the server only ever holds ciphertext, hashes of secrets, and no phone numbers.
"""

import secrets
import time
from typing import Optional, Protocol

from app.config import settings
from app.schemas import (
    CaseCreateRequest, CaseCreatedResponse, CaseResponse, ReferralCreateRequest,
    ReferralResponse, ReferralStatus, ServiceItem, VaultBackupItem,
)
from app.security import new_case_id, new_secret, same, sha256_hex

STEPS = ["Report received", "Adviser assigned", "Service booked"]  # same as STEPS in pieces.js


def _now_ms() -> int:
    return int(time.time() * 1000)


def _rand_code(n: int) -> str:
    return secrets.token_hex(n // 2 + 1)[:n].upper()


def _case_public(row: dict) -> CaseResponse:
    step = min(int(row["step"]), len(STEPS) - 1)
    return CaseResponse(
        id=row["id"], step=step, step_label=STEPS[step], services=row["services"],
        contact_preference=row["contact_preference"], funded=row.get("funded", False),
        messages=row.get("messages", []), created_at=row["created_at"],
    )


def _step_for(status: str) -> Optional[int]:
    return {"acknowledged": 1, "scheduled": 2, "completed": 2}.get(status)


class Store(Protocol):
    def create_case(self, p: CaseCreateRequest) -> CaseCreatedResponse: ...
    def get_case(self, case_id: str, token: str) -> Optional[CaseResponse]: ...
    def list_services(self, category: Optional[str], available: Optional[bool]) -> list[ServiceItem]: ...
    def set_availability(self, service_id: str, available: bool) -> Optional[ServiceItem]: ...
    def create_referral(self, p: ReferralCreateRequest, token: str) -> Optional[ReferralResponse]: ...
    def update_referral(self, ref_id: str, status: ReferralStatus) -> Optional[ReferralResponse]: ...
    def save_vault(self, vault_hash: str, items: list[VaultBackupItem]) -> tuple[str, int]: ...
    def get_vault(self, vault_hash: str) -> list[VaultBackupItem]: ...
    def add_emergency(self, lat, lng, acc, count: int) -> None: ...


# ======================================================================
class MemoryStore:
    SEED = [
        ("Gandhi Memorial Hospital", "Health", "Addis Ababa", "One-Stop Center", True),
        ("Menelik II Hospital", "Health", "Addis Ababa", "One-Stop Center", True),
        ("Tirunesh Beijing Hospital", "Health", "Addis Ababa", "One-Stop Center", False),
        ("Ethiopian Women Lawyers Association", "Legal", "Addis Ababa", "Free legal aid", True),
        ("Sample counseling center", "Counseling", "Addis Ababa", "Free sessions", True),
        ("Sample safe shelter", "Shelter", "Location kept private", "Full this week", False),
    ]

    def __init__(self) -> None:
        self.cases: dict[str, dict] = {}
        self.vaults: dict[str, dict[str, VaultBackupItem]] = {}
        self.referrals: dict[str, ReferralResponse] = {}
        self.emergencies: list[dict] = []
        self.services: dict[str, ServiceItem] = {}
        for i, (name, cat, area, note, ok) in enumerate(self.SEED, 1):
            sid = f"SVC-{i}"
            self.services[sid] = ServiceItem(id=sid, name=name, category=cat, area=area, note=note, available=ok)

    # cases
    def create_case(self, p):
        token = new_secret()
        cid = new_case_id()
        while cid in self.cases:
            cid = new_case_id()
        row = {
            "id": cid, "token_hash": sha256_hex(token), "story": p.encrypted_story.model_dump(),
            "services": p.services, "contact_preference": p.contact_preference,
            "step": 0, "funded": False, "messages": [], "created_at": _now_ms(),
        }
        self.cases[cid] = row
        return CaseCreatedResponse(**_case_public(row).model_dump(), access_token=token)

    def _authed(self, case_id: str, token: str) -> Optional[dict]:
        row = self.cases.get(case_id)
        if not row or not same(row["token_hash"], sha256_hex(token)):
            return None
        return row

    def get_case(self, case_id, token):
        row = self._authed(case_id, token)
        return _case_public(row) if row else None

    # services
    def list_services(self, category, available):
        items = list(self.services.values())
        if category and category.lower() != "all":
            items = [s for s in items if s.category.lower() == category.lower()]
        if available is not None:
            items = [s for s in items if s.available is available]
        return items

    def set_availability(self, service_id, available):
        s = self.services.get(service_id)
        if not s:
            return None
        self.services[service_id] = s.model_copy(update={"available": available})
        return self.services[service_id]

    # referrals
    def create_referral(self, p, token):
        if not self._authed(p.case_id, token) or p.service_id not in self.services:
            return None
        ref = ReferralResponse(id=f"REF-{_rand_code(6)}", case_id=p.case_id, service_id=p.service_id,
                               status="pending", notes=p.notes, updated_at=_now_ms())
        self.referrals[ref.id] = ref
        return ref

    def update_referral(self, ref_id, status):
        ref = self.referrals.get(ref_id)
        if not ref:
            return None
        updated = ref.model_copy(update={"status": status, "updated_at": _now_ms()})
        self.referrals[ref_id] = updated
        step, case = _step_for(status), self.cases.get(ref.case_id)
        if case and step is not None and step > case["step"]:
            case["step"] = step
        return updated

    # vault
    def save_vault(self, vault_hash, items):
        bucket = self.vaults.setdefault(vault_hash, {})
        for it in items:
            bucket[it.client_id] = it
        return f"VB-{_rand_code(8)}", _now_ms()

    def get_vault(self, vault_hash):
        return sorted(self.vaults.get(vault_hash, {}).values(), key=lambda i: i.client_ts, reverse=True)

    # emergency
    def add_emergency(self, lat, lng, acc, count):
        self.emergencies.append({"lat": lat, "lng": lng, "accuracy_m": acc, "contact_count": count, "ts": _now_ms()})


# ======================================================================
class SupabaseStore:
    """Same behaviour as MemoryStore, saved in Supabase. Run schema.sql first."""

    def __init__(self, url: str, key: str) -> None:
        from supabase import create_client  # imported here so demo mode needs no supabase install
        self.db = create_client(url, key)

    @staticmethod
    def _row_to_case(r: dict) -> dict:
        return {**r}

    def create_case(self, p):
        token = new_secret()
        for _ in range(5):
            cid = new_case_id()
            try:
                res = self.db.table("cases").insert({
                    "id": cid, "token_hash": sha256_hex(token),
                    "story_salt": p.encrypted_story.salt, "story_iv": p.encrypted_story.iv,
                    "story_ct": p.encrypted_story.ct, "services": p.services,
                    "contact_preference": p.contact_preference,
                }).execute()
                return CaseCreatedResponse(**_case_public(res.data[0]).model_dump(), access_token=token)
            except Exception:
                continue
        raise RuntimeError("could not create case")

    def _authed(self, case_id: str, token: str) -> Optional[dict]:
        rows = self.db.table("cases").select("*").eq("id", case_id).limit(1).execute().data
        if not rows or not same(rows[0]["token_hash"], sha256_hex(token)):
            return None
        return rows[0]

    def get_case(self, case_id, token):
        row = self._authed(case_id, token)
        return _case_public(row) if row else None

    @staticmethod
    def _svc(r: dict) -> ServiceItem:
        return ServiceItem(id=str(r["id"]), name=r["name"], category=r["category"], area=r["area"],
                           note=r.get("note", ""), available=r["is_open"])

    def list_services(self, category, available):
        q = self.db.table("services").select("*")
        if category and category.lower() != "all":
            q = q.ilike("category", category)
        if available is not None:
            q = q.eq("is_open", available)
        return [self._svc(r) for r in q.order("name").execute().data]

    def set_availability(self, service_id, available):
        res = self.db.table("services").update({"is_open": available}).eq("id", service_id).execute()
        return self._svc(res.data[0]) if res.data else None

    def create_referral(self, p, token):
        if not self._authed(p.case_id, token):
            return None
        if not self.db.table("services").select("id").eq("id", p.service_id).execute().data:
            return None
        r = self.db.table("referrals").insert(
            {"case_id": p.case_id, "service_id": p.service_id, "notes": p.notes}).execute().data[0]
        return ReferralResponse(id=str(r["id"]), case_id=r["case_id"], service_id=str(r["service_id"]),
                                status=r["status"], notes=r.get("notes"), updated_at=r["updated_at"])

    def update_referral(self, ref_id, status):
        res = self.db.table("referrals").update({"status": status, "updated_at": _now_ms()}).eq("id", ref_id).execute()
        if not res.data:
            return None
        r = res.data[0]
        step = _step_for(status)
        if step is not None:
            case = self.db.table("cases").select("step").eq("id", r["case_id"]).execute().data
            if case and step > case[0]["step"]:
                self.db.table("cases").update({"step": step}).eq("id", r["case_id"]).execute()
        return ReferralResponse(id=str(r["id"]), case_id=r["case_id"], service_id=str(r["service_id"]),
                                status=r["status"], notes=r.get("notes"), updated_at=r["updated_at"])

    def save_vault(self, vault_hash, items):
        rows = [{"vault_hash": vault_hash, **i.model_dump()} for i in items]
        if rows:
            self.db.table("vault_items").upsert(rows, on_conflict="vault_hash,client_id").execute()
        return f"VB-{_rand_code(8)}", _now_ms()

    def get_vault(self, vault_hash):
        rows = self.db.table("vault_items").select("*").eq("vault_hash", vault_hash).order("client_ts", desc=True).execute().data
        return [VaultBackupItem(**{k: r[k] for k in VaultBackupItem.model_fields}) for r in rows]

    def add_emergency(self, lat, lng, acc, count):
        self.db.table("emergency_alerts").insert(
            {"lat": lat, "lng": lng, "accuracy_m": acc, "contact_count": count}).execute()


def build_store():
    if settings.use_supabase:
        return SupabaseStore(settings.supabase_url, settings.supabase_key)
    return MemoryStore()


store = build_store()
