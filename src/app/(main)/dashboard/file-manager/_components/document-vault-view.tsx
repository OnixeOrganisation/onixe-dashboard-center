"use client";

import * as React from "react";

import {
  Copy,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderPlus,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/lib/i18n/i18n-context";

import { fetchCohorts } from "../../cohorts/_components/cohorts.api";
import type { CohortItem } from "../../cohorts/_components/data";
import {
  createDocumentFolderApi,
  createDocumentLinkApi,
  type DocumentEntityType,
  type DocumentFolderItem,
  type DocumentItem,
  type DocumentResourceType,
  deleteDocumentFolderApi,
  deleteDocumentItemApi,
  fetchDocumentFolders,
  fetchDocumentItems,
  getDocumentOpenUrl,
  uploadDocumentFileApi,
} from "./documents.api";

const ENTITY_LABELS: Record<DocumentEntityType, string> = {
  center: "Centre",
  specialty: "Spécialité",
  module: "Module",
  module_session: "Leçon",
  cohort: "Cohorte",
  student: "Apprenant",
  instructor: "Formateur",
  staff: "Personnel",
  internship: "Stage",
};

function getYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function DocumentVaultView() {
  const { t } = useTranslation();
  const [folders, setFolders] = React.useState<DocumentFolderItem[]>([]);
  const [items, setItems] = React.useState<DocumentItem[]>([]);
  const [cohorts, setCohorts] = React.useState<CohortItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const [selectedFolder, setSelectedFolder] = React.useState<DocumentFolderItem | null>(null);
  const [entityFilter, setEntityFilter] = React.useState<"all" | DocumentEntityType>("all");
  const [search, setSearch] = React.useState("");

  // Folder modal (Title + Subtitle + entity attachment KEPT as requested)
  const [folderOpen, setFolderOpen] = React.useState(false);
  const [folderForm, setFolderForm] = React.useState<{
    name: string;
    subtitle: string;
    entityType: DocumentEntityType;
    entityId: string;
  }>({ name: "", subtitle: "", entityType: "center", entityId: "" });

  // Unified document modal (NO tabs, NO "type de lien")
  const [resourceOpen, setResourceOpen] = React.useState(false);
  const [docMode, setDocMode] = React.useState<"file" | "link">("file");
  const [docTitle, setDocTitle] = React.useState("");
  const [docDescription, setDocDescription] = React.useState("");
  const [docUrl, setDocUrl] = React.useState("");
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      const [flds, docs, cohs] = await Promise.all([
        fetchDocumentFolders({ entityType: entityFilter === "all" ? undefined : entityFilter }),
        fetchDocumentItems({
          folderId: selectedFolder?.id,
          entityType: !selectedFolder && entityFilter !== "all" ? entityFilter : undefined,
          q: search.trim() || undefined,
        }),
        fetchCohorts().catch(() => []),
      ]);
      setFolders(Array.isArray(flds) ? flds : []);
      setItems(Array.isArray(docs) ? docs : []);
      setCohorts(Array.isArray(cohs) ? cohs : []);
    } catch (err) {
      toast.error("Impossible de charger les documents", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  }, [entityFilter, selectedFolder, search]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderForm.name.trim()) return;
    try {
      await createDocumentFolderApi({
        name: folderForm.name.trim(),
        subtitle: folderForm.subtitle.trim() || undefined,
        entityType: folderForm.entityType,
        entityId: folderForm.entityId || undefined,
      });
      setFolderOpen(false);
      setFolderForm({ name: "", subtitle: "", entityType: "center", entityId: "" });
      toast.success("Dossier créé");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteFolder = async (id: string) => {
    try {
      await deleteDocumentFolderApi(id);
      if (selectedFolder?.id === id) setSelectedFolder(null);
      toast.success("Dossier supprimé");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const resetDocModal = () => {
    setDocMode("file");
    setDocTitle("");
    setDocDescription("");
    setDocUrl("");
    setPreviewUrl(null);
    setSelectedFile(null);
  };

  const handleSubmitDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) {
      toast.error("Le titre est obligatoire.");
      return;
    }
    try {
      if (docMode === "file") {
        if (!selectedFile) {
          toast.error("Veuillez téléverser un fichier.");
          return;
        }
        const fd = new FormData();
        fd.append("file", selectedFile);
        fd.append("title", docTitle.trim());
        if (docDescription.trim()) fd.append("description", docDescription.trim());
        if (selectedFolder) {
          fd.append("folderId", selectedFolder.id);
          fd.append("entityType", selectedFolder.entityType);
          if (selectedFolder.entityId) fd.append("entityId", selectedFolder.entityId);
        } else if (entityFilter !== "all") {
          fd.append("entityType", entityFilter);
        }
        await uploadDocumentFileApi(fd);
        toast.success("Fichier téléversé");
      } else {
        if (!docUrl.trim()) {
          toast.error("Veuillez saisir une URL valide.");
          return;
        }
        await createDocumentLinkApi({
          folderId: selectedFolder?.id,
          title: docTitle.trim(),
          description: docDescription.trim() || undefined,
          url: docUrl.trim(),
          entityType: selectedFolder?.entityType || (entityFilter !== "all" ? entityFilter : "center"),
          entityId: selectedFolder?.entityId,
        });
        toast.success("Lien ajouté");
      }
      setResourceOpen(false);
      resetDocModal();
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      await deleteDocumentItemApi(id);
      toast.success("Document supprimé");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const renderIcon = (type: DocumentResourceType) => {
    if (type === "youtube") return <Video className="size-5 text-red-500" />;
    if (type === "google_sheet") return <FileSpreadsheet className="size-5 text-emerald-500" />;
    if (type === "external_link") return <Link2 className="size-5 text-sky-500" />;
    return <FileText className="size-5 text-primary" />;
  };

  const embedUrl = previewUrl ? getYouTubeEmbedUrl(previewUrl) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("vaultUi.title")}</h1>
          <p className="text-muted-foreground text-sm">
            Organisez vos dossiers, fichiers et liens pédagogiques en un seul espace.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void loadData()} className="gap-1.5">
            <RefreshCw className="size-3.5" />
            {t("shared.refresh")}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setFolderOpen(true)} className="gap-1.5">
            <FolderPlus className="size-4" />
            {t("vaultUi.newFolder")}
          </Button>
          <Button
            size="sm"
            onClick={() => {
              resetDocModal();
              setResourceOpen(true);
            }}
            className="gap-1.5"
          >
            <Upload className="size-4" />
            {t("vaultUi.addResource")}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-sm">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder={t("vaultUi.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-8 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedFolder && (
            <Button variant="secondary" size="sm" onClick={() => setSelectedFolder(null)} className="text-xs">
              {t("vaultUi.allFolders")}
            </Button>
          )}
          <Select value={entityFilter} onValueChange={(v) => setEntityFilter(v as "all" | DocumentEntityType)}>
            <SelectTrigger className="h-9 w-[190px] min-w-0 text-xs">
              <SelectValue placeholder={t("vaultUi.allEntities")} className="truncate" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("vaultUi.allEntities")}</SelectItem>
              {Object.entries(ENTITY_LABELS).map(([k, label]) => (
                <SelectItem key={k} value={k}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Folders Cards */}
      <div className="space-y-3">
        <h2 className="font-semibold text-base">
          {t("vaultUi.foldersTitle")} ({folders.length})
          {selectedFolder ? ` — ${t("vaultUi.openedLabel")} : ${selectedFolder.name}` : ""}
        </h2>
        {isLoading ? (
          <div className="flex h-24 items-center justify-center gap-2 text-muted-foreground text-xs">
            <Loader2 className="size-4 animate-spin" />
            Chargement des dossiers...
          </div>
        ) : folders.length === 0 ? (
          <div className="rounded-lg border border-dashed py-8 text-center text-muted-foreground text-xs">
            Aucun dossier pour cette sélection.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {folders.map((folder) => {
              const active = selectedFolder?.id === folder.id;
              return (
                <Card
                  key={folder.id}
                  className={`transition-colors ${active ? "border-primary bg-primary/5" : "hover:bg-muted/20"}`}
                >
                  <CardHeader className="flex flex-row items-start justify-between gap-2 p-4">
                    <button
                      type="button"
                      onClick={() => setSelectedFolder(active ? null : folder)}
                      className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                    >
                      <Folder className="mt-0.5 size-5 shrink-0 text-amber-500" />
                      <div className="min-w-0 space-y-1">
                        <CardTitle className="truncate text-sm">{folder.name}</CardTitle>
                        {folder.subtitle && (
                          <CardDescription className="line-clamp-1 text-xs">{folder.subtitle}</CardDescription>
                        )}
                        <div className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                          <Badge variant="outline" className="text-[10px]">
                            {ENTITY_LABELS[folder.entityType]}
                          </Badge>
                          <span>{folder.itemCount ?? 0} document(s)</span>
                        </div>
                      </div>
                    </button>
                    {!folder.isSystem && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7 text-destructive"
                        onClick={() => void handleDeleteFolder(folder.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Documents Cards */}
      <div className="space-y-3">
        <h2 className="font-semibold text-base">
          {t("vaultUi.resourcesTitle")} ({items.length})
        </h2>
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed py-10 text-center text-muted-foreground text-xs">
            {t("vaultUi.emptyResources")}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const openUrl = getDocumentOpenUrl(item);
              return (
                <Card key={item.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40">
                        {renderIcon(item.resourceType)}
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {ENTITY_LABELS[item.entityType]}
                      </Badge>
                    </div>
                    <CardTitle className="mt-2 line-clamp-1 text-sm">{item.title}</CardTitle>
                    {item.description && (
                      <CardDescription className="line-clamp-2 text-xs">{item.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="flex items-center justify-between gap-2 border-t pt-3">
                    <Button asChild size="sm" variant="outline" className="h-7 gap-1 text-xs">
                      <a href={openUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="size-3" />
                        {t("shared.open")}
                      </a>
                    </Button>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        onClick={() => {
                          void navigator.clipboard?.writeText(openUrl);
                          toast.success(t("vaultUi.copyLink"));
                        }}
                      >
                        <Copy className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7 text-destructive"
                        onClick={() => void handleDeleteItem(item.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Folder Modal (Title + Subtitle + entity attachment KEPT) */}
      <Dialog open={folderOpen} onOpenChange={setFolderOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[500px]">
          <form onSubmit={(e) => void handleCreateFolder(e)}>
            <DialogHeader>
              <DialogTitle>Créer un dossier</DialogTitle>
              <DialogDescription>Ajoutez un titre, un sous-titre et rattachez le dossier si besoin.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="fld-name">Titre du dossier *</Label>
                <Input
                  id="fld-name"
                  placeholder="ex: Supports pédagogiques S1"
                  value={folderForm.name}
                  onChange={(e) => setFolderForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fld-sub">Sous-titre</Label>
                <Input
                  id="fld-sub"
                  placeholder="Courte description du contenu du dossier"
                  value={folderForm.subtitle}
                  onChange={(e) => setFolderForm((p) => ({ ...p, subtitle: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5 border-t pt-3">
                <Label htmlFor="fld-type">Type d&apos;entité</Label>
                <Select
                  value={folderForm.entityType}
                  onValueChange={(v) =>
                    setFolderForm((p) => ({ ...p, entityType: v as DocumentEntityType, entityId: "" }))
                  }
                >
                  <SelectTrigger id="fld-type" className="w-full min-w-0">
                    <SelectValue className="truncate" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ENTITY_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {folderForm.entityType === "cohort" && (
                <div className="space-y-1.5">
                  <Label htmlFor="fld-coh">Cohorte liée</Label>
                  <Select
                    value={folderForm.entityId}
                    onValueChange={(v) => setFolderForm((p) => ({ ...p, entityId: v }))}
                  >
                    <SelectTrigger id="fld-coh" className="w-full min-w-0">
                      <SelectValue placeholder="Sélectionner une cohorte" className="truncate" />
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
              )}
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setFolderOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">Créer le dossier</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Unified Add Document Modal (NO tabs, NO link type) */}
      <Dialog open={resourceOpen} onOpenChange={setResourceOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[540px]">
          <form onSubmit={(e) => void handleSubmitDocument(e)}>
            <DialogHeader>
              <DialogTitle>Ajouter un document</DialogTitle>
              <DialogDescription>
                Choisissez un fichier à téléverser ou un lien à partager avec aperçu.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="doc-mode">Format du document *</Label>
                <Select value={docMode} onValueChange={(v) => setDocMode(v as "file" | "link")}>
                  <SelectTrigger id="doc-mode" className="w-full min-w-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="file">Fichier</SelectItem>
                    <SelectItem value="link">Lien</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-title">Titre *</Label>
                <Input
                  id="doc-title"
                  placeholder="ex: Support de cours Chapitre 1"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-desc">Description</Label>
                <Textarea
                  id="doc-desc"
                  rows={2}
                  placeholder="Description facultative du document..."
                  value={docDescription}
                  onChange={(e) => setDocDescription(e.target.value)}
                />
              </div>

              {docMode === "file" ? (
                <div className="space-y-1.5">
                  <Label>Fichier *</Label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp,.zip"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dropped = e.dataTransfer.files?.[0];
                      if (dropped) setSelectedFile(dropped);
                    }}
                    className="flex w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed bg-muted/20 p-6 text-center transition-colors hover:bg-muted/40"
                  >
                    <Upload className="size-5 text-muted-foreground" />
                    <span className="text-foreground text-xs font-medium">Téléverser le fichier</span>
                    <span className="text-muted-foreground text-[11px]">
                      PDF, DOC, DOCX, XLS, XLSX, CSV, PNG, JPG, ZIP
                    </span>
                  </button>
                  {selectedFile && (
                    <div className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2 text-xs">
                      <span className="truncate font-medium">
                        {selectedFile.name} ({Math.max(1, Math.round(selectedFile.size / 1024))} Ko)
                      </span>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-6"
                        onClick={() => setSelectedFile(null)}
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="doc-url">URL *</Label>
                  <div className="flex gap-2">
                    <Input
                      id="doc-url"
                      type="url"
                      placeholder="https://..."
                      value={docUrl}
                      onChange={(e) => setDocUrl(e.target.value)}
                      required
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="shrink-0 gap-1"
                      onClick={() => setPreviewUrl(docUrl.trim() || null)}
                    >
                      <Eye className="size-3.5" />
                      Prévisualiser
                    </Button>
                  </div>
                  {previewUrl && (
                    <div className="overflow-hidden rounded-md border bg-muted/20 p-2">
                      {embedUrl ? (
                        <iframe
                          src={embedUrl}
                          title="Prévisualisation"
                          className="h-44 w-full rounded"
                          allowFullScreen
                        />
                      ) : (
                        <a
                          href={previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 p-2 text-primary text-xs hover:underline"
                        >
                          <ExternalLink className="size-3.5 shrink-0" />
                          <span className="truncate">{previewUrl}</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setResourceOpen(false)}>
                Annuler
              </Button>
              <Button type="submit">{docMode === "file" ? "Téléverser" : "Enregistrer"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
