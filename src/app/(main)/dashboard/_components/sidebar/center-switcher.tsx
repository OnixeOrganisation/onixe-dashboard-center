"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { Building2, Check, ChevronsUpDown, LogOut, Settings } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { useTranslation } from "@/lib/i18n/i18n-context";
import { clearAuthSession, getActiveTenantId, getStoredCenterName } from "@/lib/storage/session-storage";

export function CenterSwitcher() {
  const { isMobile } = useSidebar();
  const { t } = useTranslation();
  const router = useRouter();
  const [centerName, setCenterName] = React.useState<string>("");
  const [tenantId, setTenantId] = React.useState<string>("");

  const syncCenterInfo = React.useCallback(() => {
    const activeTenant = getActiveTenantId() ?? "";
    setTenantId(activeTenant);
    setCenterName(getStoredCenterName(activeTenant) ?? t("shell.center.defaultCenter"));
  }, [t]);

  React.useEffect(() => {
    syncCenterInfo();

    const handleCenterUpdated = () => {
      syncCenterInfo();
    };
    window.addEventListener("onixe:center-updated", handleCenterUpdated);
    return () => {
      window.removeEventListener("onixe:center-updated", handleCenterUpdated);
    };
  }, [syncCenterInfo]);

  const handleSwitchCenter = () => {
    clearAuthSession();
    router.replace("/auth/login");
  };

  return (
    <div className="px-2 pb-1">
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                className="border border-border/50 bg-sidebar-accent/30 transition-colors hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-border/50">
                  <Building2 className="size-4" />
                </div>

                <div className="grid flex-1 text-left text-xs leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-semibold text-foreground text-sm">
                      {centerName || t("shell.center.defaultCenter")}
                    </span>
                    <Badge
                      variant="outline"
                      className="border-primary/30 bg-primary/5 px-1 py-0 font-bold text-[9px] text-primary uppercase"
                    >
                      {t("shell.center.badge")}
                    </Badge>
                  </div>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {tenantId || t("shell.center.activeTenantLabel")}
                  </span>
                </div>
                <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              className="w-(--radix-dropdown-menu-trigger-width) min-w-60 rounded-lg"
              align="start"
              side={isMobile ? "bottom" : "right"}
              sideOffset={4}
            >
              <DropdownMenuLabel className="flex items-center gap-1.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider">
                <Building2 className="size-3.5 text-primary" />
                {t("shell.center.menuTitle")}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />

              <DropdownMenuItem className="cursor-default gap-2 p-2">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-primary/10 text-primary">
                  <Building2 className="size-3.5" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium text-foreground text-xs">
                    {centerName || t("shell.center.defaultCenter")}
                  </span>
                  <span className="truncate text-[10px] text-muted-foreground">
                    {tenantId || t("shell.center.activeTenantLabel")}
                  </span>
                </div>
                <Check className="ml-auto size-4 text-primary" />
              </DropdownMenuItem>

              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/dashboard/profile")} className="cursor-pointer gap-2 p-2">
                <Settings className="size-4 text-muted-foreground" />
                <span className="font-medium text-xs">{t("shell.center.settings")}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleSwitchCenter} className="cursor-pointer gap-2 p-2">
                <LogOut className="size-4 text-muted-foreground" />
                <span className="font-medium text-xs">{t("shell.center.switchCenter")}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </div>
  );
}
