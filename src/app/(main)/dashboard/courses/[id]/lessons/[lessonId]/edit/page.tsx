"use client";

import * as React from "react";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";

import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { fetchLessonById, type LessonItem, publishLessonApi, updateLessonDraftApi } from "@/lib/api/lessons.api";

const LessonEditor = dynamic(() => import("@/components/lessons/lesson-editor").then((mod) => mod.LessonEditor), {
  ssr: false,
  loading: () => (
    <div className="flex h-64 items-center justify-center">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  ),
});

export default function LessonEditorPage() {
  const params = useParams<{ id: string; lessonId: string }>();
  const moduleId = params?.id;
  const lessonId = params?.lessonId;
  const [lesson, setLesson] = React.useState<LessonItem | null>(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    if (!lessonId) return;
    setLoading(true);
    try {
      const data = await fetchLessonById(lessonId);
      setLesson(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  React.useEffect(() => {
    void load();
  }, [load]);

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
    <LessonEditor
      lesson={lesson}
      backHref={`/dashboard/courses/${moduleId}/lessons/${lesson.id}`}
      onSaveDraft={(payload) => updateLessonDraftApi(lesson.id, payload)}
      onPublish={() => publishLessonApi(lesson.id)}
      onReload={load}
    />
  );
}
