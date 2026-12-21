"use client";

import * as React from "react";

import Link from "next/link";

import { ArrowLeft, Building2, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fetchSpecialties, type SpecialtyItem } from "@/lib/api/academic-structure.api";

import {
  createPartnerCompanyApi,
  deletePartnerCompanyApi,
  fetchPartnerCompanies,
  type PartnerCompanyItem,
} from "../_components/internships.api";

export default function PartnerCompaniesPage() {
  const [companies, setCompanies] = React.useState<PartnerCompanyItem[]>([]);
  const [specialties, setSpecialties] = React.useState<SpecialtyItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    address: "",
    contact: "",
    specialtyIds: [] as string[],
  });

  const loadData = React.useCallback(async () => {
    try {
      const [cmps, specs] = await Promise.all([fetchPartnerCompanies(), fetchSpecialties().catch(() => [])]);
      setCompanies(Array.isArray(cmps) ? cmps : []);
      setSpecialties(Array.isArray(specs) ? specs : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleSpecialty = (id: string) => {
    setForm((p) => ({
      ...p,
      specialtyIds: p.specialtyIds.includes(id) ? p.specialtyIds.filter((s) => s !== id) : [...p.specialtyIds, id],
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      const created = await createPartnerCompanyApi({
        name: form.name.trim(),
        address: form.address.trim() || undefined,
        contact: form.contact.trim() || undefined,
        specialtyIds: form.specialtyIds,
      });
      setCompanies((prev) => [created, ...prev]);
      setOpen(false);
      setForm({ name: "", address: "", contact: "", specialtyIds: [] });
      toast.success("Entreprise partenaire ajoutée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePartnerCompanyApi(id);
      setCompanies((prev) => prev.filter((c) => c.id !== id));
      toast.success("Entreprise supprimée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/dashboard/internships"
            className="inline-flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Retour aux Stages et Alternance
          </Link>
          <h1 className="flex items-center gap-2 font-bold text-2xl tracking-tight">
            <Building2 className="size-6 text-primary" />
            Entreprises partenaires
          </h1>
          <p className="text-muted-foreground text-sm">
            Gérez les entreprises d&apos;accueil et les spécialités associées.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)} className="gap-1.5">
          <Plus className="size-4" />
          Ajouter une entreprise
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center gap-2 text-muted-foreground text-sm">
              <Loader2 className="size-4 animate-spin" />
              Chargement des entreprises...
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Entreprise</TableHead>
                  <TableHead>Spécialités liées</TableHead>
                  <TableHead>Adresse</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companies.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground text-xs">
                      Aucune entreprise partenaire enregistrée.
                    </TableCell>
                  </TableRow>
                ) : (
                  companies.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono text-xs">{c.id}</TableCell>
                      <TableCell className="font-semibold text-sm">{c.name}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(c.specialtyIds || []).length === 0 ? (
                            <span className="text-muted-foreground text-xs">—</span>
                          ) : (
                            (c.specialtyIds || []).map((sid) => {
                              const spec = specialties.find((s) => s.id === sid);
                              return (
                                <Badge key={sid} variant="secondary" className="text-[10px]">
                                  {spec ? `${spec.code} — ${spec.name}` : sid}
                                </Badge>
                              );
                            })
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{c.address || "—"}</TableCell>
                      <TableCell className="text-xs">{c.contact || "—"}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7 text-destructive"
                          onClick={() => void handleDelete(c.id)}
                        >
                          <Trash2 className="size-3.5" />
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[520px]">
          <form onSubmit={(e) => void handleCreate(e)}>
            <DialogHeader>
              <DialogTitle>Ajouter une entreprise partenaire</DialogTitle>
              <DialogDescription>Associez une ou plusieurs spécialités à cette entreprise.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="co-name">Nom de l&apos;entreprise *</Label>
                <Input
                  id="co-name"
                  placeholder="ex: Orange Côte d'Ivoire"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="co-addr">Adresse</Label>
                  <Input
                    id="co-addr"
                    placeholder="ex: Zone 4, Abidjan"
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="co-contact">Contact</Label>
                  <Input
                    id="co-contact"
                    placeholder="ex: RH / +225 07..."
                    value={form.contact}
                    onChange={(e) => setForm((p) => ({ ...p, contact: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2 border-t pt-3">
                <Label>Spécialités liées</Label>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
                  {specialties.length === 0 ? (
                    <div className="py-2 text-center text-muted-foreground text-xs">Aucune spécialité disponible.</div>
                  ) : (
                    specialties.map((s) => {
                      const active = form.specialtyIds.includes(s.id);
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
                    })
                  )}
                </div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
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
