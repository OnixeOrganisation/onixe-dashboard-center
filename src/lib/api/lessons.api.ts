import { apiClient } from "@/lib/api-client";

export type LessonStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface LessonItem {
  id: string;
  tenantId: string;
  moduleId: string;
  order: number;
  title: string;
  description?: string;
  draftContent: unknown | null;
  publishedContent: unknown | null;
  revision: number;
  status: LessonStatus;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function fetchLessonsByModule(moduleId: string): Promise<LessonItem[]> {
  const res = await apiClient<LessonItem[]>(`centre/modules/${encodeURIComponent(moduleId)}/lessons`);
  return res.data ?? [];
}

export async function fetchLessonById(id: string): Promise<LessonItem> {
  const res = await apiClient<LessonItem>(`centre/lessons/${encodeURIComponent(id)}`);
  return res.data;
}

export async function createLessonApi(payload: {
  moduleId: string;
  title: string;
  description?: string;
}): Promise<LessonItem> {
  const res = await apiClient<LessonItem>("centre/lessons", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateLessonDraftApi(
  id: string,
  payload: { title?: string; description?: string; draftContent?: unknown; revision?: number },
): Promise<LessonItem> {
  const res = await apiClient<LessonItem>(`centre/lessons/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function publishLessonApi(id: string): Promise<LessonItem> {
  const res = await apiClient<LessonItem>(`centre/lessons/${encodeURIComponent(id)}/publish`, {
    method: "POST",
  });
  return res.data;
}

export async function duplicateLessonApi(id: string): Promise<LessonItem> {
  const res = await apiClient<LessonItem>(`centre/lessons/${encodeURIComponent(id)}/duplicate`, {
    method: "POST",
  });
  return res.data;
}

export async function archiveLessonApi(id: string): Promise<LessonItem> {
  const res = await apiClient<LessonItem>(`centre/lessons/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return res.data;
}
