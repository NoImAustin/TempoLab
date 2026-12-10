import * as React from "react";
import { cn } from "@/lib/utils";

const variants = {
  neutral: "border-line bg-raised text-muted",
  gold: "border-gold/25 bg-gold/10 text-gold",
  positive: "border-positive/25 bg-positive/10 text-positive",
  negative: "border-negative/25 bg-negative/10 text-negative",
  info: "border-info/25 bg-info/10 text-info",
  outline: "border-line bg-transparent text-muted",
} as const;

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: keyof typeof variants;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5 tracking-wide",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ResultBadge({
  result,
  subtle = false,
  className,
}: {
  result: string;
  subtle?: boolean;
  className?: string;
}) {
  const label =
    result === "win" ? "1" : result === "loss" ? "0" : result === "draw" ? "½" : "?";
  const tone =
    result === "win"
      ? "border-positive/25 bg-positive/10 text-positive"
      : result === "loss"
        ? "border-negative/25 bg-negative/10 text-negative"
        : result === "draw"
          ? "border-line bg-raised text-muted"
          : "border-line bg-transparent text-muted";
  return (
    <span
      className={cn(
        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[12px] font-semibold tabular-nums",
        tone,
        subtle && "h-6 w-6 border-0 bg-transparent",
        className,
      )}
      title={result}
    >
      {label}
    </span>
  );
}
