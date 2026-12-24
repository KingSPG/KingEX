const TOKEN_KEY = "artex_token";
const ACCOUNTS_KEY = "kingex_accounts";
const PROFILE_PREFIX = "kingex_profile_";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60; // 7 days (seconds)

export const PROFILE_UPDATED_EVENT = "kingex:profile-updated";

export const DEFAULT_EMOJI_AVATARS = [
  { id: "shield", emoji: "🛡️", label: "Shield", gradient: "from-sky-500/30 to-blue-700/40" },
  { id: "crown", emoji: "👑", label: "Crown", gradient: "from-amber-400/30 to-blue-700/40" },
  { id: "ninja", emoji: "🥷", label: "Operator", gradient: "from-slate-500/35 to-indigo-800/45" },
  { id: "robot", emoji: "🤖", label: "Bot", gradient: "from-cyan-400/30 to-blue-800/45" },
  { id: "eagle", emoji: "🦅", label: "Eagle", gradient: "from-sky-400/30 to-slate-800/45" },
  { id: "wolf", emoji: "🐺", label: "Wolf", gradient: "from-indigo-400/30 to-slate-800/45" },
  { id: "bolt", emoji: "⚡", label: "Strike", gradient: "from-amber-400/30 to-sky-700/45" },
  { id: "lock", emoji: "🔐", label: "Cipher", gradient: "from-emerald-400/30 to-blue-800/45" },
  { id: "laptop", emoji: "💻", label: "Terminal", gradient: "from-blue-400/30 to-indigo-900/45" },
  { id: "target", emoji: "🎯", label: "Scope", gradient: "from-rose-400/30 to-blue-800/45" },
  { id: "dragon", emoji: "🐉", label: "Dragon", gradient: "from-emerald-400/30 to-teal-800/45" },
  { id: "fox", emoji: "🦊", label: "RedFox", gradient: "from-orange-400/30 to-rose-800/45" },
] as const;

export function isImageAvatar(avatar?: string): boolean {
  if (!avatar) return false;
  return (
    avatar.startsWith("data:") ||
    avatar.startsWith("http://") ||
    avatar.startsWith("https://") ||
    avatar.startsWith("/")
  );
}

export function getEmojiAvatarGradient(emoji: string): string {
  return DEFAULT_EMOJI_AVATARS.find((item) => item.emoji === emoji)?.gradient ?? "from-sky-500/30 to-blue-700/40";
}

export interface CurrentUser {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar: string;
  role: string;
}

export function isAdminUser(user?: CurrentUser | null): boolean {
  if (!user) return false;
  if (user.id === "1") return true;
  if (user.username.toLowerCase() === "kingex") return true;
  if (user.email.toLowerCase() === "delowarhossenspg@gmail.com") return true;
  if (user.role.toLowerCase() === "super admin" || user.role.toLowerCase() === "super_admin") return true;
  return false;
}

export interface RegisteredAccount {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  avatar?: string;
  password: string;
  createdAt: string;
}

export interface UserProfileOverride {
  name?: string;
  role?: string;
  avatar?: string;
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function createSessionToken(user: {
  id?: string;
  username: string;
  name?: string;
  email?: string;
  role?: string;
}): string {
  const header = encodeBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = encodeBase64Url(
    JSON.stringify({
      id: user.id ?? "1",
      sub: user.username,
      name: user.name ?? user.username,
      email: user.email ?? "",
      role: user.role ?? "operator",
      iat: Math.floor(Date.now() / 1000),
    }),
  );
  return `${header}.${payload}.kingex-session`;
}

export function readRegisteredAccounts(): RegisteredAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function readUserProfileOverride(userId: string): UserProfileOverride {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(`${PROFILE_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function saveUserProfileOverride(userId: string, patch: UserProfileOverride): void {
  if (typeof window === "undefined") return;
  const current = readUserProfileOverride(userId);
  const next: UserProfileOverride = { ...current, ...patch };
  localStorage.setItem(`${PROFILE_PREFIX}${userId}`, JSON.stringify(next));

  // Keep matching registered account record synced when present.
  const accounts = readRegisteredAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx >= 0) {
    accounts[idx] = {
      ...accounts[idx],
      name: next.name?.trim() || accounts[idx].name,
      role: next.role?.trim() || accounts[idx].role,
      avatar: next.avatar ?? accounts[idx].avatar,
    };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  }

  window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hashSyncFallback(value: string): string {
  let h1 = 0xdeadbeef ^ value.length;
  let h2 = 0x41c6ce57 ^ value.length;
  for (let i = 0; i < value.length; i++) {
    const ch = value.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, "0")}${(h1 >>> 0).toString(16).padStart(8, "0")}`;
}

export async function hashLocalPassword(password: string, existingSalt?: string): Promise<string> {
  const salt =
    existingSalt ??
    (typeof crypto !== "undefined" && crypto.getRandomValues
      ? toHex(crypto.getRandomValues(new Uint8Array(12)).buffer)
      : Math.random().toString(36).slice(2, 14));
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest("SHA-256", encoded);
    return `sha256:${salt}:${toHex(digest)}`;
  }
  return `fb:${salt}:${hashSyncFallback(`${salt}:${password}`)}`;
}

export function hashLocalPasswordSync(password: string, existingSalt?: string): string {
  const salt =
    existingSalt ??
    (typeof crypto !== "undefined" && crypto.getRandomValues
      ? toHex(crypto.getRandomValues(new Uint8Array(12)).buffer)
      : Math.random().toString(36).slice(2, 14));
  // Iterative salted mixing so passwords are never stored in plain text in localStorage
  let acc = `${salt}:${password}`;
  for (let round = 0; round < 64; round++) {
    acc = `${hashSyncFallback(`${round}:${acc}`)}${hashSyncFallback(`${acc}:${salt}:${round}`)}`;
  }
  return `kxs:${salt}:${acc}`;
}

export function verifyLocalPasswordSync(password: string, stored: string): boolean {
  if (stored.startsWith("kxs:")) {
    const parts = stored.split(":");
    if (parts.length !== 3) return false;
    return hashLocalPasswordSync(password, parts[1]) === stored;
  }
  if (stored.startsWith("fb:")) {
    const parts = stored.split(":");
    if (parts.length !== 3) return false;
    return `fb:${parts[1]}:${hashSyncFallback(`${parts[1]}:${password}`)}` === stored;
  }
  return stored === password;
}

export async function verifyLocalPassword(password: string, stored: string): Promise<boolean> {
  if (stored.startsWith("sha256:")) {
    const parts = stored.split(":");
    if (parts.length !== 3) return false;
    const expected = await hashLocalPassword(password, parts[1]);
    return expected === stored;
  }
  return verifyLocalPasswordSync(password, stored);
}

export function saveRegisteredAccount(input: {
  name: string;
  username: string;
  email: string;
  role: string;
  avatar?: string;
  password: string;
}): RegisteredAccount {
  const accounts = readRegisteredAccounts();
  const normalizedUsername = input.username.trim();
  const normalizedEmail = input.email.trim().toLowerCase();
  const duplicate = accounts.find(
    (a) => a.username.toLowerCase() === normalizedUsername.toLowerCase() || a.email.toLowerCase() === normalizedEmail,
  );
  if (duplicate) {
    throw new Error("An account with this username or email already exists");
  }
  const avatar = input.avatar || DEFAULT_EMOJI_AVATARS[0].emoji;
  const account: RegisteredAccount = {
    id: `usr_${Date.now()}`,
    name: input.name.trim(),
    username: normalizedUsername,
    email: normalizedEmail,
    role: input.role || "Security Engineer",
    avatar,
    password:
      input.password.startsWith("kxs:") ||
      input.password.startsWith("sha256:") ||
      input.password.startsWith("fb:")
        ? input.password
        : hashLocalPasswordSync(input.password),
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
  saveUserProfileOverride(account.id, { name: account.name, role: account.role, avatar });
  return account;
}

export const auth = {
  hasStoredSession(): boolean {
    if (typeof window === "undefined") return false;
    return Boolean(localStorage.getItem(TOKEN_KEY));
  },

  getToken(): string | null {
    if (typeof window === "undefined") return null;
    // Mock demo: no real login; return a fake token so the route guard passes and goes straight to the main UI.
    return localStorage.getItem(TOKEN_KEY) ?? (process.env.NEXT_PUBLIC_MOCK === "1" ? "mock-demo" : null);
  },

  setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
    // Also write a cookie so the Next.js middleware can read it server-side
    document.cookie = `${TOKEN_KEY}=${encodeURIComponent(token)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  },

  clearToken(): void {
    localStorage.removeItem(TOKEN_KEY);
    document.cookie = `${TOKEN_KEY}=; path=/; max-age=0`;
  },

  // Parse the current user from the JWT payload and merge saved profile overrides (avatar/name/role).
  getCurrentUser(): CurrentUser | null {
    const token = this.getToken();
    if (!token) return null;
    const defaultAvatar = DEFAULT_EMOJI_AVATARS[0].emoji;
    try {
      const parts = token.split(".");
      if (parts.length !== 3) {
        const override = readUserProfileOverride("1");
        return {
          id: "1",
          name: override.name || "KingEX",
          username: "kingex",
          email: "operator@kingex.local",
          avatar: override.avatar || defaultAvatar,
          role: override.role || "operator",
        };
      }
      const payload = JSON.parse(decodeBase64Url(parts[1]));
      const id = String(payload.id ?? "1");
      const username: string = payload.sub ?? "KingEX";
      const override = readUserProfileOverride(id);
      const account = readRegisteredAccounts().find((a) => a.id === id);
      return {
        id,
        name: override.name || account?.name || payload.name || username,
        username,
        email: typeof payload.email === "string" ? payload.email : "",
        avatar: override.avatar || account?.avatar || defaultAvatar,
        role: override.role || account?.role || (typeof payload.role === "string" ? payload.role : "operator"),
      };
    } catch {
      return null;
    }
  },
};
