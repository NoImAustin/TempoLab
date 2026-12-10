"use server";

import { db } from "@/lib/db";
import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";

export type BlindMode = "sequence" | "position";

export async function saveBlindScore(mode: BlindMode, score: number) {
  const session = await requireUser();
  // For now just return success
  return { ok: true };
}

export async function getBlindHighScores(): Promise<Record<BlindMode, number>> {
  const session = await requireUser();
  return {
    sequence: 0,
    position: 0,
  };
}