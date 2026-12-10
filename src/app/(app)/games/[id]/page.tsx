import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { games, moveNotes, puzzles } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { movesFromPgn } from "@/lib/chess-utils";
import { formatDate, FORMAT_LABELS, safeJsonArray, SOURCE_LABELS } from "@/lib/utils";
import { GameReview } from "@/components/games/game-review";
import { buttonVariants } from "@/components/ui/button";
import { Badge, ResultBadge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Game review" };

export default async function GameDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireUser();
  const { id } = await params;

  const game = await db
    .select()
    .from(games)
    .where(and(eq(games.id, id), eq(games.userId, session.user.id)))
    .get();

  if (!game) notFound();

  const [notes, gamePuzzles] = await Promise.all([
    db
      .select()
      .from(moveNotes)
      .where(and(eq(moveNotes.gameId, game.id), eq(moveNotes.userId, session.user.id)))
      .orderBy(asc(moveNotes.ply)),
    db
      .select({
        id: puzzles.id,
        ply: puzzles.ply,
        fen: puzzles.fen,
        solutionSan: puzzles.solutionSan,
        playedMove: puzzles.playedMove,
      })
      .from(puzzles)
      .where(and(eq(puzzles.gameId, game.id), eq(puzzles.userId, session.user.id)))
      .orderBy(asc(puzzles.ply)),
  ]);

  let moves: ReturnType<typeof movesFromPgn> = [];
  let pgnError: string | null = null;
  try {
    moves = movesFromPgn(game.pgn);
  } catch {
    pgnError = "The stored PGN could not be replayed. The raw text is still available below.";
  }

  const playerName =
    game.playerColor === "black" ? game.black : game.playerColor === "white" ? game.white : null;
  const opponentName =
    game.opponent ?? (game.playerColor === "black" ? game.white : game.black);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link
            href="/games"
            className="mb-2 inline-flex items-center gap-1 text-[11px] text-muted transition hover:text-cream"
          >
            <ArrowLeft className="h-3 w-3" /> Game Journal
            <ChevronRight className="h-3 w-3 text-muted/40" />
            <span className="text-muted/80">Review</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <ResultBadge result={game.result} />
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-cream">
              {playerName ?? game.white}
              <span className="mx-2 text-[16px] font-normal text-muted/80">vs</span>
              {opponentName}
            </h1>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
            <span>{formatDate(game.playedAt)}</span>
            <span>{SOURCE_LABELS[game.source] ?? game.source}</span>
            <span>{FORMAT_LABELS[game.timeFormat] ?? game.timeFormat}</span>
            {game.timeControl && <span>{game.timeControl}</span>}
            {game.playerColor && (
              <span className="inline-flex items-center gap-1">
                Playing {game.playerColor}{" "}
                <span className="chess-glyph">{game.playerColor === "white" ? "♔" : "♚"}</span>
              </span>
            )}
            {game.source === "sample" && <Badge variant="outline">Historical sample</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={game.analysisStatus === "none" ? "outline" : "gold"}>
            {game.analysisStatus === "none" ? "No engine analysis" : `Engine: ${game.analysisStatus}`}
          </Badge>
          {game.url && (
            <a
              href={game.url}
              target="_blank"
              rel="noreferrer noopener"
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Original game
            </a>
          )}
        </div>
      </div>

      {pgnError && (
        <div className="rounded-lg border border-negative/25 bg-negative/[0.06] px-4 py-3 text-[12px] text-negative">
          {pgnError}
        </div>
      )}

      <GameReview
        gameId={game.id}
        moves={moves}
        initialFen="start"
        orientation={game.playerColor === "black" ? "black" : "white"}
        playerColor={game.playerColor === "black" ? "black" : game.playerColor === "white" ? "white" : null}
        notes={notes.map((note) => ({
          id: note.id,
          ply: note.ply,
          san: note.san,
          category: note.category,
          content: note.content,
          updatedAt: note.updatedAt.getTime(),
        }))}
        meta={{
          opening: game.opening ?? "",
          event: game.event ?? "",
          notes: game.notes ?? "",
          tags: safeJsonArray(game.tags),
          result: game.result,
          opponent: opponentName,
          playerRating: game.playerRating,
          opponentRating: game.opponentRating,
          termination: game.termination,
          eco: game.eco,
        }}
        puzzles={gamePuzzles}
        pgn={game.pgn}
      />
    </div>
  );
}
