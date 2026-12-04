"use client";

import * as React from "react";

import Image from "next/image";
import Link from "next/link";

import { useShallow } from "zustand/react/shallow";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { APP_CONFIG } from "@/config/app-config";
import { rootUser } from "@/data/users";
import { sidebarItems } from "@/navigation/sidebar/sidebar-items";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { CampusSwitcher } from "./campus-switcher";
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";
// import { SupportCard } from "./support-card";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const [authUser, setAuthUser] = React.useState(rootUser);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem("onixe_auth_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.email) {
          setAuthUser({
            id: parsed.id || "usr_current",
            name: parsed.name || "Administrateur",
            username: parsed.name || "admin",
            email: parsed.email,
            avatar: parsed.avatar || "",
            role: parsed.role || "TENANT_ADMIN",
          });
        }
      }
    } catch {
      // Fallback to rootUser
    }
  }, []);
  const { sidebarVariant, sidebarCollapsible, isSynced } = usePreferencesStore(
    useShallow((s) => ({
      sidebarVariant: s.values.sidebar_variant,
      sidebarCollapsible: s.values.sidebar_collapsible,
      isSynced: s.isSynced,
    })),
  );

  const variant = isSynced ? sidebarVariant : props.variant;
  const collapsible = isSynced ? sidebarCollapsible : props.collapsible;

  return (
    <Sidebar {...props} variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link prefetch={false} href="/dashboard/academy" className="flex items-center gap-3 px-1">
                <Image
                  src="/images/logo-court.png"
                  alt="Onixe Logo"
                  width={32}
                  height={32}
                  className="size-8 shrink-0 object-contain"
                  priority
                />
                <span className="font-bold text-foreground text-lg tracking-tight">{APP_CONFIG.name}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <CampusSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={sidebarItems} />
      </SidebarContent>
      <SidebarFooter>
        {/* <SupportCard /> */}
        <NavUser user={authUser} />
      </SidebarFooter>
    </Sidebar>
  );
}
