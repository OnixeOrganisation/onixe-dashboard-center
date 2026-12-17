"use client";

import * as React from "react";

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
import { CampusesApi } from "@/lib/api/center-api";
import { useTranslation } from "@/lib/i18n/i18n-context";
import { THEME_PRESET_OPTIONS, type ThemeMode, type ThemePreset } from "@/lib/preferences/theme";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import {
  downloadStudentSampleTemplate,
  type ParsedStudentRow,
  parseStudentExcelFile,
} from "../students/_components/excel-student-parser";
import { type CreateStudentPayload, createBulkStudentsApi } from "../students/_components/students.api";

const getOnboardingKey = () => {
  if (typeof window === "undefined") return "onixe_center_onboarded_v1";
  const tenantId = localStorage.getItem("onixe_tenant_id") || "default";
  return `onixe_center_onboarded_v1_${tenantId}`;
};
const CENTER_NAME_STORAGE_KEY = "onixe_center_custom_name";

export function OnboardingDialog() {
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
  const [primaryDept, setPrimaryDept] = React.useState("Computer Science & Engineering");
  const [isParsing, setIsParsing] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [parsedRows, setParsedRows] = React.useState<ParsedStudentRow[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const storedCenter = localStorage.getItem("onixe_center_name_v1");
    if (storedCenter) {
      setCenterName(storedCenter);
    } else {
      try {
        const rawUser = localStorage.getItem("onixe_auth_user");
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          if (parsed?.institutionName) setCenterName(parsed.institutionName);
        }
      } catch {
        // Ignore parse error
      }
    }

    const hasOnboarded = localStorage.getItem(getOnboardingKey());
    if (!hasOnboarded) {
      // Delay opening slightly to avoid hydration flash
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 600);
      return () => clearTimeout(timer);
    }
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

  const handleProcessExcelFile = async (file: File) => {
    setIsParsing(true);
    setFileName(file.name);
    try {
      const rows = await parseStudentExcelFile(file, primaryDept.trim() || "Computer Science");
      setParsedRows(rows);
      toast.success(locale === "fr" ? "Fichier Excel analysé" : "Excel file parsed", {
        description:
          locale === "fr"
            ? `${rows.filter((r) => r.isValid).length} étudiant(s) valide(s) détecté(s) sur ${rows.length} ligne(s).`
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
    setIsSubmitting(true);
    try {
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
        await createBulkStudentsApi(payloads);
      }

      if (typeof window !== "undefined") {
        localStorage.setItem(getOnboardingKey(), "true");
        if (centerName.trim()) {
          localStorage.setItem(CENTER_NAME_STORAGE_KEY, centerName.trim());
          localStorage.setItem("onixe_center_name_v1", centerName.trim());
        }
      }

      try {
        const existingCampuses = await CampusesApi.list();
        if (existingCampuses.length === 0 && centerName.trim()) {
          await CampusesApi.create({
            name: `${centerName.trim()} - Campus Principal`,
            location: "Campus Principal",
          });
          window.dispatchEvent(new Event("onixe:campus-changed"));
        }
      } catch {
        // Non-blocking if offline
      }

      setIsOpen(false);
      toast.success(t("onboarding.successNotice", "Espace configuré avec succès ! Bienvenue sur Onixe."), {
        description:
          shouldImportStudents && validRows.length > 0
            ? `${centerName} — ${validRows.length} étudiant(s) importé(s)`
            : `${centerName} (${locale === "fr" ? "Français" : "English"})`,
      });
    } catch (err) {
      toast.error(locale === "fr" ? "Erreur lors de la finalisation" : "Setup error", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="w-[95vw] gap-0 overflow-hidden border-border/80 p-0 shadow-2xl sm:max-w-4xl">
        {/* Top Header Banner */}
        <div className="relative border-b bg-muted/40 p-6">
          <div className="mb-3 flex items-center justify-between">
            <Badge
              variant="outline"
              className="gap-1.5 border-primary/30 bg-primary/10 px-3 py-1 font-medium text-primary"
            >
              <span>{t("onboarding.badge", "Configuration Initiale")}</span>
            </Badge>
            <div className="flex items-center gap-1.5 font-medium text-muted-foreground text-xs">
              <span
                className={`rounded-full px-2 py-0.5 ${step === 1 ? "bg-primary font-semibold text-primary-foreground" : "bg-muted"}`}
              >
                1
              </span>
              <span className="text-muted-foreground/40">/</span>
              <span
                className={`rounded-full px-2 py-0.5 ${step === 2 ? "bg-primary font-semibold text-primary-foreground" : "bg-muted"}`}
              >
                2
              </span>
              <span className="text-muted-foreground/40">/</span>
              <span
                className={`rounded-full px-2 py-0.5 ${step === 3 ? "bg-primary font-semibold text-primary-foreground" : "bg-muted"}`}
              >
                3
              </span>
              <span className="text-muted-foreground/40">/</span>
              <span
                className={`rounded-full px-2 py-0.5 ${step === 4 ? "bg-primary font-semibold text-primary-foreground" : "bg-muted"}`}
              >
                4
              </span>
            </div>
          </div>

          <DialogTitle className="font-bold text-xl tracking-tight">
            {t("onboarding.title", "Bienvenue sur Onixe Center")}
          </DialogTitle>
          <DialogDescription className="mt-1 text-muted-foreground text-xs">
            {t(
              "onboarding.subtitle",
              "Configurez les paramètres fondamentaux de votre espace de formation pour démarrer.",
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
                  <h4 className="font-semibold text-sm">{t("onboarding.stepLanguage", "Langue de base")}</h4>
                  <p className="text-muted-foreground text-xs">
                    {t(
                      "onboarding.languagePrompt",
                      "Choisissez la langue principale de votre tableau de bord et de vos documents :",
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                {/* French Option */}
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
                    <span className="font-semibold text-base">{t("onboarding.langFr", "Français")}</span>
                    {locale === "fr" && (
                      <div className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" />
                      </div>
                    )}
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {t("onboarding.langFrDesc", "Interface, attestations d'assiduité et notifications en français.")}
                  </p>
                </button>

                {/* English Option */}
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
                    <span className="font-semibold text-base">{t("onboarding.langEn", "English")}</span>
                    {locale === "en" && (
                      <div className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" />
                      </div>
                    )}
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {t("onboarding.langEnDesc", "Full dashboard UI, certificates and notifications in English.")}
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
                  <h4 className="font-semibold text-sm">{t("onboarding.stepTheme", "Thème & Ambiance")}</h4>
                  <p className="text-muted-foreground text-xs">
                    {t("onboarding.themePrompt", "Personnalisez l'ambiance visuelle et le mode d'affichage :")}
                  </p>
                </div>
              </div>

              {/* Theme Mode Buttons */}
              <div className="space-y-2">
                <Label className="font-medium text-muted-foreground text-xs">Mode d'affichage</Label>
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    variant={themeMode === "light" ? "default" : "outline"}
                    size="sm"
                    className="justify-center gap-2"
                    onClick={() => handleSelectThemeMode("light")}
                  >
                    <Sun className="size-4" />
                    <span>{t("onboarding.modeLight", "Clair")}</span>
                  </Button>
                  <Button
                    type="button"
                    variant={themeMode === "dark" ? "default" : "outline"}
                    size="sm"
                    className="justify-center gap-2"
                    onClick={() => handleSelectThemeMode("dark")}
                  >
                    <Moon className="size-4" />
                    <span>{t("onboarding.modeDark", "Sombre")}</span>
                  </Button>
                  <Button
                    type="button"
                    variant={themeMode === "system" ? "default" : "outline"}
                    size="sm"
                    className="justify-center gap-2"
                    onClick={() => handleSelectThemeMode("system")}
                  >
                    <Monitor className="size-4" />
                    <span>{t("onboarding.modeSystem", "Système")}</span>
                  </Button>
                </div>
              </div>

              {/* Preset Palette Options */}
              <div className="space-y-2">
                <Label className="font-medium text-muted-foreground text-xs">
                  {t("onboarding.presetLabel", "Palette de couleurs de l'institution")}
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

          {/* STEP 3: INSTITUTION & CONFIRMATION */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Building2 className="size-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">{t("onboarding.stepInstitution", "Établissement")}</h4>
                  <p className="text-muted-foreground text-xs">
                    Identité institutionnelle de votre centre de formation.
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <Label htmlFor="center-name" className="font-medium text-xs">
                    {t("onboarding.instNameLabel", "Nom de l'établissement ou centre")}
                  </Label>
                  <Input
                    id="center-name"
                    value={centerName}
                    onChange={(e) => setCenterName(e.target.value)}
                    placeholder={t("onboarding.instNamePlaceholder", "Ex: Institut Polytechnique d'Excellence")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="primary-dept" className="font-medium text-xs">
                    {t("onboarding.deptLabel", "Département ou filière phare")}
                  </Label>
                  <Input
                    id="primary-dept"
                    value={primaryDept}
                    onChange={(e) => setPrimaryDept(e.target.value)}
                    placeholder={t("onboarding.deptPlaceholder", "Ex: Informatique & Systèmes")}
                  />
                </div>

                {/* Recap Card */}
                <div className="mt-3 space-y-2 rounded-xl border bg-muted/30 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Langue choisie :</span>
                    <span className="font-semibold">{locale === "fr" ? "Français" : "English"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Mode d'affichage :</span>
                    <span className="font-semibold capitalize">{themeMode}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Nuancier actif :</span>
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
                      {locale === "fr" ? "Importation groupée d'étudiants (Excel)" : "Bulk Student Import (Excel)"}
                    </h4>
                    <p className="text-muted-foreground text-xs">
                      {locale === "fr"
                        ? "Importez votre liste d'apprenants dès la création de votre espace ou passez cette étape."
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
                    toast.success(locale === "fr" ? "Modèle Excel téléchargé" : "Sample Excel downloaded");
                  }}
                >
                  <Download className="size-3.5" />
                  <span>{locale === "fr" ? "Télécharger modèle (.xlsx)" : "Download template (.xlsx)"}</span>
                </Button>
              </div>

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
                        ? "Formats acceptés : .xlsx, .xls, .csv (Nom, Prénom, Email, Téléphone, Département, Promotion, Photo)"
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
                  <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <FileSpreadsheet className="size-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="font-medium text-xs">{fileName}</span>
                      <Badge variant="secondary" className="text-[11px]">
                        {validRows.length} valide(s)
                      </Badge>
                      {invalidRows.length > 0 && (
                        <Badge variant="destructive" className="text-[11px]">
                          {invalidRows.length} erreur(s)
                        </Badge>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 px-2 text-muted-foreground text-xs"
                      onClick={() => {
                        setFileName(null);
                        setParsedRows([]);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                    >
                      <X className="size-3.5" />
                      <span>{locale === "fr" ? "Changer" : "Clear"}</span>
                    </Button>
                  </div>

                  <ScrollArea className="h-48 rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Apprenant</TableHead>
                          <TableHead className="text-xs">Email</TableHead>
                          <TableHead className="text-xs">Promotion</TableHead>
                          <TableHead className="text-right text-xs">Statut</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parsedRows.slice(0, 50).map((row, idx) => (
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
                                  Prêt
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
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigation Buttons */}
        <DialogFooter className="flex flex-row items-center justify-between border-t bg-muted/20 px-6 py-4 sm:justify-between">
          <div>
            {step > 1 ? (
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                className="gap-1.5"
              >
                <ArrowLeft className="size-3.5" />
                <span>{t("common.back", "Retour")}</span>
              </Button>
            ) : (
              <div />
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <Button size="sm" onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)} className="gap-1.5">
                <span>{t("common.confirm", "Continuer")}</span>
                <ArrowRight className="size-3.5" />
              </Button>
            ) : (
              <>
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
                      ? `${locale === "fr" ? "Importer" : "Import"} ${validRows.length} ${locale === "fr" ? "étudiant(s) & Terminer" : "student(s) & Finish"}`
                      : t("onboarding.finishButton", "Enregistrer & Accéder à l'espace")}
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
