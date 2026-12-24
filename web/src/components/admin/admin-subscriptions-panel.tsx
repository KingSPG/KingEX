"use client";

import { useState } from "react";

import { CreditCard, DollarSign, Save, Sparkles, TrendingUp, Users } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FastApiAdminOverview, SubscriptionPlan } from "@/lib/fastapi-types";

interface AdminSubscriptionsPanelProps {
  overview: FastApiAdminOverview;
  adminToken: string | null;
  onRefresh: () => void;
}

export function AdminSubscriptionsPanel({ overview, adminToken, onRefresh }: AdminSubscriptionsPanelProps) {
  const plans = overview.subscription_plans ?? [];
  const subscriptions = overview.subscriptions ?? [];
  const [drafts, setDrafts] = useState<Record<string, { monthly: string; yearly: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const totalSubscribers = plans.reduce((sum, p) => sum + p.subscribers_count, 0);
  const estimatedMrr = plans.reduce((sum, p) => sum + p.subscribers_count * Math.round(p.monthly_price * 0.85), 0);
  const yearlyCount = subscriptions.filter((s) => s.billing_cycle === "yearly" && s.status === "active").length;
  const activeOrders = subscriptions.filter((s) => s.status === "active").length;
  const yearlyMix = activeOrders > 0 ? Math.round((yearlyCount / activeOrders) * 100) : 0;

  const getDraft = (plan: SubscriptionPlan) =>
    drafts[plan.id] ?? { monthly: String(plan.monthly_price), yearly: String(plan.yearly_price) };

  const savePlan = async (plan: SubscriptionPlan, patch?: { enabled?: boolean }) => {
    if (!adminToken) {
      toast.error("Please unlock the Admin session above to edit subscription plans.");
      return;
    }
    const draft = getDraft(plan);
    const monthly = Number(draft.monthly);
    const yearly = Number(draft.yearly);
    if (!Number.isFinite(monthly) || monthly < 0 || !Number.isFinite(yearly) || yearly < 0) {
      toast.error("Enter valid non-negative prices.");
      return;
    }
    setSavingId(plan.id);
    try {
      const res = await fetch(`/api/fast/subscriptions/plans/${encodeURIComponent(plan.id)}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          monthly_price: monthly,
          yearly_price: yearly,
          ...(typeof patch?.enabled === "boolean" ? { enabled: patch.enabled } : {}),
        }),
      });
      const data = (await res.json()) as { detail?: string };
      if (!res.ok) {
        toast.error(data.detail ?? "Could not update subscription plan.");
        return;
      }
      toast.success(`${plan.name} updated.`);
      onRefresh();
    } catch {
      toast.error("Network error while updating plan.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Row */}
      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#0EA5FF]/40 bg-[#030E22]/90 p-4">
          <div className="flex items-center justify-between text-xs text-sky-300">
            <span>Estimated MRR</span>
            <DollarSign className="size-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white tabular-nums">${estimatedMrr.toLocaleString()}</p>
          <p className="text-[11px] text-emerald-400">Across Monthly &amp; Yearly tiers</p>
        </div>

        <div className="rounded-2xl border border-[#10E59A]/40 bg-[#030E22]/90 p-4">
          <div className="flex items-center justify-between text-xs text-emerald-300">
            <span>Total Subscribers</span>
            <Users className="size-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white tabular-nums">{totalSubscribers.toLocaleString()}</p>
          <p className="text-[11px] text-slate-300">{plans.filter((p) => p.enabled).length} active plans live</p>
        </div>

        <div className="rounded-2xl border border-[#A855F7]/40 bg-[#030E22]/90 p-4">
          <div className="flex items-center justify-between text-xs text-purple-300">
            <span>Yearly Plan Mix</span>
            <TrendingUp className="size-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white tabular-nums">{yearlyMix}%</p>
          <p className="text-[11px] text-slate-300">{activeOrders} recent active checkouts</p>
        </div>
      </div>

      {/* 3 Editable Plan Cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => {
          const draft = getDraft(plan);
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 ${
                plan.popular
                  ? "border-[#0EA5FF] bg-[#041639]/95 shadow-[0_0_28px_rgba(14,165,255,0.22)]"
                  : "border-[#14478F]/80 bg-[#030E22]/90"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white">{plan.name}</h3>
                    <p className="text-[11px] text-slate-400">
                      {plan.subscribers_count.toLocaleString()} subscribers • {plan.max_targets}
                    </p>
                  </div>
                  <Badge
                    className={plan.enabled ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"}
                  >
                    {plan.enabled ? "Active" : "Paused"}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1 text-[11px] text-slate-300">
                    <span>Monthly (USD)</span>
                    <input
                      type="number"
                      min={0}
                      value={draft.monthly}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [plan.id]: { ...draft, monthly: e.target.value },
                        }))
                      }
                      className="h-9 w-full rounded-xl border border-[#1B4A8E] bg-[#020A19] px-3 font-mono text-xs text-white outline-none focus:border-[#0EA5FF]"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] text-slate-300">
                    <span>Yearly (USD)</span>
                    <input
                      type="number"
                      min={0}
                      value={draft.yearly}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [plan.id]: { ...draft, yearly: e.target.value },
                        }))
                      }
                      className="h-9 w-full rounded-xl border border-[#1B4A8E] bg-[#020A19] px-3 font-mono text-xs text-white outline-none focus:border-[#0EA5FF]"
                    />
                  </label>
                </div>

                <div className="space-y-1.5 border-t border-[#12356B] pt-2.5">
                  <p className="flex items-center gap-1 text-[10px] font-semibold text-sky-300 uppercase">
                    <Sparkles className="size-3" /> Upcoming Roadmap Features
                  </p>
                  <ul className="space-y-1 text-[11px] text-slate-300">
                    {plan.upcoming_features.map((feat) => (
                      <li key={feat}>• {feat}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={savingId === plan.id}
                  onClick={() => void savePlan(plan)}
                  className="flex-1 bg-gradient-to-r from-[#006CFF] to-[#00A3FF] text-xs text-white"
                >
                  <Save className="mr-1.5 size-3.5" />
                  Save Prices
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={savingId === plan.id}
                  onClick={() => void savePlan(plan, { enabled: !plan.enabled })}
                  className="border-[#1A4B8F] text-xs"
                >
                  {plan.enabled ? "Pause" : "Enable"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Purchases Table */}
      <div className="rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <CreditCard className="size-4 text-[#38BDF8]" />
            Recent Subscriptions &amp; Purchases
          </h2>
          <span className="text-xs text-slate-400">{subscriptions.length} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#12356B] text-slate-400">
              <tr>
                <th className="py-2.5 pr-3">User</th>
                <th className="py-2.5 pr-3">Plan</th>
                <th className="py-2.5 pr-3">Cycle</th>
                <th className="py-2.5 pr-3">Amount</th>
                <th className="py-2.5 pr-3">Reference</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F2A56]">
              {subscriptions.map((sub) => (
                <tr key={sub.id}>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-white">{sub.user_name}</p>
                    <p className="text-[11px] text-slate-400">{sub.user_email}</p>
                  </td>
                  <td className="py-3 pr-3 text-sky-300">{sub.plan_name}</td>
                  <td className="py-3 pr-3 capitalize text-slate-200">{sub.billing_cycle}</td>
                  <td className="py-3 pr-3 font-mono text-white">${sub.amount}</td>
                  <td className="py-3 pr-3 font-mono text-[11px] text-slate-400">{sub.reference}</td>
                  <td className="py-3 pr-3">
                    <Badge
                      className={
                        sub.status === "active"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-slate-500/20 text-slate-300"
                      }
                    >
                      {sub.status}
                    </Badge>
                  </td>
                  <td className="py-3 text-right font-mono text-[11px] text-slate-400">
                    {new Date(sub.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
