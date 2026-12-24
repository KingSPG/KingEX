"use client";

import { useState } from "react";

import Link from "next/link";

import {
  ArrowRight,
  Box,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  Cloud,
  Crosshair,
  Layers,
  Menu,
  Moon,
  Play,
  Puzzle,
  RefreshCw,
  Rocket,
  Share2,
  Shield,
  Sparkles,
  Sun,
  X,
  Zap,
} from "lucide-react";

import { AccountSetupForm } from "@/components/auth/account-setup-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { applyThemeMode } from "@/lib/preferences/theme-utils";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

const FEATURE_CARDS = [
  {
    icon: Zap,
    iconColor: "text-[#0EA5FF]",
    title: "Multi-Agent Engine",
    description: "Planner + Workers for smarter, automated testing.",
  },
  {
    icon: Crosshair,
    iconColor: "text-[#0EA5FF]",
    title: "Real Tool Execution",
    description: "Harness industry tools (nmap, sqlmap, etc.).",
  },
  {
    icon: Shield,
    iconColor: "text-[#14D9A3]",
    title: "Comprehensive Findings",
    description: "Get detailed, verifiable security reports.",
  },
  {
    icon: Share2,
    iconColor: "text-[#0EA5FF]",
    title: "Traffic Correlation",
    description: "Bind findings to HTTP traffic and assets.",
  },
  {
    icon: Brain,
    iconColor: "text-[#0EA5FF]",
    title: "LLM-Powered Analysis",
    description: "Use advanced AI for better insights.",
  },
  {
    icon: Layers,
    iconColor: "text-[#1B8CFF]",
    title: "Advanced Asset Discovery",
    description: "Scan and map your assets automatically.",
  },
  {
    icon: Cloud,
    iconColor: "text-[#29A3FF]",
    title: "Flexible Deployment",
    description: "Self-hosted, on-premise or cloud.",
  },
  {
    icon: Puzzle,
    iconColor: "text-[#38BDF8]",
    title: "Extensible Ecosystem",
    description: "Integrate with your tools and workflows.",
  },
] as const;

const METRICS = [
  { icon: Rocket, iconColor: "text-[#0EA5FF]", value: "2.9M+", label: "LLM Tokens Used" },
  { icon: CheckCircle2, iconColor: "text-[#14D9A3]", value: "17+", label: "Confirmed Findings" },
  { icon: Box, iconColor: "text-[#14D9A3]", value: "26", label: "Asset Nodes" },
  { icon: RefreshCw, iconColor: "text-[#0EA5FF]", value: "19", label: "Traffic Exchanges" },
  { icon: Zap, iconColor: "text-[#FACC15]", value: "99.9%", label: "Reliability" },
] as const;

const WHY_POINTS = [
  "Modern & Intuitive UI/UX",
  "In-Depth Analytics & Reports",
  "Powerful Task Management",
  "Real-Time Monitoring",
  "Open Source & Extensible",
  "Enterprise-Grade Security",
] as const;

function SocialIcons() {
  return (
    <div className="flex items-center gap-4 text-slate-200">
      <a href="#top" className="transition-colors hover:text-[#0EA5FF]">
        <span className="sr-only">GitHub</span>
        <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
          <path d="M12 .5A12 12 0 0 0 8.2 23.9c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" />
        </svg>
      </a>
      <a href="#top" className="transition-colors hover:text-[#0EA5FF]">
        <span className="sr-only">Discord</span>
        <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
          <path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.2.5a18.2 18.2 0 0 1 4.4 1.6 14.3 14.3 0 0 0-15.2 0A18.2 18.2 0 0 1 8.8 3.5L8.6 3a19.8 19.8 0 0 0-4.9 1.4C.6 9.1-.2 13.7.2 18.2a20 20 0 0 0 6 3l1.3-2.1a12.8 12.8 0 0 1-2-.9l.5-.4a14.2 14.2 0 0 0 12 0l.5.4a12.8 12.8 0 0 1-2 .9l1.3 2.1a20 20 0 0 0 6-3c.5-5.2-.8-9.7-3.5-13.8ZM8 15.4c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4c1.2 0 2.1 1.1 2.1 2.4s-.9 2.4-2.1 2.4Zm8 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4c1.2 0 2.1 1.1 2.1 2.4s-.9 2.4-2.1 2.4Z" />
        </svg>
      </a>
      <a href="#top" className="transition-colors hover:text-[#0EA5FF]">
        <span className="sr-only">YouTube</span>
        <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
        </svg>
      </a>
      <a href="#top" className="transition-colors hover:text-[#0EA5FF]">
        <span className="sr-only">X</span>
        <svg viewBox="0 0 24 24" className="size-4.5 fill-current" aria-hidden="true">
          <path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.9-6.4L6.3 22H3.1l7.3-8.4L1 2h6.3l4.4 5.8L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
        </svg>
      </a>
      <a href="#top" className="transition-colors hover:text-[#0EA5FF]">
        <span className="sr-only">Telegram</span>
        <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
          <path d="M21.9 4.6 18.6 20c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 13.5l-5-1.5c-1.1-.3-1.1-1.1.2-1.6l19.3-7.4c.9-.3 1.7.2 1.4 1.6Z" />
        </svg>
      </a>
    </div>
  );
}

export function LandingPage() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [signupOpen, setSignupOpen] = useState(false);
  const themeMode = usePreferencesStore((s) => s.themeMode);
  const setThemeMode = usePreferencesStore((s) => s.setThemeMode);
  const setResolvedThemeMode = usePreferencesStore((s) => s.setResolvedThemeMode);
  const activeMode = themeMode === "light" || themeMode === "dark" ? themeMode : "bright";

  function handleThemeSwitch(mode: "bright" | "light" | "dark") {
    setThemeMode(mode);
    setResolvedThemeMode(mode === "light" ? "light" : "dark");
    applyThemeMode(mode);
    document.cookie = `theme_mode=${mode}; path=/; max-age=31536000; SameSite=Lax`;
  }

  return (
    <div id="top" className="relative min-h-screen overflow-x-clip bg-[#010712] text-white antialiased selection:bg-[#0EA5FF]/30">
      {/* Ambient Radial Cobalt Lighting */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-48 left-1/3 h-[560px] w-[720px] rounded-full bg-[#0066FF]/15 blur-[150px]" />
        <div className="absolute top-[22%] right-[-100px] h-[520px] w-[520px] rounded-full bg-[#0284FF]/15 blur-[140px]" />
        <div className="absolute bottom-[10%] left-[-80px] h-[420px] w-[420px] rounded-full bg-[#0369A1]/12 blur-[140px]" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-40">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:h-20 sm:gap-6 sm:px-8">
          {/* Left Logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/kingex-icon.jpg"
              alt="KingEX"
              width={40}
              height={40}
              referrerPolicy="no-referrer"
              className="size-9 shrink-0 rounded-xl object-cover ring-1 ring-[#0EA5FF]/25 drop-shadow-[0_0_14px_rgba(14,165,255,0.45)] sm:size-10"
            />
            <span className="whitespace-nowrap text-[22px] font-bold tracking-tight text-white sm:text-[26px]">
              King<span className="text-[#0EA5FF]">EX</span>
            </span>
          </Link>

          {/* Center Navigation Links */}
          <nav aria-label="Primary" className="hidden items-center gap-2 lg:flex xl:gap-3">
            <a
              href="#top"
              className="whitespace-nowrap rounded-full bg-gradient-to-r from-[#0070FF] to-[#00A3FF] px-5 py-2 text-sm font-semibold text-white shadow-[0_0_24px_rgba(0,132,255,0.55)]"
            >
              Home
            </a>
            <a
              href="#features"
              className="inline-flex whitespace-nowrap items-center gap-1 px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:text-[#38BDF8]"
            >
              Features
              <ChevronDown className="size-3.5 opacity-80" />
            </a>
            <Link
              href="/function/tasks"
              className="inline-flex whitespace-nowrap items-center gap-1 px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:text-[#38BDF8]"
            >
              Docs
              <ChevronDown className="size-3.5 opacity-80" />
            </Link>
            <a
              href="#metrics"
              className="whitespace-nowrap px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:text-[#38BDF8]"
            >
              Pricing
            </a>
            <a
              href="#why-kingex"
              className="inline-flex whitespace-nowrap items-center gap-1 px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:text-[#38BDF8]"
            >
              Community
              <ChevronDown className="size-3.5 opacity-80" />
            </a>
            <a
              href="#why-kingex"
              className="whitespace-nowrap px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:text-[#38BDF8]"
            >
              About
            </a>
          </nav>

          {/* Right Controls: Theme Toggle + Get Started */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <div className="hidden items-center gap-0.5 rounded-full border border-[#1E3A6D]/80 bg-[#051026]/85 p-1 sm:flex">
              <button
                type="button"
                title="Bright Mode"
                aria-label="Switch to bright mode"
                onClick={() => handleThemeSwitch("bright")}
                className={`flex size-7 items-center justify-center rounded-full transition-colors ${
                  activeMode === "bright"
                    ? "bg-gradient-to-r from-[#0070FF] to-[#00A3FF] text-white shadow-[0_0_12px_rgba(0,136,255,0.6)]"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Sparkles className="size-3.5" />
              </button>
              <button
                type="button"
                title="Light Mode"
                aria-label="Switch to light mode"
                onClick={() => handleThemeSwitch("light")}
                className={`flex size-7 items-center justify-center rounded-full transition-colors ${
                  activeMode === "light" ? "bg-white text-slate-900" : "text-slate-300 hover:text-white"
                }`}
              >
                <Sun className="size-4" />
              </button>
              <button
                type="button"
                title="Dark Mode"
                aria-label="Switch to dark mode"
                onClick={() => handleThemeSwitch("dark")}
                className={`flex size-7 items-center justify-center rounded-full transition-colors ${
                  activeMode === "dark" ? "bg-[#1f2937] text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                <Moon className="size-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSignupOpen(true)}
              className="hidden whitespace-nowrap items-center gap-2 rounded-full bg-gradient-to-r from-[#0070FF] to-[#00A3FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_26px_rgba(0,132,255,0.6)] transition-transform hover:scale-[1.02] sm:inline-flex"
            >
              Get Started
              <ArrowRight className="size-4" />
            </button>

            <button
              type="button"
              aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="inline-flex size-10 items-center justify-center rounded-full border border-[#1E3A6D] bg-[#06142F] text-white active:scale-95 lg:hidden"
            >
              {mobileNavOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="mx-4 mt-1 rounded-2xl border border-[#153C78] bg-[#040E24]/95 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:mx-8 lg:hidden">
            <div className="flex flex-col gap-3.5">
              <a
                href="#features"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-200 transition-colors hover:bg-[#0B234E] hover:text-white"
              >
                Features
              </a>
              <a
                href="#metrics"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-200 transition-colors hover:bg-[#0B234E] hover:text-white"
              >
                Pricing
              </a>
              <a
                href="#why-kingex"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-200 transition-colors hover:bg-[#0B234E] hover:text-white"
              >
                Why KingEX
              </a>
              <Link
                href="/login"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-[#38BDF8] transition-colors hover:bg-[#0B234E]"
              >
                Sign In
              </Link>

              {/* Mobile Theme Selector */}
              <div className="border-t border-[#153C78]/70 pt-3">
                <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Theme</p>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#1E3A6D]/80 bg-[#051026]/90 p-1">
                  <button
                    type="button"
                    onClick={() => handleThemeSwitch("bright")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors ${
                      activeMode === "bright"
                        ? "bg-gradient-to-r from-[#0070FF] to-[#00A3FF] text-white shadow-[0_0_12px_rgba(0,136,255,0.5)]"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <Sparkles className="size-3.5" />
                    Bright
                  </button>
                  <button
                    type="button"
                    onClick={() => handleThemeSwitch("light")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors ${
                      activeMode === "light" ? "bg-white text-slate-900" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <Sun className="size-3.5" />
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => handleThemeSwitch("dark")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors ${
                      activeMode === "dark" ? "bg-[#1f2937] text-white" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <Moon className="size-3.5" />
                    Dark
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setSignupOpen(true);
                }}
                className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0070FF] to-[#00A3FF] px-5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(0,136,255,0.5)]"
              >
                Get Started
                <ArrowRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="mx-auto max-w-[1320px] px-4 pt-6 pb-12 sm:px-8 sm:pt-8 sm:pb-14 lg:pt-10 lg:pb-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Left Copy */}
            <div className="space-y-5 text-center sm:space-y-6 lg:col-span-5 lg:text-left">
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#1C457F] bg-[#06142B]/90 px-3.5 py-1.5 text-xs font-medium text-slate-100 shadow-[0_0_20px_rgba(14,165,255,0.16)] sm:gap-2.5 sm:px-4 sm:text-sm">
                <span className="size-2 shrink-0 rounded-full bg-[#22D39A] shadow-[0_0_10px_#22D39A]" />
                <span className="truncate">Next-Gen Offensive Security Platform</span>
              </div>

              <div className="space-y-2">
                <h1 className="text-[46px] leading-[0.98] font-extrabold tracking-tight text-white sm:text-[64px] lg:text-[74px] xl:text-[88px]">
                  King<span className="text-[#0EA5FF]">EX</span>
                </h1>
                <p className="pt-1.5 text-xl leading-[1.22] font-bold tracking-tight text-white sm:pt-2 sm:text-3xl lg:text-[34px]">
                  Autonomous penetration testing that keeps its <span className="text-[#0EA5FF]">receipts</span>.
                </p>
              </div>

              <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-300 sm:text-base lg:mx-0">
                Self-hosted multi-agent offensive security. A planner explores, workers run real tools, and every finding
                stays bound to the assets and HTTP traffic that prove it.
              </p>

              <div className="flex flex-col items-stretch justify-center gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 lg:justify-start">
                <button
                  type="button"
                  onClick={() => setSignupOpen(true)}
                  className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#0070FF] to-[#00A3FF] px-7 text-sm font-semibold text-white shadow-[0_0_32px_rgba(0,136,255,0.65)] transition-transform hover:scale-[1.02] active:scale-[0.99] sm:w-auto"
                >
                  <Rocket className="size-4" />
                  Start Free Trial
                  <ArrowRight className="size-4" />
                </button>

                <Link
                  href="/function/tasks"
                  className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-[#234B88] bg-[#040E22]/85 px-6 text-sm font-semibold text-white transition-colors hover:border-[#0EA5FF] hover:bg-[#081C3E] sm:w-auto"
                >
                  <span className="flex size-5 items-center justify-center rounded-full bg-white text-[#040E22]">
                    <Play className="ml-0.5 size-2.5 fill-current" />
                  </span>
                  Watch Demo
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 pt-2 text-xs font-medium text-slate-200 sm:gap-x-6 sm:text-sm lg:justify-start">
                {["Self-Hosted", "Open Source", "Enterprise Ready"].map((label) => (
                  <span key={label} className="inline-flex items-center gap-2">
                    <span className="flex size-4.5 items-center justify-center rounded-full bg-[#1AD99D] text-[#02121B] sm:size-5">
                      <Check className="size-3 stroke-[3] sm:size-3.5" />
                    </span>
                    {label}
                  </span>
                ))}
              </div>
            </div>

            {/* Hero Right Glowing Laptop Showcase */}
            <div className="relative mx-auto w-full max-w-[740px] lg:col-span-7 lg:max-w-none">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-full bg-[#0077FF]/25 blur-[75px] sm:-inset-6 sm:blur-[100px]"
              />
              <div className="relative mx-auto w-full pt-1">
                {/* Laptop Screen Lid */}
                <div className="relative mx-auto w-[94%] rounded-t-[16px] border-[5px] border-[#0A224D] bg-[#020816] p-1 shadow-[0_0_48px_rgba(0,136,255,0.42)] ring-1 ring-[#38BDF8]/55 sm:w-[92%] sm:rounded-t-[22px] sm:border-[8px] sm:p-1.5">
                  {/* Webcam Dot */}
                  <div
                    aria-hidden="true"
                    className="mx-auto mb-1 flex items-center justify-center gap-1.5 sm:mb-1.5"
                  >
                    <span className="size-1 rounded-full bg-[#1E4B8A] sm:size-1.5" />
                    <span className="size-1.5 rounded-full bg-[#0EA5FF]/80 shadow-[0_0_6px_#0EA5FF] sm:size-2" />
                    <span className="size-1 rounded-full bg-[#1E4B8A] sm:size-1.5" />
                  </div>
                  {/* Crisp Dashboard Screen */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[8px] border border-[#0EA5FF]/30 bg-[#010714] sm:rounded-[12px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/landing/dashboard-screen.png"
                      alt="KingEX Bright Mode Dashboard"
                      width={1920}
                      height={1080}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                    {/* Subtle Glass Sheen */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.025] to-[#38BDF8]/[0.07]"
                    />
                  </div>
                </div>

                {/* Laptop Hinge & Glowing Cobalt Deck */}
                <div className="relative mx-auto h-3 w-full rounded-b-[14px] border-t border-[#38BDF8]/65 bg-gradient-to-b from-[#1A4B96] via-[#0B2552] to-[#040D21] shadow-[0_14px_38px_rgba(0,119,255,0.52)] sm:h-4 sm:rounded-b-[20px]">
                  <div
                    aria-hidden="true"
                    className="mx-auto h-1.5 w-16 rounded-b-md bg-gradient-to-b from-[#38BDF8]/60 to-[#0284C7]/25 sm:h-2 sm:w-28"
                  />
                </div>
                {/* Soft Surface Reflection */}
                <div
                  aria-hidden="true"
                  className="mx-auto mt-0.5 h-3 w-[86%] rounded-full bg-[#0077FF]/35 blur-md sm:h-4"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Powerful Features Section */}
        <section id="features" className="mx-auto max-w-[1320px] px-4 pt-6 pb-10 sm:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Left Heading + 4x2 Feature Grid */}
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0057CC]/90 to-[#0088FF]/90 px-4 py-1.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(0,128,255,0.4)]">
                <Rocket className="size-3.5" />
                Powerful Features
              </div>

              <h2 className="mt-4 max-w-2xl text-2xl leading-[1.18] font-bold tracking-tight text-white sm:text-[38px] lg:text-[42px]">
                Everything You Need
                <br className="hidden sm:inline" /> for Advanced Security Testing
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                From intelligent planning to real-world exploitation, KingEX brings the full offensive security lifecycle
                together.
              </p>

              <div className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                {FEATURE_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.title}
                      className="rounded-xl border border-[#123163]/90 bg-[#050E22]/85 p-4 transition-colors hover:border-[#0EA5FF]/70"
                    >
                      <Icon className={`size-6 ${card.iconColor} drop-shadow-[0_0_10px_rgba(14,165,255,0.45)]`} />
                      <h3 className="mt-3 text-sm font-bold text-white">{card.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{card.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right KingEX Glowing Shield Emblem */}
            <div className="relative flex items-center justify-center lg:col-span-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute size-64 rounded-full bg-[#007BFF]/25 blur-[85px] sm:size-80 sm:blur-[95px]"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/kingex-logo.jpg"
                alt="KingEX Shield Logo"
                width={420}
                height={420}
                referrerPolicy="no-referrer"
                className="relative aspect-square w-full max-w-[260px] rounded-full object-contain mix-blend-screen [mask-image:radial-gradient(circle_at_50%_50%,black_62%,transparent_98%)] sm:max-w-[340px] lg:max-w-[390px]"
              />
            </div>
          </div>
        </section>

        {/* Metrics Strip */}
        <section id="metrics" className="mx-auto max-w-[1320px] px-4 py-6 sm:px-8">
          <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-[#153E7C] bg-[#040D20]/90 shadow-[0_0_40px_rgba(0,102,255,0.12)] sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-[#173A72]/70">
            {METRICS.map((metric, idx) => {
              const Icon = metric.icon;
              return (
                <div
                  key={metric.label}
                  className={`flex items-center justify-center gap-3 border-b border-[#173A72]/60 px-4 py-5 sm:gap-3.5 sm:px-5 sm:py-6 lg:border-b-0 ${
                    idx === METRICS.length - 1 ? "col-span-2 border-b-0 sm:col-span-1" : ""
                  } ${idx % 2 === 0 ? "border-r border-[#173A72]/60 sm:border-r-0" : ""}`}
                >
                  <Icon className={`size-8 shrink-0 sm:size-9 ${metric.iconColor}`} />
                  <div className="min-w-0">
                    <p className="text-xl leading-none font-bold tracking-tight text-white tabular-nums sm:text-[28px]">
                      {metric.value}
                    </p>
                    <p className="mt-1 truncate text-[11px] font-medium text-slate-300 sm:mt-1.5 sm:text-xs">
                      {metric.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Why KingEX Section */}
        <section id="why-kingex" className="mx-auto max-w-[1320px] px-4 py-10 sm:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="space-y-5 lg:col-span-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0057CC]/90 to-[#0088FF]/90 px-4 py-1.5 text-xs font-semibold text-white">
                <Rocket className="size-3.5" />
                Why KingEX?
              </div>

              <h2 className="text-2xl leading-[1.18] font-bold tracking-tight text-white sm:text-[36px]">
                Built for Security
                <br className="hidden sm:inline" /> Engineers &amp; Teams
              </h2>

              <p className="text-sm leading-relaxed text-slate-300">
                KingEX empowers you to find, verify, and fix vulnerabilities with confidence. Whether you&apos;re a
                security professional, developer, or organization, KingEX gives you the control and visibility you need.
              </p>

              <a
                href="#features"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0070FF] to-[#00A3FF] px-6 text-sm font-semibold text-white shadow-[0_0_24px_rgba(0,136,255,0.5)] transition-transform hover:scale-[1.02] sm:w-auto"
              >
                Explore All Features
                <ArrowRight className="size-4" />
              </a>
            </div>

            {/* Middle Checklist */}
            <div className="lg:col-span-4">
              <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1 lg:gap-4">
                {WHY_POINTS.map((point) => (
                  <li key={point} className="flex items-center gap-3 text-sm font-medium text-white sm:gap-3.5 sm:text-base">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#0088FF] text-white shadow-[0_0_14px_rgba(0,136,255,0.65)]">
                      <Check className="size-3.5 stroke-[3]" />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Hooded Cyber Operator + World Map */}
            <div className="relative lg:col-span-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/landing/why-hacker.png"
                alt="KingEX Cyber Operator"
                width={424}
                height={256}
                referrerPolicy="no-referrer"
                className="mx-auto w-full max-w-[380px] object-contain mix-blend-screen [mask-image:radial-gradient(ellipse_96%_94%_at_55%_50%,black_75%,transparent_100%)] sm:max-w-[460px]"
              />
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section id="create-account" className="mx-auto max-w-[1320px] px-4 pt-2 pb-10 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-5 rounded-2xl border border-[#153E7C] bg-gradient-to-r from-[#040D22] via-[#06183A] to-[#040D22] px-5 py-6 shadow-[0_0_40px_rgba(0,119,255,0.16)] sm:flex-row sm:gap-6 sm:px-7">
            <div className="flex items-center gap-5 text-center sm:text-left">
              <Rocket className="hidden size-12 shrink-0 text-[#0EA5FF] drop-shadow-[0_0_16px_rgba(14,165,255,0.65)] sm:block" />
              <div>
                <h2 className="text-lg font-bold text-white sm:text-2xl">Ready to Secure Your World with KingEX?</h2>
                <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                  Get started today and experience the next level of penetration testing.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSignupOpen(true)}
              className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0070FF] to-[#00A3FF] px-8 text-sm font-semibold text-white shadow-[0_0_30px_rgba(0,136,255,0.65)] transition-transform hover:scale-[1.02] sm:w-auto"
            >
              Start Free Trial
              <ArrowRight className="size-4" />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#0F2A54]/80 bg-[#010610]">
        <div className="mx-auto grid max-w-[1320px] grid-cols-2 gap-8 px-4 py-10 sm:px-8 lg:grid-cols-12">
          <div className="col-span-2 space-y-3 lg:col-span-4">
            <Link href="/" className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/kingex-icon.jpg"
                alt="KingEX"
                width={40}
                height={40}
                referrerPolicy="no-referrer"
                className="size-10 shrink-0 rounded-xl object-cover ring-1 ring-[#0EA5FF]/25 drop-shadow-[0_0_12px_rgba(14,165,255,0.45)]"
              />
              <span className="text-[26px] font-bold tracking-tight text-white sm:text-[28px]">
                King<span className="text-[#0EA5FF]">EX</span>
              </span>
            </Link>
            <p className="text-xs text-slate-300">Autonomous penetration testing that keeps its receipts.</p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-bold text-white">Product</h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              <li>
                <a href="#features" className="hover:text-[#0EA5FF]">
                  Features
                </a>
              </li>
              <li>
                <a href="#metrics" className="hover:text-[#0EA5FF]">
                  Pricing
                </a>
              </li>
              <li>
                <Link href="/function/tasks" className="hover:text-[#0EA5FF]">
                  Changelog
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-bold text-white">Resources</h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              <li>
                <Link href="/function/tasks" className="hover:text-[#0EA5FF]">
                  Documentation
                </Link>
              </li>
              <li>
                <a href="#why-kingex" className="hover:text-[#0EA5FF]">
                  Community
                </a>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#0EA5FF]">
                  Support
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-2 sm:col-span-1 lg:col-span-1">
            <h3 className="text-sm font-bold text-white">Company</h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              <li>
                <a href="#why-kingex" className="hover:text-[#0EA5FF]">
                  About
                </a>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#0EA5FF]">
                  Register
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#0EA5FF]">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-2 flex flex-col items-start justify-between gap-4 border-t border-[#12305E]/70 pt-6 lg:col-span-3 lg:items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <SocialIcons />
            <div className="text-xs text-slate-400 lg:text-right">
              <p>&copy; 2026 KingEX. All rights reserved.</p>
              <p className="mt-1">Open Source &bull; Built for Security</p>
            </div>
          </div>
        </div>
      </footer>

      {/* Account Creation Modal opened from Get Started / Start Free Trial */}
      <Dialog open={signupOpen} onOpenChange={setSignupOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto border-[#153E7C] bg-[#040D20] text-slate-100 sm:max-w-xl">
          <DialogHeader className="flex-row items-center gap-3.5 text-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/kingex-icon.jpg"
              alt="KingEX"
              width={44}
              height={44}
              referrerPolicy="no-referrer"
              className="size-11 shrink-0 rounded-xl object-cover ring-1 ring-[#0EA5FF]/25 drop-shadow-[0_0_12px_rgba(14,165,255,0.45)]"
            />
            <div>
              <DialogTitle className="text-lg font-bold text-white">Create Your KingEX Account</DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Set up your operator account to launch directly into the KingEX Bright Mode dashboard.
              </DialogDescription>
            </div>
          </DialogHeader>

          <AccountSetupForm compact />
        </DialogContent>
      </Dialog>
    </div>
  );
}
