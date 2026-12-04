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

const getActiveTenantId = (): string => {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("onixe_tenant_id");
    if (stored) return stored;
  }
  return process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "tenant_inphb";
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

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {},
  tenantId?: string,
): Promise<ApiResponse<T>> {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}/${endpoint.replace(/^\//, "")}`;
  const resolvedTenantId = tenantId ?? getActiveTenantId();

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!headers.has("X-Tenant-ID")) {
    headers.set("X-Tenant-ID", resolvedTenantId);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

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
