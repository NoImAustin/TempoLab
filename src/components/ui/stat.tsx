import * as React from "react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  detail,
  icon,
  tone = "default",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  detail?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "default" | "gold" | "positive" | "negative";
  className?: string;
}) {
  const toneClass =
    tone === "gold"
      ? "text-gold"
      : tone === "positive"
        ? "text-positive"
        : tone === "negative"
          ? "text-negative"
          : "text-cream";
  return (
    <div
      className={cn(
        "group rounded-xl border border-line/80 bg-surface p-4 transition-colors hover:border-line",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{label}</p>
        {icon && <span className="text-muted/80">{icon}</span>}
      </div>
      <p className={cn("mt-2.5 text-[26px] font-semibold leading-none tracking-tight tabular-nums", toneClass)}>
        {value}
      </p>
      {hint && <div className="mt-2 text-[12px] text-muted">{hint}</div>}
      {detail && <div className="mt-1 text-[11px] text-muted/70">{detail}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "gold",
  className,
  height = "h-1.5",
}: {
  value: number;
  tone?: "gold" | "positive" | "negative" | "info" | "muted";
  className?: string;
  height?: string;
}) {
  const colors = {
    gold: "bg-gold",
    positive: "bg-positive",
    negative: "bg-negative",
    info: "bg-info",
    muted: "bg-muted/40",
  };
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-white/[0.06]", height, className)}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", colors[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-line/70", className)} />;
}
