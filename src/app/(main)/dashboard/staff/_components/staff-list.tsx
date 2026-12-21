"use client";

import * as React from "react";

import { Building2, Link2, Loader2, Plus, RefreshCw, Search, ShieldCheck, Trash2, UserCheck } from "lucide-react";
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
import { buildInviteUrl, createStaffInvitationApi } from "@/lib/api/invitations.api";
import { useTranslation } from "@/lib/i18n/i18n-context";

import { type CustomRoleResponse, fetchRolesRaw } from "../../roles/_components/roles.api";
import type { StaffItem } from "./data";
import { createStaffApi, deleteStaffApi, fetchStaff, updateStaffApi } from "./staff.api";

export function StaffList() {
  const { t } = useTranslation();
  const [staffList, setStaffList] = React.useState<StaffItem[]>([]);
  const [roles, setRoles] = React.useState<CustomRoleResponse[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    roleId: "",
    department: "Direction & Pédagogie",
  });

  const loadData = React.useCallback(async () => {
    try {
      const [stf, rls] = await Promise.all([fetchStaff(), fetchRolesRaw().catch(() => [])]);
      setStaffList(Array.isArray(stf) ? stf : []);
      setRoles(Array.isArray(rls) ? rls : []);
    } catch (err) {
      toast.error("Impossible de charger le personnel", {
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
    const selectedRole = roles.find((r) => r.id === form.roleId);
    try {
      const created = await createStaffApi({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: selectedRole?.roleName || "Membre du personnel",
        department: form.department.trim() || "Administration",
        accessLevel: (selectedRole?.accessLevel as StaffItem["accessLevel"]) || "Operator",
        permissions: selectedRole?.permissions || [],
      });
      setStaffList((prev) => [created, ...prev]);
      setCreateOpen(false);
      setForm({ name: "", email: "", phone: "", roleId: "", department: "Direction & Pédagogie" });
      toast.success("Membre du personnel ajouté");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCopyInvite = async (staff: StaffItem) => {
    try {
      const inv = await createStaffInvitationApi({
        staffId: staff.id,
        roleName: staff.role,
        email: staff.email,
        recipientName: staff.name,
      });
      const url = buildInviteUrl("staff", inv.token);
      await navigator.clipboard?.writeText(url);
      toast.success("Lien d'invitation copié", { description: url });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleToggleStatus = async (staff: StaffItem) => {
    const nextStatus: StaffItem["status"] = staff.status === "Active" ? "Suspended" : "Active";
    try {
      await updateStaffApi(staff.id, { status: nextStatus });
      setStaffList((prev) => prev.map((s) => (s.id === staff.id ? { ...s, status: nextStatus } : s)));
      toast.success(`Statut mis à jour : ${nextStatus}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteStaffApi(id);
      setStaffList((prev) => prev.filter((s) => s.id !== id));
      toast.success("Membre supprimé");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const filteredStaff = staffList.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return `${s.name} ${s.email} ${s.role} ${s.department}`.toLowerCase().includes(q);
  });

  const activeCount = staffList.filter((s) => s.status === "Active").length;
  const uniqueDepts = new Set(staffList.map((s) => s.department).filter(Boolean)).size;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("staffUi.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("staffUi.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing} className="gap-1.5">
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            {t("shared.refresh")}
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            {t("staffUi.addMember")}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("staffUi.kpiTotal")}
            </CardTitle>
            <Building2 className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{staffList.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("staffUi.kpiActive")}
            </CardTitle>
            <UserCheck className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{activeCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("staffUi.kpiServices")}
            </CardTitle>
            <ShieldCheck className="size-4 text-sky-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{uniqueDepts}</div>
          </CardContent>
        </Card>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          placeholder={t("staffUi.searchPlaceholder")}
          className="h-9 pl-8 text-xs"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center gap-2 text-muted-foreground text-sm">
              <Loader2 className="size-4 animate-spin" />
              Chargement du personnel...
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Collaborateur</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStaff.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-10 text-center text-muted-foreground text-xs">
                      Aucun membre du personnel enregistré.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStaff.map((staff) => (
                    <TableRow key={staff.id}>
                      <TableCell>
                        <div className="font-semibold text-sm">{staff.name}</div>
                        <div className="text-muted-foreground text-xs">{staff.email}</div>
                      </TableCell>
                      <TableCell className="text-xs">{staff.role}</TableCell>
                      <TableCell className="text-xs">{staff.department}</TableCell>
                      <TableCell>
                        <Badge variant={staff.status === "Active" ? "default" : "secondary"} className="text-[11px]">
                          {staff.status === "Active" ? "Actif" : "Suspendu"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 text-xs"
                            onClick={() => void handleCopyInvite(staff)}
                          >
                            <Link2 className="size-3" />
                            Inviter
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs"
                            onClick={() => void handleToggleStatus(staff)}
                          >
                            {staff.status === "Active" ? "Suspendre" : "Activer"}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-destructive"
                            onClick={() => void handleDelete(staff.id)}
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <form onSubmit={(e) => void handleCreate(e)}>
            <DialogHeader>
              <DialogTitle>Ajouter un membre du personnel</DialogTitle>
              <DialogDescription>Attribuez un rôle défini dans Rôles & Permissions.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="stf-name">Nom complet *</Label>
                  <Input
                    id="stf-name"
                    placeholder="ex: Nadine Touré"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="stf-email">Email *</Label>
                  <Input
                    id="stf-email"
                    type="email"
                    placeholder="nom@centre.edu"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="stf-phone">Téléphone</Label>
                  <Input
                    id="stf-phone"
                    placeholder="+225 07 00 00 00 00"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="stf-dept">Service</Label>
                  <Input
                    id="stf-dept"
                    value={form.department}
                    onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-1.5 border-t pt-3">
                <Label htmlFor="stf-role">Rôle</Label>
                <Select value={form.roleId} onValueChange={(v) => setForm((p) => ({ ...p, roleId: v }))}>
                  <SelectTrigger id="stf-role">
                    <SelectValue placeholder="Sélectionner un rôle" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.roleName}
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
              <Button type="submit">Enregistrer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
