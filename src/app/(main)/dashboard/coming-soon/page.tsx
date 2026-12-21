"use client";

import * as React from "react";

import { CheckSquare, FileSignature, Mail, MessageSquare, Receipt, Send } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiClient } from "@/lib/api-client";

const UPCOMING_FEATURES = [
  {
    key: "invoice-designer",
    title: "Concepteur de Factures",
    description: "Personnalisation complète de vos modèles de factures, reçus et mentions légales.",
    icon: Receipt,
  },
  {
    key: "document-studio",
    title: "Studio Documents",
    description: "Générateur d'attestations, certificats de scolarité et courriers officiels dynamiques.",
    icon: FileSignature,
  },
  {
    key: "messaging-chat",
    title: "Messagerie & Chat",
    description: "Échanges instantanés entre la direction, les formateurs et les apprenants du centre.",
    icon: MessageSquare,
  },
  {
    key: "institutional-mail",
    title: "Courrier Institutionnel",
    description: "Boîte e-mail unifiée et diffusion d'annonces officielles par promotion.",
    icon: Mail,
  },
  {
    key: "tasks-workflows",
    title: "Tâches & Workflows",
    description: "Suivi des tâches administratives, rappels et circuits de validation internes.",
    icon: CheckSquare,
  },
];

export default function ComingSoonPage() {
  const [senderName, setSenderName] = React.useState("");
  const [featureKey, setFeatureKey] = React.useState(UPCOMING_FEATURES[0].key);
  const [message, setMessage] = React.useState("");
  const [isSending, setIsSending] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setIsSending(true);
    try {
      await apiClient("centre/support/feature-request", {
        method: "POST",
        body: JSON.stringify({
          senderName: senderName.trim() || undefined,
          featureKey,
          message: message.trim(),
        }),
      });
      setMessage("");
      toast.success("Demande envoyée au support Onixe", {
        description: "Nous avons bien enregistré votre priorité de développement.",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-bold text-2xl tracking-tight">Bientôt disponible</h1>
        <p className="text-muted-foreground text-sm">
          Ces fonctionnalités sont en cours de développement pour votre centre de formation.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {UPCOMING_FEATURES.map((feat) => {
          const Icon = feat.icon;
          return (
            <Card key={feat.key} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex size-9 items-center justify-center rounded-md border bg-muted/40">
                    <Icon className="size-4 text-primary" />
                  </div>
                  <Badge variant="secondary" className="text-[11px]">
                    Bientôt disponible
                  </Badge>
                </div>
                <CardTitle className="text-base">{feat.title}</CardTitle>
                <CardDescription className="text-xs leading-relaxed">{feat.description}</CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Nous contacter — Prioriser une fonctionnalité</CardTitle>
          <CardDescription>
            Indiquez au support Onixe les fonctionnalités que votre centre souhaite voir arriver en priorité.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cs-sender">Votre nom / centre</Label>
                <Input
                  id="cs-sender"
                  placeholder="ex: Direction pédagogique"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cs-feat">Fonctionnalité souhaitée *</Label>
                <Select value={featureKey} onValueChange={setFeatureKey}>
                  <SelectTrigger id="cs-feat" className="w-full min-w-0">
                    <SelectValue className="truncate" />
                  </SelectTrigger>
                  <SelectContent>
                    {UPCOMING_FEATURES.map((f) => (
                      <SelectItem key={f.key} value={f.key}>
                        {f.title}
                      </SelectItem>
                    ))}
                    <SelectItem value="other">Autre besoin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cs-msg">Message *</Label>
              <Textarea
                id="cs-msg"
                rows={4}
                placeholder="Décrivez votre besoin prioritaire..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={isSending} className="gap-2">
              <Send className="size-4" />
              Envoyer au support Onixe
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
