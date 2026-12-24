# KingEX FastAPI Core Service

Standalone FastAPI backend providing:
- **Copyright & Anti-Copy Protection** (`/v1/copyright/*`) with HMAC-SHA256 signed verification, license keys, domain allowlists, and violation logging.
- **OTA Auto-Update Push Engine** (`/v1/updates/*`) supporting version-targeted pushes, channels (`stable`/`beta`/`canary`), rollout %, checksums, pause/resume, and rollback.
- **Admin Dashboard API** (`/v1/admin/*`) powering the KingEX Admin Panel with report export (`JSON` / `CSV`), live service health, and `scrypt`-hashed admin auth.

## Run Locally

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export KINGEX_ADMIN_KEY="change-me-strong-key"
export KINGEX_SIGNING_SECRET="change-me-random-secret"
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Then set `FASTAPI_SERVICE_URL=http://127.0.0.1:8000` in the web app environment so `/api/fast/*` proxies directly to this live FastAPI server.
