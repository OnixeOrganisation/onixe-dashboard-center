"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { Building2, Check, ChevronsUpDown, Layers, MapPin, Plus } from "lucide-react";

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
import { CampusesApi, type CampusRecord } from "@/lib/api/center-api";

export const ACTIVE_CAMPUS_STORAGE_KEY = "onixe_active_campus_id";

export function CampusSwitcher() {
  const { isMobile } = useSidebar();
  const router = useRouter();
  const [campuses, setCampuses] = React.useState<CampusRecord[]>([]);
  const [activeCampusId, setActiveCampusId] = React.useState<string>("all");
  const [centerName, setCenterName] = React.useState<string>("Onixe Centre");

  const loadCampuses = React.useCallback(async () => {
    if (typeof window !== "undefined") {
      const savedCampus = localStorage.getItem(ACTIVE_CAMPUS_STORAGE_KEY);
      if (savedCampus) setActiveCampusId(savedCampus);

      const savedCenter = localStorage.getItem("onixe_center_name_v1");
      if (savedCenter) {
        setCenterName(savedCenter);
      } else {
        try {
          const rawUser = localStorage.getItem("onixe_auth_user");
          if (rawUser) {
            const parsed = JSON.parse(rawUser);
            if (parsed?.institutionName) setCenterName(parsed.institutionName);
          }
        } catch {
          // Ignore parse errors
        }
      }
    }

    try {
      const data = await CampusesApi.list();
      setCampuses(Array.isArray(data) ? data : []);
    } catch {
      setCampuses([]);
    }
  }, []);

  React.useEffect(() => {
    void loadCampuses();

    const handleRefresh = () => {
      void loadCampuses();
    };
    window.addEventListener("onixe:campus-changed", handleRefresh);
    return () => window.removeEventListener("onixe:campus-changed", handleRefresh);
  }, [loadCampuses]);

  const handleSelectCampus = (campusId: string) => {
    setActiveCampusId(campusId);
    if (typeof window !== "undefined") {
      localStorage.setItem(ACTIVE_CAMPUS_STORAGE_KEY, campusId);
      window.dispatchEvent(new CustomEvent("onixe:campus-selected", { detail: { campusId } }));
    }
  };

  const activeCampus = campuses.find((c) => c.id === activeCampusId);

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
                      {activeCampus ? activeCampus.name : centerName}
                    </span>
                    <Badge
                      variant="outline"
                      className="border-primary/30 bg-primary/5 px-1 py-0 font-bold text-[9px] text-primary uppercase"
                    >
                      Centre
                    </Badge>
                  </div>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {activeCampus
                      ? activeCampus.code || "Campus actif"
                      : `${campuses.length} campus actif${campuses.length > 1 ? "s" : ""}`}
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
                <Building2 className="size-3.5 text-primary" /> Mes Campus & Sites
              </DropdownMenuLabel>
              <DropdownMenuSeparator />

              <DropdownMenuItem onClick={() => handleSelectCampus("all")} className="cursor-pointer gap-2 p-2">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-primary/10 text-primary">
                  <Layers className="size-3.5" />
                </div>
                <div className="flex flex-1 flex-col">
                  <span className="font-medium text-foreground text-xs">Tous les campus</span>
                  <span className="text-[10px] text-muted-foreground">Vue consolidée du centre</span>
                </div>
                {activeCampusId === "all" && <Check className="ml-auto size-4 text-primary" />}
              </DropdownMenuItem>

              {campuses.length > 0 && <DropdownMenuSeparator />}

              {campuses.map((campus) => (
                <DropdownMenuItem
                  key={campus.id}
                  onClick={() => handleSelectCampus(campus.id)}
                  className="cursor-pointer gap-2 p-2"
                >
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                    <MapPin className="size-3.5" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium text-foreground text-xs">{campus.name}</span>
                    <span className="truncate text-[10px] text-muted-foreground">{campus.location || campus.code}</span>
                  </div>
                  {campus.id === activeCampusId && <Check className="ml-auto size-4 text-primary" />}
                </DropdownMenuItem>
              ))}

              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => router.push("/dashboard/campuses")}
                className="cursor-pointer gap-2 p-2 text-primary"
              >
                <div className="flex size-7 shrink-0 items-center justify-center rounded-md border border-primary/40 border-dashed bg-primary/5">
                  <Plus className="size-3.5" />
                </div>
                <span className="font-medium text-xs">Gérer ou créer un campus</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </div>
  );
}
