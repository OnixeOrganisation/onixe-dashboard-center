"use client";

import * as React from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ArrowLeft, ArrowRight, BookOpen, FolderKanban, Loader2, Plus, UserCheck } from "lucide-react";
import { toast } from "sonner";

import type { InstructorItem } from "@/app/(main)/dashboard/instructors/_components/data";
import { fetchInstructors } from "@/app/(main)/dashboard/instructors/_components/instructors.api";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  createStructuredModuleApi,
  fetchSpecialtyById,
  fetchStructuredModules,
  type SpecialtyItem,
  type StructuredModuleItem,
  upsertSpecialtyProjectApi,
} from "@/lib/api/academic-structure.api";
import { useTranslation } from "@/lib/i18n/i18n-context";

export function SpecialtyDetailView() {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const specialtyId = params?.id;

  const [isLoading, setIsLoading] = React.useState(true);
  const [specialty, setSpecialty] = React.useState<SpecialtyItem | null>(null);
  const [modules, setModules] = React.useState<StructuredModuleItem[]>([]);
  const [instructors, setInstructors] = React.useState<InstructorItem[]>([]);

  const [projectOpen, setProjectOpen] = React.useState(false);
  const [projectForm, setProjectForm] = React.useState({ title: "", description: "" });

  const [moduleOpen, setModuleOpen] = React.useState(false);
  const [moduleForm, setModuleForm] = React.useState({
    code: "",
    title: "",
    totalHours: "36",
    coefficient: "2",
    responsibleInstructorId: "",
  });

  const loadData = React.useCallback(async () => {
    if (!specialtyId) return;
    setIsLoading(true);
    try {
      const [spec, mods, insts] = await Promise.all([
        fetchSpecialtyById(specialtyId),
        fetchStructuredModules({ specialtyId }),
        fetchInstructors().catch(() => []),
      ]);
      setSpecialty(spec);
      setProjectForm({ title: spec.project?.title || "", description: spec.project?.description || "" });
      setModules(Array.isArray(mods) ? mods : []);
      setInstructors(Array.isArray(insts) ? insts : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  }, [specialtyId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!specialty || !projectForm.title.trim()) return;
    try {
      const saved = await upsertSpecialtyProjectApi(specialty.id, projectForm);
      setSpecialty({ ...specialty, projectId: saved.id, project: saved });
      setProjectOpen(false);
      toast.success("Projet enregistré");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!specialty || !moduleForm.code.trim() || !moduleForm.title.trim()) return;
    const inst = instructors.find((i) => i.id === moduleForm.responsibleInstructorId);
    try {
      const created = await createStructuredModuleApi({
        specialtyId: specialty.id,
        filiereId: specialty.filiereId,
        departmentId: specialty.departmentId,
        diplomaType: specialty.diplomaType,
        code: moduleForm.code.trim(),
        title: moduleForm.title.trim(),
        totalHours: Number(moduleForm.totalHours) || 24,
        coefficient: Number(moduleForm.coefficient) || 2,
        responsibleInstructorId: inst?.id,
        responsibleInstructorName: inst?.name,
        responsibleInstructorEmail: inst?.email,
      });
      setModules((prev) => [...prev, created]);
      setModuleOpen(false);
      setModuleForm({ code: "", title: "", totalHours: "36", coefficient: "2", responsibleInstructorId: "" });
      toast.success("Module ajouté à la spécialité");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!specialty) {
    return <div className="py-12 text-center text-muted-foreground text-sm">Spécialité introuvable.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/dashboard/specialties"
            className="inline-flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            {t("academicUi.backToSpecialties")}
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="font-bold text-2xl tracking-tight">{specialty.name}</h1>
            <Badge variant="outline">{specialty.code}</Badge>
            <Badge>{specialty.diplomaType}</Badge>
          </div>
          {specialty.nameEn && <p className="text-muted-foreground text-sm">{specialty.nameEn}</p>}
        </div>
        <Button size="sm" className="gap-1.5" onClick={() => setModuleOpen(true)}>
          <Plus className="size-4" />
          {t("academicUi.addModule")}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t("academicUi.responsibleInstructor")}</CardTitle>
            <UserCheck className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="text-sm">
            <div className="font-semibold">{specialty.responsibleInstructorName || t("shared.unassigned")}</div>
            {specialty.responsibleInstructorEmail && (
              <div className="text-muted-foreground text-xs">{specialty.responsibleInstructorEmail}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t("academicUi.specialtyProject")}</CardTitle>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setProjectOpen(true)}>
              <FolderKanban className="mr-1.5 size-3.5" />
              {t("academicUi.manageProject")}
            </Button>
          </CardHeader>
          <CardContent className="text-sm">
            <div className="font-semibold">{specialty.project?.title || "Aucun projet défini"}</div>
            {specialty.project?.description && (
              <div className="mt-1 text-muted-foreground text-xs">{specialty.project.description}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="size-4 text-primary" />
            Modules liés ({modules.length})
          </CardTitle>
          <CardDescription>Ordre officiel des modules dans le programme {specialty.diplomaType}.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rang</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Module</TableHead>
                <TableHead>Formateur responsable</TableHead>
                <TableHead>Sous-projet</TableHead>
                <TableHead className="text-right">Détail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {modules.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground text-xs">
                    Aucun module lié à cette spécialité pour le moment.
                  </TableCell>
                </TableRow>
              ) : (
                modules.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-semibold text-xs">#{m.order}</TableCell>
                    <TableCell className="font-mono text-xs">{m.code}</TableCell>
                    <TableCell>
                      <div className="font-medium text-sm">{m.title}</div>
                      <div className="text-muted-foreground text-[11px]">
                        {m.totalHours}h | coef. {m.coefficient}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">{m.responsibleInstructorName || "Non assigné"}</TableCell>
                    <TableCell className="text-xs">{m.subProject?.title || "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="outline" className="h-7 gap-1 text-xs">
                        <Link href={`/dashboard/courses/${m.id}`}>
                          Sessions
                          <ArrowRight className="size-3" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Project Modal */}
      <Dialog open={projectOpen} onOpenChange={setProjectOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={(e) => void handleSaveProject(e)}>
            <DialogHeader>
              <DialogTitle>Projet de la spécialité</DialogTitle>
              <DialogDescription>Définissez le projet global pour {specialty.name}.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="detail-prj-title">Titre du projet *</Label>
                <Input
                  id="detail-prj-title"
                  placeholder="ex: Application web de gestion"
                  value={projectForm.title}
                  onChange={(e) => setProjectForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="detail-prj-desc">Description</Label>
                <Textarea
                  id="detail-prj-desc"
                  rows={3}
                  placeholder="Livrables et objectifs..."
                  value={projectForm.description}
                  onChange={(e) => setProjectForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setProjectOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Enregistrer le projet</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Module Modal (NO sub-project field) */}
      <Dialog open={moduleOpen} onOpenChange={setModuleOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <form onSubmit={(e) => void handleAddModule(e)}>
            <DialogHeader>
              <DialogTitle>Ajouter un module</DialogTitle>
              <DialogDescription>
                Nouveau module rattaché à <strong>{specialty.code}</strong> ({specialty.diplomaType}). Le sous-projet se
                définit ensuite depuis la fiche du module.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="spec-mod-code">Code *</Label>
                  <Input
                    id="spec-mod-code"
                    placeholder="ex: DA-M03"
                    value={moduleForm.code}
                    onChange={(e) => setModuleForm((p) => ({ ...p, code: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="spec-mod-title">Titre du module *</Label>
                  <Input
                    id="spec-mod-title"
                    placeholder="ex: API REST avec NestJS"
                    value={moduleForm.title}
                    onChange={(e) => setModuleForm((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="spec-mod-hours">Volume horaire</Label>
                  <Input
                    id="spec-mod-hours"
                    type="number"
                    value={moduleForm.totalHours}
                    onChange={(e) => setModuleForm((p) => ({ ...p, totalHours: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="spec-mod-coef">Coefficient</Label>
                  <Input
                    id="spec-mod-coef"
                    type="number"
                    value={moduleForm.coefficient}
                    onChange={(e) => setModuleForm((p) => ({ ...p, coefficient: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-1.5 border-t pt-4">
                <Label htmlFor="spec-mod-resp">Formateur responsable</Label>
                <Select
                  value={moduleForm.responsibleInstructorId}
                  onValueChange={(v) => setModuleForm((p) => ({ ...p, responsibleInstructorId: v }))}
                >
                  <SelectTrigger id="spec-mod-resp">
                    <SelectValue placeholder="Sélectionner un formateur responsable" />
                  </SelectTrigger>
                  <SelectContent>
                    {instructors.map((inst) => (
                      <SelectItem key={inst.id} value={inst.id}>
                        {inst.name} ({inst.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setModuleOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Créer le module</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
