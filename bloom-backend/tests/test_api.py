"""End-to-end API tests for Bloom backend."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
STAFF = {"X-Staff-Key": "test-staff-key"}
STORY = {"salt": "c2FsdA==", "iv": "aXY=", "ct": "Y2lwaGVydGV4dA=="}


def make_case():
    res = client.post("/cases", json={
        "services": ["Legal adviser", "Health clinic"],
        "contact_preference": "In the app only",
        "encrypted_story": STORY,
    })
    assert res.status_code == 201
    return res.json()


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"
    assert res.json()["storage"] == "memory"


def test_case_needs_token():
    case = make_case()
    assert case["id"].startswith("BL-") and case["step"] == 0 and case["access_token"]
    assert "story" not in case and "encrypted_story" not in case
    url = f"/cases/{case['id']}/status"
    assert client.get(url).status_code != 200                                   # no token
    assert client.get(url, headers={"X-Case-Token": "wrong"}).status_code == 404  # wrong token
    ok = client.get(url, headers={"X-Case-Token": case["access_token"]})
    assert ok.status_code == 200 and ok.json()["step_label"] == "Report received"


def test_referral_flow_moves_case_progress():
    case = make_case()
    tok = {"X-Case-Token": case["access_token"]}
    svc = client.get("/services").json()[0]
    body = {"case_id": case["id"], "service_id": svc["id"]}

    assert client.post("/referrals", json=body).status_code != 201               # no token
    ref = client.post("/referrals", json=body, headers=tok)
    assert ref.status_code == 201 and ref.json()["status"] == "pending"
    rid = ref.json()["id"]

    assert client.patch(f"/referrals/{rid}", json={"status": "acknowledged"}).status_code != 200
    assert client.patch(f"/referrals/{rid}", json={"status": "acknowledged"},
                        headers={"X-Staff-Key": "nope"}).status_code == 401
    assert client.patch(f"/referrals/{rid}", json={"status": "acknowledged"}, headers=STAFF).status_code == 200
    assert client.get(f"/cases/{case['id']}/status", headers=tok).json()["step"] == 1


def test_vaults_are_isolated():
    item = {"client_id": "abc", "kind": "note", "name": "Note", "content_hash": "a" * 64,
            "client_ts": 1, **STORY}
    v1, v2 = "1" * 32, "2" * 32
    assert client.post("/vault/backup", json={"vault_id": v1, "items": [item]}).status_code == 201
    assert len(client.get("/vault/backup", headers={"X-Vault-Id": v1}).json()) == 1
    assert client.get("/vault/backup", headers={"X-Vault-Id": v2}).json() == []


def test_services_filter_and_staff_availability():
    health = client.get("/services", params={"category": "Health"}).json()
    assert health and all(s["category"] == "Health" for s in health)
    sid = health[0]["id"]
    assert client.patch(f"/services/{sid}/availability", json={"available": False}).status_code != 200
    r = client.patch(f"/services/{sid}/availability", json={"available": False}, headers=STAFF)
    assert r.status_code == 200 and r.json()["available"] is False


def test_emergency():
    res = client.post("/emergency", json={"latitude": 9.03, "longitude": 38.74, "accuracy_m": 12,
                                          "trusted_contacts": [{"name": "Sara", "phone": "0911"}]})
    assert res.status_code == 201 and res.json()["notified_contacts"] == ["Sara"]


def test_ai_fallback_in_each_language():
    for lang in ("en", "am", "om", "ti"):
        res = client.post("/ai/chat", json={"message": "What can I do?", "language": lang})
        assert res.status_code == 200
        assert res.json()["source"] == "fallback" and res.json()["reply"]
