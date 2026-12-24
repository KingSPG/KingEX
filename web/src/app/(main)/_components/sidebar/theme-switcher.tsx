"use client";

import { Monitor, Moon, Sparkles, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { persistPreference } from "@/lib/preferences/preferences-storage";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

const THEME_CYCLE = ["bright", "light", "dark", "system"] as const;

export function ThemeSwitcher() {
  const { t } = useTranslation();
  const themeMode = usePreferencesStore((s) => s.themeMode);
  const setThemeMode = usePreferencesStore((s) => s.setThemeMode);

  const cycleTheme = () => {
    const currentIndex = THEME_CYCLE.indexOf(themeMode);
    const nextTheme = THEME_CYCLE[(currentIndex + 1) % THEME_CYCLE.length];

    setThemeMode(nextTheme);
    void persistPreference("theme_mode", nextTheme);
  };

  return (
    <Button
      size="icon"
      onClick={cycleTheme}
      title={t("theme.cycle", { theme: t(`theme.${themeMode}`, { defaultValue: themeMode }) })}
      aria-label={t("theme.cycle", { theme: t(`theme.${themeMode}`, { defaultValue: themeMode }) })}
    >
      {/* BRIGHT */}
      <Sparkles className="hidden text-sky-400 [html[data-theme-mode=bright]_&]:block" />

      {/* SYSTEM */}
      <Monitor className="hidden [html[data-theme-mode=system]_&]:block" />

      {/* DARK (explicit) */}
      <Sun className="hidden [html[data-theme-mode=dark]_&]:block" />

      {/* LIGHT (explicit) */}
      <Moon className="hidden [html[data-theme-mode=light]_&]:block" />
    </Button>
  );
}
