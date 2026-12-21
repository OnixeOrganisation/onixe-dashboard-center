"use client";

import * as React from "react";

import { AlertCircle, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/i18n-context";
import { getOnboardingState } from "@/lib/storage/session-storage";

export function OnboardingBanner() {
  const { t } = useTranslation();
  const [isSkipped, setIsSkipped] = React.useState(false);

  React.useEffect(() => {
    const syncState = () => {
      setIsSkipped(getOnboardingState() === "skipped");
    };
    syncState();
    window.addEventListener("onixe:onboarding-updated", syncState);
    return () => window.removeEventListener("onixe:onboarding-updated", syncState);
  }, []);

  if (!isSkipped) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-primary/5 px-4 py-2 text-xs md:px-6">
      <div className="flex items-center gap-2 text-foreground">
        <AlertCircle className="size-4 shrink-0 text-primary" />
        <span>{t("shell.onboardingBanner.message")}</span>
      </div>
      <Button
        size="sm"
        variant="outline"
        className="h-7 gap-1.5 text-xs"
        onClick={() => window.dispatchEvent(new Event("onixe:open-onboarding"))}
      >
        <span>{t("shell.onboardingBanner.resume")}</span>
        <ArrowRight className="size-3" />
      </Button>
    </div>
  );
}
