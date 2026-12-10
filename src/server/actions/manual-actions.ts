"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { Chess } from "chess.js";
import { db } from "@/lib/db";
import { games, imports } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { buildPgn } from "@/lib/chess-utils";
import { ingestPgnText } from "@/lib/ingest";

export type ManualGameInput = {
  white: string;
  black: string;
  playerColor: "white" | "black";
  result: "win" | "loss" | "draw";
  date: string;
  event?: string;
  timeControl?: string;
  notes?: string;
  moves: string[];
};

export async function createManualGameAction(
  input: ManualGameInput,
): Promise<{ ok: boolean; error?: string; gameId?: string }> {
  const session = await requireUser();

  const white = input.white.trim().slice(0, 80);
  const black = input.black.trim().slice(0, 80);
  if (!white || !black) return { ok: false, error: "Enter both player names." };
  if (input.playerColor !== "white" && input.playerColor !== "black") {
    return { ok: false, error: "Choose which side you played." };
  }
  if (!["win", "loss", "draw"].includes(input.result)) {
    return { ok: false, error: "Choose a result." };
  }
  if (!Array.isArray(input.moves) || input.moves.length === 0) {
    return { ok: false, error: "Record at least one move on the board." };
  }
  if (input.moves.length > 300) return { ok: false, error: "That game is too long to save." };

  const chess = new Chess();
  const canonical: string[] = [];
  try {
    for (const move of input.moves) {
      const played = chess.move(move);
      if (!played) throw new Error("Illegal move");
      canonical.push(played.san);
    }
  } catch {
    return { ok: false, error: "The move list contains an illegal move." };
  }

  const dateValue = input.date?.trim() || new Date().toISOString().slice(0, 10);
  // Strict ISO date validation: YYYY-MM-DD only. new Date() normalizes impossible
  // calendar dates (e.g. 2026-13-45) instead of returning Invalid Date, so we
  // validate the format first and then round-trip the components.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return { ok: false, error: "Enter a valid date (YYYY-MM-DD)." };
  }
  const parsedDate = new Date(`${dateValue}T12:00:00Z`);
  if (Number.isNaN(parsedDate.getTime())) {
    return { ok: false, error: "Enter a valid date." };
  }
  const [year, month, day] = dateValue.split("-").map(Number);
  if (
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() + 1 !== month ||
    parsedDate.getUTCDate() !== day
  ) {
    return { ok: false, error: "Enter a valid calendar date." };
  }

  const resultToken =
    input.result === "draw"
      ? "1/2-1/2"
      : input.result === "win"
        ? input.playerColor === "white"
          ? "1-0"
          : "0-1"
        : input.playerColor === "white"
          ? "0-1"
          : "1-0";

  const pgn = buildPgn(
    {
      Event: input.event?.trim() || "Over the board",
      Site: "TempoLab manual entry",
      Date: dateValue.replace(/-/g, "."),
      White: white,
      Black: black,
      Result: resultToken,
      TimeControl: input.timeControl?.trim() || "",
    },
    canonical,
    resultToken,
  );

  const outcome = await ingestPgnText({
    userId: session.user.id,
    pgnText: pgn,
    source: "manual",
    playerColor: input.playerColor,
    mateScanLimit: 1,
  });

  if (outcome.imported === 0) {
    await db.insert(imports).values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      source: "manual",
      method: "manual-entry",
      status: "failed",
      found: outcome.found,
      imported: 0,
      duplicates: outcome.duplicates,
      failed: outcome.failed,
      message: outcome.errors.slice(0, 3).join(" ") || "Manual game was not saved.",
      finishedAt: new Date(),
    });
    return {
      ok: false,
      error:
        outcome.duplicates > 0
          ? "This exact game already exists in your journal."
          : outcome.errors[0] ?? "The game could not be saved.",
    };
  }

  const gameId = outcome.gameIds[0];
  if (input.notes?.trim()) {
    await db
      .update(games)
      .set({ notes: input.notes.trim().slice(0, 20000), updatedAt: new Date() })
      .where(and(eq(games.id, gameId), eq(games.userId, session.user.id)));
  }

  await db.insert(imports).values({
    id: crypto.randomUUID(),
    userId: session.user.id,
    source: "manual",
    method: "manual-entry",
    status: "completed",
    found: 1,
    imported: 1,
    duplicates: 0,
    failed: 0,
    message: `${white} vs ${black} recorded manually.`,
    finishedAt: new Date(),
  });

  for (const path of ["/dashboard", "/games", "/analytics", "/sync", "/profile", "/weaknesses"]) {
    revalidatePath(path);
  }

  return { ok: true, gameId };
}
