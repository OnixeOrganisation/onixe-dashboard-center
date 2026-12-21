"use client";

import * as React from "react";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { Archive, ArrowLeft, Copy, Edit3, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { LessonViewer } from "@/components/lessons/lesson-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { archiveLessonApi, duplicateLessonApi, fetchLessonById, type LessonItem } from "@/lib/api/lessons.api";

export default function LessonDetailPage() {
  const params = useParams<{ id: string; lessonId: string }>();
  const router = useRouter();
  const moduleId = params?.id;
  const lessonId = params?.lessonId;

  const [lesson, setLesson] = React.useState<LessonItem | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!lessonId) return;
    fetchLessonById(lessonId)
      .then(setLesson)
      .catch((err) => toast.error(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, [lessonId]);

  const handleDuplicate = async () => {
    if (!lesson) return;
    try {
      const copy = await duplicateLessonApi(lesson.id);
      toast.success("Leçon dupliquée");
      router.push(`/dashboard/courses/${moduleId}/lessons/${copy.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleArchive = async () => {
    if (!lesson) return;
    try {
      await archiveLessonApi(lesson.id);
      toast.success("Leçon archivée");
      router.push(`/dashboard/courses/${moduleId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!lesson) {
    return <div className="py-12 text-center text-muted-foreground text-sm">Leçon introuvable.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href={`/dashboard/courses/${moduleId}`}
            className="inline-flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Retour au module
          </Link>
          <div className="flex items-center gap-2">
            <Badge variant={lesson.status === "PUBLISHED" ? "default" : "secondary"}>{lesson.status}</Badge>
            <span className="text-muted-foreground text-xs">Révision #{lesson.revision}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void handleDuplicate()} className="gap-1.5">
            <Copy className="size-3.5" />
            Dupliquer
          </Button>
          <Button variant="outline" size="sm" onClick={() => void handleArchive()} className="gap-1.5 text-destructive">
            <Archive className="size-3.5" />
            Archiver
          </Button>
          <Button asChild size="sm" className="gap-1.5">
            <Link href={`/dashboard/courses/${moduleId}/lessons/${lesson.id}/edit`}>
              <Edit3 className="size-4" />
              Ouvrir l&apos;éditeur
            </Link>
          </Button>
        </div>
      </div>

      <LessonViewer
        title={lesson.title}
        description={lesson.description}
        content={lesson.publishedContent ?? lesson.draftContent}
      />
    </div>
  );
}
