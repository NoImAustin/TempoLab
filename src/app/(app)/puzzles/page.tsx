import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, count, desc, eq } from "drizzle-orm";
import { BookOpenCheck, Puzzle } from "lucide-react";
import { db } from "@/lib/db";
import { games, puzzleAttempts, puzzles } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { ScanPuzzlesButton } from "@/components/data-actions";
import { PuzzleTrainer, type TrainerPuzzle } from "@/components/puzzles/puzzle-trainer";
import { buttonVariants } from "@/components/ui/button";
import { parseJson, cn } from "@/lib/utils";
import { detectWeaknesses } from "@/lib/weaknesses";
import { TACTIC_THEMES, WEAKNESS_THEME_HINTS, type TacticTheme } from "@/lib/scorecard";
import { TACTICS } from "@/lib/scorecard/tactics";
import { PositionTrainer } from "@/components/scorecard/PositionTrainer";

export const metadata: Metadata = { title: "Puzzle Training" };

type SearchParams = Promise<{ theme?: string }>;

export default async function PuzzlesPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireUser();
  const params = await searchParams;
  const requestedTheme = (TACTIC_THEMES as readonly string[]).includes(params.theme ?? "")
    ? (params.theme as TacticTheme)
    : null;

  const [puzzleRows, attempts, unscannedRow] = await Promise.all([
    db
      .select({
        id: puzzles.id,
        fen: puzzles.fen,
        solutions: puzzles.solutions,
        solutionSan: puzzles.solutionSan,
        playedMove: puzzles.playedMove,
        sideToMove: puzzles.sideToMove,
        gameId: puzzles.gameId,
        ply: puzzles.ply,
        theme: puzzles.theme,
        opponent: games.opponent,
      })
      .from(puzzles)
      .innerJoin(games, eq(games.id, puzzles.gameId))
      .where(eq(puzzles.userId, session.user.id))
      .orderBy(asc(puzzles.createdAt)),
    db
      .select({ puzzleId: puzzleAttempts.puzzleId, correct: puzzleAttempts.correct })
      .from(puzzleAttempts)
      .where(eq(puzzleAttempts.userId, session.user.id)),
    db
      .select({ value: count() })
      .from(games)
      .where(and(eq(games.userId, session.user.id), eq(games.puzzlesScanned, false)))
      .get(),
  ]);

  const stats = new Map<string, { attempts: number; solved: number }>();
  for (const attempt of attempts) {
    const entry = stats.get(attempt.puzzleId) ?? { attempts: 0, solved: 0 };
    entry.attempts += 1;
    if (attempt.correct) entry.solved += 1;
    stats.set(attempt.puzzleId, entry);
  }

  const trainerPuzzles: TrainerPuzzle[] = puzzleRows.map((row) => {
    const stat = stats.get(row.id);
    return {
      id: row.id,
      fen: row.fen,
      solutions: parseJson<string[]>(row.solutions, []),
      solutionSan: row.solutionSan,
      playedMove: row.playedMove,
      sideToMove: row.sideToMove === "black" ? "black" : "white",
      gameId: row.gameId,
      opponent: row.opponent,
      ply: row.ply,
      theme: row.theme,
      attempts: stat?.attempts ?? 0,
      solvedCount: stat?.solved ?? 0,
    };
  });

  const totalAttempts = attempts.length;
  const totalSolved = attempts.filter((attempt) => attempt.correct).length;
  const unscanned = unscannedRow?.value ?? 0;

  // Weakness-customised tactics: detected weaknesses choose the default theme,
  // and the theme chips below let the player override it.
  const [allGameRows, allPuzzleRows] = await Promise.all([
    db.select().from(games).where(eq(games.userId, session.user.id)).orderBy(desc(games.playedAt)).limit(1500),
    db.select().from(puzzles).where(eq(puzzles.userId, session.user.id)),
  ]);
  const realGames = allGameRows.filter((g) => g.source !== "sample");
  const weaknesses = detectWeaknesses(realGames, allPuzzleRows);
  const recommendedTheme: TacticTheme =
    requestedTheme ??
    ((weaknesses[0] ? (WEAKNESS_THEME_HINTS[weaknesses[0].category]?.[0] as TacticTheme | undefined) : undefined) ??
      (weaknesses.some((w) => w.id === "missed-mates") ? "mate1" : "fork"));
  const tacticPositions = (((TACTICS as unknown) as Record<string, Array<[string, string]>>)[recommendedTheme] ?? [])
    .slice(0, 12)
    .map(([fen, san], i) => ({
      name: `${recommendedTheme} #${i + 1}`,
      idea: `Find the ${recommendedTheme} tactic for the side to move.`,
      fen,
      ok: [san],
      why: `${san} is the tactic in this position.`,
    }));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Improve"
        title="Puzzle Training"
        description="Verified mate-in-one chances from your own games. Nothing here is a random puzzle or an unverifiable rating."
        actions={<ScanPuzzlesButton remaining={unscanned} />}
      />

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[9.5px] uppercase tracking-[0.14em] text-muted">Positions</p>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{trainerPuzzles.length}</p>
          <p className="text-[10px] text-muted">generated from your games</p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[9.5px] uppercase tracking-[0.14em] text-muted">Attempts</p>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{totalAttempts}</p>
          <p className="text-[10px] text-muted">recorded in this set</p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[9.5px] uppercase tracking-[0.14em] text-muted">Solved</p>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{totalSolved}</p>
          <p className="text-[10px] text-muted">
            {totalAttempts > 0 ? `${Math.round((totalSolved / totalAttempts) * 100)}% of attempts` : "no attempts yet"}
          </p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[9.5px] uppercase tracking-[0.14em] text-muted">Unscanned games</p>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{unscanned}</p>
          <p className="text-[10px] text-muted">can produce more positions</p>
        </div>
      </div>

      {trainerPuzzles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface/40 px-6 py-14 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-raised text-gold">
            <Puzzle className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-[16px] font-semibold text-cream">No verified positions yet</h2>
          <p className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed text-muted">
            Puzzles are created only when a scan finds a legal mate-in-one that was available in one
            of your games and was not played. Import games, then use the scan button. Games with an
            unknown colour cannot be scanned because TempoLab cannot know whose turn was yours.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/sync" className={buttonVariants({ size: "sm" })}>
              Import games
            </Link>
            <Link href="/weaknesses" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              <BookOpenCheck className="h-3.5 w-3.5" /> Weakness scanning
            </Link>
          </div>
        </div>
      ) : (
        <>
          <PuzzleTrainer puzzles={trainerPuzzles} />
          {unscanned > 0 && (
            <p className="px-1 pb-2 text-[10px] text-muted/80">
              {unscanned} game{unscanned === 1 ? "" : "s"} still need scanning. The scan button
              processes 20 at a time so the request stays responsive.
            </p>
          )}
        </>
      )}

      <section className="space-y-3 border-t border-line/60 pt-5">
        <div>
          <p className="eyebrow">Scorecard tactics</p>
          <h2 className="mt-1 text-[18px] font-semibold tracking-tight text-cream">Train your weaknesses</h2>
          <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted">
            {weaknesses.length > 0 ? (
              <>
                Based on your detected weaknesses ({weaknesses.map((w) => w.title).join("; ")}), the recommended
                theme is <span className="font-medium text-gold-bright">{recommendedTheme}</span>. Pick any theme —
                positions are from the Scorecard tactics set and check your first move against the stored solution.
              </>
            ) : (
              <>
                No weakness currently meets its threshold in your games, so the full theme set is available below.
                Your own missed mates above stay the priority once games are scanned.
              </>
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {TACTIC_THEMES.map((theme) => (
              <Link
                key={theme}
                href={`/puzzles?theme=${theme}`}
                className={cn(
                  "rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition",
                  theme === recommendedTheme
                    ? "border-gold/40 bg-gold/10 text-gold-bright"
                    : "border-line/60 bg-[#0C0E11] text-cream/70 hover:text-cream",
                )}
              >
                {theme}
                {theme === recommendedTheme && requestedTheme !== theme ? " · recommended" : ""}
              </Link>
            ))}
          </div>
        </div>
        {tacticPositions.length > 0 ? (
          <PositionTrainer positions={tacticPositions} prompt={`Find the ${recommendedTheme} tactic (first move).`} />
        ) : (
          <p className="text-[12px] text-muted">No positions available for this theme.</p>
        )}
      </section>
    </div>
  );
}
