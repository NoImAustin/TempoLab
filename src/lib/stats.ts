import type { Game } from "@/lib/db/schema";
import { average, scorePercent } from "@/lib/utils";
import { openingFamily, scoreForResult, type GameResult } from "@/lib/chess-utils";

export type Summary = {
  total: number;
  wins: number;
  losses: number;
  draws: number;
  unknown: number;
  settled: number;
  scorePct: number | null;
  winPct: number | null;
  avgOpponent: number | null;
  avgPlayer: number | null;
  avgAccuracy: number | null;
  missedMates: number;
  mateChances: number;
  mateConversionPct: number | null;
  timeLosses: number;
};

export function summarize(rows: Game[]): Summary {
  let wins = 0;
  let losses = 0;
  let draws = 0;
  let unknown = 0;
  let timeLosses = 0;
  let missedMates = 0;
  let mateChances = 0;

  for (const game of rows) {
    if (game.result === "win") wins += 1;
    else if (game.result === "loss") losses += 1;
    else if (game.result === "draw") draws += 1;
    else unknown += 1;
    if (/time/i.test(game.termination ?? "")) timeLosses += 1;
    missedMates += game.missedMates;
    mateChances += game.mateChances;
  }

  const settled = wins + losses + draws;
  const score = scorePercent(wins, draws, settled);
  return {
    total: rows.length,
    wins,
    losses,
    draws,
    unknown,
    settled,
    scorePct: score,
    winPct: settled > 0 ? (wins / settled) * 100 : null,
    avgOpponent: average(rows.map((g) => g.opponentRating)),
    avgPlayer: average(rows.map((g) => g.playerRating)),
    avgAccuracy: average(rows.map((g) => g.accuracy)),
    missedMates,
    mateChances,
    mateConversionPct:
      mateChances > 0 ? ((mateChances - missedMates) / mateChances) * 100 : null,
    timeLosses,
  };
}

export type ResultBreakdown = {
  key: string;
  label: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  scorePct: number | null;
};

export function byColor(rows: Game[]): ResultBreakdown[] {
  return (["white", "black"] as const).map((color) => {
    const subset = rows.filter(
      (g) => g.playerColor === color && ["win", "loss", "draw"].includes(g.result),
    );
    const wins = subset.filter((g) => g.result === "win").length;
    const losses = subset.filter((g) => g.result === "loss").length;
    const draws = subset.filter((g) => g.result === "draw").length;
    return {
      key: color,
      label: color === "white" ? "As White" : "As Black",
      games: subset.length,
      wins,
      losses,
      draws,
      scorePct: scorePercent(wins, draws, subset.length),
    };
  });
}

export function byTimeFormat(rows: Game[]): ResultBreakdown[] {
  return ["bullet", "blitz", "rapid", "classical"].map((format) => {
    const subset = rows.filter(
      (g) => g.timeFormat === format && ["win", "loss", "draw"].includes(g.result),
    );
    const wins = subset.filter((g) => g.result === "win").length;
    const losses = subset.filter((g) => g.result === "loss").length;
    const draws = subset.filter((g) => g.result === "draw").length;
    return {
      key: format,
      label: format.charAt(0).toUpperCase() + format.slice(1),
      games: subset.length,
      wins,
      losses,
      draws,
      scorePct: scorePercent(wins, draws, subset.length),
    };
  });
}

export type OpeningStat = {
  name: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  scorePct: number | null;
};

export function byOpening(rows: Game[], minGames = 1): OpeningStat[] {
  const map = new Map<string, { wins: number; losses: number; draws: number; games: number }>();
  for (const game of rows) {
    if (!["win", "loss", "draw"].includes(game.result)) continue;
    const name = openingFamily(game.opening);
    if (name === "Unknown opening") continue;
    const entry = map.get(name) ?? { wins: 0, losses: 0, draws: 0, games: 0 };
    entry.games += 1;
    if (game.result === "win") entry.wins += 1;
    if (game.result === "loss") entry.losses += 1;
    if (game.result === "draw") entry.draws += 1;
    map.set(name, entry);
  }
  return Array.from(map.entries())
    .map(([name, entry]) => ({
      name,
      games: entry.games,
      wins: entry.wins,
      losses: entry.losses,
      draws: entry.draws,
      scorePct: scorePercent(entry.wins, entry.draws, entry.games),
    }))
    .filter((entry) => entry.games >= minGames)
    .sort((a, b) => b.games - a.games);
}

export type OpponentBand = ResultBreakdown & { minDiff: number; maxDiff: number };

export function byOpponentStrength(rows: Game[]): OpponentBand[] {
  const bands: Array<{ key: string; label: string; minDiff: number; maxDiff: number }> = [
    { key: "stronger", label: "Stronger (+100)", minDiff: 100, maxDiff: Number.POSITIVE_INFINITY },
    { key: "similar", label: "Similar (±100)", minDiff: -100, maxDiff: 100 },
    { key: "lower", label: "Lower (-100)", minDiff: Number.NEGATIVE_INFINITY, maxDiff: -100 },
  ];
  return bands.map((band) => {
    const subset = rows.filter((g) => {
      if (typeof g.opponentRating !== "number" || typeof g.playerRating !== "number") return false;
      if (!["win", "loss", "draw"].includes(g.result)) return false;
      const diff = g.opponentRating - g.playerRating;
      return diff >= band.minDiff && diff < band.maxDiff;
    });
    const wins = subset.filter((g) => g.result === "win").length;
    const losses = subset.filter((g) => g.result === "loss").length;
    const draws = subset.filter((g) => g.result === "draw").length;
    return {
      key: band.key,
      label: band.label,
      games: subset.length,
      wins,
      losses,
      draws,
      scorePct: scorePercent(wins, draws, subset.length),
      minDiff: band.minDiff,
      maxDiff: band.maxDiff,
    };
  });
}

export type PlatformRating = {
  platform: string;
  label: string;
  current: number | null;
  change: number | null;
  games: number;
  lastPlayedAt: Date | null;
};

const PLATFORM_LABELS: Record<string, string> = {
  chesscom: "Chess.com",
  lichess: "Lichess",
  pgn: "Imported",
  manual: "Manual",
  sample: "Sample",
};

export function ratingsByPlatform(rows: Game[]): PlatformRating[] {
  const map = new Map<string, Game[]>();
  for (const game of rows) {
    if (typeof game.playerRating !== "number") continue;
    const list = map.get(game.source) ?? [];
    list.push(game);
    map.set(game.source, list);
  }
  return Array.from(map.entries())
    .map(([platform, platformGames]) => {
      const sorted = [...platformGames].sort(
        (a, b) => a.playedAt.getTime() - b.playedAt.getTime(),
      );
      const current = sorted[sorted.length - 1]?.playerRating ?? null;
      const windowStart = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const withinWindow = sorted.filter((g) => g.playedAt.getTime() >= windowStart);
      const change =
        withinWindow.length >= 2 && current !== null && withinWindow[0]?.playerRating != null
          ? current - withinWindow[0].playerRating
          : null;
      return {
        platform,
        label: PLATFORM_LABELS[platform] ?? platform,
        current,
        change,
        games: sorted.length,
        lastPlayedAt: sorted[sorted.length - 1]?.playedAt ?? null,
      };
    })
    .sort((a, b) => b.games - a.games);
}

export type RatingPoint = { timestamp: number; rating: number; platform: string; label: string };

export function ratingSeries(rows: Game[]): RatingPoint[] {
  return rows
    .filter((g): g is Game & { playerRating: number } => typeof g.playerRating === "number")
    .slice()
    .sort((a, b) => a.playedAt.getTime() - b.playedAt.getTime())
    .map((g) => ({
      timestamp: g.playedAt.getTime(),
      rating: g.playerRating,
      platform: g.source,
      label: PLATFORM_LABELS[g.source] ?? g.source,
    }));
}

export type MonthlyResult = {
  month: string;
  wins: number;
  losses: number;
  draws: number;
  games: number;
  scorePct: number | null;
};

export function monthlyResults(rows: Game[], months = 6): MonthlyResult[] {
  const buckets = new Map<string, { wins: number; losses: number; draws: number }>();
  const now = new Date();
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    buckets.set(key, { wins: 0, losses: 0, draws: 0 });
  }
  for (const game of rows) {
    const key = game.playedAt.toISOString().slice(0, 7);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    if (game.result === "win") bucket.wins += 1;
    else if (game.result === "loss") bucket.losses += 1;
    else if (game.result === "draw") bucket.draws += 1;
  }
  return Array.from(buckets.entries()).map(([month, b]) => {
    const games = b.wins + b.losses + b.draws;
    return {
      month,
      ...b,
      games,
      scorePct: scorePercent(b.wins, b.draws, games),
    };
  });
}

export function currentStreak(rows: Game[]): { type: string; count: number } | null {
  const sorted = rows
    .filter((g) => ["win", "loss", "draw"].includes(g.result))
    .slice()
    .sort((a, b) => b.playedAt.getTime() - a.playedAt.getTime());
  const first = sorted[0];
  if (!first) return null;
  const type = first.result;
  let count = 0;
  for (const game of sorted) {
    if (game.result === type) count += 1;
    else break;
  }
  return { type, count };
}

export function resultVolatility(rows: Game[]): number | null {
  const scores = rows
    .map((g) => scoreForResult(g.result as GameResult))
    .filter((v): v is number => v !== null);
  if (scores.length < 5) return null;
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  const variance = scores.reduce((sum, v) => sum + (v - mean) ** 2, 0) / scores.length;
  return Math.sqrt(variance) * 100;
}

export function scoreVsStronger(rows: Game[]): { games: number; scorePct: number | null } {
  const band = byOpponentStrength(rows)[0];
  return { games: band.games, scorePct: band.scorePct };
}

export function topOpenings(rows: Game[], count = 5): OpeningStat[] {
  return byOpening(rows, 1).slice(0, count);
}

export function getRecommendations(input: {
  games: Game[];
  summary: Summary;
  puzzleCount: number;
  repertoireCount: number;
  recentNoteCount: number;
}): Array<{
  id: string;
  title: string;
  reason: string;
  href: string;
  cta: string;
  tone: "gold" | "info" | "negative" | "positive";
}> {
  const { games, summary, puzzleCount, repertoireCount, recentNoteCount } = input;
  const items: Array<{
    id: string;
    title: string;
    reason: string;
    href: string;
    cta: string;
    tone: "gold" | "info" | "negative" | "positive";
  }> = [];

  if (games.length === 0) {
    return [
      {
        id: "connect",
        title: "Bring your games together",
        reason: "TempoLab needs your games before it can explain your performance.",
        href: "/sync",
        cta: "Import games",
        tone: "gold",
      },
      {
        id: "connect-account",
        title: "Connect Chess.com or Lichess",
        reason: "Your public games can be pulled in without sharing a password.",
        href: "/accounts",
        cta: "Connect an account",
        tone: "info",
      },
    ];
  }

  if (puzzleCount > 0) {
    items.push({
      id: "puzzles",
      title: `Train ${Math.min(puzzleCount, 5)} verified mate-in-one position${puzzleCount === 1 ? "" : "s"}`,
      reason: "These positions were extracted from your own games and checked with a chess rules engine.",
      href: "/puzzles",
      cta: "Start training",
      tone: "gold",
    });
  }

  if (summary.missedMates > 0) {
    items.push({
      id: "missed-mates",
      title: "Review the mates you missed",
      reason: `Chess rules verification found ${summary.missedMates} mate-in-one opportunit${summary.missedMates === 1 ? "y" : "ies"} in your games that were not played.`,
      href: "/weaknesses",
      cta: "See the evidence",
      tone: "negative",
    });
  }

  const openings = byOpening(games, 4);
  const weakest = openings
    .filter((o) => o.scorePct !== null)
    .sort((a, b) => (a.scorePct ?? 0) - (b.scorePct ?? 0))[0];
  if (weakest && (weakest.scorePct ?? 100) < 50) {
    items.push({
      id: "opening",
      title: `Look at your ${weakest.name}`,
      reason: `Across ${weakest.games} games you scored ${(weakest.scorePct ?? 0).toFixed(0)}%. That sample is large enough to be worth reviewing.`,
      href: `/games?opening=${encodeURIComponent(weakest.name)}`,
      cta: "Open games",
      tone: "info",
    });
  }

  if (summary.timeLosses >= 2) {
    items.push({
      id: "time",
      title: "Check your time-forfeit pattern",
      reason: `${summary.timeLosses} of your imported games ended on time. Review where the clock became a factor.`,
      href: "/analytics",
      cta: "See time stats",
      tone: "negative",
    });
  }

  if (repertoireCount === 0) {
    items.push({
      id: "repertoire",
      title: "Build a first opening repertoire",
      reason: "Save reliable lines and practise them move by move. No repertoire has been created yet.",
      href: "/repertoire",
      cta: "Create repertoire",
      tone: "positive",
    });
  }

  if (recentNoteCount === 0 && games.length > 0) {
    items.push({
      id: "notes",
      title: "Annotate a recent game",
      reason: "No move notes saved in the last two weeks. A short note on one critical move makes future review far more useful.",
      href: `/games/${games[0].id}`,
      cta: "Review latest game",
      tone: "positive",
    });
  }

  return items.slice(0, 3);
}
