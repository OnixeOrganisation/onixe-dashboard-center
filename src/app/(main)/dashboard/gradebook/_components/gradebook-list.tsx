"use client";

import * as React from "react";

import { FileCheck, Loader2, Plus, RefreshCw } from "lucide-react";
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
import { fetchStructuredModules, type StructuredModuleItem } from "@/lib/api/academic-structure.api";
import { useTranslation } from "@/lib/i18n/i18n-context";

import { fetchCohorts } from "../../cohorts/_components/cohorts.api";
import type { CohortItem } from "../../cohorts/_components/data";
import type { ExamItem } from "./data";
import { fetchExams, scheduleExamApi } from "./gradebook.api";

export function GradebookList() {
  const { t } = useTranslation();
  const [exams, setExams] = React.useState<ExamItem[]>([]);
  const [cohorts, setCohorts] = React.useState<CohortItem[]>([]);
  const [modules, setModules] = React.useState<StructuredModuleItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    cohortId: "",
    moduleId: "",
    title: "",
    objective: "",
    date: new Date().toISOString().slice(0, 10),
    time: "09:00",
    durationMinutes: "120",
  });

  const loadData = React.useCallback(async () => {
    try {
      const [exms, cohs, mods] = await Promise.all([
        fetchExams(),
        fetchCohorts().catch(() => []),
        fetchStructuredModules().catch(() => []),
      ]);
      setExams(Array.isArray(exms) ? exms : []);
      setCohorts(Array.isArray(cohs) ? cohs : []);
      setModules(Array.isArray(mods) ? mods : []);
    } catch (err) {
      toast.error("Impossible de charger les examens", {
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

  const selectedCohort = cohorts.find((c) => c.id === form.cohortId);
  const cohortModules = React.useMemo(() => {
    if (!selectedCohort) return modules;
    if (selectedCohort.specialtyId) {
      const bySpec = modules.filter((m) => m.specialtyId === selectedCohort.specialtyId);
      if (bySpec.length > 0) return bySpec;
    }
    return modules;
  }, [modules, selectedCohort]);

  const selectedModule = cohortModules.find((m) => m.id === form.moduleId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCohort || !selectedModule || !form.title.trim()) {
      toast.error("Veuillez sélectionner une cohorte, un module et saisir un titre.");
      return;
    }
    try {
      const created = await scheduleExamApi({
        cohortId: selectedCohort.id,
        cohort: selectedCohort.name,
        courseId: selectedModule.id,
        course: selectedModule.title,
        title: form.title.trim(),
        date: form.date,
        time: form.time,
        durationMinutes: Number(form.durationMinutes) || 120,
        examiner: selectedModule.responsibleInstructorName || "Responsable non assigné",
        type: "Final Exam",
      });
      setExams((prev) => [created, ...prev]);
      setCreateOpen(false);
      setForm({
        cohortId: "",
        moduleId: "",
        title: "",
        objective: "",
        date: new Date().toISOString().slice(0, 10),
        time: "09:00",
        durationMinutes: "120",
      });
      toast.success("Examen créé");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("gradebookUi.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("gradebookUi.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing} className="gap-1.5">
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            {t("shared.refresh")}
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            {t("gradebookUi.scheduleBtn")}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
            {t("gradebookUi.kpiTotal")}
          </CardTitle>
          <FileCheck className="size-4 text-primary" />
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl">{exams.length}</div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center gap-2 text-muted-foreground text-sm">
              <Loader2 className="size-4 animate-spin" />
              Chargement des examens...
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Examen</TableHead>
                  <TableHead>Cohorte</TableHead>
                  <TableHead>Module</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exams.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground text-xs">
                      Aucun examen planifié.
                    </TableCell>
                  </TableRow>
                ) : (
                  exams.map((ex) => (
                    <TableRow key={ex.id}>
                      <TableCell className="font-semibold text-sm">{ex.title}</TableCell>
                      <TableCell className="text-xs">{ex.cohort}</TableCell>
                      <TableCell className="text-xs">{ex.course}</TableCell>
                      <TableCell className="text-xs">{ex.examiner}</TableCell>
                      <TableCell className="text-xs">
                        {ex.date} {ex.time ? `| ${ex.time}` : ""}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[11px]">
                          {ex.status}
                        </Badge>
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
        <DialogContent className="sm:max-w-[520px]">
          <form onSubmit={(e) => void handleCreate(e)}>
            <DialogHeader>
              <DialogTitle>Planifier un examen</DialogTitle>
              <DialogDescription>
                Sélectionnez la cohorte puis le module : le responsable de l&apos;examen est renseigné automatiquement.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label>1. Cohorte *</Label>
                <Select
                  value={form.cohortId}
                  onValueChange={(v) => setForm((p) => ({ ...p, cohortId: v, moduleId: "" }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner une cohorte" />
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
              <div className="space-y-1.5">
                <Label>2. Module *</Label>
                <Select
                  value={form.moduleId}
                  onValueChange={(v) => setForm((p) => ({ ...p, moduleId: v }))}
                  disabled={!form.cohortId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un module" />
                  </SelectTrigger>
                  <SelectContent>
                    {cohortModules.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.code} — {m.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>3. Responsable de l&apos;examen (auto)</Label>
                <Input
                  readOnly
                  value={
                    selectedModule
                      ? selectedModule.responsibleInstructorName || "Aucun responsable assigné sur ce module"
                      : "Sélectionnez un module"
                  }
                  className="bg-muted text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exm-title">4. Nom de l&apos;examen *</Label>
                <Input
                  id="exm-title"
                  placeholder="ex: Évaluation finale Algorithmique"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exm-obj">Objectif</Label>
                <Textarea
                  id="exm-obj"
                  rows={2}
                  placeholder="Compétences évaluées..."
                  value={form.objective}
                  onChange={(e) => setForm((p) => ({ ...p, objective: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="exm-date">Date</Label>
                  <Input
                    id="exm-date"
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="exm-time">Heure</Label>
                  <Input
                    id="exm-time"
                    type="time"
                    value={form.time}
                    onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="exm-dur">Durée (min)</Label>
                  <Input
                    id="exm-dur"
                    type="number"
                    value={form.durationMinutes}
                    onChange={(e) => setForm((p) => ({ ...p, durationMinutes: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Créer l&apos;examen</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
