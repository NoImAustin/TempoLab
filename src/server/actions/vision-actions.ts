"use server";

import { db } from "@/lib/db";
import { visionScores } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";

export type VisionMode = "1min" | "3min" | "survival";

export async function saveVisionScore(mode: VisionMode, score: number) {
  const session = await requireUser();
  await db.insert(visionScores).values({
    id: crypto.randomUUID(),
    userId: session.user.id,
    mode,
    score,
  });
}

export async function getVisionHighScores(): Promise<
  Array<{ mode: VisionMode; score: number }>
> {
  const session = await requireUser();
  const scores = await db
    .select({ mode: visionScores.mode, score: visionScores.score })
    .from(visionScores)
    .where(eq(visionScores.userId, session.user.id))
    .orderBy(desc(visionScores.score))
    .all();

  const bestByMode: Record<VisionMode, number> = {
    "1min": 0,
    "3min": 0,
    survival: 0,
  };

  for (const s of scores) {
    if (s.score > bestByMode[s.mode]) {
      bestByMode[s.mode] = s.score;
    }
  }

  return (["1min", "3min", "survival"] as VisionMode[]).map((mode) => ({
    mode,
    score: bestByMode[mode],
  }));
}

export async function getVisionRecentScores(
  mode: VisionMode,
  limit = 10,
): Promise<Array<{ score: number; createdAt: Date }>> {
  const session = await requireUser();
  const scores = await db
    .select({ score: visionScores.score, createdAt: visionScores.createdAt })
    .from(visionScores)
    .where(eq(visionScores.userId, session.user.id))
    .orderBy(desc(visionScores.createdAt))
    .limit(limit)
    .all();

  return scores.map((s) => ({
    score: s.score,
    createdAt: s.createdAt,
  }));
}