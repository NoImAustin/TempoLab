"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { createRepertoireAction } from "@/server/actions/repertoire-actions";

export function CreateRepertoireButton({ label = "New repertoire" }: { label?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<"white" | "black">("white");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await createRepertoireAction({ name, color, description });
      if (!result.ok || !result.repertoireId) {
        setError(result.error ?? "Could not create the repertoire.");
        return;
      }
      setOpen(false);
      setName("");
      setDescription("");
      router.push(`/repertoire/${result.repertoireId}`);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Create a repertoire"
        description="A repertoire is a set of lines you intend to play. Build one for each colour."
      >
        <div className="space-y-3">
          <Field label="Name" htmlFor="rep-name">
            <Input
              id="rep-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. White — 1.e4 main lines"
              autoFocus
            />
          </Field>
          <Field label="Colour" htmlFor="rep-color">
            <Select
              id="rep-color"
              value={color}
              onChange={(event) => setColor(event.target.value as "white" | "black")}
            >
              <option value="white">White</option>
              <option value="black">Black</option>
            </Select>
          </Field>
          <Field label="Description" htmlFor="rep-description" hint="Optional. What is this repertoire for?">
            <Textarea
              id="rep-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Club-level repertoire, avoiding heavy main-line theory…"
              className="min-h-[76px]"
            />
          </Field>
          {error && <p className="text-[11px] text-negative">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={submit} disabled={pending || name.trim().length < 2}>
              {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Create repertoire
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
