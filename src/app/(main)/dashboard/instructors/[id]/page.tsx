"use client";

import * as React from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ArrowLeft, Loader2, UserCheck } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import type { InstructorItem } from "../_components/data";
import { fetchInstructors } from "../_components/instructors.api";

export default function InstructorDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [instructor, setInstructor] = React.useState<InstructorItem | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetchInstructors()
      .then((list) => setInstructor(list.find((i) => i.id === id) ?? null))
      .catch((err) => toast.error(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!instructor) {
    return <div className="py-12 text-center text-muted-foreground text-sm">Formateur introuvable.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/dashboard/instructors"
          className="inline-flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Retour aux formateurs
        </Link>
        <div className="flex items-center gap-2">
          <UserCheck className="size-6 text-primary" />
          <h1 className="font-bold text-2xl tracking-tight">{instructor.name}</h1>
          <Badge variant="outline">{instructor.status}</Badge>
        </div>
        <p className="text-muted-foreground text-sm">{instructor.email}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Profil & Coordonnées</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Matricule :</span> {instructor.matricule}
            </div>
            <div>
              <span className="text-muted-foreground">Contact :</span> {instructor.phone || "—"}
            </div>
            <div>
              <span className="text-muted-foreground">Email :</span> {instructor.email}
            </div>
            <div>
              <span className="text-muted-foreground">Département / Filière :</span> {instructor.department || "—"}
            </div>
            <div>
              <span className="text-muted-foreground">Charge max :</span> {instructor.maxWeeklyHours}h / sem.
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Assignations pédagogiques</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {instructor.assignedCourses?.length ? (
              instructor.assignedCourses.map((c) => (
                <Badge key={c} variant="secondary">
                  {c}
                </Badge>
              ))
            ) : (
              <span className="text-muted-foreground text-xs">Aucune assignation enregistrée.</span>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
