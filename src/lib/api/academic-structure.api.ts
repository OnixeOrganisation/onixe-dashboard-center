import { apiClient } from "@/lib/api-client";

export type DiplomaType = string;
export type WorkSessionTargetType = "cohort" | "module";
export type WorkSessionDeliveryMode = "in_person" | "online";
export type ExerciseType = "Practice" | "Quiz" | "Deliverable";

export interface DiplomaItem {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  description?: string;
  durationMonths: number;
  status: "Active" | "Archived";
  createdAt: string;
}

export interface FiliereItem {
  id: string;
  tenantId: string;
  departmentId: string;
  headOfFiliereId?: string;
  headOfFiliereName?: string;
  headOfFiliereEmail?: string;
  code: string;
  name: string;
  nameEn?: string;
  description?: string;
  status: "Active" | "Archived";
  createdAt: string;
}

export interface ProjectItem {
  id: string;
  tenantId: string;
  specialtyId: string;
  title: string;
  description?: string;
  createdAt: string;
}

export interface SpecialtyItem {
  id: string;
  tenantId: string;
  departmentId: string;
  filiereId: string;
  code: string;
  name: string;
  nameEn?: string;
  diplomaType: DiplomaType;
  projectId?: string;
  project?: ProjectItem;
  responsibleInstructorId?: string;
  responsibleInstructorName?: string;
  responsibleInstructorEmail?: string;
  durationMonths: number;
  status: "Active" | "Archived";
  createdAt: string;
}

export interface SubProjectItem {
  id: string;
  tenantId: string;
  moduleId: string;
  title: string;
  description?: string;
  createdAt: string;
}

export interface StructuredModuleItem {
  id: string;
  tenantId: string;
  specialtyId: string;
  filiereId: string;
  departmentId: string;
  diplomaType: DiplomaType;
  order: number;
  code: string;
  title: string;
  description?: string;
  totalHours: number;
  coefficient: number;
  subProjectId?: string;
  subProject?: SubProjectItem;
  responsibleInstructorId?: string;
  responsibleInstructorName?: string;
  responsibleInstructorEmail?: string;
  instructorIds: string[];
  status: "Published" | "Draft" | "Archived";
  createdAt: string;
}

export interface ExerciseItem {
  id: string;
  tenantId: string;
  moduleSessionId: string;
  title: string;
  instructions: string;
  type: ExerciseType;
  order: number;
  createdAt: string;
}

export interface ModuleSessionItem {
  id: string;
  tenantId: string;
  moduleId: string;
  order: number;
  title: string;
  description?: string;
  durationHours: number;
  exerciseIds: string[];
  exercises?: ExerciseItem[];
  createdAt: string;
}

export interface WorkSessionItem {
  id: string;
  tenantId: string;
  targetType: WorkSessionTargetType;
  cohortId?: string;
  moduleId?: string;
  instructorId?: string;
  date: string;
  startTime: string;
  endTime: string;
  deliveryMode: WorkSessionDeliveryMode;
  roomId?: string;
  meetingUrl?: string;
  topic?: string;
  status: "Scheduled" | "In Progress" | "Completed" | "Cancelled";
  createdAt: string;
}

export async function fetchDiplomas(): Promise<DiplomaItem[]> {
  const res = await apiClient<DiplomaItem[]>("centre/diplomas");
  return res.data ?? [];
}

export async function createDiplomaApi(payload: {
  code: string;
  name: string;
  description?: string;
  durationMonths?: number;
}): Promise<DiplomaItem> {
  const res = await apiClient<DiplomaItem>("centre/diplomas", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function fetchFilieres(departmentId?: string): Promise<FiliereItem[]> {
  const qs = departmentId ? `?departmentId=${encodeURIComponent(departmentId)}` : "";
  const res = await apiClient<FiliereItem[]>(`centre/filieres${qs}`);
  return res.data ?? [];
}

export async function createFiliereApi(payload: {
  departmentId: string;
  code: string;
  name: string;
  nameEn?: string;
  description?: string;
  headOfFiliereId?: string;
  headOfFiliereName?: string;
  headOfFiliereEmail?: string;
}): Promise<FiliereItem> {
  const res = await apiClient<FiliereItem>("centre/filieres", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function fetchSpecialties(filters?: {
  departmentId?: string;
  filiereId?: string;
  diplomaType?: DiplomaType;
}): Promise<SpecialtyItem[]> {
  const params = new URLSearchParams();
  if (filters?.departmentId) params.set("departmentId", filters.departmentId);
  if (filters?.filiereId) params.set("filiereId", filters.filiereId);
  if (filters?.diplomaType) params.set("diplomaType", filters.diplomaType);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await apiClient<SpecialtyItem[]>(`centre/specialties${qs}`);
  return res.data ?? [];
}

export async function fetchSpecialtyById(id: string): Promise<SpecialtyItem> {
  const res = await apiClient<SpecialtyItem>(`centre/specialties/${id}`);
  return res.data;
}

export async function createSpecialtyApi(payload: {
  departmentId: string;
  filiereId: string;
  code: string;
  name: string;
  diplomaType: DiplomaType;
  durationMonths?: number;
  responsibleInstructorId?: string;
  responsibleInstructorName?: string;
  responsibleInstructorEmail?: string;
}): Promise<SpecialtyItem> {
  const res = await apiClient<SpecialtyItem>("centre/specialties", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function upsertSpecialtyProjectApi(
  specialtyId: string,
  payload: { title: string; description?: string },
): Promise<ProjectItem> {
  const res = await apiClient<ProjectItem>(`centre/specialties/${specialtyId}/project`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function assignSpecialtyResponsibleApi(
  specialtyId: string,
  payload: { responsibleInstructorId: string; name?: string; email?: string },
): Promise<SpecialtyItem> {
  const res = await apiClient<SpecialtyItem>(`centre/specialties/${specialtyId}/responsible`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function fetchStructuredModules(filters?: {
  departmentId?: string;
  filiereId?: string;
  specialtyId?: string;
  diplomaType?: DiplomaType;
}): Promise<StructuredModuleItem[]> {
  const params = new URLSearchParams();
  if (filters?.departmentId) params.set("departmentId", filters.departmentId);
  if (filters?.filiereId) params.set("filiereId", filters.filiereId);
  if (filters?.specialtyId) params.set("specialtyId", filters.specialtyId);
  if (filters?.diplomaType) params.set("diplomaType", filters.diplomaType);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await apiClient<StructuredModuleItem[]>(`centre/modules${qs}`);
  return res.data ?? [];
}

export async function fetchStructuredModuleById(id: string): Promise<StructuredModuleItem> {
  const res = await apiClient<StructuredModuleItem>(`centre/modules/${id}`);
  return res.data;
}

export async function createStructuredModuleApi(payload: {
  specialtyId: string;
  filiereId: string;
  departmentId: string;
  diplomaType: DiplomaType;
  code: string;
  title: string;
  totalHours?: number;
  coefficient?: number;
  description?: string;
  responsibleInstructorId?: string;
  responsibleInstructorName?: string;
  responsibleInstructorEmail?: string;
}): Promise<StructuredModuleItem> {
  const res = await apiClient<StructuredModuleItem>("centre/modules", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function upsertModuleSubProjectApi(
  moduleId: string,
  payload: { title: string; description?: string },
): Promise<SubProjectItem> {
  const res = await apiClient<SubProjectItem>(`centre/modules/${moduleId}/sub-project`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function assignModuleResponsibleApi(
  moduleId: string,
  payload: { responsibleInstructorId: string; name?: string; email?: string },
): Promise<StructuredModuleItem> {
  const res = await apiClient<StructuredModuleItem>(`centre/modules/${moduleId}/responsible`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function fetchModuleSessions(moduleId?: string): Promise<ModuleSessionItem[]> {
  const qs = moduleId ? `?moduleId=${encodeURIComponent(moduleId)}` : "";
  const res = await apiClient<ModuleSessionItem[]>(`centre/module-sessions${qs}`);
  return res.data ?? [];
}

export async function createModuleSessionApi(payload: {
  moduleId: string;
  title: string;
  description?: string;
  durationHours?: number;
}): Promise<ModuleSessionItem> {
  const res = await apiClient<ModuleSessionItem>("centre/module-sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function addSessionExerciseApi(
  moduleSessionId: string,
  payload: { title: string; instructions: string; type?: ExerciseType },
): Promise<ExerciseItem> {
  const res = await apiClient<ExerciseItem>(`centre/module-sessions/${moduleSessionId}/exercises`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function fetchWorkSessions(filters?: {
  targetType?: WorkSessionTargetType;
  cohortId?: string;
  moduleId?: string;
  deliveryMode?: WorkSessionDeliveryMode;
}): Promise<WorkSessionItem[]> {
  const params = new URLSearchParams();
  if (filters?.targetType) params.set("targetType", filters.targetType);
  if (filters?.cohortId) params.set("cohortId", filters.cohortId);
  if (filters?.moduleId) params.set("moduleId", filters.moduleId);
  if (filters?.deliveryMode) params.set("deliveryMode", filters.deliveryMode);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await apiClient<WorkSessionItem[]>(`centre/work-sessions${qs}`);
  return res.data ?? [];
}

export async function createWorkSessionApi(payload: {
  targetType: WorkSessionTargetType;
  cohortId?: string;
  moduleId?: string;
  date: string;
  startTime: string;
  endTime: string;
  deliveryMode: WorkSessionDeliveryMode;
  roomId?: string;
  meetingUrl?: string;
  topic?: string;
}): Promise<WorkSessionItem> {
  const res = await apiClient<WorkSessionItem>("centre/work-sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}
