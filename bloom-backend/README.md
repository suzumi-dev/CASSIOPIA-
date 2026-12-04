# Bloom backend

FastAPI backend for the Bloom disguised support app.
Runs with NO setup: no keys needed. Supabase and Gemini are optional.

## Folder structure

```text
bloom-backend/
├── app/
│   ├── main.py          # app, CORS, /health, router mounting
│   ├── config.py        # settings from .env
│   ├── security.py      # case IDs, secrets, hashing, staff check
│   ├── schemas.py       # request/response models
│   ├── store.py         # MemoryStore (demo) and SupabaseStore (real DB)
│   └── routers/
│       ├── cases.py     # POST /cases, GET /cases/{id}/status
│       ├── vault.py     # POST /vault/backup, GET /vault/backup
│       ├── services.py  # GET /services, PATCH /services/{id}/availability
│       ├── referrals.py # POST /referrals, PATCH /referrals/{id}
│       ├── emergency.py # POST /emergency
│       └── ai.py        # POST /ai/chat
├── tests/
│   ├── conftest.py
│   └── test_api.py
├── schema.sql           # only needed for Supabase
├── .env.example
├── requirements.txt
└── README.md
```

## Quick start

```bash
python -m venv .venv
.venv\Scripts\activate          # Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env          # Mac/Linux: cp .env.example .env
uvicorn app.main:app --reload --port 8000
pytest
```

Docs and test page: http://localhost:8000/docs

## Who can call what

- Anyone: /health, GET /services, POST /cases, POST /vault/backup, POST /emergency, POST /ai/chat
- With her case token (X-Case-Token): GET /cases/{id}/status, POST /referrals
- With her vault id (X-Vault-Id): GET /vault/backup
- Staff only (X-Staff-Key): PATCH /referrals/{id}, PATCH /services/{id}/availability

## Switching to Supabase later (optional)

1. Create a Supabase project and run schema.sql in its SQL editor.
2. Put SUPABASE_URL and the service_role key (as SUPABASE_KEY) in .env.
3. Restart. GET /health now says "storage": "supabase".
Never put the service_role key in the frontend.
