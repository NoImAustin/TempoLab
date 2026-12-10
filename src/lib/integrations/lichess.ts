import "server-only";

const USER_AGENT = "TempoLab/0.1 (personal chess improvement app)";

export type LichessValidation = {
  username: string;
  title: string | null;
  patron: boolean;
  createdAt: number | null;
  url: string | null;
};

export async function validateLichessUser(username: string): Promise<LichessValidation> {
  const clean = username.trim();
  if (!clean) throw new Error("Enter a Lichess username");
  const response = await fetch(
    `https://lichess.org/api/user/${encodeURIComponent(clean)}`,
    {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      cache: "no-store",
    },
  );
  if (response.status === 404) {
    throw new Error("Lichess could not find that username.");
  }
  if (!response.ok) {
    throw new Error(`Lichess returned ${response.status}. Try again shortly.`);
  }
  const data = (await response.json()) as {
    username?: string;
    title?: string;
    patron?: boolean;
    createdAt?: number;
    url?: string;
  };
  return {
    username: data.username ?? clean,
    title: data.title ?? null,
    patron: Boolean(data.patron),
    createdAt: data.createdAt ?? null,
    url: data.url ?? null,
  };
}

export async function fetchLichessGames(
  username: string,
  maxGames = 100,
  sinceMs?: number,
): Promise<{ pgnText: string; count: number }> {
  const params = new URLSearchParams({
    max: String(Math.min(Math.max(maxGames, 1), 300)),
    moves: "true",
    tags: "true",
    clocks: "false",
    evals: "false",
    opening: "true",
    sort: "dateDesc",
  });
  if (sinceMs) params.set("since", String(sinceMs));

  const response = await fetch(
    `https://lichess.org/api/games/user/${encodeURIComponent(username)}?${params.toString()}`,
    {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/x-chess-pgn",
      },
      cache: "no-store",
    },
  );
  if (response.status === 404) throw new Error("Lichess could not find that username.");
  if (response.status === 429) throw new Error("Lichess rate limit reached. Retry in a minute.");
  if (!response.ok) throw new Error(`Lichess export returned ${response.status}.`);

  const pgnText = await response.text();
  const count = (pgnText.match(/^\[Event /gm) ?? []).length;
  return { pgnText, count };
}
