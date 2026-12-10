import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import {
  ArrowRight,
  BrainCircuit,
  CircleAlert,
  Crosshair,
  Gauge,
  Puzzle,
  ShieldCheck,
  Timer,
  Trophy,
} from "lucide-react";
import { db } from "@/lib/db";
import {
  connectedAccounts,
  games,
  puzzleAttempts,
  puzzles,
  repertoireLines,
  repertoires,
} from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { summarize } from "@/lib/stats";
import { profileMetrics } from "@/lib/weaknesses";
import { safeJsonArray } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/stat";
import { ProfileRadar } from "@/components/charts/profile-radar";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Personal Chess Profile" };

function interpretation(label: string, value: number | null) {
  if (value === null) return null;
  if (label === "Scoring") {
    return value >= 55
      ? "Scoring above break-even in the measured sample."
      : value < 45
        ? "Scoring below break-even. Review the games before treating this as a trend."
        : "Scoring close to break-even.";
  }
  if (label === "Mate vigilance") {
    return value >= 75
      ? "Converting most verified mate-in-one chances in scanned games."
      : "Mate-in-one chances have been missed in scanned games. This is directly verifiable.";
  }
  if (label === "Colour balance") {
    return value >= 85
      ? "Results are broadly similar with both colours."
      : "A meaningful gap exists between your White and Black results.";
  }
  if (label === "Clock habits") {
    return value >= 80
      ? "Few games in this sample ended on time."
      : "Time forfeits are a measurable part of this sample.";
  }
  return value >= 75
    ? "Results are relatively stable across recent games."
    : "Results swing noticeably between games.";
}

export default async function ProfilePage() {
  const session = await requireUser();

  const [rows, puzzleRows, attempts, reps, lines, accounts] = await Promise.all([
    db
      .select()
      .from(games)
      .where(eq(games.userId, session.user.id))
      .orderBy(desc(games.playedAt))
      .limit(1000),
    db.select({ id: puzzles.id }).from(puzzles).where(eq(puzzles.userId, session.user.id)),
    db
      .select({ correct: puzzleAttempts.correct })
      .from(puzzleAttempts)
      .where(eq(puzzleAttempts.userId, session.user.id)),
    db.select({ id: repertoires.id, name: repertoires.name }).from(repertoires).where(eq(repertoires.userId, session.user.id)),
    db
      .select({
        studiedMoves: repertoireLines.studiedMoves,
        correctMoves: repertoireLines.correctMoves,
      })
      .from(repertoireLines)
      .where(eq(repertoireLines.userId, session.user.id)),
    db
      .select({ platform: connectedAccounts.platform, username: connectedAccounts.username })
      .from(connectedAccounts)
      .where(eq(connectedAccounts.userId, session.user.id)),
  ]);

  // Sample games are labelled historical data and must not be mixed into
  // claims about the user's own play (README Data Integrity section).
  const realRows = rows.filter((game) => game.source !== "sample");
  const summary = summarize(realRows);
  const metrics = profileMetrics(realRows, summary);
  const goals = safeJsonArray(session.profile?.goals);
  const formats = safeJsonArray(session.profile?.preferredFormats);
  const studied = lines.reduce((sum, line) => sum + line.studiedMoves, 0);
  const correct = lines.reduce((sum, line) => sum + line.correctMoves, 0);
  const puzzleRate = attempts.length > 0 ? (attempts.filter((a) => a.correct).length / attempts.length) * 100 : null;

  const axisNotes = metrics.axes.map((axis) => ({
    ...axis,
    note: interpretation(axis.label, axis.value),
  }));

  const strengths = [...metrics.axes].sort((a, b) => b.value - a.value).slice(0, 2);
  const strengthKeys = new Set(strengths.map((a) => a.key));
  const gaps = [...metrics.axes]
    .filter((a) => !strengthKeys.has(a.key))
    .sort((a, b) => a.value - b.value)
    .slice(0, 2);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Improve"
        title="Personal Chess Profile"
        description="A living summary of what the data can and cannot say about your play. No archetype is assigned and no metric appears without coverage."
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-gold/25 bg-gold/10 text-[18px] Font-semibold text-gold">
              {session.user.name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join("")}
            </span>
            <div>
              <h2 className="text-[18px] font-semibold tracking-tight text-cream">{session.user.name}</h2>
              <p className="text-[11px] text-muted">{session.user.email}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {accounts.length === 0 ? (
                  <Link href="/accounts" className="text-[10px] font-medium text-gold hover:underline">
                    Connect Chess.com or Lichess →
                  </Link>
                ) : (
                  accounts.map((account) => (
                    <Badge key={account.platform} variant="outline">
                      {account.platform === "chesscom" ? "Chess.com" : "Lichess"} @{account.username}
                    </Badge>
                  ))
                )}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted">Games</p>
              <p className="mt-1 text-[20px] font-semibold tabular-nums text-cream">{summary.total}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted">Score</p>
              <p className="mt-1 text-[20px] font-semibold tabular-nums text-cream">
                {summary.scorePct === null ? "—" : `${Math.round(summary.scorePct)}%`}
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted">Self rating</p>
              <p className="mt-1 text-[20px] font-semibold tabular-nums text-cream">
                {session.profile?.selfRating ?? "—"}
              </p>
            </div>
          </div>
        </div>
        {(goals.length > 0 || formats.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line/60 px-5 py-3">
            {formats.map((format) => (
              <Badge key={format} variant="neutral">
                {format}
              </Badge>
            ))}
            {session.profile?.playsMostly && (
              <span className="text-[10px] text-muted/80">
                plays mostly {session.profile?.playsMostly}
              </span>
            )}
            {goals.map((goal) => (
              <Badge key={goal} variant="gold">
                {goal}
              </Badge>
            ))}
            <Link href="/settings" className="ml-auto text-[10px] text-gold hover:underline">
              Edit goals in settings
            </Link>
          </div>
        )}
      </Card>

      {realRows.length === 0 ? (
        <EmptyState
          icon={<Gauge className="h-5 w-5" />}
          title="No profile data yet"
          description="Your chess profile is built from imported games and practice activity. Add games first; the profile will stay explicitly empty until there is evidence."
          actions={
            <Link href="/sync" className={buttonVariants({ size: "sm" })}>
              Import games
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader
              eyebrow="Measured dimensions"
              title="Profile shape"
              description="Only dimensions with enough data are drawn. This is a descriptive picture, not a rating prediction."
              action={<Badge variant="outline">{metrics.axes.length} of 5 available</Badge>}
            />
            <CardContent className="pt-0">
              {metrics.axes.length >= 3 ? (
                <ProfileRadar axes={metrics.axes} />
              ) : (
                <div className="flex h-[280px] flex-col items-center justify-center px-6 text-center">
                  <CircleAlert className="h-5 w-5 text-muted/40" />
                  <p className="mt-2 text-[12px] font-medium text-cream">Not enough dimensions yet</p>
                  <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted">
                    At least three measured dimensions are needed for a profile shape. Import more
                    games with results, colours and ratings to unlock it.
                  </p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 border-t border-line/60 pt-3 sm:grid-cols-5">
                {[
                  ["Scoring", metrics.scoring],
                  ["Mate vigilance", metrics.tactical],
                  ["Colour balance", metrics.colorBalance],
                  ["Clock habits", metrics.timeManagement],
                  ["Consistency", metrics.consistency],
                ].map(([label, value]) => (
                  <div key={String(label)} className="text-center">
                    <p className="text-[8.5px] uppercase tracking-[0.08em] text-muted/80">{label}</p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-cream">
                      {value === null ? "—" : Math.round(Number(value))}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4 lg:col-span-6">
            <Card>
              <CardHeader title="What stands out" description="The strongest and weakest measured dimensions." />
              <CardContent className="grid gap-3 pt-4 sm:grid-cols-2">
                <div className="rounded-lg border border-positive/20 bg-positive/[0.04] p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-positive">
                    <Trophy className="h-3 w-3" /> Relatively strong
                  </p>
                  <div className="mt-2 space-y-2">
                    {strengths.map((axis) => (
                      <div key={axis.key}>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-cream">{axis.label}</span>
                          <span className="tabular-nums text-positive">{Math.round(axis.value)}</span>
                        </div>
                        <ProgressBar value={axis.value} tone="positive" className="mt-1" height="h-1" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-lg border border-gold/20 bg-gold/[0.04] p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-gold">
                    <Crosshair className="h-3 w-3" /> Worth attention
                  </p>
                  <div className="mt-2 space-y-2">
                    {gaps.map((axis) => (
                      <div key={axis.key}>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-cream">{axis.label}</span>
                          <span className="tabular-nums text-gold">{Math.round(axis.value)}</span>
                        </div>
                        <ProgressBar value={axis.value} tone="gold" className="mt-1" height="h-1" />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader title="How each dimension is measured" />
              <div className="space-y-2 px-5 pb-5 pt-3">
                {axisNotes.map((axis) => (
                  <div key={axis.key} className="rounded-lg border border-line/60 bg-[#0C0E11] px-3 py-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-medium text-cream">{axis.label}</span>
                      <span className="text-[10px] tabular-nums text-muted">{Math.round(axis.value)}/100</span>
                    </div>
                    <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted/70">{axis.note}</p>
                  </div>
                ))}
                {metrics.axes.length === 0 && (
                  <p className="text-[11px] text-muted">No dimension currently has enough data.</p>
                )}
              </div>
            </Card>
          </div>

          <Card className="lg:col-span-4">
            <CardHeader title="Colour record" description="Finished games only." />
            <CardContent className="space-y-3 pt-4">
              {[metrics.white, metrics.black].map((color) => (
                <div key={color.key} className="rounded-lg border border-line/60 bg-[#0C0E11] p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] text-cream">
                      <span className="chess-glyph">{color.key === "white" ? "♔" : "♚"}</span>
                      {color.label}
                    </span>
                    <span className="text-[13px] font-semibold tabular-nums text-cream">
                      {color.scorePct === null ? "—" : `${Math.round(color.scorePct)}%`}
                    </span>
                  </div>
                  <p className="mt-1 text-[9.5px] text-muted/80">
                    {color.games} games · {color.wins}W {color.draws}D {color.losses}L
                  </p>
                </div>
              ))}
              <p className="text-[9.5px] leading-relaxed text-muted/80">
                {metrics.bestOpening
                  ? `Best recurring opening: ${metrics.bestOpening.name} (${Math.round(metrics.bestOpening.scorePct ?? 0)}% over ${metrics.bestOpening.games} games).`
                  : "No opening has three finished games yet."}
              </p>
            </CardContent>
          </Card>

          <Card className="lg:col-span-4">
            <CardHeader title="Practice profile" description="What you have actually trained in TempoLab." />
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] text-muted">
                  <Puzzle className="h-3.5 w-3.5 text-gold" /> Puzzle accuracy
                </span>
                <span className="text-[13px] font-semibold tabular-nums text-cream">
                  {puzzleRate === null ? "—" : `${Math.round(puzzleRate)}%`}
                </span>
              </div>
              <p className="text-[9.5px] text-muted/80">
                {attempts.length} attempt{attempts.length === 1 ? "" : "s"} across {puzzleRows.length}{" "}
                generated position{puzzleRows.length === 1 ? "" : "s"}.
              </p>
              <div className="border-t border-line/60 pt-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] text-muted">
                    <BrainCircuit className="h-3.5 w-3.5 text-gold" /> Repertoire recall
                  </span>
                  <span className="text-[13px] font-semibold tabular-nums text-cream">
                    {studied > 0 ? `${Math.round((correct / studied) * 100)}%` : "—"}
                  </span>
                </div>
                <p className="mt-1 text-[9.5px] text-muted/80">
                  {studied > 0
                    ? `${correct} first-try moves out of ${studied} rehearsed.`
                    : `${reps.length} repertoire${reps.length === 1 ? "" : "s"} created, no rehearsals yet.`}
                </p>
              </div>
              <Link
                href="/training"
                className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-medium text-gold hover:text-gold-bright"
              >
                Open training centre <ArrowRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>

          <Card className="lg:col-span-4">
            <CardHeader title="Data coverage" description="What the profile cannot see yet." />
            <CardContent className="space-y-2 pt-4">
              {[
                {
                  label: "Results & colours",
                  ok: summary.settled >= 5,
                  detail: `${summary.settled} finished games`,
                  icon: ShieldCheck,
                },
                {
                  label: "Opponent ratings",
                  ok: summary.avgOpponent !== null,
                  detail: summary.avgOpponent !== null ? "Available" : "Not supplied by imports",
                  icon: Gauge,
                },
                {
                  label: "Mate chances",
                  ok: summary.mateChances >= 3,
                  detail: `${summary.mateChances} verified chances`,
                  icon: Crosshair,
                },
                {
                  label: "Clock outcomes",
                  ok: metrics.gamesWithTermination >= 5,
                  detail:
                    metrics.gamesWithTermination >= 5
                      ? `${summary.timeLosses} time forfeits in ${metrics.gamesWithTermination} games with recorded terminations`
                      : metrics.gamesWithTermination === 0
                        ? "No termination data in imports"
                        : `Only ${metrics.gamesWithTermination} game${metrics.gamesWithTermination === 1 ? "" : "s"} with recorded terminations`,
                  icon: Timer,
                },
                {
                  label: "Engine analysis",
                  ok: false,
                  detail: "Not run in this build",
                  icon: CircleAlert,
                },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[10.5px] text-muted">
                    <item.icon className="h-3 w-3" /> {item.label}
                  </span>
                  <span
                    className={
                      item.ok
                        ? "text-[9.5px] font-medium text-positive"
                        : "text-[9.5px] font-medium text-muted/80"
                    }
                  >
                    {item.detail}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
