"use client";

import * as React from "react";

import { KeyRound, Loader2, Plus, RefreshCw, Search, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/lib/i18n/i18n-context";

import {
  type CustomRoleResponse,
  createRoleApi,
  deleteRoleApi,
  fetchRolesRaw,
  updateRolePermissionsApi,
} from "./roles.api";

const ALL_PERMISSIONS = [
  { key: "MANAGE_CAMPUS", label: "Gérer le centre & les salles" },
  { key: "MANAGE_USERS", label: "Gérer le personnel & utilisateurs" },
  { key: "MANAGE_COURSES", label: "Gérer la structure académique & modules" },
  { key: "MANAGE_ATTENDANCE", label: "Gérer les présences & émargements" },
  { key: "GRADE_SUBMISSIONS", label: "Évaluer & saisir les notes" },
  { key: "ISSUE_DIPLOMA", label: "Délivrer les diplômes & certificats" },
  { key: "MANAGE_FINANCE", label: "Gérer la comptabilité & facturation" },
  { key: "VIEW_ANALYTICS", label: "Consulter les statistiques" },
];

const GROUP_LABELS: Record<string, string> = {
  Governance: "Gouvernance",
  Institutional: "Institutionnel",
  Operational: "Opérationnel",
  Custom: "Personnalisé",
};

export function Roles() {
  const { t } = useTranslation();
  const [roles, setRoles] = React.useState<CustomRoleResponse[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const [search, setSearch] = React.useState("");
  const [groupFilter, setGroupFilter] = React.useState("all");

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState({
    roleName: "",
    description: "",
    accessLevel: "Scoped",
    permissions: [] as string[],
  });

  const [editingRole, setEditingRole] = React.useState<CustomRoleResponse | null>(null);
  const [editPermissions, setEditPermissions] = React.useState<string[]>([]);

  const loadData = React.useCallback(async () => {
    try {
      const data = await fetchRolesRaw();
      setRoles(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error("Impossible de charger les rôles", {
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

  const togglePerm = (list: string[], key: string) =>
    list.includes(key) ? list.filter((p) => p !== key) : [...list, key];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.roleName.trim()) return;
    try {
      const created = await createRoleApi({
        roleName: createForm.roleName.trim(),
        description: createForm.description.trim(),
        accessLevel: createForm.accessLevel,
        permissions: createForm.permissions,
      });
      setRoles((prev) => [created, ...prev]);
      setCreateOpen(false);
      setCreateForm({ roleName: "", description: "", accessLevel: "Scoped", permissions: [] });
      toast.success("Rôle créé avec succès");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const openEditPermissions = (role: CustomRoleResponse) => {
    setEditingRole(role);
    setEditPermissions([...(role.permissions || [])]);
  };

  const handleSavePermissions = async () => {
    if (!editingRole) return;
    try {
      const updated = await updateRolePermissionsApi(editingRole.id, editPermissions);
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setEditingRole(null);
      toast.success("Permissions mises à jour");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async (role: CustomRoleResponse) => {
    try {
      await deleteRoleApi(role.id);
      setRoles((prev) => prev.filter((r) => r.id !== role.id));
      toast.success("Rôle supprimé");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const filteredRoles = roles.filter((r) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || r.roleName.toLowerCase().includes(q) || (r.description || "").toLowerCase().includes(q);
    const matchesGroup = groupFilter === "all" || r.group === groupFilter;
    return matchesSearch && matchesGroup;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("rolesUi.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("rolesUi.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing} className="gap-1.5">
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            {t("shared.refresh")}
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            {t("rolesUi.createRole")}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="roles" className="space-y-4">
        <TabsList>
          <TabsTrigger value="roles">
            {t("rolesUi.tabRoles")} ({roles.length})
          </TabsTrigger>
          <TabsTrigger value="permission-sets">
            {t("rolesUi.tabPermissionSets")} ({ALL_PERMISSIONS.length})
          </TabsTrigger>
          <TabsTrigger value="access-reviews">{t("rolesUi.tabAccessReviews")}</TabsTrigger>
        </TabsList>

        <TabsContent value="roles" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
              <Input
                placeholder={t("rolesUi.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pl-8 text-xs"
              />
            </div>
            <Select value={groupFilter} onValueChange={setGroupFilter}>
              <SelectTrigger className="h-9 w-[180px] text-xs">
                <SelectValue placeholder={t("rolesUi.allGroups")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("rolesUi.allGroups")}</SelectItem>
                <SelectItem value="Governance">{t("rolesUi.groups.Governance")}</SelectItem>
                <SelectItem value="Institutional">{t("rolesUi.groups.Institutional")}</SelectItem>
                <SelectItem value="Operational">{t("rolesUi.groups.Operational")}</SelectItem>
                <SelectItem value="Custom">{t("rolesUi.groups.Custom")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex h-48 items-center justify-center gap-2 text-muted-foreground text-sm">
                  <Loader2 className="size-4 animate-spin" />
                  Chargement des rôles...
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rôle</TableHead>
                      <TableHead>Groupe</TableHead>
                      <TableHead>Permissions</TableHead>
                      <TableHead>Utilisateurs</TableHead>
                      <TableHead>Dernière revue</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRoles.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="py-10 text-center text-muted-foreground text-xs">
                          Aucun rôle trouvé pour ce centre.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredRoles.map((role) => (
                        <TableRow key={role.id}>
                          <TableCell>
                            <div className="font-semibold text-sm">{role.roleName}</div>
                            <div className="max-w-xs truncate text-muted-foreground text-xs">{role.description}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[11px]">
                              {GROUP_LABELS[role.group || "Custom"] || role.group}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {(role.permissions || []).slice(0, 3).map((p) => (
                                <Badge key={p} variant="secondary" className="font-mono text-[10px]">
                                  {p}
                                </Badge>
                              ))}
                              {(role.permissions || []).length > 3 && (
                                <Badge variant="secondary" className="text-[10px]">
                                  +{role.permissions.length - 3}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{role.users ?? 0}</TableCell>
                          <TableCell className="text-muted-foreground text-xs">{role.lastReview || "—"}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 text-xs"
                                onClick={() => openEditPermissions(role)}
                              >
                                <KeyRound className="size-3" />
                                Permissions
                              </Button>
                              {role.group !== "Governance" && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="size-7 text-destructive"
                                  onClick={() => void handleDelete(role)}
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              )}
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
        </TabsContent>

        <TabsContent value="permission-sets">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ALL_PERMISSIONS.map((perm) => {
              const count = roles.filter((r) => (r.permissions || []).includes(perm.key)).length;
              return (
                <Card key={perm.key}>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 font-mono text-xs">
                      <ShieldCheck className="size-4 text-primary" />
                      {perm.key}
                    </CardTitle>
                    <CardDescription>{perm.label}</CardDescription>
                  </CardHeader>
                  <CardContent className="text-muted-foreground text-xs">
                    Accordé à <strong className="text-foreground">{count}</strong> rôle(s)
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="access-reviews">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Journal de revue des accès</CardTitle>
              <CardDescription>Dates de dernière vérification des privilèges par rôle.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {roles.length === 0 ? (
                <div className="py-6 text-center text-muted-foreground text-xs">Aucune revue enregistrée.</div>
              ) : (
                roles.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-md border p-3 text-xs">
                    <div>
                      <div className="font-medium text-sm">{r.roleName}</div>
                      <div className="text-muted-foreground">
                        Propriétaire : {r.owner || "Direction"} | {r.permissions?.length || 0} permission(s)
                      </div>
                    </div>
                    <Badge variant="outline">Revue : {r.lastReview || "À planifier"}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Role Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[540px]">
          <form onSubmit={(e) => void handleCreate(e)}>
            <DialogHeader>
              <DialogTitle>Créer un rôle personnalisé</DialogTitle>
              <DialogDescription>Définissez le nom du rôle et cochez ses permissions d&apos;accès.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="role-name">Nom du rôle *</Label>
                  <Input
                    id="role-name"
                    placeholder="ex: Coordinateur examens"
                    value={createForm.roleName}
                    onChange={(e) => setCreateForm((p) => ({ ...p, roleName: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="role-lvl">Niveau d&apos;accès</Label>
                  <Select
                    value={createForm.accessLevel}
                    onValueChange={(v) => setCreateForm((p) => ({ ...p, accessLevel: v }))}
                  >
                    <SelectTrigger id="role-lvl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Super Admin">Super Admin</SelectItem>
                      <SelectItem value="Academic Officer">Responsable académique</SelectItem>
                      <SelectItem value="Financial Officer">Responsable financier</SelectItem>
                      <SelectItem value="Operator">Opérateur</SelectItem>
                      <SelectItem value="Scoped">Restreint</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role-desc">Description</Label>
                <Textarea
                  id="role-desc"
                  rows={2}
                  placeholder="Périmètre et responsabilités..."
                  value={createForm.description}
                  onChange={(e) => setCreateForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div className="space-y-2 border-t pt-3">
                <Label>Permissions</Label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ALL_PERMISSIONS.map((perm) => (
                    <div key={perm.key} className="flex cursor-pointer items-start gap-2 rounded border p-2 text-xs">
                      <Checkbox
                        id={`create-perm-${perm.key}`}
                        checked={createForm.permissions.includes(perm.key)}
                        onCheckedChange={() =>
                          setCreateForm((p) => ({ ...p, permissions: togglePerm(p.permissions, perm.key) }))
                        }
                      />
                      <label htmlFor={`create-perm-${perm.key}`} className="cursor-pointer">
                        {perm.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Créer le rôle</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Permissions Modal */}
      <Dialog open={Boolean(editingRole)} onOpenChange={(open) => !open && setEditingRole(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Modifier les permissions</DialogTitle>
            <DialogDescription>
              Rôle : <strong>{editingRole?.roleName}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 py-4 sm:grid-cols-2">
            {ALL_PERMISSIONS.map((perm) => (
              <div key={perm.key} className="flex cursor-pointer items-start gap-2 rounded border p-2 text-xs">
                <Checkbox
                  id={`edit-perm-${perm.key}`}
                  checked={editPermissions.includes(perm.key)}
                  onCheckedChange={() => setEditPermissions((prev) => togglePerm(prev, perm.key))}
                />
                <label htmlFor={`edit-perm-${perm.key}`} className="cursor-pointer">
                  {perm.label}
                </label>
              </div>
            ))}
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setEditingRole(null)}>
              Annuler
            </Button>
            <Button onClick={() => void handleSavePermissions()}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
