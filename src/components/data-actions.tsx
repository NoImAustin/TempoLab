"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Loader2, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadSampleGamesAction } from "@/server/actions/sync-actions";
import { scanPuzzlesAction } from "@/server/actions/puzzle-actions";
import { cn } from "@/lib/utils";

export function SampleDataButton({
  className,
  variant = "secondary",
}: {
  className?: string;
  variant?: "primary" | "secondary" | "outline";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className={cn("inline-flex flex-col items-start gap-1.5", className)}>
      <Button
        variant={variant}
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await loadSampleGamesAction();
            setMessage(result.message);
            router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FlaskConical className="h-3.5 w-3.5" />}
        {pending ? "Loading sample…" : "Load historical sample"}
      </Button>
      {message && <span className="text-[10.5px] text-muted">{message}</span>}
    </div>
  );
}

export function ScanPuzzlesButton({ remaining }: { remaining?: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-1.5">
      <Button
        variant="secondary"
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await scanPuzzlesAction();
            setMessage(
              result.ok
                ? `Scanned ${result.scanned} game${result.scanned === 1 ? "" : "s"}; added ${result.generated} position${result.generated === 1 ? "" : "s"}.`
                : result.error ?? "Scanning failed.",
            );
            router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ScanSearch className="h-3.5 w-3.5" />}
        {pending ? "Scanning games…" : `Scan${remaining ? ` ${remaining}` : ""} more games`}
      </Button>
      {message && <span className="text-[10.5px] text-muted">{message}</span>}
    </div>
  );
}
