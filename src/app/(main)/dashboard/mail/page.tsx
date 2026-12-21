"use client";

import Link from "next/link";

import { ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/i18n-context";

export default function Page() {
  const { t } = useTranslation();

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-medium text-sm leading-none">{t("workspace.mail.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("workspace.mail.subtitle")}</p>
        </div>
        <Button asChild variant="ghost" size="icon-sm">
          <Link href="/mail" target="_blank" rel="noreferrer" aria-label={t("workspace.mail.title")}>
            <ExternalLink />
          </Link>
        </Button>
      </div>

      <iframe
        src="/mail"
        title={t("workspace.mail.title")}
        className="min-h-0 flex-1 rounded-lg border bg-background"
      />
    </div>
  );
}
