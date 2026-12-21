"use client";

import * as React from "react";

import {
  BookOpen,
  Calendar,
  ExternalLink,
  FolderKanban,
  GitBranch,
  GraduationCap,
  Layers,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Video,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  addSessionExerciseApi,
  createFiliereApi,
  createModuleSessionApi,
  createSpecialtyApi,
  createStructuredModuleApi,
  createWorkSessionApi,
  type DiplomaType,
  type FiliereItem,
  fetchFilieres,
  fetchModuleSessions,
  fetchSpecialties,
  fetchStructuredModules,
  fetchWorkSessions,
  type ModuleSessionItem,
  type SpecialtyItem,
  type StructuredModuleItem,
  type WorkSessionDeliveryMode,
  type WorkSessionItem,
  type WorkSessionTargetType,
} from "@/lib/api/academic-structure.api";
import { useTranslation } from "@/lib/i18n/i18n-context";

import { fetchCohorts } from "../../cohorts/_components/cohorts.api";
import type { CohortItem } from "../../cohorts/_components/data";
import type { DepartmentItem } from "../../departments/_components/data";
import { fetchDepartments } from "../../departments/_components/departments.api";

const DIPLOMA_TYPES: DiplomaType[] = ["DQP", "CQP", "AQP"];

function getDiplomaBadgeClass(type: DiplomaType): string {
  if (type === "DQP") return "border-primary/40 bg-primary/10 text-primary";
  if (type === "CQP") return "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  return "border-amber-600/40 bg-amber-500/10 text-amber-700 dark:text-amber-300";
}

export function AcademicStructureView() {
  const { t } = useTranslation();

  const [isLoading, setIsLoading] = React.useState(true);
  const [departments, setDepartments] = React.useState<DepartmentItem[]>([]);
  const [filieres, setFilieres] = React.useState<FiliereItem[]>([]);
  const [specialties, setSpecialties] = React.useState<SpecialtyItem[]>([]);
  const [modules, setModules] = React.useState<StructuredModuleItem[]>([]);
  const [moduleSessions, setModuleSessions] = React.useState<ModuleSessionItem[]>([]);
  const [workSessions, setWorkSessions] = React.useState<WorkSessionItem[]>([]);
  const [cohorts, setCohorts] = React.useState<CohortItem[]>([]);

  const [diplomaFilter, setDiplomaFilter] = React.useState<"ALL" | DiplomaType>("ALL");
  const [specialtyFilter, setSpecialtyFilter] = React.useState<string>("all");

  // Selected module for pedagogical sessions modal
  const [activeModule, setActiveModule] = React.useState<StructuredModuleItem | null>(null);
  const [newSessionTitle, setNewSessionTitle] = React.useState("");
  const [newSessionHours, setNewSessionHours] = React.useState("4");
  const [exerciseDrafts, setExerciseDrafts] = React.useState<Record<string, string>>({});

  // Quick create dialogs
  const [filiereModalOpen, setFiliereModalOpen] = React.useState(false);
  const [filiereForm, setFiliereForm] = React.useState({
    departmentId: "",
    code: "",
    name: "",
    headOfFiliereName: "",
  });

  const [specialtyModalOpen, setSpecialtyModalOpen] = React.useState(false);
  const [specialtyForm, setSpecialtyForm] = React.useState<{
    departmentId: string;
    filiereId: string;
    code: string;
    name: string;
    diplomaType: DiplomaType;
    projectTitle: string;
  }>({
    departmentId: "",
    filiereId: "",
    code: "",
    name: "",
    diplomaType: "DQP",
    projectTitle: "",
  });

  const [moduleModalOpen, setModuleModalOpen] = React.useState(false);
  const [moduleForm, setModuleForm] = React.useState<{
    specialtyId: string;
    code: string;
    title: string;
    totalHours: string;
    coefficient: string;
    subProjectTitle: string;
  }>({
    specialtyId: "",
    code: "",
    title: "",
    totalHours: "36",
    coefficient: "2",
    subProjectTitle: "",
  });

  const [workSessionModalOpen, setWorkSessionModalOpen] = React.useState(false);
  const [wsForm, setWsForm] = React.useState<{
    targetType: WorkSessionTargetType;
    cohortId: string;
    moduleId: string;
    date: string;
    startTime: string;
    endTime: string;
    deliveryMode: WorkSessionDeliveryMode;
    roomId: string;
    meetingUrl: string;
    topic: string;
  }>({
    targetType: "cohort",
    cohortId: "",
    moduleId: "",
    date: new Date().toISOString().split("T")[0],
    startTime: "08:30",
    endTime: "11:30",
    deliveryMode: "in_person",
    roomId: "room-101",
    meetingUrl: "",
    topic: "",
  });

  const loadAll = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [deptsData, filData, specData, modData, mSesData, wsData, cohData] = await Promise.all([
        fetchDepartments().catch(() => []),
        fetchFilieres().catch(() => []),
        fetchSpecialties().catch(() => []),
        fetchStructuredModules().catch(() => []),
        fetchModuleSessions().catch(() => []),
        fetchWorkSessions().catch(() => []),
        fetchCohorts().catch(() => []),
      ]);
      setDepartments(Array.isArray(deptsData) ? deptsData : []);
      setFilieres(Array.isArray(filData) ? filData : []);
      setSpecialties(Array.isArray(specData) ? specData : []);
      setModules(Array.isArray(modData) ? modData : []);
      setModuleSessions(Array.isArray(mSesData) ? mSesData : []);
      setWorkSessions(Array.isArray(wsData) ? wsData : []);
      setCohorts(Array.isArray(cohData) ? cohData : []);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredSpecialties = specialties.filter((s) => diplomaFilter === "ALL" || s.diplomaType === diplomaFilter);

  const filteredModules = modules.filter((m) => {
    if (diplomaFilter !== "ALL" && m.diplomaType !== diplomaFilter) return false;
    if (specialtyFilter !== "all" && m.specialtyId !== specialtyFilter) return false;
    return true;
  });

  const getDeptName = (id: string) => departments.find((d) => d.id === id)?.name || id;
  const getFiliereName = (id: string) => filieres.find((f) => f.id === id)?.name || id;
  const getSpecialty = (id: string) => specialties.find((s) => s.id === id);
  const getCohortName = (id?: string) => cohorts.find((c) => c.id === id)?.name || id || "—";
  const getModuleTitle = (id?: string) => modules.find((m) => m.id === id)?.title || id || "—";

  const handleCreateFiliere = async () => {
    if (!filiereForm.departmentId || !filiereForm.code || !filiereForm.name) {
      toast.error("Champs requis manquants");
      return;
    }
    try {
      const created = await createFiliereApi(filiereForm);
      setFilieres((prev) => [created, ...prev]);
      setFiliereModalOpen(false);
      setFiliereForm({ departmentId: "", code: "", name: "", headOfFiliereName: "" });
      toast.success("Filiere creee");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCreateSpecialty = async () => {
    if (!specialtyForm.departmentId || !specialtyForm.filiereId || !specialtyForm.code || !specialtyForm.name) {
      toast.error("Champs requis manquants");
      return;
    }
    try {
      const created = await createSpecialtyApi(specialtyForm);
      setSpecialties((prev) => [created, ...prev]);
      setSpecialtyModalOpen(false);
      setSpecialtyForm({
        departmentId: "",
        filiereId: "",
        code: "",
        name: "",
        diplomaType: "DQP",
        projectTitle: "",
      });
      toast.success("Specialite creee");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCreateModule = async () => {
    const spec = getSpecialty(moduleForm.specialtyId);
    if (!spec || !moduleForm.code || !moduleForm.title) {
      toast.error("Champs requis manquants");
      return;
    }
    try {
      const created = await createStructuredModuleApi({
        specialtyId: spec.id,
        filiereId: spec.filiereId,
        departmentId: spec.departmentId,
        diplomaType: spec.diplomaType,
        code: moduleForm.code,
        title: moduleForm.title,
        totalHours: Number(moduleForm.totalHours) || 24,
        coefficient: Number(moduleForm.coefficient) || 2,
      });
      setModules((prev) => [...prev, created]);
      setModuleModalOpen(false);
      setModuleForm({
        specialtyId: "",
        code: "",
        title: "",
        totalHours: "36",
        coefficient: "2",
        subProjectTitle: "",
      });
      toast.success("Module cree");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAddModuleSession = async () => {
    if (!activeModule || !newSessionTitle.trim()) return;
    try {
      const created = await createModuleSessionApi({
        moduleId: activeModule.id,
        title: newSessionTitle.trim(),
        durationHours: Number(newSessionHours) || 4,
      });
      setModuleSessions((prev) => [...prev, created]);
      setNewSessionTitle("");
      toast.success("Session pedagogique ajoutee");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAddExercise = async (sessionId: string) => {
    const title = (exerciseDrafts[sessionId] || "").trim();
    if (!title) return;
    try {
      const created = await addSessionExerciseApi(sessionId, {
        title,
        instructions: title,
        type: "Practice",
      });
      setModuleSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? { ...s, exerciseIds: [...s.exerciseIds, created.id], exercises: [...(s.exercises || []), created] }
            : s,
        ),
      );
      setExerciseDrafts((prev) => ({ ...prev, [sessionId]: "" }));
      toast.success("Exercice ajoute");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCreateWorkSession = async () => {
    try {
      const created = await createWorkSessionApi({
        targetType: wsForm.targetType,
        cohortId: wsForm.targetType === "cohort" ? wsForm.cohortId : undefined,
        moduleId: wsForm.targetType === "module" ? wsForm.moduleId : undefined,
        date: wsForm.date,
        startTime: wsForm.startTime,
        endTime: wsForm.endTime,
        deliveryMode: wsForm.deliveryMode,
        roomId: wsForm.deliveryMode === "in_person" ? wsForm.roomId : undefined,
        meetingUrl: wsForm.deliveryMode === "online" ? wsForm.meetingUrl : undefined,
        topic: wsForm.topic || undefined,
      });
      setWorkSessions((prev) => [created, ...prev]);
      setWorkSessionModalOpen(false);
      toast.success("Session de travail planifiee");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const activeModuleSessions = activeModule ? moduleSessions.filter((s) => s.moduleId === activeModule.id) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("academic.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("academic.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={diplomaFilter} onValueChange={(v) => setDiplomaFilter(v as "ALL" | DiplomaType)}>
            <SelectTrigger className="h-9 w-44 text-xs">
              <SelectValue placeholder={t("academic.diplomaFilter")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t("academic.allDiplomas")}</SelectItem>
              {DIPLOMA_TYPES.map((dt) => (
                <SelectItem key={dt} value={dt}>
                  {dt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => void loadAll()} disabled={isLoading} className="gap-2">
            <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
            {t("common.all")}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <Tabs defaultValue="specialties" className="space-y-4">
          <TabsList>
            <TabsTrigger value="filieres" className="gap-1.5">
              <GitBranch className="size-3.5" />
              {t("academic.tabs.filieres")} ({filieres.length})
            </TabsTrigger>
            <TabsTrigger value="specialties" className="gap-1.5">
              <GraduationCap className="size-3.5" />
              {t("academic.tabs.specialties")} ({filteredSpecialties.length})
            </TabsTrigger>
            <TabsTrigger value="modules" className="gap-1.5">
              <BookOpen className="size-3.5" />
              {t("academic.tabs.modules")} ({filteredModules.length})
            </TabsTrigger>
            <TabsTrigger value="work-sessions" className="gap-1.5">
              <Calendar className="size-3.5" />
              {t("academic.tabs.workSessions")} ({workSessions.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: FILIERES */}
          <TabsContent value="filieres">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">{t("academic.tabs.filieres")}</CardTitle>
                  <CardDescription>{t("academic.headOfFiliere")}</CardDescription>
                </div>
                <Button size="sm" className="gap-1.5" onClick={() => setFiliereModalOpen(true)}>
                  <Plus className="size-3.5" />
                  {t("academic.newFiliere")}
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>{t("academic.tabs.filieres")}</TableHead>
                      <TableHead>{t("cohorts.department")}</TableHead>
                      <TableHead>{t("academic.headOfFiliere")}</TableHead>
                      <TableHead>{t("common.status")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filieres.map((f) => (
                      <TableRow key={f.id}>
                        <TableCell className="font-mono text-xs">{f.code}</TableCell>
                        <TableCell className="font-medium text-sm">{f.name}</TableCell>
                        <TableCell className="text-muted-foreground text-xs">{getDeptName(f.departmentId)}</TableCell>
                        <TableCell className="text-xs">{f.headOfFiliereName || "—"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {f.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: SPECIALTIES & PROJECTS */}
          <TabsContent value="specialties">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">{t("academic.tabs.specialties")}</CardTitle>
                  <CardDescription>{t("academic.project")}</CardDescription>
                </div>
                <Button size="sm" className="gap-1.5" onClick={() => setSpecialtyModalOpen(true)}>
                  <Plus className="size-3.5" />
                  {t("academic.newSpecialty")}
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>{t("cohorts.specialty")}</TableHead>
                      <TableHead>{t("academic.diplomaFilter")}</TableHead>
                      <TableHead>{t("academic.tabs.filieres")}</TableHead>
                      <TableHead>{t("academic.project")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSpecialties.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="py-8 text-center text-muted-foreground text-xs">
                          {t("academic.noData")}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredSpecialties.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell className="font-mono text-xs">{s.code}</TableCell>
                          <TableCell>
                            <div className="font-medium text-sm">{s.name}</div>
                            {s.nameEn && <div className="text-muted-foreground text-[11px]">{s.nameEn}</div>}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={getDiplomaBadgeClass(s.diplomaType)}>
                              {s.diplomaType}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-xs">{getFiliereName(s.filiereId)}</TableCell>
                          <TableCell className="text-xs">
                            <span className="inline-flex items-center gap-1.5">
                              <FolderKanban className="size-3.5 text-primary" />
                              {s.project?.title || "—"}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: MODULES, SUB-PROJECTS & MODULE SESSIONS */}
          <TabsContent value="modules">
            <Card>
              <CardHeader className="flex flex-wrap items-center justify-between gap-3 sm:flex-row">
                <div>
                  <CardTitle className="text-base">{t("academic.tabs.modules")}</CardTitle>
                  <CardDescription>{t("academic.subProject")}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
                    <SelectTrigger className="h-9 w-52 text-xs">
                      <SelectValue placeholder={t("cohorts.specialty")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("common.all")}</SelectItem>
                      {filteredSpecialties.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.code} ({s.diplomaType})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button size="sm" className="gap-1.5" onClick={() => setModuleModalOpen(true)}>
                    <Plus className="size-3.5" />
                    {t("academic.newModule")}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("academic.moduleOrder")}</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Module</TableHead>
                      <TableHead>{t("academic.diplomaFilter")}</TableHead>
                      <TableHead>{t("academic.subProject")}</TableHead>
                      <TableHead className="text-right">{t("academic.sessionsCount")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredModules.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="py-8 text-center text-muted-foreground text-xs">
                          {t("academic.noData")}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredModules.map((m) => {
                        const sessionsCount = moduleSessions.filter((ms) => ms.moduleId === m.id).length;
                        return (
                          <TableRow key={m.id}>
                            <TableCell className="font-semibold text-xs">#{m.order}</TableCell>
                            <TableCell className="font-mono text-xs">{m.code}</TableCell>
                            <TableCell>
                              <div className="font-medium text-sm">{m.title}</div>
                              <div className="text-muted-foreground text-[11px]">
                                {getSpecialty(m.specialtyId)?.code || m.specialtyId} | {m.totalHours}h | coef.{" "}
                                {m.coefficient}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={getDiplomaBadgeClass(m.diplomaType)}>
                                {m.diplomaType}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs">{m.subProject?.title || "—"}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1.5 text-xs"
                                onClick={() => setActiveModule(m)}
                              >
                                <Layers className="size-3.5" />
                                {sessionsCount}
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: WORK SESSIONS (COHORT OR MODULE | IN PERSON OR ONLINE) */}
          <TabsContent value="work-sessions">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">{t("academic.tabs.workSessions")}</CardTitle>
                  <CardDescription>
                    {t("academic.targetCohort")} / {t("academic.targetModule")} | {t("academic.inPerson")} /{" "}
                    {t("academic.online")}
                  </CardDescription>
                </div>
                <Button size="sm" className="gap-1.5" onClick={() => setWorkSessionModalOpen(true)}>
                  <Plus className="size-3.5" />
                  {t("academic.newWorkSession")}
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Cible</TableHead>
                      <TableHead>Lieu / Lien</TableHead>
                      <TableHead>Sujet</TableHead>
                      <TableHead>{t("common.status")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {workSessions.map((ws) => (
                      <TableRow key={ws.id}>
                        <TableCell className="text-xs">
                          <div className="font-medium">{ws.date}</div>
                          <div className="text-muted-foreground">
                            {ws.startTime} - {ws.endTime}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge variant="secondary" className="mr-1.5 text-[10px]">
                            {ws.targetType === "cohort" ? t("academic.targetCohort") : t("academic.targetModule")}
                          </Badge>
                          {ws.targetType === "cohort" ? getCohortName(ws.cohortId) : getModuleTitle(ws.moduleId)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {ws.deliveryMode === "online" ? (
                            <a
                              href={ws.meetingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-primary hover:underline"
                            >
                              <Video className="size-3.5" />
                              Google Meet
                              <ExternalLink className="size-3" />
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3.5 text-muted-foreground" />
                              {ws.roomId}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">{ws.topic || "—"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {ws.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* MODULE SESSIONS & EXERCISES MODAL */}
      <Dialog open={Boolean(activeModule)} onOpenChange={(o) => (!o ? setActiveModule(null) : undefined)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {activeModule?.code} — {activeModule?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder={t("academic.addSession")}
                value={newSessionTitle}
                onChange={(e) => setNewSessionTitle(e.target.value)}
              />
              <Input
                type="number"
                className="w-20"
                value={newSessionHours}
                onChange={(e) => setNewSessionHours(e.target.value)}
              />
              <Button size="sm" onClick={() => void handleAddModuleSession()}>
                <Plus className="size-4" />
              </Button>
            </div>
            <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
              {activeModuleSessions.map((ses) => (
                <div key={ses.id} className="space-y-2 rounded-lg border p-3 text-xs">
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      #{ses.order} {ses.title}
                    </span>
                    <Badge variant="secondary">{ses.durationHours}h</Badge>
                  </div>
                  <div className="space-y-1 pl-3">
                    {(ses.exercises || []).map((ex) => (
                      <div key={ex.id} className="text-muted-foreground">
                        - {ex.title} ({ex.type})
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Input
                      className="h-8 text-xs"
                      placeholder={t("academic.addExercise")}
                      value={exerciseDrafts[ses.id] || ""}
                      onChange={(e) => setExerciseDrafts((prev) => ({ ...prev, [ses.id]: e.target.value }))}
                    />
                    <Button size="sm" variant="outline" className="h-8" onClick={() => void handleAddExercise(ses.id)}>
                      <Plus className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* CREATE FILIERE DIALOG */}
      <Dialog open={filiereModalOpen} onOpenChange={setFiliereModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("academic.newFiliere")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">{t("cohorts.department")}</Label>
              <Select
                value={filiereForm.departmentId}
                onValueChange={(v) => setFiliereForm((p) => ({ ...p, departmentId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("cohorts.department")} />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Input
              placeholder="Code (ex: BG)"
              value={filiereForm.code}
              onChange={(e) => setFiliereForm((p) => ({ ...p, code: e.target.value }))}
            />
            <Input
              placeholder="Nom de la filiere"
              value={filiereForm.name}
              onChange={(e) => setFiliereForm((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              placeholder={t("academic.headOfFiliere")}
              value={filiereForm.headOfFiliereName}
              onChange={(e) => setFiliereForm((p) => ({ ...p, headOfFiliereName: e.target.value }))}
            />
          </div>
          <DialogFooter>
            <Button onClick={() => void handleCreateFiliere()}>{t("common.create")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CREATE SPECIALTY DIALOG */}
      <Dialog open={specialtyModalOpen} onOpenChange={setSpecialtyModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("academic.newSpecialty")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Select
              value={specialtyForm.departmentId}
              onValueChange={(v) => setSpecialtyForm((p) => ({ ...p, departmentId: v, filiereId: "" }))}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("cohorts.department")} />
              </SelectTrigger>
              <SelectContent>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={specialtyForm.filiereId}
              onValueChange={(v) => setSpecialtyForm((p) => ({ ...p, filiereId: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("academic.tabs.filieres")} />
              </SelectTrigger>
              <SelectContent>
                {filieres
                  .filter((f) => !specialtyForm.departmentId || f.departmentId === specialtyForm.departmentId)
                  .map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <Select
              value={specialtyForm.diplomaType}
              onValueChange={(v) => setSpecialtyForm((p) => ({ ...p, diplomaType: v as DiplomaType }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DIPLOMA_TYPES.map((dt) => (
                  <SelectItem key={dt} value={dt}>
                    {dt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Code (ex: DA)"
              value={specialtyForm.code}
              onChange={(e) => setSpecialtyForm((p) => ({ ...p, code: e.target.value }))}
            />
            <Input
              placeholder="Nom de la specialite"
              value={specialtyForm.name}
              onChange={(e) => setSpecialtyForm((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              placeholder={t("academic.project")}
              value={specialtyForm.projectTitle}
              onChange={(e) => setSpecialtyForm((p) => ({ ...p, projectTitle: e.target.value }))}
            />
          </div>
          <DialogFooter>
            <Button onClick={() => void handleCreateSpecialty()}>{t("common.create")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CREATE MODULE DIALOG */}
      <Dialog open={moduleModalOpen} onOpenChange={setModuleModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("academic.newModule")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Select
              value={moduleForm.specialtyId}
              onValueChange={(v) => setModuleForm((p) => ({ ...p, specialtyId: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("cohorts.specialty")} />
              </SelectTrigger>
              <SelectContent>
                {filteredSpecialties.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.code} — {s.name} ({s.diplomaType})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Code (ex: DA-M03)"
              value={moduleForm.code}
              onChange={(e) => setModuleForm((p) => ({ ...p, code: e.target.value }))}
            />
            <Input
              placeholder="Titre du module"
              value={moduleForm.title}
              onChange={(e) => setModuleForm((p) => ({ ...p, title: e.target.value }))}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                placeholder="Heures"
                value={moduleForm.totalHours}
                onChange={(e) => setModuleForm((p) => ({ ...p, totalHours: e.target.value }))}
              />
              <Input
                type="number"
                placeholder="Coefficient"
                value={moduleForm.coefficient}
                onChange={(e) => setModuleForm((p) => ({ ...p, coefficient: e.target.value }))}
              />
            </div>
            <Input
              placeholder={t("academic.subProject")}
              value={moduleForm.subProjectTitle}
              onChange={(e) => setModuleForm((p) => ({ ...p, subProjectTitle: e.target.value }))}
            />
          </div>
          <DialogFooter>
            <Button onClick={() => void handleCreateModule()}>{t("common.create")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CREATE WORK SESSION DIALOG */}
      <Dialog open={workSessionModalOpen} onOpenChange={setWorkSessionModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("academic.newWorkSession")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Select
              value={wsForm.targetType}
              onValueChange={(v) => setWsForm((p) => ({ ...p, targetType: v as WorkSessionTargetType }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cohort">{t("academic.targetCohort")}</SelectItem>
                <SelectItem value="module">{t("academic.targetModule")}</SelectItem>
              </SelectContent>
            </Select>
            {wsForm.targetType === "cohort" ? (
              <Select value={wsForm.cohortId} onValueChange={(v) => setWsForm((p) => ({ ...p, cohortId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder={t("academic.targetCohort")} />
                </SelectTrigger>
                <SelectContent>
                  {cohorts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Select value={wsForm.moduleId} onValueChange={(v) => setWsForm((p) => ({ ...p, moduleId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder={t("academic.targetModule")} />
                </SelectTrigger>
                <SelectContent>
                  {modules.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.code} — {m.title} ({m.diplomaType})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <div className="grid grid-cols-3 gap-2">
              <Input
                type="date"
                value={wsForm.date}
                onChange={(e) => setWsForm((p) => ({ ...p, date: e.target.value }))}
              />
              <Input
                type="time"
                value={wsForm.startTime}
                onChange={(e) => setWsForm((p) => ({ ...p, startTime: e.target.value }))}
              />
              <Input
                type="time"
                value={wsForm.endTime}
                onChange={(e) => setWsForm((p) => ({ ...p, endTime: e.target.value }))}
              />
            </div>
            <Select
              value={wsForm.deliveryMode}
              onValueChange={(v) => setWsForm((p) => ({ ...p, deliveryMode: v as WorkSessionDeliveryMode }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="in_person">{t("academic.inPerson")}</SelectItem>
                <SelectItem value="online">{t("academic.online")}</SelectItem>
              </SelectContent>
            </Select>
            {wsForm.deliveryMode === "in_person" ? (
              <Input
                placeholder="ID salle (ex: room-101)"
                value={wsForm.roomId}
                onChange={(e) => setWsForm((p) => ({ ...p, roomId: e.target.value }))}
              />
            ) : (
              <Input
                placeholder={t("academic.meetingUrlPlaceholder")}
                value={wsForm.meetingUrl}
                onChange={(e) => setWsForm((p) => ({ ...p, meetingUrl: e.target.value }))}
              />
            )}
            <Input
              placeholder="Sujet de la session"
              value={wsForm.topic}
              onChange={(e) => setWsForm((p) => ({ ...p, topic: e.target.value }))}
            />
          </div>
          <DialogFooter>
            <Button onClick={() => void handleCreateWorkSession()}>{t("common.create")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
