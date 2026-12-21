"use client";

import * as React from "react";

import { AlertCircle, ArrowUp, BookOpen, Building2, Clock, GraduationCap, RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslation } from "@/lib/i18n/i18n-context";

import { type AcademyOverview, fetchAcademyOverview } from "./academy.api";

export function KpiCards() {
  const { t, locale } = useTranslation();
  const [overview, setOverview] = React.useState<AcademyOverview | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadOverview = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAcademyOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("academy.kpis.loadError"));
      setOverview(null);
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    void loadOverview();

    const handleRefresh = () => {
      void loadOverview();
    };
    window.addEventListener("onixe:data-updated", handleRefresh);
    return () => {
      window.removeEventListener("onixe:data-updated", handleRefresh);
    };
  }, [loadOverview]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="size-4 rounded" />
            </div>
            <Skeleton className="h-8 w-16" />
            <Skeleton className="ml-auto h-3 w-32" />
          </Card>
        ))}
      </div>
    );
  }

  if (error || !overview) {
    return (
      <Card className="border-destructive/40 bg-destructive/5">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-5">
          <div className="flex items-center gap-2.5 text-sm">
            <AlertCircle className="size-4 shrink-0 text-destructive" />
            <span>{error || t("academy.kpis.loadError")}</span>
          </div>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => void loadOverview()}>
            <RefreshCw className="size-3.5" />
            {t("academy.kpis.retry")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <section className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="font-medium text-sm">{t("academy.kpis.enrolled")}</CardTitle>
            <CardAction>
              <GraduationCap className="size-4 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-3xl text-foreground leading-none tracking-tight">
                {overview.totalActiveStudents}
              </span>
              <Badge className="rounded-sm border-emerald-600/50 bg-emerald-500/10 px-1 font-normal text-emerald-700 text-xs dark:border-emerald-800/50 dark:bg-emerald-500/15 dark:text-emerald-300">
                <ArrowUp className="size-3" />
                {t("academy.kpis.active")}
              </Badge>
            </div>
            <div className="mt-1 text-right text-muted-foreground text-xs">
              {locale === "fr"
                ? `sur ${overview.totalActiveCohorts} cohorte(s) active(s)`
                : `across ${overview.totalActiveCohorts} active cohorts`}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-medium text-sm">{t("academy.kpis.attendance")}</CardTitle>
            <CardAction>
              <Clock className="size-4 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-3xl text-foreground leading-none tracking-tight">
                {overview.overallAttendanceRate}%
              </span>
              <Badge className="rounded-sm border-emerald-600/50 bg-emerald-500/10 px-1 font-normal text-emerald-700 text-xs dark:border-emerald-800/50 dark:bg-emerald-500/15 dark:text-emerald-300">
                <ArrowUp className="size-3" />
                {overview.retentionRatePercent}% {t("academy.kpis.retention")}
              </Badge>
            </div>
            <div className="mt-1 text-right text-muted-foreground text-xs">
              {locale === "fr"
                ? `${overview.atRiskStudentsCount} apprenant(s) à accompagner`
                : `${overview.atRiskStudentsCount} learner(s) needing support`}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-medium text-sm">{t("academy.kpis.curriculum")}</CardTitle>
            <CardAction>
              <BookOpen className="size-4 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col">
            <div className="text-3xl text-foreground leading-none tracking-tight">{overview.totalCourses}</div>
            <div className="mt-1 text-right text-muted-foreground text-xs">
              {locale === "fr"
                ? `${overview.totalExams} examen(s) et délibérations planifiés`
                : `${overview.totalExams} exams & deliberations scheduled`}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-medium text-sm">{t("academy.kpis.departments")}</CardTitle>
            <CardAction>
              <Building2 className="size-4 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col">
            <div className="text-3xl text-foreground leading-none tracking-tight">{overview.totalDepartments}</div>
            <div className="mt-1 text-right text-muted-foreground text-xs">
              {locale === "fr"
                ? `${overview.totalActiveCohorts} cohorte(s) active(s)`
                : `${overview.totalActiveCohorts} active cohort(s)`}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
