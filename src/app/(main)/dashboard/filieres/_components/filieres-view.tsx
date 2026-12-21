"use client";

import * as React from "react";

import { Building2, Layers, Loader2, Plus, RefreshCw, Search, UserCheck } from "lucide-react";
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
  createFiliereApi,
  type FiliereItem,
  fetchFilieres,
  fetchSpecialties,
  type SpecialtyItem,
} from "@/lib/api/academic-structure.api";
import { useTranslation } from "@/lib/i18n/i18n-context";

import type { DepartmentItem } from "../../departments/_components/data";
import { createDepartmentApi, fetchDepartments } from "../../departments/_components/departments.api";
import type { InstructorItem } from "../../instructors/_components/data";
import { fetchInstructors } from "../../instructors/_components/instructors.api";

export function FilieresView() {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = React.useState(true);
  const [filieres, setFilieres] = React.useState<FiliereItem[]>([]);
  const [departments, setDepartments] = React.useState<DepartmentItem[]>([]);
  const [specialties, setSpecialties] = React.useState<SpecialtyItem[]>([]);
  const [instructors, setInstructors] = React.useState<InstructorItem[]>([]);
  const [search, setSearch] = React.useState("");
  const [deptFilter, setDeptFilter] = React.useState("all");

  // Create Filiere Modal
  const [createOpen, setCreateOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [form, setForm] = React.useState({
    departmentId: "",
    code: "",
    name: "",
    description: "",
    headOfFiliereId: "",
  });

  // Manage Departments Modal
  const [deptModalOpen, setDeptModalOpen] = React.useState(false);
  const [deptForm, setDeptForm] = React.useState({ code: "", name: "", description: "" });
  const [isCreatingDept, setIsCreatingDept] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [filData, deptData, specData, instData] = await Promise.all([
        fetchFilieres().catch(() => []),
        fetchDepartments().catch(() => []),
        fetchSpecialties().catch(() => []),
        fetchInstructors().catch(() => []),
      ]);
      setFilieres(Array.isArray(filData) ? filData : []);
      setDepartments(Array.isArray(deptData) ? deptData : []);
      setSpecialties(Array.isArray(specData) ? specData : []);
      setInstructors(Array.isArray(instData) ? instData : []);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const getDeptName = (id: string) => departments.find((d) => d.id === id)?.name || id;

  const filtered = filieres.filter((f) => {
    if (deptFilter !== "all" && f.departmentId !== deptFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      f.name.toLowerCase().includes(q) ||
      f.code.toLowerCase().includes(q) ||
      (f.headOfFiliereName || "").toLowerCase().includes(q)
    );
  });

  const handleCreateFiliere = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.departmentId || !form.code.trim() || !form.name.trim()) {
      toast.error("Champs obligatoires manquants", {
        description: "Sélectionnez un département et renseignez le code et le nom de la filière.",
      });
      return;
    }
    const inst = instructors.find((i) => i.id === form.headOfFiliereId);
    setIsSubmitting(true);
    try {
      const created = await createFiliereApi({
        departmentId: form.departmentId,
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        headOfFiliereId: inst?.id,
        headOfFiliereName: inst?.name,
        headOfFiliereEmail: inst?.email,
      });
      setFilieres((prev) => [created, ...prev]);
      setCreateOpen(false);
      setForm({ departmentId: "", code: "", name: "", description: "", headOfFiliereId: "" });
      toast.success("Filière créée avec succès");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptForm.code.trim() || !deptForm.name.trim()) {
      toast.error("Veuillez renseigner le code et le nom du département.");
      return;
    }
    setIsCreatingDept(true);
    try {
      const created = await createDepartmentApi({
        code: deptForm.code.trim().toUpperCase(),
        name: deptForm.name.trim(),
        description: deptForm.description.trim() || "Département académique.",
      });
      setDepartments((prev) => [created, ...prev]);
      setDeptForm({ code: "", name: "", description: "" });
      toast.success("Département créé avec succès");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setIsCreatingDept(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("academicUi.filieresTitle")}</h1>
          <p className="text-muted-foreground text-sm">{t("academicUi.filieresSubtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setDeptModalOpen(true)}>
            <Building2 className="size-4" />
            {t("academicUi.manageDepartments")}
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => void loadData()} disabled={isLoading}>
            <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
            {t("shared.refresh")}
          </Button>
          <Button size="sm" className="gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            {t("academicUi.newFiliere")}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">Filières actives</span>
            <Layers className="size-4 text-primary" />
          </div>
          <div className="mt-2 font-bold text-2xl">{filieres.length}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">Départements</span>
            <Building2 className="size-4 text-muted-foreground" />
          </div>
          <div className="mt-2 font-bold text-2xl">{departments.length}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              Responsables nommés
            </span>
            <UserCheck className="size-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-bold text-2xl">{filieres.filter((f) => Boolean(f.headOfFiliereName)).length}</div>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Liste des filières</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une filière..."
                className="h-9 w-56 pl-8 text-xs"
              />
            </div>
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="h-9 w-52 text-xs">
                <SelectValue placeholder="Département" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les départements</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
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
                  <TableHead>Filière</TableHead>
                  <TableHead>Département</TableHead>
                  <TableHead>Responsable de filière</TableHead>
                  <TableHead className="text-right">Spécialités</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-muted-foreground text-xs">
                      Aucune filière trouvée.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((f) => {
                    const specCount = specialties.filter((s) => s.filiereId === f.id).length;
                    return (
                      <TableRow key={f.id}>
                        <TableCell className="font-mono text-xs">{f.code}</TableCell>
                        <TableCell>
                          <div className="font-medium text-sm">{f.name}</div>
                          {f.description && (
                            <div className="line-clamp-1 text-muted-foreground text-xs">{f.description}</div>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">{getDeptName(f.departmentId)}</TableCell>
                        <TableCell className="text-xs">{f.headOfFiliereName || "Non assigné"}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="secondary">{specCount}</Badge>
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

      {/* MODAL: CREATE FILIERE (Reference style) */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[540px]">
          <form onSubmit={(e) => void handleCreateFiliere(e)}>
            <DialogHeader>
              <DialogTitle>Créer une filière</DialogTitle>
              <DialogDescription>
                Définissez une nouvelle filière métier, rattachez-la à un département et nommez son responsable.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="fil-dept">Département *</Label>
                <Select value={form.departmentId} onValueChange={(v) => setForm((p) => ({ ...p, departmentId: v }))}>
                  <SelectTrigger id="fil-dept">
                    <SelectValue placeholder="Sélectionner un département" />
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

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="fil-code">Code *</Label>
                  <Input
                    id="fil-code"
                    placeholder="ex: BG"
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fil-name">Nom de la filière *</Label>
                  <Input
                    id="fil-name"
                    placeholder="ex: Bureautique et Gestion"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fil-desc">Description & périmètre</Label>
                <Textarea
                  id="fil-desc"
                  rows={3}
                  placeholder="Brève description des métiers et spécialités couverts par cette filière..."
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5 border-t pt-4">
                <Label htmlFor="fil-head">Responsable de filière</Label>
                <Select
                  value={form.headOfFiliereId}
                  onValueChange={(v) => setForm((p) => ({ ...p, headOfFiliereId: v }))}
                >
                  <SelectTrigger id="fil-head">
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
                {isSubmitting ? "Création..." : "Créer la filière"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: MANAGE DEPARTMENTS */}
      <Dialog open={deptModalOpen} onOpenChange={setDeptModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Gérer les départements</DialogTitle>
            <DialogDescription>
              Consultez et créez les départements académiques auxquels vos filières sont rattachées.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleCreateDepartment(e)} className="space-y-4 border-b pb-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="modal-dept-code">Code *</Label>
                <Input
                  id="modal-dept-code"
                  placeholder="ex: INFO"
                  value={deptForm.code}
                  onChange={(e) => setDeptForm((p) => ({ ...p, code: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="modal-dept-name">Nom du département *</Label>
                <Input
                  id="modal-dept-name"
                  placeholder="ex: Informatique"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="modal-dept-desc">Description</Label>
              <Textarea
                id="modal-dept-desc"
                rows={2}
                placeholder="Brève description du périmètre du département..."
                value={deptForm.description}
                onChange={(e) => setDeptForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={isCreatingDept}>
                {isCreatingDept ? "Ajout..." : "Ajouter le département"}
              </Button>
            </div>
          </form>

          <div className="max-h-56 space-y-2 overflow-y-auto pt-2">
            {departments.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold">{d.name}</span>
                  <span className="ml-2 font-mono text-muted-foreground">{d.code}</span>
                </div>
                <Badge variant="outline">{filieres.filter((f) => f.departmentId === d.id).length} filière(s)</Badge>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeptModalOpen(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
