import { apiClient } from "@/lib/api-client";

export type DocumentEntityType =
  | "center"
  | "specialty"
  | "module"
  | "module_session"
  | "cohort"
  | "student"
  | "instructor"
  | "staff"
  | "internship";

export type DocumentResourceType = "file" | "youtube" | "google_sheet" | "external_link";

export interface DocumentFolderItem {
  id: string;
  tenantId: string;
  name: string;
  subtitle?: string;
  parentId?: string | null;
  entityType: DocumentEntityType;
  entityId?: string;
  isSystem?: boolean;
  itemCount?: number;
  createdAt: string;
}

export interface DocumentItem {
  id: string;
  tenantId: string;
  folderId: string;
  title: string;
  description?: string;
  resourceType: DocumentResourceType;
  url: string;
  mimeType?: string;
  sizeBytes?: number;
  originalName?: string;
  entityType: DocumentEntityType;
  entityId?: string;
  uploadedBy?: string;
  createdAt: string;
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005").replace(/\/$/, "");

export function getDocumentOpenUrl(item: DocumentItem): string {
  if (item.resourceType === "file" && item.url.startsWith("/")) {
    return `${API_BASE}${item.url}`;
  }
  return item.url;
}

export async function fetchDocumentFolders(filters?: {
  entityType?: DocumentEntityType;
  entityId?: string;
}): Promise<DocumentFolderItem[]> {
  const params = new URLSearchParams();
  if (filters?.entityType) params.set("entityType", filters.entityType);
  if (filters?.entityId) params.set("entityId", filters.entityId);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await apiClient<DocumentFolderItem[]>(`centre/documents/folders${qs}`);
  return res.data ?? [];
}

export async function createDocumentFolderApi(payload: {
  name: string;
  subtitle?: string;
  parentId?: string | null;
  entityType?: DocumentEntityType;
  entityId?: string;
}): Promise<DocumentFolderItem> {
  const res = await apiClient<DocumentFolderItem>("centre/documents/folders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteDocumentFolderApi(id: string): Promise<{ id: string; deleted: boolean }> {
  const res = await apiClient<{ id: string; deleted: boolean }>(`centre/documents/folders/${id}`, {
    method: "DELETE",
  });
  return res.data;
}

export async function fetchDocumentItems(filters?: {
  folderId?: string;
  entityType?: DocumentEntityType;
  entityId?: string;
  resourceType?: DocumentResourceType;
  q?: string;
}): Promise<DocumentItem[]> {
  const params = new URLSearchParams();
  if (filters?.folderId) params.set("folderId", filters.folderId);
  if (filters?.entityType) params.set("entityType", filters.entityType);
  if (filters?.entityId) params.set("entityId", filters.entityId);
  if (filters?.resourceType) params.set("resourceType", filters.resourceType);
  if (filters?.q) params.set("q", filters.q);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await apiClient<DocumentItem[]>(`centre/documents/items${qs}`);
  return res.data ?? [];
}

export async function uploadDocumentFileApi(formData: FormData): Promise<DocumentItem> {
  const res = await apiClient<DocumentItem>("centre/documents/items/upload", {
    method: "POST",
    body: formData,
  });
  return res.data;
}

export async function createDocumentLinkApi(payload: {
  folderId?: string;
  title: string;
  description?: string;
  url: string;
  resourceType?: DocumentResourceType;
  entityType?: DocumentEntityType;
  entityId?: string;
}): Promise<DocumentItem> {
  const res = await apiClient<DocumentItem>("centre/documents/items/link", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteDocumentItemApi(id: string): Promise<{ id: string; deleted: boolean }> {
  const res = await apiClient<{ id: string; deleted: boolean }>(`centre/documents/items/${id}`, {
    method: "DELETE",
  });
  return res.data;
}
