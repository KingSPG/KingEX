export type ReleaseChannel = "stable" | "beta" | "canary";

export interface FastApiRelease {
  version: string;
  channel: ReleaseChannel;
  target_versions: string;
  title: string;
  notes: string;
  rollout_percent: number;
  force_update: boolean;
  status: "published" | "active" | "paused" | "archived";
  checksum: string;
  size_mb: number;
  downloads: number;
  published_at: string;
  published_by: string;
}

export interface FastApiUpdateSettings {
  auto_update: boolean;
  channel: ReleaseChannel;
  verify_hmac: boolean;
  last_checked: string;
}

export interface FastApiUpdateCheck {
  current: string;
  previous: string;
  channel: ReleaseChannel;
  settings: FastApiUpdateSettings;
  has_update: boolean;
  latest: FastApiRelease | null;
  engine: string;
  checked_at: string;
  signature: string;
}

export interface FastApiCopyrightStatus {
  protected: boolean;
  engine: string;
  owner: string;
  version: string;
  manifest_hash: string;
  strict_anti_copy: boolean;
  block_context_menu: boolean;
  block_shortcuts: boolean;
  watermark_enabled: boolean;
  domain_enforcement: boolean;
  allowed_domains: string[];
  notice: string;
  active_licenses: number;
  blocked_events: number;
  signature: string;
}

export interface FastApiLicenseKey {
  id: string;
  label: string;
  key_prefix: string;
  domain: string;
  plan: "Starter" | "Pro Team" | "Enterprise";
  status: "active" | "revoked";
  created_at: string;
  last_verified_at: string | null;
}

export interface FastApiViolation {
  id: string;
  event: string;
  detail: string;
  path: string;
  origin: string;
  created_at: string;
}

export interface FastApiAdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "active" | "banned";
  plan: string;
  avatar: string;
  last_active: string;
}

export interface FastApiAdminProject {
  id: string;
  name: string;
  tasks: number;
  progress: number;
  status: string;
  color: string;
}

export interface FastApiActivity {
  id: string;
  tone: "blue" | "violet" | "rose" | "amber" | "emerald";
  text: string;
  time: string;
}

export interface FastApiAuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  status: string;
  at: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  detail: string;
  category: "security" | "billing" | "release" | "system" | "user";
  severity: "info" | "success" | "warning" | "critical";
  read: boolean;
  created_at: string;
}

export interface FastApiServiceHealth {
  name: string;
  status: "Online" | "Degraded" | "Offline";
  latency: string;
}

export interface FastApiAnalyticsPoint {
  label: string;
  users: number;
  projects: number;
  findings: number;
  traffic: number;
}

export type SubscriptionBillingCycle = "monthly" | "yearly";

export interface SubscriptionPlan {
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
  subscribers_count: number;
}

export interface SubscriptionPurchase {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  plan_id: SubscriptionPlan["id"];
  plan_name: string;
  billing_cycle: SubscriptionBillingCycle;
  amount: number;
  currency: "USD";
  status: "active" | "cancelled";
  payment_method: string;
  reference: string;
  created_at: string;
  expires_at: string;
}

export interface FastApiAdminOverview {
  version: string;
  previous_version: string;
  engine: string;
  proxy_mode: "fastapi-live" | "fastapi-embedded";
  range: string;
  metrics: {
    total_users: number;
    users_growth: string;
    active_users: number;
    banned_users: number;
    total_projects: number;
    projects_growth: string;
    running_projects: number;
    completed_projects: number;
    total_findings: number;
    findings_growth: string;
    critical_findings: number;
    high_findings: number;
    token_usage: string;
    token_growth: string;
    tokens_in: string;
    tokens_out: string;
    uptime: string;
    uptime_growth: string;
    active_subscriptions: number;
    estimated_mrr: number;
    blocked_events: number;
    active_licenses: number;
    total_releases: number;
  };
  analytics: FastApiAnalyticsPoint[];
  services: FastApiServiceHealth[];
  activities: FastApiActivity[];
  projects: FastApiAdminProject[];
  users: FastApiAdminUser[];
  audit_logs: FastApiAuditLog[];
  notifications: AdminNotification[];
  notifications_count: number;
  synced_at: string;
  copyright: FastApiCopyrightStatus;
  releases: FastApiRelease[];
  subscription_plans: SubscriptionPlan[];
  subscriptions: SubscriptionPurchase[];
  auth_status: {
    mode: "env" | "claim" | "password";
    initialized: boolean;
  };
}
