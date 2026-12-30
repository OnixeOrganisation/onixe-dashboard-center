"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { ArrowLeft, CheckCircle2, KeyRound, Loader2, Mail, RefreshCw, ShieldCheck, UserCheck } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useTranslation } from "@/lib/i18n/i18n-context";
import {
  AUTH_USER_KEY,
  CENTER_NAME_CUSTOM_LEGACY_KEY,
  CENTER_NAME_LEGACY_KEY,
  setStoredCenterName,
  TENANT_ID_KEY,
} from "@/lib/storage/session-storage";

import { type SendLoginOtpData, sendLoginOtpApi, verifyLoginOtpApi } from "./auth.api";

export function LoginForm() {
  const router = useRouter();
  const { locale, t } = useTranslation();

  const [step, setStep] = React.useState<"email" | "otp">("email");
  const [email, setEmail] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [otpCode, setOtpCode] = React.useState("");
  const [devCode, setDevCode] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isResending, setIsResending] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);
  const [userProfile, setUserProfile] = React.useState<SendLoginOtpData["user"] | null>(null);

  React.useEffect(() => {
    try {
      const savedEmail = localStorage.getItem("onixe_remembered_email");
      if (savedEmail) {
        setEmail(savedEmail);
      }
    } catch {
      // Ignored if localStorage is unavailable
    }
  }, []);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail?.includes("@")) {
      toast.error(t("shell.auth.invalidEmailTitle"), {
        description: t("shell.auth.invalidEmailDesc"),
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await sendLoginOtpApi({
        email: trimmedEmail,
        lang: locale,
      });

      if (remember) {
        localStorage.setItem("onixe_remembered_email", trimmedEmail);
      } else {
        localStorage.removeItem("onixe_remembered_email");
      }

      setUserProfile(res.user ?? null);
      setCooldown(res.cooldownSeconds ?? 60);
      setDevCode(res.devCode ?? null);
      setStep("otp");
      setOtpCode("");

      toast.success(t("shell.auth.otpSentTitle"), {
        description: trimmedEmail,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(t("shell.auth.otpSendError"), {
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || isResending) return;

    setIsResending(true);
    try {
      const res = await sendLoginOtpApi({
        email: email.trim().toLowerCase(),
        lang: locale,
      });
      setCooldown(res.cooldownSeconds ?? 60);
      setDevCode(res.devCode ?? null);
      toast.success(t("shell.auth.newCodeSent"), {
        description: email,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(t("shell.auth.resendError"), {
        description: message,
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleVerifyOtp = async (codeToVerify?: string) => {
    const finalCode = (codeToVerify ?? otpCode).trim();
    if (finalCode.length !== 6) {
      toast.error(t("shell.auth.incompleteCode"), {
        description: t("shell.auth.incompleteCodeDesc"),
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await verifyLoginOtpApi({
        email: email.trim().toLowerCase(),
        code: finalCode,
        lang: locale,
      });

      try {
        localStorage.removeItem("onixe_auth_token");
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(res.user));
        localStorage.setItem(TENANT_ID_KEY, res.user.tenantId);
        localStorage.removeItem(CENTER_NAME_LEGACY_KEY);
        localStorage.removeItem(CENTER_NAME_CUSTOM_LEGACY_KEY);
        if (res.user.institutionName) {
          setStoredCenterName(res.user.institutionName, res.user.tenantId);
        }
      } catch {
        // Continue even if storage fails
      }

      toast.success(t("shell.auth.identityVerified"), {
        description: res.user.name,
      });

      const redirectParam =
        typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("redirect") : null;
      const safeTarget =
        redirectParam?.startsWith("/dashboard") && !redirectParam.startsWith("//")
          ? redirectParam
          : "/dashboard/academy";
      router.push(safeTarget);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(t("shell.auth.invalidCode"), {
        description: message,
      });
      setOtpCode("");
    } finally {
      setIsLoading(false);
    }
  };

  if (step === "otp") {
    return (
      <div className="flex flex-col gap-4">
        {userProfile && (
          <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
            <Avatar className="size-10 rounded-md">
              <AvatarImage src={userProfile.avatar} alt={userProfile.name} />
              <AvatarFallback className="rounded-md font-semibold text-xs">
                {(userProfile.name || "U").slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col text-left">
              <span className="font-semibold text-foreground text-sm">{userProfile.name}</span>
              <span className="text-muted-foreground text-xs">{userProfile.role || t("shell.auth.defaultRole")}</span>
            </div>
            <div className="ml-auto flex items-center gap-1 font-medium text-[11px] text-muted-foreground">
              <UserCheck className="size-3.5" />
              <span>{t("shell.auth.accountFound")}</span>
            </div>
          </div>
        )}

        <div className="space-y-4 rounded-lg border bg-card p-4 text-center">
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2 font-semibold text-foreground text-sm">
              <KeyRound className="size-4 text-primary" />
              <span>{t("shell.auth.enterCodeTitle")}</span>
            </div>
            <p className="text-muted-foreground text-xs">
              {t("shell.auth.checkInbox")} <strong className="text-foreground">{email}</strong>
            </p>
          </div>

          {devCode && process.env.NODE_ENV !== "production" && (
            <div className="flex items-center justify-between rounded-md border border-dashed border-primary/40 bg-primary/5 px-3 py-2 text-xs">
              <span className="text-muted-foreground">
                {t("shell.auth.devModeCode")} <strong className="font-mono text-foreground">{devCode}</strong>
              </span>
              <button
                type="button"
                className="font-medium text-primary hover:underline"
                onClick={() => {
                  setOtpCode(devCode);
                  void handleVerifyOtp(devCode);
                }}
              >
                {t("shell.auth.fill")}
              </button>
            </div>
          )}

          <div className="flex justify-center py-2">
            <InputOTP
              maxLength={6}
              value={otpCode}
              onChange={(value) => {
                setOtpCode(value);
                if (value.length === 6) {
                  void handleVerifyOtp(value);
                }
              }}
              disabled={isLoading}
            >
              <InputOTPGroup className="gap-1.5 sm:gap-2">
                <InputOTPSlot index={0} className="size-10 rounded-md border font-bold text-base sm:size-11" />
                <InputOTPSlot index={1} className="size-10 rounded-md border font-bold text-base sm:size-11" />
                <InputOTPSlot index={2} className="size-10 rounded-md border font-bold text-base sm:size-11" />
                <InputOTPSlot index={3} className="size-10 rounded-md border font-bold text-base sm:size-11" />
                <InputOTPSlot index={4} className="size-10 rounded-md border font-bold text-base sm:size-11" />
                <InputOTPSlot index={5} className="size-10 rounded-md border font-bold text-base sm:size-11" />
              </InputOTPGroup>
            </InputOTP>
          </div>

          <Button
            type="button"
            className="w-full gap-2"
            disabled={isLoading || otpCode.length !== 6}
            onClick={() => handleVerifyOtp()}
          >
            {isLoading ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
            {t("shell.auth.confirmLogin")}
          </Button>

          <div className="flex items-center justify-between pt-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtpCode("");
                setDevCode(null);
              }}
              className="flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3" />
              {t("shell.auth.changeEmail")}
            </button>

            {cooldown > 0 ? (
              <span className="text-[11px] text-muted-foreground">
                {t("shell.auth.resendIn")} {cooldown}s
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isResending}
                className="flex items-center gap-1 font-medium text-primary hover:underline"
              >
                <RefreshCw className={`size-3 ${isResending ? "animate-spin" : ""}`} />
                {t("shell.auth.resendCode")}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={handleSendOtp} className="flex flex-col gap-4">
      <FieldGroup className="gap-4">
        <Field className="gap-1.5">
          <FieldLabel htmlFor="login-email">{t("shell.auth.emailLabel")}</FieldLabel>
          <div className="relative">
            <Mail className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@onixe.institute"
              autoComplete="email"
              disabled={isLoading}
              className="pl-9"
              required
            />
          </div>
        </Field>

        <Field orientation="horizontal">
          <Checkbox
            id="login-remember"
            checked={remember}
            onCheckedChange={(checked) => setRemember(Boolean(checked))}
            disabled={isLoading}
          />
          <FieldContent>
            <FieldLabel htmlFor="login-remember" className="font-normal text-muted-foreground text-xs">
              {t("shell.auth.rememberEmail")}
            </FieldLabel>
          </FieldContent>
        </Field>
      </FieldGroup>

      <Button className="w-full gap-2" type="submit" disabled={isLoading}>
        {isLoading ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
        {t("shell.auth.sendCode")}
      </Button>
    </form>
  );
}
