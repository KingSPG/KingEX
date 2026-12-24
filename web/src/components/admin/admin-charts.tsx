"use client";

import { useEffect, useState } from "react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { FastApiAnalyticsPoint } from "@/lib/fastapi-types";

function useHasMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return mounted;
}

export function KpiSparkline({
  data,
  color,
  id,
}: {
  readonly data: ReadonlyArray<number>;
  readonly color: string;
  readonly id: string;
}) {
  const mounted = useHasMounted();
  const chartData = data.map((value, idx) => ({ idx, value }));
  return (
    <div className="h-11 w-full">
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.45} />
                <stop offset="100%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={`url(#spark-${id})`}
              dot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : null}
    </div>
  );
}

export function PlatformAnalyticsChart({
  data,
  tab,
}: {
  readonly data: ReadonlyArray<FastApiAnalyticsPoint>;
  readonly tab: "overview" | "users" | "projects" | "findings" | "traffic";
}) {
  const mounted = useHasMounted();
  const showUsers = tab === "overview" || tab === "users";
  const showProjects = tab === "overview" || tab === "projects";
  const showFindings = tab === "overview" || tab === "findings";
  const showTraffic = tab === "traffic";

  return (
    <div className="h-[250px] w-full">
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={[...data]} margin={{ top: 14, right: 12, left: -12, bottom: 4 }}>
            <defs>
              <linearGradient id="ana-users" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0EA5FF" stopOpacity={0.42} />
                <stop offset="100%" stopColor="#0EA5FF" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="ana-projects" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10E59A" stopOpacity={0.32} />
                <stop offset="100%" stopColor="#10E59A" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="ana-findings" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A855F7" stopOpacity={0.34} />
                <stop offset="100%" stopColor="#A855F7" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="ana-traffic" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#12305E" strokeDasharray="3 3" vertical={false} strokeOpacity={0.55} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#94A3B8", fontSize: 11 }}
              axisLine={{ stroke: "#183B72" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#94A3B8", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}K` : String(v))}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#041026",
                border: "1px solid rgba(14,165,255,0.45)",
                borderRadius: "10px",
                color: "#F8FAFC",
                fontSize: "12px",
              }}
            />
            {showUsers && (
              <Area
                type="monotone"
                dataKey="users"
                name="Users"
                stroke="#0EA5FF"
                strokeWidth={2.5}
                fill="url(#ana-users)"
                dot={{ r: 3.5, fill: "#0EA5FF", stroke: "#020B1C", strokeWidth: 1.5 }}
                activeDot={{ r: 5.5, fill: "#38BDF8" }}
              />
            )}
            {showProjects && (
              <Area
                type="monotone"
                dataKey="projects"
                name="Projects"
                stroke="#10E59A"
                strokeWidth={2.2}
                fill="url(#ana-projects)"
                dot={{ r: 3, fill: "#10E59A", stroke: "#020B1C", strokeWidth: 1.5 }}
                activeDot={{ r: 5, fill: "#34D399" }}
              />
            )}
            {showFindings && (
              <Area
                type="monotone"
                dataKey="findings"
                name="Findings"
                stroke="#A855F7"
                strokeWidth={2.2}
                fill="url(#ana-findings)"
                dot={{ r: 3, fill: "#A855F7", stroke: "#020B1C", strokeWidth: 1.5 }}
                activeDot={{ r: 5, fill: "#C084FC" }}
              />
            )}
            {showTraffic && (
              <Area
                type="monotone"
                dataKey="traffic"
                name="Traffic"
                stroke="#38BDF8"
                strokeWidth={2.5}
                fill="url(#ana-traffic)"
                dot={{ r: 3.5, fill: "#38BDF8", stroke: "#020B1C", strokeWidth: 1.5 }}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      ) : null}
    </div>
  );
}

export function UptimeRingGauge({ percent }: { readonly percent: string }) {
  const numeric = Number.parseFloat(percent) || 99.98;
  const r = 50;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - Math.min(100, Math.max(0, numeric)) / 100);

  return (
    <div className="relative flex size-[126px] shrink-0 items-center justify-center">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <title>System Uptime {percent}</title>
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(16,185,129,0.16)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="#10E59A"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ filter: "drop-shadow(0 0 10px rgba(16,229,154,0.65))" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[20px] font-bold tracking-tight text-white tabular-nums">{percent}</span>
        <span className="text-[11px] font-medium text-emerald-300/90">Uptime</span>
      </div>
    </div>
  );
}
