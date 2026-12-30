"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { Loader2 } from "lucide-react";

import { getCurrentSessionApi } from "@/app/(main)/auth/_components/auth.api";
import { useTranslation } from "@/lib/i18n/i18n-context";
import { AUTH_USER_KEY, clearAuthSession, setStoredCenterName, TENANT_ID_KEY } from "@/lib/storage/session-storage";

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const [status, setStatus] = React.useState<"checking" | "authenticated" | "unauthenticated">("checking");

  React.useEffect(() => {
    let active = true;

    const validateSession = async () => {
      try {
        const session = await getCurrentSessionApi();
        if (!active) return;

        if (!session?.user?.tenantId) {
          clearAuthSession();
          setStatus("unauthenticated");
          router.replace("/auth/login");
          return;
        }

        try {
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(session.user));
          localStorage.setItem(TENANT_ID_KEY, session.user.tenantId);
          if (session.user.institutionName) {
            setStoredCenterName(session.user.institutionName, session.user.tenantId);
          }
        } catch {
          // Ignore storage errors
        }

        setStatus("authenticated");
      } catch {
        if (!active) return;
        clearAuthSession();
        setStatus("unauthenticated");
        router.replace("/auth/login");
      }
    };

    void validateSession();
    return () => {
      active = false;
    };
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
