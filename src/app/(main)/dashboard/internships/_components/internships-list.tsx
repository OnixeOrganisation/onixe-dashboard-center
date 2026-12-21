"use client";

import * as React from "react";

import Link from "next/link";

import { ArrowRight, Briefcase, Building2, Loader2, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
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
import { fetchSpecialties, type SpecialtyItem } from "@/lib/api/academic-structure.api";
import { useTranslation } from "@/lib/i18n/i18n-context";

import type { InstructorItem } from "../../instructors/_components/data";
import { fetchInstructors } from "../../instructors/_components/instructors.api";
import type { StudentItem } from "../../students/_components/data";
import { fetchStudents } from "../../students/_components/students.api";
import type { InternshipItem } from "./data";
import {
  createInternshipApi,
  createPartnerCompanyApi,
  deleteInternshipApi,
  fetchInternships,
  fetchPartnerCompanies,
  type PartnerCompanyItem,
} from "./internships.api";

export function InternshipsList() {
  const { t } = useTranslation();
  const [internships, setInternships] = React.useState<InternshipItem[]>([]);
  const [companies, setCompanies] = React.useState<PartnerCompanyItem[]>([]);
  const [specialties, setSpecialties] = React.useState<SpecialtyItem[]>([]);
  const [students, setStudents] = React.useState<StudentItem[]>([]);
  const [instructors, setInstructors] = React.useState<InstructorItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const [search, setSearch] = React.useState("");
  const [companyOpen, setCompanyOpen] = React.useState(false);
  const [companyForm, setCompanyForm] = React.useState({
    name: "",
    address: "",
    contact: "",
    specialtyIds: [] as string[],
  });

  const [internOpen, setInternOpen] = React.useState(false);
  const [studentQuery, setStudentQuery] = React.useState("");
  const [companyQuery, setCompanyQuery] = React.useState("");
  const [internForm, setInternForm] = React.useState({
    companyId: "",
    studentId: "",
    supervisorInstructorId: "",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
    objective: "",
  });

  const loadData = React.useCallback(async () => {
    try {
      const [ints, cmps, specs, stus, insts] = await Promise.all([
        fetchInternships(),
        fetchPartnerCompanies().catch(() => []),
        fetchSpecialties().catch(() => []),
        fetchStudents().catch(() => []),
        fetchInstructors().catch(() => []),
      ]);
      setInternships(Array.isArray(ints) ? ints : []);
      setCompanies(Array.isArray(cmps) ? cmps : []);
      setSpecialties(Array.isArray(specs) ? specs : []);
      setStudents(Array.isArray(stus) ? stus : []);
      setInstructors(Array.isArray(insts) ? insts : []);
    } catch (err) {
      toast.error("Impossible de charger les stages", {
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

  const toggleSpecialty = (id: string) => {
    setCompanyForm((p) => ({
      ...p,
      specialtyIds: p.specialtyIds.includes(id) ? p.specialtyIds.filter((s) => s !== id) : [...p.specialtyIds, id],
    }));
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyForm.name.trim()) return;
    try {
      const created = await createPartnerCompanyApi({
        name: companyForm.name.trim(),
        address: companyForm.address.trim() || undefined,
        contact: companyForm.contact.trim() || undefined,
        specialtyIds: companyForm.specialtyIds,
      });
      setCompanies((prev) => [created, ...prev]);
      setCompanyOpen(false);
      setCompanyForm({ name: "", address: "", contact: "", specialtyIds: [] });
      toast.success("Entreprise partenaire ajoutée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCreateInternship = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === internForm.studentId);
    const cmp = companies.find((c) => c.id === internForm.companyId);
    const inst = instructors.find((i) => i.id === internForm.supervisorInstructorId);
    if (!stu || !cmp) {
      toast.error("Veuillez sélectionner une entreprise et un apprenant.");
      return;
    }
    try {
      const created = await createInternshipApi({
        studentId: stu.id,
        studentName: stu.name,
        studentMatricule: stu.matricule,
        cohort: stu.cohort,
        companyId: cmp.id,
        companyName: cmp.name,
        companyAddress: cmp.address,
        supervisorInstructorId: inst?.id,
        academicSupervisor: inst?.name,
        pfeTopic: internForm.objective.trim() || "Stage en entreprise",
        startDate: internForm.startDate,
        endDate: internForm.endDate || internForm.startDate,
        status: "In Progress",
      });
      setInternships((prev) => [created, ...prev]);
      setInternOpen(false);
      setInternForm({
        companyId: "",
        studentId: "",
        supervisorInstructorId: "",
        startDate: new Date().toISOString().slice(0, 10),
        endDate: "",
        objective: "",
      });
      toast.success("Stage enregistré");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteInternship = async (id: string) => {
    try {
      await deleteInternshipApi(id);
      setInternships((prev) => prev.filter((i) => i.id !== id));
      toast.success("Stage supprimé");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const filteredInternships = internships.filter((i) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${i.studentName} ${i.companyName} ${i.pfeTopic}`.toLowerCase().includes(q);
  });

  const matchingStudents = students.filter((s) =>
    `${s.name} ${s.matricule || ""}`.toLowerCase().includes(studentQuery.trim().toLowerCase()),
  );
  const matchingCompanies = companies.filter((c) => c.name.toLowerCase().includes(companyQuery.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("internshipsUi.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("internshipsUi.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing} className="gap-1.5">
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            {t("shared.refresh")}
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/dashboard/internships/companies">
              <Building2 className="size-4" />
              Gérer les entreprises
            </Link>
          </Button>
          <Button size="sm" onClick={() => setInternOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            {t("internshipsUi.newInternship")}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("internshipsUi.kpiInternships")}
            </CardTitle>
            <Briefcase className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{internships.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("internshipsUi.kpiCompanies")}
            </CardTitle>
            <Building2 className="size-4 text-sky-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{companies.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          placeholder={t("internshipsUi.searchPlaceholder")}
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
              {t("internshipsUi.loading")}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Apprenant</TableHead>
                  <TableHead>Entreprise</TableHead>
                  <TableHead>Objectif</TableHead>
                  <TableHead>Période</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInternships.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-muted-foreground text-xs">
                      {t("internshipsUi.emptyInternships")}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredInternships.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="font-semibold text-sm">{item.studentName}</div>
                        <div className="text-muted-foreground text-xs">{item.studentMatricule}</div>
                      </TableCell>
                      <TableCell className="text-xs">{item.companyName}</TableCell>
                      <TableCell className="max-w-xs truncate text-xs">{item.pfeTopic}</TableCell>
                      <TableCell className="text-xs">
                        {item.startDate} — {item.endDate}
                      </TableCell>
                      <TableCell className="text-xs">{item.academicSupervisor}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[11px]">
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button asChild size="sm" variant="outline" className="h-7 gap-1 text-xs">
                            <Link href={`/dashboard/internships/${item.id}`}>
                              Ouvrir
                              <ArrowRight className="size-3" />
                            </Link>
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-destructive"
                            onClick={() => void handleDeleteInternship(item.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Quick Add Partner Company Modal */}
      <Dialog open={companyOpen} onOpenChange={setCompanyOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[520px]">
          <form onSubmit={(e) => void handleCreateCompany(e)}>
            <DialogHeader>
              <DialogTitle>Ajouter une entreprise partenaire</DialogTitle>
              <DialogDescription>Associez une ou plusieurs spécialités.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="cmp-name">Nom de l&apos;entreprise *</Label>
                <Input
                  id="cmp-name"
                  placeholder="ex: Orange Côte d'Ivoire"
                  value={companyForm.name}
                  onChange={(e) => setCompanyForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cmp-addr">Adresse</Label>
                  <Input
                    id="cmp-addr"
                    placeholder="ex: Zone 4, Abidjan"
                    value={companyForm.address}
                    onChange={(e) => setCompanyForm((p) => ({ ...p, address: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cmp-contact">Contact</Label>
                  <Input
                    id="cmp-contact"
                    placeholder="ex: RH / +225 07..."
                    value={companyForm.contact}
                    onChange={(e) => setCompanyForm((p) => ({ ...p, contact: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2 border-t pt-3">
                <Label>Spécialités liées</Label>
                <div className="max-h-36 space-y-1 overflow-y-auto rounded-md border p-2">
                  {specialties.map((s) => {
                    const active = companyForm.specialtyIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleSpecialty(s.id)}
                        className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs ${
                          active ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted/50"
                        }`}
                      >
                        <span className="truncate">
                          {s.code} — {s.name}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {s.diplomaType}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setCompanyOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Enregistrer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Internship Modal */}
      <Dialog open={internOpen} onOpenChange={setInternOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[540px]">
          <form onSubmit={(e) => void handleCreateInternship(e)}>
            <DialogHeader>
              <DialogTitle>Créer un stage / alternance</DialogTitle>
              <DialogDescription>
                Recherchez une entreprise partenaire, un apprenant et assignez un formateur responsable.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Entreprise partenaire *</Label>
                  <button
                    type="button"
                    onClick={() => setCompanyOpen(true)}
                    className="text-primary text-xs hover:underline"
                  >
                    + Nouvelle entreprise
                  </button>
                </div>
                <Input
                  placeholder="Filtrer les entreprises..."
                  value={companyQuery}
                  onChange={(e) => setCompanyQuery(e.target.value)}
                  className="mb-1.5 h-8 text-xs"
                />
                <Select
                  value={internForm.companyId}
                  onValueChange={(v) => setInternForm((p) => ({ ...p, companyId: v }))}
                >
                  <SelectTrigger className="w-full min-w-0">
                    <SelectValue placeholder="Sélectionner une entreprise" className="truncate" />
                  </SelectTrigger>
                  <SelectContent>
                    {matchingCompanies.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Apprenant *</Label>
                <Input
                  placeholder="Rechercher un apprenant..."
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  className="mb-1.5 h-8 text-xs"
                />
                <Select
                  value={internForm.studentId}
                  onValueChange={(v) => setInternForm((p) => ({ ...p, studentId: v }))}
                >
                  <SelectTrigger className="w-full min-w-0">
                    <SelectValue placeholder="Sélectionner un apprenant" className="truncate" />
                  </SelectTrigger>
                  <SelectContent>
                    {matchingStudents.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} ({s.matricule})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="int-start">Date de début *</Label>
                  <Input
                    id="int-start"
                    type="date"
                    value={internForm.startDate}
                    onChange={(e) => setInternForm((p) => ({ ...p, startDate: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="int-end">Date de fin *</Label>
                  <Input
                    id="int-end"
                    type="date"
                    value={internForm.endDate}
                    onChange={(e) => setInternForm((p) => ({ ...p, endDate: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="int-obj">Objectif du stage *</Label>
                <Textarea
                  id="int-obj"
                  rows={2}
                  placeholder="Missions principales et livrables attendus..."
                  value={internForm.objective}
                  onChange={(e) => setInternForm((p) => ({ ...p, objective: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-1.5 border-t pt-3">
                <Label>Formateur responsable de stage</Label>
                <Select
                  value={internForm.supervisorInstructorId}
                  onValueChange={(v) => setInternForm((p) => ({ ...p, supervisorInstructorId: v }))}
                >
                  <SelectTrigger className="w-full min-w-0">
                    <SelectValue placeholder="Sélectionner un formateur" className="truncate" />
                  </SelectTrigger>
                  <SelectContent>
                    {instructors.map((i) => (
                      <SelectItem key={i.id} value={i.id}>
                        {i.name} ({i.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setInternOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Créer le stage</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
