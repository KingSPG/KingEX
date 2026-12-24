"use client";

import { useEffect, useRef } from "react";

import { toast } from "sonner";

import type { FastApiCopyrightStatus } from "@/lib/fastapi-types";

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  return Boolean(target.closest("input, textarea, select, [contenteditable='true'], [data-allow-copy='true']"));
}

function reportViolation(event: string, detail: string) {
  void fetch("/api/fast/copyright/violations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      event,
      detail,
      path: window.location.pathname,
      origin: window.location.hostname,
    }),
  }).catch(() => {
    // Non-blocking audit report
  });
}

export function CopyrightGuard() {
  const policyRef = useRef<FastApiCopyrightStatus | null>(null);
  const lastToastRef = useRef(0);

  useEffect(() => {
    let active = true;
    const loadPolicy = () => {
      void fetch("/api/fast/copyright/status")
        .then((r) => (r.ok ? r.json() : null))
        .then((data: FastApiCopyrightStatus | null) => {
          if (active && data) policyRef.current = data;
        })
        .catch(() => {
          // Ignore transient network errors
        });
    };

    loadPolicy();
    const handleRefresh = () => loadPolicy();
    window.addEventListener("kingex:copyright-updated", handleRefresh);

    const notifyBlocked = (event: string, detail: string) => {
      reportViolation(event, detail);
      const now = Date.now();
      if (now - lastToastRef.current > 2500) {
        lastToastRef.current = now;
        toast.info("© KingEX — Source & content protected by FastAPI Copyright Guard");
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      const p = policyRef.current;
      if (!p?.strict_anti_copy || !p.block_context_menu) return;
      if (isEditableElement(e.target)) return;
      e.preventDefault();
      notifyBlocked("context_menu_blocked", "Right-click context menu blocked");
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const p = policyRef.current;
      if (!p?.strict_anti_copy || !p.block_shortcuts) return;
      if (isEditableElement(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      // Block Save Page (Ctrl+S), View Source (Ctrl+U), DevTools inspect shortcuts (F12 / Ctrl+Shift+I/J)
      if (
        e.key === "F12" ||
        (mod && (key === "u" || key === "s")) ||
        (mod && e.shiftKey && (key === "i" || key === "j" || key === "c"))
      ) {
        e.preventDefault();
        notifyBlocked("copy_shortcut_blocked", `Blocked ${key.toUpperCase()} inspect/save shortcut`);
      }
    };

    const onCopy = (e: ClipboardEvent) => {
      const p = policyRef.current;
      if (!p?.strict_anti_copy) return;
      if (isEditableElement(e.target)) return;
      const selection = window.getSelection()?.toString() ?? "";
      if (selection.length > 120) {
        e.preventDefault();
        notifyBlocked("bulk_copy_blocked", `Blocked bulk copy (${selection.length} chars)`);
      }
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("copy", onCopy);

    return () => {
      active = false;
      window.removeEventListener("kingex:copyright-updated", handleRefresh);
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("copy", onCopy);
    };
  }, []);

  return null;
}
