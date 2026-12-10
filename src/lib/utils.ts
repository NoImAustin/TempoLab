import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid() {
  return crypto.randomUUID();
}

export function safeJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function percent(value: number, digits = 0) {
  return `${value.toFixed(digits)}%`;
}

export function scorePercent(wins: number, draws: number, total: number) {
  if (total === 0) return null;
  return ((wins + draws * 0.5) / total) * 100;
}

export function average(values: Array<number | null | undefined>) {
  const defined = values.filter((v): v is number => typeof v === "number");
  if (defined.length === 0) return null;
  return defined.reduce((a, b) => a + b, 0) / defined.length;
}

export function formatDate(value: Date | string | number, opts?: Intl.DateTimeFormatOptions) {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...opts,
  }).format(date);
}

export function formatShortDate(value: Date | string | number) {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

export function formatMonth(value: Date | string | number) {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(date);
}

export function timeAgo(value: Date | string | number) {
  const date = value instanceof Date ? value : new Date(value);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(date);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function titleCase(value: string) {
  return value
    .split(" ")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

export const RESULT_LABELS: Record<string, string> = {
  win: "Win",
  loss: "Loss",
  draw: "Draw",
  unknown: "Unknown",
};

export const SOURCE_LABELS: Record<string, string> = {
  chesscom: "Chess.com",
  lichess: "Lichess",
  pgn: "PGN import",
  manual: "Manual",
  sample: "Sample",
};

export const FORMAT_LABELS: Record<string, string> = {
  bullet: "Bullet",
  blitz: "Blitz",
  rapid: "Rapid",
  classical: "Classical",
  correspondence: "Correspondence",
  unknown: "Unknown",
};

export function resultTone(result: string) {
  if (result === "win") return "text-positive";
  if (result === "loss") return "text-negative";
  if (result === "draw") return "text-muted";
  return "text-muted";
}

export function resultDot(result: string) {
  if (result === "win") return "bg-positive";
  if (result === "loss") return "bg-negative";
  if (result === "draw") return "bg-muted/60";
  return "bg-line";
}
