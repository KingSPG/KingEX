"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { ArrowLeft } from "lucide-react";

import { AccountSetupForm } from "@/components/auth/account-setup-form";
import { auth } from "@/lib/auth";

export default function RegisterPage() {
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (auth.hasStoredSession()) {
      window.location.replace("/function/tasks");
      return;
    }
    setChecking(false);
  }, []);

  if (checking) {
    return (
      <div role="status" className="flex min-h-dvh items-center justify-center bg-background text-muted-foreground">
        Loading account setup…
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh bg-[#040A14] text-slate-100">
      {/* Left brand panel */}
      <div className="relative hidden flex-col items-center justify-center overflow-hidden border-r border-white/10 bg-[#050C18] p-12 text-center lg:flex lg:w-5/12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(14,165,233,0.16),transparent_62%)]"
        />
        <div className="relative flex flex-col items-center justify-center">
          <div className="absolute size-80 rounded-full border border-sky-400/10" />
          <div className="absolute size-60 rounded-full border border-sky-400/15" />
          <div className="absolute size-40 rounded-full border border-sky-400/20" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/kingex-logo.jpg"
            alt="KingEX"
            width={256}
            height={256}
            referrerPolicy="no-referrer"
            className="relative aspect-square w-64 rounded-2xl object-contain mix-blend-screen [mask-image:radial-gradient(circle_at_50%_50%,black_66%,transparent_98%)]"
          />
          <span className="relative mt-6 font-semibold text-2xl tracking-tight text-white">
            King<span className="text-sky-400">EX</span>
          </span>
          <p className="relative mt-2 max-w-xs text-sm text-slate-400">
            Autonomous multi-agent penetration testing that keeps every finding bound to verified traffic.
          </p>
        </div>
      </div>

      {/* Right registration form */}
      <div className="flex w-full items-center justify-center p-6 sm:p-10 lg:w-7/12">
        <div className="w-full max-w-lg space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-4" />
            Back to Home
          </Link>

          <div className="space-y-2">
            <h1 className="font-semibold text-2xl tracking-tight text-white sm:text-3xl">Create your KingEX account</h1>
            <p className="text-sm leading-relaxed text-slate-400">
              Set up your operator workspace to launch penetration testing tasks, inspect traffic, and review verified
              findings.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#081222]/90 p-6">
            <AccountSetupForm />
          </div>
        </div>
      </div>
    </div>
  );
}
