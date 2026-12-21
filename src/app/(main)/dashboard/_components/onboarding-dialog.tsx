"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Languages,
  Loader2,
  Monitor,
  Moon,
  Palette,
  Sun,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTranslation } from "@/lib/i18n/i18n-context";
import { THEME_PRESET_OPTIONS, type ThemeMode, type ThemePreset } from "@/lib/preferences/theme";
import {
  getOnboardingState,
  getStoredCenterName,
  setOnboardingState,
  setStoredCenterName,
} from "@/lib/storage/session-storage";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import {
  downloadStudentSampleTemplate,
  type ParsedStudentRow,
  parseStudentExcelFile,
} from "../students/_components/excel-student-parser";
import {
  type BulkStudentsResult,
  type CreateStudentPayload,
  createBulkStudentsApi,
} from "../students/_components/students.api";

type RowFilter = "all" | "valid" | "invalid";

export function OnboardingDialog() {
  const router = useRouter();
  const { locale, setLocale, t } = useTranslation();
  const { themeMode, themePreset, setPreference } = usePreferencesStore(
    useShallow((s) => ({
      themeMode: s.values.theme_mode,
      themePreset: s.values.theme_preset,
      setPreference: s.setPreference,
    })),
  );

  const [isOpen, setIsOpen] = React.useState(false);
  const [step, setStep] = React.useState<1 | 2 | 3 | 4>(1);
  const [centerName, setCenterName] = React.useState("Onixe Training Center");
  const [defaultImportDept, setDefaultImportDept] = React.useState("Computer Science");
  const [isParsing, setIsParsing] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [parsedRows, setParsedRows] = React.useState<ParsedStudentRow[]>([]);
  const [rowFilter, setRowFilter] = React.useState<RowFilter>("all");
  const [importSummary, setImportSummary] = React.useState<BulkStudentsResult | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const storedCenter = getStoredCenterName();
    if (storedCenter) {
      setCenterName(storedCenter);
    }

    const handleOpen = () => {
      setImportSummary(null);
      setStep(1);
      setIsOpen(true);
    };
    window.addEventListener("onixe:open-onboarding", handleOpen);

    const state = getOnboardingState();
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!state) {
      timer = setTimeout(() => {
        setIsOpen(true);
      }, 600);
    }

    return () => {
      window.removeEventListener("onixe:open-onboarding", handleOpen);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const handleSelectLanguage = (lang: "fr" | "en") => {
    setLocale(lang);
  };

  const handleSelectThemeMode = (mode: ThemeMode) => {
    setPreference("theme_mode", mode);
  };

  const handleSelectThemePreset = (preset: ThemePreset) => {
    setPreference("theme_preset", preset);
  };

  const validRows = parsedRows.filter((r) => r.isValid);
  const invalidRows = parsedRows.filter((r) => !r.isValid);
  const filteredRows = rowFilter === "valid" ? validRows : rowFilter === "invalid" ? invalidRows : parsedRows;
  const isCenterNameValid = centerName.trim().length >= 2;

  const handleSkipOnboarding = () => {
    setOnboardingState("skipped");
    setIsOpen(false);
    toast.info(locale === "fr" ? "Configuration reportee" : "Setup postponed", {
      description:
        locale === "fr"
          ? "Vous pouvez reprendre l'assistant depuis le bandeau en haut du tableau de bord."
          : "You can resume the wizard from the banner at the top of the dashboard.",
    });
  };

  const handleProcessExcelFile = async (file: File) => {
    setIsParsing(true);
    setFileName(file.name);
    setRowFilter("all");
    setImportSummary(null);
    try {
      const rows = await parseStudentExcelFile(file, defaultImportDept.trim() || "Computer Science");
      setParsedRows(rows);
      toast.success(locale === "fr" ? "Fichier Excel analyse" : "Excel file parsed", {
        description:
          locale === "fr"
            ? `${rows.filter((r) => r.isValid).length} etudiant(s) valide(s) detecte(s) sur ${rows.length} ligne(s).`
            : `${rows.filter((r) => r.isValid).length} valid student(s) detected out of ${rows.length} row(s).`,
      });
    } catch (err) {
      toast.error(locale === "fr" ? "Erreur de lecture du fichier" : "File read error", {
        description: err instanceof Error ? err.message : String(err),
      });
      setFileName(null);
      setParsedRows([]);
    } finally {
      setIsParsing(false);
    }
  };

  const handleCompleteOnboarding = async (shouldImportStudents = true) => {
    if (!isCenterNameValid) {
      setStep(3);
      return;
    }

    setIsSubmitting(true);
    try {
      let bulkResult: BulkStudentsResult | null = null;
      if (shouldImportStudents && validRows.length > 0) {
        const payloads: CreateStudentPayload[] = validRows.map((r) => ({
          matricule: r.matricule,
          name: r.name,
          email: r.email,
          phone: r.phone,
          department: r.department,
          cohort: r.cohort,
          guardianName: r.guardianName,
          guardianEmail: r.guardianEmail,
          avatar: r.avatar,
          status: "Active",
        }));
        bulkResult = await createBulkStudentsApi(payloads);
        setImportSummary(bulkResult);
      }

      setOnboardingState("completed");
      setStoredCenterName(centerName.trim());

      window.dispatchEvent(new Event("onixe:data-updated"));
      router.refresh();

      const createdCount = bulkResult?.createdCount ?? bulkResult?.count ?? validRows.length;
      const skippedCount = bulkResult?.skippedCount ?? 0;

      if (bulkResult && (skippedCount > 0 || (bulkResult.errors?.length ?? 0) > 0)) {
        toast.success(locale === "fr" ? "Import termine avec remarques" : "Import completed with notices", {
          description:
            locale === "fr"
              ? `${createdCount} cree(s), ${skippedCount} ignore(s).`
              : `${createdCount} created, ${skippedCount} skipped.`,
        });
        return;
      }

      setIsOpen(false);
      toast.success(
        t(
          "onboarding.successNotice",
          locale === "fr"
            ? "Espace configure avec succes ! Bienvenue sur Onixe."
            : "Workspace configured successfully! Welcome to Onixe.",
        ),
        {
          description:
            shouldImportStudents && validRows.length > 0
              ? locale === "fr"
                ? `${centerName} | ${createdCount} etudiant(s) importe(s)`
                : `${centerName} | ${createdCount} student(s) imported`
              : `${centerName} (${locale === "fr" ? "Francais" : "English"})`,
        },
      );
    } catch (err) {
      toast.error(locale === "fr" ? "Erreur lors de la finalisation" : "Setup error", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => (nextOpen ? setIsOpen(true) : undefined)}>
      <DialogContent
        showCloseButton={false}
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        className="w-[95vw] gap-0 overflow-hidden border-border/80 p-0 shadow-2xl sm:max-w-4xl"
      >
        {/* Top Header Banner */}
        <div className="relative border-b bg-muted/40 p-6">
          <div className="mb-3 flex items-center justify-between">
            <Badge
              variant="outline"
              className="gap-1.5 border-primary/30 bg-primary/10 px-3 py-1 font-medium text-primary"
            >
              <span>{t("onboarding.badge", locale === "fr" ? "Configuration Initiale" : "Initial Setup")}</span>
            </Badge>
            <div className="flex items-center gap-1.5 font-medium text-muted-foreground text-xs">
              {([1, 2, 3, 4] as const).map((s, idx) => (
                <React.Fragment key={s}>
                  {idx > 0 && <span className="text-muted-foreground/40">/</span>}
                  <span
                    className={`rounded-full px-2 py-0.5 ${step === s ? "bg-primary font-semibold text-primary-foreground" : step > s ? "bg-primary/20 text-primary" : "bg-muted"}`}
                  >
                    {s}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>

          <DialogTitle className="font-bold text-xl tracking-tight">
            {t("onboarding.title", locale === "fr" ? "Bienvenue sur Onixe Center" : "Welcome to Onixe Center")}
          </DialogTitle>
          <DialogDescription className="mt-1 text-muted-foreground text-xs">
            {t(
              "onboarding.subtitle",
              locale === "fr"
                ? "Configurez les parametres fondamentaux de votre espace de formation pour demarrer."
                : "Configure the core settings of your training center workspace to get started.",
            )}
          </DialogDescription>
        </div>

        {/* Step Content */}
        <div className="space-y-6 p-6">
          {/* STEP 1: LANGUAGE SELECTION */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Languages className="size-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">
                    {t("onboarding.stepLanguage", locale === "fr" ? "Langue de base" : "Default language")}
                  </h4>
                  <p className="text-muted-foreground text-xs">
                    {t(
                      "onboarding.languagePrompt",
                      locale === "fr"
                        ? "Choisissez la langue principale de votre tableau de bord et de vos documents :"
                        : "Choose the primary language for your dashboard and generated documents:",
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleSelectLanguage("fr")}
                  className={`flex cursor-pointer flex-col justify-between rounded-xl border-2 p-4 text-left transition-all ${
                    locale === "fr"
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-muted/70 bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="mb-2 flex w-full items-center justify-between">
                    <span className="font-semibold text-base">Francais</span>
                    {locale === "fr" && (
                      <div className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" />
                      </div>
                    )}
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {locale === "fr"
                      ? "Interface, attestations d'assiduite et notifications en francais."
                      : "Interface, attendance certificates and notifications in French."}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectLanguage("en")}
                  className={`flex cursor-pointer flex-col justify-between rounded-xl border-2 p-4 text-left transition-all ${
                    locale === "en"
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-muted/70 bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="mb-2 flex w-full items-center justify-between">
                    <span className="font-semibold text-base">English</span>
                    {locale === "en" && (
                      <div className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" />
                      </div>
                    )}
                  </div>
                  <p className="text-muted-foreground text-xs">
                    Full dashboard UI, certificates and notifications in English.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: THEME & COLOR PRESET */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Palette className="size-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">
                    {t("onboarding.stepTheme", locale === "fr" ? "Theme & Ambiance" : "Theme & Appearance")}
                  </h4>
                  <p className="text-muted-foreground text-xs">
                    {t(
                      "onboarding.themePrompt",
                      locale === "fr"
                        ? "Personnalisez l'ambiance visuelle et le mode d'affichage :"
                        : "Customize the visual style and display mode:",
                    )}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="font-medium text-muted-foreground text-xs">
                  {locale === "fr" ? "Mode d'affichage" : "Display mode"}
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    variant={themeMode === "light" ? "default" : "outline"}
                    size="sm"
                    className="justify-center gap-2"
                    onClick={() => handleSelectThemeMode("light")}
                  >
                    <Sun className="size-4" />
                    <span>{locale === "fr" ? "Clair" : "Light"}</span>
                  </Button>
                  <Button
                    type="button"
                    variant={themeMode === "dark" ? "default" : "outline"}
                    size="sm"
                    className="justify-center gap-2"
                    onClick={() => handleSelectThemeMode("dark")}
                  >
                    <Moon className="size-4" />
                    <span>{locale === "fr" ? "Sombre" : "Dark"}</span>
                  </Button>
                  <Button
                    type="button"
                    variant={themeMode === "system" ? "default" : "outline"}
                    size="sm"
                    className="justify-center gap-2"
                    onClick={() => handleSelectThemeMode("system")}
                  >
                    <Monitor className="size-4" />
                    <span>{locale === "fr" ? "Systeme" : "System"}</span>
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="font-medium text-muted-foreground text-xs">
                  {t(
                    "onboarding.presetLabel",
                    locale === "fr" ? "Palette de couleurs de l'institution" : "Institution color palette",
                  )}
                </Label>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {THEME_PRESET_OPTIONS.map((preset) => {
                    const isSelected = themePreset === preset.value;
                    return (
                      <button
                        type="button"
                        key={preset.value}
                        onClick={() => handleSelectThemePreset(preset.value)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-lg border p-3 text-left transition-all ${
                          isSelected
                            ? "border-primary bg-primary/5 shadow-xs"
                            : "border-muted/70 bg-card hover:border-primary/40"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="size-4 shrink-0 rounded-full border border-black/10 dark:border-white/20"
                            style={{ backgroundColor: preset.primary.light }}
                          />
                          <span className="font-medium text-xs">{preset.label}</span>
                        </div>
                        {isSelected && <Check className="size-3.5 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: INSTITUTION NAME (primaryDept removed per plan 2.1 alternative) */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Building2 className="size-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">
                    {t("onboarding.stepInstitution", locale === "fr" ? "Etablissement" : "Institution")}
                  </h4>
                  <p className="text-muted-foreground text-xs">
                    {locale === "fr"
                      ? "Identite institutionnelle de votre centre de formation."
                      : "Institutional identity of your training center."}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <Label htmlFor="center-name" className="font-medium text-xs">
                    {locale === "fr" ? "Nom de l'etablissement ou centre" : "Institution or center name"}
                  </Label>
                  <Input
                    id="center-name"
                    value={centerName}
                    onChange={(e) => setCenterName(e.target.value)}
                    placeholder={
                      locale === "fr"
                        ? "Ex : Institut Polytechnique d'Excellence"
                        : "e.g. Excellence Polytechnic Institute"
                    }
                  />
                  {!isCenterNameValid && (
                    <p className="text-destructive text-xs">
                      {locale === "fr"
                        ? "Veuillez saisir au moins 2 caracteres."
                        : "Please enter at least 2 characters."}
                    </p>
                  )}
                </div>

                <div className="mt-3 space-y-2 rounded-xl border bg-muted/30 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      {locale === "fr" ? "Langue choisie :" : "Selected language:"}
                    </span>
                    <span className="font-semibold">{locale === "fr" ? "Francais" : "English"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      {locale === "fr" ? "Mode d'affichage :" : "Display mode:"}
                    </span>
                    <span className="font-semibold capitalize">{themeMode}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      {locale === "fr" ? "Nuancier actif :" : "Active palette:"}
                    </span>
                    <span className="font-semibold capitalize">{themePreset}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: BULK EXCEL STUDENT IMPORT */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <FileSpreadsheet className="size-4" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">
                      {locale === "fr" ? "Importation groupee d'etudiants (Excel)" : "Bulk Student Import (Excel)"}
                    </h4>
                    <p className="text-muted-foreground text-xs">
                      {locale === "fr"
                        ? "Importez votre liste d'apprenants des maintenant ou passez cette etape."
                        : "Import your learner roster right away from an Excel sheet or skip this step."}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => {
                    downloadStudentSampleTemplate();
                    toast.success(locale === "fr" ? "Modele Excel telecharge" : "Sample Excel downloaded");
                  }}
                >
                  <Download className="size-3.5" />
                  <span>{locale === "fr" ? "Telecharger modele (.xlsx)" : "Download template (.xlsx)"}</span>
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="default-import-dept" className="font-medium text-xs">
                  {locale === "fr"
                    ? "Departement par defaut pour l'import (optionnel)"
                    : "Default department for import (optional)"}
                </Label>
                <Input
                  id="default-import-dept"
                  value={defaultImportDept}
                  onChange={(e) => setDefaultImportDept(e.target.value)}
                  placeholder={locale === "fr" ? "Ex : Informatique & Systemes" : "e.g. Computer Science"}
                />
              </div>

              {importSummary && (
                <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {locale === "fr" ? "Recapitulatif de l'import" : "Import summary"}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">
                        {importSummary.createdCount ?? importSummary.count ?? 0}{" "}
                        {locale === "fr" ? "cree(s)" : "created"}
                      </Badge>
                      {(importSummary.skippedCount ?? 0) > 0 && (
                        <Badge variant="destructive">
                          {importSummary.skippedCount} {locale === "fr" ? "ignore(s)" : "skipped"}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {(importSummary.errors?.length ?? 0) > 0 && (
                    <ScrollArea className="max-h-24 rounded-md border bg-background p-2">
                      <ul className="space-y-1 text-[11px] text-destructive">
                        {importSummary.errors?.slice(0, 20).map((err, idx) => (
                          <li key={`${err.row}-${idx}`}>
                            {locale === "fr" ? `Ligne ${err.row}` : `Row ${err.row}`}
                            {err.email ? ` (${err.email})` : ""}: {err.reason}
                          </li>
                        ))}
                      </ul>
                    </ScrollArea>
                  )}
                </div>
              )}

              {!fileName ? (
                <button
                  type="button"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleProcessExcelFile(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border-2 border-muted-foreground/30 border-dashed bg-muted/20 p-8 text-center transition-colors hover:border-primary/60 hover:bg-muted/40"
                >
                  <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                    {isParsing ? <Loader2 className="size-5 animate-spin" /> : <Upload className="size-5" />}
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium text-sm">
                      {locale === "fr"
                        ? "Glissez votre fichier Excel ici, ou cliquez pour parcourir"
                        : "Drop your Excel file here, or click to browse"}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {locale === "fr"
                        ? "Formats acceptes : .xlsx, .xls, .csv (Nom, Prenom, Email, Telephone, Departement, Promotion, Photo)"
                        : "Accepted formats: .xlsx, .xls, .csv (Name, Email, Phone, Department, Cohort, Avatar)"}
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleProcessExcelFile(file);
                    }}
                  />
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileSpreadsheet className="size-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="font-medium text-xs">{fileName}</span>
                      <Badge variant="secondary" className="text-[11px]">
                        {validRows.length} {locale === "fr" ? "valide(s)" : "valid"}
                      </Badge>
                      {invalidRows.length > 0 && (
                        <Badge variant="destructive" className="text-[11px]">
                          {invalidRows.length} {locale === "fr" ? "erreur(s)" : "error(s)"}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {(["all", "valid", "invalid"] as const).map((f) => (
                        <Button
                          key={f}
                          type="button"
                          variant={rowFilter === f ? "default" : "ghost"}
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => setRowFilter(f)}
                        >
                          {f === "all"
                            ? locale === "fr"
                              ? "Tout"
                              : "All"
                            : f === "valid"
                              ? locale === "fr"
                                ? "Valides"
                                : "Valid"
                              : locale === "fr"
                                ? "Erreurs"
                                : "Errors"}
                        </Button>
                      ))}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 px-2 text-muted-foreground text-xs"
                        onClick={() => {
                          setFileName(null);
                          setParsedRows([]);
                          setImportSummary(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                      >
                        <X className="size-3.5" />
                        <span>{locale === "fr" ? "Changer" : "Clear"}</span>
                      </Button>
                    </div>
                  </div>

                  <ScrollArea className="h-48 rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">{locale === "fr" ? "Apprenant" : "Learner"}</TableHead>
                          <TableHead className="text-xs">Email</TableHead>
                          <TableHead className="text-xs">{locale === "fr" ? "Promotion" : "Cohort"}</TableHead>
                          <TableHead className="text-right text-xs">{locale === "fr" ? "Statut" : "Status"}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredRows.slice(0, 50).map((row, idx) => (
                          <TableRow key={`${row.email}-${idx}`}>
                            <TableCell className="py-2">
                              <div className="flex items-center gap-2">
                                <Avatar className="size-6">
                                  {row.avatar && <AvatarImage src={row.avatar} alt={row.name} />}
                                  <AvatarFallback className="text-[10px]">
                                    {(row.name || "?").slice(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="font-medium text-xs">{row.name || "—"}</span>
                              </div>
                            </TableCell>
                            <TableCell className="py-2 text-muted-foreground text-xs">{row.email || "—"}</TableCell>
                            <TableCell className="py-2 text-xs">{row.cohort}</TableCell>
                            <TableCell className="py-2 text-right">
                              {row.isValid ? (
                                <span className="inline-flex items-center gap-1 font-medium text-emerald-600 text-xs dark:text-emerald-400">
                                  <CheckCircle2 className="size-3.5" />
                                  {locale === "fr" ? "Pret" : "Ready"}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-medium text-destructive text-xs">
                                  <AlertCircle className="size-3.5" />
                                  {row.validationError}
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>

                  {filteredRows.length > 50 && (
                    <p className="text-muted-foreground text-xs">
                      {locale === "fr"
                        ? `Apercu des 50 premieres lignes sur ${filteredRows.length} — toutes les ${validRows.length} lignes valides seront importees.`
                        : `Previewing first 50 rows of ${filteredRows.length} — all ${validRows.length} valid rows will be imported.`}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigation Buttons */}
        <DialogFooter className="flex flex-row items-center justify-between border-t bg-muted/20 px-6 py-4 sm:justify-between">
          <div className="flex items-center gap-2">
            {step > 1 ? (
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                className="gap-1.5"
              >
                <ArrowLeft className="size-3.5" />
                <span>{locale === "fr" ? "Retour" : "Back"}</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSubmitting}
                onClick={handleSkipOnboarding}
                className="text-muted-foreground"
              >
                {locale === "fr" ? "Passer pour l'instant" : "Skip for now"}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <Button
                size="sm"
                disabled={step === 3 && !isCenterNameValid}
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                className="gap-1.5"
              >
                <span>{locale === "fr" ? "Continuer" : "Continue"}</span>
                <ArrowRight className="size-3.5" />
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setOnboardingState("completed");
                    setIsOpen(false);
                    router.push("/dashboard/students");
                  }}
                >
                  {locale === "fr" ? "Voir les etudiants" : "View students"}
                </Button>
                {validRows.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isSubmitting}
                    onClick={() => void handleCompleteOnboarding(false)}
                  >
                    {locale === "fr" ? "Ignorer l'import" : "Skip import"}
                  </Button>
                )}
                <Button
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => void handleCompleteOnboarding(true)}
                  className="gap-2"
                >
                  {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                  <span>
                    {validRows.length > 0
                      ? locale === "fr"
                        ? `Importer ${validRows.length} etudiant(s) & Terminer`
                        : `Import ${validRows.length} student(s) & Finish`
                      : locale === "fr"
                        ? "Enregistrer & Acceder a l'espace"
                        : "Save & Open workspace"}
                  </span>
                </Button>
              </>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
