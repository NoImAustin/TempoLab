"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { Chess } from "chess.js";
import { db } from "@/lib/db";
import { repertoireAttempts, repertoireLines, repertoires } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { identifyOpening } from "@/lib/openings";
import { START_FEN } from "@/lib/chess-utils";

export async function createRepertoireAction(input: {
  name: string;
  color: "white" | "black";
  description?: string;
}): Promise<{ ok: boolean; error?: string; repertoireId?: string }> {
  const session = await requireUser();
  const name = input.name.trim();
  if (name.length < 2 || name.length > 80) {
    return { ok: false, error: "Give the repertoire a name between 2 and 80 characters." };
  }
  if (input.color !== "white" && input.color !== "black") {
    return { ok: false, error: "Choose White or Black." };
  }

  const id = crypto.randomUUID();
  await db.insert(repertoires).values({
    id,
    userId: session.user.id,
    name,
    color: input.color,
    description: input.description?.trim().slice(0, 500) || null,
  });
  revalidatePath("/repertoire");
  return { ok: true, repertoireId: id };
}

export async function deleteRepertoireAction(
  repertoireId: string,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireUser();
  const repertoire = await db
    .select({ id: repertoires.id })
    .from(repertoires)
    .where(and(eq(repertoires.id, repertoireId), eq(repertoires.userId, session.user.id)))
    .get();
  if (!repertoire) return { ok: false, error: "Repertoire not found." };
  await db.delete(repertoires).where(eq(repertoires.id, repertoire.id));
  revalidatePath("/repertoire");
  return { ok: true };
}

export async function saveLineAction(input: {
  lineId?: string;
  repertoireId: string;
  name: string;
  moves: string[];
  notes?: string;
}): Promise<{ ok: boolean; error?: string; lineId?: string }> {
  const session = await requireUser();
  const repertoire = await db
    .select({ id: repertoires.id, color: repertoires.color })
    .from(repertoires)
    .where(
      and(eq(repertoires.id, input.repertoireId), eq(repertoires.userId, session.user.id)),
    )
    .get();
  if (!repertoire) return { ok: false, error: "Repertoire not found." };

  if (!Array.isArray(input.moves) || input.moves.length === 0) {
    return { ok: false, error: "Play at least one move on the board." };
  }
  if (input.moves.length > 200) return { ok: false, error: "This line is too long." };

  const chess = new Chess();
  let canonical: string[];
  try {
    for (const move of input.moves) {
      if (!chess.move(move)) throw new Error("Illegal move");
    }
    canonical = chess.history();
  } catch {
    return { ok: false, error: "The move sequence contains an illegal move." };
  }

  const detected = identifyOpening(canonical);
  const name =
    input.name.trim().slice(0, 100) ||
    `${detected.name}${canonical.length > 0 ? ` (${Math.ceil(canonical.length / 2)} moves)` : ""}`;
  const movesString = canonical.join(" ");
  const notes = input.notes?.trim().slice(0, 10000) || null;

  if (input.lineId) {
    const line = await db
      .select({ id: repertoireLines.id })
      .from(repertoireLines)
      .where(
        and(
          eq(repertoireLines.id, input.lineId),
          eq(repertoireLines.userId, session.user.id),
        ),
      )
      .get();
    if (!line) return { ok: false, error: "Line not found." };

    await db
      .update(repertoireLines)
      .set({
        name,
        moves: movesString,
        openingName: detected.name,
        eco: detected.eco,
        notes,
        updatedAt: new Date(),
      })
      .where(eq(repertoireLines.id, line.id));
    revalidatePath(`/repertoire/${input.repertoireId}`);
    return { ok: true, lineId: line.id };
  }

  const lineId = crypto.randomUUID();
  await db.insert(repertoireLines).values({
    id: lineId,
    repertoireId: input.repertoireId,
    userId: session.user.id,
    name,
    moves: movesString,
    fenStart: START_FEN,
    openingName: detected.name,
    eco: detected.eco,
    notes,
  });
  revalidatePath(`/repertoire/${input.repertoireId}`);
  revalidatePath("/repertoire");
  return { ok: true, lineId };
}

export async function deleteLineAction(lineId: string): Promise<{ ok: boolean }> {
  const session = await requireUser();
  const line = await db
    .select({ id: repertoireLines.id, repertoireId: repertoireLines.repertoireId })
    .from(repertoireLines)
    .where(and(eq(repertoireLines.id, lineId), eq(repertoireLines.userId, session.user.id)))
    .get();
  if (!line) return { ok: false };
  await db.delete(repertoireLines).where(eq(repertoireLines.id, line.id));
  revalidatePath(`/repertoire/${line.repertoireId}`);
  revalidatePath("/repertoire");
  return { ok: true };
}

export async function recordRepertoirePracticeAction(input: {
  lineId: string;
  totalMoves: number;
  correctMoves: number;
}): Promise<{ ok: boolean }> {
  const session = await requireUser();
  const line = await db
    .select({ id: repertoireLines.id, repertoireId: repertoireLines.repertoireId })
    .from(repertoireLines)
    .where(and(eq(repertoireLines.id, input.lineId), eq(repertoireLines.userId, session.user.id)))
    .get();
  if (!line) return { ok: false };

  const total = Math.max(0, Math.min(300, Math.floor(input.totalMoves)));
  const correct = Math.max(0, Math.min(total, Math.floor(input.correctMoves)));
  if (total === 0) return { ok: false };

  await db.transaction(async (tx) => {
    await tx.update(repertoireLines)
      .set({
        attempts: sql`${repertoireLines.attempts} + 1`,
        studiedMoves: sql`${repertoireLines.studiedMoves} + ${total}`,
        correctMoves: sql`${repertoireLines.correctMoves} + ${correct}`,
        lastPracticedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(repertoireLines.id, line.id))
      .run();
    await tx.insert(repertoireAttempts)
      .values({
        id: crypto.randomUUID(),
        lineId: line.id,
        userId: session.user.id,
        totalMoves: total,
        correctMoves: correct,
      })
      .run();
  });

  revalidatePath(`/repertoire/${line.repertoireId}`);
  revalidatePath("/training");
  return { ok: true };
}
