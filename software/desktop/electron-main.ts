/**
 * KingEX Desktop Shell (Electron)
 * Strictly restricts navigation to user workspace and subscription purchase routes.
 * Any attempt to visit /admin or admin API endpoints is blocked and redirected to /dashboard#subscriptions.
 */

const BLOCKED_ADMIN_PATHS = ["/admin", "/api/fast/admin", "/api/fast/updates/push", "/api/fast/copyright/policy"];

export interface DesktopWindowConfig {
  appUrl: string;
  startPath: string;
  subscriptionPath: string;
  allowAdminAccess: false;
  copyrightGuardEnabled: true;
  autoUpdateChannel: "stable";
}

export const DESKTOP_CONFIG: DesktopWindowConfig = {
  appUrl: process.env.KINGEX_APP_URL ?? "http://localhost:3000",
  startPath: "/dashboard",
  subscriptionPath: "/dashboard#subscriptions",
  allowAdminAccess: false,
  copyrightGuardEnabled: true,
  autoUpdateChannel: "stable",
};

export function isBlockedAdminUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl, DESKTOP_CONFIG.appUrl);
    const path = parsed.pathname.toLowerCase();
    return BLOCKED_ADMIN_PATHS.some((prefix) => path.startsWith(prefix));
  } catch {
    return true;
  }
}

export function attachNavigationGuard(webContents: {
  on: (event: "will-navigate", listener: (event: { preventDefault: () => void }, url: string) => void) => void;
  setWindowOpenHandler: (handler: (details: { url: string }) => { action: "allow" | "deny" }) => void;
  loadURL: (url: string) => Promise<void>;
}): void {
  webContents.on("will-navigate", (event, targetUrl) => {
    if (isBlockedAdminUrl(targetUrl)) {
      event.preventDefault();
      void webContents.loadURL(`${DESKTOP_CONFIG.appUrl}${DESKTOP_CONFIG.subscriptionPath}`);
    }
  });

  webContents.setWindowOpenHandler(({ url }) => {
    if (isBlockedAdminUrl(url)) {
      return { action: "deny" };
    }
    return { action: "allow" };
  });
}
