import os

# Tests always run on the in-memory store with the fallback guide, whatever is in .env
for k in ("SUPABASE_URL", "SUPABASE_KEY", "GEMINI_API_KEY"):
    os.environ[k] = ""
os.environ["ENV"] = "development"
os.environ["STAFF_API_KEY"] = "test-staff-key"
