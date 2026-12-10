import { Chess } from "chess.js";

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export type PlayerColor = "white" | "black";
export type GameResult = "win" | "loss" | "draw" | "unknown";
export type TimeFormat =
  | "bullet"
  | "blitz"
  | "rapid"
  | "classical"
  | "correspondence"
  | "unknown";

/** True only for a real calendar date (rejects rollovers like 2026-13-45). */
export function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() + 1 === month && d.getUTCDate() === day;
}

/** For a strict YYYY.MM.DD token: "real" | "impossible" | "partial" (contains ??). */
export function classifyPgnDateToken(token: string | null | undefined): "real" | "impossible" | "partial" | "other" {
  if (!token) return "other";
  const t = token.trim();
  if (t.includes("?")) return "partial";
  const m = t.match(/^(\d{4})\.(\d{2})\.(\d{2})$/);
  if (!m) return "other";
  return isRealCalendarDate(Number(m[1]), Number(m[2]), Number(m[3])) ? "real" : "impossible";
}

/**
 * Normalises PGN text for chess.js `loadPgn`: compact exports that pack
 * several [Tag "value"] pairs on one line (or run movetext straight after
 * the last tag) are split onto separate lines, and a blank line is inserted
 * between the header block and the movetext — chess.js rejects header
 * sections that run directly into the moves with a misleading
 * "Invalid move in PGN: [Event" error.
 */
export function pgnForChessJs(raw: string): string {
  const normalized = raw
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/"\]\[/g, '"]\n[')
    .replace(/"\](?=\d+\.)/g, '"]\n');
  const lines = normalized.split("\n");
  const out: string[] = [];
  let inHeaders = true;
  for (const line of lines) {
    const trimmed = line.trim();
    const isHeader = /^\[[A-Za-z0-9_]+\s+".*"\]$/.test(trimmed);
    if (inHeaders && !isHeader && trimmed) {
      if (out.length > 0 && out[out.length - 1].trim()) out.push("");
      inHeaders = false;
    }
    out.push(line);
  }
  return out.join("\n");
}

export function normalizeColorToken(token: string | null | undefined): PlayerColor | null {
  if (!token) return null;
  const v = token.trim().toLowerCase();
  if (v === "white" || v === "w") return "white";
  if (v === "black" || v === "b") return "black";
  return null;
}

export function resultToToken(result: GameResult): string {
  if (result === "win") return "1-0";
  if (result === "loss") return "0-1";
  if (result === "draw") return "1/2-1/2";
  return "*";
}

export function resultForPlayer(
  resultToken: string,
  color: PlayerColor | null,
): GameResult {
  if (!color) return "unknown";
  const token = resultToken.trim();
  if (token === "1/2-1/2" || token === "0.5-0.5" || token === "½-½") return "draw";
  if (token === "*") return "unknown";
  if (token === "1-0") return color === "white" ? "win" : "loss";
  if (token === "0-1") return color === "white" ? "loss" : "win";
  return "unknown";
}

export function scoreForResult(result: GameResult): number | null {
  if (result === "win") return 1;
  if (result === "draw") return 0.5;
  if (result === "loss") return 0;
  return null;
}

export function classifyTimeFormat(
  timeControl: string | null | undefined,
  hint?: string | null,
): TimeFormat {
  const hintValue = (hint ?? "").toLowerCase();
  if (hintValue.includes("bullet")) return "bullet";
  if (hintValue.includes("blitz")) return "blitz";
  if (hintValue.includes("rapid")) return "rapid";
  if (hintValue.includes("classical")) return "classical";
  if (!timeControl) return "unknown";
  if (timeControl.includes("/")) return "correspondence";
  const dash = timeControl.split("+");
  const base = Number.parseInt(dash[0] ?? "", 10);
  if (!Number.isFinite(base) || base <= 0) return "unknown";
  const increment = Number.parseInt(dash[1] ?? "0", 10) || 0;
  const estimated = base + increment * 40;
  if (estimated < 180) return "bullet";
  if (estimated < 600) return "blitz";
  if (estimated < 1800) return "rapid";
  return "classical";
}

export function formatTimeControl(timeControl: string | null | undefined): string {
  if (!timeControl) return "Not specified";
  if (timeControl.includes("/")) return "Correspondence";
  const [baseRaw, incRaw] = timeControl.split("+");
  const base = Number.parseInt(baseRaw ?? "", 10);
  if (!Number.isFinite(base) || base <= 0) return timeControl;
  const minutes = Math.floor(base / 60);
  const seconds = base % 60;
  const baseLabel = minutes > 0 ? `${minutes} min` : `${seconds}s`;
  const inc = Number.parseInt(incRaw ?? "0", 10) || 0;
  return inc > 0 ? `${baseLabel} + ${inc}s` : baseLabel;
}

export function materialFromFen(fen: string): number {
  const values: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  const board = fen.split(" ")[0] ?? "";
  let white = 0;
  let black = 0;
  for (const char of board) {
    const lower = char.toLowerCase();
    const value = values[lower];
    if (!value) continue;
    if (char === lower) black += value;
    else white += value;
  }
  return white - black;
}

export function uciOf(move: { from: string; to: string; promotion?: string }): string {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

export function isLegalFen(fen: string): boolean {
  try {
    new Chess(fen);
    return true;
  } catch {
    return false;
  }
}

export function detectPlayerColorFromHeaders(
  headers: Record<string, string>,
  identities: string[],
): PlayerColor | null {
  const identitySet = new Set(
    identities
      .map((v) => v.trim().toLowerCase())
      .filter((v) => v.length >= 2),
  );
  if (identitySet.size === 0) return null;
  const white = (headers.White ?? "").trim().toLowerCase();
  const black = (headers.Black ?? "").trim().toLowerCase();
  const whiteMatch = identitySet.has(white);
  const blackMatch = identitySet.has(black);
  if (whiteMatch && !blackMatch) return "white";
  if (blackMatch && !whiteMatch) return "black";
  return null;
}

export function parseResultToken(result: string | null | undefined): string {
  const token = (result ?? "*").trim();
  if (["1-0", "0-1", "1/2-1/2", "*"].includes(token)) return token;
  const lower = token.toLowerCase();
  if (lower === "win" || lower === "white") return "1-0";
  if (lower === "loss" || lower === "black") return "0-1";
  if (lower === "draw") return "1/2-1/2";
  return "*";
}

export function buildPgn(
  headers: Record<string, string>,
  sanMoves: string[],
  resultToken: string,
): string {
  const headerLines = Object.entries(headers)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `[${key} "${String(value).replace(/"/g, '\\"')}"]`);
  const moves: string[] = [];
  sanMoves.forEach((san, index) => {
    if (index % 2 === 0) moves.push(`${Math.floor(index / 2) + 1}.`);
    moves.push(san);
  });
  moves.push(resultToken);
  return `${headerLines.join("\n")}\n\n${moves.join(" ")}\n`;
}

export function movesFromPgn(pgn: string): {
  san: string;
  fenBefore: string;
  fenAfter: string;
  from: string;
  to: string;
  color: PlayerColor;
}[] {
  const chess = new Chess();
  chess.loadPgn(pgnForChessJs(pgn));
  return chess.history({ verbose: true }).map((move) => ({
    san: move.san,
    fenBefore: move.before,
    fenAfter: move.after,
    from: move.from,
    to: move.to,
    color: move.color === "w" ? "white" : "black",
  }));
}

export function openingFamily(opening: string | null | undefined): string {
  if (!opening) return "Unknown opening";
  return opening.split(":")[0]?.split(" - ")[0]?.trim() || opening;
}
