import { type NextRequest, NextResponse } from "next/server";

import {
  applyRelease,
  buildCsvReport,
  claimAdminPassword,
  clearReadNotifications,
  createAdminProject,
  deleteAdminProject,
  getAdminAuthStatus,
  getAdminOverview,
  getCopyrightStatus,
  getLatestUpdate,
  getState,
  getSubscriptionPlans,
  getUserActiveSubscription,
  issueLicenseKey,
  listPublicLicenseKeys,
  logCopyrightViolation,
  loginAdmin,
  markAllNotificationsRead,
  markNotificationRead,
  persistState,
  purchaseSubscription,
  pushAudit,
  pushNewRelease,
  revokeLicenseKey,
  rollbackRelease,
  toggleAdminProjectStatus,
  toggleReleaseStatus,
  toggleUserBan,
  updateSubscriptionPlan,
  verifyAdminToken,
  verifyLicenseKey,
} from "@/lib/fastapi-engine";
import type { ReleaseChannel, SubscriptionBillingCycle } from "@/lib/fastapi-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function withHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-KingEX-Copyright", "KingEX 2026 - Protected by FastAPI Core");
  res.headers.set("Cache-Control", "no-store");
  return res;
}

function getBearer(req: NextRequest): string | null {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return null;
  return header.slice(7).trim() || null;
}

function requireAdmin(req: NextRequest): NextResponse | null {
  if (!verifyAdminToken(getBearer(req))) {
    return withHeaders(
      NextResponse.json(
        { detail: "Admin authentication required. Please sign in to the Admin Panel." },
        { status: 401 },
      ),
    );
  }
  return null;
}

async function tryProxyToExternalFastApi(req: NextRequest, segments: string[]): Promise<NextResponse | null> {
  const baseRaw = process.env.FASTAPI_SERVICE_URL?.trim();
  if (!baseRaw) return null;
  try {
    const base = new URL(baseRaw);
    if (base.protocol !== "http:" && base.protocol !== "https:") return null;
    const allowedPath = segments.map((s) => encodeURIComponent(s)).join("/");
    const targetUrl = new URL(`/v1/${allowedPath}${req.nextUrl.search}`, base);
    const headers = new Headers();
    const auth = req.headers.get("authorization");
    if (auth) headers.set("authorization", auth);
    const ct = req.headers.get("content-type");
    if (ct) headers.set("content-type", ct);
    const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.text();
    const upstream = await fetch(targetUrl, { method: req.method, headers, body, signal: AbortSignal.timeout(4500) });
    const text = await upstream.text();
    const out = new NextResponse(text, {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
    });
    return withHeaders(out);
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const route = path.join("/");

  const proxied = await tryProxyToExternalFastApi(req, path);
  if (proxied) return proxied;

  if (route === "admin/auth/status") {
    return withHeaders(NextResponse.json(getAdminAuthStatus()));
  }

  if (route === "admin/overview") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const range = req.nextUrl.searchParams.get("range") ?? "30d";
    return withHeaders(NextResponse.json(getAdminOverview(range)));
  }

  if (route === "admin/export") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const format = req.nextUrl.searchParams.get("format") ?? "json";
    const range = req.nextUrl.searchParams.get("range") ?? "30d";
    if (format === "csv") {
      const csv = buildCsvReport(range);
      return withHeaders(
        new NextResponse(csv, {
          status: 200,
          headers: {
            "content-type": "text/csv; charset=utf-8",
            "content-disposition": 'attachment; filename="kingex-admin-report.csv"',
          },
        }),
      );
    }
    return withHeaders(
      new NextResponse(JSON.stringify(getAdminOverview(range), null, 2), {
        status: 200,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "content-disposition": 'attachment; filename="kingex-admin-report.json"',
        },
      }),
    );
  }

  if (route === "copyright/status") {
    return withHeaders(NextResponse.json(getCopyrightStatus()));
  }

  if (route === "copyright/keys") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    return withHeaders(NextResponse.json(listPublicLicenseKeys()));
  }

  if (route === "updates/latest") {
    const current = req.nextUrl.searchParams.get("current_version") ?? undefined;
    const channel = req.nextUrl.searchParams.get("channel") ?? undefined;
    return withHeaders(NextResponse.json(getLatestUpdate(current, channel)));
  }

  if (route === "updates/releases") {
    const s = getState();
    return withHeaders(
      NextResponse.json({
        active_version: s.active_version,
        previous_version: s.previous_version,
        releases: s.releases,
        settings: s.update_settings,
      }),
    );
  }

  if (route === "subscriptions/plans") {
    return withHeaders(NextResponse.json({ plans: getSubscriptionPlans() }));
  }

  if (route === "subscriptions/mine") {
    const userKey = req.nextUrl.searchParams.get("user") ?? "";
    return withHeaders(NextResponse.json({ subscription: getUserActiveSubscription(userKey) }));
  }

  if (route === "subscriptions/all") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    return withHeaders(
      NextResponse.json({
        plans: getSubscriptionPlans(),
        subscriptions: getState().subscriptions,
      }),
    );
  }

  return withHeaders(NextResponse.json({ detail: "FastAPI endpoint not found." }, { status: 404 }));
}

export async function POST(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const route = path.join("/");

  const proxied = await tryProxyToExternalFastApi(req, path);
  if (proxied) return proxied;

  let body: Record<string, unknown> = {};
  try {
    const raw = await req.text();
    body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    return withHeaders(NextResponse.json({ detail: "Invalid JSON payload." }, { status: 400 }));
  }

  if (route === "admin/auth/claim") {
    const res = claimAdminPassword(String(body.password ?? ""));
    if (res.error) return withHeaders(NextResponse.json({ detail: res.error }, { status: res.status ?? 400 }));
    return withHeaders(NextResponse.json({ token: res.token, role: "super_admin" }));
  }

  if (route === "admin/auth/login") {
    const res = loginAdmin(String(body.password ?? ""));
    if (res.error) return withHeaders(NextResponse.json({ detail: res.error }, { status: res.status ?? 401 }));
    return withHeaders(NextResponse.json({ token: res.token, role: "super_admin" }));
  }

  if (route === "copyright/verify") {
    const key = String(body.license_key ?? "");
    if (key.trim().length < 4) {
      return withHeaders(NextResponse.json({ detail: "Please enter a valid license key." }, { status: 400 }));
    }
    const result = verifyLicenseKey(key, String(body.origin ?? ""));
    return withHeaders(NextResponse.json(result.data, { status: result.status }));
  }

  if (route === "copyright/violations") {
    const entry = logCopyrightViolation({
      event: String(body.event ?? "copy_attempt"),
      detail: typeof body.detail === "string" ? body.detail : undefined,
      path: typeof body.path === "string" ? body.path : undefined,
      origin: typeof body.origin === "string" ? body.origin : undefined,
    });
    return withHeaders(NextResponse.json({ logged: true, id: entry.id }));
  }

  if (route === "updates/apply") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const version = req.nextUrl.searchParams.get("version") ?? String(body.version ?? "");
    const res = applyRelease(version);
    return withHeaders(NextResponse.json(res.data, { status: res.status }));
  }

  if (route === "updates/rollback") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    return withHeaders(NextResponse.json(rollbackRelease()));
  }

  // Protected admin mutations
  if (route === "updates/push") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const channel: ReleaseChannel = body.channel === "beta" || body.channel === "canary" ? body.channel : "stable";
    const res = pushNewRelease({
      version: String(body.version ?? ""),
      channel,
      target_versions: String(body.target_versions ?? "*"),
      title: String(body.title ?? ""),
      notes: String(body.notes ?? ""),
      rollout_percent: Number(body.rollout_percent ?? 100),
      force_update: Boolean(body.force_update),
    });
    if (res.error) return withHeaders(NextResponse.json({ detail: res.error }, { status: res.status ?? 400 }));
    return withHeaders(NextResponse.json({ ok: true, release: res.release, signature: res.signature }));
  }

  if (path[0] === "updates" && path[1] === "releases" && path[3] === "toggle" && path[2]) {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const updated = toggleReleaseStatus(decodeURIComponent(path[2]));
    if (!updated) return withHeaders(NextResponse.json({ detail: "Release not found." }, { status: 404 }));
    return withHeaders(NextResponse.json({ ok: true, release: updated }));
  }

  if (route === "copyright/keys") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const label = String(body.label ?? "").trim();
    if (label.length < 2) {
      return withHeaders(NextResponse.json({ detail: "License label is required." }, { status: 400 }));
    }
    const plan = body.plan === "Starter" || body.plan === "Enterprise" ? body.plan : "Pro Team";
    return withHeaders(NextResponse.json(issueLicenseKey({ label, domain: String(body.domain ?? "*"), plan })));
  }

  if (route === "subscriptions/purchase") {
    const billingCycle: SubscriptionBillingCycle = body.billing_cycle === "yearly" ? "yearly" : "monthly";
    const userId = String(body.user_id ?? "").trim();
    const userEmail = String(body.user_email ?? "").trim();
    const planId = String(body.plan_id ?? "").trim();
    if (!planId || (!userId && !userEmail)) {
      return withHeaders(
        NextResponse.json({ detail: "Plan selection and account identity are required." }, { status: 400 }),
      );
    }
    const res = purchaseSubscription({
      user_id: userId || userEmail,
      user_name: String(body.user_name ?? "KingEX Operator"),
      user_email: userEmail,
      plan_id: planId,
      billing_cycle: billingCycle,
      payment_method: typeof body.payment_method === "string" ? body.payment_method : undefined,
    });
    if (res.error) {
      return withHeaders(NextResponse.json({ detail: res.error }, { status: res.status ?? 400 }));
    }
    return withHeaders(NextResponse.json({ ok: true, subscription: res.subscription }));
  }

  if (path[0] === "admin" && path[1] === "users" && path[3] === "toggle-ban" && path[2]) {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const user = toggleUserBan(path[2]);
    if (!user)
      return withHeaders(NextResponse.json({ detail: "User not found or cannot be banned." }, { status: 404 }));
    return withHeaders(NextResponse.json({ ok: true, user }));
  }

  if (route === "admin/notifications/read-all") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    return withHeaders(NextResponse.json(markAllNotificationsRead()));
  }

  if (path[0] === "admin" && path[1] === "notifications" && path[3] === "read" && path[2]) {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const res = markNotificationRead(decodeURIComponent(path[2]));
    return withHeaders(NextResponse.json(res, { status: res.ok ? 200 : 404 }));
  }

  if (route === "admin/notifications/clear-read") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    return withHeaders(NextResponse.json(clearReadNotifications()));
  }

  if (route === "admin/projects") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const name = String(body.name ?? "").trim();
    if (name.length < 2) {
      return withHeaders(NextResponse.json({ detail: "Project name must be at least 2 characters." }, { status: 400 }));
    }
    const project = createAdminProject({
      name,
      tasks: typeof body.tasks === "number" ? body.tasks : Number(body.tasks ?? 12),
    });
    return withHeaders(NextResponse.json({ ok: true, project }));
  }

  if (path[0] === "admin" && path[1] === "projects" && path[3] === "toggle" && path[2]) {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const project = toggleAdminProjectStatus(decodeURIComponent(path[2]));
    if (!project) return withHeaders(NextResponse.json({ detail: "Project not found." }, { status: 404 }));
    return withHeaders(NextResponse.json({ ok: true, project }));
  }

  return withHeaders(NextResponse.json({ detail: "FastAPI endpoint not found." }, { status: 404 }));
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const route = path.join("/");

  const proxied = await tryProxyToExternalFastApi(req, path);
  if (proxied) return proxied;

  let body: Record<string, unknown> = {};
  try {
    const raw = await req.text();
    body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    return withHeaders(NextResponse.json({ detail: "Invalid JSON payload." }, { status: 400 }));
  }

  if (route === "updates/settings") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const s = getState();
    if (typeof body.auto_update === "boolean") s.update_settings.auto_update = body.auto_update;
    if (body.channel === "stable" || body.channel === "beta" || body.channel === "canary") {
      s.update_settings.channel = body.channel;
    }
    if (typeof body.verify_hmac === "boolean") s.update_settings.verify_hmac = body.verify_hmac;
    s.update_settings.last_checked = new Date().toISOString();
    pushAudit(
      "Super Admin",
      "updates.settings_updated",
      `auto=${s.update_settings.auto_update} (${s.update_settings.channel})`,
      "ok",
    );
    persistState();
    return withHeaders(NextResponse.json(s.update_settings));
  }

  if (route === "copyright/policy") {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const s = getState();
    const keys: string[] = [];
    if (typeof body.strict_anti_copy === "boolean") {
      s.copyright.strict_anti_copy = body.strict_anti_copy;
      keys.push("strict_anti_copy");
    }
    if (typeof body.block_context_menu === "boolean") {
      s.copyright.block_context_menu = body.block_context_menu;
      keys.push("block_context_menu");
    }
    if (typeof body.block_shortcuts === "boolean") {
      s.copyright.block_shortcuts = body.block_shortcuts;
      keys.push("block_shortcuts");
    }
    if (typeof body.watermark_enabled === "boolean") {
      s.copyright.watermark_enabled = body.watermark_enabled;
      keys.push("watermark_enabled");
    }
    if (typeof body.domain_enforcement === "boolean") {
      s.copyright.domain_enforcement = body.domain_enforcement;
      keys.push("domain_enforcement");
    }
    if (Array.isArray(body.allowed_domains)) {
      s.copyright.allowed_domains = body.allowed_domains
        .map((d) => String(d).trim())
        .filter(Boolean)
        .slice(0, 20);
      keys.push("allowed_domains");
    }
    if (typeof body.notice === "string" && body.notice.trim()) {
      s.copyright.notice = body.notice.trim().slice(0, 320);
      keys.push("notice");
    }
    pushAudit("Super Admin", "copyright.policy_updated", keys.join(", ") || "policy", "verified");
    return withHeaders(NextResponse.json(getCopyrightStatus()));
  }

  if (path[0] === "subscriptions" && path[1] === "plans" && path[2]) {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const updated = updateSubscriptionPlan(path[2], {
      monthly_price: typeof body.monthly_price === "number" ? body.monthly_price : undefined,
      yearly_price: typeof body.yearly_price === "number" ? body.yearly_price : undefined,
      enabled: typeof body.enabled === "boolean" ? body.enabled : undefined,
      badge: typeof body.badge === "string" ? body.badge : undefined,
      tagline: typeof body.tagline === "string" ? body.tagline : undefined,
    });
    if (!updated) return withHeaders(NextResponse.json({ detail: "Subscription plan not found." }, { status: 404 }));
    return withHeaders(NextResponse.json({ ok: true, plan: updated }));
  }

  return withHeaders(NextResponse.json({ detail: "FastAPI endpoint not found." }, { status: 404 }));
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;

  const proxied = await tryProxyToExternalFastApi(req, path);
  if (proxied) return proxied;

  if (path[0] === "copyright" && path[1] === "keys" && path[2]) {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const ok = revokeLicenseKey(path[2]);
    if (!ok) return withHeaders(NextResponse.json({ detail: "License key not found." }, { status: 404 }));
    return withHeaders(NextResponse.json({ ok: true, id: path[2], status: "revoked" }));
  }

  if (path[0] === "admin" && path[1] === "projects" && path[2]) {
    const denied = requireAdmin(req);
    if (denied) return denied;
    const ok = deleteAdminProject(decodeURIComponent(path[2]));
    if (!ok) return withHeaders(NextResponse.json({ detail: "Project not found." }, { status: 404 }));
    return withHeaders(NextResponse.json({ ok: true, id: path[2] }));
  }

  return withHeaders(NextResponse.json({ detail: "FastAPI endpoint not found." }, { status: 404 }));
}
