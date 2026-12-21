import { apiClient } from "@/lib/api-client";

import type { ParentItem } from "./data";

export async function fetchParents(): Promise<ParentItem[]> {
  const res = await apiClient<ParentItem[]>("centre/parents");
  return res.data ?? [];
}

export async function registerParentApi(data: {
  name: string;
  email: string;
  phone?: string;
  relationshipType?: ParentItem["relationshipType"];
  avatar?: string;
}): Promise<ParentItem> {
  const res = await apiClient<ParentItem>("centre/parents", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function deleteParentApi(id: string): Promise<{ id: string; deleted: boolean }> {
  const res = await apiClient<{ id: string; deleted: boolean }>(`centre/parents/${id}`, {
    method: "DELETE",
  });
  return res.data;
}

export async function linkStudentsToParentApi(parentId: string, studentIds: string[]): Promise<ParentItem> {
  const res = await apiClient<ParentItem>(`centre/parents/${parentId}/link-students`, {
    method: "POST",
    body: JSON.stringify({ studentIds }),
  });
  return res.data;
}

export const linkStudentApi = linkStudentsToParentApi;

export async function unlinkStudentFromParentApi(parentId: string, studentId: string): Promise<ParentItem> {
  const res = await apiClient<ParentItem>(`centre/parents/${parentId}/unlink-student/${studentId}`, {
    method: "DELETE",
  });
  return res.data;
}
