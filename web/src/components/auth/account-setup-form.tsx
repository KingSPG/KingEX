"use client";

import { useState } from "react";

import Link from "next/link";

import { ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";

import { TermsDialog } from "@/components/auth/terms-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { auth, DEFAULT_EMOJI_AVATARS, getEmojiAvatarGradient } from "@/lib/auth";

const ROLE_OPTIONS = [
  "Security Engineer",
  "Red Team Operator",
  "AppSec Lead",
  "Penetration Tester",
] as const;

export function AccountSetupForm({
  compact = false,
  onSuccessRedirect = "/function/tasks",
}: {
  readonly compact?: boolean;
  readonly onSuccessRedirect?: string;
}) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>(ROLE_OPTIONS[0]);
  const [avatar, setAvatar] = useState<string>(DEFAULT_EMOJI_AVATARS[0].emoji);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError("Please enter your full name.");
      return;
    }
    if (trimmedUsername.length < 2) {
      setError("Username must be at least 2 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!agreed) {
      setError("Please read and accept the Terms of Use to create your account.");
      return;
    }

    setLoading(true);
    try {
      const { token } = await api.registerAccount({
        name: trimmedName,
        username: trimmedUsername,
        email: trimmedEmail,
        role,
        password,
        avatar,
      });
      auth.setToken(token);
      setCreated(true);
      window.setTimeout(() => {
        window.location.replace(onSuccessRedirect);
      }, 450);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-400">
          <CheckCircle2 className="size-6" />
        </div>
        <h3 className="font-semibold text-lg text-white">Account created</h3>
        <p className="max-w-sm text-sm text-slate-400">
          Welcome to KingEX, <span className="font-medium text-white">{name.trim()}</span>. Launching your security
          console…
        </p>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="space-y-1.5">
          <Label className="text-slate-200">Choose profile avatar</Label>
          <div className="flex flex-wrap gap-1.5">
            {DEFAULT_EMOJI_AVATARS.map((item) => {
              const active = avatar === item.emoji;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={`Select ${item.label} avatar`}
                  aria-pressed={active}
                  disabled={loading}
                  onClick={() => setAvatar(item.emoji)}
                  className={`flex size-9 items-center justify-center rounded-lg border bg-gradient-to-br text-lg leading-none transition-transform hover:scale-105 ${getEmojiAvatarGradient(item.emoji)} ${
                    active
                      ? "border-sky-400 ring-2 ring-sky-400/50"
                      : "border-white/15 opacity-80 hover:opacity-100"
                  }`}
                >
                  <span>{item.emoji}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className={compact ? "grid gap-4 sm:grid-cols-2" : "flex flex-col gap-4"}>
          <div className="space-y-1.5">
            <Label htmlFor="reg-name" className="text-slate-200">
              Full name
            </Label>
            <Input
              id="reg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Mercer"
              autoComplete="name"
              disabled={loading}
              className="border-white/15 bg-[#050C18]/90 text-white placeholder:text-slate-500 focus-visible:border-sky-400 focus-visible:ring-sky-400/30"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-username" className="text-slate-200">
              Username
            </Label>
            <Input
              id="reg-username"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ""))}
              placeholder="alex.sec"
              autoComplete="username"
              disabled={loading}
              className="border-white/15 bg-[#050C18]/90 text-white placeholder:text-slate-500 focus-visible:border-sky-400 focus-visible:ring-sky-400/30"
            />
          </div>
        </div>

        <div className={compact ? "grid gap-4 sm:grid-cols-2" : "flex flex-col gap-4"}>
          <div className="space-y-1.5">
            <Label htmlFor="reg-email" className="text-slate-200">
              Work email
            </Label>
            <Input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              autoComplete="email"
              disabled={loading}
              className="border-white/15 bg-[#050C18]/90 text-white placeholder:text-slate-500 focus-visible:border-sky-400 focus-visible:ring-sky-400/30"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-role" className="text-slate-200">
              Team role
            </Label>
            <select
              id="reg-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={loading}
              className="h-9 w-full rounded-md border border-white/15 bg-[#050C18]/90 px-3 text-sm text-white outline-none transition-colors focus:border-sky-400 focus:ring-2 focus:ring-sky-400/30"
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option} value={option} className="bg-[#081222] text-white">
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={compact ? "grid gap-4 sm:grid-cols-2" : "flex flex-col gap-4"}>
          <div className="space-y-1.5">
            <Label htmlFor="reg-password" className="text-slate-200">
              Password
            </Label>
            <div className="relative">
              <Input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                disabled={loading}
                className="border-white/15 bg-[#050C18]/90 pr-10 text-white placeholder:text-slate-500 focus-visible:border-sky-400 focus-visible:ring-sky-400/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 transition-colors hover:text-white"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-confirm" className="text-slate-200">
              Confirm password
            </Label>
            <Input
              id="reg-confirm"
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              autoComplete="new-password"
              disabled={loading}
              className="border-white/15 bg-[#050C18]/90 text-white placeholder:text-slate-500 focus-visible:border-sky-400 focus-visible:ring-sky-400/30"
            />
          </div>
        </div>

        <div className="flex items-start gap-2.5 pt-1">
          <Checkbox
            id="reg-terms"
            checked={agreed}
            onCheckedChange={(v) => setAgreed(v === true)}
            className="mt-0.5 border-white/25 data-[state=checked]:border-sky-500 data-[state=checked]:bg-sky-500"
          />
          <Label htmlFor="reg-terms" className="text-sm font-normal leading-relaxed text-slate-300">
            I accept the{" "}
            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              className="font-medium text-sky-400 underline-offset-4 hover:underline"
            >
              Terms of Use
            </button>
          </Label>
        </div>

        {error && (
          <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="h-10 w-full bg-sky-500 px-5 font-medium text-white shadow-[0_0_24px_rgba(14,165,233,0.35)] transition-all hover:bg-sky-400"
        >
          {loading ? "Creating account…" : "Create KingEX Account"}
          {!loading && <ArrowRight className="ml-1.5 size-4" />}
        </Button>

        <p className="text-center text-sm text-slate-400">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-sky-400 underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </form>

      <TermsDialog
        open={termsOpen}
        onOpenChange={setTermsOpen}
        onAccept={() => {
          setAgreed(true);
          setError("");
        }}
      />
    </>
  );
}
