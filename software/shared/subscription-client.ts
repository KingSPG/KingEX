/**
 * KingEX Client Subscription SDK (Desktop & Mobile)
 * User-only endpoints: NO admin authentication, NO admin routes, NO pricing mutations.
 */

export type ClientBillingCycle = "monthly" | "yearly";

export interface ClientSubscriptionPlan {
  id: "starter" | "pro" | "enterprise";
  name: string;
  tagline: string;
  badge: string;
  monthly_price: number;
  yearly_price: number;
  currency: "USD";
  popular: boolean;
  enabled: boolean;
  features: string[];
  upcoming_features: string[];
  max_targets: string;
}

export interface ClientSubscriptionReceipt {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  plan_id: ClientSubscriptionPlan["id"];
  plan_name: string;
  billing_cycle: ClientBillingCycle;
  amount: number;
  currency: "USD";
  status: "active" | "cancelled";
  reference: string;
  created_at: string;
  expires_at: string;
}

export const BLOCKED_CLIENT_PREFIXES = [
  "/admin",
  "/api/fast/admin",
  "/api/fast/updates/push",
  "/api/fast/copyright/policy",
] as const;

export function isAllowedClientRoute(pathname: string): boolean {
  const normalized = pathname.trim().toLowerCase();
  return !BLOCKED_CLIENT_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

export class KingExSubscriptionClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  async listPlans(): Promise<ClientSubscriptionPlan[]> {
    const res = await fetch(`${this.baseUrl}/api/fast/subscriptions/plans`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load KingEX subscription plans.");
    const data = (await res.json()) as { plans?: ClientSubscriptionPlan[] };
    return data.plans ?? [];
  }

  async getActiveSubscription(userKey: string): Promise<ClientSubscriptionReceipt | null> {
    const res = await fetch(
      `${this.baseUrl}/api/fast/subscriptions/mine?user=${encodeURIComponent(userKey)}`,
      { cache: "no-store" },
    );
    if (!res.ok) throw new Error("Failed to verify active subscription.");
    const data = (await res.json()) as { subscription?: ClientSubscriptionReceipt | null };
    return data.subscription ?? null;
  }

  async purchaseSubscription(payload: {
    user_id: string;
    user_name: string;
    user_email: string;
    plan_id: ClientSubscriptionPlan["id"];
    billing_cycle: ClientBillingCycle;
    payment_method?: string;
  }): Promise<ClientSubscriptionReceipt> {
    const res = await fetch(`${this.baseUrl}/api/fast/subscriptions/purchase`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { subscription?: ClientSubscriptionReceipt; detail?: string };
    if (!res.ok || !data.subscription) {
      throw new Error(data.detail ?? "Subscription purchase failed.");
    }
    return data.subscription;
  }
}
