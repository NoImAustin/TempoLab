import "server-only";

const USER_AGENT = "TempoLab/0.1 (personal chess improvement app)";

async function chesscomFetch(url: string): Promise<Response> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    cache: "no-store",
  });
  return response;
}

export type ChesscomValidation = {
  username: string;
  name: string | null;
  status: string | null;
  url: string | null;
  joined: number | null;
};

export async function validateChesscomUser(username: string): Promise<ChesscomValidation> {
  const clean = username.trim();
  if (!clean) throw new Error("Enter a Chess.com username");
  const response = await chesscomFetch(
    `https://api.chess.com/pub/player/${encodeURIComponent(clean.toLowerCase())}`,
  );
  if (response.status === 404) {
    throw new Error("Chess.com could not find that username.");
  }
  if (!response.ok) {
    throw new Error(`Chess.com returned ${response.status}. Try again shortly.`);
  }
  const data = (await response.json()) as {
    username?: string;
    name?: string;
    status?: string;
    url?: string;
    joined?: number;
  };
  return {
    username: data.username ?? clean,
    name: data.name ?? null,
    status: data.status ?? null,
    url: data.url ?? null,
    joined: data.joined ?? null,
  };
}

export async function listChesscomArchives(username: string): Promise<string[]> {
  const response = await chesscomFetch(
    `https://api.chess.com/pub/player/${encodeURIComponent(username.toLowerCase())}/games/archives`,
  );
  if (response.status === 404) throw new Error("No Chess.com game archives found.");
  if (!response.ok) throw new Error(`Chess.com archives returned ${response.status}.`);
  const data = (await response.json()) as { archives?: string[] };
  return Array.isArray(data.archives) ? data.archives : [];
}

export type ChesscomArchiveGames = {
  archiveUrl: string;
  pgns: string[];
};

export async function fetchChesscomArchive(archiveUrl: string): Promise<ChesscomArchiveGames> {
  let response = await chesscomFetch(archiveUrl);
  if (response.status === 429 || response.status >= 500) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    response = await chesscomFetch(archiveUrl);
  }
  if (!response.ok) {
    throw new Error(`Chess.com archive request failed (${response.status}).`);
  }
  const data = (await response.json()) as {
    games?: Array<{ pgn?: string }>;
  };
  const pgns = (data.games ?? [])
    .map((game) => game.pgn)
    .filter((pgn): pgn is string => typeof pgn === "string" && pgn.length > 0);
  return { archiveUrl, pgns };
}

export function archiveMonthsFromNow(months: number): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = 0; i < months; i += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(`${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

export function selectRecentArchives(archives: string[], months: number): string[] {
  const allowed = new Set(archiveMonthsFromNow(months));
  const filtered = archives.filter((url) => {
    const match = url.match(/\/(\d{4})\/(\d{2})$/);
    if (!match) return false;
    return allowed.has(`${match[1]}/${match[2]}`);
  });
  return filtered.sort();
}
