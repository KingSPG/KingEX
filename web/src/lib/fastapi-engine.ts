import type {
  AdminNotification,
  FastApiActivity,
  FastApiAdminOverview,
  FastApiAdminProject,
  FastApiAdminUser,
  FastApiAuditLog,
  FastApiCopyrightStatus,
  FastApiLicenseKey,
  FastApiRelease,
  FastApiUpdateCheck,
  FastApiUpdateSettings,
  FastApiViolation,
  ReleaseChannel,
  SubscriptionBillingCycle,
  SubscriptionPlan,
  SubscriptionPurchase,
} from "./fastapi-types";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

interface StoredLicenseKey extends FastApiLicenseKey {
  key_hash: string;
}

interface InternalState {
  admin_password_hash: string;
  active_version: string;
  previous_version: string;
  update_settings: FastApiUpdateSettings;
  copyright: {
    owner: string;
    notice: string;
    strict_anti_copy: boolean;
    block_context_menu: boolean;
    block_shortcuts: boolean;
    watermark_enabled: boolean;
    domain_enforcement: boolean;
    allowed_domains: string[];
    manifest_hash: string;
  };
  license_keys: StoredLicenseKey[];
  violations: FastApiViolation[];
  releases: FastApiRelease[];
  users: FastApiAdminUser[];
  projects: FastApiAdminProject[];
  activities: FastApiActivity[];
  audit_logs: FastApiAuditLog[];
  notifications: AdminNotification[];
  subscription_plans: SubscriptionPlan[];
  subscriptions: SubscriptionPurchase[];
}

declare global {
  // eslint-disable-next-line no-var
  var __kingexFastApiState: InternalState | undefined;
  // eslint-disable-next-line no-var
  var __kingexSigningSecret: Buffer | undefined;
}

function getSigningSecret(): Buffer {
  const configured = process.env.KINGEX_SIGNING_SECRET?.trim();
  if (configured) return Buffer.from(configured, "utf8");
  if (!globalThis.__kingexSigningSecret) {
    globalThis.__kingexSigningSecret = crypto.randomBytes(32);
  }
  return globalThis.__kingexSigningSecret;
}

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function signPayload(payload: Record<string, unknown>): string {
  const canonical = JSON.stringify(payload, Object.keys(payload).sort());
  return crypto.createHmac("sha256", getSigningSecret()).update(canonical, "utf8").digest("hex");
}

function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt ?? crypto.randomBytes(16).toString("hex");
  const dk = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${dk}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const idx = storedHash.indexOf(":");
  if (idx <= 0) return false;
  const salt = storedHash.slice(0, idx);
  const expected = Buffer.from(storedHash.slice(idx + 1), "hex");
  const actual = Buffer.from(hashPassword(password, salt).slice(salt.length + 1), "hex");
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function nowIso(): string {
  return new Date().toISOString();
}

export function createAdminToken(subject = "super-admin"): string {
  const payload = {
    sub: subject,
    role: "super_admin",
    exp: Math.floor(Date.now() / 1000) + 8 * 3600,
    jti: crypto.randomBytes(8).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(encoded, "ascii").digest("hex");
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac("sha256", getSigningSecret()).update(encoded, "ascii").digest("hex");
  if (!safeEqualText(sig, expected)) return false;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as { exp?: number };
    return typeof payload.exp === "number" && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function createInitialState(): InternalState {
  return {
    admin_password_hash: "",
    active_version: "1.2.0",
    previous_version: "1.1.4",
    update_settings: {
      auto_update: true,
      channel: "stable",
      verify_hmac: true,
      last_checked: nowIso(),
    },
    copyright: {
      owner: "KingEX Security Platform",
      notice: "© 2026 KingEX. All rights reserved. Unauthorized copying, cloning, or redistribution is prohibited.",
      strict_anti_copy: true,
      block_context_menu: true,
      block_shortcuts: true,
      watermark_enabled: true,
      domain_enforcement: false,
      allowed_domains: ["localhost", "127.0.0.1", "run.app", "kingex.local"],
      manifest_hash: sha256("kingex-v1.2.0-core-manifest"),
    },
    license_keys: [
      {
        id: "lic_root_01",
        label: "KingEX Production Primary",
        key_prefix: "KEX-PROD-9F4A",
        key_hash: sha256("KEX-PROD-9F4A-CORE"),
        domain: "*",
        plan: "Enterprise",
        status: "active",
        created_at: "2026-12-01T08:00:00Z",
        last_verified_at: nowIso(),
      },
      {
        id: "lic_team_02",
        label: "Red Team Lab Cluster",
        key_prefix: "KEX-LABS-3C8E",
        key_hash: sha256("KEX-LABS-3C8E-CORE"),
        domain: "kingex.local",
        plan: "Pro Team",
        status: "active",
        created_at: "2026-12-10T10:30:00Z",
        last_verified_at: nowIso(),
      },
    ],
    violations: [
      {
        id: "vio_01",
        event: "context_menu_blocked",
        detail: "Right-click source inspection attempt blocked",
        path: "/dashboard",
        origin: "kingex.local",
        created_at: "2026-12-24T12:12:00Z",
      },
      {
        id: "vio_02",
        event: "copy_shortcut_blocked",
        detail: "Blocked Ctrl+U / View Source shortcut",
        path: "/function/tasks",
        origin: "kingex.local",
        created_at: "2026-12-24T11:48:00Z",
      },
    ],
    releases: [
      {
        version: "1.2.1",
        channel: "stable",
        target_versions: "1.2.0",
        title: "Copyright Guard & OTA Auto-Delivery Patch",
        notes: "Adds FastAPI HMAC license verification, signed delta update delivery, and Bright Mode polish.",
        rollout_percent: 100,
        force_update: false,
        status: "published",
        checksum: sha256("kingex-release-1.2.1"),
        size_mb: 14.8,
        downloads: 1842,
        published_at: "2026-12-24T10:00:00Z",
        published_by: "Delowar Hossen",
      },
      {
        version: "1.2.0",
        channel: "stable",
        target_versions: "*",
        title: "Bright Mode Theme & Profile Avatars",
        notes: "Introduces default Bright Mode cobalt cyber-neon theme, emoji avatars, and responsive hero showcase.",
        rollout_percent: 100,
        force_update: false,
        status: "active",
        checksum: sha256("kingex-release-1.2.0"),
        size_mb: 16.2,
        downloads: 6420,
        published_at: "2026-12-20T09:00:00Z",
        published_by: "Delowar Hossen",
      },
      {
        version: "1.1.4",
        channel: "stable",
        target_versions: "1.1.x",
        title: "Multi-Agent Scanner Stability Fix",
        notes: "Improves traffic correlation reliability and SQLite archive indexing.",
        rollout_percent: 100,
        force_update: false,
        status: "archived",
        checksum: sha256("kingex-release-1.1.4"),
        size_mb: 13.4,
        downloads: 9215,
        published_at: "2026-12-08T14:20:00Z",
        published_by: "Delowar Hossen",
      },
    ],
    users: [
      {
        id: "u1",
        name: "Delowar Hossen",
        email: "delowarhossenspg@gmail.com",
        role: "Super Admin",
        status: "active",
        plan: "Enterprise",
        avatar: "👑",
        last_active: "Online now",
      },
      {
        id: "u2",
        name: "Sajid Rahman",
        email: "sajid123@example.com",
        role: "Security Engineer",
        status: "active",
        plan: "Pro",
        avatar: "🛡️",
        last_active: "2 min ago",
      },
      {
        id: "u3",
        name: "Nadia Karim",
        email: "nadia@redteam.io",
        role: "Red Team Lead",
        status: "active",
        plan: "Enterprise",
        avatar: "🦅",
        last_active: "8 min ago",
      },
      {
        id: "u4",
        name: "Arif Hossain",
        email: "arif.sec@example.com",
        role: "AppSec Analyst",
        status: "active",
        plan: "Pro",
        avatar: "🥷",
        last_active: "14 min ago",
      },
      {
        id: "u5",
        name: "Maya Lin",
        email: "maya@cloudsec.dev",
        role: "Penetration Tester",
        status: "active",
        plan: "Team",
        avatar: "⚡",
        last_active: "25 min ago",
      },
      {
        id: "u6",
        name: "Tariq Islam",
        email: "tariq@blocked.test",
        role: "Guest",
        status: "banned",
        plan: "Free",
        avatar: "🔐",
        last_active: "3 days ago",
      },
    ],
    projects: [
      { id: "p1", name: "Web Security Audit", tasks: 452, progress: 92, status: "running", color: "emerald" },
      { id: "p2", name: "API Penetration Test", tasks: 387, progress: 78, status: "running", color: "sky" },
      { id: "p3", name: "Cloud Infrastructure Scan", tasks: 320, progress: 67, status: "running", color: "amber" },
      { id: "p4", name: "Internal Network Test", tasks: 280, progress: 54, status: "running", color: "orange" },
      { id: "p5", name: "Mobile App Security", tasks: 241, progress: 41, status: "running", color: "blue" },
    ],
    activities: [
      { id: "a1", tone: "blue", text: "New user registered: sajid123@example.com", time: "2 min ago" },
      { id: "a2", tone: "violet", text: "Project created: Web Security Audit", time: "5 min ago" },
      { id: "a3", tone: "rose", text: "Critical finding detected: SQL Injection", time: "8 min ago" },
      { id: "a4", tone: "amber", text: "Token usage: +10K (API)", time: "12 min ago" },
      { id: "a5", tone: "emerald", text: "System backup completed successfully", time: "15 min ago" },
    ],
    audit_logs: [
      {
        id: "log_01",
        actor: "Delowar Hossen",
        action: "release.publish",
        target: "v1.2.1 (stable)",
        status: "verified",
        at: "2026-12-24T10:00:00Z",
      },
      {
        id: "log_02",
        actor: "FastAPI Guard",
        action: "copyright.verify",
        target: "KEX-PROD-9F4A",
        status: "passed",
        at: "2026-12-24T09:42:00Z",
      },
      {
        id: "log_03",
        actor: "FastAPI Guard",
        action: "copy_shortcut_blocked",
        target: "/function/tasks",
        status: "blocked",
        at: "2026-12-24T09:15:00Z",
      },
    ],
    notifications: [
      {
        id: "notif_01",
        title: "New Yearly Subscription",
        detail: "Sajid Rahman activated Red Team Pro (Yearly • $759).",
        category: "billing",
        severity: "success",
        read: false,
        created_at: "2026-12-24T12:20:00Z",
      },
      {
        id: "notif_02",
        title: "Copyright Shortcut Blocked",
        detail: "Blocked Ctrl+U / View Source attempt on /function/tasks.",
        category: "security",
        severity: "warning",
        read: false,
        created_at: "2026-12-24T11:48:00Z",
      },
      {
        id: "notif_03",
        title: "Signed Release Available",
        detail: "KingEX v1.2.1 (stable) is published with HMAC verification.",
        category: "release",
        severity: "info",
        read: false,
        created_at: "2026-12-24T10:00:00Z",
      },
      {
        id: "notif_04",
        title: "Context Menu Guard Active",
        detail: "Right-click source inspection blocked on /dashboard.",
        category: "security",
        severity: "warning",
        read: false,
        created_at: "2026-12-24T09:12:00Z",
      },
    ],
    subscription_plans: [
      {
        id: "starter",
        name: "Starter Pro",
        tagline: "For independent pentesters starting automated security audits.",
        badge: "Essential",
        monthly_price: 29,
        yearly_price: 279,
        currency: "USD",
        popular: false,
        enabled: true,
        max_targets: "5 Active Targets",
        subscribers_count: 1420,
        features: [
          "Autonomous Recon Agent",
          "Up to 5 Active Targets",
          "HTTP Traffic Correlation",
          "Standard HTML & JSON Reports",
          "Stable OTA Auto-Updates",
        ],
        upcoming_features: [
          "AI Payload Mutator (Coming Soon)",
          "GraphQL Schema Auto-Mapper (Coming Soon)",
          "Telegram & Slack Live Alerts (Coming Soon)",
        ],
      },
      {
        id: "pro",
        name: "Red Team Pro",
        tagline: "Full multi-agent firepower for active security teams & researchers.",
        badge: "Most Popular",
        monthly_price: 79,
        yearly_price: 759,
        currency: "USD",
        popular: true,
        enabled: true,
        max_targets: "Unlimited Targets",
        subscribers_count: 2840,
        features: [
          "Multi-Agent Planner + Workers",
          "Unlimited Active Targets",
          "Repeater & Live Intercept Guard",
          "FastAPI Copyright License Shield",
          "Priority OTA (Stable + Beta)",
        ],
        upcoming_features: [
          "Autonomous Exploit Chaining (Coming Soon)",
          "Zero-Day Pattern Hunter AI v2 (Coming Soon)",
          "Live Team War-Room Sync (Coming Soon)",
          "Desktop & Mobile Real-Time Sync (Coming Soon)",
        ],
      },
      {
        id: "enterprise",
        name: "Enterprise Command",
        tagline: "Custom scale, compliance reporting, and dedicated security licensing.",
        badge: "Command",
        monthly_price: 199,
        yearly_price: 1899,
        currency: "USD",
        popular: false,
        enabled: true,
        max_targets: "Unlimited + Cluster",
        subscribers_count: 312,
        features: [
          "Dedicated Cluster & High Concurrency",
          "Multi-Seat Team RBAC & Audit Logs",
          "Custom FastAPI Domain Licensing",
          "Executive PDF & CSV Reports",
          "Early Canary Auto-Updates",
        ],
        upcoming_features: [
          "Private Self-Hosted LLM Vault (Coming Soon)",
          "SOC2 & ISO-27001 Auto-Mapping (Coming Soon)",
          "Air-Gapped Offline Update Bundles (Coming Soon)",
          "24/7 Incident Response Copilot (Coming Soon)",
        ],
      },
    ],
    subscriptions: [
      {
        id: "sub_01",
        user_id: "u2",
        user_name: "Sajid Rahman",
        user_email: "sajid123@example.com",
        plan_id: "pro",
        plan_name: "Red Team Pro",
        billing_cycle: "yearly",
        amount: 759,
        currency: "USD",
        status: "active",
        payment_method: "Simulated Checkout",
        reference: "KEX-SUB-9A41F2",
        created_at: "2026-12-18T09:15:00Z",
        expires_at: "2027-12-18T09:15:00Z",
      },
      {
        id: "sub_02",
        user_id: "u3",
        user_name: "Nadia Karim",
        user_email: "nadia@redteam.io",
        plan_id: "enterprise",
        plan_name: "Enterprise Command",
        billing_cycle: "monthly",
        amount: 199,
        currency: "USD",
        status: "active",
        payment_method: "Simulated Checkout",
        reference: "KEX-SUB-7C28D4",
        created_at: "2026-12-20T14:40:00Z",
        expires_at: "2027-01-20T14:40:00Z",
      },
      {
        id: "sub_03",
        user_id: "u4",
        user_name: "Arif Hossain",
        user_email: "arif.sec@example.com",
        plan_id: "starter",
        plan_name: "Starter Pro",
        billing_cycle: "monthly",
        amount: 29,
        currency: "USD",
        status: "active",
        payment_method: "Simulated Checkout",
        reference: "KEX-SUB-4E91B7",
        created_at: "2026-12-22T11:05:00Z",
        expires_at: "2027-01-22T11:05:00Z",
      },
    ],
  };
}

const STORE_PATH =
  process.env.KINGEX_STORE_PATH?.trim() || path.join(process.cwd(), ".kingex-data", "kingex-store.json");

function loadStateFromDisk(): InternalState | null {
  try {
    if (!fs.existsSync(STORE_PATH)) return null;
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<InternalState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      update_settings: { ...base.update_settings, ...(parsed.update_settings ?? {}) },
      copyright: { ...base.copyright, ...(parsed.copyright ?? {}) },
      license_keys: Array.isArray(parsed.license_keys) ? parsed.license_keys : base.license_keys,
      violations: Array.isArray(parsed.violations) ? parsed.violations : base.violations,
      releases: Array.isArray(parsed.releases) ? parsed.releases : base.releases,
      users: Array.isArray(parsed.users) ? parsed.users : base.users,
      projects: Array.isArray(parsed.projects) ? parsed.projects : base.projects,
      activities: Array.isArray(parsed.activities) ? parsed.activities : base.activities,
      audit_logs: Array.isArray(parsed.audit_logs) ? parsed.audit_logs : base.audit_logs,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : base.notifications,
      subscription_plans: Array.isArray(parsed.subscription_plans)
        ? parsed.subscription_plans
        : base.subscription_plans,
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : base.subscriptions,
    };
  } catch {
    return null;
  }
}

export function persistState(): void {
  try {
    const s = globalThis.__kingexFastApiState;
    if (!s) return;
    fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(s, null, 2), "utf8");
    fs.renameSync(tmpPath, STORE_PATH);
  } catch {
    // Ignore read-only filesystem errors gracefully
  }
}

export function getState(): InternalState {
  if (!globalThis.__kingexFastApiState) {
    globalThis.__kingexFastApiState = loadStateFromDisk() ?? createInitialState();
    persistState();
  }
  return globalThis.__kingexFastApiState;
}

export function pushAudit(actor: string, action: string, target: string, status = "ok"): void {
  const s = getState();
  s.audit_logs.unshift({
    id: `log_${crypto.randomBytes(4).toString("hex")}`,
    actor,
    action,
    target,
    status,
    at: nowIso(),
  });
  s.audit_logs = s.audit_logs.slice(0, 200);
  s.activities.unshift({
    id: `act_${crypto.randomBytes(4).toString("hex")}`,
    tone: status === "blocked" ? "rose" : status === "verified" || status === "passed" ? "emerald" : "blue",
    text: `${action}: ${target}`,
    time: "just now",
  });
  s.activities = s.activities.slice(0, 40);
  if (action !== "notification.read" && action !== "notification.cleared") {
    const category: AdminNotification["category"] = action.startsWith("subscription")
      ? "billing"
      : action.startsWith("release")
        ? "release"
        : action.startsWith("user")
          ? "user"
          : action.includes("copyright") || action.includes("license") || status === "blocked"
            ? "security"
            : "system";
    const severity: AdminNotification["severity"] =
      status === "blocked" ? "warning" : status === "verified" || status === "passed" ? "success" : "info";
    s.notifications.unshift({
      id: `notif_${crypto.randomBytes(4).toString("hex")}`,
      title: action.replace(".", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      detail: `${actor} — ${target}`,
      category,
      severity,
      read: false,
      created_at: nowIso(),
    });
    s.notifications = s.notifications.slice(0, 100);
  }
  persistState();
}

export function markNotificationRead(id: string): { ok: boolean; unread: number } {
  const s = getState();
  const target = s.notifications.find((n) => n.id === id);
  if (!target) return { ok: false, unread: s.notifications.filter((n) => !n.read).length };
  target.read = true;
  persistState();
  return { ok: true, unread: s.notifications.filter((n) => !n.read).length };
}

export function markAllNotificationsRead(): { ok: boolean; unread: number } {
  const s = getState();
  for (const n of s.notifications) {
    n.read = true;
  }
  persistState();
  return { ok: true, unread: 0 };
}

export function clearReadNotifications(): { ok: boolean; remaining: number; unread: number } {
  const s = getState();
  s.notifications = s.notifications.filter((n) => !n.read);
  persistState();
  return { ok: true, remaining: s.notifications.length, unread: s.notifications.length };
}

export function createAdminProject(input: { name: string; tasks?: number }): FastApiAdminProject {
  const s = getState();
  const colors = ["emerald", "sky", "amber", "orange", "blue"];
  const project: FastApiAdminProject = {
    id: `proj_${crypto.randomBytes(4).toString("hex")}`,
    name: input.name.trim().slice(0, 80),
    tasks: Math.max(1, Math.min(99999, Math.round(input.tasks ?? 12))),
    progress: 10,
    status: "running",
    color: colors[s.projects.length % colors.length] ?? "sky",
  };
  s.projects.unshift(project);
  pushAudit("Super Admin", "project.created", project.name, "verified");
  return project;
}

export function toggleAdminProjectStatus(id: string): FastApiAdminProject | null {
  const s = getState();
  const proj = s.projects.find((p) => p.id === id);
  if (!proj) return null;
  if (proj.status === "completed") {
    proj.status = "running";
    proj.progress = Math.min(90, Math.max(40, proj.progress - 15));
  } else {
    proj.status = "completed";
    proj.progress = 100;
  }
  pushAudit("Super Admin", "project.status_updated", `${proj.name} → ${proj.status}`, "verified");
  return proj;
}

export function deleteAdminProject(id: string): boolean {
  const s = getState();
  const idx = s.projects.findIndex((p) => p.id === id);
  if (idx < 0) return false;
  const [removed] = s.projects.splice(idx, 1);
  pushAudit("Super Admin", "project.deleted", removed.name, "ok");
  return true;
}

export function getAdminAuthStatus(): { mode: "env" | "claim" | "password"; initialized: boolean } {
  const envKey = process.env.KINGEX_ADMIN_KEY?.trim();
  const s = getState();
  if (envKey) return { mode: "env", initialized: true };
  if (!s.admin_password_hash) return { mode: "claim", initialized: false };
  return { mode: "password", initialized: true };
}

export function claimAdminPassword(password: string): { token?: string; error?: string; status?: number } {
  if (process.env.KINGEX_ADMIN_KEY?.trim()) {
    return { error: "Admin key is managed via KINGEX_ADMIN_KEY environment variable.", status: 403 };
  }
  const s = getState();
  if (s.admin_password_hash) {
    return { error: "Admin password is already claimed. Please sign in.", status: 409 };
  }
  if (password.length < 6) {
    return { error: "Admin password must be at least 6 characters.", status: 400 };
  }
  s.admin_password_hash = hashPassword(password);
  pushAudit("Super Admin", "admin.claim", "Initial FastAPI admin password set", "verified");
  return { token: createAdminToken() };
}

export function loginAdmin(password: string): { token?: string; error?: string; status?: number } {
  const envKey = process.env.KINGEX_ADMIN_KEY?.trim();
  if (envKey) {
    if (!safeEqualText(password, envKey)) return { error: "Invalid admin key.", status: 401 };
    return { token: createAdminToken() };
  }
  const s = getState();
  if (!s.admin_password_hash) {
    return { error: "Claim your initial admin password first.", status: 403 };
  }
  if (!verifyPassword(password, s.admin_password_hash)) {
    return { error: "Invalid admin password.", status: 401 };
  }
  return { token: createAdminToken() };
}

export function getCopyrightStatus(): FastApiCopyrightStatus {
  const s = getState();
  const p = s.copyright;
  const payload = {
    protected: true,
    engine: "fastapi-hmac-sha256",
    owner: p.owner,
    version: s.active_version,
    manifest_hash: p.manifest_hash,
    strict_anti_copy: p.strict_anti_copy,
    block_context_menu: p.block_context_menu,
    block_shortcuts: p.block_shortcuts,
    watermark_enabled: p.watermark_enabled,
    domain_enforcement: p.domain_enforcement,
    allowed_domains: p.allowed_domains,
    notice: p.notice,
    active_licenses: s.license_keys.filter((k) => k.status === "active").length,
    blocked_events: s.violations.length,
  };
  return { ...payload, signature: signPayload(payload) };
}

export function verifyLicenseKey(
  rawKey: string,
  origin = "",
): {
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
} {
  const s = getState();
  const digest = sha256(rawKey.trim());
  const matched = s.license_keys.find((k) => k.status === "active" && safeEqualText(k.key_hash, digest));
  if (!matched) {
    pushAudit("License Guard", "copyright.verify_failed", `${rawKey.slice(0, 10)}…`, "blocked");
    return { ok: false, status: 403, data: { detail: "Invalid or revoked license key." } };
  }
  if (s.copyright.domain_enforcement && matched.domain !== "*" && origin && !origin.includes(matched.domain)) {
    pushAudit("License Guard", "copyright.domain_mismatch", origin, "blocked");
    return { ok: false, status: 403, data: { detail: "Origin not permitted for this license key." } };
  }
  matched.last_verified_at = nowIso();
  pushAudit("License Guard", "copyright.verified", matched.key_prefix, "verified");
  const result = {
    valid: true,
    license_id: matched.id,
    label: matched.label,
    plan: matched.plan,
    domain: matched.domain,
    verified_at: matched.last_verified_at,
  };
  return { ok: true, status: 200, data: { ...result, signature: signPayload(result) } };
}

export function issueLicenseKey(input: {
  label: string;
  domain: string;
  plan: "Starter" | "Pro Team" | "Enterprise";
}): { license: FastApiLicenseKey; raw_key_once: string } {
  const rawKey = `KEX-${crypto.randomBytes(2).toString("hex").toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const rec: StoredLicenseKey = {
    id: `lic_${crypto.randomBytes(4).toString("hex")}`,
    label: input.label.trim().slice(0, 80),
    key_prefix: rawKey.slice(0, 13),
    key_hash: sha256(rawKey),
    domain: (input.domain || "*").trim().slice(0, 120),
    plan: input.plan,
    status: "active",
    created_at: nowIso(),
    last_verified_at: null,
  };
  const s = getState();
  s.license_keys.unshift(rec);
  pushAudit("Super Admin", "license.issued", `${rec.label} (${rec.key_prefix})`, "verified");
  const { key_hash: _ignored, ...publicKey } = rec;
  return { license: publicKey, raw_key_once: rawKey };
}

export function listPublicLicenseKeys(): { keys: FastApiLicenseKey[]; violations: FastApiViolation[] } {
  const s = getState();
  return {
    keys: s.license_keys.map(({ key_hash: _ignored, ...rest }) => rest),
    violations: s.violations.slice(0, 30),
  };
}

export function revokeLicenseKey(id: string): boolean {
  const s = getState();
  const target = s.license_keys.find((k) => k.id === id);
  if (!target) return false;
  target.status = "revoked";
  pushAudit("Super Admin", "license.revoked", target.key_prefix, "blocked");
  return true;
}

export function logCopyrightViolation(input: {
  event: string;
  detail?: string;
  path?: string;
  origin?: string;
}): FastApiViolation {
  const s = getState();
  const entry: FastApiViolation = {
    id: `vio_${crypto.randomBytes(4).toString("hex")}`,
    event: input.event.slice(0, 80),
    detail: (input.detail && input.detail.length > 0 ? input.detail : "Protected interaction blocked").slice(0, 240),
    path: (input.path && input.path.length > 0 ? input.path : "/").slice(0, 200),
    origin: (input.origin ?? "").slice(0, 200),
    created_at: nowIso(),
  };
  s.violations.unshift(entry);
  s.violations = s.violations.slice(0, 100);
  persistState();
  return entry;
}

function parseSemver(ver: string): [number, number, number] {
  const core = ver.replace(/^v/, "").split("-", 1)[0];
  const nums = core
    .split(".")
    .slice(0, 3)
    .map((part) => (Number.isFinite(Number(part)) ? Number(part) : 0));
  return [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0];
}

function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

export function getLatestUpdate(currentVersion?: string, channel?: string): FastApiUpdateCheck {
  const s = getState();
  const cur = currentVersion && currentVersion.length > 0 ? currentVersion : s.active_version;
  const chan = (
    channel === "beta" || channel === "canary" || channel === "stable" ? channel : s.update_settings.channel
  ) as ReleaseChannel;
  const eligible = s.releases
    .filter((r) => {
      if (r.status !== "published" && r.status !== "active") return false;
      if (chan === "canary") return true;
      if (chan === "beta") return r.channel === "stable" || r.channel === "beta";
      return r.channel === "stable";
    })
    .sort((a, b) => compareSemver(b.version, a.version));
  const latest = eligible[0] ?? null;
  const hasUpdate = Boolean(latest && compareSemver(latest.version, cur) > 0);
  const checkedAt = nowIso();
  s.update_settings.last_checked = checkedAt;
  return {
    current: cur,
    previous: s.previous_version,
    channel: chan,
    settings: s.update_settings,
    has_update: hasUpdate,
    latest,
    engine: "fastapi-ota-v1",
    checked_at: checkedAt,
    signature: signPayload({
      current: cur,
      latest: latest?.version ?? cur,
      has_update: hasUpdate,
    }),
  };
}

export function pushNewRelease(input: {
  version: string;
  channel: ReleaseChannel;
  target_versions: string;
  title: string;
  notes: string;
  rollout_percent: number;
  force_update: boolean;
}): { release?: FastApiRelease; error?: string; status?: number; signature?: string } {
  const s = getState();
  const ver = input.version.trim().replace(/^v/, "");
  if (!/^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/.test(ver)) {
    return { error: "Version must use semantic format (e.g. 1.2.2).", status: 400 };
  }
  if (s.releases.some((r) => r.version === ver)) {
    return { error: `Version v${ver} already exists.`, status: 409 };
  }
  const release: FastApiRelease = {
    version: ver,
    channel: input.channel,
    target_versions: input.target_versions.trim() || "*",
    title: input.title.trim().slice(0, 120),
    notes: input.notes.trim().slice(0, 800),
    rollout_percent: Math.min(100, Math.max(1, Math.round(input.rollout_percent || 100))),
    force_update: Boolean(input.force_update),
    status: "published",
    checksum: sha256(`${ver}:${input.channel}:${input.title}:${nowIso()}`),
    size_mb: Number((11.4 + (input.notes.length % 7) * 0.85).toFixed(1)),
    downloads: 0,
    published_at: nowIso(),
    published_by: "Delowar Hossen",
  };
  s.releases.unshift(release);
  pushAudit("Super Admin", "release.pushed", `v${ver} → ${release.target_versions} (${release.channel})`, "verified");
  return { release, signature: signPayload(release as unknown as Record<string, unknown>) };
}

export function applyRelease(version: string): {
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
} {
  const s = getState();
  const target = s.releases.find((r) => r.version === version.replace(/^v/, ""));
  if (!target) return { ok: false, status: 404, data: { detail: "Release version not found." } };
  if (target.status === "paused") {
    return { ok: false, status: 409, data: { detail: "This release is paused by administrator." } };
  }
  s.previous_version = s.active_version;
  s.active_version = target.version;
  target.downloads += 1;
  s.copyright.manifest_hash = sha256(`kingex-v${target.version}-core-manifest`);
  for (const r of s.releases) {
    if (r.version === target.version) r.status = "active";
    else if (r.status === "active") r.status = "published";
  }
  pushAudit("Auto-Updater", "release.applied", `Upgraded to v${target.version}`, "verified");
  return {
    ok: true,
    status: 200,
    data: {
      ok: true,
      active_version: s.active_version,
      previous_version: s.previous_version,
      checksum: target.checksum,
    },
  };
}

export function toggleReleaseStatus(version: string): FastApiRelease | null {
  const s = getState();
  const target = s.releases.find((r) => r.version === version.replace(/^v/, ""));
  if (!target) return null;
  if (target.status === "active") return target;
  target.status = target.status === "paused" ? "published" : "paused";
  pushAudit("Super Admin", "release.toggled", `v${target.version} → ${target.status}`, "ok");
  return target;
}

export function rollbackRelease(): { ok: boolean; active_version: string; previous_version: string } {
  const s = getState();
  const current = s.active_version;
  s.active_version = s.previous_version || "1.2.0";
  s.previous_version = current;
  s.copyright.manifest_hash = sha256(`kingex-v${s.active_version}-core-manifest`);
  for (const r of s.releases) {
    if (r.version === s.active_version) r.status = "active";
    else if (r.status === "active") r.status = "published";
  }
  pushAudit("Auto-Updater", "release.rollback", `v${current} → v${s.active_version}`, "ok");
  return { ok: true, active_version: s.active_version, previous_version: s.previous_version };
}

export function toggleUserBan(userId: string): FastApiAdminUser | null {
  const s = getState();
  const user = s.users.find((u) => u.id === userId);
  if (!user || user.role === "Super Admin") return null;
  user.status = user.status === "banned" ? "active" : "banned";
  pushAudit(
    "Super Admin",
    user.status === "banned" ? "user.banned" : "user.unbanned",
    user.email,
    user.status === "banned" ? "blocked" : "verified",
  );
  return user;
}

export function getSubscriptionPlans(): SubscriptionPlan[] {
  return getState().subscription_plans;
}

export function getUserActiveSubscription(userKey: string): SubscriptionPurchase | null {
  const normalized = userKey.trim().toLowerCase();
  if (!normalized) return null;
  return (
    getState().subscriptions.find(
      (sub) =>
        sub.status === "active" &&
        (sub.user_id.toLowerCase() === normalized || sub.user_email.toLowerCase() === normalized),
    ) ?? null
  );
}

export function updateSubscriptionPlan(
  planId: string,
  patch: {
    monthly_price?: number;
    yearly_price?: number;
    enabled?: boolean;
    badge?: string;
    tagline?: string;
  },
): SubscriptionPlan | null {
  const s = getState();
  const plan = s.subscription_plans.find((p) => p.id === planId);
  if (!plan) return null;
  if (typeof patch.monthly_price === "number" && Number.isFinite(patch.monthly_price) && patch.monthly_price >= 0) {
    plan.monthly_price = Math.round(patch.monthly_price);
  }
  if (typeof patch.yearly_price === "number" && Number.isFinite(patch.yearly_price) && patch.yearly_price >= 0) {
    plan.yearly_price = Math.round(patch.yearly_price);
  }
  if (typeof patch.enabled === "boolean") {
    plan.enabled = patch.enabled;
  }
  if (typeof patch.badge === "string" && patch.badge.trim()) {
    plan.badge = patch.badge.trim().slice(0, 32);
  }
  if (typeof patch.tagline === "string" && patch.tagline.trim()) {
    plan.tagline = patch.tagline.trim().slice(0, 140);
  }
  pushAudit(
    "Super Admin",
    "subscription.plan_updated",
    `${plan.name} ($${plan.monthly_price}/mo • $${plan.yearly_price}/yr)`,
    "verified",
  );
  return plan;
}

export function purchaseSubscription(input: {
  user_id: string;
  user_name: string;
  user_email: string;
  plan_id: string;
  billing_cycle: SubscriptionBillingCycle;
  payment_method?: string;
}): { subscription?: SubscriptionPurchase; error?: string; status?: number } {
  const s = getState();
  const plan = s.subscription_plans.find((p) => p.id === input.plan_id);
  if (!plan) return { error: "Selected subscription plan was not found.", status: 404 };
  if (!plan.enabled) return { error: "This subscription plan is currently paused by the administrator.", status: 409 };

  const cycle: SubscriptionBillingCycle = input.billing_cycle === "yearly" ? "yearly" : "monthly";
  const amount = cycle === "yearly" ? plan.yearly_price : plan.monthly_price;
  const created = new Date();
  const expires = new Date(created);
  expires.setDate(expires.getDate() + (cycle === "yearly" ? 365 : 30));

  for (const existing of s.subscriptions) {
    if (
      existing.status === "active" &&
      (existing.user_id === input.user_id ||
        (input.user_email && existing.user_email.toLowerCase() === input.user_email.toLowerCase()))
    ) {
      existing.status = "cancelled";
    }
  }

  const purchase: SubscriptionPurchase = {
    id: `sub_${crypto.randomBytes(4).toString("hex")}`,
    user_id: input.user_id.slice(0, 80),
    user_name: input.user_name.trim().slice(0, 80) || "KingEX Operator",
    user_email: input.user_email.trim().slice(0, 120),
    plan_id: plan.id,
    plan_name: plan.name,
    billing_cycle: cycle,
    amount,
    currency: "USD",
    status: "active",
    payment_method: (input.payment_method ?? "Simulated Checkout").trim().slice(0, 48),
    reference: `KEX-SUB-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    created_at: created.toISOString(),
    expires_at: expires.toISOString(),
  };

  s.subscriptions.unshift(purchase);
  s.subscriptions = s.subscriptions.slice(0, 200);
  plan.subscribers_count += 1;

  const existingUser = s.users.find((u) => u.email.toLowerCase() === purchase.user_email.toLowerCase());
  if (existingUser) {
    existingUser.plan = plan.name;
  }

  pushAudit(purchase.user_name, "subscription.purchased", `${plan.name} (${cycle}) • $${amount}`, "verified");
  return { subscription: purchase };
}

export function getAdminOverview(rangeKey = "30d"): FastApiAdminOverview {
  const s = getState();
  const seriesByRange: Record<string, FastApiAdminOverview["analytics"]> = {
    "7d": [
      { label: "Dec 18", users: 9800, projects: 6200, findings: 3800, traffic: 7400 },
      { label: "Dec 19", users: 13600, projects: 9400, findings: 5800, traffic: 11200 },
      { label: "Dec 20", users: 13400, projects: 8100, findings: 5100, traffic: 9800 },
      { label: "Dec 21", users: 16800, projects: 11400, findings: 7600, traffic: 13400 },
      { label: "Dec 22", users: 17000, projects: 10200, findings: 6900, traffic: 14100 },
      { label: "Dec 23", users: 24800, projects: 13800, findings: 9800, traffic: 19600 },
      { label: "Dec 24", users: 25200, projects: 14600, findings: 10200, traffic: 21400 },
    ],
    "30d": [
      { label: "Dec 18", users: 10000, projects: 6400, findings: 3900, traffic: 8200 },
      { label: "Dec 19", users: 13800, projects: 9200, findings: 5700, traffic: 12000 },
      { label: "Dec 20", users: 13500, projects: 8200, findings: 5000, traffic: 10900 },
      { label: "Dec 21", users: 17100, projects: 11400, findings: 7700, traffic: 14600 },
      { label: "Dec 22", users: 17200, projects: 10300, findings: 6900, traffic: 15800 },
      { label: "Dec 23", users: 25000, projects: 14000, findings: 9900, traffic: 20500 },
      { label: "Dec 24", users: 25400, projects: 14900, findings: 10400, traffic: 22900 },
    ],
    "90d": [
      { label: "Oct", users: 12400, projects: 7800, findings: 4400, traffic: 10400 },
      { label: "Nov W1", users: 14900, projects: 9100, findings: 5200, traffic: 12800 },
      { label: "Nov W3", users: 17600, projects: 10900, findings: 6800, traffic: 15900 },
      { label: "Dec W1", users: 19800, projects: 12100, findings: 7900, traffic: 17600 },
      { label: "Dec W2", users: 22100, projects: 13200, findings: 9100, traffic: 19900 },
      { label: "Dec W3", users: 24780, projects: 14900, findings: 10400, traffic: 22900 },
    ],
    "1y": [
      { label: "Q1", users: 7200, projects: 4100, findings: 2400, traffic: 5800 },
      { label: "Q2", users: 11800, projects: 6900, findings: 4200, traffic: 9400 },
      { label: "Q3", users: 18400, projects: 10800, findings: 6900, traffic: 16200 },
      { label: "Q4", users: 24780, projects: 14900, findings: 10400, traffic: 22900 },
    ],
  };

  const activeUsers = s.users.filter((u) => u.status === "active").length;
  const bannedUsers = s.users.filter((u) => u.status === "banned").length;
  const runningProjects = s.projects.filter((p) => p.status !== "completed").length;
  const completedProjects = s.projects.filter((p) => p.status === "completed").length;
  const activeSubs = s.subscriptions.filter((sub) => sub.status === "active");
  const estimatedMrr = activeSubs.reduce(
    (sum, sub) => sum + (sub.billing_cycle === "yearly" ? Math.round(sub.amount / 12) : sub.amount),
    0,
  );
  const totalTasks = s.projects.reduce((sum, p) => sum + p.tasks, 0);
  const unreadNotifications = s.notifications.filter((n) => !n.read).length;
  const activeLicenses = s.license_keys.filter((k) => k.status === "active").length;
  const criticalCount = s.notifications.filter((n) => n.severity === "critical" || n.severity === "warning").length;
  const totalDownloads = s.releases.reduce((sum, r) => sum + r.downloads, 0);

  return {
    version: s.active_version,
    previous_version: s.previous_version,
    engine: process.env.FASTAPI_SERVICE_URL ? "FastAPI Core (Proxied)" : "FastAPI Core (Persisted)",
    proxy_mode: process.env.FASTAPI_SERVICE_URL ? "fastapi-live" : "fastapi-embedded",
    range: rangeKey,
    metrics: {
      total_users: s.users.length,
      users_growth: `${activeUsers} active`,
      active_users: activeUsers,
      banned_users: bannedUsers,
      total_projects: s.projects.length,
      projects_growth: `${totalTasks.toLocaleString()} tasks`,
      running_projects: runningProjects,
      completed_projects: completedProjects,
      total_findings: s.violations.length + s.audit_logs.length,
      findings_growth: `${criticalCount} alerts`,
      critical_findings: s.violations.length,
      high_findings: s.audit_logs.length,
      token_usage: `${totalDownloads.toLocaleString()} DL`,
      token_growth: `${s.releases.length} builds`,
      tokens_in: `${activeSubs.length} subs`,
      tokens_out: `$${estimatedMrr}/mo`,
      uptime: "99.98%",
      uptime_growth: "Live disk store",
      active_subscriptions: activeSubs.length,
      estimated_mrr: estimatedMrr,
      blocked_events: s.violations.length,
      active_licenses: activeLicenses,
      total_releases: s.releases.length,
    },
    analytics: seriesByRange[rangeKey] ?? seriesByRange["30d"],
    services: [
      { name: "FastAPI Core", status: "Online", latency: "14ms" },
      { name: "Disk Persistence", status: "Online", latency: "2ms" },
      { name: "Copyright Guard", status: "Online", latency: "6ms" },
      { name: "OTA Updater", status: "Online", latency: "9ms" },
      { name: "Billing Engine", status: "Online", latency: "11ms" },
    ],
    activities: s.activities.slice(0, 10),
    projects: s.projects,
    users: s.users,
    audit_logs: s.audit_logs.slice(0, 50),
    notifications: s.notifications.slice(0, 60),
    notifications_count: unreadNotifications,
    synced_at: nowIso(),
    copyright: getCopyrightStatus(),
    releases: s.releases,
    subscription_plans: s.subscription_plans,
    subscriptions: s.subscriptions.slice(0, 100),
    auth_status: getAdminAuthStatus(),
  };
}

export function buildCsvReport(rangeKey = "30d"): string {
  const overview = getAdminOverview(rangeKey);
  const esc = (v: unknown) => {
    const raw = String(v ?? "");
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const rows: string[] = ["Section,Name,Value,Detail"];
  for (const [k, v] of Object.entries(overview.metrics)) {
    rows.push([esc("Metric"), esc(k), esc(v), esc(`v${overview.version}`)].join(","));
  }
  for (const r of overview.releases) {
    rows.push(
      [esc("Release"), esc(`v${r.version}`), esc(r.status), esc(`${r.channel} -> ${r.target_versions}`)].join(","),
    );
  }
  for (const l of overview.audit_logs) {
    rows.push([esc("Audit"), esc(l.action), esc(l.status), esc(`${l.actor}: ${l.target}`)].join(","));
  }
  return rows.join("\n");
}
