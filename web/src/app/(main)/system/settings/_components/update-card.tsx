"use client";

import * as React from "react";

import Link from "next/link";

import {
  ArrowUpRightIcon,
  CheckCircle2Icon,
  DownloadIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { FastApiUpdateCheck, ReleaseChannel } from "@/lib/fastapi-types";

export function UpdateCard() {
  const [info, setInfo] = React.useState<FastApiUpdateCheck | null>(null);
  const [checking, setChecking] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [applying, setApplying] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  const checkUpdates = React.useCallback(async (quiet = false, channelOverride?: ReleaseChannel) => {
    setChecking(true);
    try {
      const qs = channelOverride ? `?channel=${encodeURIComponent(channelOverride)}` : "";
      const res = await fetch(`/api/fast/updates/latest${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Could not reach FastAPI update server");
      const data = (await res.json()) as FastApiUpdateCheck;
      setInfo(data);
      if (!quiet) {
        if (data.has_update && data.latest) {
          toast.success(`New update available: v${data.latest.version}`);
        } else {
          toast.success(`KingEX v${data.current} is up to date.`);
        }
      }
    } catch (err) {
      if (!quiet) toast.error(err instanceof Error ? err.message : "Update check failed");
    } finally {
      setChecking(false);
    }
  }, []);

  React.useEffect(() => {
    void checkUpdates(true);
  }, [checkUpdates]);

  const updateSetting = async (patch: { auto_update?: boolean; verify_hmac?: boolean; channel?: ReleaseChannel }) => {
    setSaving(true);
    try {
      const res = await fetch("/api/fast/updates/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) {
        throw new Error("Admin session required. Open /admin to modify server OTA settings.");
      }
      if (!res.ok) throw new Error("Failed to save auto-update settings");
      toast.success("Auto-update preferences saved.");
      await checkUpdates(true, patch.channel);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  const applyUpdate = async () => {
    if (!info?.latest) return;
    setApplying(true);
    setProgress(15);
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev < 88 ? prev + 18 : prev));
    }, 220);
    try {
      const res = await fetch(`/api/fast/updates/apply?version=${encodeURIComponent(info.latest.version)}`, {
        method: "POST",
      });
      if (res.status === 401) {
        throw new Error("Admin session required. Open /admin to apply server-wide updates.");
      }
      const data = (await res.json()) as { ok?: boolean; active_version?: string; detail?: string };
      if (!res.ok) throw new Error(data.detail ?? "Update install failed");
      setProgress(100);
      toast.success(`Updated to KingEX v${data.active_version ?? info.latest.version}`);
      await checkUpdates(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not apply update");
    } finally {
      window.clearInterval(timer);
      window.setTimeout(() => {
        setApplying(false);
        setProgress(0);
      }, 450);
    }
  };

  const rollback = async () => {
    setApplying(true);
    try {
      const res = await fetch("/api/fast/updates/rollback", { method: "POST" });
      if (res.status === 401) {
        throw new Error("Admin session required. Open /admin to trigger a rollback.");
      }
      const data = (await res.json()) as { active_version?: string; detail?: string };
      if (!res.ok) throw new Error(data.detail ?? "Rollback failed");
      toast.success(`Rolled back to KingEX v${data.active_version}`);
      await checkUpdates(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Rollback failed");
    } finally {
      setApplying(false);
    }
  };

  const latest = info?.latest;

  return (
    <Card className="mb-4 break-inside-avoid md:mb-6">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <DownloadIcon className="size-4 text-sky-400" />
            Auto-Update Delivery (FastAPI OTA)
          </CardTitle>
          <CardDescription>
            Receive signed version updates pushed automatically from the KingEX Admin Panel.
          </CardDescription>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link href="/admin">
            Open Admin Panel
            <ArrowUpRightIcon className="ml-1 size-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Current version:</span>
          <Badge variant="secondary" className="font-mono">
            v{info?.current ?? "1.2.0"}
          </Badge>
          <span className="text-muted-foreground">Channel:</span>
          <Badge variant="outline" className="capitalize">
            {info?.channel ?? "stable"}
          </Badge>
          {info?.signature && (
            <Badge variant="outline" className="border-emerald-500/40 text-emerald-400">
              <ShieldCheckIcon className="mr-1 size-3" />
              HMAC Verified
            </Badge>
          )}
        </div>

        <div className="grid gap-3 rounded-lg border border-border/70 bg-muted/20 p-3.5 sm:grid-cols-3">
          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-start">
            <div>
              <Label htmlFor="ota-auto-update" className="text-sm font-medium">
                Auto-deliver updates
              </Label>
              <p className="text-xs text-muted-foreground">Pull new releases automatically</p>
            </div>
            <Switch
              id="ota-auto-update"
              checked={info?.settings.auto_update ?? true}
              disabled={saving || !info}
              onCheckedChange={(checked) => void updateSetting({ auto_update: checked })}
            />
          </div>

          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-start">
            <div>
              <Label htmlFor="ota-verify-hmac" className="text-sm font-medium">
                Verify HMAC signature
              </Label>
              <p className="text-xs text-muted-foreground">Require FastAPI checksum proof</p>
            </div>
            <Switch
              id="ota-verify-hmac"
              checked={info?.settings.verify_hmac ?? true}
              disabled={saving || !info}
              onCheckedChange={(checked) => void updateSetting({ verify_hmac: checked })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ota-channel" className="text-sm font-medium">
              Release channel
            </Label>
            <Select
              value={info?.channel ?? "stable"}
              disabled={saving || !info}
              onValueChange={(value) => void updateSetting({ channel: value as ReleaseChannel })}
            >
              <SelectTrigger id="ota-channel" className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="stable">Stable (Recommended)</SelectItem>
                <SelectItem value="beta">Beta Preview</SelectItem>
                <SelectItem value="canary">Canary Edge</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {info?.has_update && latest ? (
          <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 p-3.5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-sky-300">
                <SparklesIcon className="size-4" />
                <span>
                  Update Available: v{latest.version} — {latest.title}
                </span>
              </div>
              <Badge variant="outline" className="border-sky-400/40 font-mono text-xs text-sky-300">
                {latest.size_mb} MB • Target: {latest.target_versions}
              </Badge>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">{latest.notes}</p>
            <p className="mt-2 truncate font-mono text-[11px] text-muted-foreground">SHA-256: {latest.checksum}</p>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <CheckCircle2Icon className="size-3.5 text-emerald-500" />
            You are running the latest signed version on the{" "}
            <span className="font-medium capitalize">{info?.channel ?? "stable"}</span> channel.
          </p>
        )}

        {applying && (
          <div className="space-y-1.5">
            <Progress value={progress} />
            <p className="text-xs text-muted-foreground">Verifying FastAPI signature and applying update package…</p>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void checkUpdates(false)} disabled={checking || applying}>
            <RefreshCwIcon className={checking ? "size-4 animate-spin" : "size-4"} />
            Check for Updates
          </Button>
          <Button size="sm" onClick={() => void applyUpdate()} disabled={checking || applying || !info?.has_update}>
            <DownloadIcon className="size-4" />
            {info?.has_update && latest ? `Install v${latest.version}` : "Up to Date"}
          </Button>
          {info?.previous && info.previous !== info.current && (
            <Button variant="ghost" size="sm" onClick={() => void rollback()} disabled={checking || applying}>
              <RotateCcwIcon className="size-4" />
              Rollback to v{info.previous}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
