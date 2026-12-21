"use client";

import * as React from "react";

import Link from "next/link";

import {
  ArrowRight,
  Award,
  FolderKanban,
  GraduationCap,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  createDiplomaApi,
  createSpecialtyApi,
  type DiplomaItem,
  type FiliereItem,
  fetchDiplomas,
  fetchFilieres,
  fetchSpecialties,
  fetchStructuredModules,
  type SpecialtyItem,
  type StructuredModuleItem,
  upsertSpecialtyProjectApi,
} from "@/lib/api/academic-structure.api";
import { useTranslation } from "@/lib/i18n/i18n-context";

import type { DepartmentItem } from "../../departments/_components/data";
import { fetchDepartments } from "../../departments/_components/departments.api";
import type { InstructorItem } from "../../instructors/_components/data";
import { fetchInstructors } from "../../instructors/_components/instructors.api";

function getDiplomaBadgeClass(code: string): string {
  if (code === "DQP") return "border-primary/40 bg-primary/10 text-primary";
  if (code === "CQP") return "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  if (code === "AQP") return "border-amber-600/40 bg-amber-500/10 text-amber-700 dark:text-amber-300";
  return "border-border bg-muted text-foreground";
}

export function SpecialtiesView() {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = React.useState(true);
  const [departments, setDepartments] = React.useState<DepartmentItem[]>([]);
  const [filieres, setFilieres] = React.useState<FiliereItem[]>([]);
  const [diplomas, setDiplomas] = React.useState<DiplomaItem[]>([]);
  const [specialties, setSpecialties] = React.useState<SpecialtyItem[]>([]);
  const [modules, setModules] = React.useState<StructuredModuleItem[]>([]);
  const [instructors, setInstructors] = React.useState<InstructorItem[]>([]);

  const [search, setSearch] = React.useState("");
  const [filiereFilter, setFiliereFilter] = React.useState("all");
  const [diplomaFilter, setDiplomaFilter] = React.useState("all");

  // Create Specialty Modal (NO project field)
  const [createOpen, setCreateOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [form, setForm] = React.useState({
    departmentId: "",
    filiereId: "",
    diplomaType: "DQP",
    code: "",
    name: "",
    durationMonths: "12",
    responsibleInstructorId: "",
  });

  // Separate Project Modal
  const [projectTarget, setProjectTarget] = React.useState<SpecialtyItem | null>(null);
  const [projectForm, setProjectForm] = React.useState({ title: "", description: "" });
  const [isSavingProject, setIsSavingProject] = React.useState(false);

  // Manage Diplomas Modal
  const [diplomaModalOpen, setDiplomaModalOpen] = React.useState(false);
  const [diplomaForm, setDiplomaForm] = React.useState({ code: "", name: "", durationMonths: "", description: "" });
  const [isCreatingDiploma, setIsCreatingDiploma] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [deptData, filData, dipData, specData, modData, instData] = await Promise.all([
        fetchDepartments().catch(() => []),
        fetchFilieres().catch(() => []),
        fetchDiplomas().catch(() => []),
        fetchSpecialties().catch(() => []),
        fetchStructuredModules().catch(() => []),
        fetchInstructors().catch(() => []),
      ]);
      setDepartments(Array.isArray(deptData) ? deptData : []);
      setFilieres(Array.isArray(filData) ? filData : []);
      setDiplomas(Array.isArray(dipData) ? dipData : []);
      setSpecialties(Array.isArray(specData) ? specData : []);
      setModules(Array.isArray(modData) ? modData : []);
      setInstructors(Array.isArray(instData) ? instData : []);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const getFiliereName = (id: string) => filieres.find((f) => f.id === id)?.name || id;

  const filtered = specialties.filter((s) => {
    if (filiereFilter !== "all" && s.filiereId !== filiereFilter) return false;
    if (diplomaFilter !== "all" && s.diplomaType !== diplomaFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);
  });

  const handleCreateSpecialty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.departmentId || !form.filiereId || !form.code.trim() || !form.name.trim() || !form.diplomaType) {
      toast.error("Champs obligatoires manquants");
      return;
    }
    const inst = instructors.find((i) => i.id === form.responsibleInstructorId);
    setIsSubmitting(true);
    try {
      const created = await createSpecialtyApi({
        departmentId: form.departmentId,
        filiereId: form.filiereId,
        diplomaType: form.diplomaType,
        code: form.code.trim(),
        name: form.name.trim(),
        durationMonths: Number(form.durationMonths) || 12,
        responsibleInstructorId: inst?.id,
        responsibleInstructorName: inst?.name,
        responsibleInstructorEmail: inst?.email,
      });
      setSpecialties((prev) => [created, ...prev]);
      setCreateOpen(false);
      setForm({
        departmentId: "",
        filiereId: "",
        diplomaType: diplomas[0]?.code || "DQP",
        code: "",
        name: "",
        durationMonths: "12",
        responsibleInstructorId: "",
      });
      toast.success("Spécialité créée avec succès");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const openProjectModal = (spec: SpecialtyItem) => {
    setProjectTarget(spec);
    setProjectForm({
      title: spec.project?.title ?? "",
      description: spec.project?.description ?? "",
    });
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectTarget || !projectForm.title.trim()) {
      toast.error("Veuillez saisir un titre de projet.");
      return;
    }
    setIsSavingProject(true);
    try {
      const saved = await upsertSpecialtyProjectApi(projectTarget.id, {
        title: projectForm.title.trim(),
        description: projectForm.description.trim() || undefined,
      });
      setSpecialties((prev) =>
        prev.map((s) => (s.id === projectTarget.id ? { ...s, projectId: saved.id, project: saved } : s)),
      );
      setProjectTarget(null);
      toast.success("Projet de spécialité enregistré");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSavingProject(false);
    }
  };

  const handleCreateDiploma = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diplomaForm.code.trim() || !diplomaForm.name.trim()) {
      toast.error("Code et nom du diplôme requis.");
      return;
    }
    setIsCreatingDiploma(true);
    try {
      const created = await createDiplomaApi({
        code: diplomaForm.code.trim(),
        name: diplomaForm.name.trim(),
        durationMonths: diplomaForm.durationMonths ? Number(diplomaForm.durationMonths) : undefined,
        description: diplomaForm.description.trim() || undefined,
      });
      setDiplomas((prev) => [created, ...prev]);
      setDiplomaForm({ code: "", name: "", durationMonths: "", description: "" });
      toast.success("Diplôme ajouté avec succès");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setIsCreatingDiploma(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("academicUi.specialtiesTitle")}</h1>
          <p className="text-muted-foreground text-sm">{t("academicUi.specialtiesSubtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setDiplomaModalOpen(true)}>
            <Award className="size-4" />
            {t("academicUi.manageDiplomas")}
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => void loadData()} disabled={isLoading}>
            <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
            {t("shared.refresh")}
          </Button>
          <Button size="sm" className="gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            {t("academicUi.newSpecialty")}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">Spécialités</span>
            <GraduationCap className="size-4 text-primary" />
          </div>
          <div className="mt-2 font-bold text-2xl">{filtered.length}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">Diplômes actifs</span>
            <Award className="size-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-bold text-2xl">{diplomas.length}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              Formateurs responsables
            </span>
            <UserCheck className="size-4 text-muted-foreground" />
          </div>
          <div className="mt-2 font-bold text-2xl">
            {specialties.filter((s) => Boolean(s.responsibleInstructorName)).length}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Catalogue des spécialités</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="h-9 w-48 pl-8 text-xs"
              />
            </div>
            <Select value={filiereFilter} onValueChange={setFiliereFilter}>
              <SelectTrigger className="h-9 w-48 text-xs">
                <SelectValue placeholder="Filière" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les filières</SelectItem>
                {filieres.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={diplomaFilter} onValueChange={setDiplomaFilter}>
              <SelectTrigger className="h-9 w-40 text-xs">
                <SelectValue placeholder="Diplôme" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les diplômes</SelectItem>
                {diplomas.map((d) => (
                  <SelectItem key={d.id} value={d.code}>
                    {d.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Spécialité</TableHead>
                  <TableHead>Diplôme</TableHead>
                  <TableHead>Filière</TableHead>
                  <TableHead>Formateur responsable</TableHead>
                  <TableHead>Projet</TableHead>
                  <TableHead className="text-right">Modules</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-muted-foreground text-xs">
                      Aucune spécialité trouvée pour ce filtre.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((s) => {
                    const modCount = modules.filter((m) => m.specialtyId === s.id).length;
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono text-xs">{s.code}</TableCell>
                        <TableCell>
                          <Link
                            href={`/dashboard/specialties/${s.id}`}
                            className="font-medium text-sm hover:text-primary hover:underline"
                          >
                            {s.name}
                          </Link>
                          {s.nameEn && <div className="text-muted-foreground text-[11px]">{s.nameEn}</div>}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getDiplomaBadgeClass(s.diplomaType)}>
                            {s.diplomaType}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">{getFiliereName(s.filiereId)}</TableCell>
                        <TableCell className="text-xs">{s.responsibleInstructorName || "Non assigné"}</TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 gap-1.5 px-2 text-xs"
                            onClick={() => openProjectModal(s)}
                          >
                            <FolderKanban className="size-3.5 text-primary" />
                            <span className="max-w-[160px] truncate">{s.project?.title || "Définir"}</span>
                          </Button>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild size="sm" variant="outline" className="h-7 gap-1 text-xs">
                            <Link href={`/dashboard/specialties/${s.id}`}>
                              {modCount}
                              <ArrowRight className="size-3" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* MODAL: CREATE SPECIALTY (NO PROJECT FIELD) */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[560px]">
          <form onSubmit={(e) => void handleCreateSpecialty(e)}>
            <DialogHeader>
              <DialogTitle>Créer une spécialité</DialogTitle>
              <DialogDescription>
                Rattachez la spécialité à une filière et un type de diplôme. Le projet associé se configure ensuite
                depuis sa fiche.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="spec-dept">Département *</Label>
                  <Select
                    value={form.departmentId}
                    onValueChange={(v) => setForm((p) => ({ ...p, departmentId: v, filiereId: "" }))}
                  >
                    <SelectTrigger id="spec-dept">
                      <SelectValue placeholder="Sélectionner" />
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
                <div className="space-y-1.5">
                  <Label htmlFor="spec-filiere">Filière *</Label>
                  <Select value={form.filiereId} onValueChange={(v) => setForm((p) => ({ ...p, filiereId: v }))}>
                    <SelectTrigger id="spec-filiere">
                      <SelectValue placeholder="Sélectionner" />
                    </SelectTrigger>
                    <SelectContent>
                      {filieres
                        .filter((f) => !form.departmentId || f.departmentId === form.departmentId)
                        .map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="spec-code">Code *</Label>
                  <Input
                    id="spec-code"
                    placeholder="ex: DA"
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="spec-name">Nom de la spécialité *</Label>
                  <Input
                    id="spec-name"
                    placeholder="ex: Développement d'Application"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="spec-diploma">Type de diplôme *</Label>
                  <Select value={form.diplomaType} onValueChange={(v) => setForm((p) => ({ ...p, diplomaType: v }))}>
                    <SelectTrigger id="spec-diploma" className="w-full min-w-0">
                      <SelectValue placeholder="Diplôme" className="truncate" />
                    </SelectTrigger>
                    <SelectContent>
                      {diplomas.map((d) => (
                        <SelectItem key={d.id} value={d.code}>
                          {d.code} — {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="spec-duration">Durée (mois)</Label>
                  <Input
                    id="spec-duration"
                    type="number"
                    min="1"
                    placeholder="ex: 12"
                    value={form.durationMonths}
                    onChange={(e) => setForm((p) => ({ ...p, durationMonths: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-1.5 border-t pt-4">
                <Label htmlFor="spec-responsible">Formateur responsable</Label>
                <Select
                  value={form.responsibleInstructorId}
                  onValueChange={(v) => setForm((p) => ({ ...p, responsibleInstructorId: v }))}
                >
                  <SelectTrigger id="spec-responsible">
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
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={isSubmitting}>
                Annuler
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Création..." : "Créer la spécialité"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* SEPARATE MODAL: MANAGE SPECIALTY PROJECT */}
      <Dialog open={Boolean(projectTarget)} onOpenChange={(o) => (!o ? setProjectTarget(null) : undefined)}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={(e) => void handleSaveProject(e)}>
            <DialogHeader>
              <DialogTitle>Projet de la spécialité</DialogTitle>
              <DialogDescription>
                Définissez le projet global associé à <strong>{projectTarget?.name}</strong> ({projectTarget?.code}).
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="prj-title">Titre du projet *</Label>
                <Input
                  id="prj-title"
                  placeholder="ex: Application web et mobile de gestion"
                  value={projectForm.title}
                  onChange={(e) => setProjectForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prj-desc">Description & objectifs</Label>
                <Textarea
                  id="prj-desc"
                  rows={3}
                  placeholder="Décrivez les livrables attendus en fin de formation..."
                  value={projectForm.description}
                  onChange={(e) => setProjectForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setProjectTarget(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={isSavingProject}>
                {isSavingProject ? "Enregistrement..." : "Enregistrer le projet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: MANAGE DIPLOMAS */}
      <Dialog open={diplomaModalOpen} onOpenChange={setDiplomaModalOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[580px]">
          <DialogHeader>
            <DialogTitle>Gérer les diplômes</DialogTitle>
            <DialogDescription>
              Configurez les types de diplômes disponibles (DQP, CQP, AQP et certifications personnalisées).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleCreateDiploma(e)} className="space-y-4 border-b pb-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="dip-code">Code *</Label>
                <Input
                  id="dip-code"
                  placeholder="ex: DQP"
                  value={diplomaForm.code}
                  onChange={(e) => setDiplomaForm((p) => ({ ...p, code: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="dip-name">Intitulé *</Label>
                <Input
                  id="dip-name"
                  placeholder="ex: Diplôme de Qualification Professionnelle"
                  value={diplomaForm.name}
                  onChange={(e) => setDiplomaForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={isCreatingDiploma}>
                {isCreatingDiploma ? "Ajout..." : "Ajouter le diplôme"}
              </Button>
            </div>
          </form>

          <div className="max-h-56 space-y-2 overflow-y-auto pt-2">
            {diplomas.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-xs">
                <div>
                  <Badge variant="outline" className={`mr-2 ${getDiplomaBadgeClass(d.code)}`}>
                    {d.code}
                  </Badge>
                  <span className="font-medium">{d.name}</span>
                </div>
                <span className="text-muted-foreground">
                  {d.durationMonths ? `${d.durationMonths} mois` : "Durée non précisée"}
                </span>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDiplomaModalOpen(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
