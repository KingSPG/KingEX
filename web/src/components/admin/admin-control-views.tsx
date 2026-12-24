"use client";

import { useState } from "react";

import Link from "next/link";

import {
  CheckCircle2,
  Copy,
  KeyRound,
  Lock,
  Pause,
  Play,
  Plus,
  Rocket,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { FastApiAdminOverview, FastApiLicenseKey, FastApiViolation, ReleaseChannel } from "@/lib/fastapi-types";

export function AdminAuthGateCard({
  mode,
  adminToken,
  onAuthenticated,
  onSignOut,
}: {
  readonly mode: "env" | "claim" | "password";
  readonly adminToken: string | null;
  readonly onAuthenticated: (token: string) => void;
  readonly onSignOut: () => void;
}) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (adminToken) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs">
        <span className="flex items-center gap-2 font-medium text-emerald-300">
          <ShieldCheck className="size-4" />
          FastAPI Admin Session Verified — Privileged Push &amp; Copyright controls unlocked.
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onSignOut}
          className="h-7 border-emerald-500/40 text-xs"
        >
          Lock Session
        </Button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim().length < 6) {
      toast.error("Please enter at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      const endpoint = mode === "claim" ? "/api/fast/admin/auth/claim" : "/api/fast/admin/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; detail?: string };
      if (!res.ok || !data.token) {
        toast.error(data.detail ?? "Admin authentication failed.");
        return;
      }
      onAuthenticated(data.token);
      setPassword("");
      toast.success(mode === "claim" ? "Admin password claimed & unlocked." : "Admin session unlocked.");
    } catch {
      toast.error("Could not connect to FastAPI auth service.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border border-sky-500/40 bg-[#04122B]/90 p-4 sm:flex-row sm:items-end"
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <Label htmlFor="admin-gate-pw" className="flex items-center gap-2 text-xs font-semibold text-sky-300">
          <Lock className="size-3.5" />
          {mode === "claim"
            ? "First-Run Setup: Claim FastAPI Admin Password to Unlock Push & License Controls"
            : mode === "env"
              ? "Enter KINGEX_ADMIN_KEY to Unlock Privileged FastAPI Actions"
              : "Enter Admin Password to Unlock Privileged FastAPI Actions"}
        </Label>
        <Input
          id="admin-gate-pw"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === "claim" ? "Choose admin password (min 6 chars)" : "Enter admin password"}
          className="border-[#1A4B8F] bg-[#020B1C] text-white placeholder:text-slate-500"
        />
      </div>
      <Button
        type="submit"
        disabled={busy}
        className="h-9 shrink-0 bg-gradient-to-r from-[#006EFF] to-[#00A3FF] text-white shadow-[0_0_20px_rgba(0,136,255,0.45)]"
      >
        {busy ? "Verifying…" : mode === "claim" ? "Claim & Unlock" : "Unlock Admin"}
      </Button>
    </form>
  );
}

export function OtaPushPanel({
  overview,
  adminToken,
  onRefresh,
}: {
  readonly overview: FastApiAdminOverview;
  readonly adminToken: string | null;
  readonly onRefresh: () => void;
}) {
  const [version, setVersion] = useState("1.2.2");
  const [channel, setChannel] = useState<ReleaseChannel>("stable");
  const [targetVersions, setTargetVersions] = useState("1.2.0, 1.2.1");
  const [title, setTitle] = useState("Security Engine & FastAPI Hotfix");
  const [notes, setNotes] = useState(
    "Automated update pushed from KingEX Admin Panel with HMAC-SHA256 signature verification.",
  );
  const [rolloutPercent, setRolloutPercent] = useState(100);
  const [forceUpdate, setForceUpdate] = useState(false);
  const [pushing, setPushing] = useState(false);

  const authHeaders: Record<string, string> = adminToken
    ? { "content-type": "application/json", authorization: `Bearer ${adminToken}` }
    : { "content-type": "application/json" };

  const pushRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) {
      toast.error("Please unlock the Admin session above first.");
      return;
    }
    setPushing(true);
    try {
      const res = await fetch("/api/fast/updates/push", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          version,
          channel,
          target_versions: targetVersions,
          title,
          notes,
          rollout_percent: rolloutPercent,
          force_update: forceUpdate,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; detail?: string; release?: { version: string } };
      if (!res.ok) {
        toast.error(data.detail ?? "Could not push release.");
        return;
      }
      toast.success(`Release v${data.release?.version ?? version} pushed via FastAPI OTA!`);
      onRefresh();
    } catch {
      toast.error("Network error pushing release.");
    } finally {
      setPushing(false);
    }
  };

  const toggleRelease = async (ver: string) => {
    if (!adminToken) {
      toast.error("Unlock Admin session first.");
      return;
    }
    const res = await fetch(`/api/fast/updates/releases/${encodeURIComponent(ver)}/toggle`, {
      method: "POST",
      headers: authHeaders,
    });
    const data = (await res.json()) as { detail?: string };
    if (!res.ok) {
      toast.error(data.detail ?? "Failed to update release state.");
      return;
    }
    toast.success(`Updated release v${ver} status.`);
    onRefresh();
  };

  const rollback = async () => {
    if (!adminToken) {
      toast.error("Please unlock the Admin session above first.");
      return;
    }
    const res = await fetch("/api/fast/updates/rollback", {
      method: "POST",
      headers: authHeaders,
    });
    const data = (await res.json()) as { active_version?: string; detail?: string };
    if (!res.ok) {
      toast.error(data.detail ?? "Rollback failed.");
      return;
    }
    toast.success(`Active version rolled back to v${data.active_version}`);
    onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Push New Release Form */}
        <form
          onSubmit={pushRelease}
          className="space-y-4 rounded-2xl border border-[#14478F] bg-[#041026]/90 p-5 shadow-[0_0_32px_rgba(0,120,255,0.12)] lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <Rocket className="size-4 text-[#0EA5FF]" />
              Push New Version Update
            </h3>
            <Badge className="bg-sky-500/20 font-mono text-sky-300">Active: v{overview.version}</Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs text-slate-300">Version</Label>
              <Input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.2.2"
                className="border-[#1A4B8F] bg-[#020B1C] font-mono text-white"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-slate-300">Channel</Label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as ReleaseChannel)}
                className="h-9 w-full rounded-md border border-[#1A4B8F] bg-[#020B1C] px-3 text-sm text-white outline-none"
              >
                <option value="stable">Stable</option>
                <option value="beta">Beta</option>
                <option value="canary">Canary</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs text-slate-300">Target Versions</Label>
              <Input
                value={targetVersions}
                onChange={(e) => setTargetVersions(e.target.value)}
                placeholder="*, 1.2.0, 1.1.x"
                className="border-[#1A4B8F] bg-[#020B1C] font-mono text-white"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-slate-300">Rollout % ({rolloutPercent}%)</Label>
              <Input
                type="number"
                min={1}
                max={100}
                value={rolloutPercent}
                onChange={(e) => setRolloutPercent(Number(e.target.value))}
                className="border-[#1A4B8F] bg-[#020B1C] text-white"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-slate-300">Release Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border-[#1A4B8F] bg-[#020B1C] text-white"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-slate-300">Release Notes / Changelog</Label>
            <Textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="border-[#1A4B8F] bg-[#020B1C] text-white"
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[#143B73] bg-[#020B1C]/80 px-3 py-2">
            <span className="text-xs text-slate-300">Force auto-install on matching versions</span>
            <Switch checked={forceUpdate} onCheckedChange={setForceUpdate} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              disabled={pushing}
              className="flex-1 bg-gradient-to-r from-[#006EFF] to-[#00A3FF] text-white shadow-[0_0_24px_rgba(0,136,255,0.5)]"
            >
              <Rocket className="mr-1.5 size-4" />
              {pushing ? "Pushing…" : "Push Signed Update"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void rollback()}
              className="border-[#1A4B8F] text-slate-200"
            >
              <RotateCcw className="mr-1 size-3.5" />
              Rollback
            </Button>
          </div>
          <p className="text-[11px] text-slate-400">
            Users automatically receive pushed updates inside{" "}
            <Link href="/system/settings" className="text-[#38BDF8] underline-offset-4 hover:underline">
              Settings → Auto-Update Delivery
            </Link>
            .
          </p>
        </form>

        {/* Release History Table */}
        <div className="rounded-2xl border border-[#14478F] bg-[#041026]/90 p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Published Releases &amp; Targets</h3>
            <span className="text-xs text-slate-400">{overview.releases.length} releases</span>
          </div>
          <div className="space-y-3">
            {overview.releases.map((rel) => (
              <div
                key={rel.version}
                className="flex flex-col gap-3 rounded-xl border border-[#12356B] bg-[#020B1C]/80 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-white">v{rel.version}</span>
                    <Badge
                      className={
                        rel.status === "active"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : rel.status === "paused"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-sky-500/20 text-sky-300"
                      }
                    >
                      {rel.status}
                    </Badge>
                    <Badge variant="outline" className="border-[#1A4B8F] text-[10px] text-slate-300 capitalize">
                      {rel.channel}
                    </Badge>
                    <span className="font-mono text-[11px] text-slate-400">target: {rel.target_versions}</span>
                  </div>
                  <p className="text-xs font-medium text-slate-200">{rel.title}</p>
                  <p className="truncate font-mono text-[10px] text-slate-500">SHA-256: {rel.checksum}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    title="Copy checksum"
                    onClick={() => {
                      void navigator.clipboard.writeText(rel.checksum);
                      toast.success("Checksum copied.");
                    }}
                    className="rounded-lg border border-[#1A4B8F] p-2 text-slate-300 hover:bg-[#0B234E] hover:text-white"
                  >
                    <Copy className="size-3.5" />
                  </button>
                  {rel.status !== "active" && rel.status !== "archived" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void toggleRelease(rel.version)}
                      className="h-8 border-[#1A4B8F] text-xs"
                    >
                      {rel.status === "paused" ? <Play className="mr-1 size-3" /> : <Pause className="mr-1 size-3" />}
                      {rel.status === "paused" ? "Resume" : "Pause"}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CopyrightProtectionPanel({
  overview,
  keys,
  violations,
  adminToken,
  onRefresh,
}: {
  readonly overview: FastApiAdminOverview;
  readonly keys: FastApiLicenseKey[];
  readonly violations: FastApiViolation[];
  readonly adminToken: string | null;
  readonly onRefresh: () => void;
}) {
  const cp = overview.copyright;
  const [label, setLabel] = useState("");
  const [domain, setDomain] = useState("*");
  const [plan, setPlan] = useState<"Starter" | "Pro Team" | "Enterprise">("Enterprise");
  const [issuedKey, setIssuedKey] = useState<string | null>(null);

  const authHeaders: Record<string, string> = adminToken
    ? { "content-type": "application/json", authorization: `Bearer ${adminToken}` }
    : { "content-type": "application/json" };

  const patchPolicy = async (patch: Record<string, unknown>) => {
    if (!adminToken) {
      toast.error("Please unlock the Admin session above first.");
      return;
    }
    const res = await fetch("/api/fast/copyright/policy", {
      method: "PATCH",
      headers: authHeaders,
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const data = (await res.json()) as { detail?: string };
      toast.error(data.detail ?? "Could not update policy.");
      return;
    }
    window.dispatchEvent(new Event("kingex:copyright-updated"));
    toast.success("FastAPI copyright policy updated.");
    onRefresh();
  };

  const issueKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) {
      toast.error("Please unlock the Admin session above first.");
      return;
    }
    if (label.trim().length < 2) {
      toast.error("Enter a license label.");
      return;
    }
    const res = await fetch("/api/fast/copyright/keys", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ label, domain, plan }),
    });
    const data = (await res.json()) as { raw_key_once?: string; detail?: string };
    if (!res.ok || !data.raw_key_once) {
      toast.error(data.detail ?? "Could not issue license key.");
      return;
    }
    setIssuedKey(data.raw_key_once);
    setLabel("");
    toast.success("License key issued! Copy it now — shown only once.");
    onRefresh();
  };

  const revokeKey = async (id: string) => {
    if (!adminToken) {
      toast.error("Unlock Admin session first.");
      return;
    }
    const res = await fetch(`/api/fast/copyright/keys/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: authHeaders,
    });
    if (!res.ok) {
      toast.error("Failed to revoke license.");
      return;
    }
    toast.success("License key revoked.");
    onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Anti-Copy Guard Policy */}
        <div className="space-y-4 rounded-2xl border border-[#14478F] bg-[#041026]/90 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <ShieldCheck className="size-4 text-emerald-400" />
              Anti-Copy &amp; Integrity Guard
            </h3>
            <Badge className="bg-emerald-500/20 text-emerald-300">HMAC-SHA256</Badge>
          </div>
          {[
            {
              key: "strict_anti_copy",
              title: "Strict Anti-Copy Shield",
              desc: "Prevent bulk source & content copying",
            },
            {
              key: "block_context_menu",
              title: "Block Right-Click Menu",
              desc: "Disable inspect menu on protected views",
            },
            {
              key: "block_shortcuts",
              title: "Block Inspect / Save Shortcuts",
              desc: "Guard Ctrl+U, Ctrl+S, and DevTools keys",
            },
            {
              key: "domain_enforcement",
              title: "Domain Origin Enforcement",
              desc: "Require verified origin matching license",
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#12356B] bg-[#020B1C]/80 px-3.5 py-2.5"
            >
              <div>
                <p className="text-xs font-semibold text-white">{item.title}</p>
                <p className="text-[11px] text-slate-400">{item.desc}</p>
              </div>
              <Switch
                checked={Boolean(cp[item.key as keyof typeof cp])}
                onCheckedChange={(val) => void patchPolicy({ [item.key]: val })}
              />
            </div>
          ))}
          <div className="rounded-xl border border-[#12356B] bg-[#020B1C]/80 p-3 font-mono text-[10px] text-slate-400">
            <p className="text-sky-300">Active Manifest Hash:</p>
            <p className="mt-1 break-all">{cp.manifest_hash}</p>
          </div>
        </div>

        {/* License Key Management */}
        <div className="space-y-4 rounded-2xl border border-[#14478F] bg-[#041026]/90 p-5 lg:col-span-7">
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <KeyRound className="size-4 text-[#0EA5FF]" />
            License Keys (FastAPI Signed)
          </h3>
          <form onSubmit={issueKey} className="grid gap-2.5 sm:grid-cols-4">
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Client / team label"
              className="border-[#1A4B8F] bg-[#020B1C] text-white sm:col-span-2"
            />
            <Input
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Domain or *"
              className="border-[#1A4B8F] bg-[#020B1C] font-mono text-white"
            />
            <Button type="submit" className="bg-gradient-to-r from-[#006EFF] to-[#00A3FF] text-white">
              <Plus className="mr-1 size-4" />
              Issue Key
            </Button>
            <div className="sm:col-span-4 flex items-center gap-2 text-xs text-slate-400">
              <span>Plan:</span>
              {(["Starter", "Pro Team", "Enterprise"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setPlan(tier)}
                  className={`rounded-full border px-3 py-0.5 transition-colors ${
                    plan === tier
                      ? "border-[#0EA5FF] bg-sky-500/20 text-sky-300"
                      : "border-[#1A4B8F] text-slate-400 hover:text-white"
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </form>

          {issuedKey && (
            <div
              data-allow-copy="true"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/45 bg-emerald-500/10 p-3 text-xs"
            >
              <div>
                <p className="font-semibold text-emerald-300">New License Key (copy now — shown once)</p>
                <p className="mt-0.5 font-mono text-sm text-white">{issuedKey}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(issuedKey);
                  toast.success("License key copied.");
                }}
              >
                <Copy className="mr-1 size-3.5" />
                Copy
              </Button>
            </div>
          )}

          <div className="space-y-2">
            {keys.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#12356B] bg-[#020B1C]/80 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{item.label}</span>
                    <Badge
                      className={
                        item.status === "active" ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                      }
                    >
                      {item.status}
                    </Badge>
                    <span className="text-slate-400">{item.plan}</span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                    {item.key_prefix}-•••• • Domain: {item.domain}
                  </p>
                </div>
                {item.status === "active" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => void revokeKey(item.id)}
                    className="h-8 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
                  >
                    <Trash2 className="mr-1 size-3.5" />
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tamper / Copy Violation Logs */}
      <div className="rounded-2xl border border-[#14478F] bg-[#041026]/90 p-5">
        <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
          <ShieldAlert className="size-4 text-rose-400" />
          Blocked Copy &amp; Tamper Events ({violations.length})
        </h3>
        <div className="space-y-2">
          {violations.length === 0 ? (
            <p className="flex items-center gap-2 text-xs text-slate-400">
              <CheckCircle2 className="size-4 text-emerald-400" />
              No copy violations recorded.
            </p>
          ) : (
            violations.slice(0, 8).map((v) => (
              <div
                key={v.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#12356B] bg-[#020B1C]/80 px-3.5 py-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="size-2 rounded-full bg-rose-400" />
                  <span className="font-mono text-rose-300">{v.event}</span>
                  <span className="text-slate-300">{v.detail}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {v.path} • {new Date(v.created_at).toLocaleTimeString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
