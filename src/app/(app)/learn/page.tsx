import type { Metadata } from "next";
import Link from "next/link";
import { and, count, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { games, puzzleAttempts, repertoireLines } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { SCORECARD_MODES } from "@/lib/scorecard";

export const metadata: Metadata = { title: "Learn" };

export default async function LearnPage() {
  const session = await requireUser();
  const [gameRow, attemptRow, studiedRow] = await Promise.all([
    db.select({ value: count() }).from(games).where(and(eq(games.userId, session.user.id), ne(games.source, "sample"))).get(),
    db.select({ value: count() }).from(puzzleAttempts).where(eq(puzzleAttempts.userId, session.user.id)).get(),
    db.select({ studiedMoves: repertoireLines.studiedMoves }).from(repertoireLines).where(eq(repertoireLines.userId, session.user.id)),
  ]);
  const studied = studiedRow.reduce((s, r) => s + (r.studiedMoves ?? 0), 0);

  const skills = SCORECARD_MODES.filter((m) => m.mode !== "lobby" && m.mode !== "play" && m.mode !== "analyze" && m.mode !== "setup");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Improve"
        title="Learn"
        description="Every skill from the Scorecard, rebuilt as native TempoLab sections. Progress counts below come from your real TempoLab activity — puzzle attempts, games in your journal, and repertoire moves practised."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Games in journal</p>
          <p className="mt-1.5 text-[22px] font-semibold tabular-nums text-cream">{gameRow?.value ?? 0}</p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Puzzle attempts</p>
          <p className="mt-1.5 text-[22px] font-semibold tabular-nums text-cream">{attemptRow?.value ?? 0}</p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Repertoire moves practised</p>
          <p className="mt-1.5 text-[22px] font-semibold tabular-nums text-cream">{studied}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {skills.map((s) => (
          <Link
            key={s.mode}
            href={s.href}
            className="group rounded-xl border border-line/80 bg-surface p-4 transition hover:border-gold/25"
          >
            <p className="text-[13px] font-semibold text-cream group-hover:text-gold-bright">{s.label}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{s.tip}</p>
            <span className="mt-2 inline-block text-[10.5px] font-medium text-gold/80">Open section →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
