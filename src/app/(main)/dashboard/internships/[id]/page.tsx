"use client";

import * as React from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ArrowLeft, Briefcase, ExternalLink, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  type DocumentItem,
  deleteDocumentItemApi,
  fetchDocumentItems,
  getDocumentOpenUrl,
  uploadDocumentFileApi,
} from "../../file-manager/_components/documents.api";
import type { InternshipItem } from "../_components/data";
import { fetchInternships } from "../_components/internships.api";

export default function InternshipDetailPage() {
  const params = useParams<{ id: string }>();
  const internshipId = params?.id;

  const [internship, setInternship] = React.useState<InternshipItem | null>(null);
  const [docs, setDocs] = React.useState<DocumentItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [docTitle, setDocTitle] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);

  const loadData = React.useCallback(async () => {
    if (!internshipId) return;
    try {
      const [all, docList] = await Promise.all([
        fetchInternships(),
        fetchDocumentItems({ entityType: "internship", entityId: internshipId }).catch(() => []),
      ]);
      setInternship(all.find((i) => i.id === internshipId) ?? null);
      setDocs(Array.isArray(docList) ? docList : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [internshipId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !internshipId) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("title", docTitle.trim() || file.name);
    fd.append("entityType", "internship");
    fd.append("entityId", internshipId);
    try {
      await uploadDocumentFileApi(fd);
      setDocTitle("");
      setFile(null);
      toast.success("Document ajouté au stage");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteDoc = async (id: string) => {
    try {
      await deleteDocumentItemApi(id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
      toast.success("Document supprimé");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!internship) {
    return <div className="py-12 text-center text-muted-foreground text-sm">Stage introuvable.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/dashboard/internships"
          className="inline-flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Retour aux Stages et Alternance
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Briefcase className="size-6 text-primary" />
          <h1 className="font-bold text-2xl tracking-tight">{internship.studentName}</h1>
          <Badge variant="outline">{internship.status}</Badge>
        </div>
        <p className="text-muted-foreground text-sm">{internship.companyName}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Informations du stage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Apprenant :</span> {internship.studentName} (
              {internship.studentMatricule})
            </div>
            <div>
              <span className="text-muted-foreground">Entreprise :</span> {internship.companyName}
            </div>
            <div>
              <span className="text-muted-foreground">Période :</span> {internship.startDate} — {internship.endDate}
            </div>
            <div>
              <span className="text-muted-foreground">Responsable de stage :</span> {internship.academicSupervisor}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Objectif</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">{internship.pfeTopic}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Documents du stage ({docs.length})</CardTitle>
          <CardDescription>Demande de stage, convention signée, rapport de stage de l&apos;apprenant.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={(e) => void handleUpload(e)}
            className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-3"
          >
            <div className="space-y-1">
              <Label htmlFor="stg-doc-title" className="text-xs">
                Titre du document
              </Label>
              <Input
                id="stg-doc-title"
                placeholder="ex: Rapport de stage final"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="stg-doc-file" className="text-xs">
                Fichier (PDF, DOC, DOCX...)
              </Label>
              <Input
                id="stg-doc-file"
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.zip"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="h-9 text-xs"
                required
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" size="sm" className="w-full gap-1.5">
                <Upload className="size-3.5" />
                Téléverser
              </Button>
            </div>
          </form>

          {docs.length === 0 ? (
            <div className="py-6 text-center text-muted-foreground text-xs">Aucun document rattaché à ce stage.</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {docs.map((d) => {
                const url = getDocumentOpenUrl(d);
                return (
                  <Card key={d.id}>
                    <CardContent className="flex items-center justify-between gap-2 p-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="size-4 shrink-0 text-primary" />
                        <span className="truncate font-medium text-xs">{d.title}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button asChild size="icon" variant="ghost" className="size-7">
                          <a href={url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="size-3.5" />
                          </a>
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7 text-destructive"
                          onClick={() => void handleDeleteDoc(d.id)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
