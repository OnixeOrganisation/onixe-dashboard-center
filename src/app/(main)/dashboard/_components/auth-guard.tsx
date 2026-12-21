"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { Loader2 } from "lucide-react";

import { useTranslation } from "@/lib/i18n/i18n-context";
import { getActiveTenantId, getAuthToken } from "@/lib/storage/session-storage";

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const [status, setStatus] = React.useState<"checking" | "authenticated" | "unauthenticated">("checking");

  React.useEffect(() => {
    const token = getAuthToken();
    const tenantId = getActiveTenantId();
    if (!token || !tenantId) {
      setStatus("unauthenticated");
      router.replace("/auth/login");
      return;
    }
    setStatus("authenticated");
  }, [router]);

  if (status !== "authenticated") {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span className="text-sm">{t("shell.authGuardChecking")}</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
