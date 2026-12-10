import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ArrowUpRight, BarChart3, Flame, Info, Target, Timer, TrendingUp } from "lucide-react";
import { db } from "@/lib/db";
import { games } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import {
  byColor,
  byOpening,
  byOpponentStrength,
  byTimeFormat,
  currentStreak,
  monthlyResults,
  ratingSeries,
  ratingsByPlatform,
  resultVolatility,
  summarize,
} from "@/lib/stats";
import { formatShortDate, FORMAT_LABELS } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StatCard, ProgressBar } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { RatingChart } from "@/components/charts/rating-chart";
import { MonthlyResultsChart } from "@/components/charts/monthly-results-chart";

export const metadata: Metadata = { title: "Analytics" };

function pct(value: number | null) {
  return value === null ? "—" : `${Math.round(value)}%`;
}

export default async function AnalyticsPage() {
  const session = await requireUser();
  const rows = await db
    .select()
    .from(games)
    .where(eq(games.userId, session.user.id))
    .orderBy(desc(games.playedAt))
    .limit(3000);

  // Sample games are labelled historical data and must not be mixed into
  // claims about the user's own play (README Data Integrity section).
  const realRows = rows.filter((game) => game.source !== "sample");

  if (realRows.length === 0) {
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow="Analyse"
          title="Analytics"
          description="Real breakdowns from your own games — no placeholder averages, no invented accuracy."
        />
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No data to analyse yet"
          description="Import or record a few games first. Analytics appear once there is something real to measure, and every comparison will state its sample size."
          actions={
            <>
              <Link href="/sync" className={buttonVariants({ size: "sm" })}>
                Import games
              </Link>
              <Link href="/accounts" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                Connect account
              </Link>
            </>
          }
        />
      </div>
    );
  }

  const summary = summarize(realRows);
  const colors = byColor(realRows);
  const formats = byTimeFormat(realRows).filter((format) => format.games > 0);
  const openings = byOpening(realRows, 2);
  const bands = byOpponentStrength(realRows);
  const months = monthlyResults(realRows, 6);
  const streak = currentStreak(realRows);
  const volatility = resultVolatility(realRows);
  const series = ratingSeries(realRows);
  const ratings = ratingsByPlatform(realRows);
  const settledRatio = summary.total > 0 ? (summary.settled / summary.total) * 100 : 0;

  const topOpenings = openings.slice(0, 10);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Analyse"
        title="Analytics"
        description={`Computed from ${summary.total} of your games in your journal. Results use only finished games; missing fields stay empty.`}
        actions={<Badge variant="outline">All games · no filters</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Score rate"
          value={pct(summary.scorePct)}
          hint={`${summary.wins}W · ${summary.draws}D · ${summary.losses}L`}
          detail={`${summary.settled} of ${summary.total} games have a result`}
          icon={<Target className="h-4 w-4" />}
          tone="gold"
        />
        <StatCard
          label="Average opponent"
          value={summary.avgOpponent ? Math.round(summary.avgOpponent) : "—"}
          hint={summary.avgPlayer ? `Your average ${Math.round(summary.avgPlayer)}` : "Your rating not supplied"}
          detail="Averaged only over games with ratings"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatCard
          label="Result volatility"
          value={volatility === null ? "—" : volatility.toFixed(0)}
          hint={volatility === null ? "Needs at least 5 results" : "Standard deviation of score"}
          detail={volatility === null ? undefined : volatility > 45 ? "High swing between results" : "Stable scoring pattern"}
          icon={<Flame className="h-4 w-4" />}
          tone={volatility !== null && volatility > 45 ? "negative" : undefined}
        />
        <StatCard
          label="Current streak"
          value={streak ? `${streak.count}` : "—"}
          hint={streak ? `${streak.type}${streak.count === 1 ? "" : "s"} in a row` : "No finished games"}
          detail={summary.timeLosses > 0 ? `${summary.timeLosses} games ended on time` : "No time forfeits recorded"}
          icon={<Timer className="h-4 w-4" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader
            eyebrow="Rating history"
            title="Rating progression by platform"
            description="Platforms are never merged. Each line is a separate rating pool from the source data."
            action={<Badge variant="outline">{series.length} rated games</Badge>}
          />
          <CardContent className="pt-3">
            <RatingChart points={series} height={280} />
            <div className="mt-3 grid gap-2 border-t border-line/60 pt-3 sm:grid-cols-3">
              {ratings.map((rating) => (
                <div key={rating.platform} className="rounded-lg border border-line/60 bg-[#0C0E11] px-3 py-2">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">{rating.label}</p>
                  <p className="mt-0.5 text-[16px] font-semibold tabular-nums text-cream">
                    {rating.current ?? "—"}
                    {rating.change !== null && (
                      <span className={rating.change >= 0 ? "ml-1.5 text-[10px] text-positive" : "ml-1.5 text-[10px] text-negative"}>
                        {rating.change > 0 ? "+" : ""}
                        {rating.change}
                      </span>
                    )}
                  </p>
                  <p className="text-[9px] text-muted/80">{rating.games} rated games</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader
            eyebrow="Six months"
            title="Monthly results"
            description="Win / draw / loss counts by calendar month."
            action={<Badge variant="outline">{months.reduce((sum, m) => sum + m.games, 0)} games</Badge>}
          />
          <CardContent className="pt-3">
            <MonthlyResultsChart data={months} />
            <div className="mt-2 space-y-1.5 border-t border-line/60 pt-3">
              {months.slice(-3).reverse().map((month) => (
                <div key={month.month} className="flex items-center justify-between text-[10.5px]">
                  <span className="text-muted">
                    {new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(
                      new Date(`${month.month}-01T12:00:00Z`),
                    )}
                  </span>
                  <span className="tabular-nums text-cream">
                    {month.games} games · {pct(month.scorePct)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader title="By colour" description="Finished games with a known colour and result." />
          <CardContent className="space-y-4 pt-4">
            {colors.map((color) => (
              <div key={color.key}>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-[12px] text-cream">
                    <span className="chess-glyph text-[14px]">{color.key === "white" ? "♔" : "♚"}</span>
                    {color.label}
                    <span className="text-[10px] text-muted/80">{color.games} games</span>
                  </span>
                  <span className="text-[12px] font-semibold tabular-nums text-cream">{pct(color.scorePct)}</span>
                </div>
                <ProgressBar
                  value={color.scorePct ?? 0}
                  tone={(color.scorePct ?? 0) >= 55 ? "positive" : (color.scorePct ?? 0) < 45 ? "negative" : "gold"}
                  className="mt-1.5"
                />
                <p className="mt-1 text-[9.5px] text-muted/80">
                  {color.wins}W {color.draws}D {color.losses}L
                </p>
              </div>
            ))}
            {colors.every((color) => color.games === 0) && (
              <p className="text-[11px] text-muted">No finished games have a recorded colour yet.</p>
            )}
            <div className="rounded-lg border border-line/60 bg-[#0C0E11] p-3">
              <p className="flex items-center gap-1.5 text-[10.5px] font-medium text-cream">
                <Info className="h-3 w-3 text-gold" /> Colour detection
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted">
                Colour is taken from PGN headers or the side you selected on import. Games where it
                could not be determined are excluded from these splits, not guessed.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader title="By time control" description="Uses the PGN TimeControl when present." />
          <CardContent className="space-y-4 pt-4">
            {formats.length === 0 ? (
              <p className="text-[11px] text-muted">No time control data was supplied with these games.</p>
            ) : (
              formats.map((format) => (
                <div key={format.key}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] text-cream">
                      {FORMAT_LABELS[format.key] ?? format.key}
                      <span className="ml-1.5 text-[10px] text-muted/80">{format.games} games</span>
                    </span>
                    <span className="text-[12px] font-semibold tabular-nums text-cream">{pct(format.scorePct)}</span>
                  </div>
                  <ProgressBar
                    value={format.scorePct ?? 0}
                    tone={(format.scorePct ?? 0) >= 55 ? "positive" : (format.scorePct ?? 0) < 45 ? "negative" : "gold"}
                    className="mt-1.5"
                  />
                  <p className="mt-1 text-[9.5px] text-muted/80">
                    {format.wins}W {format.draws}D {format.losses}L
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Opening families"
            description="Minimum two finished games. Score treats a draw as half a point."
            action={<Badge variant="outline">{openings.length} families</Badge>}
          />
          <CardContent className="pt-3">
            {topOpenings.length === 0 ? (
              <p className="text-[11.5px] text-muted">
                Opening names are not available in these games, or no family has two finished games
                yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="text-[9px] uppercase tracking-[0.1em] text-muted/80">
                    <tr className="border-b border-line/60">
                      <th className="pb-2">Opening</th>
                      <th className="pb-2 text-right">Games</th>
                      <th className="pb-2 text-right">W</th>
                      <th className="pb-2 text-right">D</th>
                      <th className="pb-2 text-right">L</th>
                      <th className="pb-2 text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topOpenings.map((opening) => (
                      <tr key={opening.name} className="border-b border-line/40 last:border-b-0">
                        <td className="max-w-[220px] truncate py-2 pr-3 text-cream">{opening.name}</td>
                        <td className="py-2 text-right tabular-nums text-muted">{opening.games}</td>
                        <td className="py-2 text-right tabular-nums text-positive">{opening.wins}</td>
                        <td className="py-2 text-right tabular-nums text-muted">{opening.draws}</td>
                        <td className="py-2 text-right tabular-nums text-negative">{opening.losses}</td>
                        <td className="py-2 text-right">
                          <span
                            className={
                              (opening.scorePct ?? 0) >= 55
                                ? "font-medium tabular-nums text-positive"
                                : (opening.scorePct ?? 0) < 45
                                  ? "font-medium tabular-nums text-negative"
                                  : "font-medium tabular-nums text-cream"
                            }
                          >
                            {pct(opening.scorePct)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Link
              href="/games"
              className="mt-3 inline-flex items-center gap-1 text-[10.5px] font-medium text-gold hover:text-gold-bright"
            >
              Browse games <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader title="Opponent strength" description="Only games where both ratings are present." />
          <CardContent className="space-y-4 pt-4">
            {bands.map((band) => (
              <div key={band.key}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-cream">{band.label}</span>
                  <span className="text-[11px] font-medium tabular-nums text-cream">{pct(band.scorePct)}</span>
                </div>
                <ProgressBar
                  value={band.scorePct ?? 0}
                  tone={band.games === 0 ? "muted" : (band.scorePct ?? 0) >= 50 ? "gold" : "negative"}
                  className="mt-1.5"
                  height="h-1"
                />
                <p className="mt-1 text-[9px] text-muted/80">
                  {band.games} games · {band.wins}W {band.draws}D {band.losses}L
                </p>
              </div>
            ))}
            <div className="rounded-lg border border-line/60 bg-[#0C0E11] p-3 text-[10px] leading-relaxed text-muted">
              A small band is a small sample. Nothing here is adjusted for rating differences; it is
              a direct record of results.
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-line/70 bg-surface p-4">
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Data completeness</p>
          <p className="mt-2 text-[22px] font-semibold tabular-nums text-cream">{Math.round(settledRatio)}%</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
            of games have a usable result. {summary.unknown > 0
              ? `${summary.unknown} unfinished or unknown games are excluded from scoring.`
              : "No unknown results in the journal."}
          </p>
        </div>
        <div className="rounded-xl border border-line/70 bg-surface p-4">
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Mate-in-one vigilance</p>
          <p className="mt-2 text-[22px] font-semibold tabular-nums text-cream">{pct(summary.mateConversionPct)}</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
            {summary.mateChances > 0
              ? `${summary.mateChances - summary.missedMates} of ${summary.mateChances} scanned chances were converted. Scan coverage is partial.`
              : "No verified mate-in-one chances found in scanned games."}
          </p>
        </div>
        <div className="rounded-xl border border-line/70 bg-surface p-4">
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Engine metrics</p>
          <p className="mt-2 text-[22px] font-semibold tabular-nums text-cream">—</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
            Accuracy, ACPL and blunder counts are unavailable because no engine analysis has been
            run. They are not estimated from results.
          </p>
        </div>
      </div>

      <p className="px-1 pb-2 text-[10px] leading-relaxed text-muted/80">
        Last game {formatShortDate(realRows[0]?.playedAt)}. Computations cover up to the 3,000 most recent
        games in this account; sample games are excluded from all statistics.
      </p>
    </div>
  );
}
