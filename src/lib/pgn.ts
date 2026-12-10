import { Chess } from "chess.js";
import { createHash } from "node:crypto";
import {
  classifyPgnDateToken,
  classifyTimeFormat,
  detectPlayerColorFromHeaders,
  pgnForChessJs,
  type PlayerColor,
  type TimeFormat,
} from "@/lib/chess-utils";

export type ParsedHeaders = Record<string, string>;

export type MatePuzzleCandidate = {
  fen: string;
  ply: number;
  solutionsUci: string[];
  solutionSan: string;
  playedMove: string;
};

export type MateStats = {
  chances: number;
  missed: number;
  puzzles: MatePuzzleCandidate[];
};

export type ParsedGame = {
  rawPgn: string;
  headers: ParsedHeaders;
  resultToken: string;
  playedAt: Date;
  white: string;
  black: string;
  whiteRating: number | null;
  blackRating: number | null;
  opening: string | null;
  openingVariation: string | null;
  eco: string | null;
  timeControl: string | null;
  timeFormat: TimeFormat;
  termination: string | null;
  event: string | null;
  site: string | null;
  url: string | null;
  sourceGameId: string | null;
  fingerprint: string;
  moveCount: number;
  mateStats: MateStats | null;
};

export type ParseOptions = {
  playerColor?: PlayerColor | null;
  identities?: string[];
  sourceIsPlatform?: boolean;
  fallbackDate?: Date;
  scanMates?: boolean;
};

const HEADER_REGEX = /^\[([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm;

function parseHeaders(raw: string): ParsedHeaders {
  const headers: ParsedHeaders = {};
  HEADER_REGEX.lastIndex = 0;
  for (const match of raw.matchAll(HEADER_REGEX)) {
    const key = match[1];
    const value = (match[2] ?? "").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    headers[key] = value;
  }
  return headers;
}

/**
 * Splits a PGN database into individual games using header-block boundaries.
 * Each game begins with its tag pair section; movetext that follows is grouped
 * with those headers.
 */
export function splitPgnGames(input: string): string[] {
  const normalized = input
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    // Tolerate compact exports that pack several [Tag "value"] pairs on one line.
    .replace(/"\]\[/g, '"]\n[')
    .replace(/"\](\d+\.)/g, '"]\n$1')
    .trim();
  if (!normalized) return [];

  const games: string[] = [];
  let current: string[] = [];
  let seenMovetext = false;

  const flush = () => {
    const text = current.join("\n").trim();
    HEADER_REGEX.lastIndex = 0;
    if (text && HEADER_REGEX.test(text)) {
      games.push(text);
    }
    HEADER_REGEX.lastIndex = 0;
    current = [];
    seenMovetext = false;
  };

  for (const line of normalized.split("\n")) {
    const trimmed = line.trim();
    const isHeader = /^\[[A-Za-z0-9_]+\s+".*"\]$/.test(trimmed);
    if (isHeader && seenMovetext) {
      flush();
    }
    current.push(line);
    if (!isHeader && trimmed.length > 0 && !trimmed.startsWith(";") && !trimmed.startsWith("%")) {
      seenMovetext = true;
    }
  }
  flush();

  if (games.length === 0 && normalized.includes("[Event")) {
    return [normalized];
  }

  return games;
}

function cleanInt(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value.replace(/[^\d-]/g, ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function validDateToken(value: string | undefined): boolean {
  return classifyPgnDateToken(value) === "real";
}

function invalidDateToken(headers: ParsedHeaders): string | null {
  for (const key of ["UTCDate", "Date"] as const) {
    const token = headers[key];
    if (token && classifyPgnDateToken(token) === "impossible") return token;
  }
  return null;
}

export function friendlyPgnError(message: string): string {
  if (/invalid move/i.test(message)) {
    return 'Could not read the moves in this game. Check that each [Tag "value"] is on its own line and the moves use standard notation (for example: 1. e4 e5 2. Nf3).';
  }
  // Never echo a truncated mid-token fragment back to the user.
  const cleaned = message.replace(/\s+/g, " ").trim();
  return cleaned.length > 180 ? `${cleaned.slice(0, 177).split(" ").slice(0, -1).join(" ")}…` : cleaned;
}

function parsePlayedAt(headers: ParsedHeaders, fallback: Date): Date {
  const utcDate = headers.UTCDate;
  const date = headers.Date;
  const source = validDateToken(utcDate) ? utcDate : validDateToken(date) ? date : null;

  if (source) {
    const [y, m, d] = source.split(".").map((v) => Number.parseInt(v, 10));
    const time = headers.UTCTime;
    let hours = 12;
    let minutes = 0;
    let seconds = 0;
    if (time && /^\d{2}:\d{2}:\d{2}$/.test(time)) {
      [hours, minutes, seconds] = time.split(":").map((v) => Number.parseInt(v, 10));
    }
    const parsed = new Date(Date.UTC(y, m - 1, d, hours, minutes, seconds));
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  if (headers.Year && /^\d{4}$/.test(headers.Year)) {
    return new Date(Date.UTC(Number.parseInt(headers.Year, 10), 0, 1, 12));
  }

  return fallback;
}

function deriveOpening(headers: ParsedHeaders): { opening: string | null; variation: string | null } {
  let opening = headers.Opening?.trim() || null;
  const variation = headers.Variation?.trim() || null;

  if (!opening && headers.ECOUrl) {
    const match = headers.ECOUrl.match(/\/openings\/([^/?#]+)/);
    if (match?.[1]) {
      opening = decodeURIComponent(match[1])
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }

  if (opening && variation && !opening.toLowerCase().includes(variation.toLowerCase())) {
    opening = `${opening}: ${variation}`;
  }

  return { opening, variation };
}

function normalizedResult(value: string | undefined): string {
  const token = (value ?? "*").trim();
  if (["1-0", "0-1", "1/2-1/2", "*"].includes(token)) return token;
  return "*";
}

function buildFingerprint(parts: {
  white: string;
  black: string;
  playedAt: Date;
  resultToken: string;
  event: string;
  site: string;
  moves: string[];
}): string {
  const canonical = [
    parts.white.trim().toLowerCase(),
    parts.black.trim().toLowerCase(),
    parts.playedAt.toISOString().slice(0, 10),
    parts.resultToken,
    parts.event.trim().toLowerCase(),
    parts.site.trim().toLowerCase(),
    parts.moves.join(" "),
  ].join("|");
  return createHash("sha256").update(canonical).digest("hex");
}

export function scanMateOpportunities(pgn: string, playerColor: PlayerColor): {
  stats: MateStats;
  finalFen: string;
} | null {
  let chess: Chess;
  try {
    chess = new Chess();
    chess.loadPgn(pgnForChessJs(pgn));
  } catch {
    return null;
  }

  const history = chess.history({ verbose: true });
  if (history.length === 0 || history.length > 160) {
    return { stats: { chances: 0, missed: 0, puzzles: [] }, finalFen: chess.fen() };
  }

  let chances = 0;
  let missed = 0;
  const puzzleCandidates: MatePuzzleCandidate[] = [];

  for (let i = 0; i < history.length; i += 1) {
    const move = history[i];
    const moverColor: PlayerColor = i % 2 === 0 ? "white" : "black";
    if (moverColor !== playerColor) continue;

    const position = new Chess(move.before);
    const legalMoves = position.moves({ verbose: true });
    const matingMoves = legalMoves.filter((candidate) => candidate.san.endsWith("#"));
    if (matingMoves.length === 0) continue;

    chances += 1;
    const playedWasMate = matingMoves.some(
      (candidate) =>
        candidate.from === move.from &&
        candidate.to === move.to &&
        (candidate.promotion ?? "") === (move.promotion ?? ""),
    );

    if (!playedWasMate) {
      missed += 1;
      puzzleCandidates.push({
        fen: move.before,
        ply: i + 1,
        solutionsUci: Array.from(
          new Set(matingMoves.map((m) => `${m.from}${m.to}${m.promotion ?? ""}`)),
        ),
        solutionSan: matingMoves.map((m) => m.san).join(" / "),
        playedMove: move.san,
      });
    }
  }

  return { stats: { chances, missed, puzzles: puzzleCandidates }, finalFen: chess.fen() };
}

export function parsePgnGame(raw: string, options: ParseOptions = {}): ParsedGame {
  const headers = parseHeaders(raw);
  const playerColor =
    options.playerColor ??
    (options.identities
      ? detectPlayerColorFromHeaders(headers, options.identities)
      : null);

  let chess: Chess;
  try {
    chess = new Chess();
    chess.loadPgn(pgnForChessJs(raw));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid PGN";
    throw new Error(friendlyPgnError(message));
  }

  const history = chess.history({ verbose: true });
  if (history.length === 0) {
    // Games with no moves (aborted, unplayed) are not useful for analysis.
    // Throw a specific error that callers can handle gracefully.
    throw new Error("PGN contains no moves");
  }

  const badDate = invalidDateToken(headers);
  if (badDate) {
    throw new Error(
      `Invalid PGN date "${badDate}" — that calendar date does not exist. Fix the date (or use ?? for unknown parts) and re-import; TempoLab will not invent a replacement date.`,
    );
  }

  const playedAt = parsePlayedAt(headers, options.fallbackDate ?? new Date());
  const resultToken = normalizedResult(headers.Result);
  const { opening, variation } = deriveOpening(headers);
  const site = headers.Site?.trim() || null;
  const isHttp = site ? /^https?:\/\//i.test(site) : false;
  const sourceGameId = options.sourceIsPlatform && site ? site : null;
  const timeControl = headers.TimeControl?.trim() || null;

  const mateScan =
    playerColor && options.scanMates !== false ? scanMateOpportunities(raw, playerColor) : null;

  return {
    // Store the chess.js-normalised form (blank line after the header block)
    // so the stored PGN always replays cleanly on the review page and exports.
    rawPgn: pgnForChessJs(raw),
    headers,
    resultToken,
    playedAt,
    white: headers.White?.trim() || "Unknown",
    black: headers.Black?.trim() || "Unknown",
    whiteRating: cleanInt(headers.WhiteElo),
    blackRating: cleanInt(headers.BlackElo),
    opening,
    openingVariation: variation,
    eco: headers.ECO?.trim() || null,
    timeControl,
    timeFormat: classifyTimeFormat(timeControl, headers.Event ?? headers.TimeControl),
    termination: headers.Termination?.trim() || null,
    event: headers.Event?.trim() || null,
    site,
    url: isHttp ? site : null,
    sourceGameId,
    fingerprint: buildFingerprint({
      white: headers.White ?? "Unknown",
      black: headers.Black ?? "Unknown",
      playedAt,
      resultToken,
      event: headers.Event ?? "",
      site: headers.Site ?? "",
      moves: history.map((m) => m.san),
    }),
    moveCount: history.length,
    mateStats: mateScan?.stats ?? null,
  };
}

export function summarizePgnForPreview(raw: string) {
  const headers = parseHeaders(raw);
  let moveCount = 0;
  let error: string | null = null;
  try {
    const chess = new Chess();
    chess.loadPgn(pgnForChessJs(raw));
    moveCount = chess.history().length;
    const badDate = invalidDateToken(headers);
    if (badDate) {
      error = `Invalid date "${badDate}" — that calendar date does not exist.`;
    }
  } catch (e) {
    error = friendlyPgnError(e instanceof Error ? e.message : "Invalid PGN");
  }
  return {
    white: headers.White ?? "Unknown",
    black: headers.Black ?? "Unknown",
    result: headers.Result ?? "*",
    date: headers.UTCDate ?? headers.Date ?? null,
    event: headers.Event ?? null,
    opening: headers.Opening ?? null,
    eco: headers.ECO ?? null,
    timeControl: headers.TimeControl ?? null,
    moveCount,
    error,
  };
}
