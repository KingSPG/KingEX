"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import Link from "next/link";

import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Box,
  Calendar,
  ChevronRight,
  Clock,
  Cloud,
  Code2,
  CreditCard,
  Download,
  FileText,
  FolderKanban,
  Globe,
  HelpCircle,
  Home,
  Maximize2,
  Menu,
  Moon,
  Plug,
  RefreshCw,
  Search,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { KpiSparkline, PlatformAnalyticsChart, UptimeRingGauge } from "@/components/admin/admin-charts";
import { AdminAuthGateCard, CopyrightProtectionPanel, OtaPushPanel } from "@/components/admin/admin-control-views";
import { AdminNotificationsPanel } from "@/components/admin/admin-notifications-panel";
import { AdminProjectsPanel } from "@/components/admin/admin-projects-panel";
import { AdminSubscriptionsPanel } from "@/components/admin/admin-subscriptions-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { useCurrentUser } from "@/hooks/use-current-user";
import { auth, isAdminUser, PROFILE_UPDATED_EVENT } from "@/lib/auth";
import type { FastApiAdminOverview, FastApiLicenseKey, FastApiViolation } from "@/lib/fastapi-types";
import { applyThemeMode } from "@/lib/preferences/theme-utils";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

type AdminSection =
  | "dashboard"
  | "users"
  | "projects"
  | "security"
  | "monitoring"
  | "analytics"
  | "billing"
  | "settings"
  | "integrations"
  | "notifications"
  | "audit"
  | "support";

interface NavItemDef {
  id: AdminSection;
  label: string;
  icon: typeof Home;
  badgeType?: "unread" | "users" | "projects" | "subs" | "releases" | "blocked";
}

const NAV_GROUPS: ReadonlyArray<{
  title: string;
  items: ReadonlyArray<NavItemDef>;
}> = [
  {
    title: "Overview",
    items: [{ id: "dashboard", label: "Dashboard", icon: Home }],
  },
  {
    title: "Management",
    items: [
      { id: "users", label: "Users", icon: Users, badgeType: "users" },
      { id: "projects", label: "Projects", icon: FolderKanban, badgeType: "projects" },
      { id: "billing", label: "Subscriptions", icon: CreditCard, badgeType: "subs" },
    ],
  },
  {
    title: "Security & Releases",
    items: [
      { id: "security", label: "Copyright & Keys", icon: ShieldCheck, badgeType: "blocked" },
      { id: "monitoring", label: "OTA Releases", icon: Activity, badgeType: "releases" },
      { id: "notifications", label: "Notifications", icon: Bell, badgeType: "unread" },
    ],
  },
  {
    title: "Insights & Logs",
    items: [
      { id: "analytics", label: "Analytics & Reports", icon: BarChart3 },
      { id: "audit", label: "Audit Logs", icon: FileText },
    ],
  },
  {
    title: "System",
    items: [
      { id: "integrations", label: "Integrations", icon: Plug },
      { id: "settings", label: "Settings", icon: Settings },
      { id: "support", label: "Support Center", icon: HelpCircle },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const SPARK_USERS = [14, 18, 16, 22, 20, 26, 23, 29, 28, 34];
const SPARK_PROJECTS = [12, 19, 17, 21, 18, 25, 22, 26, 24, 30];
const SPARK_FINDINGS = [15, 20, 17, 24, 19, 28, 22, 26, 23, 27];
const SPARK_TOKENS = [10, 16, 14, 21, 18, 23, 25, 29, 26, 33];
const SPARK_UPTIME = [16, 22, 21, 23, 22, 24, 26, 25, 27, 28];
const SPARK_ACTIVE = [12, 14, 16, 15, 20, 19, 24, 23, 29, 34];

const PROJECT_ICON_MAP = [Globe, Code2, Cloud, Server, Smartphone] as const;
const PROJECT_BAR_CLASSES = [
  "from-emerald-400 to-teal-300",
  "from-sky-400 to-cyan-300",
  "from-amber-400 to-yellow-300",
  "from-orange-400 to-amber-300",
  "from-blue-500 to-sky-400",
] as const;
const PROJECT_ICON_BG = [
  "bg-sky-500/20 text-sky-300",
  "bg-indigo-500/20 text-indigo-300",
  "bg-cyan-500/20 text-cyan-300",
  "bg-blue-500/20 text-blue-300",
  "bg-sky-500/20 text-sky-200",
] as const;

const DOT_TONES: Record<string, string> = {
  blue: "bg-[#0EA5FF] shadow-[0_0_8px_#0EA5FF]",
  violet: "bg-[#A855F7] shadow-[0_0_8px_#A855F7]",
  rose: "bg-[#F43F5E] shadow-[0_0_8px_#F43F5E]",
  amber: "bg-[#F59E0B] shadow-[0_0_8px_#F59E0B]",
  emerald: "bg-[#10E59A] shadow-[0_0_8px_#10E59A]",
};

function formatClock(d: Date): string {
  const datePart = d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
  const timePart = d.toLocaleTimeString("en-GB", { hour12: false });
  return `${datePart} ${timePart}`;
}

export function AdminDashboard() {
  const currentUser = useCurrentUser();
  const themeMode = usePreferencesStore((s) => s.themeMode);
  const setThemeMode = usePreferencesStore((s) => s.setThemeMode);
  const setResolvedThemeMode = usePreferencesStore((s) => s.setResolvedThemeMode);

  const [section, setSection] = useState<AdminSection>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "1y">("30d");
  const [analyticsTab, setAnalyticsTab] = useState<"overview" | "users" | "projects" | "findings" | "traffic">(
    "overview",
  );
  const [search, setSearch] = useState("");
  const [clock, setClock] = useState("Dec 24, 2026 18:18:16");
  const [overview, setOverview] = useState<FastApiAdminOverview | null>(null);
  const [keys, setKeys] = useState<FastApiLicenseKey[]>([]);
  const [violations, setViolations] = useState<FastApiViolation[]>([]);
  // Admin bearer token held strictly in React memory (never persisted in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"env" | "claim" | "password">("claim");
  const [accessChecked, setAccessChecked] = useState(false);
  const [isAllowedAdmin, setIsAllowedAdmin] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const check = () => {
      setIsAllowedAdmin(isAdminUser(auth.getCurrentUser()));
      setAccessChecked(true);
    };
    check();
    window.addEventListener(PROFILE_UPDATED_EVENT, check);
    window.addEventListener("storage", check);
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, check);
      window.removeEventListener("storage", check);
    };
  }, []);

  const loadAuthStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/fast/admin/auth/status", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { mode?: "env" | "claim" | "password" };
        if (data.mode) setAuthMode(data.mode);
      }
    } catch {
      // keep fallback mode
    }
  }, []);

  const loadData = useCallback(
    async (selectedRange = range, tokenOverride?: string | null, silent = false) => {
      const token = tokenOverride ?? adminToken;
      if (!token) return;
      if (!silent) setRefreshing(true);
      try {
        const headers = { authorization: `Bearer ${token}` };
        const [ovRes, keyRes] = await Promise.all([
          fetch(`/api/fast/admin/overview?range=${encodeURIComponent(selectedRange)}`, { cache: "no-store", headers }),
          fetch("/api/fast/copyright/keys", { cache: "no-store", headers }),
        ]);
        if (ovRes.status === 401 || keyRes.status === 401) {
          setAdminToken(null);
          setOverview(null);
          toast.error("Admin session expired. Please unlock again.");
          return;
        }
        if (ovRes.ok) {
          const ov = (await ovRes.json()) as FastApiAdminOverview;
          setOverview(ov);
          setAuthMode(ov.auth_status.mode);
        }
        if (keyRes.ok) {
          const kd = (await keyRes.json()) as { keys: FastApiLicenseKey[]; violations: FastApiViolation[] };
          setKeys(kd.keys);
          setViolations(kd.violations);
        }
      } catch {
        if (!silent) toast.error("Could not refresh FastAPI Admin data.");
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [adminToken, range],
  );

  useEffect(() => {
    if (!accessChecked || !isAllowedAdmin) return;
    void loadAuthStatus();
    if (adminToken) {
      void loadData(range, adminToken);
    }
  }, [accessChecked, isAllowedAdmin, adminToken, loadAuthStatus, loadData, range]);

  useEffect(() => {
    if (!accessChecked || !isAllowedAdmin || !adminToken || !autoSync) return;
    const id = window.setInterval(() => {
      void loadData(range, adminToken, true);
    }, 15_000);
    return () => window.clearInterval(id);
  }, [accessChecked, isAllowedAdmin, adminToken, autoSync, loadData, range]);

  useEffect(() => {
    setClock(formatClock(new Date()));
    const id = window.setInterval(() => setClock(formatClock(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredActivities = useMemo(() => {
    const list = overview?.activities ?? [];
    const q = search.trim().toLowerCase();
    return q ? list.filter((a) => a.text.toLowerCase().includes(q)) : list;
  }, [overview, search]);

  const filteredProjects = useMemo(() => {
    const list = overview?.projects ?? [];
    const q = search.trim().toLowerCase();
    return q ? list.filter((p) => p.name.toLowerCase().includes(q)) : list;
  }, [overview, search]);

  const filteredUsers = useMemo(() => {
    const list = overview?.users ?? [];
    const q = search.trim().toLowerCase();
    return q ? list.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) : list;
  }, [overview, search]);

  const handleCycleTheme = () => {
    const next = themeMode === "bright" ? "dark" : themeMode === "dark" ? "light" : "bright";
    setThemeMode(next);
    setResolvedThemeMode(next === "light" ? "light" : "dark");
    applyThemeMode(next);
    document.cookie = `theme_mode=${next}; path=/; max-age=31536000; SameSite=Lax`;
    toast.success(`Switched to ${next.charAt(0).toUpperCase() + next.slice(1)} Mode`);
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  const handleExport = async (format: "json" | "csv" = "csv") => {
    if (!adminToken) {
      toast.error("Please unlock the Admin session first to export reports.");
      return;
    }
    try {
      const res = await fetch(`/api/fast/admin/export?format=${format}&range=${encodeURIComponent(range)}`, {
        headers: { authorization: `Bearer ${adminToken}` },
        cache: "no-store",
      });
      if (!res.ok) {
        toast.error("Export failed or session expired.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kingex-admin-report.${format}`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Exported ${format.toUpperCase()} report securely.`);
    } catch {
      toast.error("Network error exporting report.");
    }
  };

  const toggleBan = async (userId: string) => {
    if (!adminToken) {
      toast.error("Please unlock the Admin session first.");
      return;
    }
    const res = await fetch(`/api/fast/admin/users/${encodeURIComponent(userId)}/toggle-ban`, {
      method: "POST",
      headers: { authorization: `Bearer ${adminToken}` },
    });
    const data = (await res.json()) as { detail?: string };
    if (!res.ok) {
      toast.error(data.detail ?? "Action failed.");
      return;
    }
    toast.success("User status updated.");
    void loadData(range);
  };

  const m = overview?.metrics;
  const displayUsers = filteredUsers.slice(0, 6);
  const unreadCount = overview ? overview.notifications.filter((n) => !n.read).length : 0;
  const extraUsersCount = Math.max(0, (m?.active_users ?? 0) - displayUsers.length);
  const lastSyncLabel = overview?.synced_at
    ? new Date(overview.synced_at).toLocaleTimeString("en-GB", { hour12: false })
    : null;

  const getNavBadge = (badgeType?: NavItemDef["badgeType"]): { value: number; alert?: boolean } | null => {
    if (!overview || !badgeType) return null;
    if (badgeType === "unread") return unreadCount > 0 ? { value: unreadCount, alert: true } : null;
    if (badgeType === "users") return { value: m?.total_users ?? 0 };
    if (badgeType === "projects") return { value: m?.total_projects ?? 0 };
    if (badgeType === "subs") return { value: m?.active_subscriptions ?? 0 };
    if (badgeType === "releases") return { value: m?.total_releases ?? 0 };
    if (badgeType === "blocked") return (m?.blocked_events ?? 0) > 0 ? { value: m?.blocked_events ?? 0 } : null;
    return null;
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#0EA5FF]/35 bg-gradient-to-b from-[#031029]/95 via-[#020A1E]/95 to-[#010715]/95 p-3 shadow-[0_0_32px_rgba(0,119,255,0.2)]">
      <div className="space-y-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 px-1.5 pt-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/kingex-icon.jpg"
            alt="KingEX"
            width={42}
            height={42}
            referrerPolicy="no-referrer"
            className="size-10 shrink-0 rounded-xl object-cover ring-1 ring-[#0EA5FF]/40 drop-shadow-[0_0_16px_rgba(14,165,255,0.55)]"
          />
          <div className="min-w-0 leading-tight">
            <div className="text-[20px] font-extrabold tracking-tight text-white">
              King<span className="text-[#0EA5FF]">EX</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-300">Admin Console</span>
              <span className="inline-flex rounded-full border border-[#0EA5FF]/45 bg-[#072654]/90 px-1.5 py-px font-mono text-[9px] font-semibold text-[#7DD3FC]">
                v{overview?.version ?? "1.2.0"}
              </span>
            </div>
          </div>
        </Link>

        {/* Structured Grouped Navigation (matching User Dashboard hierarchy) */}
        <nav className="space-y-3.5" aria-label="Admin Navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-2.5 text-[10px] font-semibold tracking-[0.14em] text-slate-400/80 uppercase">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  const badge = getNavBadge(item.badgeType);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`group relative flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium transition-all ${
                        active
                          ? "bg-gradient-to-r from-[#006CFF] to-[#00A3FF] text-white shadow-[0_0_20px_rgba(0,136,255,0.55)]"
                          : "text-slate-300 hover:bg-[#081F44]/85 hover:text-white"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 bottom-1.5 -left-1 w-1 rounded-full bg-[#7DD3FC] shadow-[0_0_8px_#7DD3FC]"
                        />
                      )}
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`size-4 shrink-0 ${active ? "text-white" : "text-slate-400 group-hover:text-sky-300"}`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badge ? (
                        <span
                          className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold ${
                            badge.alert
                              ? "bg-[#EF4444] text-white shadow-[0_0_10px_rgba(239,68,68,0.65)]"
                              : active
                                ? "bg-white/20 text-white"
                                : "bg-[#0C254E] text-sky-200"
                          }`}
                        >
                          {badge.value}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-2.5 border-t border-[#12356B]/80 pt-3">
        {/* Return to User Dashboard */}
        <Link
          href="/dashboard"
          className="flex items-center justify-between gap-2 rounded-xl border border-[#163F7E] bg-[#04132E]/85 px-3 py-2 text-xs font-medium text-sky-200 transition-colors hover:border-[#0EA5FF]/60 hover:bg-[#07214D] hover:text-white"
        >
          <span className="flex items-center gap-2">
            <ArrowLeft className="size-3.5 text-[#38BDF8]" />
            User Dashboard
          </span>
          <ChevronRight className="size-3.5 opacity-60" />
        </Link>

        {/* Bottom Super Admin Profile */}
        <Link
          href="/system/settings"
          className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#143D7A] bg-[#041129]/90 px-3 py-2 transition-colors hover:border-[#0EA5FF]/60"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <UserAvatar name={currentUser.name} avatar={currentUser.avatar} className="size-8 rounded-full" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-semibold text-white">
                {currentUser.name === "KingEX" ? "Delowar Hossen" : currentUser.name}
              </p>
              <p className="truncate text-[10px] text-slate-400">Super Admin</p>
            </div>
          </div>
          <ChevronRight className="size-4 shrink-0 text-slate-400" />
        </Link>
      </div>
    </div>
  );

  if (!accessChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#010612] text-sm text-slate-300">
        Verifying workspace permissions...
      </div>
    );
  }

  if (!isAllowedAdmin) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#010612] p-4 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 left-1/2 h-80 w-96 -translate-x-1/2 rounded-full bg-[#0066FF]/20 blur-[120px]"
        />
        <div className="relative z-10 w-full max-w-md space-y-5 rounded-2xl border border-[#0EA5FF]/40 bg-[#031029]/95 p-7 text-center shadow-[0_0_40px_rgba(0,119,255,0.22)]">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/15 text-rose-300">
            <ShieldAlert className="size-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-extrabold tracking-tight text-white">Admin Access Restricted</h1>
            <p className="text-xs leading-relaxed text-slate-300">
              This control panel is reserved strictly for the default KingEX Super Admin account. Your account starts
              with an isolated, private workspace and can manage subscriptions from the dashboard.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              asChild
              className="flex-1 bg-gradient-to-r from-[#006CFF] to-[#00A3FF] text-xs font-semibold text-white"
            >
              <Link href="/dashboard#subscriptions">View Dashboard &amp; Plans</Link>
            </Button>
            <Button asChild variant="outline" className="flex-1 border-[#1A4B8F] text-xs text-slate-200">
              <Link href="/function/tasks">Open Tasks</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#010612] text-white antialiased selection:bg-[#0EA5FF]/30">
      {/* Ambient Background Glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/3 h-[520px] w-[760px] rounded-full bg-[#0066FF]/18 blur-[150px]" />
        <div className="absolute top-[30%] right-[-120px] h-[460px] w-[460px] rounded-full bg-[#0284FF]/14 blur-[140px]" />
        <div className="absolute bottom-[-80px] left-1/4 h-[380px] w-[600px] rounded-full bg-[#0E7490]/12 blur-[140px]" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1600px] gap-4 p-3 sm:p-4">
        {/* Desktop Glowing Sidebar */}
        <aside className="hidden w-[248px] shrink-0 lg:block">
          <div className="sticky top-4 h-[calc(100vh-2rem)] overflow-y-auto">{sidebarContent}</div>
        </aside>

        {/* Mobile Sidebar Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <button
              type="button"
              aria-label="Close drawer backdrop"
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 h-full w-[264px] p-3">
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute top-6 right-6 z-20 rounded-full border border-[#1E4B8A] bg-[#041026] p-1.5 text-white"
              >
                <X className="size-4" />
              </button>
              <div className="h-full overflow-y-auto">{sidebarContent}</div>
            </div>
          </div>
        )}

        {/* Right Main Area */}
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {/* Top Bar */}
          <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#153E7C]/80 bg-[#030D21]/85 px-3.5 py-2.5 backdrop-blur-md">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#1B4A8E] bg-[#05142E] text-white lg:hidden"
              >
                <Menu className="size-4" />
              </button>
              <div className="relative flex w-full max-w-[440px] items-center">
                <Search className="pointer-events-none absolute left-3 size-4 text-slate-400" />
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search users, projects, or anything..."
                  className="h-9 w-full rounded-xl border border-[#18407A] bg-[#041026]/90 pr-16 pl-9 text-xs text-white placeholder:text-slate-400 outline-none transition-colors focus:border-[#0EA5FF]"
                />
                <span className="pointer-events-none absolute right-2.5 hidden rounded border border-[#1C4786] bg-[#071A3C] px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                  Ctrl + K
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setAutoSync((prev) => !prev)}
                title={autoSync ? "Auto-sync every 15s enabled (click to pause)" : "Auto-sync paused (click to resume)"}
                className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors md:inline-flex ${
                  adminToken && autoSync
                    ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                    : "border-[#1B4A8E] bg-[#04122B] text-slate-300"
                }`}
              >
                <span
                  className={`size-2 rounded-full ${
                    adminToken && autoSync
                      ? "bg-emerald-400 shadow-[0_0_8px_#34D399]"
                      : adminToken
                        ? "bg-amber-400"
                        : "bg-slate-500"
                  }`}
                />
                {adminToken
                  ? autoSync
                    ? `Live${lastSyncLabel ? ` • ${lastSyncLabel}` : ""}`
                    : "Sync Paused"
                  : "Locked"}
              </button>
              <span className="hidden items-center gap-1.5 font-mono text-[11px] text-slate-300 xl:inline-flex">
                <Calendar className="size-3.5 text-slate-400" />
                {clock}
              </span>
              {adminToken && (
                <button
                  type="button"
                  aria-label="Refresh live data"
                  disabled={refreshing}
                  onClick={() => void loadData(range, adminToken)}
                  title="Refresh live data"
                  className="flex size-9 items-center justify-center rounded-xl border border-[#18407A] bg-[#05142E] text-slate-200 hover:border-[#0EA5FF] disabled:opacity-60"
                >
                  <RefreshCw className={`size-4 ${refreshing ? "animate-spin text-[#38BDF8]" : ""}`} />
                </button>
              )}
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setSection("notifications")}
                className="relative flex size-9 items-center justify-center rounded-xl border border-[#18407A] bg-[#05142E] text-slate-200 hover:border-[#0EA5FF]"
              >
                <Bell className="size-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[9px] font-bold text-white shadow-[0_0_8px_rgba(239,68,68,0.75)]">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                aria-label="Toggle theme"
                onClick={handleCycleTheme}
                title={`Current: ${themeMode}`}
                className="flex size-9 items-center justify-center rounded-xl border border-[#18407A] bg-[#05142E] text-slate-200 hover:border-[#0EA5FF]"
              >
                {themeMode === "light" ? (
                  <Sun className="size-4" />
                ) : themeMode === "dark" ? (
                  <Moon className="size-4" />
                ) : (
                  <Sparkles className="size-4 text-[#38BDF8]" />
                )}
              </button>
              <button
                type="button"
                aria-label="Fullscreen"
                onClick={handleFullscreen}
                className="hidden size-9 items-center justify-center rounded-xl border border-[#18407A] bg-[#05142E] text-slate-200 hover:border-[#0EA5FF] sm:flex"
              >
                <Maximize2 className="size-4" />
              </button>
            </div>
          </header>

          {/* Hero Banner with Holographic Earth Arc */}
          <section className="relative overflow-hidden rounded-2xl border border-[#143E7A]/60 bg-gradient-to-r from-[#020B1D] via-[#041639] to-[#020B1D] px-5 py-5 sm:px-6">
            {/* Holographic Dotted Globe Arc */}
            <svg
              aria-hidden="true"
              viewBox="0 0 800 220"
              className="pointer-events-none absolute top-0 left-1/2 h-[220px] w-[780px] -translate-x-1/2 opacity-45"
            >
              <defs>
                <radialGradient id="globeGlow" cx="50%" cy="100%" r="70%">
                  <stop offset="0%" stopColor="#0EA5FF" stopOpacity="0.48" />
                  <stop offset="60%" stopColor="#0284C7" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#020816" stopOpacity="0" />
                </radialGradient>
              </defs>
              <ellipse cx="400" cy="240" rx="340" ry="200" fill="url(#globeGlow)" />
              <ellipse
                cx="400"
                cy="240"
                rx="300"
                ry="178"
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.35"
                strokeDasharray="3 6"
              />
              <ellipse
                cx="400"
                cy="240"
                rx="220"
                ry="178"
                fill="none"
                stroke="#0EA5FF"
                strokeOpacity="0.28"
                strokeDasharray="2 7"
              />
              <ellipse
                cx="400"
                cy="240"
                rx="130"
                ry="178"
                fill="none"
                stroke="#0EA5FF"
                strokeOpacity="0.24"
                strokeDasharray="2 6"
              />
              <path
                d="M120 140 Q400 80 680 140"
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.25"
                strokeDasharray="4 6"
              />
              <path
                d="M160 190 Q400 135 640 190"
                fill="none"
                stroke="#0EA5FF"
                strokeOpacity="0.2"
                strokeDasharray="3 5"
              />
            </svg>

            <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-[#0EA5FF]/50 bg-[#052354]/85 text-[#38BDF8] shadow-[0_0_24px_rgba(14,165,255,0.45)]">
                  <ShieldCheck className="size-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
                      {section === "dashboard"
                        ? "Admin Dashboard"
                        : (ALL_NAV_ITEMS.find((n) => n.id === section)?.label ?? "Admin Dashboard")}
                    </h1>
                    <Badge className="border border-sky-400/40 bg-sky-500/20 font-mono text-[10px] text-sky-200">
                      {overview?.engine ?? "FastAPI Core"}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-300 sm:text-sm">
                    Live platform control, persisted alerts, OTA releases, subscriptions &amp; copyright protection
                    {lastSyncLabel ? ` • Last synced ${lastSyncLabel}` : ""}.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Select date range"
                  value={range}
                  onChange={(e) => setRange(e.target.value as "7d" | "30d" | "90d" | "1y")}
                  className="h-9 rounded-xl border border-[#1E4A8F] bg-[#04122B]/90 px-3 text-xs font-medium text-white outline-none"
                >
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                  <option value="1y">Last 1 Year</option>
                </select>
                <Button
                  type="button"
                  onClick={() => handleExport("csv")}
                  className="h-9 rounded-xl bg-gradient-to-r from-[#006CFF] to-[#00A3FF] px-4 text-xs font-semibold text-white shadow-[0_0_24px_rgba(0,136,255,0.6)] hover:opacity-95"
                >
                  <Download className="mr-1.5 size-3.5" />
                  Export Report
                </Button>
              </div>
            </div>
          </section>

          {/* Always show Admin Auth Gate when locked or inside privileged panels */}
          {(!adminToken || section !== "dashboard") && (
            <AdminAuthGateCard
              mode={overview?.auth_status.mode ?? authMode}
              adminToken={adminToken}
              onAuthenticated={(token) => {
                setAdminToken(token);
                void loadData(range, token);
              }}
              onSignOut={() => {
                setAdminToken(null);
                setOverview(null);
                setKeys([]);
                setViolations([]);
                void loadAuthStatus();
                toast.success("Admin session locked.");
              }}
            />
          )}

          {/* MAIN OVERVIEW DASHBOARD (100% CLONE — rendered only after Admin Auth unlock) */}
          {section === "dashboard" && adminToken && (
            <>
              {/* Row 1: 5 Glowing KPI Sparkline Cards */}
              <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
                {[
                  {
                    title: "Total Users",
                    value: (m?.total_users ?? 0).toLocaleString(),
                    delta: m?.users_growth ?? "0%",
                    sub: `Active: ${(m?.active_users ?? 0).toLocaleString()} • Suspended: ${m?.banned_users ?? 0}`,
                    color: "#0EA5FF",
                    border: "border-[#0EA5FF]/45 shadow-[0_0_24px_rgba(14,165,255,0.16)]",
                    iconBg: "bg-[#0EA5FF]/15 text-[#38BDF8]",
                    titleColor: "text-[#38BDF8]",
                    icon: Users,
                    spark: SPARK_USERS,
                    target: "users" as AdminSection,
                  },
                  {
                    title: "Total Projects",
                    value: (m?.total_projects ?? 0).toLocaleString(),
                    delta: m?.projects_growth ?? "0%",
                    sub: `Running: ${m?.running_projects ?? 0} • Done: ${m?.completed_projects ?? 0}`,
                    color: "#10E59A",
                    border: "border-[#10E59A]/45 shadow-[0_0_24px_rgba(16,229,154,0.14)]",
                    iconBg: "bg-[#10E59A]/15 text-[#34D399]",
                    titleColor: "text-[#34D399]",
                    icon: Box,
                    spark: SPARK_PROJECTS,
                    target: "projects" as AdminSection,
                  },
                  {
                    title: "Findings & Blocks",
                    value: (m?.total_findings ?? 0).toLocaleString(),
                    delta: m?.findings_growth ?? "0%",
                    sub: `Critical: ${m?.critical_findings ?? 0} • Blocked: ${m?.blocked_events ?? 0}`,
                    color: "#A855F7",
                    border: "border-[#A855F7]/45 shadow-[0_0_24px_rgba(168,85,247,0.14)]",
                    iconBg: "bg-[#A855F7]/15 text-[#C084FC]",
                    titleColor: "text-[#C084FC]",
                    icon: ShieldAlert,
                    spark: SPARK_FINDINGS,
                    target: "security" as AdminSection,
                  },
                  {
                    title: "Subscriptions",
                    value: (m?.active_subscriptions ?? 0).toLocaleString(),
                    delta: `$${(m?.estimated_mrr ?? 0).toLocaleString()} MRR`,
                    sub: `Active Licenses: ${m?.active_licenses ?? 0} • Releases: ${m?.total_releases ?? 0}`,
                    color: "#F59E0B",
                    border: "border-[#F59E0B]/45 shadow-[0_0_24px_rgba(245,158,11,0.14)]",
                    iconBg: "bg-[#F59E0B]/15 text-[#FBBF24]",
                    titleColor: "text-[#FBBF24]",
                    icon: CreditCard,
                    spark: SPARK_TOKENS,
                    target: "billing" as AdminSection,
                  },
                  {
                    title: "System Uptime",
                    value: m?.uptime ?? "99.98%",
                    delta: m?.uptime_growth ?? "+0.01%",
                    sub: `Unread Alerts: ${unreadCount}`,
                    color: "#14B8A6",
                    border: "border-[#14B8A6]/45 shadow-[0_0_24px_rgba(20,184,166,0.14)]",
                    iconBg: "bg-[#14B8A6]/15 text-[#2DD4BF]",
                    titleColor: "text-[#2DD4BF]",
                    icon: Clock,
                    spark: SPARK_UPTIME,
                    target: "notifications" as AdminSection,
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <button
                      key={kpi.title}
                      type="button"
                      onClick={() => setSection(kpi.target)}
                      className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#030E22]/90 pt-3.5 text-left transition-transform hover:-translate-y-0.5 ${kpi.border}`}
                    >
                      <div className="space-y-2.5 px-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`flex size-8 items-center justify-center rounded-lg ${kpi.iconBg}`}>
                              <Icon className="size-4" />
                            </span>
                            <span className={`text-xs font-semibold ${kpi.titleColor}`}>{kpi.title}</span>
                          </div>
                          <ArrowRight className="size-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-[26px] leading-none font-bold tracking-tight text-white tabular-nums">
                            {kpi.value}
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-400">↑ {kpi.delta}</span>
                        </div>
                        <p className="truncate text-[11px] text-slate-300">{kpi.sub}</p>
                      </div>
                      <div className="mt-1">
                        <KpiSparkline id={kpi.title.replace(/\s+/g, "-")} data={kpi.spark} color={kpi.color} />
                      </div>
                    </button>
                  );
                })}
              </section>

              {/* Row 2: Platform Analytics (8) + System Status (4) */}
              <section className="grid gap-4 xl:grid-cols-12">
                <div className="rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-4 shadow-[0_0_28px_rgba(0,119,255,0.12)] xl:col-span-8">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="flex items-center gap-2 text-base font-bold text-white">
                        <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/20 text-[#38BDF8]">
                          <ShieldCheck className="size-4" />
                        </span>
                        Platform Analytics
                      </h2>
                      <div className="flex flex-wrap items-center gap-1 rounded-full border border-[#173B73] bg-[#020A19] p-0.5 text-xs">
                        {(["overview", "users", "projects", "findings", "traffic"] as const).map((tab) => (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setAnalyticsTab(tab)}
                            className={`rounded-full px-3 py-1 font-medium capitalize transition-all ${
                              analyticsTab === tab
                                ? "bg-gradient-to-r from-[#006CFF] to-[#00A3FF] text-white shadow-[0_0_12px_rgba(0,136,255,0.5)]"
                                : "text-slate-300 hover:text-white"
                            }`}
                          >
                            {tab}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection("analytics")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#1B4A8E] bg-[#04122B] px-3 py-1 text-[11px] font-medium text-slate-200 hover:border-[#0EA5FF]"
                    >
                      Countries
                      <ArrowRight className="size-3" />
                    </button>
                  </div>

                  <div className="mb-2 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-[#0EA5FF]" /> Users
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-[#10E59A]" /> Projects
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-[#A855F7]" /> Findings
                    </span>
                  </div>

                  <div className="grid items-center gap-4 lg:grid-cols-12">
                    <div className="lg:col-span-9">
                      <PlatformAnalyticsChart data={overview?.analytics ?? []} tab={analyticsTab} />
                    </div>
                    <div className="flex flex-row justify-between gap-3 lg:col-span-3 lg:flex-col">
                      {[
                        {
                          label: "Users",
                          val: (m?.total_users ?? 0).toLocaleString(),
                          delta: m?.users_growth ?? "0%",
                          icon: Users,
                          color: "text-emerald-400",
                          bg: "bg-emerald-500/15",
                        },
                        {
                          label: "Projects",
                          val: (m?.total_projects ?? 0).toLocaleString(),
                          delta: m?.projects_growth ?? "0%",
                          icon: Box,
                          color: "text-[#34D399]",
                          bg: "bg-teal-500/15",
                        },
                        {
                          label: "Findings",
                          val: (m?.total_findings ?? 0).toLocaleString(),
                          delta: m?.findings_growth ?? "0%",
                          icon: ShieldAlert,
                          color: "text-[#C084FC]",
                          bg: "bg-purple-500/15",
                        },
                      ].map((row) => {
                        const RIcon = row.icon;
                        return (
                          <div key={row.label} className="flex items-center gap-2.5">
                            <span
                              className={`flex size-9 shrink-0 items-center justify-center rounded-full ${row.bg} ${row.color}`}
                            >
                              <RIcon className="size-4" />
                            </span>
                            <div className="leading-tight">
                              <p className="text-[11px] font-medium text-emerald-400">
                                {row.delta} <span className="text-slate-300">{row.label}</span>
                              </p>
                              <p className="text-lg font-bold text-white tabular-nums">{row.val}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* System Status */}
                <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#10E59A]/40 bg-[#030E22]/90 pt-4 shadow-[0_0_26px_rgba(16,229,154,0.12)] xl:col-span-4">
                  <div className="space-y-4 px-4">
                    <div className="flex items-center justify-between">
                      <h2 className="flex items-center gap-2 text-base font-bold text-white">
                        <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                          <ShieldCheck className="size-4" />
                        </span>
                        System Status
                      </h2>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <span className="size-1.5 rounded-full bg-emerald-400" />
                        Healthy
                      </span>
                    </div>

                    <div className="flex flex-col items-center gap-4 sm:flex-row">
                      <UptimeRingGauge percent={m?.uptime ?? "99.98%"} />
                      <div className="w-full flex-1 space-y-2.5 text-xs">
                        {(overview?.services ?? []).map((svc) => (
                          <div key={svc.name} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 text-slate-200">
                              <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34D399]" />
                              {svc.name}
                            </span>
                            <span className="font-mono text-[11px] text-emerald-300">
                              {svc.status} <span className="text-slate-400">{svc.latency}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2">
                    <KpiSparkline id="sys-status" data={SPARK_PROJECTS} color="#10E59A" />
                  </div>
                </div>
              </section>

              {/* Row 3: Recent Activities / Top Projects / Active Users */}
              <section className="grid gap-4 lg:grid-cols-12">
                {/* Recent Activities */}
                <div className="rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-4 lg:col-span-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                      <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/20 text-[#38BDF8]">
                        <Activity className="size-3.5" />
                      </span>
                      Recent Activities
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection("audit")}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:text-white"
                    >
                      View All <ArrowRight className="size-3" />
                    </button>
                  </div>
                  <div className="space-y-3">
                    {filteredActivities.slice(0, 5).map((act) => (
                      <div key={act.id} className="flex items-center justify-between gap-3 text-xs">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className={`size-2.5 shrink-0 rounded-full ${DOT_TONES[act.tone] ?? DOT_TONES.blue}`} />
                          <span className="truncate text-slate-200">{act.text}</span>
                        </div>
                        <span className="shrink-0 text-[11px] text-slate-400">{act.time}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Projects */}
                <div className="rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-4 lg:col-span-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                      <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/20 text-[#38BDF8]">
                        <FolderKanban className="size-3.5" />
                      </span>
                      Top Projects
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection("projects")}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:text-white"
                    >
                      View All <ArrowRight className="size-3" />
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {filteredProjects.slice(0, 5).map((proj, idx) => {
                      const PIcon = PROJECT_ICON_MAP[idx % PROJECT_ICON_MAP.length];
                      return (
                        <div key={proj.id} className="flex items-center gap-2.5 text-xs">
                          <span className="w-3 text-slate-400">{idx + 1}</span>
                          <span
                            className={`flex size-6 shrink-0 items-center justify-center rounded-md ${PROJECT_ICON_BG[idx % PROJECT_ICON_BG.length]}`}
                          >
                            <PIcon className="size-3.5" />
                          </span>
                          <span className="min-w-0 flex-1 truncate font-medium text-slate-100">{proj.name}</span>
                          <span className="hidden shrink-0 text-[11px] text-slate-400 sm:inline">
                            {proj.tasks} tasks
                          </span>
                          <div className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-[#0C2147] sm:w-20">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${PROJECT_BAR_CLASSES[idx % PROJECT_BAR_CLASSES.length]}`}
                              style={{ width: `${proj.progress}%` }}
                            />
                          </div>
                          <span className="w-8 shrink-0 text-right font-mono text-[11px] text-slate-200 tabular-nums">
                            {proj.progress}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Active Users */}
                <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 pt-4 lg:col-span-3">
                  <div className="space-y-3 px-4">
                    <div className="flex items-center justify-between">
                      <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                        <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/20 text-[#38BDF8]">
                          <Users className="size-3.5" />
                        </span>
                        Active Users
                      </h2>
                      <button
                        type="button"
                        onClick={() => setSection("users")}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:text-white"
                      >
                        View All <ArrowRight className="size-3" />
                      </button>
                    </div>
                    <div className="flex items-center -space-x-2">
                      {displayUsers.map((u) => (
                        <div
                          key={u.id}
                          title={u.name}
                          className="flex size-9 items-center justify-center rounded-full border-2 border-[#030E22] bg-gradient-to-br from-[#0B3C82] to-[#041432] text-base"
                        >
                          {u.avatar}
                        </div>
                      ))}
                      {extraUsersCount > 0 && (
                        <div className="flex size-9 items-center justify-center rounded-full border-2 border-[#030E22] bg-[#0B234E] text-[11px] font-bold text-white">
                          +{extraUsersCount}
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-white tabular-nums">
                        {(m?.active_users ?? 0).toLocaleString()}
                      </p>
                      <p className="text-xs text-slate-300">
                        Active Users{" "}
                        <span className="ml-1 font-semibold text-emerald-400">↑ {m?.users_growth ?? "0%"}</span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-1">
                    <KpiSparkline id="active-users" data={SPARK_ACTIVE} color="#10E59A" />
                  </div>
                </div>
              </section>
            </>
          )}

          {/* OTA UPDATE PUSH CONSOLE (System Monitoring) */}
          {section === "monitoring" && overview && (
            <OtaPushPanel overview={overview} adminToken={adminToken} onRefresh={() => void loadData(range)} />
          )}

          {/* COPYRIGHT PROTECTION & LICENSE KEYS (Security Operations) */}
          {section === "security" && overview && (
            <CopyrightProtectionPanel
              overview={overview}
              keys={keys}
              violations={violations}
              adminToken={adminToken}
              onRefresh={() => void loadData(range)}
            />
          )}

          {/* USER MANAGEMENT */}
          {section === "users" && adminToken && (
            <div className="rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Platform Operators &amp; Accounts</h2>
                <span className="text-xs text-slate-400">{filteredUsers.length} accounts</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead className="border-b border-[#12356B] text-slate-400">
                    <tr>
                      <th className="py-2.5 pr-3">User</th>
                      <th className="py-2.5 pr-3">Role</th>
                      <th className="py-2.5 pr-3">Plan</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 pr-3">Last Active</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0F2A56]">
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex size-8 items-center justify-center rounded-full bg-[#092452] text-sm">
                              {u.avatar}
                            </span>
                            <div>
                              <p className="font-semibold text-white">{u.name}</p>
                              <p className="text-[11px] text-slate-400">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-slate-300">{u.role}</td>
                        <td className="py-3 pr-3 text-sky-300">{u.plan}</td>
                        <td className="py-3 pr-3">
                          <Badge
                            className={
                              u.status === "active"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-rose-500/20 text-rose-300"
                            }
                          >
                            {u.status}
                          </Badge>
                        </td>
                        <td className="py-3 pr-3 text-slate-400">{u.last_active}</td>
                        <td className="py-3 text-right">
                          {u.role !== "Super Admin" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void toggleBan(u.id)}
                              className="h-7 border-[#1A4B8F] text-[11px]"
                            >
                              {u.status === "banned" ? "Unban" : "Suspend"}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PROJECT MANAGEMENT */}
          {section === "projects" && adminToken && (
            <AdminProjectsPanel
              projects={filteredProjects}
              adminToken={adminToken}
              onRefresh={() => void loadData(range)}
            />
          )}

          {/* ANALYTICS & REPORTS */}
          {section === "analytics" && adminToken && (
            <div className="space-y-4 rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-white">Detailed FastAPI Analytics &amp; Reports</h2>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleExport("csv")}
                    className="border-[#1A4B8F]"
                  >
                    Export CSV
                  </Button>
                  <Button type="button" size="sm" onClick={() => handleExport("json")} className="bg-[#0070FF]">
                    Export JSON
                  </Button>
                </div>
              </div>
              <PlatformAnalyticsChart data={overview?.analytics ?? []} tab="overview" />
            </div>
          )}

          {/* LIVE NOTIFICATIONS */}
          {section === "notifications" && adminToken && (
            <AdminNotificationsPanel
              notifications={overview?.notifications ?? []}
              adminToken={adminToken}
              onRefresh={() => void loadData(range)}
            />
          )}

          {/* AUDIT LOGS */}
          {section === "audit" && adminToken && (
            <div className="rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Server-Side Audit Logs</h2>
                <span className="font-mono text-xs text-slate-400">{(overview?.audit_logs ?? []).length} entries</span>
              </div>
              <div className="space-y-2.5">
                {(overview?.audit_logs ?? []).length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#1B4A8E] py-8 text-center text-xs text-slate-400">
                    No audit entries recorded yet.
                  </p>
                ) : (
                  (overview?.audit_logs ?? []).map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#12356B] bg-[#020B1C]/80 px-4 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Badge
                          className={
                            log.status === "blocked"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-emerald-500/20 text-emerald-300"
                          }
                        >
                          {log.status}
                        </Badge>
                        <span className="font-mono text-sky-300">{log.action}</span>
                        <span className="text-white">{log.target}</span>
                        <span className="text-slate-400">by {log.actor}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">{new Date(log.at).toLocaleString()}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* BILLING & SUBSCRIPTIONS */}
          {section === "billing" && overview && (
            <AdminSubscriptionsPanel
              overview={overview}
              adminToken={adminToken}
              onRefresh={() => void loadData(range)}
            />
          )}

          {/* INTEGRATIONS / SETTINGS / SUPPORT */}
          {(section === "integrations" || section === "settings" || section === "support") && adminToken && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-5">
                <h2 className="text-base font-bold text-white">FastAPI Core Endpoints</h2>
                <p className="text-xs text-slate-300">
                  Connect your standalone Python FastAPI server by setting{" "}
                  <code className="text-sky-300">FASTAPI_SERVICE_URL</code> in your server environment.
                </p>
                <div className="space-y-1.5 rounded-xl border border-[#12356B] bg-[#020B1C] p-3 font-mono text-[11px] text-sky-200">
                  <p>GET /api/fast/admin/overview</p>
                  <p>POST /api/fast/admin/notifications/read-all</p>
                  <p>POST /api/fast/admin/projects</p>
                  <p>GET /api/fast/updates/latest</p>
                  <p>POST /api/fast/updates/push</p>
                  <p>GET /api/fast/copyright/status</p>
                </div>
                <Button asChild size="sm" className="bg-[#0070FF]">
                  <Link href="/system/settings">Open User Settings →</Link>
                </Button>
              </div>
              <div className="space-y-3 rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-5">
                <h2 className="text-base font-bold text-white">Live Engine Snapshot</h2>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-[#12356B] bg-[#020B1C] p-3">
                    <p className="text-slate-400">Version</p>
                    <p className="mt-0.5 font-mono font-bold text-white">v{overview?.version ?? "1.2.0"}</p>
                  </div>
                  <div className="rounded-xl border border-[#12356B] bg-[#020B1C] p-3">
                    <p className="text-slate-400">Copyright Guard</p>
                    <p className="mt-0.5 font-bold text-emerald-300">
                      {overview?.copyright.protected ? "Protected" : "Active"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#12356B] bg-[#020B1C] p-3">
                    <p className="text-slate-400">Active Licenses</p>
                    <p className="mt-0.5 font-mono font-bold text-sky-300">{m?.active_licenses ?? 0}</p>
                  </div>
                  <div className="rounded-xl border border-[#12356B] bg-[#020B1C] p-3">
                    <p className="text-slate-400">Unread Alerts</p>
                    <p className="mt-0.5 font-mono font-bold text-white">{unreadCount}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-300">
                  Mode: {overview?.proxy_mode === "fastapi-live" ? "Live FastAPI Proxy" : "Embedded FastAPI Core"} •
                  Est. MRR: ${(m?.estimated_mrr ?? 0).toLocaleString()}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setSection("monitoring")}
                    className="bg-gradient-to-r from-[#006CFF] to-[#00A3FF]"
                  >
                    Open OTA Push Console
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSection("security")}
                    className="border-[#1A4B8F]"
                  >
                    Manage Copyright Keys
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Glowing Banner ("Powerful. Secure. Scalable.") */}
          <section className="relative overflow-hidden rounded-2xl border border-[#0EA5FF]/40 bg-gradient-to-r from-[#03102B] via-[#062052] to-[#020B1E] px-5 py-4 shadow-[0_0_36px_rgba(0,119,255,0.2)] sm:px-6">
            {/* Subtle Masked Operator Art */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/landing/why-hacker.png"
              alt=""
              aria-hidden="true"
              width={424}
              height={256}
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute top-1/2 right-[18%] hidden h-[140px] w-auto -translate-y-1/2 object-contain opacity-65 mix-blend-screen [mask-image:linear-gradient(to_right,transparent,black_25%,black_75%,transparent)] md:block"
            />
            <div className="relative z-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#0EA5FF]/45 bg-[#062558]/80 text-[#38BDF8] shadow-[0_0_18px_rgba(14,165,255,0.45)]">
                  <ShieldCheck className="size-6" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                    Powerful. Secure. Scalable.
                  </h2>
                  <p className="text-xs text-slate-300 sm:text-sm">
                    Take full control of your KingEX platform with FastAPI updates &amp; copyright guards.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSection(section === "monitoring" ? "security" : "monitoring")}
                className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#006CFF] to-[#00A3FF] px-6 text-sm font-semibold text-white shadow-[0_0_26px_rgba(0,136,255,0.65)] transition-transform hover:scale-[1.02] sm:w-auto"
              >
                Go to Control Panel
                <ArrowRight className="size-4" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
