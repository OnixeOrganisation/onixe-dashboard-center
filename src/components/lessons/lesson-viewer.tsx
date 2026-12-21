"use client";

import "@blocknote/core/fonts/inter.css";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import { useCreateBlockNote } from "@blocknote/react";

interface LessonViewerProps {
  title: string;
  description?: string;
  content: unknown;
}

export function LessonViewer({ title, description, content }: LessonViewerProps) {
  const initialBlocks = Array.isArray(content) && content.length > 0 ? (content as any[]) : undefined;
  const editor = useCreateBlockNote({ initialContent: initialBlocks });

  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <div className="space-y-1 border-b pb-4">
        <h1 className="font-bold text-3xl tracking-tight">{title}</h1>
        {description && <p className="text-muted-foreground text-sm">{description}</p>}
      </div>
      <div className="rounded-md border bg-background p-3">
        <BlockNoteView editor={editor} editable={false} />
      </div>
    </article>
  );
}
