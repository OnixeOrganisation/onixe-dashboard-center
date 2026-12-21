import { apiClient } from "@/lib/api-client";

export type CalendarEventType = "personal" | "center" | "cohort";
export type CalendarEventStatus = "Scheduled" | "In Progress" | "Completed" | "Cancelled";

export interface CalendarEventItem {
  id: string;
  tenantId: string;
  type: CalendarEventType;
  title: string;
  description?: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  cohortId?: string;
  moduleId?: string;
  location?: string;
  meetingUrl?: string;
  source: "manual" | "work_session";
  workSessionId?: string;
  status: CalendarEventStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarKpis {
  inProgress: number;
  thisWeek: number;
  thisMonth: number;
  total: number;
}

export async function fetchCalendarEvents(filters?: {
  type?: CalendarEventType;
  cohortId?: string;
}): Promise<CalendarEventItem[]> {
  const params = new URLSearchParams();
  if (filters?.type) params.set("type", filters.type);
  if (filters?.cohortId) params.set("cohortId", filters.cohortId);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await apiClient<CalendarEventItem[]>(`centre/calendar/events${qs}`);
  return res.data ?? [];
}

export async function fetchCalendarKpis(): Promise<CalendarKpis> {
  const res = await apiClient<CalendarKpis>("centre/calendar/kpis");
  return res.data ?? { inProgress: 0, thisWeek: 0, thisMonth: 0, total: 0 };
}

export async function createCalendarEventApi(payload: {
  type: CalendarEventType;
  title: string;
  description?: string;
  startAt: string;
  endAt: string;
  allDay?: boolean;
  cohortId?: string;
  location?: string;
  meetingUrl?: string;
  status?: CalendarEventStatus;
}): Promise<CalendarEventItem> {
  const res = await apiClient<CalendarEventItem>("centre/calendar/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateCalendarEventApi(
  id: string,
  payload: Partial<Omit<CalendarEventItem, "id" | "tenantId" | "createdAt" | "source">>,
): Promise<CalendarEventItem> {
  const res = await apiClient<CalendarEventItem>(`centre/calendar/events/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteCalendarEventApi(id: string): Promise<{ id: string; deleted: boolean }> {
  const res = await apiClient<{ id: string; deleted: boolean }>(`centre/calendar/events/${id}`, {
    method: "DELETE",
  });
  return res.data;
}
