"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { ArrowLeft, Building2, CheckCircle2, KeyRound, Loader2, Mail, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import {
  AUTH_USER_KEY,
  CENTER_NAME_CUSTOM_LEGACY_KEY,
  CENTER_NAME_LEGACY_KEY,
  setStoredCenterName,
  TENANT_ID_KEY,
} from "@/lib/storage/session-storage";

import { sendRegisterOtpApi, verifyRegisterOtpApi } from "./auth.api";

export function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = React.useState<"info" | "otp">("info");
  const [institutionName, setInstitutionName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [otpCode, setOtpCode] = React.useState("");
  const [devCode, setDevCode] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isResending, setIsResending] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmedInst = institutionName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedInst) {
      toast.error("Nom d'établissement requis", {
        description: "Veuillez indiquer le nom de votre centre de formation.",
      });
      return;
    }

    if (!trimmedEmail?.includes("@")) {
      toast.error("Adresse e-mail invalide", {
        description: "Veuillez saisir une adresse e-mail professionnelle valide.",
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await sendRegisterOtpApi({
        email: trimmedEmail,
        institutionName: trimmedInst,
        lang: "fr",
      });

      setCooldown(res.cooldownSeconds ?? 60);
      setDevCode(res.devCode ?? null);
      setStep("otp");
      setOtpCode("");

      toast.success("Code de vérification envoyé", {
        description: `Un code à 6 chiffres a été envoyé à ${trimmedEmail}.`,
      });
    } catch (err: unknown) {
      toast.error("Impossible de créer l'espace", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || isResending) return;

    setIsResending(true);
    try {
      const res = await sendRegisterOtpApi({
        email: email.trim().toLowerCase(),
        institutionName: institutionName.trim(),
        lang: "fr",
      });
      setCooldown(res.cooldownSeconds ?? 60);
      setDevCode(res.devCode ?? null);
      toast.success("Nouveau code envoyé", {
        description: `Un nouveau code a été envoyé à ${email}.`,
      });
    } catch (err: unknown) {
      toast.error("Échec du renvoi", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleVerifyOtp = async (codeToVerify?: string) => {
    const finalCode = (codeToVerify ?? otpCode).trim();
    if (finalCode.length !== 6) {
      toast.error("Code incomplet", {
        description: "Veuillez saisir les 6 chiffres reçus par e-mail.",
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await verifyRegisterOtpApi({
        email: email.trim().toLowerCase(),
        code: finalCode,
        lang: "fr",
      });

      try {
        localStorage.removeItem("onixe_auth_token");
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(res.user));
        localStorage.setItem(TENANT_ID_KEY, res.tenantId);
        localStorage.removeItem(CENTER_NAME_LEGACY_KEY);
        localStorage.removeItem(CENTER_NAME_CUSTOM_LEGACY_KEY);
        setStoredCenterName(institutionName.trim(), res.tenantId);
        localStorage.removeItem("onixe_active_campus_id");
        localStorage.removeItem(`onixe_center_onboarded_v1_${res.tenantId}`);
      } catch {
        // Continue even if storage fails
      }

      toast.success("Espace créé avec succès", {
        description: `Bienvenue sur ${institutionName.trim()}. Initialisation de votre tableau de bord...`,
      });

      router.push("/dashboard/academy");
    } catch (err: unknown) {
      toast.error("Code invalide ou expiré", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (step === "otp") {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Building2 className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-sm">{institutionName}</p>
            <p className="truncate text-muted-foreground text-xs">{email}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setStep("info")}
            className="h-8 gap-1 px-2 text-muted-foreground text-xs hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Modifier
          </Button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FieldLabel className="flex items-center gap-1.5 font-semibold text-sm">
              <KeyRound className="size-3.5 text-primary" />
              Code de vérification à 6 chiffres
            </FieldLabel>
            <span className="text-[11px] text-muted-foreground">Valable 15 min</span>
          </div>

          {devCode && process.env.NODE_ENV !== "production" && (
            <div className="flex items-center justify-between rounded-md border border-dashed border-primary/40 bg-primary/5 px-3 py-2 text-xs">
              <span className="text-muted-foreground">
                Code mode dev : <strong className="font-mono text-foreground">{devCode}</strong>
              </span>
              <button
                type="button"
                className="font-medium text-primary hover:underline"
                onClick={() => {
                  setOtpCode(devCode);
                  void handleVerifyOtp(devCode);
                }}
              >
                Remplir
              </button>
            </div>
          )}

          <div className="flex justify-center py-2">
            <InputOTP
              maxLength={6}
              value={otpCode}
              onChange={(val) => {
                setOtpCode(val);
                if (val.length === 6) {
                  void handleVerifyOtp(val);
                }
              }}
              disabled={isLoading}
            >
              <InputOTPGroup className="gap-2">
                <InputOTPSlot index={0} className="size-11 rounded-lg border font-bold text-lg" />
                <InputOTPSlot index={1} className="size-11 rounded-lg border font-bold text-lg" />
                <InputOTPSlot index={2} className="size-11 rounded-lg border font-bold text-lg" />
                <InputOTPSlot index={3} className="size-11 rounded-lg border font-bold text-lg" />
                <InputOTPSlot index={4} className="size-11 rounded-lg border font-bold text-lg" />
                <InputOTPSlot index={5} className="size-11 rounded-lg border font-bold text-lg" />
              </InputOTPGroup>
            </InputOTP>
          </div>

          <p className="text-center text-muted-foreground text-xs">
            Saisissez le code envoyé à <span className="font-medium text-foreground">{email}</span>
          </p>
        </div>

        <Button
          type="button"
          className="w-full gap-2"
          disabled={isLoading || otpCode.length !== 6}
          onClick={() => void handleVerifyOtp()}
        >
          {isLoading ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
          <span>Valider et créer mon espace</span>
        </Button>

        <div className="flex items-center justify-center">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={cooldown > 0 || isResending}
            onClick={() => void handleResendOtp()}
            className="gap-1.5 text-muted-foreground text-xs"
          >
            <RefreshCw className={`size-3.5 ${isResending ? "animate-spin" : ""}`} />
            {cooldown > 0 ? `Renvoyer un code (${cooldown}s)` : "Renvoyer le code par e-mail"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={(e) => void handleSendOtp(e)} className="flex flex-col gap-4">
      <FieldGroup className="gap-4">
        <Field className="gap-1.5">
          <FieldLabel htmlFor="register-institution">Nom du centre de formation</FieldLabel>
          <FieldContent>
            <div className="relative">
              <Building2 className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="register-institution"
                type="text"
                placeholder="Ex: Institut Polytechnique d'Excellence"
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                className="pl-9"
                required
                disabled={isLoading}
              />
            </div>
          </FieldContent>
        </Field>

        <Field className="gap-1.5">
          <FieldLabel htmlFor="register-email">Adresse e-mail professionnelle</FieldLabel>
          <FieldContent>
            <div className="relative">
              <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="register-email"
                type="email"
                placeholder="direction@etablissement.fr"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9"
                required
                disabled={isLoading}
              />
            </div>
          </FieldContent>
        </Field>
      </FieldGroup>

      <Button className="mt-1 w-full gap-2" type="submit" disabled={isLoading}>
        {isLoading ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
        <span>Recevoir le code de vérification</span>
      </Button>
    </form>
  );
}
