import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { ArrowLeft, GitBranch } from "lucide-react";
import { db } from "@/lib/db";
import { repertoireLines, repertoires } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { RepertoireStudio } from "@/components/repertoire/repertoire-studio";
import { CreateRepertoireButton } from "@/components/repertoire/create-repertoire";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Repertoire studio" };

export default async function RepertoireDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireUser();
  const { id } = await params;

  const repertoire = await db
    .select()
    .from(repertoires)
    .where(and(eq(repertoires.id, id), eq(repertoires.userId, session.user.id)))
    .get();
  if (!repertoire) notFound();

  const lines = await db
    .select()
    .from(repertoireLines)
    .where(
      and(
        eq(repertoireLines.repertoireId, repertoire.id),
        eq(repertoireLines.userId, session.user.id),
      ),
    )
    .orderBy(asc(repertoireLines.createdAt));

  const studied = lines.reduce((sum, line) => sum + line.studiedMoves, 0);
  const correct = lines.reduce((sum, line) => sum + line.correctMoves, 0);
  const accuracy = studied > 0 ? (correct / studied) * 100 : null;
  const lastPractised = lines
    .map((line) => line.lastPracticedAt)
    .filter((date): date is Date => Boolean(date))
    .sort((a, b) => b.getTime() - a.getTime())[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/repertoire"
            className="mb-2 inline-flex items-center gap-1 text-[11px] text-muted transition hover:text-cream"
          >
            <ArrowLeft className="h-3 w-3" /> Opening Repertoire
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold/20 bg-gold/[0.06]">
              <span className="chess-glyph text-[21px] leading-none text-gold">
                {repertoire.color === "white" ? "♔" : "♚"}
              </span>
            </span>
            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-cream">
              {repertoire.name}
            </h1>
            <Badge variant="gold">{repertoire.color === "white" ? "White" : "Black"}</Badge>
          </div>
          {repertoire.description && (
            <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-muted">
              {repertoire.description}
            </p>
          )}
          <p className="mt-1 text-[10.5px] text-muted/80">
            {lines.length} line{lines.length === 1 ? "" : "s"} · {studied} moves rehearsed ·{" "}
            {accuracy === null ? "no practice accuracy yet" : `${Math.round(accuracy)}% first-try accuracy`}
            {lastPractised ? ` · last practised ${formatDate(lastPractised)}` : ""}
          </p>
        </div>
        <CreateRepertoireButton />
      </div>

      {lines.length === 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-info/15 bg-info/[0.04] px-4 py-3">
          <GitBranch className="mt-0.5 h-4 w-4 shrink-0 text-info" />
          <p className="text-[11.5px] leading-relaxed text-muted">
            This repertoire is empty. Start by playing the main line you want to play as{" "}
            {repertoire.color === "white" ? "White" : "Black"} on the board below, then save it.
            Opening recognition updates as you add moves.
          </p>
        </div>
      )}

      <RepertoireStudio
        repertoire={{
          id: repertoire.id,
          name: repertoire.name,
          color: repertoire.color === "black" ? "black" : "white",
          description: repertoire.description,
        }}
        lines={lines.map((line) => ({
          id: line.id,
          name: line.name,
          moves: line.moves.split(" ").filter(Boolean),
          notes: line.notes ?? "",
          openingName: line.openingName,
          eco: line.eco,
          attempts: line.attempts,
          studiedMoves: line.studiedMoves,
          correctMoves: line.correctMoves,
          lastPracticedAt: line.lastPracticedAt?.getTime() ?? null,
        }))}
      />
    </div>
  );
}
