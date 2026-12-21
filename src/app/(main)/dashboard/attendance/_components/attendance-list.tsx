"use client";

import * as React from "react";

import { CheckCircle2, Clock, Loader2, MonitorPlay, Plus, RefreshCw, Users } from "lucide-react";
import { toast } from "sonner";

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
import { fetchStructuredModules, type StructuredModuleItem } from "@/lib/api/academic-structure.api";
import { apiClient } from "@/lib/api-client";
import { useTranslation } from "@/lib/i18n/i18n-context";

import { fetchCohorts } from "../../cohorts/_components/cohorts.api";
import type { CohortItem } from "../../cohorts/_components/data";
import { fetchAttendanceSessions, recordAttendanceApi } from "./attendance.api";
import type { AttendanceSessionItem } from "./data";

interface OnlineProgressItem {
  id: string;
  studentName: string;
  cohortId: string;
  moduleId?: string;
  event: "session_validated" | "module_completed" | "meet_attended";
  validatedAt: string;
}

export function AttendanceList() {
  const { t } = useTranslation();
  const [sessions, setSessions] = React.useState<AttendanceSessionItem[]>([]);
  const [cohorts, setCohorts] = React.useState<CohortItem[]>([]);
  const [modules, setModules] = React.useState<StructuredModuleItem[]>([]);
  const [onlineProgress, setOnlineProgress] = React.useState<OnlineProgressItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const [selectedCohortId, setSelectedCohortId] = React.useState("all");
  const [recordOpen, setRecordOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    cohortId: "",
    moduleId: "",
    sessionDate: new Date().toISOString().slice(0, 10),
    presentCount: "0",
    absentCount: "0",
    justifiedCount: "0",
  });

  const loadData = React.useCallback(async () => {
    try {
      const [sess, cohs, mods] = await Promise.all([
        fetchAttendanceSessions(),
        fetchCohorts().catch(() => []),
        fetchStructuredModules().catch(() => []),
      ]);
      setSessions(Array.isArray(sess) ? sess : []);
      setCohorts(Array.isArray(cohs) ? cohs : []);
      setModules(Array.isArray(mods) ? mods : []);
      if (selectedCohortId !== "all") {
        const progRes = await apiClient<OnlineProgressItem[]>(
          `centre/attendance/cohorts/${encodeURIComponent(selectedCohortId)}/progress`,
        ).catch(() => ({ data: [] }));
        setOnlineProgress(Array.isArray(progRes.data) ? progRes.data : []);
      } else {
        setOnlineProgress([]);
      }
    } catch (err) {
      toast.error("Impossible de charger les émargements", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedCohortId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
  };

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const coh = cohorts.find((c) => c.id === form.cohortId);
    const mod = modules.find((m) => m.id === form.moduleId);
    const present = Number(form.presentCount) || 0;
    const absent = Number(form.absentCount) || 0;
    const justified = Number(form.justifiedCount) || 0;
    try {
      const created = await recordAttendanceApi({
        cohortId: coh?.id,
        cohort: coh?.name || form.cohortId,
        courseId: mod?.id,
        course: mod?.title || "Session de travail",
        sessionDate: form.sessionDate,
        presentCount: present,
        absentCount: absent,
        justifiedCount: justified,
        totalEnrolled: present + absent + justified,
      });
      setSessions((prev) => [created, ...prev]);
      setRecordOpen(false);
      toast.success("Émargement enregistré");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const selectedCohort = cohorts.find((c) => c.id === selectedCohortId);
  const filteredSessions = sessions.filter((s) =>
    selectedCohortId === "all" ? true : s.cohort === selectedCohort?.name || s.cohort === selectedCohortId,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("attendanceUi.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("attendanceUi.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing} className="gap-1.5">
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            {t("shared.refresh")}
          </Button>
          <Button size="sm" onClick={() => setRecordOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            {t("attendanceUi.recordBtn")}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("attendanceUi.kpiSheets")}
            </CardTitle>
            <Clock className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{filteredSessions.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("attendanceUi.kpiCohorts")}
            </CardTitle>
            <Users className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{cohorts.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("attendanceUi.kpiOnline")}
            </CardTitle>
            <MonitorPlay className="size-4 text-sky-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{onlineProgress.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Select value={selectedCohortId} onValueChange={setSelectedCohortId}>
          <SelectTrigger className="h-9 w-[260px] text-xs">
            <SelectValue placeholder="Filtrer par cohorte" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les cohortes</SelectItem>
            {cohorts.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.code} — {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Émargement manuel (Présentiel)</CardTitle>
          <CardDescription>Feuilles saisies par les formateurs pour les sessions en salle.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-40 items-center justify-center gap-2 text-muted-foreground text-sm">
              <Loader2 className="size-4 animate-spin" />
              Chargement des émargements...
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Cohorte</TableHead>
                  <TableHead>Module / Séance</TableHead>
                  <TableHead>Présents</TableHead>
                  <TableHead>Absents</TableHead>
                  <TableHead>Taux</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSessions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-muted-foreground text-xs">
                      Aucune feuille d&apos;émargement enregistrée.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSessions.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="text-xs">{s.date}</TableCell>
                      <TableCell className="text-xs">{s.cohort}</TableCell>
                      <TableCell className="text-xs">{s.course}</TableCell>
                      <TableCell className="font-medium text-emerald-600 text-xs">{s.presentCount}</TableCell>
                      <TableCell className="text-destructive text-xs">{s.absentCount}</TableCell>
                      <TableCell className="text-xs">{s.rate}%</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[11px]">
                          {s.status}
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

      {selectedCohortId !== "all" && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="size-4 text-sky-500" />
              Suivi automatique (Cohorte en ligne)
            </CardTitle>
            <CardDescription>
              Sessions validées, modules terminés et séances Google Meet suivies automatiquement.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {onlineProgress.length === 0 ? (
              <div className="py-6 text-center text-muted-foreground text-xs">
                Aucun événement de suivi automatique enregistré pour cette cohorte.
              </div>
            ) : (
              onlineProgress.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded border p-2.5 text-xs">
                  <span>{p.studentName}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{p.event}</Badge>
                    <span className="text-muted-foreground">{p.validatedAt.slice(0, 10)}</span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={recordOpen} onOpenChange={setRecordOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={(e) => void handleRecord(e)}>
            <DialogHeader>
              <DialogTitle>Saisir un émargement</DialogTitle>
              <DialogDescription>Enregistrez la présence pour une session de travail présentielle.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label>Cohorte *</Label>
                <Select value={form.cohortId} onValueChange={(v) => setForm((p) => ({ ...p, cohortId: v }))}>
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
                <Label>Module</Label>
                <Select value={form.moduleId} onValueChange={(v) => setForm((p) => ({ ...p, moduleId: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un module" />
                  </SelectTrigger>
                  <SelectContent>
                    {modules.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.code} — {m.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="att-date">Date *</Label>
                <Input
                  id="att-date"
                  type="date"
                  value={form.sessionDate}
                  onChange={(e) => setForm((p) => ({ ...p, sessionDate: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="att-pres">Présents</Label>
                  <Input
                    id="att-pres"
                    type="number"
                    value={form.presentCount}
                    onChange={(e) => setForm((p) => ({ ...p, presentCount: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="att-abs">Absents</Label>
                  <Input
                    id="att-abs"
                    type="number"
                    value={form.absentCount}
                    onChange={(e) => setForm((p) => ({ ...p, absentCount: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="att-just">Justifiés</Label>
                  <Input
                    id="att-just"
                    type="number"
                    value={form.justifiedCount}
                    onChange={(e) => setForm((p) => ({ ...p, justifiedCount: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setRecordOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Enregistrer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
