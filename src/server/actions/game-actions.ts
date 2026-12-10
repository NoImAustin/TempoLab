"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { games, moveNotes, puzzles } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { NOTE_CATEGORIES } from "@/lib/constants";
import { movesFromPgn } from "@/lib/chess-utils";
import { resultForPlayer } from "@/lib/chess-utils";
import { parsePgnGame } from "@/lib/pgn";

function revalidateGame(gameId: string) {
  revalidatePath(`/games/${gameId}`);
  revalidatePath("/games");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
}

export async function saveMoveNoteAction(input: {
  gameId: string;
  noteId?: string;
  ply: number;
  category: string;
  content: string;
}): Promise<{ ok: boolean; error?: string; noteId?: string }> {
  const session = await requireUser();
  const content = input.content.trim();
  if (content.length === 0) return { ok: false, error: "Write a note first." };
  if (content.length > 5000) return { ok: false, error: "Keep notes under 5,000 characters." };

  const category = NOTE_CATEGORIES.some((c) => c.value === input.category)
    ? input.category
    : "general";

  const game = await db
    .select({ id: games.id, pgn: games.pgn })
    .from(games)
    .where(and(eq(games.id, input.gameId), eq(games.userId, session.user.id)))
    .get();
  if (!game) return { ok: false, error: "Game not found." };

  let moves;
  try {
    moves = movesFromPgn(game.pgn);
  } catch {
    return { ok: false, error: "This game does not contain readable moves." };
  }

  const ply = Math.floor(input.ply);
  if (!Number.isFinite(ply) || ply < 1 || ply > moves.length) {
    return { ok: false, error: "Choose a valid move to annotate." };
  }
  const move = moves[ply - 1];

  if (input.noteId) {
    const existing = await db
      .select({ id: moveNotes.id })
      .from(moveNotes)
      .where(
        and(
          eq(moveNotes.id, input.noteId),
          eq(moveNotes.userId, session.user.id),
          eq(moveNotes.gameId, game.id),
        ),
      )
      .get();
    if (!existing) return { ok: false, error: "Note not found." };

    await db
      .update(moveNotes)
      .set({
        ply,
        san: move.san,
        fenBefore: move.fenBefore,
        fenAfter: move.fenAfter,
        category,
        content,
        updatedAt: new Date(),
      })
      .where(eq(moveNotes.id, input.noteId));
    revalidateGame(game.id);
    return { ok: true, noteId: input.noteId };
  }

  const noteId = crypto.randomUUID();
  await db.insert(moveNotes).values({
    id: noteId,
    gameId: game.id,
    userId: session.user.id,
    ply,
    san: move.san,
    fenBefore: move.fenBefore,
    fenAfter: move.fenAfter,
    category,
    content,
  });
  revalidateGame(game.id);
  return { ok: true, noteId };
}

export async function deleteMoveNoteAction(noteId: string): Promise<{ ok: boolean }> {
  const session = await requireUser();
  const note = await db
    .select({ gameId: moveNotes.gameId })
    .from(moveNotes)
    .where(and(eq(moveNotes.id, noteId), eq(moveNotes.userId, session.user.id)))
    .get();
  if (!note) return { ok: false };
  await db.delete(moveNotes).where(eq(moveNotes.id, noteId));
  revalidateGame(note.gameId);
  return { ok: true };
}

export async function updateGameMetaAction(input: {
  gameId: string;
  opening?: string;
  event?: string;
  notes?: string;
  tags?: string[];
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireUser();
  const game = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.id, input.gameId), eq(games.userId, session.user.id)))
    .get();
  if (!game) return { ok: false, error: "Game not found." };

  const tags = Array.from(
    new Set(
      (input.tags ?? [])
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0 && tag.length <= 30),
    ),
  ).slice(0, 12);

  await db
    .update(games)
    .set({
      opening: input.opening?.trim().slice(0, 120) || null,
      event: input.event?.trim().slice(0, 160) || null,
      notes: input.notes?.trim().slice(0, 20000) || null,
      tags: JSON.stringify(tags),
      updatedAt: new Date(),
    })
    .where(eq(games.id, game.id));

  revalidateGame(game.id);
  return { ok: true };
}

export async function setGameColorAction(input: {
  gameId: string;
  color: "white" | "black";
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireUser();
  const game = await db
    .select()
    .from(games)
    .where(and(eq(games.id, input.gameId), eq(games.userId, session.user.id)))
    .get();
  if (!game) return { ok: false, error: "Game not found." };

  let parsed;
  try {
    parsed = parsePgnGame(game.pgn, { playerColor: input.color });
  } catch {
    return { ok: false, error: "The PGN could not be re-read." };
  }

  const result = resultForPlayer(parsed.resultToken, input.color);
  const opponent = input.color === "white" ? parsed.black : parsed.white;
  const opponentRating = input.color === "white" ? parsed.blackRating : parsed.whiteRating;
  const playerRating = input.color === "white" ? parsed.whiteRating : parsed.blackRating;
  const mateStats = parsed.mateStats;

  await db.transaction(async (tx) => {
    await tx.update(games)
      .set({
        playerColor: input.color,
        result,
        opponent,
        opponentRating,
        playerRating,
        missedMates: mateStats?.missed ?? 0,
        mateChances: mateStats?.chances ?? 0,
        puzzlesScanned: true,
        updatedAt: new Date(),
      })
      .where(eq(games.id, game.id))
      .run();

    if (mateStats) {
      for (const candidate of mateStats.puzzles) {
        await tx.insert(puzzles)
          .values({
            id: crypto.randomUUID(),
            userId: session.user.id,
            gameId: game.id,
            ply: candidate.ply,
            fen: candidate.fen,
            solutions: JSON.stringify(candidate.solutionsUci),
            solutionSan: candidate.solutionSan,
            playedMove: candidate.playedMove,
            sideToMove: input.color,
            theme: "mate-in-one",
            difficulty: "beginner",
          })
          .onConflictDoNothing()
          .run();
      }
    }
  });

  revalidateGame(game.id);
  revalidatePath("/puzzles");
  revalidatePath("/weaknesses");
  revalidatePath("/profile");
  return { ok: true };
}

export async function deleteGameAction(gameId: string): Promise<{ ok: boolean; error?: string }> {
  const session = await requireUser();
  const existing = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.id, gameId), eq(games.userId, session.user.id)))
    .get();
  if (!existing) {
    return { ok: false, error: "Game not found, or it does not belong to your account." };
  }
  await db
    .delete(games)
    .where(and(eq(games.id, gameId), eq(games.userId, session.user.id)));
  revalidatePath("/games");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  return { ok: true };
}
