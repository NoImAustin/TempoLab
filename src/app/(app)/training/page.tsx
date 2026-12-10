import Link from "next/link";
import type { Metadata } from "next";
import { and, count, desc, eq, gte } from "drizzle-orm";
import {
  ArrowRight,
  BookOpenText,
  Brain,
  Check,
  ClipboardList,
  Dumbbell,
  GitBranch,
  Puzzle,
  Sparkles,
  Timer,
} from "lucide-react";
import { db } from "@/lib/db";
import {
  games,
  moveNotes,
  puzzleAttempts,
  puzzles,
  repertoireAttempts,
  repertoireLines,
  trainingGoals,
} from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { summarize, getRecommendations } from "@/lib/stats";
import { detectWeaknesses } from "@/lib/weaknesses";
import { formatDate, timeAgo } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/stat";
import { buttonVariants } from "@/components/ui/button";
import { TrainingGoals, type GoalView } from "@/components/training/training-goals";

export const metadata: Metadata = { title: "Training Center" };

export default async function TrainingPage() {
  const session = await requireUser();

  const [
    gameRows,
    puzzleRows,
    puzzleAttemptRows,
    repAttempts,
    lineRows,
    goals,
    noteRows,
    recentPuzzleAttempts,
    recentRepAttempts,
    recentMoveNoteCountRow,
  ] = await Promise.all([
    db
      .select()
      .from(games)
      .where(eq(games.userId, session.user.id))
      .orderBy(desc(games.playedAt))
      .limit(1000),
    db.select().from(puzzles).where(eq(puzzles.userId, session.user.id)),
    db
      .select({ createdAt: puzzleAttempts.createdAt, correct: puzzleAttempts.correct })
      .from(puzzleAttempts)
      .where(eq(puzzleAttempts.userId, session.user.id)),
    db
      .select({
        createdAt: repertoireAttempts.createdAt,
        totalMoves: repertoireAttempts.totalMoves,
        correctMoves: repertoireAttempts.correctMoves,
      })
      .from(repertoireAttempts)
      .where(eq(repertoireAttempts.userId, session.user.id)),
    db
      .select({
        id: repertoireLines.id,
        name: repertoireLines.name,
        repertoireId: repertoireLines.repertoireId,
        studiedMoves: repertoireLines.studiedMoves,
        correctMoves: repertoireLines.correctMoves,
        lastPracticedAt: repertoireLines.lastPracticedAt,
      })
      .from(repertoireLines)
      .where(eq(repertoireLines.userId, session.user.id)),
    db.select().from(trainingGoals).where(eq(trainingGoals.userId, session.user.id)).orderBy(desc(trainingGoals.createdAt)),
    db
      .select({ createdAt: games.createdAt, source: games.source })
      .from(games)
      .where(eq(games.userId, session.user.id))
      .orderBy(desc(games.createdAt))
      .limit(1000),
    db
      .select({ createdAt: puzzleAttempts.createdAt, correct: puzzleAttempts.correct })
      .from(puzzleAttempts)
      .where(eq(puzzleAttempts.userId, session.user.id))
      .orderBy(desc(puzzleAttempts.createdAt))
      .limit(5),
    db
      .select({ createdAt: repertoireAttempts.createdAt, totalMoves: repertoireAttempts.totalMoves })
      .from(repertoireAttempts)
      .where(eq(repertoireAttempts.userId, session.user.id))
      .orderBy(desc(repertoireAttempts.createdAt))
      .limit(5),
    db
      .select({ value: count() })
      .from(moveNotes)
      .where(
        and(
          eq(moveNotes.userId, session.user.id),
          gte(moveNotes.createdAt, new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)),
        ),
      )
      .get(),
  ]);

  // Sample games are labelled historical data — never count them as the user's play (M-01).
  const realGameRows = gameRows.filter((g) => g.source !== "sample");
  const realNoteRows = noteRows.filter((g) => g.source !== "sample");
  const summary = summarize(realGameRows);
  const weaknesses = detectWeaknesses(realGameRows, puzzleRows);
  const recommendations = getRecommendations({
    games: realGameRows,
    summary,
    puzzleCount: puzzleRows.length,
    repertoireCount: new Set(lineRows.map((line) => line.repertoireId)).size,
    recentNoteCount: recentMoveNoteCountRow?.value ?? 0,
  });

  const now = Date.now();
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const puzzleAttemptsWeek = puzzleAttemptRows.filter((attempt) => attempt.createdAt.getTime() >= weekAgo).length;
  const repMovesWeek = repAttempts
    .filter((attempt) => attempt.createdAt.getTime() >= weekAgo)
    .reduce((sum, attempt) => sum + attempt.totalMoves, 0);
  const gamesWeek = realNoteRows.filter((game) => game.createdAt.getTime() >= weekAgo).length;

  const puzzleAccuracy =
    puzzleAttemptRows.length > 0
      ? (puzzleAttemptRows.filter((attempt) => attempt.correct).length / puzzleAttemptRows.length) * 100
      : null;
  const studied = lineRows.reduce((sum, line) => sum + line.studiedMoves, 0);
  const correct = lineRows.reduce((sum, line) => sum + line.correctMoves, 0);
  const repAccuracy = studied > 0 ? (correct / studied) * 100 : null;
  const staleLines = lineRows.filter(
    (line) =>
      !line.lastPracticedAt || now - line.lastPracticedAt.getTime() > 14 * 24 * 60 * 60 * 1000,
  ).length;

  const goalViews: GoalView[] = goals.map((goal) => {
    const since = goal.createdAt.getTime();
    let progress = 0;
    if (goal.metric === "puzzles") {
      progress = puzzleAttemptRows.filter((attempt) => attempt.createdAt.getTime() >= since).length;
    } else if (goal.metric === "games") {
      progress = realNoteRows.filter((game) => game.createdAt.getTime() >= since).length;
    } else if (goal.metric === "study") {
      progress = repAttempts
        .filter((attempt) => attempt.createdAt.getTime() >= since)
        .reduce((sum, attempt) => sum + attempt.totalMoves, 0);
    }
    return {
      id: goal.id,
      title: goal.title,
      metric: goal.metric,
      target: goal.target,
      progress,
      createdAt: since,
    };
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Improve"
        title="Training Center"
        description="A plan assembled from measured gaps, available puzzles and repertoire coverage. Sessions are suggestions; activity is only counted when you actually do it."
        actions={
          <Link href="/puzzles" className={buttonVariants({ size: "sm" })}>
            <Puzzle className="h-3.5 w-3.5" /> Start puzzles
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-[9.5px] uppercase tracking-[0.14em]">Puzzles this week</span>
            <Puzzle className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{puzzleAttemptsWeek}</p>
          <p className="text-[10px] text-muted">
            {puzzleAccuracy === null ? "no attempts yet" : `${Math.round(puzzleAccuracy)}% accuracy overall`}
          </p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-[9.5px] uppercase tracking-[0.14em]">Repertoire moves</span>
            <GitBranch className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{repMovesWeek}</p>
          <p className="text-[10px] text-muted">
            {repAccuracy === null ? "no rehearsals yet" : `${Math.round(repAccuracy)}% first-try recall`}
          </p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-[9.5px] uppercase tracking-[0.14em]">Games added this week</span>
            <ClipboardList className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{gamesWeek}</p>
          <p className="text-[10px] text-muted">
            {staleLines > 0
              ? `${staleLines} repertoire line${staleLines === 1 ? "" : "s"} not practised recently`
              : "repertoire up to date"}
          </p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-[9.5px] uppercase tracking-[0.14em]">Active findings</span>
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{weaknesses.length}</p>
          <p className="text-[10px] text-muted">
            {weaknesses[0]?.title ?? "no weakness currently meets threshold"}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            eyebrow="Suggested plan"
            title="What to work on next"
            description="Ordered from the current evidence. Each item links to the real activity it counts."
          />
          <div className="mt-3 divide-y divide-line/50">
            {recommendations.length === 0 ? (
              <p className="px-5 py-8 text-center text-[11.5px] text-muted">
                No recommendation is available yet. Import games or create a repertoire first.
              </p>
            ) : (
              recommendations.map((item, index) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="group flex items-start gap-3 px-5 py-3.5 transition hover:bg-white/[0.02]"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-gold/20 bg-gold/[0.06] text-[10px] font-semibold text-gold">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-medium text-cream group-hover:text-gold-bright">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{item.reason}</p>
                  </div>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-gold/80">
                    {item.cta} <ArrowRight className="h-3 w-3" />
                  </span>
                </Link>
              ))
            )}
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader
              title="Training stations"
              description="Each station counts only completed activity."
            />
            <div className="space-y-2 px-5 pb-5 pt-4">
              {[
                {
                  icon: Puzzle,
                  title: "Puzzle Training",
                  detail: `${puzzleRows.length} verified position${puzzleRows.length === 1 ? "" : "s"} · ${puzzleAttemptRows.length} attempt${puzzleAttemptRows.length === 1 ? "" : "s"}`,
                  href: "/puzzles",
                },
                {
                  icon: GitBranch,
                  title: "Repertoire practice",
                  detail: `${lineRows.length} line${lineRows.length === 1 ? "" : "s"} · ${staleLines} due for review`,
                  href: "/repertoire",
                },
                {
                  icon: Brain,
                  title: "Weakness review",
                  detail: `${weaknesses.length} finding${weaknesses.length === 1 ? "" : "s"} with linked evidence`,
                  href: "/weaknesses",
                },
                {
                  icon: BookOpenText,
                  title: "Game review",
                  detail: `${realGameRows.length} of your games in the journal`,
                  href: "/games",
                },
              ].map((station) => (
                <Link
                  key={station.title}
                  href={station.href}
                  className="flex items-center gap-3 rounded-lg border border-line/60 bg-[#0C0E11] px-3 py-2.5 transition hover:border-gold/25"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-raised text-gold">
                    <station.icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] font-medium text-cream">{station.title}</span>
                    <span className="block truncate text-[9.5px] text-muted/80">{station.detail}</span>
                  </span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-muted/40" />
                </Link>
              ))}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <TrainingGoals goals={goalViews} />
        </div>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Recent training activity"
            description="Actual recorded sessions, newest first."
            action={
              <Link href="/puzzles" className="text-[10.5px] font-medium text-gold hover:underline">
                Train now
              </Link>
            }
          />
          <div className="mt-2">
            {recentPuzzleAttempts.length === 0 && recentRepAttempts.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Dumbbell className="mx-auto h-4 w-4 text-muted/40" />
                <p className="mt-2 text-[11px] text-muted">No training sessions recorded yet.</p>
              </div>
            ) : (
              [...recentPuzzleAttempts.map((attempt) => ({
                key: `puzzle-${attempt.createdAt.getTime()}`,
                icon: Puzzle,
                title: attempt.correct ? "Solved a mate-in-one puzzle" : "Missed a mate-in-one puzzle",
                detail: attempt.correct ? "Correct on this attempt" : "Recorded as an attempt",
                at: attempt.createdAt,
                tone: attempt.correct ? "text-positive" : "text-negative",
              })),
              ...recentRepAttempts.map((attempt) => ({
                key: `rep-${attempt.createdAt.getTime()}`,
                icon: GitBranch,
                title: "Rehearsed a repertoire line",
                detail: `${attempt.totalMoves} moves practised`,
                at: attempt.createdAt,
                tone: "text-gold",
              }))]
                .sort((a, b) => b.at.getTime() - a.at.getTime())
                .slice(0, 8)
                .map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center gap-3 border-b border-line/50 px-5 py-2.5 last:border-b-0"
                  >
                    <item.icon className={`h-3.5 w-3.5 shrink-0 ${item.tone}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-cream">{item.title}</p>
                      <p className="text-[9.5px] text-muted/80">{item.detail}</p>
                    </div>
                    <span className="shrink-0 text-[9.5px] text-muted/80">{timeAgo(item.at)}</span>
                  </div>
                ))
            )}
          </div>
        </Card>
      </div>

      <div className="rounded-xl border border-line/70 bg-[#0C0E11] p-4">
        <p className="flex items-center gap-1.5 text-[10.5px] font-medium text-cream">
          <Timer className="h-3.5 w-3.5 text-gold" /> A realistic session
        </p>
        <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
          Suggested shape: ten minutes of reviewed positions, fifteen minutes of repertoire recall,
          then annotate one recent loss. Goals above count only what you actually complete — there is
          no fabricated streak or automatic completion.
        </p>
      </div>
    </div>
  );
}
