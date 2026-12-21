"use client";

import * as React from "react";

import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import type { CreateDepartmentPayload } from "./departments.api";

interface CreateDepartmentDialogProps {
  onAddDepartment: (payload: CreateDepartmentPayload) => Promise<boolean>;
}

export function CreateDepartmentDialog({ onAddDepartment }: CreateDepartmentDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      toast.error("Champs obligatoires manquants", {
        description: "Veuillez renseigner le code et le nom du département.",
      });
      return;
    }

    setIsSubmitting(true);
    const ok = await onAddDepartment({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      description: description.trim() || "Département académique et filières métiers.",
    });
    setIsSubmitting(false);

    if (ok) {
      setCode("");
      setName("");
      setDescription("");
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="size-4" />
          Nouveau département
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[520px]">
        <form onSubmit={(e) => void handleSubmit(e)}>
          <DialogHeader>
            <DialogTitle>Créer un département académique</DialogTitle>
            <DialogDescription>
              Définissez un nouveau domaine de formation pour y rattacher vos filières métiers.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="dept-code">Code *</Label>
                <Input
                  id="dept-code"
                  placeholder="ex: TIC"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dept-name">Nom du département *</Label>
                <Input
                  id="dept-name"
                  placeholder="ex: TIC / ICT"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dept-description">Mission pédagogique & périmètre</Label>
              <Textarea
                id="dept-description"
                rows={3}
                placeholder="Brève description des filières et spécialités couvertes par ce département..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isSubmitting}>
              Annuler
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Création..." : "Créer le département"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
