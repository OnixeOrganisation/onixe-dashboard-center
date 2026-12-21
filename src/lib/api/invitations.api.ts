import { apiClient } from "@/lib/api-client";

export interface InvitationItem {
  id: string;
  tenantId: string;
  token: string;
  kind: "student" | "staff";
  email?: string;
  recipientName?: string;
  studentId?: string;
  cohortId?: string;
  cohortName?: string;
  staffId?: string;
  roleId?: string;
  roleName?: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  expiresAt: string;
  createdAt: string;
}

export async function createStudentInvitationApi(payload: {
  studentId: string;
  cohortId: string;
  cohortName?: string;
  email?: string;
  recipientName?: string;
}): Promise<InvitationItem> {
  const res = await apiClient<InvitationItem>("centre/invitations/student", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function createStaffInvitationApi(payload: {
  staffId: string;
  roleId?: string;
  roleName?: string;
  email?: string;
  recipientName?: string;
}): Promise<InvitationItem> {
  const res = await apiClient<InvitationItem>("centre/invitations/staff", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export function buildInviteUrl(kind: "student" | "staff", token: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  return `${origin}/invite/${kind}/${token}`;
}
