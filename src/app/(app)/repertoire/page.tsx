import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { ArrowRight, GitBranch, Target } from "lucide-react";
import { db } from "@/lib/db";
import { repertoireLines, repertoires } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/stat";
import { CreateRepertoireButton } from "@/components/repertoire/create-repertoire";

export const metadata: Metadata = { title: "Opening Repertoire" };

export default async function RepertoirePage() {
  const session = await requireUser();
  const [reps, lines] = await Promise.all([
    db
      .select()
      .from(repertoires)
      .where(eq(repertoires.userId, session.user.id))
      .orderBy(desc(repertoires.createdAt)),
    db
      .select({
        repertoireId: repertoireLines.repertoireId,
        studiedMoves: repertoireLines.studiedMoves,
        correctMoves: repertoireLines.correctMoves,
        lastPracticedAt: repertoireLines.lastPracticedAt,
      })
      .from(repertoireLines)
      .where(eq(repertoireLines.userId, session.user.id)),
  ]);

  const stats = new Map<
    string,
    { lines: number; studied: number; correct: number; lastPracticed: Date | null }
  >();
  for (const line of lines) {
    const entry = stats.get(line.repertoireId) ?? {
      lines: 0,
      studied: 0,
      correct: 0,
      lastPracticed: null,
    };
    entry.lines += 1;
    entry.studied += line.studiedMoves;
    entry.correct += line.correctMoves;
    if (
      line.lastPracticedAt &&
      (!entry.lastPracticed || line.lastPracticedAt > entry.lastPracticed)
    ) {
      entry.lastPracticed = line.lastPracticedAt;
    }
    stats.set(line.repertoireId, entry);
  }

  const totalLines = lines.length;
  const totalStudied = lines.reduce((sum, line) => sum + line.studiedMoves, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Improve"
        title="Opening Repertoire"
        description="Build lines on a legally validated board, annotate the ideas, then rehearse your moves until they are automatic."
        actions={<CreateRepertoireButton />}
      />

      {reps.length === 0 ? (
        <>
          <EmptyState
            icon={<GitBranch className="h-5 w-5" />}
            title="No repertoire yet"
            description="A repertoire is the set of openings you actually intend to play. Create one for White or Black, then add lines move by move. Opening names are recognised from the moves you enter."
            actions={<CreateRepertoireButton label="Create your first repertoire" />}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                title: "Build with legal moves",
                body: "Every move is validated with chess.js. Castling, en passant and promotion behave correctly.",
              },
              {
                title: "Recognise the opening",
                body: "TempoLab names the line from its move sequence and assigns an ECO code when it recognises the family.",
              },
              {
                title: "Practise, don't reread",
                body: "Practice mode plays the opponent's moves and asks you for yours. Results are recorded per line.",
              },
            ].map((item, index) => (
              <div key={item.title} className="rounded-xl border border-line/70 bg-surface p-4">
                <span className="text-[10px] font-semibold tracking-[0.14em] text-gold/70">
                  0{index + 1}
                </span>
                <p className="mt-2 text-[12px] font-medium text-cream">{item.title}</p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line/80 bg-surface p-4">
              <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Repertoires</p>
              <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{reps.length}</p>
              <p className="text-[10px] text-muted">White and Black sets</p>
            </div>
            <div className="rounded-xl border border-line/80 bg-surface p-4">
              <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Saved lines</p>
              <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{totalLines}</p>
              <p className="text-[10px] text-muted">Each line is a move sequence</p>
            </div>
            <div className="rounded-xl border border-line/80 bg-surface p-4">
              <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Moves rehearsed</p>
              <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{totalStudied}</p>
              <p className="text-[10px] text-muted">Across all practice attempts</p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {reps.map((repertoire) => {
              const entry = stats.get(repertoire.id);
              const accuracy =
                entry && entry.studied > 0 ? (entry.correct / entry.studied) * 100 : null;
              return (
                <Link
                  key={repertoire.id}
                  href={`/repertoire/${repertoire.id}`}
                  className="group rounded-xl border border-line/80 bg-surface p-5 transition hover:border-gold/25 hover:bg-surface"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-gold/20 bg-gold/[0.06]">
                        <span className="chess-glyph text-[22px] leading-none text-gold">
                          {repertoire.color === "white" ? "♔" : "♚"}
                        </span>
                      </span>
                      <div>
                        <p className="text-[14px] font-semibold text-cream group-hover:text-gold-bright">
                          {repertoire.name}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-muted">
                          {repertoire.color === "white" ? "White" : "Black"} · {entry?.lines ?? 0} line
                          {(entry?.lines ?? 0) === 1 ? "" : "s"}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-gold" />
                  </div>
                  {repertoire.description && (
                    <p className="mt-3 line-clamp-2 text-[11px] leading-relaxed text-muted">
                      {repertoire.description}
                    </p>
                  )}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[10px] text-muted">
                      <span>Practice accuracy</span>
                      <span className="tabular-nums text-cream">
                        {accuracy === null ? "Not practised" : `${Math.round(accuracy)}%`}
                      </span>
                    </div>
                    <ProgressBar value={accuracy ?? 0} className="mt-1.5" tone="gold" />
                    <p className="mt-1 text-[9.5px] text-muted/80">
                      {entry?.lastPracticed
                        ? `Last practised ${formatDate(entry.lastPracticed)}`
                        : "No practice attempts yet"}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-line/70 bg-[#0C0E11] px-4 py-3">
            <Target className="h-3.5 w-3.5 shrink-0 text-gold/80" />
            <p className="text-[10.5px] leading-relaxed text-muted">
              Practice accuracy is calculated only from completed line rehearsals. It is not an
              engine evaluation and it does not claim to measure your opening understanding.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
