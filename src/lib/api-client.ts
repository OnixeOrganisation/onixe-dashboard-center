import { toast } from "sonner";

import { clearAuthSession, getActiveTenantId, getAuthToken } from "@/lib/storage/session-storage";

const getBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_API_CENTRE_URL) {
    return process.env.NEXT_PUBLIC_API_CENTRE_URL;
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host.includes("onixe.app")) {
      return "https://api-center.onixe.app";
    }
  }
  return "https://api-center.onixe.app";
};

export interface ApiResponse<T> {
  statusCode: number;
  message?: string;
  data: T;
}

export class ApiError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
  }
}

let isRedirectingToLogin = false;

function handleUnauthorized(): void {
  if (typeof window === "undefined") return;
  clearAuthSession();
  if (!isRedirectingToLogin && !window.location.pathname.startsWith("/auth/")) {
    isRedirectingToLogin = true;
    toast.error("Session expiree", {
      description: "Veuillez vous reconnecter pour continuer.",
    });
    window.location.replace("/auth/login");
  }
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {},
  tenantId?: string,
): Promise<ApiResponse<T>> {
  const normalizedEndpoint = endpoint.replace(/^\//, "");
  const isPublicAuthEndpoint = normalizedEndpoint.startsWith("auth/");
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}/${normalizedEndpoint}`;

  const resolvedTenantId = tenantId ?? getActiveTenantId();
  if (!isPublicAuthEndpoint && !resolvedTenantId && typeof window !== "undefined") {
    handleUnauthorized();
    throw new ApiError("Tenant non identifie. Veuillez vous reconnecter.", 401);
  }

  const headers = new Headers(options.headers || {});
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (resolvedTenantId && !headers.has("X-Tenant-ID")) {
    headers.set("X-Tenant-ID", resolvedTenantId);
  }
  const token = getAuthToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 401 && !isPublicAuthEndpoint) {
    handleUnauthorized();
    throw new ApiError("Session expiree. Veuillez vous reconnecter.", 401);
  }

  if (!response.ok) {
    let errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (errorJson?.message) {
        errorMessage = Array.isArray(errorJson.message) ? errorJson.message.join(", ") : errorJson.message;
      }
    } catch {
      // Keep default error message if json parsing fails
    }
    throw new ApiError(errorMessage, response.status);
  }

  return response.json();
}
