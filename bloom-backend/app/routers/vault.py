"""Zero-knowledge encrypted vault backup. Each vault is private to a secret random vault_id."""

from fastapi import APIRouter, Header

from app.schemas import VaultBackupItem, VaultBackupRequest, VaultBackupResponse
from app.security import sha256_hex
from app.store import store

router = APIRouter(prefix="/vault", tags=["Vault"])


@router.post("/backup", response_model=VaultBackupResponse, status_code=201)
def backup_vault(payload: VaultBackupRequest) -> VaultBackupResponse:
    """Store client-encrypted items. Only the hash of vault_id is kept."""
    backup_id, ts = store.save_vault(sha256_hex(payload.vault_id), payload.items)
    return VaultBackupResponse(saved_count=len(payload.items), backup_id=backup_id, timestamp=ts)


@router.get("/backup", response_model=list[VaultBackupItem])
def get_vault_backup(x_vault_id: str = Header(...)) -> list[VaultBackupItem]:
    """Restore after a lost phone. Needs the secret vault_id in the X-Vault-Id header."""
    return store.get_vault(sha256_hex(x_vault_id))
