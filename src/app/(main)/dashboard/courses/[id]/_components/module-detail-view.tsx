"use client";

import * as React from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  ArrowLeft,
  CalendarClock,
  ClipboardList,
  FolderKanban,
  Layers,
  Loader2,
  MapPin,
  Plus,
  UserCheck,
  Video,
} from "lucide-react";
import { toast } from "sonner";

import { fetchCampuses } from "@/app/(main)/dashboard/campuses/_components/campuses.api";
import type { ClassroomItem } from "@/app/(main)/dashboard/campuses/_components/data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  addSessionExerciseApi,
  createModuleSessionApi,
  createWorkSessionApi,
  type ExerciseType,
  fetchModuleSessions,
  fetchSpecialtyById,
  fetchStructuredModuleById,
  fetchWorkSessions,
  type ModuleSessionItem,
  type SpecialtyItem,
  type StructuredModuleItem,
  upsertModuleSubProjectApi,
  type WorkSessionDeliveryMode,
  type WorkSessionItem,
} from "@/lib/api/academic-structure.api";
import { createLessonApi, fetchLessonsByModule, type LessonItem } from "@/lib/api/lessons.api";
import { useTranslation } from "@/lib/i18n/i18n-context";

interface DynamicRoomOption {
  id: string;
  label: string;
}

export function ModuleDetailView() {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const moduleId = params?.id;

  const [isLoading, setIsLoading] = React.useState(true);
  const [mod, setMod] = React.useState<StructuredModuleItem | null>(null);
  const [specialty, setSpecialty] = React.useState<SpecialtyItem | null>(null);
  const [moduleSessions, setModuleSessions] = React.useState<ModuleSessionItem[]>([]);
  const [lessons, setLessons] = React.useState<LessonItem[]>([]);
  const [lessonOpen, setLessonOpen] = React.useState(false);
  const [lessonForm, setLessonForm] = React.useState({ title: "", description: "" });
  const [workSessions, setWorkSessions] = React.useState<WorkSessionItem[]>([]);
  const [rooms, setRooms] = React.useState<DynamicRoomOption[]>([]);

  const [subProjectOpen, setSubProjectOpen] = React.useState(false);
  const [subProjectForm, setSubProjectForm] = React.useState({ title: "", description: "" });

  const [sessionOpen, setSessionOpen] = React.useState(false);
  const [sessionForm, setSessionForm] = React.useState({ title: "", description: "", durationHours: "4" });

  const [exerciseSession, setExerciseSession] = React.useState<ModuleSessionItem | null>(null);
  const [exerciseForm, setExerciseForm] = React.useState<{
    title: string;
    instructions: string;
    type: ExerciseType;
  }>({
    title: "",
    instructions: "",
    type: "Practice",
  });

  const [workSessionOpen, setWorkSessionOpen] = React.useState(false);
  const [workSessionForm, setWorkSessionForm] = React.useState<{
    date: string;
    startTime: string;
    endTime: string;
    deliveryMode: WorkSessionDeliveryMode;
    roomId: string;
    meetingUrl: string;
    topic: string;
  }>({
    date: new Date().toISOString().slice(0, 10),
    startTime: "08:30",
    endTime: "12:00",
    deliveryMode: "in_person",
    roomId: "",
    meetingUrl: "",
    topic: "",
  });

  const loadData = React.useCallback(async () => {
    if (!moduleId) return;
    setIsLoading(true);
    try {
      const [moduleData, modSessions, lessonList, wSessions, campuses] = await Promise.all([
        fetchStructuredModuleById(moduleId),
        fetchModuleSessions(moduleId).catch(() => []),
        fetchLessonsByModule(moduleId).catch(() => []),
        fetchWorkSessions({ moduleId }).catch(() => []),
        fetchCampuses().catch(() => []),
      ]);
      setMod(moduleData);
      setSubProjectForm({
        title: moduleData.subProject?.title || "",
        description: moduleData.subProject?.description || "",
      });
      setModuleSessions(Array.isArray(modSessions) ? modSessions : []);
      setLessons(Array.isArray(lessonList) ? lessonList : []);
      setWorkSessions(Array.isArray(wSessions) ? wSessions : []);

      const roomOpts: DynamicRoomOption[] = [];
      for (const campus of Array.isArray(campuses) ? campuses : []) {
        const list: ClassroomItem[] = Array.isArray(campus.classrooms) ? campus.classrooms : [];
        for (const r of list) {
          roomOpts.push({
            id: r.id,
            label: `${r.name} — ${r.type} (${r.capacity} places)`,
          });
        }
      }
      setRooms(roomOpts);

      if (moduleData.specialtyId) {
        const spec = await fetchSpecialtyById(moduleData.specialtyId).catch(() => null);
        setSpecialty(spec);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  }, [moduleId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveSubProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mod || !subProjectForm.title.trim()) return;
    try {
      const saved = await upsertModuleSubProjectApi(mod.id, subProjectForm);
      setMod({ ...mod, subProjectId: saved.id, subProject: saved });
      setSubProjectOpen(false);
      toast.success("Sous-projet enregistré");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mod || !lessonForm.title.trim()) return;
    try {
      const created = await createLessonApi({
        moduleId: mod.id,
        title: lessonForm.title.trim(),
        description: lessonForm.description.trim() || undefined,
      });
      setLessons((prev) => [...prev, created]);
      setLessonOpen(false);
      setLessonForm({ title: "", description: "" });
      toast.success("Leçon créée en brouillon");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAddModuleSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mod || !sessionForm.title.trim()) return;
    try {
      const created = await createModuleSessionApi({
        moduleId: mod.id,
        title: sessionForm.title.trim(),
        description: sessionForm.description.trim() || undefined,
        durationHours: Number(sessionForm.durationHours) || 2,
      });
      setModuleSessions((prev) => [...prev, { ...created, exercises: created.exercises ?? [] }]);
      setSessionOpen(false);
      setSessionForm({ title: "", description: "", durationHours: "4" });
      toast.success("Session pédagogique ajoutée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAddExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exerciseSession || !exerciseForm.title.trim() || !exerciseForm.instructions.trim()) return;
    try {
      const created = await addSessionExerciseApi(exerciseSession.id, exerciseForm);
      setModuleSessions((prev) =>
        prev.map((s) =>
          s.id === exerciseSession.id
            ? {
                ...s,
                exerciseIds: [...s.exerciseIds, created.id],
                exercises: [...(s.exercises ?? []), created],
              }
            : s,
        ),
      );
      setExerciseSession(null);
      setExerciseForm({ title: "", instructions: "", type: "Practice" });
      toast.success("Exercice ajouté à la session");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAddWorkSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mod) return;
    if (workSessionForm.deliveryMode === "in_person" && !workSessionForm.roomId) {
      toast.error("Veuillez sélectionner une salle du centre.");
      return;
    }
    if (workSessionForm.deliveryMode === "online" && !workSessionForm.meetingUrl.trim()) {
      toast.error("Veuillez renseigner le lien Google Meet.");
      return;
    }
    try {
      const created = await createWorkSessionApi({
        targetType: "module",
        moduleId: mod.id,
        date: workSessionForm.date,
        startTime: workSessionForm.startTime,
        endTime: workSessionForm.endTime,
        deliveryMode: workSessionForm.deliveryMode,
        roomId: workSessionForm.deliveryMode === "in_person" ? workSessionForm.roomId : undefined,
        meetingUrl: workSessionForm.deliveryMode === "online" ? workSessionForm.meetingUrl.trim() : undefined,
        topic: workSessionForm.topic.trim() || undefined,
      });
      setWorkSessions((prev) => [created, ...prev]);
      setWorkSessionOpen(false);
      setWorkSessionForm((prev) => ({ ...prev, topic: "", meetingUrl: "", roomId: "" }));
      toast.success("Session de travail planifiée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const roomLabelMap = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rooms) map.set(r.id, r.label);
    return map;
  }, [rooms]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!mod) {
    return <div className="py-12 text-center text-muted-foreground text-sm">Module introuvable.</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <Link
              href="/dashboard/courses"
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              {t("academicUi.backToModules")}
            </Link>
            {specialty && (
              <Link
                href={`/dashboard/specialties/${specialty.id}`}
                className="text-muted-foreground hover:text-foreground hover:underline"
              >
                Spécialité : {specialty.code} — {specialty.name}
              </Link>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono">
              #{mod.order}
            </Badge>
            <h1 className="font-bold text-2xl tracking-tight">{mod.title}</h1>
            <Badge variant="outline">{mod.code}</Badge>
            <Badge>{mod.diplomaType}</Badge>
          </div>
          <p className="text-muted-foreground text-sm">
            {mod.totalHours}h | Coefficient {mod.coefficient}
            {mod.description ? ` | ${mod.description}` : ""}
          </p>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-sm">{t("academicUi.responsibleInstructor")}</CardTitle>
            <UserCheck className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="text-sm">
            <div className="font-semibold">{mod.responsibleInstructorName || t("shared.unassigned")}</div>
            {mod.responsibleInstructorEmail && (
              <div className="text-muted-foreground text-xs">{mod.responsibleInstructorEmail}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-sm">{t("academicUi.moduleSubProject")}</CardTitle>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setSubProjectOpen(true)}>
              <FolderKanban className="mr-1.5 size-3.5" />
              {t("academicUi.manageSubProject")}
            </Button>
          </CardHeader>
          <CardContent className="text-sm">
            <div className="font-semibold">{mod.subProject?.title || "Aucun sous-projet défini"}</div>
            {mod.subProject?.description && (
              <div className="mt-1 text-muted-foreground text-xs">{mod.subProject.description}</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Leçons du module (BlockNote Authoring Tool) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="size-4 text-primary" />
              Leçons du module ({lessons.length})
            </CardTitle>
            <CardDescription>
              Contenus pédagogiques riches éditables avec BlockNote (sans date de début ni de fin).
            </CardDescription>
          </div>
          <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={() => setLessonOpen(true)}>
            <Plus className="size-3.5" />
            Nouvelle leçon
          </Button>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {lessons.length === 0 ? (
            <div className="rounded-lg border border-dashed py-8 text-center text-muted-foreground text-xs">
              Aucune leçon créée pour ce module.
            </div>
          ) : (
            lessons.map((les) => (
              <div key={les.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[11px]">
                      Leçon {les.order}
                    </Badge>
                    <span className="truncate font-semibold text-sm">{les.title}</span>
                    <Badge variant={les.status === "PUBLISHED" ? "default" : "secondary"} className="text-[10px]">
                      {les.status === "PUBLISHED" ? "Publiée" : "Brouillon"}
                    </Badge>
                  </div>
                  {les.description && <p className="text-muted-foreground text-xs">{les.description}</p>}
                </div>
                <div className="flex items-center gap-1.5">
                  <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                    <Link href={`/dashboard/courses/${mod.id}/lessons/${les.id}`}>Voir</Link>
                  </Button>
                  <Button asChild size="sm" className="h-7 text-xs">
                    <Link href={`/dashboard/courses/${mod.id}/lessons/${les.id}/edit`}>Ouvrir l&apos;éditeur</Link>
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Module Sessions & Exercises */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="size-4 text-primary" />
              {t("academicUi.pedagogicalSessions")} ({moduleSessions.length})
            </CardTitle>
            <CardDescription>{t("academicUi.pedagogicalSessionsDesc")}</CardDescription>
          </div>
          <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={() => setSessionOpen(true)}>
            <Plus className="size-3.5" />
            {t("academicUi.addSession")}
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {moduleSessions.length === 0 ? (
            <div className="rounded-lg border border-dashed py-8 text-center text-muted-foreground text-xs">
              Aucune session pédagogique pour ce module.
            </div>
          ) : (
            moduleSessions.map((s) => (
              <div key={s.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-[11px]">
                        Session {s.order}
                      </Badge>
                      <span className="font-semibold text-sm">{s.title}</span>
                      <span className="text-muted-foreground text-xs">{s.durationHours}h</span>
                    </div>
                    {s.description && <p className="mt-1 text-muted-foreground text-xs">{s.description}</p>}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 gap-1 text-xs"
                    onClick={() => setExerciseSession(s)}
                  >
                    <Plus className="size-3" />
                    Ajouter un exercice
                  </Button>
                </div>

                {(s.exercises ?? []).length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t pt-3">
                    {(s.exercises ?? []).map((ex) => (
                      <div key={ex.id} className="flex items-start justify-between gap-2 rounded-md bg-muted/40 p-2">
                        <div className="flex items-start gap-2">
                          <ClipboardList className="mt-0.5 size-3.5 shrink-0 text-primary" />
                          <div>
                            <div className="font-medium text-xs">{ex.title}</div>
                            <div className="text-muted-foreground text-[11px]">{ex.instructions}</div>
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-[10px]">
                          {ex.type}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Work Sessions linked to this module by default */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="size-4 text-primary" />
              {t("academicUi.workSessions")} ({workSessions.length})
            </CardTitle>
            <CardDescription>{t("academicUi.workSessionsDesc")}</CardDescription>
          </div>
          <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={() => setWorkSessionOpen(true)}>
            <Plus className="size-3.5" />
            {t("academicUi.scheduleSession")}
          </Button>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {workSessions.length === 0 ? (
            <div className="rounded-lg border border-dashed py-8 text-center text-muted-foreground text-xs">
              Aucune session de travail planifiée pour ce module.
            </div>
          ) : (
            workSessions.map((ws) => (
              <div key={ws.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{ws.topic || "Session de travail"}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {ws.status}
                    </Badge>
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {ws.date} | {ws.startTime} - {ws.endTime}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {ws.deliveryMode === "online" ? (
                    <span className="inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                      <Video className="size-3.5" />
                      {ws.meetingUrl ? (
                        <a href={ws.meetingUrl} target="_blank" rel="noreferrer" className="hover:underline">
                          Google Meet
                        </a>
                      ) : (
                        "En ligne"
                      )}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="size-3.5" />
                      {(ws.roomId && roomLabelMap.get(ws.roomId)) || ws.roomId || "Salle non précisée"}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Create Lesson Modal */}
      <Dialog open={lessonOpen} onOpenChange={setLessonOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[500px]">
          <form onSubmit={(e) => void handleCreateLesson(e)}>
            <DialogHeader>
              <DialogTitle>Nouvelle leçon</DialogTitle>
              <DialogDescription>
                Créez une leçon en brouillon puis ouvrez l&apos;éditeur BlockNote pour ajouter du texte, des images, des
                vidéos ou du code.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="les-title">Titre de la leçon *</Label>
                <Input
                  id="les-title"
                  placeholder="ex: Introduction à JavaScript"
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="les-desc">Objectif pédagogique</Label>
                <Textarea
                  id="les-desc"
                  rows={3}
                  placeholder="Ce que l'apprenant saura faire à la fin de cette leçon..."
                  value={lessonForm.description}
                  onChange={(e) => setLessonForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setLessonOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Créer la leçon</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Sub-project Modal */}
      <Dialog open={subProjectOpen} onOpenChange={setSubProjectOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={(e) => void handleSaveSubProject(e)}>
            <DialogHeader>
              <DialogTitle>Sous-projet du module</DialogTitle>
              <DialogDescription>Définissez le sous-projet pour {mod.title}.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="det-subprj-title">Titre du sous-projet *</Label>
                <Input
                  id="det-subprj-title"
                  placeholder="ex: API d'authentification JWT"
                  value={subProjectForm.title}
                  onChange={(e) => setSubProjectForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="det-subprj-desc">Description</Label>
                <Textarea
                  id="det-subprj-desc"
                  rows={3}
                  placeholder="Livrables et critères d'évaluation..."
                  value={subProjectForm.description}
                  onChange={(e) => setSubProjectForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setSubProjectOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Enregistrer le sous-projet</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Module Session Modal */}
      <Dialog open={sessionOpen} onOpenChange={setSessionOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={(e) => void handleAddModuleSession(e)}>
            <DialogHeader>
              <DialogTitle>Ajouter une session pédagogique</DialogTitle>
              <DialogDescription>Nouvelle unité de cours rattachée à {mod.code}.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ms-title">Titre de la session *</Label>
                  <Input
                    id="ms-title"
                    placeholder="ex: Modélisation relationnelle"
                    value={sessionForm.title}
                    onChange={(e) => setSessionForm((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ms-dur">Durée (h)</Label>
                  <Input
                    id="ms-dur"
                    type="number"
                    value={sessionForm.durationHours}
                    onChange={(e) => setSessionForm((p) => ({ ...p, durationHours: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ms-desc">Objectifs / Contenu</Label>
                <Textarea
                  id="ms-desc"
                  rows={3}
                  placeholder="Points clés abordés durant cette session..."
                  value={sessionForm.description}
                  onChange={(e) => setSessionForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setSessionOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Créer la session</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Exercise Modal */}
      <Dialog open={Boolean(exerciseSession)} onOpenChange={(open) => !open && setExerciseSession(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={(e) => void handleAddExercise(e)}>
            <DialogHeader>
              <DialogTitle>Ajouter un exercice</DialogTitle>
              <DialogDescription>
                Rattaché à la session <strong>{exerciseSession?.title}</strong>.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ex-title">Titre *</Label>
                  <Input
                    id="ex-title"
                    placeholder="ex: TP Schéma SQL"
                    value={exerciseForm.title}
                    onChange={(e) => setExerciseForm((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ex-type">Type</Label>
                  <Select
                    value={exerciseForm.type}
                    onValueChange={(v) => setExerciseForm((p) => ({ ...p, type: v as ExerciseType }))}
                  >
                    <SelectTrigger id="ex-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Practice">Pratique</SelectItem>
                      <SelectItem value="Quiz">Quiz</SelectItem>
                      <SelectItem value="Deliverable">Livrable</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ex-inst">Consignes *</Label>
                <Textarea
                  id="ex-inst"
                  rows={3}
                  placeholder="Décrivez précisément le travail demandé..."
                  value={exerciseForm.instructions}
                  onChange={(e) => setExerciseForm((p) => ({ ...p, instructions: e.target.value }))}
                  required
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setExerciseSession(null)}>
                Annuler
              </Button>
              <Button type="submit">Ajouter l&apos;exercice</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Work Session Modal (dynamic room Select from Salles & Espaces) */}
      <Dialog open={workSessionOpen} onOpenChange={setWorkSessionOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <form onSubmit={(e) => void handleAddWorkSession(e)}>
            <DialogHeader>
              <DialogTitle>Planifier une session de travail</DialogTitle>
              <DialogDescription>
                Liée par défaut au module{" "}
                <strong>
                  {mod.code} — {mod.title}
                </strong>
                .
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="ws-topic">Sujet / Intitulé</Label>
                <Input
                  id="ws-topic"
                  placeholder="ex: Atelier pratique API REST"
                  value={workSessionForm.topic}
                  onChange={(e) => setWorkSessionForm((p) => ({ ...p, topic: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ws-date">Date *</Label>
                  <Input
                    id="ws-date"
                    type="date"
                    value={workSessionForm.date}
                    onChange={(e) => setWorkSessionForm((p) => ({ ...p, date: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ws-start">Début *</Label>
                  <Input
                    id="ws-start"
                    type="time"
                    value={workSessionForm.startTime}
                    onChange={(e) => setWorkSessionForm((p) => ({ ...p, startTime: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ws-end">Fin *</Label>
                  <Input
                    id="ws-end"
                    type="time"
                    value={workSessionForm.endTime}
                    onChange={(e) => setWorkSessionForm((p) => ({ ...p, endTime: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5 border-t pt-4">
                <Label htmlFor="ws-mode">Modalité *</Label>
                <Select
                  value={workSessionForm.deliveryMode}
                  onValueChange={(v) =>
                    setWorkSessionForm((p) => ({ ...p, deliveryMode: v as WorkSessionDeliveryMode }))
                  }
                >
                  <SelectTrigger id="ws-mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in_person">Présentiel (salle du centre)</SelectItem>
                    <SelectItem value="online">En ligne (Google Meet)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {workSessionForm.deliveryMode === "in_person" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="ws-room">Salle *</Label>
                  <Select
                    value={workSessionForm.roomId}
                    onValueChange={(v) => setWorkSessionForm((p) => ({ ...p, roomId: v }))}
                  >
                    <SelectTrigger id="ws-room">
                      <SelectValue
                        placeholder={
                          rooms.length > 0
                            ? "Sélectionner une salle du centre"
                            : "Aucune salle configurée dans Salles & Espaces"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {rooms.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="ws-url">Lien Google Meet *</Label>
                  <Input
                    id="ws-url"
                    type="url"
                    placeholder="https://meet.google.com/abc-defg-hij"
                    value={workSessionForm.meetingUrl}
                    onChange={(e) => setWorkSessionForm((p) => ({ ...p, meetingUrl: e.target.value }))}
                    required
                  />
                </div>
              )}
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setWorkSessionOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Planifier la session</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
