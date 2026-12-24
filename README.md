<div align="center">

<img src="web/public/kingex-icon.jpg" alt="KingEX Logo" width="110" style="border-radius: 24px; box-shadow: 0 0 40px rgba(14,165,255,0.45); margin-bottom: 12px;">

# KingEX — Autonomous Penetration Testing Platform

### Next-Generation Multi-Agent Offensive Security That Keeps Its Receipts.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue.svg)](LICENSE)
[![Version: 1.2.0](https://img.shields.io/badge/Version-1.2.0-0ea5ff.svg)](CHANGELOG.md)
[![TypeScript: Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](web/tsconfig.json)
[![Go 1.26](https://img.shields.io/badge/Go-1.26-00ADD8.svg?logo=go&logoColor=white)](go.mod)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black.svg?logo=nextdotjs&logoColor=white)](web/package.json)
[![FastAPI Core](https://img.shields.io/badge/FastAPI-Core%20Engine-009688.svg?logo=fastapi&logoColor=white)](fastapi_service/)
[![Sponsor KingEX](https://img.shields.io/badge/Sponsor-Commercial%20License-ea4aaa.svg?logo=githubsponsors&logoColor=white)](#-commercial-use--sponsorship-licensing)

<br/>

**KingEX** is an open-source, source-audited autonomous penetration testing platform. It coordinates multi-agent specialist teams to systematically explore attack surfaces, run real industry security tools, drive headless browser automation, capture verified HTTP evidence, and bind findings to exact cryptographic receipts.

[Overview & UI](#-platform-preview--screenshots) • [Features](#-key-capabilities) • [Quick Start](#-quick-start) • [Architecture](#-architecture) • [Commercial Sponsorship](#-commercial-use--sponsorship-licensing) • [Ethics & Disclosure](#-responsible-disclosure--ethics)

---

### 🌐 Home Landing & Architecture Overview

<img src="assets/screenshots/kingex-landing-hero.png" alt="KingEX Hero Landing Page and Multi-Agent Pentesting System" width="100%" style="border-radius: 16px; border: 1px solid rgba(14, 165, 255, 0.35); box-shadow: 0 10px 40px rgba(0, 0, 0, 0.8);">

---

</div>

## 📸 Platform Preview & Screenshots

Explore the rich visual interfaces and dedicated control consoles built into KingEX v1.2.0:

### 1. 🛡️ Interactive Operator Dashboard (Bright Mode)

The primary workspace for security researchers and red teams to configure goals, inspect live concurrent workers, replay HTTP traffic in the Repeater, trace asset graphs, and review evidence-backed findings.

<img src="assets/screenshots/kingex-user-dashboard.png" alt="KingEX User Operator Dashboard in Bright Mode" width="100%" style="border-radius: 14px; border: 1px solid rgba(14, 165, 255, 0.3); box-shadow: 0 8px 32px rgba(0, 110, 255, 0.25);">

- **Real-Time Task Monitoring**: Live active tasks, status progression, and sub-worker exploration trees.
- **Confirmed Findings with Cryptographic Receipts**: Categorized severity (Critical, High, Medium, Low) bound directly to verifiable HTTP traffic.
- **Token Analytics & LLM Usage**: Real-time prompt/completion tracking across multi-model worker pools.
- **Security Metrics & Tool Integrations**: Integrated HUD for Nmap, Sqlmap, Metasploit, Burp Suite, Wireshark, Aircrack-ng, Nessus, and OpenVAS.

---

### 2. ⚡ Super Admin Management & FastAPI Control Center

Dedicated, authenticated administration portal (`/admin`) for platform operators to manage subscriptions, audit server events, push signed OTA releases, issue copyright license keys, and track global fleet analytics.

<img src="assets/screenshots/kingex-admin-dashboard.png" alt="KingEX Super Admin Console and System Analytics" width="100%" style="border-radius: 14px; border: 1px solid rgba(16, 229, 154, 0.3); box-shadow: 0 8px 32px rgba(16, 229, 154, 0.18);">

- **Holographic Earth Fleet Telemetry**: Live overview of platform operators, active penetration test projects, and blocked intrusion events.
- **Structured Grouped Navigation**: Clean organization divided into *Overview*, *Management*, *Security & Releases*, *Insights & Logs*, and *System*.
- **Live Auto-Sync & Real Metrics**: 15s automatic synchronization with server disk persistence (`web/.kingex-data/kingex-store.json`) and instant notification badge updates.
- **OTA Updates & Copyright Enforcement**: Real-time FastAPI core bridge to deliver signed software updates and verify copyright domain enforcement.

---

## 🌟 Key Capabilities

- **Autonomous Multi-Agent Orchestration**: Goals Agent, Event-Driven Planner, and concurrent Specialist Workers (scaling 1–50 across multi-model pools).
- **Cryptographic & Traffic Proof Receipts**: Every verified finding is bound to raw HTTP request/response exchanges, screenshots, and deterministic reproduction steps.
- **Burp-Style Repeater & Identity Diffing**: Embedded MITM proxy with FTS5 search, raw repeater, and `diff_identity` for automated BOLA/IDOR verification.
- **FastAPI Core Engine**: Real-time persisted state, signed OTA update delivery, license key protection, and structured Super Admin control panel.
- **Triple Theme Experience**: Clean **Bright Mode** (default luminous cyber theme), plus Dark and Light modes.
- **Isolated User Workspaces**: Non-admin operators receive zero-data private workspaces; Super Admin panel is strictly authenticated.
- **Cross-Platform Software Suite**: Web Console + Electron Desktop shell (`software/desktop`) + Capacitor Mobile client (`software/mobile`).

---

## 💎 Commercial Use & Sponsorship Licensing

KingEX is released as **Free and Open Source Software (FOSS)** under the **[GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)** for the community, security researchers, educators, and personal non-profit use.

### 🏢 Commercial Sponsorship & Commercial Licensing

Under the AGPL-3.0, any organization that runs or modifies KingEX as a network service must provide the complete corresponding source code of their modifications to all users interacting with the service.

For enterprises, commercial penetration testing firms, managed security service providers (MSSPs), and SaaS vendors who wish to:
1. **Use KingEX in commercial client engagements** or internal proprietary environments without open-sourcing internal customizations or custom toolchains.
2. **Embed KingEX into commercial products, private clouds, or client deliverables**.
3. **Receive a Commercial Exemption & Proprietary License Grant** exempting your organization from AGPL-3.0 copyleft obligations.
4. **Access dedicated technical onboarding, priority security advisories, signed OTA release builds, and enterprise support**.

We offer **Commercial Sponsorship Tiers** that grant an official **KingEX Commercial License**.

---

### 📊 Sponsorship & License Comparison

| Capability / Entitlement | Community Open Source (AGPL-3.0) | Commercial Sponsor (Starter Pro) | Commercial Sponsor (Red Team Pro) | Enterprise Command (Gold Sponsor) |
| :--- | :---: | :---: | :---: | :---: |
| **Price / Term** | **Free ($0)** | **$49 / month** ($470/yr) | **$149 / month** ($1,430/yr) | **$499 / month** ($4,790/yr) |
| **Personal & Academic Research** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes |
| **Open Source Contributions** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes |
| **Commercial Engagement Rights** | ⚠️ AGPL-3.0 rules apply | ✅ **Commercial License Grant** | ✅ **Commercial License Grant** | ✅ **Commercial License Grant** |
| **Proprietary Private Modifications** | ❌ Must publish source | ✅ **Private & Closed-Source** | ✅ **Private & Closed-Source** | ✅ **Private & Closed-Source** |
| **Target Workspaces** | Up to 3 | Up to 15 concurrent | Up to 50 concurrent | **Unlimited concurrent** |
| **Worker Concurrency** | 2 Workers | 8 Concurrent Workers | 24 Concurrent Workers | **50+ Unlimited Workers** |
| **Signed OTA Updates** | Manual build | ✅ Automated OTA push | ✅ Automated OTA push | ✅ Priority Canary & OTA |
| **Desktop & Mobile Distribution** | Build from source | ✅ Distributable binaries | ✅ Distributable binaries | ✅ Custom branded builds |
| **OAST & SSRF Callbacks** | Loopback only | Loopback + OAST token | Multi-domain OAST fabric | Dedicated OAST cluster |
| **Support & SLA** | Community GitHub Issues | Email Support (48h) | Priority Slack/Email (24h) | **Dedicated SLA (4h) + Onboarding** |

---

### 🤝 How to Sponsor & Inquire About Commercial Licensing

If your organization is interested in sponsoring KingEX or securing a commercial license, please contact us directly:

- **Official Commercial Sponsorship Email**: **[delowarhossenpathan@gmail.com](mailto:delowarhossenpathan@gmail.com)**
- **Email Subject**: `[KingEX Commercial Sponsorship Inquiry] - <Your Organization Name>`
- **GitHub Sponsors**: [Sponsor @delowarhossenspg on GitHub](https://github.com/sponsors/delowarhossenspg)
- **In-App Dashboard Subscription**: Navigate to `/dashboard#subscriptions` or `/admin` in your running instance to activate license keys directly.

Upon sponsorship approval, your organization will receive:
- An official **Commercial License Certificate** registered to your corporate domain.
- Exemption from AGPL-3.0 network copyleft requirements.
- Direct access to private enterprise repositories, priority feature roadmap requests, and dedicated technical support.

---

## 🚀 Quick Start

### 1. Run with Docker Compose (Recommended)

```bash
# Clone the repository
git clone https://github.com/delowarhossenspg/KingEX.git
cd KingEX

# Configure environment secrets
cp .env.safe.example .env.safe
chmod 600 .env.safe

# Start PostgreSQL and KingEX engine
docker compose --env-file .env.safe -f docker-compose.safe.yml up -d --build
```

Open **`http://127.0.0.1:8787`** in your browser. On first boot, complete the initial Super Admin password setup.

### 2. Run Web Console Locally (Development)

```bash
# Install Web Dependencies
cd web
npm install

# Start Next.js Development Server (Port 3000)
npm run dev
```

Open **`http://localhost:3000`** to access the KingEX Web Console in Bright Mode.

### 3. Run FastAPI Python Service

```bash
cd fastapi_service
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 main.py
```

The FastAPI service runs on `http://127.0.0.1:8000` and provides signed update feeds, copyright enforcement, and license validation.

---

## 🏛 Architecture

```mermaid
flowchart TD
    subgraph UI ["Client Interfaces"]
        WEB["Next.js 16 Web Console<br/>(Bright / Dark / Light)"]
        DESK["Electron Desktop<br/>(Windows · macOS · Linux)"]
        MOB["Capacitor Mobile<br/>(Android · iOS)"]
    end

    subgraph CORE ["KingEX Multi-Agent Platform"]
        GOAL["Goals Agent<br/>(Objectives & Scopes)"]
        PLAN["Event-Driven Planner<br/>(Exploration Graph)"]
        WORK["Concurrent Workers (1–50)<br/>Multi-Model Pool"]
        REP["Burp-Style Repeater<br/>& diff_identity IDOR Engine"]
        FAST["FastAPI Security & OTA Engine<br/>(License Keys · Audit · Persistence)"]
    end

    subgraph TARGET ["Testing Boundary"]
        MITM["MITM Recording Proxy<br/>(SQLite FTS5 + HAR 1.2)"]
        AUDIT["Target Web Application<br/>(Authorized Scope Only)"]
    end

    WEB & DESK & MOB --> GOAL
    GOAL --> PLAN
    PLAN --> WORK
    WORK --> MITM
    MITM --> AUDIT
    WORK --> FAST
    FAST --> REP
```

---

## 🛡 Security & Super Admin Isolation

KingEX enforces strict boundary security:
- **Zero-Data New Accounts**: Any operator registering a new account starts with a fresh, isolated workspace containing zero findings, zero private projects, and zero target history.
- **Admin Authentication Gate**: All privileged endpoints (`/api/fast/admin/*`, `/api/fast/copyright/keys`, `/api/fast/updates/*`) require verified Bearer authentication. Unauthenticated requests strictly return `401 Unauthorized`.
- **Salted Password Hashing**: Passwords use salted multi-iteration hashing; no plain-text credentials are ever stored.
- **Client Security Boundary**: Desktop and mobile client packages strictly omit admin routes (`/admin`), ensuring client applications cannot access or alter platform licenses.

---

## 📱 Client Software Packages

Cross-platform distribution templates are located in the `software/` directory:

- **Desktop (`software/desktop/`)**: Electron wrapper with native window framing, tray icon, and auto-update client for Windows (`.exe`), macOS (`.dmg`), and Linux (`.AppImage`).
- **Mobile (`software/mobile/`)**: Capacitor project for iOS (`.ipa`) and Android (`.apk` / `.aab`).
- **Shared SDK (`software/shared/`)**: Client subscription and status SDK.

```bash
# Build desktop packages
cd software/desktop && npm install && npm run dist:win

# Sync mobile packages
cd software/mobile && npm install && npx cap sync
```

---

## 🤝 Roadmap & Contributing

We welcome community pull requests, security skills, and bug fixes:

1. **Fork** the repository on GitHub.
2. Create a feature branch (`git checkout -b feature/nuclei-module`).
3. Commit your changes (`git commit -m 'Add Nuclei automated scan module'`).
4. Ensure tests and lint pass:
   ```bash
   cd web && npm run test:unit && npm run check
   ```
5. **Open a Pull Request** against `main`.

For bug reports or feature ideas, please use [GitHub Issues](https://github.com/delowarhossenspg/KingEX/issues).

---

## ⚖️ Responsible Disclosure & Ethics

> [!WARNING]
> **Authorized Security Testing Only.**  
> KingEX is an offensive security utility designed exclusively for defensive engineers, certified penetration testers, and organization security teams. Use KingEX **strictly** against systems and infrastructure you own or have explicit, documented, written authorization to test. Unauthorized penetration testing is illegal under international computer misuse laws.

To report security vulnerabilities in KingEX itself, please follow [`SECURITY.md`](SECURITY.md) or email **[delowarhossenpathan@gmail.com](mailto:delowarhossenpathan@gmail.com)** directly.

---

## 📜 License

- **Open Source License**: [GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE) © 2026 KingEX Contributors.
- **Commercial License**: Available for commercial operators, proprietary integrations, and enterprise deployments via [Commercial Sponsorship](#-commercial-use--sponsorship-licensing).

---

<div align="center">
  <strong>Built with pride by the KingEX Open Source Team &amp; Delowar Hossen</strong><br/>
  Commercial &amp; Sponsorship Inquiries: <a href="mailto:delowarhossenpathan@gmail.com">delowarhossenpathan@gmail.com</a> • <a href="https://github.com/delowarhossenspg/KingEX">GitHub Repository</a>
</div>