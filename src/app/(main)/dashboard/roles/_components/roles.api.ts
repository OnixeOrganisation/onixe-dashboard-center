import { apiClient } from "@/lib/api-client";

import type { Role } from "./roles-table/data";

export interface CustomRoleResponse {
  id: string;
  code?: string;
  roleName: string;
  description: string;
  permissions: string[];
  group?: string;
  accessLevel?: string;
  users?: number;
  lastReview?: string;
  owner?: string;
  status?: "Active" | "Needs review";
}

export async function fetchRolesRaw(): Promise<CustomRoleResponse[]> {
  const res = await apiClient<CustomRoleResponse[]>("centre/roles");
  return res.data ?? [];
}

export async function fetchRoles(): Promise<Role[]> {
  const raw = await fetchRolesRaw();
  return raw.map((r) => ({
    role: r.roleName,
    group: r.group || "Custom",
    accessLevel: r.accessLevel || "Scoped",
    users: r.users || 0,
    permissionSets: r.permissions.map((p) => p.replace("MANAGE_", "").replace("VIEW_", "")),
    lastReview: r.lastReview || "",
    owner: r.owner || "Direction",
    status: r.status || "Active",
  }));
}

export async function createRoleApi(data: {
  roleName: string;
  description: string;
  permissions: string[];
  accessLevel?: string;
}): Promise<CustomRoleResponse> {
  const res = await apiClient<CustomRoleResponse>("centre/roles", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function updateRolePermissionsApi(id: string, permissions: string[]): Promise<CustomRoleResponse> {
  const res = await apiClient<CustomRoleResponse>(`centre/roles/${id}/permissions`, {
    method: "PUT",
    body: JSON.stringify({ permissions }),
  });
  return res.data;
}

export async function deleteRoleApi(id: string): Promise<{ id: string; deleted: boolean }> {
  const res = await apiClient<{ id: string; deleted: boolean }>(`centre/roles/${id}`, {
    method: "DELETE",
  });
  return res.data;
}
