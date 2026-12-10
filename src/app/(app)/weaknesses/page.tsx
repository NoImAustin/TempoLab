import Link from "next/link";
import type { Metadata } from "next";
import { and, count, desc, eq, ne } from "drizzle-orm";
import {
  ArrowRight,
  CircleAlert,
  Crosshair,
  FileSearch,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { db } from "@/lib/db";
import { games, puzzles } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { detectWeaknesses, type Weakness } from "@/lib/weaknesses";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { ScanPuzzlesButton } from "@/components/data-actions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Weakness Analysis" };

const SEVERITY_STYLE: Record<Weakness["severity"], string> = {
  high: "border-negative/25 bg-negative/[0.05]",
  medium: "border-gold/25 bg-gold/[0.04]",
  low: "border-line bg-surface",
};

const SEVERITY_BADGE: Record<Weakness["severity"], "negative" | "gold" | "neutral"> = {
  high: "negative",
  medium: "gold",
  low: "neutral",
};

export default async function WeaknessesPage() {
  const session = await requireUser();

  const [rows, puzzleRows, scannedRow, unscannedRow, puzzleTotal] = await Promise.all([
    db
      .select()
      .from(games)
      .where(eq(games.userId, session.user.id))
      .orderBy(desc(games.playedAt))
      .limit(1500),
    db.select().from(puzzles).where(eq(puzzles.userId, session.user.id)),
    db
      .select({ value: count() })
      .from(games)
      .where(and(eq(games.userId, session.user.id), eq(games.puzzlesScanned, true), ne(games.source, "sample")))
      .get(),
    db
      .select({ value: count() })
      .from(games)
      .where(and(eq(games.userId, session.user.id), eq(games.puzzlesScanned, false), ne(games.source, "sample")))
      .get(),
    db.select({ value: count() }).from(puzzles).where(eq(puzzles.userId, session.user.id)).get(),
  ]);

  // Sample games are labelled historical data and must not be mixed into
  // claims about the user's own play (README Data Integrity section).
  const realRows = rows.filter((game) => game.source !== "sample");

  const weaknesses = detectWeaknesses(realRows, puzzleRows);
  const scanned = scannedRow?.value ?? 0;
  const unscanned = unscannedRow?.value ?? 0;
  const generated = puzzleTotal?.value ?? 0;

  if (realRows.length === 0) {
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow="Improve"
          title="Weakness Analysis"
          description="Findings are generated from stated rules and link back to the exact games behind them."
        />
        <EmptyState
          icon={<Crosshair className="h-5 w-5" />}
          title="No games to examine yet"
          description="Weakness detection needs your games. Import a collection or connect an account; TempoLab will not invent a weakness from an empty journal."
          actions={
            <Link href="/sync" className={buttonVariants({ size: "sm" })}>
              Import games
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Improve"
        title="Weakness Analysis"
        description="Evidence-based findings only. Each rule has a minimum sample, a confidence label and direct links to the games that triggered it."
        actions={<ScanPuzzlesButton remaining={unscanned} />}
      />

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[9.5px] uppercase tracking-[0.14em] text-muted">Findings</p>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{weaknesses.length}</p>
          <p className="text-[10px] text-muted">above the stated thresholds</p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[9.5px] uppercase tracking-[0.14em] text-muted">Games scanned</p>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{scanned}</p>
          <p className="text-[10px] text-muted">{unscanned} awaiting scan</p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[9.5px] uppercase tracking-[0.14em] text-muted">Verified positions</p>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{generated}</p>
          <p className="text-[10px] text-muted">mate-in-one opportunities</p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[9.5px] uppercase tracking-[0.14em] text-muted">Engine analysis</p>
          <p className="mt-2 text-[17px] font-semibold text-muted">Not available</p>
          <p className="text-[10px] text-muted">requires a real engine run</p>
        </div>
      </div>

      {weaknesses.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="No weakness currently meets its threshold"
          description="That is not the same as playing perfectly. The rules require minimum samples and only cover mate-in-one chances, recurring opening scores, time forfeits, colour gaps and results against stronger opponents. Engine-based weaknesses cannot be detected yet."
          actions={
            <>
              <Link href="/analytics" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                Open analytics
              </Link>
              <Link href="/games" className={buttonVariants({ size: "sm" })}>
                Review games
              </Link>
            </>
          }
        />
      ) : (
        <div className="space-y-4">
          {weaknesses.map((weakness) => (
            <div
              key={weakness.id}
              className={cn("rounded-xl border p-5", SEVERITY_STYLE[weakness.severity])}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={SEVERITY_BADGE[weakness.severity]}>{weakness.severity} severity</Badge>
                    <Badge variant="outline">{weakness.confidence}</Badge>
                    <span className="text-[9.5px] uppercase tracking-[0.12em] text-muted/80">
                      {weakness.category}
                    </span>
                  </div>
                  <h2 className="mt-2 text-[16px] font-semibold tracking-tight text-cream">
                    {weakness.title}
                  </h2>
                  <p className="mt-1.5 max-w-2xl text-[11.5px] leading-relaxed text-muted">
                    {weakness.description}
                  </p>
                  <p className="mt-2 text-[10.5px] font-medium tabular-nums text-gold">
                    {weakness.metric}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted/80">Evidence</p>
                  <p className="mt-1 text-[20px] font-semibold tabular-nums text-cream">
                    {weakness.evidenceCount}
                  </p>
                  <p className="text-[9.5px] text-muted/80">
                    across {weakness.gamesCount} game{weakness.gamesCount === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              {weakness.evidence.length > 0 && (
                <div className="mt-4 border-t border-line/50 pt-3">
                  <p className="mb-2 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted/70">
                    <FileSearch className="h-3 w-3" /> Linked evidence
                  </p>
                  <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                    {weakness.evidence.map((item, index) => (
                      <Link
                        key={`${item.gameId}-${index}`}
                        href={`/games/${item.gameId}${item.fen ? "#board" : ""}`}
                        className="group rounded-lg border border-line/60 bg-[#0C0E11]/80 px-3 py-2 transition hover:border-gold/25"
                      >
                        <p className="truncate text-[10.5px] font-medium text-cream group-hover:text-gold-bright">
                          {item.label}
                        </p>
                        {item.detail && (
                          <p className="mt-0.5 text-[9.5px] text-muted/80">{item.detail}</p>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/50 pt-3">
                <Link
                  href={weakness.trainingHref}
                  className={buttonVariants({ variant: "secondary", size: "sm" })}
                >
                  {weakness.trainingLabel} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <span className="text-[9.5px] leading-relaxed text-muted/80">
                  Confidence is rule-based: emerging pattern → potential weakness → recurring
                  weakness as both games and evidence increase.
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            eyebrow="Method"
            title="What is actually being checked"
            description="No neural model decides these. Each finding comes from an explicit rule over your data."
          />
          <div className="space-y-3 px-5 pb-5 pt-4">
            {[
              {
                icon: Crosshair,
                title: "Mate-in-one vigilance",
                body: "Every scanned game is replayed. In each of your turns, mate-in-one moves are generated with legal move rules. If a mate existed and you played something else, that position becomes evidence and a puzzle.",
              },
              {
                icon: TriangleAlert,
                title: "Opening score",
                body: "An opening family needs at least four finished games and a score below 48% before it is reported. The games behind it are listed, so the pattern can be checked rather than trusted blindly.",
              },
              {
                icon: Sparkles,
                title: "Practical patterns",
                body: "Time forfeits, results gaps between colours, and scores against higher-rated opponents only trigger above their stated minimum sample sizes. They are signals to review, not verdicts.",
              },
            ].map((item) => (
              <div key={item.title} className="flex gap-3 rounded-lg border border-line/60 bg-[#0C0E11] p-3">
                <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-[11.5px] font-medium text-cream">{item.title}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            eyebrow="Coverage"
            title="Limits you should know"
            description="The absence of a finding is not proof of strength."
          />
          <div className="space-y-3 px-5 pb-5 pt-4">
            <div className="rounded-lg border border-info/20 bg-info/[0.04] p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-info">
                <ScanSearch className="h-3.5 w-3.5" /> Scan coverage is partial
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted">
                {unscanned > 0
                  ? `${unscanned} game${unscanned === 1 ? " is" : "s are"} not yet scanned for mate-in-one chances. Use the scan button above to process more, 20 at a time.`
                  : "All imported games have been scanned for mate-in-one chances."}
              </p>
            </div>
            <div className="rounded-lg border border-line/60 bg-[#0C0E11] p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-cream">
                <CircleAlert className="h-3.5 w-3.5 text-muted" /> Not covered at all
              </p>
              <ul className="mt-1.5 space-y-1 text-[10px] leading-relaxed text-muted">
                <li>• Blunders, inaccuracies and positional errors (needs engine analysis).</li>
                <li>• Tactical themes beyond mate-in-one.</li>
                <li>• Endgame technique, calculation depth or opening-theory quality.</li>
                <li>• Time management beyond recorded time forfeits.</li>
              </ul>
            </div>
            <div className="rounded-lg border border-line/60 bg-[#0C0E11] p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-cream">
                <ShieldCheck className="h-3.5 w-3.5 text-gold" /> Privacy
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted">
                Detection runs over your stored games on this server. Evidence links only open games
                in your own account.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
