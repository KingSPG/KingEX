"use client";

import { useCallback, useEffect, useState } from "react";

import { Check, CreditCard, Crown, Lock, Rocket, ShieldCheck, Sparkles, X, Zap } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { SubscriptionBillingCycle, SubscriptionPlan, SubscriptionPurchase } from "@/lib/fastapi-types";

const PLAN_STORAGE_PREFIX = "kingex_active_sub_";

function getPlanIcon(id: SubscriptionPlan["id"]) {
  if (id === "enterprise") return Crown;
  if (id === "pro") return Rocket;
  return ShieldCheck;
}

export function SubscriptionPlansSection() {
  const currentUser = useCurrentUser();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [activeSub, setActiveSub] = useState<SubscriptionPurchase | null>(null);
  const [cycle, setCycle] = useState<SubscriptionBillingCycle>("monthly");
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"Simulated Card" | "Simulated Bank" | "bKash / Nagad Demo">(
    "Simulated Card",
  );
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const userKey = currentUser.email || currentUser.id;

  const loadSubscriptions = useCallback(async () => {
    try {
      const [plansRes, mineRes] = await Promise.all([
        fetch("/api/fast/subscriptions/plans", { cache: "no-store" }),
        fetch(`/api/fast/subscriptions/mine?user=${encodeURIComponent(userKey)}`, { cache: "no-store" }),
      ]);
      if (plansRes.ok) {
        const data = (await plansRes.json()) as { plans: SubscriptionPlan[] };
        setPlans(data.plans ?? []);
      }
      if (mineRes.ok) {
        const data = (await mineRes.json()) as { subscription: SubscriptionPurchase | null };
        if (data.subscription) {
          setActiveSub(data.subscription);
          try {
            window.localStorage.setItem(`${PLAN_STORAGE_PREFIX}${userKey}`, JSON.stringify(data.subscription));
          } catch {
            // ignore storage errors
          }
          return;
        }
      }
      try {
        const cached = window.localStorage.getItem(`${PLAN_STORAGE_PREFIX}${userKey}`);
        if (cached) setActiveSub(JSON.parse(cached) as SubscriptionPurchase);
      } catch {
        // ignore storage errors
      }
    } catch {
      toast.error("Could not load subscription plans.");
    } finally {
      setLoading(false);
    }
  }, [userKey]);

  useEffect(() => {
    void loadSubscriptions();
  }, [loadSubscriptions]);

  const handleConfirmPurchase = async () => {
    if (!selectedPlan) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/fast/subscriptions/purchase", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          user_id: currentUser.id,
          user_name: currentUser.name,
          user_email: currentUser.email || `${currentUser.username}@kingex.local`,
          plan_id: selectedPlan.id,
          billing_cycle: cycle,
          payment_method: paymentMethod,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; subscription?: SubscriptionPurchase; detail?: string };
      if (!res.ok || !data.subscription) {
        toast.error(data.detail ?? "Subscription activation failed.");
        return;
      }
      setActiveSub(data.subscription);
      try {
        window.localStorage.setItem(`${PLAN_STORAGE_PREFIX}${userKey}`, JSON.stringify(data.subscription));
      } catch {
        // ignore storage errors
      }
      toast.success(`Activated ${data.subscription.plan_name} (${data.subscription.billing_cycle})!`);
      setSelectedPlan(null);
      void loadSubscriptions();
    } catch {
      toast.error("Network error while activating subscription.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="subscriptions"
      className="relative overflow-hidden rounded-2xl border border-[#14478F]/70 bg-gradient-to-b from-[#031029]/95 via-[#020A1E]/95 to-[#010715]/95 p-5 shadow-[0_0_32px_rgba(0,119,255,0.16)] sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-56 w-80 rounded-full bg-[#0EA5FF]/15 blur-[100px]"
      />

      <div className="relative z-10 space-y-6">
        {/* Header + Monthly/Yearly Switch */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="border border-[#0EA5FF]/40 bg-[#0EA5FF]/15 text-[#7DD3FC]">
                <Sparkles className="mr-1 size-3" />
                KingEX Subscriptions
              </Badge>
              {activeSub && (
                <Badge className="border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                  Active Plan: {activeSub.plan_name} ({activeSub.billing_cycle})
                </Badge>
              )}
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              Upgrade Your Offensive Security Workspace
            </h2>
            <p className="max-w-2xl text-xs text-slate-300 sm:text-sm">
              Choose Monthly or Yearly billing to unlock higher capacity, FastAPI license protection, and upcoming AI
              automation modules as they roll out automatically.
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-1 rounded-full border border-[#1B4A8E] bg-[#04122B]/90 p-1">
            <button
              type="button"
              onClick={() => setCycle("monthly")}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                cycle === "monthly"
                  ? "bg-gradient-to-r from-[#006CFF] to-[#00A3FF] text-white shadow-[0_0_16px_rgba(0,136,255,0.5)]"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle("yearly")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                cycle === "yearly"
                  ? "bg-gradient-to-r from-[#006CFF] to-[#00A3FF] text-white shadow-[0_0_16px_rgba(0,136,255,0.5)]"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Yearly
              <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* 3 Tier Cards */}
        {loading ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-96 animate-pulse rounded-2xl border border-[#12356B] bg-[#04122B]/60" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {plans.map((plan) => {
              const Icon = getPlanIcon(plan.id);
              const price = cycle === "yearly" ? plan.yearly_price : plan.monthly_price;
              const perMonth = cycle === "yearly" ? (plan.yearly_price / 12).toFixed(0) : null;
              const isCurrent =
                activeSub?.status === "active" && activeSub.plan_id === plan.id && activeSub.billing_cycle === cycle;

              return (
                <div
                  key={plan.id}
                  className={`relative flex flex-col justify-between rounded-2xl border p-5 transition-transform hover:-translate-y-0.5 ${
                    plan.popular
                      ? "border-[#0EA5FF] bg-gradient-to-b from-[#07265A]/90 via-[#041536]/95 to-[#020A1E] shadow-[0_0_32px_rgba(14,165,255,0.28)]"
                      : "border-[#14407F]/80 bg-[#031026]/90"
                  } ${plan.enabled ? "" : "opacity-60"}`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex size-10 items-center justify-center rounded-xl border ${
                            plan.popular
                              ? "border-[#0EA5FF]/60 bg-[#0EA5FF]/20 text-[#7DD3FC]"
                              : "border-[#1E4B8A] bg-[#07204A] text-sky-300"
                          }`}
                        >
                          <Icon className="size-5" />
                        </span>
                        <div>
                          <h3 className="text-base font-bold text-white">{plan.name}</h3>
                          <p className="text-[11px] text-sky-300">{plan.max_targets}</p>
                        </div>
                      </div>
                      <Badge
                        className={
                          plan.popular
                            ? "bg-gradient-to-r from-[#006CFF] to-[#00A3FF] text-white"
                            : "border border-[#1E4B8A] bg-[#071D42] text-slate-200"
                        }
                      >
                        {plan.badge}
                      </Badge>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-300">{plan.tagline}</p>

                    <div className="rounded-xl border border-[#123A74] bg-[#020A19]/80 px-3.5 py-3">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold tracking-tight text-white tabular-nums">${price}</span>
                        <span className="text-xs text-slate-400">/ {cycle === "yearly" ? "year" : "month"}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-emerald-300">
                        {perMonth
                          ? `Equivalent to $${perMonth}/month • Billed annually`
                          : "Flexible monthly billing • Cancel anytime"}
                      </p>
                    </div>

                    {/* Active Features */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Included Now</p>
                      <ul className="space-y-1.5">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2 text-xs text-slate-200">
                            <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Upcoming Advanced Roadmap */}
                    <div className="space-y-2 border-t border-[#12356B] pt-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#38BDF8] uppercase">
                        <Zap className="size-3" />
                        Upcoming Advanced Modules
                      </p>
                      <ul className="space-y-1.5">
                        {plan.upcoming_features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2 text-xs text-slate-300">
                            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-amber-300" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-5">
                    <Button
                      type="button"
                      disabled={!plan.enabled || isCurrent}
                      onClick={() => setSelectedPlan(plan)}
                      className={`h-10 w-full rounded-xl text-xs font-semibold ${
                        isCurrent
                          ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                          : plan.popular
                            ? "bg-gradient-to-r from-[#006CFF] to-[#00A3FF] text-white shadow-[0_0_22px_rgba(0,136,255,0.55)] hover:opacity-95"
                            : "border border-[#1E5BB5] bg-[#06204C] text-white hover:bg-[#0A2F6C]"
                      }`}
                    >
                      {!plan.enabled
                        ? "Temporarily Paused"
                        : isCurrent
                          ? "Current Active Plan"
                          : `Subscribe to ${plan.name}`}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          <Lock className="size-3.5 text-sky-400" />
          Subscriptions sync instantly with your KingEX account and Admin Panel. Demo checkout is simulated — no real
          payment card details are collected or stored.
        </p>
      </div>

      {/* Checkout Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-[#0EA5FF]/60 bg-[#031029] p-6 shadow-[0_0_48px_rgba(0,119,255,0.35)]">
            <button
              type="button"
              aria-label="Close checkout"
              onClick={() => setSelectedPlan(null)}
              className="absolute top-4 right-4 rounded-lg border border-[#1B4A8E] p-1.5 text-slate-300 hover:text-white"
            >
              <X className="size-4" />
            </button>

            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#0EA5FF]/20 text-[#38BDF8]">
                  <CreditCard className="size-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-white">Confirm Subscription</h3>
                  <p className="text-xs text-slate-400">
                    {selectedPlan.name} • {cycle === "yearly" ? "Yearly Billing" : "Monthly Billing"}
                  </p>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[#123A74] bg-[#020A19] p-3.5 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Account</span>
                  <span className="font-medium text-white">{currentUser.email || currentUser.name}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Billing Cycle</span>
                  <span className="font-semibold text-sky-300 capitalize">{cycle}</span>
                </div>
                <div className="flex justify-between border-t border-[#12356B] pt-2 text-sm font-bold text-white">
                  <span>Total Due</span>
                  <span className="tabular-nums">
                    ${cycle === "yearly" ? selectedPlan.yearly_price : selectedPlan.monthly_price} USD
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Payment Method (Simulated)</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(["Simulated Card", "Simulated Bank", "bKash / Nagad Demo"] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`rounded-xl border px-2.5 py-2 text-[11px] font-medium transition-colors ${
                        paymentMethod === method
                          ? "border-[#0EA5FF] bg-[#0EA5FF]/20 text-white"
                          : "border-[#18407A] bg-[#04122B] text-slate-300 hover:border-[#0EA5FF]/50"
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <p className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                Simulated checkout for demo testing — ready to connect your live payment gateway without storing card
                numbers here.
              </p>

              <div className="flex gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedPlan(null)}
                  className="flex-1 border-[#1B4A8E] text-slate-200"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleConfirmPurchase()}
                  className="flex-1 bg-gradient-to-r from-[#006CFF] to-[#00A3FF] font-semibold text-white shadow-[0_0_20px_rgba(0,136,255,0.5)]"
                >
                  {submitting ? "Activating..." : "Activate Plan"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
