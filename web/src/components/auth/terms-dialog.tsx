"use client";

import { useEffect, useRef, useState } from "react";

import { AlertTriangle, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function TermsDialog({
  open,
  onOpenChange,
  onAccept,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onAccept: () => void;
}) {
  const { t } = useTranslation();
  const [readToEnd, setReadToEnd] = useState(false);
  const termsBodyRef = useRef<HTMLDivElement>(null);

  function handleTermsScroll() {
    const el = termsBodyRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 8) setReadToEnd(true);
  }

  useEffect(() => {
    if (!open) return;
    setReadToEnd(false);
    const el = termsBodyRef.current;
    if (el && el.scrollHeight <= el.clientHeight + 8) setReadToEnd(true);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="flex-row items-center gap-3 border-b px-6 py-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-400">
            <ShieldCheck className="size-5" />
          </div>
          <div className="space-y-0.5">
            <DialogTitle className="text-base">{t("terms.title")}</DialogTitle>
            <p className="text-xs text-muted-foreground">{t("terms.version")}</p>
          </div>
        </DialogHeader>

        <div
          ref={termsBodyRef}
          onScroll={handleTermsScroll}
          className="max-h-[60vh] space-y-5 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-muted-foreground"
        >
          <p className="rounded-lg border bg-muted/40 p-3 text-foreground/80">
            {t("terms.introduction")}
            <span className="font-medium text-foreground"> {t("terms.acceptance")}</span>
          </p>

          <section className="space-y-1.5">
            <h4 className="flex items-center gap-2 font-medium text-foreground">
              <span className="flex size-5 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                1
              </span>
              {t("terms.licenseTitle")}
            </h4>
            <p className="pl-7">{t("terms.license")}</p>
          </section>

          <section className="space-y-1.5">
            <h4 className="flex items-center gap-2 font-medium text-foreground">
              <span className="flex size-5 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                2
              </span>
              {t("terms.scopeTitle")}
            </h4>
            <p className="pl-7">{t("terms.scope")}</p>
          </section>

          <section className="space-y-2">
            <h4 className="flex items-center gap-2 font-medium text-destructive">
              <span className="flex size-5 items-center justify-center rounded-md bg-destructive/10 text-xs font-semibold text-destructive">
                3
              </span>
              <AlertTriangle className="size-4" />
              {t("terms.prohibitedTitle")}
            </h4>
            <ul className="ml-7 list-decimal space-y-1.5 rounded-lg border border-destructive/20 bg-destructive/5 p-3 pl-8 text-foreground/80 marker:text-destructive/70">
              <li>{t("terms.noNetworkAttacks")}</li>
              <li>{t("terms.noRealPentesting")}</li>
              <li>{t("terms.noCrime")}</li>
              <li>{t("terms.noTampering")}</li>
              <li>{t("terms.noIllegalUse")}</li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h4 className="flex items-center gap-2 font-medium text-foreground">
              <span className="flex size-5 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                4
              </span>
              {t("terms.ipTitle")}
            </h4>
            <p className="pl-7">{t("terms.ip")}</p>
          </section>

          <section className="space-y-1.5">
            <h4 className="flex items-center gap-2 font-medium text-foreground">
              <span className="flex size-5 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                5
              </span>
              {t("terms.privacyTitle")}
            </h4>
            <p className="pl-7">{t("terms.privacy")}</p>
          </section>

          <section className="space-y-1.5">
            <h4 className="flex items-center gap-2 font-medium text-foreground">
              <span className="flex size-5 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                6
              </span>
              {t("terms.complianceTitle")}
            </h4>
            <p className="pl-7">
              {t("terms.compliance")}
              <span className="font-medium text-foreground"> {t("terms.responsibility")}</span>
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="flex items-center gap-2 font-medium text-foreground">
              <span className="flex size-5 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                7
              </span>
              {t("terms.disclaimerTitle")}
            </h4>
            <p className="pl-7">{t("terms.disclaimer")}</p>
          </section>

          <section className="space-y-1.5">
            <h4 className="flex items-center gap-2 font-medium text-foreground">
              <span className="flex size-5 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                8
              </span>
              {t("terms.changesTitle")}
            </h4>
            <p className="pl-7">{t("terms.changes")}</p>
          </section>
        </div>

        <DialogFooter className="mx-0 mb-0 flex-col items-stretch gap-2 rounded-b-xl px-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">{readToEnd ? t("terms.readAll") : t("terms.scrollToEnd")}</p>
          <DialogClose asChild>
            <Button type="button" disabled={!readToEnd} onClick={onAccept}>
              {t("terms.agreeAll")}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
