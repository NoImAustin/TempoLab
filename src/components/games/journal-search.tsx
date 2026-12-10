"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/field";

/**
 * Live journal search: debounces keystrokes (400ms) into a single
 * router.replace navigation, preserving the other active filters and
 * resetting to page 1. The surrounding <form> still submits natively
 * (Enter / Search button) when JS-driven navigation is not in play, and
 * the input keeps name="q" so the page works without hydration.
 */
export function JournalSearchInput({
  initialQuery,
  result,
  color,
  source,
  format,
  opening,
}: {
  initialQuery: string;
  result: string;
  color: string;
  source: string;
  format: string;
  opening: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [pending, setPending] = useState(false);
  const timerRef = useRef<number | null>(null);
  const paramsRef = useRef({ result, color, source, format, opening });
  paramsRef.current = { result, color, source, format, opening };

  // Sync when the URL query changes externally (e.g. "Clear filters").
  const lastExternalRef = useRef(initialQuery);
  useEffect(() => {
    if (initialQuery !== lastExternalRef.current) {
      lastExternalRef.current = initialQuery;
      setValue(initialQuery);
    }
  }, [initialQuery]);

  function pushQuery(next: string) {
    const params = new URLSearchParams();
    const p = paramsRef.current;
    if (next.trim()) params.set("q", next.trim().slice(0, 80));
    if (p.result !== "all") params.set("result", p.result);
    if (p.color !== "all") params.set("color", p.color);
    if (p.source !== "all") params.set("source", p.source);
    if (p.format !== "all") params.set("format", p.format);
    if (p.opening) params.set("opening", p.opening);
    const qs = params.toString();
    router.replace(qs ? `/games?${qs}` : "/games", { scroll: false });
  }

  function schedule(next: string) {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setPending(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setPending(false);
      if (next.trim().slice(0, 80) !== initialQuery.trim()) {
        lastExternalRef.current = next.trim().slice(0, 80);
        pushQuery(next);
      }
    }, 400);
  }

  function cancelScheduled() {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setPending(false);
  }

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  return (
    <div className="relative">
      <Input
        name="q"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          schedule(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            // Let the enclosing form submit natively; skip the debounce.
            cancelScheduled();
          }
          if (event.key === "Escape") {
            cancelScheduled();
            setValue("");
            lastExternalRef.current = "";
            pushQuery("");
          }
        }}
        placeholder="Search opponent, opening, event, notes…"
        aria-label="Search games"
        className="h-8 pl-8 pr-8 text-[12px]"
      />
      {pending && (
        <Loader2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-muted" />
      )}
    </div>
  );
}
