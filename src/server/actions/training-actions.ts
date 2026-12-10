"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { trainingGoals } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { TRAINING_METRICS } from "@/lib/constants";

export async function createTrainingGoalAction(input: {
  title: string;
  metric: string;
  target: number;
}): Promise<{ ok: boolean; error?: string; goalId?: string }> {
  const session = await requireUser();
  const title = input.title.trim();
  if (title.length < 3 || title.length > 100) {
    return { ok: false, error: "Give the goal a title between 3 and 100 characters." };
  }
  if (!TRAINING_METRICS.some((m) => m.value === input.metric)) {
    return { ok: false, error: "Choose a valid goal metric." };
  }
  const target = Math.floor(input.target);
  if (!Number.isFinite(target) || target < 1 || target > 1000) {
    return { ok: false, error: "Set a target between 1 and 1000." };
  }

  const id = crypto.randomUUID();
  await db.insert(trainingGoals).values({
    id,
    userId: session.user.id,
    title,
    metric: input.metric,
    target,
  });
  revalidatePath("/training");
  return { ok: true, goalId: id };
}

export async function deleteTrainingGoalAction(goalId: string): Promise<{ ok: boolean }> {
  const session = await requireUser();
  await db
    .delete(trainingGoals)
    .where(
      and(eq(trainingGoals.id, goalId), eq(trainingGoals.userId, session.user.id)),
    );
  revalidatePath("/training");
  return { ok: true };
}
