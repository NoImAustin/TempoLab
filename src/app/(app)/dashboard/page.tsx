import Link from "next/link";
import { and, count, desc, eq, gte, ne } from "drizzle-orm";
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Crosshair,
  Database,
  GitBranch,
  Layers,
  Puzzle,
  Swords,
  UploadCloud,
  Users,
} from "lucide-react";
import { db } from "@/lib/db";
import {
  games,
  moveNotes,
  puzzles,
  puzzleAttempts,
  repertoires,
} from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import {
  byColor,
  byOpening,
  byTimeFormat,
  getRecommendations,
  ratingSeries,
  ratingsByPlatform,
  summarize,
} from "@/lib/stats";
import { formatDate, FORMAT_LABELS, SOURCE_LABELS } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StatCard, ProgressBar } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { QuerySelect } from "@/components/ui/query-select";
import { RatingChart } from "@/components/charts/rating-chart";
import { ResultsDonut } from "@/components/charts/results-donut";
import { RecentGameRow } from "@/components/games/recent-game-row";
import { SampleDataButton } from "@/components/data-actions";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Dashboard" };

type SearchParams = Promise<{ range?: string; platform?: string }>;

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireUser();
  const params = await searchParams;
  const range = ["25", "50", "100", "all"].includes(params.range ?? "")
    ? (params.range as string)
    : "50";
  const platform = params.platform && params.platform !== "all" ? params.platform : "all";
  const limit = range === "all" ? 2000 : Number(range);

  // Exclude sample games from stats by default — they are not the user's play
  const baseWhere = and(
    eq(games.userId, session.user.id),
    ne(games.source, "sample"),
    platform !== "all" ? eq(games.source, platform) : undefined,
  );

  const [
    rows,
    totalRow,
    sampleRow,
    sources,
    puzzleCountRow,
    repertoireCountRow,
    noteCountRow,
    attemptRows,
    recentAttempts,
  ] = await Promise.all([
    db.select().from(games).where(baseWhere).orderBy(desc(games.playedAt)).limit(limit),
    db
      .select({ value: count() })
      .from(games)
      .where(eq(games.userId, session.user.id)),
    db
      .select({ value: count() })
      .from(games)
      .where(and(eq(games.userId, session.user.id), eq(games.source, "sample"))),
    db
      .select({ source: games.source })
      .from(games)
      .where(eq(games.userId, session.user.id))
      .groupBy(games.source),
    db
      .select({ value: count() })
      .from(puzzles)
      .where(eq(puzzles.userId, session.user.id)),
    db
      .select({ value: count() })
      .from(repertoires)
      .where(eq(repertoires.userId, session.user.id)),
    db
      .select({ value: count() })
      .from(moveNotes)
      .where(
        and(
          eq(moveNotes.userId, session.user.id),
          gte(moveNotes.createdAt, new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)),
        ),
      ),
    db
      .select({ correct: puzzleAttempts.correct, createdAt: puzzleAttempts.createdAt })
      .from(puzzleAttempts)
      .where(
        and(
          eq(puzzleAttempts.userId, session.user.id),
          gte(puzzleAttempts.createdAt, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)),
        ),
      ),
    db
      .select({ id: puzzleAttempts.id, correct: puzzleAttempts.correct, createdAt: puzzleAttempts.createdAt })
      .from(puzzleAttempts)
      .where(eq(puzzleAttempts.userId, session.user.id))
      .orderBy(desc(puzzleAttempts.createdAt))
      .limit(1),
  ]);

  const totalGames = totalRow[0]?.value ?? 0;
  const sampleCount = sampleRow[0]?.value ?? 0;
  const puzzleCount = puzzleCountRow[0]?.value ?? 0;
  const repertoireCount = repertoireCountRow[0]?.value ?? 0;
  const noteCount = noteCountRow[0]?.value ?? 0;
  const attempts30 = attemptRows.length;
  const correct30 = attemptRows.filter((row) => row.correct).length;

  // Sample games are labelled historical data and must not be mixed into
  // claims about the user's own play (README Data Integrity section).
  const realRows = rows.filter((game) => game.source !== "sample");

  const realTotalGames = totalGames - sampleCount;
  if (realTotalGames === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Overview"
          title={`Welcome, ${session.user.name.split(" ")[0] || session.user.name}`}
          description="Your command centre is ready. It stays empty — deliberately — until real games arrive."
          actions={
            <>
              <Link href="/accounts" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                Connect account
              </Link>
              <Link href="/sync" className={buttonVariants({ size: "sm" })}>
                <UploadCloud className="h-3.5 w-3.5" /> Import games
              </Link>
            </>
          }
        />

        <Card className="relative overflow-hidden border-gold/15">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(201,164,92,0.1),transparent_70%)]" />
          <div className="relative p-6 sm:p-10">
            <div className="max-w-2xl">
              <Badge variant="gold" className="mb-4">No games yet</Badge>
              <h2 className="font-display text-[32px] leading-tight text-cream sm:text-[38px]">
                Your first real data point is one import away.
              </h2>
              <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-muted">
                TempoLab only calculates from games you own. Pick a route below — all roads lead to
                the same journal, and duplicate imports are detected.
              </p>
            </div>

            <div className="mt-8 grid gap-3 md:grid-cols-3">
              {[
                {
                  icon: UploadCloud,
                  title: "Bring your own PGN",
                  body: "Upload one file or a whole collection. Preview and validate every game before importing.",
                  href: "/sync",
                  cta: "Open Custom Sync",
                },
                {
                  icon: Users,
                  title: "Sync a platform",
                  body: "Validate a public Chess.com or Lichess username. No platform password is ever requested.",
                  href: "/accounts",
                  cta: "Connect account",
                },
                {
                  icon: Database,
                  title: "Record over the board",
                  body: "Enter a club or tournament game manually, including moves recorded on a legal board.",
                  href: "/sync?tab=manual",
                  cta: "Record a game",
                },
              ].map((option) => (
                <Link
                  key={option.title}
                  href={option.href}
                  className="group rounded-xl border border-line/80 bg-[#0C0E11]/80 p-4 transition hover:border-gold/25 hover:bg-[#0C0E11]"
                >
                  <option.icon className="h-[18px] w-[18px] text-gold" strokeWidth={1.7} />
                  <h3 className="mt-3 text-[13px] font-semibold text-cream">{option.title}</h3>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{option.body}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-gold/90">
                    {option.cta}
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-lg border border-line/70 bg-surface/60 px-4 py-3">
              <div className="flex-1">
                <p className="text-[11.5px] font-medium text-cream">Want to explore first?</p>
                <p className="mt-0.5 text-[10.5px] text-muted">
                  Load five real historical games. They are clearly labelled as sample data and can
                  be removed at any time.
                </p>
              </div>
              <SampleDataButton />
            </div>
          </div>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <EmptyState
            compact
            icon={<Crosshair className="h-4 w-4" />}
            title="No invented statistics"
            description="A dashboard with placeholder ratings would look complete and teach you nothing. This one waits for evidence."
          />
          <EmptyState
            compact
            icon={<Clock3 className="h-4 w-4" />}
            title="No forced onboarding"
            description="You can connect accounts later. Nothing is marked as verified until the platform actually confirms it."
          />
        </div>
      </div>
    );
  }

  const summary = summarize(realRows);
  const ratings = ratingsByPlatform(realRows);
  const series = ratingSeries(realRows);
  const openings = byOpening(realRows, 1).slice(0, 5);
  const colors = byColor(realRows);
  const formats = byTimeFormat(realRows).filter((f) => f.games > 0);
  const recommendations = getRecommendations({
    games: realRows,
    summary,
    puzzleCount,
    repertoireCount,
    recentNoteCount: noteCount,
  });

  const sourceOptions = [
    { value: "all", label: "All platforms" },
    ...sources.map(({ source }) => ({
      value: source,
      label: SOURCE_LABELS[source] ?? source,
    })),
  ];

  const selectedRating =
    platform !== "all" ? ratings.find((r) => r.platform === platform) : ratings[0];
  const ratingValue = selectedRating?.current ?? session.profile?.selfRating;
  const ratingLabel = selectedRating
    ? `${selectedRating.label} rating`
    : session.profile?.selfRating
      ? "Self-reported rating"
      : "Current rating";
  const ratingHint = selectedRating
    ? selectedRating.change === null
      ? "Not enough 30-day data for a trend"
      : `${selectedRating.change > 0 ? "+" : ""}${selectedRating.change} in the last 30 days`
    : "Not imported from a platform";

  const mateRate =
    summary.mateChances > 0 && summary.mateConversionPct !== null
      ? Math.round(summary.mateConversionPct)
      : null;

  const recentGames = rows.slice(0, 6);
  const latestAttempt = recentAttempts[0];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${session.user.name.split(" ")[0] || session.user.name}`}
        description={`A measured view of your games. Filter the sample below; every figure on this page responds to it.`}
        actions={
          <>
            <Link href="/accounts" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              Sync accounts
            </Link>
            <Link href="/sync" className={buttonVariants({ size: "sm" })}>
              <UploadCloud className="h-3.5 w-3.5" /> Import games
            </Link>
          </>
        }
      />

      {sampleCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-info/15 bg-info/[0.045] px-4 py-2.5">
          <p className="text-[11.5px] leading-relaxed text-muted">
            <span className="font-medium text-info">Sample dataset active.</span>{" "}
            {sampleCount} historical game{sampleCount === 1 ? "" : "s"} are in your journal,
            clearly labelled, and excluded from these statistics. They are real games, but not your games.
          </p>
          <Link href="/settings" className="text-[11px] font-medium text-info hover:underline">
            Manage sample data
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <QuerySelect
          param="range"
          value={range}
          label="Game sample"
          options={[
            { value: "25", label: "Last 25 games" },
            { value: "50", label: "Last 50 games" },
            { value: "100", label: "Last 100 games" },
            { value: "all", label: "All games" },
          ]}
        />
        {sourceOptions.length > 1 && (
          <QuerySelect
            param="platform"
            value={platform}
            label="Platform"
            options={sourceOptions}
          />
        )}
        <span className="text-[10.5px] text-muted/80">
          {rows.length} game{rows.length === 1 ? "" : "s"} in this selection · avg opponent{" "}
          {summary.avgOpponent ? Math.round(summary.avgOpponent) : "—"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={ratingLabel}
          value={ratingValue ?? "—"}
          hint={ratingHint}
          detail={selectedRating ? `${selectedRating.games} rated games in selection` : undefined}
          icon={<Layers className="h-4 w-4" />}
          tone="gold"
        />
        <StatCard
          label="Score rate"
          value={summary.scorePct === null ? "—" : `${Math.round(summary.scorePct)}%`}
          hint={`${summary.wins}W · ${summary.draws}D · ${summary.losses}L`}
          detail={`${summary.settled} games with a recorded result`}
          icon={<Swords className="h-4 w-4" />}
        />
        <StatCard
          label="Games in journal"
          value={realTotalGames}
          hint={`${realRows.length} in current selection`}
          detail={sampleCount > 0 ? `${sampleCount} sample game${sampleCount === 1 ? "" : "s"} excluded from stats` : "All imports are unified"}
          icon={<Database className="h-4 w-4" />}
        />
        <StatCard
          label="Mate-in-one rate"
          value={mateRate === null ? "—" : `${mateRate}%`}
          hint={
            summary.mateChances > 0
              ? `${summary.mateChances - summary.missedMates} of ${summary.mateChances} verified chances found`
              : "No mate-in-one chances found yet"
          }
          detail="Rules-verified · recent scanned games"
          icon={<Crosshair className="h-4 w-4" />}
          tone={mateRate !== null && mateRate < 60 ? "negative" : "positive"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader
            title="Rating progression"
            description="Separate lines for each source and rating system. Platform ratings are never merged."
            action={
              <Badge variant="outline">
                {rows.length} games
              </Badge>
            }
          />
          <CardContent className="pt-3">
            <RatingChart points={series} height={252} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader
            title="Results"
            description="Only games with a recorded result are counted."
            action={<Badge variant="outline">{summary.settled} scored</Badge>}
          />
          <CardContent className="pt-3">
            <ResultsDonut
              wins={summary.wins}
              losses={summary.losses}
              draws={summary.draws}
              scorePct={summary.scorePct}
            />
            {summary.unknown > 0 && (
              <p className="mt-3 border-t border-line/60 pt-2.5 text-[10px] text-muted/80">
                {summary.unknown} game{summary.unknown === 1 ? "" : "s"} without a usable result are
                excluded from the score. They remain in the journal.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Recent games"
            description="Most recent first."
            action={
              <Link href="/games" className="text-[11px] font-medium text-gold hover:text-gold-bright">
                View journal
              </Link>
            }
          />
          <div className="mt-3">
            {recentGames.map((game) => (
              <RecentGameRow key={game.id} game={game} />
            ))}
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader
              eyebrow="Focus now"
              title="What deserves attention"
              description="Generated from the games above, with the evidence attached."
            />
            <div className="mt-3 divide-y divide-line/50">
              {recommendations.map((rec, index) => (
                <Link
                  key={rec.id}
                  href={rec.href}
                  className="group flex gap-3 px-5 py-3 transition hover:bg-white/[0.02]"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-gold/20 bg-gold/[0.06] text-[9px] font-semibold text-gold">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-cream group-hover:text-gold-bright">
                      {rec.title}
                    </p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{rec.reason}</p>
                    <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-gold/80">
                      {rec.cta} <ArrowUpRight className="h-2.5 w-2.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Practice snapshot"
              description="Training activity and available material."
              action={
                <Link href="/training" className="text-[11px] font-medium text-gold hover:text-gold-bright">
                  Training
                </Link>
              }
            />
            <CardContent className="grid grid-cols-3 gap-3 pt-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Puzzles</p>
                <p className="mt-1 text-[20px] font-semibold tabular-nums text-cream">{puzzleCount}</p>
                <p className="text-[9.5px] text-muted/80">in your set</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">30-day rate</p>
                <p className="mt-1 text-[20px] font-semibold tabular-nums text-cream">
                  {attempts30 > 0 ? `${Math.round((correct30 / attempts30) * 100)}%` : "—"}
                </p>
                <p className="text-[9.5px] text-muted/80">
                  {attempts30 > 0 ? `${correct30}/${attempts30} correct` : "no attempts"}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Repertoires</p>
                <p className="mt-1 text-[20px] font-semibold tabular-nums text-cream">
                  {repertoireCount}
                </p>
                <p className="text-[9.5px] text-muted/80">saved</p>
              </div>
            </CardContent>
            <div className="border-t border-line/60 px-5 py-3">
              <p className="text-[10.5px] leading-relaxed text-muted">
                {latestAttempt
                  ? `Last puzzle attempt ${latestAttempt.correct ? "solved" : "missed"} · ${formatDate(latestAttempt.createdAt, { month: "short", day: "numeric" })}`
                  : "No puzzle attempts recorded yet."}{" "}
                <Link href="/puzzles" className="text-gold/85 hover:underline">
                  Open puzzle training
                </Link>
              </p>
            </div>
          </Card>
        </div>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Opening performance"
            description="Top families by games played. Score treats a draw as half a point."
            action={
              <Link href="/analytics" className="text-[11px] font-medium text-gold hover:text-gold-bright">
                Full analytics
              </Link>
            }
          />
          <CardContent className="pt-3">
            {openings.length === 0 ? (
              <p className="text-[12px] text-muted">No opening names were supplied with these games.</p>
            ) : (
              <div className="space-y-3">
                {openings.map((opening) => (
                  <div key={opening.name} className="group">
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-cream">{opening.name}</p>
                        <p className="text-[9.5px] text-muted/80">
                          {opening.games} game{opening.games === 1 ? "" : "s"} · {opening.wins}W{" "}
                          {opening.draws}D {opening.losses}L
                        </p>
                      </div>
                      <span className="shrink-0 text-[12px] font-semibold tabular-nums text-cream">
                        {opening.scorePct === null ? "—" : `${Math.round(opening.scorePct)}%`}
                      </span>
                    </div>
                    <ProgressBar
                      value={opening.scorePct ?? 0}
                      tone={
                        (opening.scorePct ?? 0) >= 55
                          ? "positive"
                          : (opening.scorePct ?? 0) < 45
                            ? "negative"
                            : "gold"
                      }
                      className="mt-1.5"
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader title="Colour & rhythm" description="Where results differ, with sample sizes." />
          <CardContent className="pt-3">
            <div className="grid grid-cols-2 gap-4">
              {colors.map((color) => (
                <div key={color.key} className="rounded-lg border border-line/70 bg-[#0C0E11] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-cream">
                      {color.key === "white" ? "As White" : "As Black"}
                    </span>
                    <span className="chess-glyph text-[16px] text-muted">
                      {color.key === "white" ? "♔" : "♚"}
                    </span>
                  </div>
                  <p className="mt-2 text-[22px] font-semibold tabular-nums text-cream">
                    {color.scorePct === null ? "—" : `${Math.round(color.scorePct)}%`}
                  </p>
                  <p className="text-[9.5px] text-muted/80">
                    {color.games} game{color.games === 1 ? "" : "s"} · {color.wins}W {color.draws}D{" "}
                    {color.losses}L
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {formats.length === 0 ? (
                <p className="text-[11px] text-muted">Time formats were not supplied with these games.</p>
              ) : (
                formats.slice(0, 3).map((format) => (
                  <div key={format.key} className="flex items-center justify-between gap-3">
                    <span className="text-[11px] text-muted">{FORMAT_LABELS[format.key] ?? format.key}</span>
                    <div className="flex flex-1 items-center gap-2">
                      <ProgressBar
                        value={format.scorePct ?? 0}
                        tone={(format.scorePct ?? 0) >= 50 ? "gold" : "negative"}
                        className="flex-1"
                        height="h-1"
                      />
                      <span className="w-10 text-right text-[10.5px] font-medium tabular-nums text-muted">
                        {format.scorePct === null ? "—" : `${Math.round(format.scorePct)}%`}
                      </span>
                      <span className="w-14 text-right text-[9.5px] tabular-nums text-muted/80">
                        {format.games}g
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3">
              <span className="flex items-center gap-1.5 text-[10px] text-muted">
                <GitBranch className="h-3 w-3 text-gold/70" />
                {repertoireCount > 0 ? `${repertoireCount} repertoire${repertoireCount === 1 ? "" : "s"}` : "No repertoire yet"}
              </span>
              <Link href="/repertoire" className="text-[10.5px] font-medium text-gold hover:text-gold-bright">
                Open repertoire
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-start gap-2 px-1 pb-2 text-[10px] leading-relaxed text-muted/80">
        <Puzzle className="mt-0.5 h-3 w-3 shrink-0" />
        Mate-in-one detection only examines scanned games. Games beyond the initial scan can be
        processed from the Puzzles or Weaknesses pages. Accuracy and engine evaluation appear only
        after real analysis — not before.
      </div>
    </div>
  );
}
