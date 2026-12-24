"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { localizedError } from "@/i18n/errors";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";

export default function SetupPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<unknown>("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  // When the initialization status can't be determined, don't assume "not initialized" — that would show
  // the setup form to an instance that already has a password, and submitting it would overwrite the existing password.
  // In that case, close off the entry point.
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    api
      .authStatus()
      .then(({ initialized }) => {
        if (initialized) router.replace("/login");
      })
      .catch((err) => {
        setError(err);
        setUnavailable(true);
      })
      .finally(() => setChecking(false));
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("auth.passwordMismatch");
      return;
    }
    if (password.length < 8) {
      setError("auth.passwordMin");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { token } = await api.initPassword(password);
      auth.setToken(token);
      router.replace("/function/tasks");
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  if (checking) return null;

  return (
    <div className="flex min-h-dvh bg-[#040A14] text-slate-100">
      {/* Left panel */}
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
        </div>
      </div>

      {/* Right panel */}
      <div className="flex w-full items-center justify-center p-8 lg:w-7/12">
        <div className="w-full max-w-md space-y-8 py-12">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-4" />
            Back to Home
          </Link>
          <div className="space-y-3 text-left">
            <h1 className="font-semibold text-2xl tracking-tight text-white">
              {unavailable ? t("auth.statusUnknown") : t("auth.initPassword")}
            </h1>
            <p className="text-sm text-slate-400">
              {unavailable ? t("auth.setupUnavailable") : t("auth.setupWelcome")}
            </p>
          </div>
          {unavailable ? (
            <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#081222]/90 p-6">
              {Boolean(error) && <p className="text-center text-sm text-rose-400">{localizedError(error, t)}</p>}
              <Button
                type="button"
                className="w-full bg-sky-500 text-white hover:bg-sky-400"
                onClick={() => window.location.reload()}
              >
                {t("common.retry")}
              </Button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#081222]/90 p-6"
            >
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-slate-200">
                  {t("account.newPassword")}
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("auth.minPlaceholder")}
                  autoFocus
                  autoComplete="new-password"
                  className="border-white/15 bg-[#050C18]/90 text-white placeholder:text-slate-500 focus-visible:border-sky-400"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm" className="text-slate-200">
                  {t("auth.confirmPassword")}
                </Label>
                <Input
                  id="confirm"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder={t("auth.reenterPassword")}
                  autoComplete="new-password"
                  className="border-white/15 bg-[#050C18]/90 text-white placeholder:text-slate-500 focus-visible:border-sky-400"
                />
              </div>
              {Boolean(error) && <p className="text-sm text-rose-400">{localizedError(error, t)}</p>}
              <Button
                type="submit"
                className="h-10 w-full bg-sky-500 text-white hover:bg-sky-400"
                disabled={loading || !password || !confirm}
              >
                {loading ? t("auth.saving") : t("auth.setupAndLogin")}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
