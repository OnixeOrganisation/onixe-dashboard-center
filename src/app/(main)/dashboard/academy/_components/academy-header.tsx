"use client";

import Link from "next/link";

import { BookOpenCheck, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/i18n-context";

export function AcademyHeader() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-1">
        <h1 className="text-3xl tracking-tight">{t("academy.title")}</h1>
        <p className="text-muted-foreground text-sm">{t("academy.subtitle")}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 lg:w-fit">
        <Button asChild size="sm" variant="outline">
          <Link href="/dashboard/courses">
            <BookOpenCheck />
            {t("academy.actions.courses")}
          </Link>
        </Button>
        <Button asChild size="sm">
          <Link href="/dashboard/calendar?action=new-session">
            <Plus />
            {t("academy.actions.newSession")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
