"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { puzzleAttempts, puzzles } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { rescanGamesForPuzzles } from "@/lib/ingest";

export async function recordPuzzleAttemptAction(input: {
  puzzleId: string;
  correct: boolean;
  durationMs: number;
  movesPlayed: string[];
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireUser();
  const puzzle = await db
    .select({ id: puzzles.id })
    .from(puzzles)
    .where(and(eq(puzzles.id, input.puzzleId), eq(puzzles.userId, session.user.id)))
    .get();
  if (!puzzle) return { ok: false, error: "Puzzle not found." };

  const duration = Math.max(0, Math.min(30 * 60 * 1000, Math.floor(input.durationMs)));
  const moves = (input.movesPlayed ?? []).slice(0, 10).map((m) => String(m).slice(0, 10));

  await db.insert(puzzleAttempts).values({
    id: crypto.randomUUID(),
    puzzleId: puzzle.id,
    userId: session.user.id,
    correct: Boolean(input.correct),
    durationMs: duration,
    movesPlayed: JSON.stringify(moves),
  });

  revalidatePath("/puzzles");
  revalidatePath("/training");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function scanPuzzlesAction(): Promise<{
  ok: boolean;
  scanned: number;
  generated: number;
  error?: string;
}> {
  const session = await requireUser();
  try {
    const result = await rescanGamesForPuzzles(session.user.id, 20);
    revalidatePath("/puzzles");
    revalidatePath("/weaknesses");
    revalidatePath("/dashboard");
    revalidatePath("/profile");
    return { ok: true, ...result };
  } catch {
    return { ok: false, scanned: 0, generated: 0, error: "Puzzle scanning failed." };
  }
}
