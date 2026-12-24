"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

import { TermsDialog } from "@/components/auth/terms-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { auth, readRegisteredAccounts } from "@/lib/auth";

export default function LoginPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [username, setUsername] = useState("KingEX");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  useEffect(() => {
    if (auth.hasStoredSession()) {
      window.location.replace("/function/tasks");
      return;
    }
    const accounts = readRegisteredAccounts();
    if (accounts.length > 0) {
      setUsername(accounts[accounts.length - 1].username);
    }
    api
      .authStatus()
      .then(({ initialized }) => {
        if (!initialized) router.replace("/setup");
      })
      .catch(() => setError("auth.backendUnavailable"))
      .finally(() => setChecking(false));
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!agreed) {
      setError("auth.agreementRequired");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { token } = await api.login(username.trim() || "KingEX", password);
      auth.setToken(token);
      window.location.replace("/function/tasks");
    } catch {
      setError("auth.invalidCredentials");
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div role="status" className="flex min-h-dvh items-center justify-center bg-[#040A14] text-slate-400">
        {t("auth.checking")}
      </div>
    );
  }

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
            <h1 className="font-semibold text-2xl tracking-tight text-white">{t("auth.login")}</h1>
            <p className="text-sm text-slate-400">{t("auth.welcome")}</p>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#081222]/90 p-6">
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-slate-200">
                {t("auth.username")}
              </Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                className="border-white/15 bg-[#050C18]/90 text-white placeholder:text-slate-500 focus-visible:border-sky-400"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-slate-200">
                {t("auth.password")}
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("auth.enterPassword")}
                autoFocus
                autoComplete="current-password"
                className="border-white/15 bg-[#050C18]/90 text-white placeholder:text-slate-500 focus-visible:border-sky-400"
              />
            </div>
            <div className="flex items-start gap-2">
              <Checkbox
                id="agree-terms"
                checked={agreed}
                onCheckedChange={(v) => setAgreed(v === true)}
                className="mt-0.5 border-white/25 data-[state=checked]:border-sky-500 data-[state=checked]:bg-sky-500"
              />
              <Label htmlFor="agree-terms" className="text-sm font-normal leading-relaxed text-slate-300">
                {t("auth.agreePrefix")}
                <button
                  type="button"
                  onClick={() => setTermsOpen(true)}
                  className="mx-0.5 font-medium text-sky-400 underline-offset-4 hover:underline"
                >
                  {t("auth.termsLink")}
                </button>
              </Label>
            </div>
            {error && <p className="text-sm text-rose-400">{t(error, { defaultValue: error })}</p>}
            <Button
              type="submit"
              className="h-10 w-full bg-sky-500 text-white hover:bg-sky-400"
              disabled={loading || !password || !agreed}
            >
              {loading ? t("auth.signingIn") : t("auth.login")}
            </Button>
            <p className="text-center text-sm text-slate-400">
              New to KingEX?{" "}
              <Link href="/register" className="font-medium text-sky-400 underline-offset-4 hover:underline">
                Create an account
              </Link>
            </p>
          </form>
        </div>
      </div>

      <TermsDialog
        open={termsOpen}
        onOpenChange={setTermsOpen}
        onAccept={() => {
          setAgreed(true);
          setError("");
        }}
      />
    </div>
  );
}
