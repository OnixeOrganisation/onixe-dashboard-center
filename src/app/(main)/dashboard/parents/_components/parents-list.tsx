"use client";

import * as React from "react";

import { HeartHandshake, Link2, Loader2, Plus, RefreshCw, Search, Trash2, Users } from "lucide-react";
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

import type { StudentItem } from "../../students/_components/data";
import { fetchStudents } from "../../students/_components/students.api";
import type { ParentItem } from "./data";
import {
  deleteParentApi,
  fetchParents,
  linkStudentsToParentApi,
  registerParentApi,
  unlinkStudentFromParentApi,
} from "./parents.api";

export function ParentsList() {
  const [parents, setParents] = React.useState<ParentItem[]>([]);
  const [students, setStudents] = React.useState<StudentItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const [search, setSearch] = React.useState("");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createStudentQuery, setCreateStudentQuery] = React.useState("");
  const [selectedStudentIdsForCreate, setSelectedStudentIdsForCreate] = React.useState<string[]>([]);
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    relationshipType: "Parent / Legal Guardian" as ParentItem["relationshipType"],
  });

  const [linkParent, setLinkParent] = React.useState<ParentItem | null>(null);
  const [studentQuery, setStudentQuery] = React.useState("");
  const [selectedStudentId, setSelectedStudentId] = React.useState("");

  const loadData = React.useCallback(async () => {
    try {
      const [pars, stus] = await Promise.all([fetchParents(), fetchStudents().catch(() => [])]);
      setParents(Array.isArray(pars) ? pars : []);
      setStudents(Array.isArray(stus) ? stus : []);
    } catch (err) {
      toast.error("Impossible de charger les tuteurs / parents", {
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

  const toggleCreateStudent = (id: string) => {
    setSelectedStudentIdsForCreate((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    try {
      let created = await registerParentApi({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        relationshipType: form.relationshipType,
      });
      if (selectedStudentIdsForCreate.length > 0) {
        created = await linkStudentsToParentApi(created.id, selectedStudentIdsForCreate);
      }
      setParents((prev) => [created, ...prev]);
      setCreateOpen(false);
      setForm({ name: "", email: "", phone: "", relationshipType: "Parent / Legal Guardian" });
      setSelectedStudentIdsForCreate([]);
      setCreateStudentQuery("");
      toast.success("Tuteur / Parent ajouté");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleLinkStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkParent || !selectedStudentId) return;
    try {
      const updated = await linkStudentsToParentApi(linkParent.id, [selectedStudentId]);
      setParents((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setLinkParent(null);
      setSelectedStudentId("");
      setStudentQuery("");
      toast.success("Apprenant associé");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleUnlink = async (parentId: string, studentId: string) => {
    try {
      const updated = await unlinkStudentFromParentApi(parentId, studentId);
      setParents((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      toast.success("Apprenant dissocié");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteParentApi(id);
      setParents((prev) => prev.filter((p) => p.id !== id));
      toast.success("Tuteur / Parent supprimé");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const filteredParents = parents.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.email}`.toLowerCase().includes(q);
  });

  const matchingCreateStudents = students.filter((s) =>
    `${s.name} ${s.matricule || ""}`.toLowerCase().includes(createStudentQuery.trim().toLowerCase()),
  );
  const matchingStudents = students.filter((s) =>
    `${s.name} ${s.matricule || ""}`.toLowerCase().includes(studentQuery.trim().toLowerCase()),
  );

  const totalLinked = parents.reduce((acc, p) => acc + (p.linkedStudents?.length || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">Tuteurs / Parents</h1>
          <p className="text-muted-foreground text-sm">
            Ajoutez des tuteurs et associez-les directement aux apprenants du centre.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing} className="gap-1.5">
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            Ajouter un tuteur / parent
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              Tuteurs / parents enregistrés
            </CardTitle>
            <HeartHandshake className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{parents.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              Apprenants associés
            </CardTitle>
            <Users className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{totalLinked}</div>
          </CardContent>
        </Card>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher un tuteur / parent ou email..."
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
              Chargement des tuteurs...
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tuteur / Parent</TableHead>
                  <TableHead>Relation</TableHead>
                  <TableHead>Apprenants associés</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredParents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10 text-center text-muted-foreground text-xs">
                      Aucun tuteur / parent enregistré.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredParents.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="font-semibold text-sm">{p.name}</div>
                        <div className="text-muted-foreground text-xs">
                          {p.email}
                          {p.phone ? ` | ${p.phone}` : ""}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{p.relationshipType}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">
                          {(p.linkedStudents || []).length === 0 ? (
                            <span className="text-muted-foreground text-xs">Aucun</span>
                          ) : (
                            p.linkedStudents.map((ls) => (
                              <Badge key={ls.studentId} variant="secondary" className="gap-1 text-[11px]">
                                {ls.name}
                                <button
                                  type="button"
                                  onClick={() => void handleUnlink(p.id, ls.studentId)}
                                  className="ml-1 hover:text-destructive"
                                >
                                  ×
                                </button>
                              </Badge>
                            ))
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 text-xs"
                            onClick={() => setLinkParent(p)}
                          >
                            <Link2 className="size-3" />
                            Associer
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-destructive"
                            onClick={() => void handleDelete(p.id)}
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

      {/* Add Tuteur / Parent Modal with direct learner linking */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[540px]">
          <form onSubmit={(e) => void handleCreate(e)}>
            <DialogHeader>
              <DialogTitle>Ajouter un tuteur / parent</DialogTitle>
              <DialogDescription>
                Renseignez ses coordonnées et associez-le directement à un ou plusieurs apprenants.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="par-name">Nom complet *</Label>
                  <Input
                    id="par-name"
                    placeholder="ex: Awa Koné"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="par-email">Email *</Label>
                  <Input
                    id="par-email"
                    type="email"
                    placeholder="tuteur@exemple.com"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="par-phone">Téléphone</Label>
                  <Input
                    id="par-phone"
                    placeholder="+225 07 00 00 00 00"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Type de relation</Label>
                  <Select
                    value={form.relationshipType}
                    onValueChange={(v) =>
                      setForm((p) => ({ ...p, relationshipType: v as ParentItem["relationshipType"] }))
                    }
                  >
                    <SelectTrigger className="w-full min-w-0">
                      <SelectValue className="truncate" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Parent / Legal Guardian">Tuteur / Parent légal</SelectItem>
                      <SelectItem value="Corporate Mentor">Tuteur entreprise</SelectItem>
                      <SelectItem value="Sponsor">Financeur / Sponsor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2 border-t pt-3">
                <Label>Apprenant(s) associé(s)</Label>
                <Input
                  placeholder="Rechercher un apprenant par nom ou matricule..."
                  value={createStudentQuery}
                  onChange={(e) => setCreateStudentQuery(e.target.value)}
                  className="h-9 text-xs"
                />
                {selectedStudentIdsForCreate.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedStudentIdsForCreate.map((sid) => {
                      const st = students.find((s) => s.id === sid);
                      return (
                        <Badge key={sid} variant="default" className="gap-1 text-[11px]">
                          {st?.name || sid}
                          <button type="button" onClick={() => toggleCreateStudent(sid)}>
                            ×
                          </button>
                        </Badge>
                      );
                    })}
                  </div>
                )}
                <div className="max-h-36 space-y-1 overflow-y-auto rounded-md border p-2">
                  {matchingCreateStudents.length === 0 ? (
                    <div className="py-2 text-center text-muted-foreground text-xs">Aucun apprenant trouvé.</div>
                  ) : (
                    matchingCreateStudents.map((s) => {
                      const checked = selectedStudentIdsForCreate.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleCreateStudent(s.id)}
                          className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs ${
                            checked ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted/50"
                          }`}
                        >
                          <span>{s.name}</span>
                          <span className="text-muted-foreground">{s.matricule}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Enregistrer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Additional Link Student Modal */}
      <Dialog open={Boolean(linkParent)} onOpenChange={(open) => !open && setLinkParent(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[480px]">
          <form onSubmit={(e) => void handleLinkStudent(e)}>
            <DialogHeader>
              <DialogTitle>Associer un apprenant</DialogTitle>
              <DialogDescription>
                Recherchez l&apos;apprenant à rattacher à <strong>{linkParent?.name}</strong>.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-4">
              <Input
                placeholder="Rechercher par nom ou matricule..."
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                className="h-9 text-xs"
              />
              <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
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
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setLinkParent(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={!selectedStudentId}>
                Associer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
