import { notFound } from "next/navigation";

import { BookOpen, Calendar, Layers } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005").replace(/\/$/, "");

interface PublicCohort {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  price: number;
  currency: string;
  deliveryMode: string;
  diplomaType?: string;
  specialty: { code: string; name: string; durationMonths: number; diplomaType: string } | null;
  modules: Array<{
    id: string;
    order: number;
    code: string;
    title: string;
    totalHours: number;
    diplomaType: string;
    sessions: Array<{ id: string; order: number; title: string; durationHours: number }>;
  }>;
}

async function getCohort(slug: string): Promise<PublicCohort | null> {
  try {
    const res = await fetch(`${API_BASE}/public/cohorts/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

export default async function PublicCohortPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cohort = await getCohort(slug);
  if (!cohort) notFound();

  const modeLabel =
    cohort.deliveryMode === "online" ? "En ligne" : cohort.deliveryMode === "hybrid" ? "Hybride" : "Présentiel";

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="space-y-2 border-b pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{cohort.code}</Badge>
          {cohort.diplomaType && <Badge>{cohort.diplomaType}</Badge>}
          <Badge variant="secondary">{modeLabel}</Badge>
        </div>
        <h1 className="font-bold text-3xl tracking-tight">{cohort.name}</h1>
        {cohort.specialty && (
          <p className="text-muted-foreground text-sm">
            Spécialité : {cohort.specialty.code} — {cohort.specialty.name} ({cohort.specialty.durationMonths} mois)
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-muted-foreground text-xs uppercase">
              <Calendar className="size-3.5" />
              Période
            </CardTitle>
          </CardHeader>
          <CardContent className="font-semibold text-sm">
            {cohort.startDate} — {cohort.endDate}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">Diplôme visé</CardTitle>
          </CardHeader>
          <CardContent className="font-semibold text-sm">{cohort.diplomaType ?? "Certificat"}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">Frais de formation</CardTitle>
          </CardHeader>
          <CardContent className="font-semibold text-sm">
            {cohort.price > 0 ? `${cohort.price.toLocaleString()} ${cohort.currency}` : "Nous contacter"}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <h2 className="flex items-center gap-2 font-semibold text-xl">
          <BookOpen className="size-5 text-primary" />
          Modules inclus ({cohort.modules.length})
        </h2>
        {cohort.modules.map((m) => (
          <Card key={m.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">
                  #{m.order} — {m.title}
                </CardTitle>
                <Badge variant="outline" className="text-xs">
                  {m.totalHours}h
                </Badge>
              </div>
            </CardHeader>
            {m.sessions.length > 0 && (
              <CardContent className="space-y-1 border-t pt-3">
                <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
                  <Layers className="size-3.5" />
                  Sessions
                </div>
                {m.sessions.map((s) => (
                  <div key={s.id} className="flex justify-between rounded bg-muted/40 px-3 py-1.5 text-xs">
                    <span>
                      {s.order}. {s.title}
                    </span>
                    <span className="text-muted-foreground">{s.durationHours}h</span>
                  </div>
                ))}
              </CardContent>
            )}
          </Card>
        ))}
      </div>
    </main>
  );
}
