"""
KingEX FastAPI Core Service
Provides:
  - Server-side Copyright & Anti-Copy Protection (HMAC-SHA256 signed licenses, domain allowlist, integrity manifest, violation logs)
  - Auto-Update & OTA Release Push Engine (push signed releases to target versions/channels, rollout %, rollback)
  - Admin Dashboard API (metrics, analytics, services health, users, projects, activities, audit logs, CSV/JSON export)

Security notes:
  - Configure KINGEX_ADMIN_KEY and KINGEX_SIGNING_SECRET via environment variables (never hardcoded).
  - If KINGEX_ADMIN_KEY is unset on first run, POST /v1/admin/auth/claim allows claiming the admin password once using scrypt hashing.
"""

from __future__ import annotations

import base64
import csv
import hashlib
import hmac
import io
import json
import os
import secrets
import time
from datetime import datetime, timezone
from typing import Any, Literal, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

app = FastAPI(
    title="KingEX FastAPI Core",
    version="1.2.0",
    description="Copyright protection, OTA auto-update delivery, and Admin Dashboard API for KingEX.",
)

ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("KINGEX_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=bool(ALLOWED_ORIGINS),
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-KingEX-Signature", "X-Requested-With"],
)

SIGNING_SECRET = (
    os.environ.get("KINGEX_SIGNING_SECRET", "").strip()
    or secrets.token_hex(32)
).encode("utf-8")

ENV_ADMIN_KEY = os.environ.get("KINGEX_ADMIN_KEY", "").strip()
DATA_FILE = os.environ.get("KINGEX_STORE_PATH", os.path.join(os.path.dirname(__file__), "kingex_state.json"))


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(password: str, salt: Optional[str] = None) -> str:
    use_salt = salt or secrets.token_hex(16)
    dk = hashlib.scrypt(password.encode("utf-8"), salt=use_salt.encode("utf-8"), n=16384, r=8, p=1)
    return f"{use_salt}:{dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    if ":" not in stored_hash:
        return False
    salt, expected = stored_hash.split(":", 1)
    actual = hash_password(password, salt).split(":", 1)[1]
    return hmac.compare_digest(actual, expected)


def sign_payload(payload: dict[str, Any]) -> str:
    raw = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hmac.new(SIGNING_SECRET, raw, hashlib.sha256).hexdigest()


def create_admin_token(subject: str = "super-admin") -> str:
    payload = {
        "sub": subject,
        "role": "super_admin",
        "exp": int(time.time()) + 8 * 3600,
        "jti": secrets.token_hex(8),
    }
    encoded = base64.urlsafe_b64encode(json.dumps(payload).encode("utf-8")).rstrip(b"=").decode("ascii")
    sig = hmac.new(SIGNING_SECRET, encoded.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{encoded}.{sig}"


def verify_admin_token(token: str) -> dict[str, Any]:
    parts = token.split(".")
    if len(parts) != 2:
        raise HTTPException(status_code=401, detail="Invalid admin token")
    encoded, sig = parts
    expected = hmac.new(SIGNING_SECRET, encoded.encode("ascii"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        raise HTTPException(status_code=401, detail="Invalid admin signature")
    pad = "=" * (-len(encoded) % 4)
    payload = json.loads(base64.urlsafe_b64decode(encoded + pad).decode("utf-8"))
    if payload.get("exp", 0) < int(time.time()):
        raise HTTPException(status_code=401, detail="Admin session expired")
    return payload


def default_state() -> dict[str, Any]:
    return {
        "admin_password_hash": "",
        "active_version": "1.2.0",
        "previous_version": "1.1.4",
        "update_settings": {
            "auto_update": True,
            "channel": "stable",
            "verify_hmac": True,
            "last_checked": now_iso(),
        },
        "copyright": {
            "owner": "KingEX Security Platform",
            "notice": "© 2026 KingEX. All rights reserved. Unauthorized copying, cloning, or redistribution is prohibited.",
            "strict_anti_copy": True,
            "block_context_menu": True,
            "block_shortcuts": True,
            "watermark_enabled": True,
            "domain_enforcement": False,
            "allowed_domains": ["localhost", "127.0.0.1", "run.app", "kingex.local"],
            "manifest_hash": hashlib.sha256(b"kingex-v1.2.0-core-manifest").hexdigest(),
        },
        "license_keys": [
            {
                "id": "lic_root_01",
                "label": "KingEX Production Primary",
                "key_prefix": "KEX-PROD-9F4A",
                "key_hash": hashlib.sha256(b"KEX-PROD-9F4A-DEMO-VALID").hexdigest(),
                "domain": "*",
                "plan": "Enterprise",
                "status": "active",
                "created_at": "2026-12-01T08:00:00Z",
                "last_verified_at": now_iso(),
            },
            {
                "id": "lic_team_02",
                "label": "Red Team Lab Cluster",
                "key_prefix": "KEX-LABS-3C8E",
                "key_prefix_display": "KEX-LABS-3C8E-••••",
                "key_hash": hashlib.sha256(b"KEX-LABS-3C8E-DEMO-VALID").hexdigest(),
                "domain": "kingex.local",
                "plan": "Pro Team",
                "status": "active",
                "created_at": "2026-12-10T10:30:00Z",
                "last_verified_at": now_iso(),
            },
        ],
        "violations": [
            {
                "id": "vio_01",
                "event": "context_menu_blocked",
                "detail": "Right-click source inspection attempt blocked",
                "path": "/dashboard",
                "origin": "https://kingex.local",
                "created_at": "2026-12-24T12:12:00Z",
            },
            {
                "id": "vio_02",
                "event": "copy_shortcut_blocked",
                "detail": "Blocked Ctrl+U / View Source shortcut",
                "path": "/function/tasks",
                "origin": "https://kingex.local",
                "created_at": "2026-12-24T11:48:00Z",
            },
        ],
        "releases": [
            {
                "version": "1.2.1",
                "channel": "stable",
                "target_versions": "1.2.0",
                "title": "Copyright Guard & OTA Auto-Delivery Patch",
                "notes": "Adds FastAPI HMAC license verification, signed delta update delivery, and Bright Mode polish.",
                "rollout_percent": 100,
                "force_update": False,
                "status": "published",
                "checksum": hashlib.sha256(b"kingex-release-1.2.1").hexdigest(),
                "size_mb": 14.8,
                "downloads": 1842,
                "published_at": "2026-12-24T10:00:00Z",
                "published_by": "Delowar Hossen",
            },
            {
                "version": "1.2.0",
                "channel": "stable",
                "target_versions": "*",
                "title": "Bright Mode Theme & Profile Avatars",
                "notes": "Introduces default Bright Mode cobalt cyber-neon theme, emoji avatars, and responsive hero showcase.",
                "rollout_percent": 100,
                "force_update": False,
                "status": "active",
                "checksum": hashlib.sha256(b"kingex-release-1.2.0").hexdigest(),
                "size_mb": 16.2,
                "downloads": 6420,
                "published_at": "2026-12-20T09:00:00Z",
                "published_by": "Delowar Hossen",
            },
            {
                "version": "1.1.4",
                "channel": "stable",
                "target_versions": "1.1.x",
                "title": "Multi-Agent Scanner Stability Fix",
                "notes": "Improves traffic correlation reliability and SQLite archive indexing.",
                "rollout_percent": 100,
                "force_update": False,
                "status": "archived",
                "checksum": hashlib.sha256(b"kingex-release-1.1.4").hexdigest(),
                "size_mb": 13.4,
                "downloads": 9215,
                "published_at": "2026-12-08T14:20:00Z",
                "published_by": "Delowar Hossen",
            },
        ],
        "users": [
            {"id": "u1", "name": "Delowar Hossen", "email": "delowarhossenspg@gmail.com", "role": "Super Admin", "status": "active", "plan": "Enterprise", "avatar": "👑", "last_active": "Online now"},
            {"id": "u2", "name": "Sajid Rahman", "email": "sajid123@example.com", "role": "Security Engineer", "status": "active", "plan": "Pro", "avatar": "🛡️", "last_active": "2 min ago"},
            {"id": "u3", "name": "Nadia Karim", "email": "nadia@redteam.io", "role": "Red Team Lead", "status": "active", "plan": "Enterprise", "avatar": "🦅", "last_active": "8 min ago"},
            {"id": "u4", "name": "Arif Hossain", "email": "arif.sec@example.com", "role": "AppSec Analyst", "status": "active", "plan": "Pro", "avatar": "🥷", "last_active": "14 min ago"},
            {"id": "u5", "name": "Maya Lin", "email": "maya@cloudsec.dev", "role": "Penetration Tester", "status": "active", "plan": "Team", "avatar": "⚡", "last_active": "25 min ago"},
            {"id": "u6", "name": "Tariq Islam", "email": "tariq@banned.test", "role": "Guest", "status": "banned", "plan": "Free", "avatar": "🔐", "last_active": "3 days ago"},
        ],
        "projects": [
            {"id": "p1", "name": "Web Security Audit", "tasks": 452, "progress": 92, "status": "running", "color": "emerald"},
            {"id": "p2", "name": "API Penetration Test", "tasks": 387, "progress": 78, "status": "running", "color": "sky"},
            {"id": "p3", "name": "Cloud Infrastructure Scan", "tasks": 320, "progress": 67, "status": "running", "color": "amber"},
            {"id": "p4", "name": "Internal Network Test", "tasks": 280, "progress": 54, "status": "running", "color": "orange"},
            {"id": "p5", "name": "Mobile App Security", "tasks": 241, "progress": 41, "status": "running", "color": "blue"},
        ],
        "activities": [
            {"id": "a1", "tone": "blue", "text": "New user registered: sajid123@example.com", "time": "2 min ago"},
            {"id": "a2", "tone": "violet", "text": "Project created: Web Security Audit", "time": "5 min ago"},
            {"id": "a3", "tone": "rose", "text": "Critical finding detected: SQL Injection", "time": "8 min ago"},
            {"id": "a4", "tone": "amber", "text": "Token usage: +10K (API)", "time": "12 min ago"},
            {"id": "a5", "tone": "emerald", "text": "System backup completed successfully", "time": "15 min ago"},
        ],
        "audit_logs": [
            {"id": "log_01", "actor": "Delowar Hossen", "action": "release.publish", "target": "v1.2.1 (stable)", "status": "verified", "at": "2026-12-24T10:00:00Z"},
            {"id": "log_02", "actor": "FastAPI Guard", "action": "copyright.verify", "target": "KEX-PROD-9F4A", "status": "passed", "at": "2026-12-24T09:42:00Z"},
            {"id": "log_03", "actor": "FastAPI Guard", "action": "copy_shortcut_blocked", "target": "/function/tasks", "status": "blocked", "at": "2026-12-24T09:15:00Z"},
        ],
        "subscription_plans": [
            {
                "id": "starter",
                "name": "Starter Pro",
                "tagline": "For independent pentesters starting automated security audits.",
                "badge": "Essential",
                "monthly_price": 29,
                "yearly_price": 279,
                "currency": "USD",
                "popular": False,
                "enabled": True,
                "max_targets": "5 Active Targets",
                "subscribers_count": 1420,
                "features": [
                    "Autonomous Recon Agent",
                    "Up to 5 Active Targets",
                    "HTTP Traffic Correlation",
                    "Standard HTML & JSON Reports",
                    "Stable OTA Auto-Updates",
                ],
                "upcoming_features": [
                    "AI Payload Mutator (Coming Soon)",
                    "GraphQL Schema Auto-Mapper (Coming Soon)",
                    "Telegram & Slack Live Alerts (Coming Soon)",
                ],
            },
            {
                "id": "pro",
                "name": "Red Team Pro",
                "tagline": "Full multi-agent firepower for active security teams & researchers.",
                "badge": "Most Popular",
                "monthly_price": 79,
                "yearly_price": 759,
                "currency": "USD",
                "popular": True,
                "enabled": True,
                "max_targets": "Unlimited Targets",
                "subscribers_count": 2840,
                "features": [
                    "Multi-Agent Planner + Workers",
                    "Unlimited Active Targets",
                    "Repeater & Live Intercept Guard",
                    "FastAPI Copyright License Shield",
                    "Priority OTA (Stable + Beta)",
                ],
                "upcoming_features": [
                    "Autonomous Exploit Chaining (Coming Soon)",
                    "Zero-Day Pattern Hunter AI v2 (Coming Soon)",
                    "Live Team War-Room Sync (Coming Soon)",
                    "Desktop & Mobile Real-Time Sync (Coming Soon)",
                ],
            },
            {
                "id": "enterprise",
                "name": "Enterprise Command",
                "tagline": "Custom scale, compliance reporting, and dedicated security licensing.",
                "badge": "Command",
                "monthly_price": 199,
                "yearly_price": 1899,
                "currency": "USD",
                "popular": False,
                "enabled": True,
                "max_targets": "Unlimited + Cluster",
                "subscribers_count": 312,
                "features": [
                    "Dedicated Cluster & High Concurrency",
                    "Multi-Seat Team RBAC & Audit Logs",
                    "Custom FastAPI Domain Licensing",
                    "Executive PDF & CSV Reports",
                    "Early Canary Auto-Updates",
                ],
                "upcoming_features": [
                    "Private Self-Hosted LLM Vault (Coming Soon)",
                    "SOC2 & ISO-27001 Auto-Mapping (Coming Soon)",
                    "Air-Gapped Offline Update Bundles (Coming Soon)",
                    "24/7 Incident Response Copilot (Coming Soon)",
                ],
            },
        ],
        "subscriptions": [
            {
                "id": "sub_01",
                "user_id": "u2",
                "user_name": "Sajid Rahman",
                "user_email": "sajid123@example.com",
                "plan_id": "pro",
                "plan_name": "Red Team Pro",
                "billing_cycle": "yearly",
                "amount": 759,
                "currency": "USD",
                "status": "active",
                "payment_method": "Simulated Checkout",
                "reference": "KEX-SUB-9A41F2",
                "created_at": "2026-12-18T09:15:00Z",
                "expires_at": "2027-12-18T09:15:00Z",
            },
        ],
    }


def load_state() -> dict[str, Any]:
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as fh:
                return json.load(fh)
        except Exception:
            pass
    state = default_state()
    save_state(state)
    return state


def save_state(state: dict[str, Any]) -> None:
    os.makedirs(os.path.dirname(DATA_FILE) or ".", exist_ok=True)
    tmp_path = f"{DATA_FILE}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as fh:
        json.dump(state, fh, indent=2)
    os.replace(tmp_path, DATA_FILE)


STATE = load_state()


def push_audit(actor: str, action: str, target: str, status: str = "ok") -> None:
    STATE["audit_logs"].insert(
        0,
        {
            "id": f"log_{secrets.token_hex(4)}",
            "actor": actor,
            "action": action,
            "target": target,
            "status": status,
            "at": now_iso(),
        },
    )
    STATE["audit_logs"] = STATE["audit_logs"][:200]
    STATE["activities"].insert(
        0,
        {
            "id": f"act_{secrets.token_hex(4)}",
            "tone": "emerald" if status in ("ok", "passed", "verified") else "rose" if status == "blocked" else "blue",
            "text": f"{action}: {target}",
            "time": "just now",
        },
    )
    STATE["activities"] = STATE["activities"][:40]
    save_state(STATE)


def require_admin(authorization: Optional[str] = Header(default=None)) -> dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Admin bearer token required")
    return verify_admin_token(authorization.removeprefix("Bearer ").strip())


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response: Response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-KingEX-Copyright"] = "KingEX 2026 - Protected by FastAPI Core"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# ── Admin Auth (env override or first-run claim) ──
class AdminAuthInput(BaseModel):
    password: str = Field(min_length=6, max_length=128)


@app.get("/v1/admin/auth/status")
def admin_auth_status() -> dict[str, Any]:
    configured = bool(ENV_ADMIN_KEY)
    claimed = bool(STATE.get("admin_password_hash"))
    return {
        "mode": "env" if configured else "claim" if not claimed else "password",
        "initialized": configured or claimed,
    }


@app.post("/v1/admin/auth/claim")
def admin_auth_claim(body: AdminAuthInput) -> dict[str, Any]:
    if ENV_ADMIN_KEY:
        raise HTTPException(status_code=403, detail="Admin key is managed by KINGEX_ADMIN_KEY environment variable")
    if STATE.get("admin_password_hash"):
        raise HTTPException(status_code=409, detail="Admin password already claimed")
    STATE["admin_password_hash"] = hash_password(body.password)
    push_audit("Super Admin", "admin.claim", "Initial FastAPI admin password set", "verified")
    return {"token": create_admin_token(), "role": "super_admin"}


@app.post("/v1/admin/auth/login")
def admin_auth_login(body: AdminAuthInput) -> dict[str, Any]:
    if ENV_ADMIN_KEY:
        if not hmac.compare_digest(body.password, ENV_ADMIN_KEY):
            raise HTTPException(status_code=401, detail="Invalid admin key")
        return {"token": create_admin_token(), "role": "super_admin"}
    stored = STATE.get("admin_password_hash", "")
    if not stored:
        raise HTTPException(status_code=403, detail="Admin password not initialized yet; claim it first")
    if not verify_password(body.password, stored):
        raise HTTPException(status_code=401, detail="Invalid admin password")
    return {"token": create_admin_token(), "role": "super_admin"}


# ── Copyright & Anti-Copy Protection ──
class VerifyLicenseInput(BaseModel):
    license_key: str = Field(min_length=4, max_length=128)
    origin: str = Field(default="")


class CopyrightPolicyPatch(BaseModel):
    strict_anti_copy: Optional[bool] = None
    block_context_menu: Optional[bool] = None
    block_shortcuts: Optional[bool] = None
    watermark_enabled: Optional[bool] = None
    domain_enforcement: Optional[bool] = None
    allowed_domains: Optional[list[str]] = None
    notice: Optional[str] = Field(default=None, max_length=320)


class ViolationInput(BaseModel):
    event: str = Field(min_length=2, max_length=80)
    detail: str = Field(default="", max_length=240)
    path: str = Field(default="/", max_length=200)
    origin: str = Field(default="", max_length=200)


class IssueLicenseInput(BaseModel):
    label: str = Field(min_length=2, max_length=80)
    domain: str = Field(default="*", max_length=120)
    plan: Literal["Starter", "Pro Team", "Enterprise"] = "Pro Team"


@app.get("/v1/copyright/status")
def copyright_status() -> dict[str, Any]:
    policy = STATE["copyright"]
    payload = {
        "protected": True,
        "engine": "fastapi-hmac-sha256",
        "owner": policy["owner"],
        "version": STATE["active_version"],
        "manifest_hash": policy["manifest_hash"],
        "strict_anti_copy": policy["strict_anti_copy"],
        "block_context_menu": policy["block_context_menu"],
        "block_shortcuts": policy["block_shortcuts"],
        "watermark_enabled": policy["watermark_enabled"],
        "domain_enforcement": policy["domain_enforcement"],
        "allowed_domains": policy["allowed_domains"],
        "notice": policy["notice"],
        "active_licenses": sum(1 for k in STATE["license_keys"] if k["status"] == "active"),
        "blocked_events": len(STATE["violations"]),
    }
    return {**payload, "signature": sign_payload(payload)}


@app.post("/v1/copyright/verify")
def verify_license(body: VerifyLicenseInput) -> dict[str, Any]:
    digest = hashlib.sha256(body.license_key.strip().encode("utf-8")).hexdigest()
    matched = next(
        (k for k in STATE["license_keys"] if k["status"] == "active" and hmac.compare_digest(k["key_hash"], digest)),
        None,
    )
    if not matched:
        push_audit("License Guard", "copyright.verify_failed", body.license_key[:10] + "…", "blocked")
        raise HTTPException(status_code=403, detail="Invalid or revoked license key")
    if STATE["copyright"]["domain_enforcement"] and matched["domain"] != "*":
        if body.origin and matched["domain"] not in body.origin:
            push_audit("License Guard", "copyright.domain_mismatch", body.origin, "blocked")
            raise HTTPException(status_code=403, detail="Origin not permitted for this license")
    matched["last_verified_at"] = now_iso()
    push_audit("License Guard", "copyright.verified", matched["key_prefix"], "verified")
    result = {
        "valid": True,
        "license_id": matched["id"],
        "label": matched["label"],
        "plan": matched["plan"],
        "domain": matched["domain"],
        "verified_at": matched["last_verified_at"],
    }
    return {**result, "signature": sign_payload(result)}


@app.post("/v1/copyright/violations")
def log_violation(body: ViolationInput) -> dict[str, Any]:
    entry = {
        "id": f"vio_{secrets.token_hex(4)}",
        "event": body.event,
        "detail": body.detail or "Protected interaction blocked",
        "path": body.path,
        "origin": body.origin,
        "created_at": now_iso(),
    }
    STATE["violations"].insert(0, entry)
    STATE["violations"] = STATE["violations"][:100]
    save_state(STATE)
    return {"logged": True, "id": entry["id"]}


@app.patch("/v1/copyright/policy")
def update_copyright_policy(body: CopyrightPolicyPatch, _admin: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
    updates = body.model_dump(exclude_none=True)
    STATE["copyright"].update(updates)
    push_audit("Super Admin", "copyright.policy_updated", ", ".join(updates.keys()) or "policy", "verified")
    return copyright_status()


@app.get("/v1/copyright/keys")
def list_license_keys(_admin: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
    sanitized = [
        {k: v for k, v in item.items() if k != "key_hash"}
        for item in STATE["license_keys"]
    ]
    return {"keys": sanitized, "violations": STATE["violations"][:25]}


@app.post("/v1/copyright/keys")
def issue_license_key(body: IssueLicenseInput, _admin: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
    raw_key = f"KEX-{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}-{secrets.token_hex(4).upper()}"
    record = {
        "id": f"lic_{secrets.token_hex(4)}",
        "label": body.label,
        "key_prefix": raw_key[:13],
        "key_hash": hashlib.sha256(raw_key.encode("utf-8")).hexdigest(),
        "domain": body.domain,
        "plan": body.plan,
        "status": "active",
        "created_at": now_iso(),
        "last_verified_at": None,
    }
    STATE["license_keys"].insert(0, record)
    push_audit("Super Admin", "license.issued", f"{body.label} ({record['key_prefix']})", "verified")
    public = {k: v for k, v in record.items() if k != "key_hash"}
    return {"license": public, "raw_key_once": raw_key}


@app.delete("/v1/copyright/keys/{key_id}")
def revoke_license_key(key_id: str, _admin: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
    target = next((k for k in STATE["license_keys"] if k["id"] == key_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="License key not found")
    target["status"] = "revoked"
    push_audit("Super Admin", "license.revoked", target["key_prefix"], "blocked")
    return {"ok": True, "id": key_id, "status": "revoked"}


# ── Auto-Update & OTA Release Push Engine ──
class PushReleaseInput(BaseModel):
    version: str = Field(min_length=3, max_length=24, pattern=r"^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$")
    channel: Literal["stable", "beta", "canary"] = "stable"
    target_versions: str = Field(default="*", max_length=80)
    title: str = Field(min_length=3, max_length=120)
    notes: str = Field(default="", max_length=800)
    rollout_percent: int = Field(default=100, ge=1, le=100)
    force_update: bool = False


class UpdateSettingsPatch(BaseModel):
    auto_update: Optional[bool] = None
    channel: Optional[Literal["stable", "beta", "canary"]] = None
    verify_hmac: Optional[bool] = None


def parse_semver(ver: str) -> tuple[int, ...]:
    core = ver.lstrip("v").split("-", 1)[0]
    parts = [int(p) if p.isdigit() else 0 for p in core.split(".")[:3]]
    while len(parts) < 3:
        parts.append(0)
    return tuple(parts)


@app.get("/v1/updates/latest")
def get_latest_update(
    current_version: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
) -> dict[str, Any]:
    cur = current_version or STATE["active_version"]
    chan = channel or STATE["update_settings"]["channel"]
    eligible = [
        r for r in STATE["releases"]
        if r["status"] in ("published", "active") and (chan == "canary" or r["channel"] == chan or chan == "beta" and r["channel"] in ("stable", "beta"))
    ]
    eligible.sort(key=lambda r: parse_semver(r["version"]), reverse=True)
    latest = eligible[0] if eligible else None
    has_update = bool(latest and parse_semver(latest["version"]) > parse_semver(cur))
    payload = {
        "current": cur,
        "previous": STATE["previous_version"],
        "channel": chan,
        "settings": STATE["update_settings"],
        "has_update": has_update,
        "latest": latest,
        "engine": "fastapi-ota-v1",
        "checked_at": now_iso(),
    }
    return {**payload, "signature": sign_payload({"current": cur, "latest": latest["version"] if latest else cur, "has_update": has_update})}


@app.get("/v1/updates/releases")
def list_releases() -> dict[str, Any]:
    return {
        "active_version": STATE["active_version"],
        "previous_version": STATE["previous_version"],
        "releases": STATE["releases"],
    }


@app.patch("/v1/updates/settings")
def patch_update_settings(
    body: UpdateSettingsPatch,
    _admin: dict[str, Any] = Depends(require_admin),
) -> dict[str, Any]:
    STATE["update_settings"].update(body.model_dump(exclude_none=True))
    STATE["update_settings"]["last_checked"] = now_iso()
    save_state(STATE)
    return STATE["update_settings"]


@app.post("/v1/updates/push")
def push_release(body: PushReleaseInput, _admin: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
    if any(r["version"] == body.version for r in STATE["releases"]):
        raise HTTPException(status_code=409, detail=f"Version {body.version} already exists")
    checksum = hashlib.sha256(f"{body.version}:{body.channel}:{body.title}:{now_iso()}".encode("utf-8")).hexdigest()
    release = {
        "version": body.version,
        "channel": body.channel,
        "target_versions": body.target_versions,
        "title": body.title,
        "notes": body.notes,
        "rollout_percent": body.rollout_percent,
        "force_update": body.force_update,
        "status": "published",
        "checksum": checksum,
        "size_mb": round(11.5 + (len(body.notes) % 7) * 0.9, 1),
        "downloads": 0,
        "published_at": now_iso(),
        "published_by": "Delowar Hossen",
    }
    STATE["releases"].insert(0, release)
    push_audit("Super Admin", "release.pushed", f"v{body.version} → target {body.target_versions} ({body.channel})", "verified")
    return {"ok": True, "release": release, "signature": sign_payload(release)}


@app.post("/v1/updates/apply")
def apply_release(
    version: str = Query(...),
    _admin: dict[str, Any] = Depends(require_admin),
) -> dict[str, Any]:
    target = next((r for r in STATE["releases"] if r["version"] == version), None)
    if not target:
        raise HTTPException(status_code=404, detail="Release version not found")
    if target["status"] == "paused":
        raise HTTPException(status_code=409, detail="Release is paused by administrator")
    STATE["previous_version"] = STATE["active_version"]
    STATE["active_version"] = target["version"]
    target["downloads"] += 1
    for r in STATE["releases"]:
        if r["version"] == target["version"]:
            r["status"] = "active"
        elif r["status"] == "active":
            r["status"] = "published"
    push_audit("Auto-Updater", "release.applied", f"Upgraded to v{target['version']}", "verified")
    return {"ok": True, "active_version": STATE["active_version"], "previous_version": STATE["previous_version"], "checksum": target["checksum"]}


@app.post("/v1/updates/releases/{version}/toggle")
def toggle_release(version: str, _admin: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
    target = next((r for r in STATE["releases"] if r["version"] == version), None)
    if not target:
        raise HTTPException(status_code=404, detail="Release not found")
    target["status"] = "paused" if target["status"] == "published" else "published"
    push_audit("Super Admin", "release.toggled", f"v{version} → {target['status']}", "ok")
    return {"ok": True, "release": target}


@app.post("/v1/updates/rollback")
def rollback_version(_admin: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
    if not STATE.get("previous_version"):
        raise HTTPException(status_code=400, detail="No previous version available")
    old = STATE["active_version"]
    STATE["active_version"], STATE["previous_version"] = STATE["previous_version"], old
    push_audit("Auto-Updater", "release.rollback", f"v{old} → v{STATE['active_version']}", "ok")
    return {"ok": True, "active_version": STATE["active_version"], "previous_version": STATE["previous_version"]}


# ── Admin Dashboard Endpoints ──
@app.get("/v1/admin/overview")
def admin_overview(
    range_key: str = Query(default="30d", alias="range"),
    _admin: dict[str, Any] = Depends(require_admin),
) -> dict[str, Any]:
    series_map = {
        "7d": [
            {"label": "Dec 18", "users": 9800, "projects": 6200, "findings": 3800},
            {"label": "Dec 19", "users": 13600, "projects": 9400, "findings": 5800},
            {"label": "Dec 20", "users": 13400, "projects": 8100, "findings": 5100},
            {"label": "Dec 21", "users": 16800, "projects": 11400, "findings": 7600},
            {"label": "Dec 22", "users": 17000, "projects": 10200, "findings": 6900},
            {"label": "Dec 23", "users": 24800, "projects": 13800, "findings": 9800},
            {"label": "Dec 24", "users": 25200, "projects": 14600, "findings": 10200},
        ],
        "30d": [
            {"label": "Dec 18", "users": 10000, "projects": 6400, "findings": 3900},
            {"label": "Dec 19", "users": 13800, "projects": 9200, "findings": 5700},
            {"label": "Dec 20", "users": 13500, "projects": 8200, "findings": 5000},
            {"label": "Dec 21", "users": 17100, "projects": 11400, "findings": 7700},
            {"label": "Dec 22", "users": 17200, "projects": 10300, "findings": 6900},
            {"label": "Dec 23", "users": 25000, "projects": 14000, "findings": 9900},
            {"label": "Dec 24", "users": 25400, "projects": 14900, "findings": 10400},
        ],
    }
    return {
        "version": STATE["active_version"],
        "previous_version": STATE["previous_version"],
        "engine": "FastAPI 0.115 Core",
        "range": range_key,
        "metrics": {
            "total_users": 24780,
            "users_growth": "+12.5%",
            "active_users": 22410,
            "banned_users": 230 + sum(1 for u in STATE["users"] if u["status"] == "banned") - 1,
            "total_projects": 1250,
            "projects_growth": "+8.3%",
            "running_projects": 980,
            "completed_projects": 270,
            "total_findings": 8420,
            "findings_growth": "+15.7%",
            "critical_findings": 842,
            "high_findings": 1276,
            "token_usage": "98.7M",
            "token_growth": "+21.4%",
            "tokens_in": "71.2M",
            "tokens_out": "27.5M",
            "uptime": "99.98%",
            "uptime_growth": "+0.01%",
        },
        "analytics": series_map.get(range_key, series_map["30d"]),
        "services": [
            {"name": "API Server", "status": "Online", "latency": "18ms"},
            {"name": "Database", "status": "Online", "latency": "9ms"},
            {"name": "Queue Worker", "status": "Online", "latency": "12ms"},
            {"name": "Scheduler", "status": "Online", "latency": "6ms"},
            {"name": "Storage", "status": "Online", "latency": "22ms"},
        ],
        "activities": STATE["activities"][:6],
        "projects": STATE["projects"],
        "users": STATE["users"],
        "audit_logs": STATE["audit_logs"][:50],
        "notifications_count": min(99, 12 + len(STATE["violations"]) - 2),
        "copyright": copyright_status(),
        "releases": STATE["releases"],
        "subscription_plans": STATE.get("subscription_plans", []),
        "subscriptions": STATE.get("subscriptions", []),
    }


# ── Subscription Plans & Purchases (Public plans/purchase, Admin edits) ──
class SubscriptionPurchaseInput(BaseModel):
    user_id: str = Field(min_length=1, max_length=80)
    user_name: str = Field(default="KingEX Operator", max_length=80)
    user_email: str = Field(default="", max_length=120)
    plan_id: Literal["starter", "pro", "enterprise"]
    billing_cycle: Literal["monthly", "yearly"] = "monthly"
    payment_method: str = Field(default="Simulated Checkout", max_length=48)


class SubscriptionPlanPatch(BaseModel):
    monthly_price: Optional[int] = Field(default=None, ge=0)
    yearly_price: Optional[int] = Field(default=None, ge=0)
    enabled: Optional[bool] = None
    badge: Optional[str] = Field(default=None, max_length=32)
    tagline: Optional[str] = Field(default=None, max_length=140)


@app.get("/v1/subscriptions/plans")
def list_subscription_plans() -> dict[str, Any]:
    return {"plans": STATE.get("subscription_plans", [])}


@app.get("/v1/subscriptions/mine")
def get_my_subscription(user: str = Query(default="")) -> dict[str, Any]:
    key = user.strip().lower()
    if not key:
        return {"subscription": None}
    match = next(
        (
            sub for sub in STATE.get("subscriptions", [])
            if sub["status"] == "active" and (sub["user_id"].lower() == key or sub["user_email"].lower() == key)
        ),
        None,
    )
    return {"subscription": match}


@app.post("/v1/subscriptions/purchase")
def purchase_subscription(body: SubscriptionPurchaseInput) -> dict[str, Any]:
    plans = STATE.get("subscription_plans", [])
    plan = next((p for p in plans if p["id"] == body.plan_id), None)
    if not plan:
        raise HTTPException(status_code=404, detail="Subscription plan not found")
    if not plan["enabled"]:
        raise HTTPException(status_code=409, detail="This plan is currently paused by the administrator")
    amount = plan["yearly_price"] if body.billing_cycle == "yearly" else plan["monthly_price"]
    record = {
        "id": f"sub_{secrets.token_hex(4)}",
        "user_id": body.user_id,
        "user_name": body.user_name,
        "user_email": body.user_email,
        "plan_id": plan["id"],
        "plan_name": plan["name"],
        "billing_cycle": body.billing_cycle,
        "amount": amount,
        "currency": "USD",
        "status": "active",
        "payment_method": body.payment_method,
        "reference": f"KEX-SUB-{secrets.token_hex(3).upper()}",
        "created_at": now_iso(),
        "expires_at": datetime.fromtimestamp(
            time.time() + (365 if body.billing_cycle == "yearly" else 30) * 86400, tz=timezone.utc
        ).isoformat(),
    }
    STATE.setdefault("subscriptions", []).insert(0, record)
    plan["subscribers_count"] += 1
    push_audit(body.user_name, "subscription.purchased", f"{plan['name']} ({body.billing_cycle}) • ${amount}", "verified")
    return {"ok": True, "subscription": record}


@app.patch("/v1/subscriptions/plans/{plan_id}")
def patch_subscription_plan(
    plan_id: str,
    body: SubscriptionPlanPatch,
    _admin: dict[str, Any] = Depends(require_admin),
) -> dict[str, Any]:
    plan = next((p for p in STATE.get("subscription_plans", []) if p["id"] == plan_id), None)
    if not plan:
        raise HTTPException(status_code=404, detail="Subscription plan not found")
    plan.update(body.model_dump(exclude_none=True))
    push_audit("Super Admin", "subscription.plan_updated", f"{plan['name']} (${plan['monthly_price']}/mo)", "verified")
    return {"ok": True, "plan": plan}


@app.get("/v1/admin/export")
def export_report(
    format: Literal["json", "csv"] = Query(default="json"),
    _admin: dict[str, Any] = Depends(require_admin),
):
    overview = admin_overview("30d")
    if format == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["Section", "Name", "Value", "Detail"])
        for k, v in overview["metrics"].items():
            writer.writerow(["Metric", k, v, overview["version"]])
        for r in STATE["releases"]:
            writer.writerow(["Release", f"v{r['version']}", r["status"], r["target_versions"]])
        return StreamingResponse(
            iter([buf.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="kingex-admin-report.csv"'},
        )
    return JSONResponse(
        content=overview,
        headers={"Content-Disposition": 'attachment; filename="kingex-admin-report.json"'},
    )
