import { apiClient } from "@/lib/api-client";

import type { InternshipItem } from "./data";

export interface PartnerCompanyItem {
  id: string;
  tenantId: string;
  name: string;
  address?: string;
  specialtyIds?: string[];
  contact?: string;
  createdAt: string;
}

export interface CreateInternshipPayload {
  studentId?: string;
  studentName: string;
  studentMatricule?: string;
  cohort?: string;
  type?: InternshipItem["type"];
  companyId?: string;
  companyName?: string;
  companyAddress?: string;
  companyTutor?: string;
  supervisorInstructorId?: string;
  academicSupervisor?: string;
  pfeTopic?: string;
  startDate?: string;
  endDate?: string;
  status?: InternshipItem["status"];
}

export async function fetchPartnerCompanies(q?: string): Promise<PartnerCompanyItem[]> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : "";
  const res = await apiClient<PartnerCompanyItem[]>(`centre/internships/companies${qs}`);
  return res.data ?? [];
}

export async function createPartnerCompanyApi(payload: {
  name: string;
  address?: string;
  specialtyIds?: string[];
  contact?: string;
}): Promise<PartnerCompanyItem> {
  const res = await apiClient<PartnerCompanyItem>("centre/internships/companies", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deletePartnerCompanyApi(id: string): Promise<{ id: string; deleted: boolean }> {
  const res = await apiClient<{ id: string; deleted: boolean }>(`centre/internships/companies/${id}`, {
    method: "DELETE",
  });
  return res.data;
}

export async function fetchInternships(q?: string): Promise<InternshipItem[]> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : "";
  const response = await apiClient<InternshipItem[]>(`centre/internships${qs}`);
  return response.data ?? [];
}

export async function createInternshipApi(payload: CreateInternshipPayload): Promise<InternshipItem> {
  const response = await apiClient<InternshipItem>("centre/internships", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function deleteInternshipApi(id: string): Promise<{ id: string; deleted: boolean }> {
  const res = await apiClient<{ id: string; deleted: boolean }>(`centre/internships/${id}`, {
    method: "DELETE",
  });
  return res.data;
}

export async function scheduleDefenseApi(
  id: string,
  payload: { defenseDate: string; defenseRoom?: string },
): Promise<InternshipItem> {
  const response = await apiClient<InternshipItem>(`centre/internships/${id}/defense-schedule`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function updateInternshipStatusApi(
  id: string,
  status: InternshipItem["status"],
  juryScore?: number,
): Promise<InternshipItem> {
  const response = await apiClient<InternshipItem>(`centre/internships/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, juryScore }),
  });
  return response.data;
}
