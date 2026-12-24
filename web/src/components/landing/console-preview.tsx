"use client";

import { useState } from "react";

import { Activity, AlertTriangle, CheckCircle2, Globe, Network, Shield, Terminal } from "lucide-react";

type PreviewTab = "overview" | "findings" | "traffic";

const OVERVIEW_SERIES = [22, 34, 29, 48, 42, 66, 58, 79, 71, 92, 84, 96];

const FINDINGS_ROWS = [
  {
    id: "F-104",
    severity: "Critical",
    title: "SQL Injection in /api/v2/orders/export",
    asset: "api.prod-edge.internal",
    status: "Verified with HTTP trace",
    badgeClass: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  },
  {
    id: "F-103",
    severity: "High",
    title: "Broken Object-Level Auth on tenant reports",
    asset: "app.prod-edge.internal",
    status: "PoC replay confirmed",
    badgeClass: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  },
  {
    id: "F-102",
    severity: "Medium",
    title: "SSRF via webhook callback resolver",
    asset: "hooks.prod-edge.internal",
    status: "Asset + packet bound",
    badgeClass: "border-sky-500/30 bg-sky-500/15 text-sky-300",
  },
] as const;

const TRAFFIC_ROWS = [
  { method: "POST", path: "/api/v2/orders/export", status: "500", latency: "312 ms" },
  { method: "GET", path: "/api/v2/tenants/491/audit", status: "200", latency: "84 ms" },
  { method: "POST", path: "/internal/webhooks/test", status: "202", latency: "149 ms" },
] as const;

function buildChartPath(values: readonly number[], width: number, height: number): string {
  const stepX = width / (values.length - 1);
  return values
    .map((val, idx) => {
      const x = idx * stepX;
      const y = height - (val / 100) * (height - 16) - 8;
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function ConsolePreview() {
  const [tab, setTab] = useState<PreviewTab>("overview");
  const linePath = buildChartPath(OVERVIEW_SERIES, 440, 120);
  const areaPath = `${linePath} L440,120 L0,120 Z`;

  return (
    <div className="relative mx-auto w-full max-w-[660px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-sky-500/20 via-blue-600/10 to-cyan-400/15 blur-2xl"
      />

      <div className="relative overflow-hidden rounded-2xl border border-sky-400/25 bg-[#060E1E]/95 shadow-[0_24px_80px_rgba(2,12,27,0.85),0_0_50px_rgba(14,165,233,0.14)] backdrop-blur-xl">
        {/* Window Chrome */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#040914] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <img
              src="/kingex-logo.jpg"
              alt="KingEX Console"
              width={20}
              height={20}
              referrerPolicy="no-referrer"
              className="size-5 rounded object-cover"
            />
            <span className="font-mono text-xs font-medium tracking-wide text-slate-300">
              console.kingex.local
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#081226] p-0.5 text-xs">
            {(
              [
                { id: "overview", label: "Overview" },
                { id: "findings", label: "Findings" },
                { id: "traffic", label: "Traffic" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  tab === item.id
                    ? "bg-sky-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Simulated Workspace Body */}
        <div className="grid grid-cols-1 sm:grid-cols-[152px_1fr]">
          {/* Compact Sidebar */}
          <aside className="hidden border-r border-white/10 bg-[#040A17] p-3 sm:flex sm:flex-col sm:justify-between">
            <div className="space-y-1">
              <div className="mb-3 flex items-center gap-2 px-2 py-1">
                <img
                  src="/kingex-logo.jpg"
                  alt="KingEX"
                  width={24}
                  height={24}
                  referrerPolicy="no-referrer"
                  className="size-6 rounded-md object-cover"
                />
                <span className="text-sm font-semibold tracking-tight text-white">
                  King<span className="text-sky-400">EX</span>
                </span>
              </div>

              {[
                { label: "Dashboard", icon: Activity, active: tab === "overview" },
                { label: "Tasks", icon: Terminal, active: false },
                { label: "Findings", icon: Shield, active: tab === "findings" },
                { label: "Traffic", icon: Network, active: tab === "traffic" },
                { label: "Assets", icon: Globe, active: false },
              ].map((nav) => {
                const Icon = nav.icon;
                return (
                  <div
                    key={nav.label}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                      nav.active
                        ? "bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/25"
                        : "text-slate-400"
                    }`}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    <span>{nav.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg border border-white/10 bg-[#081224] p-2.5">
              <p className="text-[11px] font-medium text-slate-300">Workspace v2.4</p>
              <p className="mt-0.5 font-mono text-[10px] text-sky-400">Dark Mode Default</p>
            </div>
          </aside>

          {/* Main Console Viewport */}
          <div className="p-4 sm:p-5">
            {tab === "overview" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-white/10 bg-[#091428] p-3">
                    <p className="text-[11px] text-slate-400">Active tasks</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                      2 <span className="text-xs font-normal text-slate-400">/ 4</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#091428] p-3">
                    <p className="text-[11px] text-slate-400">Confirmed findings</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-sky-400 tabular-nums">17</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#091428] p-3">
                    <p className="text-[11px] text-slate-400">Asset nodes</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">26</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#091428] p-3">
                    <p className="text-[11px] text-slate-400">LLM tokens</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">2.9M</p>
                  </div>
                </div>

                {/* Telemetry Sparkline */}
                <div className="rounded-xl border border-white/10 bg-[#081224] p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-200">
                      Planner & Worker Execution Throughput
                    </span>
                    <span className="font-mono text-[11px] text-sky-400 tabular-nums">19 exchanges</span>
                  </div>
                  <svg
                    viewBox="0 0 440 120"
                    className="h-28 w-full overflow-visible"
                    role="img"
                    aria-label="KingEX agent execution throughput chart"
                  >
                    <defs>
                      <linearGradient id="kingexChartArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path d={areaPath} fill="url(#kingexChartArea)" />
                    <path d={linePath} fill="none" stroke="#38BDF8" strokeWidth="2.25" strokeLinecap="round" />
                  </svg>
                </div>

                {/* Evidence-Backed Rows */}
                <div className="space-y-2">
                  {FINDINGS_ROWS.slice(0, 2).map((row) => (
                    <div
                      key={row.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#091428]/90 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-white">{row.title}</p>
                        <p className="truncate font-mono text-[11px] text-slate-400">{row.asset}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${row.badgeClass}`}
                      >
                        {row.severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "findings" && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Recent Verified Findings</span>
                  <span className="font-mono text-sky-400 tabular-nums">100% receipt-bound</span>
                </div>
                {FINDINGS_ROWS.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-xl border border-white/10 bg-[#091428] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="size-3.5 text-sky-400" />
                        <span className="font-mono text-xs text-slate-400">{row.id}</span>
                        <span className="text-xs font-semibold text-white">{row.title}</span>
                      </div>
                      <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${row.badgeClass}`}>
                        {row.severity}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-mono">{row.asset}</span>
                      <span className="flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="size-3" />
                        {row.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "traffic" && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Captured HTTP Evidence Stream</span>
                  <span className="font-mono text-sky-400 tabular-nums">Live proxy log</span>
                </div>
                {TRAFFIC_ROWS.map((row) => (
                  <div
                    key={`${row.method}-${row.path}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#091428] px-3 py-2.5 font-mono text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                        {row.method}
                      </span>
                      <span className="truncate text-slate-200">{row.path}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-[11px] tabular-nums">
                      <span className="text-emerald-400">{row.status}</span>
                      <span className="text-slate-400">{row.latency}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
