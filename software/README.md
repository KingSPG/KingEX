# KingEX Client Software Packages (Desktop & Mobile)

This directory contains the distributable client app configurations for **KingEX v1.2.0**:

- **`desktop/`** — Electron shell targeting Windows (`x64`), macOS (`arm64` / `x64`), and Linux (`x64`).
- **`mobile/`** — Capacitor wrapper targeting Android (`APK` / `AAB`) and iOS (`IPA`).
- **`shared/`** — Shared user-only subscription client SDK (no admin endpoints).

## Security Boundary (No Admin Access)

Both Desktop and Mobile builds are strictly **user-facing client apps**:
- `/admin` and all `/api/fast/admin/*` routes are **explicitly blocked** in navigation guards and route allowlists.
- Users can access their isolated workspace, OTA auto-updates, and **Subscription Purchase** (`/dashboard#subscriptions`).
- Super Admin controls, pricing management, license issuance, and OTA release pushing remain exclusively on the locked web Admin Panel.

## Quick Build Commands

### Desktop (Electron)
```bash
cd software/desktop
npm install
npm run dist:win     # Windows x64 installer
npm run dist:mac     # macOS arm64 / x64 DMG
npm run dist:linux   # Linux x64 AppImage / deb
```

### Mobile (Capacitor)
```bash
cd software/mobile
npm install
npx cap sync
npx cap open android # Android Studio (APK / AAB)
npx cap open ios     # Xcode (IPA)
```
