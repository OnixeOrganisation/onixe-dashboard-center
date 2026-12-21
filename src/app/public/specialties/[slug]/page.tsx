import { notFound } from "next/navigation";

import { BookOpen, Clock, Layers } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005").replace(/\/$/, "");

interface PublicSpecialty {
  code: string;
  name: string;
  nameEn?: string;
  description?: string;
  diplomaType: string;
  durationMonths: number;
  project?: { title: string; description?: string };
  modules: Array<{
    id: string;
    order: number;
    code: string;
    title: string;
    description?: string;
    totalHours: number;
    coefficient: number;
    sessions: Array<{ id: string; order: number; title: string; durationHours: number }>;
  }>;
}

async function getSpecialty(slug: string): Promise<PublicSpecialty | null> {
  try {
    const res = await fetch(`${API_BASE}/public/specialties/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

export default async function PublicSpecialtyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const spec = await getSpecialty(slug);
  if (!spec) notFound();

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="space-y-2 border-b pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{spec.code}</Badge>
          <Badge>{spec.diplomaType}</Badge>
          <span className="inline-flex items-center gap-1 text-muted-foreground text-xs">
            <Clock className="size-3.5" />
            {spec.durationMonths} mois
          </span>
        </div>
        <h1 className="font-bold text-3xl tracking-tight">{spec.name}</h1>
        {spec.nameEn && <p className="text-muted-foreground text-sm">{spec.nameEn}</p>}
        {spec.description && <p className="pt-2 text-sm">{spec.description}</p>}
      </div>

      {spec.project && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Projet global de la spécialité</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <div className="font-semibold">{spec.project.title}</div>
            {spec.project.description && (
              <p className="mt-1 text-muted-foreground text-xs">{spec.project.description}</p>
            )}
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        <h2 className="flex items-center gap-2 font-semibold text-xl">
          <BookOpen className="size-5 text-primary" />
          Programme et modules ({spec.modules.length})
        </h2>
        {spec.modules.map((m) => (
          <Card key={m.id}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">
                  #{m.order} — {m.title}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-xs">
                    {m.code}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {m.totalHours}h
                  </Badge>
                </div>
              </div>
              {m.description && <CardDescription>{m.description}</CardDescription>}
            </CardHeader>
            {m.sessions.length > 0 && (
              <CardContent className="space-y-1.5 border-t pt-3">
                <div className="flex items-center gap-1.5 font-medium text-muted-foreground text-xs">
                  <Layers className="size-3.5" />
                  Sessions pédagogiques
                </div>
                {m.sessions.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded bg-muted/40 px-3 py-1.5 text-xs">
                    <span>
                      Session {s.order} : {s.title}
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
