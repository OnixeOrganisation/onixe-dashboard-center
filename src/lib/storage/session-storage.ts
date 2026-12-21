export const AUTH_TOKEN_KEY = "onixe_auth_token";
export const AUTH_USER_KEY = "onixe_auth_user";
export const TENANT_ID_KEY = "onixe_tenant_id";
export const CENTER_NAME_LEGACY_KEY = "onixe_center_name_v1";
export const CENTER_NAME_CUSTOM_LEGACY_KEY = "onixe_center_custom_name";

export interface StoredAuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  tenantId: string;
  institutionName?: string;
}

export type OnboardingState = "completed" | "skipped";

export function getActiveTenantId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TENANT_ID_KEY);
  } catch {
    return null;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredAuthUser(): StoredAuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuthUser>;
    if (!parsed?.email) return null;
    return {
      id: parsed.id ?? "usr_current",
      name: parsed.name ?? "Administrateur",
      email: parsed.email,
      role: parsed.role ?? "TENANT_ADMIN",
      avatar: parsed.avatar,
      tenantId: parsed.tenantId ?? getActiveTenantId() ?? "",
      institutionName: parsed.institutionName,
    };
  } catch {
    return null;
  }
}

export function getCenterNameKey(tenantId?: string | null): string {
  const resolved = tenantId ?? getActiveTenantId() ?? "default";
  return `onixe_center_name_${resolved}`;
}

export function getStoredCenterName(tenantId?: string | null): string | null {
  if (typeof window === "undefined") return null;
  try {
    const scopedKey = getCenterNameKey(tenantId);
    const scoped = localStorage.getItem(scopedKey);
    if (scoped) return scoped;
    const user = getStoredAuthUser();
    if (user?.institutionName) return user.institutionName;
    return null;
  } catch {
    return null;
  }
}

export function setStoredCenterName(name: string, tenantId?: string | null): void {
  if (typeof window === "undefined") return;
  const trimmed = name.trim();
  if (!trimmed) return;
  try {
    localStorage.setItem(getCenterNameKey(tenantId), trimmed);
    localStorage.removeItem(CENTER_NAME_LEGACY_KEY);
    localStorage.removeItem(CENTER_NAME_CUSTOM_LEGACY_KEY);
    window.dispatchEvent(new CustomEvent("onixe:center-updated", { detail: { name: trimmed } }));
  } catch {
    // Ignore storage errors
  }
}

export function getOnboardingStateKey(tenantId?: string | null): string {
  const resolved = tenantId ?? getActiveTenantId() ?? "default";
  return `onixe_center_onboarding_${resolved}`;
}

export function getOnboardingState(tenantId?: string | null): OnboardingState | null {
  if (typeof window === "undefined") return null;
  try {
    const val = localStorage.getItem(getOnboardingStateKey(tenantId));
    if (val === "completed" || val === "skipped") return val;
    const resolved = tenantId ?? getActiveTenantId() ?? "default";
    const legacy = localStorage.getItem(`onixe_center_onboarded_v1_${resolved}`);
    if (legacy === "true") return "completed";
    return null;
  } catch {
    return null;
  }
}

export function setOnboardingState(state: OnboardingState, tenantId?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getOnboardingStateKey(tenantId), state);
    window.dispatchEvent(new CustomEvent("onixe:onboarding-updated", { detail: { state } }));
  } catch {
    // Ignore storage errors
  }
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(TENANT_ID_KEY);
    localStorage.removeItem(CENTER_NAME_LEGACY_KEY);
    localStorage.removeItem(CENTER_NAME_CUSTOM_LEGACY_KEY);
  } catch {
    // Ignore storage errors
  }
}
