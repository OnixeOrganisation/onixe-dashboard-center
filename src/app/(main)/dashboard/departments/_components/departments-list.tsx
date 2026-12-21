"use client";

import * as React from "react";

import {
  Award,
  Building,
  GraduationCap,
  Loader2,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/lib/i18n/i18n-context";

import { CreateDepartmentDialog } from "./create-department-dialog";
import { CreateProgramDialog } from "./create-program-dialog";
import type { DepartmentItem, ProgramItem } from "./data";
import {
  type CreateDepartmentPayload,
  type CreateProgramPayload,
  createDepartmentApi,
  createProgramApi,
  fetchDepartments,
  updateDepartmentStatusApi,
} from "./departments.api";

export function DepartmentsList() {
  const { t } = useTranslation();
  const [departments, setDepartments] = React.useState<DepartmentItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedDept, setSelectedDept] = React.useState<DepartmentItem | null>(null);
  const [programDialogOpen, setProgramDialogOpen] = React.useState(false);

  const loadData = React.useCallback(async (showToast = false) => {
    try {
      const data = await fetchDepartments();
      setDepartments(Array.isArray(data) ? data : []);
      if (showToast) {
        toast.success("Départements synchronisés", {
          description: "Données des départements et programmes récupérées en direct depuis le serveur NestJS.",
        });
      }
    } catch (err) {
      toast.error("Impossible de charger les départements", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData(true);
  };

  const handleAddDepartment = async (payload: CreateDepartmentPayload): Promise<boolean> => {
    try {
      const created = await createDepartmentApi(payload);
      setDepartments((prev) => [created, ...prev]);
      toast.success("Département créé avec succès", {
        description: `${created.name} a été enregistré en base de données.`,
      });
      return true;
    } catch (err) {
      toast.error("Échec de création du département", {
        description: err instanceof Error ? err.message : String(err),
      });
      return false;
    }
  };

  const handleAddProgram = async (deptId: string, payload: CreateProgramPayload): Promise<boolean> => {
    try {
      const updated = await createProgramApi(deptId, payload);
      setDepartments((prev) => prev.map((d) => (d.id === deptId ? updated : d)));
      toast.success("Programme académique créé avec succès", {
        description: `${payload.name} a été ajouté au département.`,
      });
      return true;
    } catch (err) {
      toast.error("Échec de création du programme", {
        description: err instanceof Error ? err.message : String(err),
      });
      return false;
    }
  };

  const handleStatusChange = async (deptId: string, status: DepartmentItem["status"]) => {
    try {
      const updated = await updateDepartmentStatusApi(deptId, status);
      setDepartments((prev) => prev.map((d) => (d.id === deptId ? updated : d)));
      toast.success("Statut du département mis à jour", {
        description: `Statut modifié avec succès en ${status}.`,
      });
    } catch (err) {
      toast.error("Erreur de mise à jour du statut", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const filteredDepts = departments.filter((d) => {
    const q = searchQuery.toLowerCase();
    return d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q);
  });

  const totalPrograms = departments.reduce((acc, d) => acc + d.programsCount, 0);
  const totalFaculty = departments.reduce((acc, d) => acc + d.facultyCount, 0);
  const totalStudents = departments.reduce((acc, d) => acc + d.enrolledStudentsCount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("departments.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("departments.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing || isLoading}
            className="h-9 gap-2"
          >
            <RefreshCw className={`size-4 ${isRefreshing ? "animate-spin" : ""}`} />
            {t("departments.refresh")}
          </Button>
          <CreateDepartmentDialog onAddDepartment={handleAddDepartment} />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("departments.kpiEstablished")}
            </span>
            <Building className="size-4 text-primary" />
          </div>
          <div className="mt-2 font-bold text-2xl tracking-tight">{departments.length}</div>
          <div className="mt-1 text-muted-foreground text-xs">{t("departments.kpiEstablishedDesc")}</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("departments.kpiPrograms")}
            </span>
            <Award className="size-4 text-sky-500" />
          </div>
          <div className="mt-2 font-bold text-2xl tracking-tight">{totalPrograms}</div>
          <div className="mt-1 text-muted-foreground text-xs">{t("departments.kpiProgramsDesc")}</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("departments.kpiFaculty")}
            </span>
            <UserCheck className="size-4 text-emerald-500" />
          </div>
          <div className="mt-2 font-bold text-2xl tracking-tight">{totalFaculty}</div>
          <div className="mt-1 text-muted-foreground text-xs">{t("departments.kpiFacultyDesc")}</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("departments.kpiLearners")}
            </span>
            <GraduationCap className="size-4 text-purple-500" />
          </div>
          <div className="mt-2 font-bold text-2xl tracking-tight">{totalStudents}</div>
          <div className="mt-1 text-muted-foreground text-xs">{t("departments.kpiLearnersDesc")}</div>
        </Card>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un département ou un code..."
            className="h-9 pl-8 text-xs"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Loading state */}
      {isLoading ? (
        <div className="flex h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground text-xs">Loading academic departments catalogue...</p>
        </div>
      ) : (
        /* Departments Grid */
        <div className="grid gap-6 md:grid-cols-2">
          {filteredDepts.map((dept) => (
            <Card key={dept.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-bold font-mono text-xs">
                        {dept.code}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className={
                          dept.status === "Active"
                            ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-600 text-xs dark:text-emerald-400"
                            : dept.status === "Archived"
                              ? "border-amber-600/30 bg-amber-500/10 text-amber-600 text-xs dark:text-amber-400"
                              : "border-muted-foreground/30 bg-muted text-muted-foreground text-xs"
                        }
                      >
                        {dept.status}
                      </Badge>
                    </div>
                    <CardTitle className="pt-1 text-lg">{dept.name}</CardTitle>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem
                        onClick={() => {
                          setSelectedDept(dept);
                          setProgramDialogOpen(true);
                        }}
                      >
                        Ajouter une filière
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleStatusChange(dept.id, dept.status === "Active" ? "Archived" : "Active")}
                      >
                        {dept.status === "Active" ? "Archive Department" : "Restore to Active"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <CardDescription className="line-clamp-2 pt-1 text-xs">{dept.description}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 pb-4">
                {/* Department Metrics */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-md border bg-background p-2">
                    <div className="text-[11px] text-muted-foreground">Programs</div>
                    <div className="mt-0.5 font-bold text-base">{dept.programsCount}</div>
                  </div>
                  <div className="rounded-md border bg-background p-2">
                    <div className="text-[11px] text-muted-foreground">Faculty</div>
                    <div className="mt-0.5 font-bold text-base">{dept.facultyCount}</div>
                  </div>
                  <div className="rounded-md border bg-background p-2">
                    <div className="text-[11px] text-muted-foreground">Learners</div>
                    <div className="mt-0.5 font-bold text-base">{dept.enrolledStudentsCount}</div>
                  </div>
                </div>

                {/* Programs List */}
                <div className="space-y-2 border-t pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">Curricula & Programs</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 gap-1 px-2 text-[11px]"
                      onClick={() => {
                        setSelectedDept(dept);
                        setProgramDialogOpen(true);
                      }}
                    >
                      <Plus className="size-3" />
                      Add Program
                    </Button>
                  </div>

                  <div className="space-y-1.5">
                    {dept.programs.map((prog) => (
                      <div
                        key={prog.id}
                        className="flex items-center justify-between rounded-md border p-2 text-xs transition-colors hover:bg-muted/30"
                      >
                        <div className="grid gap-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-semibold text-[11px] text-primary">{prog.code}</span>
                            <span className="font-medium">{prog.name}</span>
                          </div>
                          <span className="text-[11px] text-muted-foreground">
                            {prog.degreeLevel} • {prog.durationMonths} months • {prog.totalEcts} ECTS Credits
                          </span>
                        </div>
                        <Badge variant="secondary" className="text-[10px]">
                          {prog.activeCohortsCount} cohorts
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modals */}
      <CreateProgramDialog
        department={selectedDept}
        open={programDialogOpen}
        onOpenChange={setProgramDialogOpen}
        onAddProgram={handleAddProgram}
      />
    </div>
  );
}
