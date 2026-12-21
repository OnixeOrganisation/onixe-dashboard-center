"use client";

import * as React from "react";

import { useParams } from "next/navigation";

import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005").replace(/\/$/, "");

interface InviteInfo {
  id: string;
  kind: "student" | "staff";
  status: string;
  cohortName?: string;
  roleName?: string;
  recipientName?: string;
  email?: string;
  centerName: string;
}

export default function StudentInvitePage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;
  const [info, setInfo] = React.useState<InviteInfo | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [password, setPassword] = React.useState("");
  const [accepted, setAccepted] = React.useState(false);

  React.useEffect(() => {
    if (!token) return;
    void fetch(`${API_BASE}/public/invitations/${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setInfo(json?.data ?? null))
      .finally(() => setLoading(false));
  }, [token]);

  const accept = async (provider: "credentials" | "google") => {
    try {
      const res = await fetch(`${API_BASE}/public/invitations/${encodeURIComponent(token)}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, password: provider === "credentials" ? password : undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Erreur lors de l'activation");
      setAccepted(true);
      toast.success("Invitation acceptée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (!info) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Lien d&apos;invitation invalide</CardTitle>
            <CardDescription>Ce lien a expiré ou n&apos;existe plus.</CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <Badge variant="outline" className="mb-2 w-fit">
            Invitation Apprenant
          </Badge>
          <CardTitle>Rejoindre {info.centerName}</CardTitle>
          <CardDescription>
            {info.cohortName
              ? `Cohorte assignée : ${info.cohortName}`
              : "Activez votre compte pour accéder à votre espace de formation."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {accepted || info.status === "accepted" ? (
            <div className="flex flex-col items-center gap-2 py-4 text-center">
              <CheckCircle2 className="size-10 text-emerald-500" />
              <p className="font-medium text-sm">Votre compte est activé pour cette cohorte.</p>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="inv-pw">Créer un mot de passe</Label>
                <Input
                  id="inv-pw"
                  type="password"
                  placeholder="Minimum 6 caractères"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button className="w-full" onClick={() => void accept("credentials")} disabled={password.length < 6}>
                Créer mon compte apprenant
              </Button>
              <Button className="w-full" variant="outline" onClick={() => void accept("google")}>
                Continuer avec Google
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
