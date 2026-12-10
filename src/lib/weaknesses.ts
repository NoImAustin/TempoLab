import type { Game, Puzzle } from "@/lib/db/schema";
import { byColor, byOpening, byOpponentStrength, type Summary } from "@/lib/stats";

export type ConfidenceLabel =
  | "Emerging pattern"
  | "Potential weakness"
  | "Recurring weakness";

export type WeaknessEvidence = {
  label: string;
  gameId: string;
  fen?: string;
  detail?: string;
};

export type Weakness = {
  id: string;
  category: "tactics" | "openings" | "practical" | "opponents";
  title: string;
  description: string;
  evidenceCount: number;
  gamesCount: number;
  severity: "low" | "medium" | "high";
  confidence: ConfidenceLabel;
  metric: string;
  evidence: WeaknessEvidence[];
  trainingHref: string;
  trainingLabel: string;
};

function confidenceFor(gamesCount: number, evidenceCount: number): ConfidenceLabel {
  if (gamesCount >= 4 && evidenceCount >= 6) return "Recurring weakness";
  if (gamesCount >= 2) return "Potential weakness";
  return "Emerging pattern";
}

export function detectWeaknesses(games: Game[], puzzles: Puzzle[]): Weakness[] {
  const weaknesses: Weakness[] = [];
  if (games.length === 0) return weaknesses;

  const missedGames = games.filter((g) => g.missedMates > 0);
  const totalMissed = games.reduce((sum, g) => sum + g.missedMates, 0);
  if (totalMissed > 0) {
    const evidence: WeaknessEvidence[] = puzzles.slice(0, 3).map((p) => {
      const game = games.find((g) => g.id === p.gameId);
      const opponent = game?.opponent ?? "your opponent";
      return {
        label: `Mate available vs ${opponent} — played ${p.playedMove}`,
        gameId: p.gameId,
        fen: p.fen,
        detail: `Correct: ${p.solutionSan}`,
      };
    });
    weaknesses.push({
      id: "missed-mates",
      category: "tactics",
      title: "Missed mate-in-one opportunities",
      description:
        "In positions from your own games, a checkmating move was legally available but a different move was played. This is verified with move generation, not an estimate.",
      evidenceCount: totalMissed,
      gamesCount: missedGames.length,
      severity: totalMissed >= 6 ? "high" : totalMissed >= 3 ? "medium" : "low",
      confidence: confidenceFor(missedGames.length, totalMissed),
      metric: `${totalMissed} missed across ${missedGames.length} game${missedGames.length === 1 ? "" : "s"}`,
      evidence,
      trainingHref: "/puzzles",
      trainingLabel: "Practise these positions",
    });
  }

  const openingStats = byOpening(games, 4);
  const weakestOpening = openingStats
    .filter((o) => o.scorePct !== null)
    .sort((a, b) => (a.scorePct ?? 0) - (b.scorePct ?? 0))
    .find((o) => (o.scorePct ?? 100) < 48);

  if (weakestOpening) {
    const related = games
      .filter((g) =>
        (g.opening ?? "").toLowerCase().startsWith(weakestOpening.name.split(":")[0]?.toLowerCase() ?? ""),
      )
      .filter((g) => ["win", "loss", "draw"].includes(g.result))
      .slice(0, 3);
    weaknesses.push({
      id: "opening",
      category: "openings",
      title: `${weakestOpening.name} is scoring below break-even`,
      description: `You have ${weakestOpening.games} finished games in this opening family with a ${(weakestOpening.scorePct ?? 0).toFixed(0)}% score. Small samples are labelled carefully; look at the games before changing your repertoire.`,
      evidenceCount: weakestOpening.losses,
      gamesCount: weakestOpening.games,
      severity: weakestOpening.games >= 8 && (weakestOpening.scorePct ?? 0) < 40 ? "high" : "medium",
      confidence:
        weakestOpening.games >= 8
          ? "Recurring weakness"
          : weakestOpening.games >= 5
            ? "Potential weakness"
            : "Emerging pattern",
      metric: `${weakestOpening.wins}W ${weakestOpening.losses}L ${weakestOpening.draws}D · ${(weakestOpening.scorePct ?? 0).toFixed(0)}%`,
      evidence: related.map((g) => ({
        label: `${g.result === "win" ? "Win" : g.result === "loss" ? "Loss" : "Draw"} vs ${g.opponent ?? "opponent"} (${g.opponentRating ?? "—"})`,
        gameId: g.id,
      })),
      trainingHref: `/games?opening=${encodeURIComponent(weakestOpening.name)}`,
      trainingLabel: "Open these games",
    });
  }

  const timeLosses = games.filter((g) => /time/i.test(g.termination ?? ""));
  if (timeLosses.length >= 2) {
    weaknesses.push({
      id: "time-forfeit",
      category: "practical",
      title: "Games are ending on time",
      description:
        "The imported results identify time forfeits. This is a clock-management signal, not proof of a planning weakness. Review the flagged games before deciding what to change.",
      evidenceCount: timeLosses.length,
      gamesCount: timeLosses.length,
      severity: timeLosses.length >= 5 ? "high" : "medium",
      confidence: confidenceFor(timeLosses.length, timeLosses.length),
      metric: `${timeLosses.length} time forfeits`,
      evidence: timeLosses.slice(0, 3).map((g) => ({
        label: `Lost on time vs ${g.opponent ?? "opponent"} (${g.timeFormat})`,
        gameId: g.id,
      })),
      trainingHref: "/analytics",
      trainingLabel: "Review time data",
    });
  }

  const colors = byColor(games);
  if (
    colors[0].games >= 8 &&
    colors[1].games >= 8 &&
    colors[0].scorePct !== null &&
    colors[1].scorePct !== null
  ) {
    const gap = Math.abs(colors[0].scorePct - colors[1].scorePct);
    if (gap >= 15) {
      const weaker = colors[0].scorePct < colors[1].scorePct ? colors[0] : colors[1];
      const weakerGames = games
        .filter(
          (g) =>
            g.playerColor === weaker.key &&
            ["win", "loss", "draw"].includes(g.result),
        )
        .slice(0, 3);
      weaknesses.push({
        id: "color-gap",
        category: "practical",
        title: `A ${gap.toFixed(0)}-point gap with ${weaker.key === "white" ? "White" : "Black"}`,
        description: "Your results differ materially by colour across a usable sample. This can point to repertoire coverage or comfort, but the games should be reviewed before drawing conclusions.",
        evidenceCount: weaker.losses,
        gamesCount: weaker.games,
        severity: gap >= 25 ? "high" : "medium",
        confidence: "Potential weakness",
        metric: `${weaker.wins}W ${weaker.losses}L ${weaker.draws}D · ${(weaker.scorePct ?? 0).toFixed(0)}%`,
        evidence: weakerGames.map((g) => ({
          label: `${g.result === "win" ? "Win" : g.result === "loss" ? "Loss" : "Draw"} vs ${g.opponent ?? "opponent"} (${g.opponentRating ?? "—"})`,
          gameId: g.id,
        })),
        trainingHref: "/repertoire",
        trainingLabel: "Review repertoire",
      });
    }
  }

  const bands = byOpponentStrength(games);
  const stronger = bands[0];
  if (stronger && stronger.games >= 6 && stronger.scorePct !== null && stronger.scorePct < 42) {
    weaknesses.push({
      id: "stronger-opponents",
      category: "opponents",
      title: "Scoring drops against higher-rated opponents",
      description: "Against opponents rated at least 100 points above you, your score is below the sample threshold used here. Sample size is shown so this is not overstated.",
      evidenceCount: stronger.losses,
      gamesCount: stronger.games,
      severity: stronger.games >= 12 ? "medium" : "low",
      confidence: stronger.games >= 8 ? "Recurring weakness" : "Potential weakness",
      metric: `${stronger.games} games · ${(stronger.scorePct ?? 0).toFixed(0)}%`,
      evidence: [],
      trainingHref: "/analytics",
      trainingLabel: "See opponent split",
    });
  }

  return weaknesses.sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 } as const;
    return order[a.severity] - order[b.severity];
  });
}

export function profileMetrics(games: Game[], summary: Summary) {
  const colors = byColor(games);
  const volatility = resultVolatilityApprox(games);
  const openings = byOpening(games, 3);
  const bestOpening = openings.slice().sort((a, b) => (b.scorePct ?? 0) - (a.scorePct ?? 0))[0];

  const white = colors[0];
  const black = colors[1];
  const minColorGames = Math.min(white.games, black.games);
  const tactical =
    summary.mateChances >= 3 && summary.mateConversionPct !== null
      ? summary.mateConversionPct
      : null;
  // Clock habits needs actual termination data — absence of time-forfeit records
  // in games that carry no termination field at all is not evidence either way.
  const gamesWithTermination = games.filter((g) => g.termination != null && g.termination.trim() !== "").length;
  const timeManagement =
    gamesWithTermination >= 5
      ? Math.max(0, 100 - (summary.timeLosses / Math.max(1, gamesWithTermination)) * 100 * 4)
      : null;
  const colorBalance =
    minColorGames >= 4 && white.scorePct !== null && black.scorePct !== null
      ? 100 - Math.abs(white.scorePct - black.scorePct)
      : null;
  const consistency = volatility === null ? null : Math.max(0, 100 - volatility * 2);
  const scoring = summary.scorePct;
  const samplePlayed = games.filter((g) => ["win", "loss", "draw"].includes(g.result)).length;

  const axes = [
    { key: "scoring", label: "Scoring", value: scoring },
    { key: "tactics", label: "Mate vigilance", value: tactical },
    { key: "color", label: "Colour balance", value: colorBalance },
    { key: "time", label: "Clock habits", value: timeManagement },
    { key: "consistency", label: "Consistency", value: consistency },
  ].filter((axis) => axis.value !== null) as Array<{ key: string; label: string; value: number }>;

  return {
    axes,
    bestOpening: bestOpening ?? null,
    white,
    black,
    scoring,
    tactical,
    colorBalance,
    timeManagement,
    consistency,
    samplePlayed,
    gamesWithTermination,
    mateChanceCount: summary.mateChances,
    missedMateCount: summary.missedMates,
    volatility,
  };
}

function resultVolatilityApprox(rows: Game[]): number | null {
  const scores: number[] = [];
  for (const game of rows) {
    const score =
      game.result === "win" ? 1 : game.result === "draw" ? 0.5 : game.result === "loss" ? 0 : null;
    if (score !== null) scores.push(score);
  }
  if (scores.length < 5) return null;
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  const variance = scores.reduce((sum, v) => sum + (v - mean) ** 2, 0) / scores.length;
  return Math.sqrt(variance) * 100;
}
