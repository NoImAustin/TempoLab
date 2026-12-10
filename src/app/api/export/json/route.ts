import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { games, moveNotes } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { safeJsonArray } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return new Response(JSON.stringify({ error: "Sign in to export your data." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const [rows, notes] = await Promise.all([
    db
      .select()
      .from(games)
      .where(eq(games.userId, session.user.id))
      .orderBy(asc(games.playedAt)),
    db
      .select()
      .from(moveNotes)
      .where(eq(moveNotes.userId, session.user.id))
      .orderBy(asc(moveNotes.ply)),
  ]);

  const notesByGame = new Map<string, typeof notes>();
  for (const note of notes) {
    const list = notesByGame.get(note.gameId) ?? [];
    list.push(note);
    notesByGame.set(note.gameId, list);
  }

  const payload = {
    app: "TempoLab",
    exportedAt: new Date().toISOString(),
    account: { name: session.user.name, email: session.user.email },
    games: rows.map((game) => ({
      id: game.id,
      source: game.source,
      sourceGameId: game.sourceGameId,
      playedAt: game.playedAt.toISOString(),
      white: game.white,
      black: game.black,
      whiteRating: game.whiteRating,
      blackRating: game.blackRating,
      playerColor: game.playerColor,
      result: game.result,
      opponent: game.opponent,
      opponentRating: game.opponentRating,
      playerRating: game.playerRating,
      opening: game.opening,
      openingVariation: game.openingVariation,
      eco: game.eco,
      timeControl: game.timeControl,
      timeFormat: game.timeFormat,
      termination: game.termination,
      event: game.event,
      site: game.site,
      url: game.url,
      moveCount: game.moveCount,
      notes: game.notes,
      tags: safeJsonArray(game.tags),
      pgn: game.pgn,
      moveNotes: (notesByGame.get(game.id) ?? []).map((note) => ({
        ply: note.ply,
        san: note.san,
        category: note.category,
        content: note.content,
        updatedAt: note.updatedAt.toISOString(),
      })),
      analysisStatus: game.analysisStatus,
      engineAccuracy: game.accuracy,
    })),
  };

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="tempolab-journal-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
