"use client";

import * as React from "react";

import Link from "next/link";

import { ArrowRight, Loader2, Plus, RefreshCw, Search, UserCheck } from "lucide-react";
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
import {
  type FiliereItem,
  fetchFilieres,
  fetchSpecialties,
  fetchStructuredModules,
  type SpecialtyItem,
  type StructuredModuleItem,
} from "@/lib/api/academic-structure.api";
import { useTranslation } from "@/lib/i18n/i18n-context";

import { fetchCohorts } from "../../cohorts/_components/cohorts.api";
import type { CohortItem } from "../../cohorts/_components/data";
import type { InstructorItem } from "./data";
import { createInstructorApi, fetchInstructors } from "./instructors.api";

const CONTRACT_LABELS: Record<string, string> = {
  full_time: "Temps plein",
  part_time: "Temps partiel",
  remote: "À distance",
};

export function InstructorsList() {
  const { t } = useTranslation();
  const [instructors, setInstructors] = React.useState<InstructorItem[]>([]);
  const [modules, setModules] = React.useState<StructuredModuleItem[]>([]);
  const [specialties, setSpecialties] = React.useState<SpecialtyItem[]>([]);
  const [filieres, setFilieres] = React.useState<FiliereItem[]>([]);
  const [cohorts, setCohorts] = React.useState<CohortItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const [search, setSearch] = React.useState("");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    contractType: "full_time" as "full_time" | "part_time" | "remote",
    assignType: "module" as "module" | "specialty" | "filiere",
    assignTargetId: "",
    assignCohortId: "",
  });

  const loadData = React.useCallback(async () => {
    try {
      const [insts, mods, specs, fils, cohs] = await Promise.all([
        fetchInstructors(),
        fetchStructuredModules().catch(() => []),
        fetchSpecialties().catch(() => []),
        fetchFilieres().catch(() => []),
        fetchCohorts().catch(() => []),
      ]);
      setInstructors(Array.isArray(insts) ? insts : []);
      setModules(Array.isArray(mods) ? mods : []);
      setSpecialties(Array.isArray(specs) ? specs : []);
      setFilieres(Array.isArray(fils) ? fils : []);
      setCohorts(Array.isArray(cohs) ? cohs : []);
    } catch (err) {
      toast.error("Impossible de charger les formateurs", {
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    const targetLabel =
      form.assignType === "module"
        ? modules.find((m) => m.id === form.assignTargetId)?.title
        : form.assignType === "specialty"
          ? specialties.find((s) => s.id === form.assignTargetId)?.name
          : filieres.find((f) => f.id === form.assignTargetId)?.name;

    try {
      const created = await createInstructorApi({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        department: form.assignType === "filiere" && targetLabel ? targetLabel : "Pédagogie",
        maxWeeklyHours: form.contractType === "part_time" ? 12 : 24,
        status: form.contractType === "part_time" ? "Adjunct" : "Full-Time",
        initialCourse: targetLabel || undefined,
        specialization: targetLabel || undefined,
      });
      setInstructors((prev) => [created, ...prev]);
      setCreateOpen(false);
      setForm({
        name: "",
        email: "",
        phone: "",
        contractType: "full_time",
        assignType: "module",
        assignTargetId: "",
        assignCohortId: "",
      });
      toast.success("Formateur ajouté");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const filtered = instructors.filter((i) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${i.name} ${i.email} ${i.phone || ""} ${i.specialization || ""}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("instructorsUi.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("instructorsUi.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing} className="gap-1.5">
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            {t("shared.refresh")}
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            {t("instructorsUi.addInstructor")}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
            {t("instructorsUi.kpiTotal")}
          </CardTitle>
          <UserCheck className="size-4 text-primary" />
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl">{instructors.length}</div>
        </CardContent>
      </Card>

      <div className="relative max-w-sm">
        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher un formateur..."
          className="h-9 pl-8 text-xs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center gap-2 text-muted-foreground text-sm">
              <Loader2 className="size-4 animate-spin" />
              Chargement des formateurs...
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Contrat</TableHead>
                  <TableHead>Assignations</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground text-xs">
                      Aucun formateur enregistré.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((inst) => (
                    <TableRow key={inst.id}>
                      <TableCell className="font-semibold text-sm">{inst.name}</TableCell>
                      <TableCell className="text-xs">{inst.phone || "—"}</TableCell>
                      <TableCell className="text-xs">{inst.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[11px]">
                          {inst.status === "Adjunct" ? CONTRACT_LABELS.part_time : CONTRACT_LABELS.full_time}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="flex flex-wrap gap-1">
                          {inst.assignedCourses?.length ? (
                            inst.assignedCourses.map((c) => (
                              <Badge key={c} variant="secondary" className="text-[10px]">
                                {c}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-muted-foreground">{inst.specialization || "—"}</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline" className="h-7 gap-1 text-xs">
                          <Link href={`/dashboard/instructors/${inst.id}`}>
                            Profil
                            <ArrowRight className="size-3" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[540px]">
          <form onSubmit={(e) => void handleCreate(e)}>
            <DialogHeader>
              <DialogTitle>Ajouter un formateur</DialogTitle>
              <DialogDescription>
                Définissez son type de contrat et affectez-le à un module, une spécialité ou une filière.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="inst-name">Nom complet *</Label>
                  <Input
                    id="inst-name"
                    placeholder="ex: Dr. Marc Kouassi"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="inst-email">Email *</Label>
                  <Input
                    id="inst-email"
                    type="email"
                    placeholder="formateur@centre.edu"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="inst-phone">Contact</Label>
                  <Input
                    id="inst-phone"
                    placeholder="+225 07 00 00 00 00"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Type de contrat *</Label>
                  <Select
                    value={form.contractType}
                    onValueChange={(v) =>
                      setForm((p) => ({ ...p, contractType: v as "full_time" | "part_time" | "remote" }))
                    }
                  >
                    <SelectTrigger className="w-full min-w-0">
                      <SelectValue className="truncate" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full_time">Temps plein</SelectItem>
                      <SelectItem value="part_time">Temps partiel</SelectItem>
                      <SelectItem value="remote">À distance (en ligne)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-3 border-t pt-3">
                <Label>Affectation pédagogique (Module / Spécialité / Filière)</Label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Select
                    value={form.assignType}
                    onValueChange={(v) =>
                      setForm((p) => ({
                        ...p,
                        assignType: v as "module" | "specialty" | "filiere",
                        assignTargetId: "",
                      }))
                    }
                  >
                    <SelectTrigger className="w-full min-w-0">
                      <SelectValue className="truncate" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="module">Module</SelectItem>
                      <SelectItem value="specialty">Spécialité</SelectItem>
                      <SelectItem value="filiere">Filière</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={form.assignTargetId}
                    onValueChange={(v) => setForm((p) => ({ ...p, assignTargetId: v }))}
                  >
                    <SelectTrigger className="w-full min-w-0">
                      <SelectValue
                        placeholder={
                          form.assignType === "module"
                            ? "Choisir un module"
                            : form.assignType === "specialty"
                              ? "Choisir une spécialité"
                              : "Choisir une filière"
                        }
                        className="truncate"
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {form.assignType === "module"
                        ? modules.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.code} — {m.title}
                            </SelectItem>
                          ))
                        : form.assignType === "specialty"
                          ? specialties.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.code} — {s.name}
                              </SelectItem>
                            ))
                          : filieres.map((f) => (
                              <SelectItem key={f.id} value={f.id}>
                                {f.code} — {f.name}
                              </SelectItem>
                            ))}
                    </SelectContent>
                  </Select>
                </div>
                <Select
                  value={form.assignCohortId}
                  onValueChange={(v) => setForm((p) => ({ ...p, assignCohortId: v }))}
                >
                  <SelectTrigger className="w-full min-w-0">
                    <SelectValue placeholder="Cohorte spécifique (optionnel)" className="truncate" />
                  </SelectTrigger>
                  <SelectContent>
                    {cohorts.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.code} — {c.name}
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
              <Button type="submit">Ajouter</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
