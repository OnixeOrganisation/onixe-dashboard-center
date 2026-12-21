"use client";

import * as React from "react";

import Link from "next/link";

import { ArrowRight, BookOpen, FolderKanban, Loader2, Plus, RefreshCw, Search, UserCheck } from "lucide-react";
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
  createStructuredModuleApi,
  type DiplomaItem,
  fetchDiplomas,
  fetchSpecialties,
  fetchStructuredModules,
  type SpecialtyItem,
  type StructuredModuleItem,
  upsertModuleSubProjectApi,
} from "@/lib/api/academic-structure.api";
import { useTranslation } from "@/lib/i18n/i18n-context";

import type { InstructorItem } from "../../instructors/_components/data";
import { fetchInstructors } from "../../instructors/_components/instructors.api";

export function ModulesView() {
  const { t } = useTranslation();
  const [modules, setModules] = React.useState<StructuredModuleItem[]>([]);
  const [specialties, setSpecialties] = React.useState<SpecialtyItem[]>([]);
  const [diplomas, setDiplomas] = React.useState<DiplomaItem[]>([]);
  const [instructors, setInstructors] = React.useState<InstructorItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const [search, setSearch] = React.useState("");
  const [specialtyFilter, setSpecialtyFilter] = React.useState("all");
  const [diplomaFilter, setDiplomaFilter] = React.useState("all");

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState({
    specialtyId: "",
    code: "",
    title: "",
    totalHours: "36",
    coefficient: "2",
    description: "",
    responsibleInstructorId: "",
  });

  const [subProjectModule, setSubProjectModule] = React.useState<StructuredModuleItem | null>(null);
  const [subProjectForm, setSubProjectForm] = React.useState({ title: "", description: "" });

  const loadData = React.useCallback(async () => {
    try {
      const [mods, specs, dips, insts] = await Promise.all([
        fetchStructuredModules(),
        fetchSpecialties(),
        fetchDiplomas().catch(() => []),
        fetchInstructors().catch(() => []),
      ]);
      setModules(Array.isArray(mods) ? mods : []);
      setSpecialties(Array.isArray(specs) ? specs : []);
      setDiplomas(Array.isArray(dips) ? dips : []);
      setInstructors(Array.isArray(insts) ? insts : []);
    } catch (err) {
      toast.error("Impossible de charger les modules", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
  };

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    const spec = specialties.find((s) => s.id === createForm.specialtyId);
    if (!spec || !createForm.code.trim() || !createForm.title.trim()) {
      toast.error("Veuillez sélectionner une spécialité et renseigner le code et le titre.");
      return;
    }
    const inst = instructors.find((i) => i.id === createForm.responsibleInstructorId);
    try {
      const created = await createStructuredModuleApi({
        specialtyId: spec.id,
        filiereId: spec.filiereId,
        departmentId: spec.departmentId,
        diplomaType: spec.diplomaType,
        code: createForm.code.trim(),
        title: createForm.title.trim(),
        totalHours: Number(createForm.totalHours) || 24,
        coefficient: Number(createForm.coefficient) || 2,
        description: createForm.description.trim() || undefined,
        responsibleInstructorId: inst?.id,
        responsibleInstructorName: inst?.name,
        responsibleInstructorEmail: inst?.email,
      });
      setModules((prev) => [...prev, created]);
      setCreateOpen(false);
      setCreateForm({
        specialtyId: "",
        code: "",
        title: "",
        totalHours: "36",
        coefficient: "2",
        description: "",
        responsibleInstructorId: "",
      });
      toast.success("Module créé avec succès");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleOpenSubProject = (mod: StructuredModuleItem) => {
    setSubProjectModule(mod);
    setSubProjectForm({
      title: mod.subProject?.title ?? "",
      description: mod.subProject?.description ?? "",
    });
  };

  const handleSaveSubProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subProjectModule || !subProjectForm.title.trim()) return;
    try {
      const saved = await upsertModuleSubProjectApi(subProjectModule.id, subProjectForm);
      setModules((prev) =>
        prev.map((m) => (m.id === subProjectModule.id ? { ...m, subProjectId: saved.id, subProject: saved } : m)),
      );
      setSubProjectModule(null);
      toast.success("Sous-projet enregistré");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const specialtyMap = React.useMemo(() => {
    const map = new Map<string, SpecialtyItem>();
    for (const s of specialties) map.set(s.id, s);
    return map;
  }, [specialties]);

  const diplomaCodes = React.useMemo(() => {
    const set = new Set<string>(diplomas.map((d) => d.code));
    for (const m of modules) set.add(m.diplomaType);
    return Array.from(set);
  }, [diplomas, modules]);

  const filteredModules = modules.filter((m) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.code.toLowerCase().includes(q) ||
      (m.responsibleInstructorName || "").toLowerCase().includes(q);
    const matchesSpec = specialtyFilter === "all" || m.specialtyId === specialtyFilter;
    const matchesDiploma = diplomaFilter === "all" || m.diplomaType === diplomaFilter;
    return matchesSearch && matchesSpec && matchesDiploma;
  });

  const assignedCount = modules.filter((m) => Boolean(m.responsibleInstructorName)).length;
  const subProjectsCount = modules.filter((m) => Boolean(m.subProject?.title)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("academicUi.modulesTitle")}</h1>
          <p className="text-muted-foreground text-sm">{t("academicUi.modulesSubtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing} className="h-9 gap-2">
            <RefreshCw className={`size-4 ${isRefreshing ? "animate-spin" : ""}`} />
            {t("shared.refresh")}
          </Button>
          <Button size="sm" className="h-9 gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            {t("academicUi.newModule")}
          </Button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("academicUi.kpiTotalModules")}
            </CardTitle>
            <BookOpen className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{modules.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("academicUi.kpiAssignedResponsible")}
            </CardTitle>
            <UserCheck className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{assignedCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("academicUi.kpiSubProjects")}
            </CardTitle>
            <FolderKanban className="size-4 text-sky-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{subProjectsCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-sm">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder={t("academicUi.searchModulePlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-8 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
            <SelectTrigger className="h-9 w-[220px] text-xs">
              <SelectValue placeholder={t("academicUi.allSpecialties")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("academicUi.allSpecialties")}</SelectItem>
              {specialties.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={diplomaFilter} onValueChange={setDiplomaFilter}>
            <SelectTrigger className="h-9 w-[160px] text-xs">
              <SelectValue placeholder={t("academicUi.allDiplomas")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("academicUi.allDiplomas")}</SelectItem>
              {diplomaCodes.map((code) => (
                <SelectItem key={code} value={code}>
                  {code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center gap-2 text-muted-foreground text-sm">
              <Loader2 className="size-4 animate-spin" />
              Chargement des modules...
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rang</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Module</TableHead>
                  <TableHead>Spécialité</TableHead>
                  <TableHead>Diplôme</TableHead>
                  <TableHead>Volume horaire</TableHead>
                  <TableHead>Coefficient</TableHead>
                  <TableHead>Formateur responsable</TableHead>
                  <TableHead>Sous-projet</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredModules.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="py-10 text-center text-muted-foreground text-xs">
                      Aucun module ne correspond à ces filtres.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredModules.map((m) => {
                    const spec = specialtyMap.get(m.specialtyId);
                    return (
                      <TableRow key={m.id}>
                        <TableCell className="font-semibold text-xs">#{m.order}</TableCell>
                        <TableCell className="font-mono text-xs">{m.code}</TableCell>
                        <TableCell className="font-medium text-sm">{m.title}</TableCell>
                        <TableCell className="text-xs">
                          {spec ? (
                            <Link href={`/dashboard/specialties/${spec.id}`} className="hover:underline">
                              {spec.code} — {spec.name}
                            </Link>
                          ) : (
                            m.specialtyId
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[11px]">
                            {m.diplomaType}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">{m.totalHours}h</TableCell>
                        <TableCell className="text-xs">{m.coefficient}</TableCell>
                        <TableCell className="text-xs">{m.responsibleInstructorName || "Non assigné"}</TableCell>
                        <TableCell className="text-xs">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 px-2 text-xs"
                            onClick={() => handleOpenSubProject(m)}
                          >
                            <FolderKanban className="size-3.5 text-muted-foreground" />
                            <span className="max-w-[140px] truncate">{m.subProject?.title || "Définir"}</span>
                          </Button>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild size="sm" variant="outline" className="h-7 gap-1 text-xs">
                            <Link href={`/dashboard/courses/${m.id}`}>
                              Ouvrir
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

      {/* Create Module Modal (NO sub-project field) */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[540px]">
          <form onSubmit={(e) => void handleCreateModule(e)}>
            <DialogHeader>
              <DialogTitle>Créer un module</DialogTitle>
              <DialogDescription>
                Rattachez ce module à une spécialité et désignez un formateur responsable. Le sous-projet se gère
                séparément depuis la liste ou la fiche du module.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="mod-spec">Spécialité *</Label>
                <Select
                  value={createForm.specialtyId}
                  onValueChange={(v) => setCreateForm((p) => ({ ...p, specialtyId: v }))}
                >
                  <SelectTrigger id="mod-spec">
                    <SelectValue placeholder="Sélectionner une spécialité" />
                  </SelectTrigger>
                  <SelectContent>
                    {specialties.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.code} — {s.name} ({s.diplomaType})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="mod-code">Code *</Label>
                  <Input
                    id="mod-code"
                    placeholder="ex: DA-M03"
                    value={createForm.code}
                    onChange={(e) => setCreateForm((p) => ({ ...p, code: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mod-title">Titre du module *</Label>
                  <Input
                    id="mod-title"
                    placeholder="ex: API REST avec NestJS"
                    value={createForm.title}
                    onChange={(e) => setCreateForm((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="mod-hours">Volume horaire</Label>
                  <Input
                    id="mod-hours"
                    type="number"
                    value={createForm.totalHours}
                    onChange={(e) => setCreateForm((p) => ({ ...p, totalHours: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mod-coef">Coefficient</Label>
                  <Input
                    id="mod-coef"
                    type="number"
                    value={createForm.coefficient}
                    onChange={(e) => setCreateForm((p) => ({ ...p, coefficient: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mod-desc">Description</Label>
                <Textarea
                  id="mod-desc"
                  rows={2}
                  placeholder="Objectifs pédagogiques et compétences visées..."
                  value={createForm.description}
                  onChange={(e) => setCreateForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5 border-t pt-4">
                <Label htmlFor="mod-resp">Formateur responsable</Label>
                <Select
                  value={createForm.responsibleInstructorId}
                  onValueChange={(v) => setCreateForm((p) => ({ ...p, responsibleInstructorId: v }))}
                >
                  <SelectTrigger id="mod-resp">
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
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Créer le module</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Separate Sub-Project Modal */}
      <Dialog open={Boolean(subProjectModule)} onOpenChange={(open) => !open && setSubProjectModule(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={(e) => void handleSaveSubProject(e)}>
            <DialogHeader>
              <DialogTitle>Sous-projet du module</DialogTitle>
              <DialogDescription>
                Définissez le sous-projet pratique associé à <strong>{subProjectModule?.title || "ce module"}</strong>.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="subprj-title">Titre du sous-projet *</Label>
                <Input
                  id="subprj-title"
                  placeholder="ex: API d'authentification JWT"
                  value={subProjectForm.title}
                  onChange={(e) => setSubProjectForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="subprj-desc">Description</Label>
                <Textarea
                  id="subprj-desc"
                  rows={3}
                  placeholder="Livrables attendus et critères d'évaluation..."
                  value={subProjectForm.description}
                  onChange={(e) => setSubProjectForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setSubProjectModule(null)}>
                Annuler
              </Button>
              <Button type="submit">Enregistrer le sous-projet</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
