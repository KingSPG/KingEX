"use client";

import { useMemo, useState } from "react";

import { Bell, CheckCheck, CreditCard, Info, Rocket, ShieldAlert, Sparkles, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdminNotification } from "@/lib/fastapi-types";

interface AdminNotificationsPanelProps {
  notifications: AdminNotification[];
  adminToken: string | null;
  onRefresh: () => void;
}

type NotifFilter = "all" | "unread" | "security" | "billing" | "release";

function getCategoryIcon(category: AdminNotification["category"]) {
  if (category === "billing") return CreditCard;
  if (category === "release") return Rocket;
  if (category === "security") return ShieldAlert;
  if (category === "user") return UserCheck;
  return Info;
}

function getSeverityStyle(severity: AdminNotification["severity"]) {
  if (severity === "critical") return "border-rose-500/40 bg-rose-500/15 text-rose-300";
  if (severity === "warning") return "border-amber-500/40 bg-amber-500/15 text-amber-300";
  if (severity === "success") return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
  return "border-sky-500/40 bg-sky-500/15 text-sky-300";
}

export function AdminNotificationsPanel({ notifications, adminToken, onRefresh }: AdminNotificationsPanelProps) {
  const [filter, setFilter] = useState<NotifFilter>("all");
  const [busy, setBusy] = useState(false);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);
  const readCount = notifications.length - unreadCount;

  const filtered = useMemo(() => {
    if (filter === "unread") return notifications.filter((n) => !n.read);
    if (filter === "all") return notifications;
    return notifications.filter((n) => n.category === filter);
  }, [filter, notifications]);

  const authHeaders = adminToken ? { authorization: `Bearer ${adminToken}` } : undefined;

  const markRead = async (id: string) => {
    if (!adminToken) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/fast/admin/notifications/${encodeURIComponent(id)}/read`, {
        method: "POST",
        headers: authHeaders,
      });
      if (!res.ok) throw new Error("Failed to mark notification as read.");
      toast.success("Marked as read.");
      onRefresh();
    } catch {
      toast.error("Could not update notification.");
    } finally {
      setBusy(false);
    }
  };

  const markAllRead = async () => {
    if (!adminToken || unreadCount === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/fast/admin/notifications/read-all", {
        method: "POST",
        headers: authHeaders,
      });
      if (!res.ok) throw new Error("Failed to mark all as read.");
      toast.success("All notifications marked as read.");
      onRefresh();
    } catch {
      toast.error("Could not update notifications.");
    } finally {
      setBusy(false);
    }
  };

  const clearRead = async () => {
    if (!adminToken || readCount === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/fast/admin/notifications/clear-read", {
        method: "POST",
        headers: authHeaders,
      });
      if (!res.ok) throw new Error("Failed to clear read notifications.");
      toast.success("Cleared read notifications.");
      onRefresh();
    } catch {
      toast.error("Could not clear notifications.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-5 shadow-[0_0_28px_rgba(0,119,255,0.12)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl border border-[#0EA5FF]/40 bg-[#0EA5FF]/15 text-[#38BDF8]">
            <Bell className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-white">Live Notification Center</h2>
            <p className="text-xs text-slate-400">
              {unreadCount > 0
                ? `${unreadCount} unread alert${unreadCount === 1 ? "" : "s"} • persisted on server`
                : "All caught up — zero unread notifications"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={busy || unreadCount === 0}
            onClick={() => void markAllRead()}
            className="h-8 bg-gradient-to-r from-[#006CFF] to-[#00A3FF] text-xs font-semibold text-white"
          >
            <CheckCheck className="mr-1.5 size-3.5" />
            Mark All Read
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy || readCount === 0}
            onClick={() => void clearRead()}
            className="h-8 border-[#1B4A8E] text-xs text-slate-200 hover:bg-[#08204A]"
          >
            <Trash2 className="mr-1.5 size-3.5" />
            Clear Read ({readCount})
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#12356B] pb-3">
        {(
          [
            { id: "all", label: `All (${notifications.length})` },
            { id: "unread", label: `Unread (${unreadCount})` },
            { id: "security", label: "Security" },
            { id: "billing", label: "Billing" },
            { id: "release", label: "Releases" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
              filter === item.id
                ? "bg-[#0EA5FF] text-white shadow-[0_0_12px_rgba(14,165,255,0.45)]"
                : "border border-[#18407A] bg-[#04122B] text-slate-300 hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#1B4A8E] bg-[#020B1C]/60 py-12 text-center">
          <Sparkles className="size-6 text-emerald-400" />
          <p className="text-sm font-semibold text-white">No notifications in this view</p>
          <p className="text-xs text-slate-400">
            New security events, subscriptions, and OTA releases appear here live.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => {
            const Icon = getCategoryIcon(n.category);
            return (
              <div
                key={n.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:items-center ${
                  n.read
                    ? "border-[#12356B]/70 bg-[#020B1C]/50 opacity-70"
                    : "border-[#0EA5FF]/45 bg-[#051838]/85 shadow-[0_0_18px_rgba(14,165,255,0.12)]"
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border ${getSeverityStyle(n.severity)}`}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {!n.read && <span className="size-2 rounded-full bg-[#0EA5FF] shadow-[0_0_8px_#0EA5FF]" />}
                      <p className="text-sm font-semibold text-white">{n.title}</p>
                      <Badge className="border border-[#1B4A8E] bg-[#04122B] text-[10px] text-sky-300 capitalize">
                        {n.category}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-300">{n.detail}</p>
                    <p className="font-mono text-[10px] text-slate-400">{new Date(n.created_at).toLocaleString()}</p>
                  </div>
                </div>

                {!n.read ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void markRead(n.id)}
                    className="h-8 shrink-0 border-[#0EA5FF]/45 text-xs text-sky-200 hover:bg-[#0EA5FF]/20"
                  >
                    Mark Read
                  </Button>
                ) : (
                  <span className="shrink-0 text-[11px] font-medium text-emerald-400">Read</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
