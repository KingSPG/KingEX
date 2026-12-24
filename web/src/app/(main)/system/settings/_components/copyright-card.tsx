"use client";

import * as React from "react";

import Link from "next/link";

import { KeyRoundIcon, LockIcon, ShieldCheckIcon } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FastApiCopyrightStatus } from "@/lib/fastapi-types";

export function CopyrightCard() {
  const [status, setStatus] = React.useState<FastApiCopyrightStatus | null>(null);
  const [licenseKey, setLicenseKey] = React.useState("");
  const [verifying, setVerifying] = React.useState(false);
  const [verifiedLabel, setVerifiedLabel] = React.useState<string | null>(null);

  React.useEffect(() => {
    void fetch("/api/fast/copyright/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: FastApiCopyrightStatus | null) => {
        if (data) setStatus(data);
      })
      .catch(() => {
        // Non-blocking
      });
  }, []);

  const verifyLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseKey.trim()) {
      toast.error("Please enter a KingEX license key.");
      return;
    }
    setVerifying(true);
    try {
      const res = await fetch("/api/fast/copyright/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          license_key: licenseKey.trim(),
          origin: window.location.hostname,
        }),
      });
      const data = (await res.json()) as { valid?: boolean; label?: string; plan?: string; detail?: string };
      if (!res.ok || !data.valid) {
        setVerifiedLabel(null);
        toast.error(data.detail ?? "License verification failed.");
        return;
      }
      setVerifiedLabel(`${data.label} (${data.plan})`);
      toast.success(`License verified: ${data.label}`);
    } catch {
      toast.error("Could not contact FastAPI copyright service.");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Card className="mb-4 break-inside-avoid md:mb-6">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <LockIcon className="size-4 text-sky-400" />
            Copyright &amp; Anti-Copy Protection
          </CardTitle>
          <CardDescription>
            FastAPI HMAC-signed copyright integrity guard and license validation for this KingEX deployment.
          </CardDescription>
        </div>
        <Badge variant="outline" className="w-fit border-emerald-500/40 text-emerald-400">
          <ShieldCheckIcon className="mr-1 size-3" />
          {status?.strict_anti_copy ? "Guard Active" : "Monitor Mode"}
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-3 rounded-lg border border-border/70 bg-muted/20 p-3.5 text-xs sm:grid-cols-3">
          <div>
            <p className="text-muted-foreground">Owner</p>
            <p className="mt-0.5 font-medium">{status?.owner ?? "KingEX Security Platform"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Active Licenses</p>
            <p className="mt-0.5 font-medium tabular-nums">{status?.active_licenses ?? 0}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Blocked Copy Events</p>
            <p className="mt-0.5 font-medium tabular-nums">{status?.blocked_events ?? 0}</p>
          </div>
        </div>

        {status?.manifest_hash && (
          <p className="truncate font-mono text-[11px] text-muted-foreground">
            Manifest SHA-256: {status.manifest_hash}
          </p>
        )}

        <form onSubmit={verifyLicense} className="space-y-2">
          <Label htmlFor="kingex-license-key" className="text-sm font-medium">
            Verify License Key
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="kingex-license-key"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder="KEX-XXXX-XXXX-XXXXXXXX"
              className="font-mono"
            />
            <Button type="submit" size="sm" disabled={verifying} className="h-9 shrink-0">
              <KeyRoundIcon className="size-4" />
              {verifying ? "Verifying…" : "Verify"}
            </Button>
          </div>
          {verifiedLabel && (
            <p className="text-xs font-medium text-emerald-400">Verified license: {verifiedLabel}</p>
          )}
          <p className="text-xs text-muted-foreground">
            Issue or revoke keys and configure strict anti-copy policies from the{" "}
            <Link href="/admin" className="text-sky-400 underline-offset-4 hover:underline">
              KingEX Admin Panel
            </Link>
            .
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
