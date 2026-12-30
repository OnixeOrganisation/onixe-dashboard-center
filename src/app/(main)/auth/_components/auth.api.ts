import { apiClient } from "@/lib/api-client";

export interface SendLoginOtpPayload {
  email: string;
  lang?: "fr" | "en";
}

export interface SendLoginOtpData {
  statusCode?: number;
  success: boolean;
  emailSent?: boolean;
  message: string;
  email: string;
  cooldownSeconds?: number;
  expiresInSeconds?: number;
  user?: {
    name?: string;
    role?: string;
    avatar?: string;
  };
  devCode?: string;
}

export interface VerifyLoginOtpPayload {
  email: string;
  code: string;
  lang?: "fr" | "en";
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  tenantId: string;
  institutionName?: string;
}

export interface VerifyLoginOtpData {
  statusCode?: number;
  success: boolean;
  message: string;
  token?: string;
  user: AuthenticatedUser;
}

export async function sendLoginOtpApi(payload: SendLoginOtpPayload): Promise<SendLoginOtpData> {
  const res = await apiClient<SendLoginOtpData>("auth/login-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return (res as any).data || (res as unknown as SendLoginOtpData);
}

export async function verifyLoginOtpApi(payload: VerifyLoginOtpPayload): Promise<VerifyLoginOtpData> {
  const res = await apiClient<VerifyLoginOtpData>("auth/verify-login-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return (res as any).data || (res as unknown as VerifyLoginOtpData);
}

export interface SendRegisterOtpPayload {
  email: string;
  institutionName?: string;
  lang?: "fr" | "en";
}

export interface SendRegisterOtpData {
  statusCode?: number;
  success: boolean;
  emailSent?: boolean;
  message: string;
  email: string;
  cooldownSeconds?: number;
  devCode?: string;
}

export interface VerifyRegisterOtpPayload {
  email: string;
  code: string;
  lang?: "fr" | "en";
}

export interface VerifyRegisterOtpData {
  statusCode?: number;
  success: boolean;
  message: string;
  tenantSlug: string;
  tenantId: string;
  token?: string;
  user: AuthenticatedUser;
  redirectUrl?: string;
}

export async function sendRegisterOtpApi(payload: SendRegisterOtpPayload): Promise<SendRegisterOtpData> {
  const res = await apiClient<SendRegisterOtpData>("auth/register-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return (res as any).data || (res as unknown as SendRegisterOtpData);
}

export async function verifyRegisterOtpApi(payload: VerifyRegisterOtpPayload): Promise<VerifyRegisterOtpData> {
  const res = await apiClient<VerifyRegisterOtpData>("auth/verify-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return (res as any).data || (res as unknown as VerifyRegisterOtpData);
}

export interface SessionMeData {
  user: AuthenticatedUser;
  tenantId: string;
}

export async function getCurrentSessionApi(): Promise<SessionMeData> {
  const res = await apiClient<SessionMeData>("auth/me", {
    method: "GET",
  });
  return res.data;
}

export async function logoutApi(): Promise<void> {
  await apiClient<unknown>("auth/logout", {
    method: "POST",
  });
}
