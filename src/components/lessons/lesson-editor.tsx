"use client";

import * as React from "react";

import "@blocknote/core/fonts/inter.css";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import { useCreateBlockNote } from "@blocknote/react";
import { ArrowLeft, CheckCircle2, Eye, Loader2, RefreshCw, Save, Send } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { LessonItem } from "@/lib/api/lessons.api";

import { LessonViewer } from "./lesson-viewer";

interface LessonEditorProps {
  lesson: LessonItem;
  backHref: string;
  onSaveDraft: (payload: {
    title: string;
    description: string;
    draftContent: unknown;
    revision: number;
  }) => Promise<LessonItem>;
  onPublish: () => Promise<LessonItem>;
  onReload: () => Promise<void>;
}

const STATUS_LABELS: Record<LessonItem["status"], string> = {
  DRAFT: "Brouillon",
  PUBLISHED: "Publiée",
  ARCHIVED: "Archivée",
};

export function LessonEditor({ lesson, backHref, onSaveDraft, onPublish, onReload }: LessonEditorProps) {
  const [title, setTitle] = React.useState(lesson.title);
  const [description, setDescription] = React.useState(lesson.description ?? "");
  const [revision, setRevision] = React.useState(lesson.revision);
  const [status, setStatus] = React.useState(lesson.status);
  const [previewMode, setPreviewMode] = React.useState(false);
  const [saveState, setSaveState] = React.useState<"saved" | "saving" | "dirty" | "conflict">("saved");
  const [isPublishing, setIsPublishing] = React.useState(false);

  const initialBlocks =
    Array.isArray(lesson.draftContent) && lesson.draftContent.length > 0 ? (lesson.draftContent as any[]) : undefined;

  const editor = useCreateBlockNote({
    initialContent: initialBlocks,
  });

  const handleSave = React.useCallback(async () => {
    setSaveState("saving");
    try {
      const updated = await onSaveDraft({
        title: title.trim() || lesson.title,
        description: description.trim(),
        draftContent: editor.document,
        revision,
      });
      setRevision(updated.revision);
      setStatus(updated.status);
      setSaveState("saved");
      toast.success("Brouillon enregistré");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("409") || msg.toLowerCase().includes("conflict")) {
        setSaveState("conflict");
        toast.error("Conflit de révision détecté", {
          description: "Un autre formateur a modifié cette leçon. Rechargez la page avant de sauvegarder.",
        });
      } else {
        setSaveState("dirty");
        toast.error("Échec de l'enregistrement", { description: msg });
      }
    }
  }, [description, editor, lesson.title, onSaveDraft, revision, title]);

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      await handleSave();
      const updated = await onPublish();
      setRevision(updated.revision);
      setStatus(updated.status);
      toast.success("Leçon publiée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col overflow-hidden rounded-lg border bg-background">
      {/* Top Action Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <a href={backHref}>
              <ArrowLeft className="size-4" />
              Retour
            </a>
          </Button>
          <span className="truncate font-semibold text-sm">{title || lesson.title}</span>
          <Badge variant={status === "PUBLISHED" ? "default" : "secondary"}>{STATUS_LABELS[status]}</Badge>
          <span className="text-muted-foreground text-xs">
            {saveState === "saving"
              ? "Enregistrement..."
              : saveState === "saved"
                ? `Enregistré (rev. ${revision})`
                : saveState === "conflict"
                  ? "Conflit de version"
                  : "Modifications non enregistrées"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {saveState === "conflict" && (
            <Button variant="destructive" size="sm" onClick={() => void onReload()} className="gap-1.5">
              <RefreshCw className="size-3.5" />
              Recharger
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setPreviewMode((p) => !p)} className="gap-1.5">
            <Eye className="size-3.5" />
            {previewMode ? "Éditer" : "Aperçu"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => void handleSave()} className="gap-1.5">
            {saveState === "saving" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            Enregistrer
          </Button>
          <Button size="sm" onClick={() => void handlePublish()} disabled={isPublishing} className="gap-1.5">
            {isPublishing ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
            Publier
          </Button>
        </div>
      </header>

      {/* 2-Zone Layout: Central Document + Right Properties Panel (NO left sidebar) */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[1fr_300px]">
        <main className="min-w-0 overflow-y-auto p-6">
          {previewMode ? (
            <LessonViewer title={title} description={description} content={editor.document} />
          ) : (
            <div className="mx-auto max-w-3xl space-y-4">
              <Input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setSaveState("dirty");
                }}
                placeholder="Titre de la leçon"
                className="border-none px-0 font-bold text-2xl shadow-none focus-visible:ring-0"
              />
              <div className="min-h-[420px] rounded-md border bg-background p-2">
                <BlockNoteView
                  editor={editor}
                  onChange={() => {
                    if (saveState === "saved") setSaveState("dirty");
                  }}
                />
              </div>
            </div>
          )}
        </main>

        {/* Right Properties Panel */}
        <aside className="space-y-4 border-t bg-muted/20 p-4 lg:border-t-0 lg:border-l">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Propriétés de la leçon</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="space-y-1">
                <Label htmlFor="ed-desc" className="text-xs">
                  Objectif pédagogique
                </Label>
                <Textarea
                  id="ed-desc"
                  rows={4}
                  placeholder="Résumé court ou objectifs visés..."
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setSaveState("dirty");
                  }}
                  className="text-xs"
                />
              </div>
              <div className="flex items-center justify-between border-t pt-2">
                <span className="text-muted-foreground">Révision</span>
                <span className="font-mono font-medium">#{revision}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Publication</span>
                <span className="inline-flex items-center gap-1">
                  {status === "PUBLISHED" && <CheckCircle2 className="size-3.5 text-emerald-500" />}
                  {STATUS_LABELS[status]}
                </span>
              </div>
              <p className="border-t pt-2 text-[11px] text-muted-foreground leading-relaxed">
                Astuce : tapez <kbd className="rounded border bg-background px-1">/</kbd> dans la zone centrale pour
                insérer un titre, une liste, une image, une vidéo, un tableau ou un bloc de code.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
