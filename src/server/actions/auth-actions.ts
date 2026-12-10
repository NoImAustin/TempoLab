"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { profiles, users } from "@/lib/db/schema";
import { createSession, destroySession, getCurrentUser } from "@/lib/auth";
import { loginSchema, registerSchema } from "@/lib/validation";
import { safeJsonArray } from "@/lib/utils";

export type FormState = { error?: string; success?: string } | null;

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string) {
  const entry = loginAttempts.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    loginAttempts.delete(key);
    return false;
  }
  return entry.count >= 8;
}

function recordAttempt(key: string) {
  const entry = loginAttempts.get(key);
  if (!entry || Date.now() > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: Date.now() + 10 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

function field(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email"),
    password: field(formData, "password"),
    chesscomUsername: field(formData, "chesscomUsername"),
    lichessUsername: field(formData, "lichessUsername"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .get();
  if (existing) return { error: "An account with that email already exists." };

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const userId = crypto.randomUUID();

  const chesscomUsername = parsed.data.chesscomUsername?.replace(/^@/, "") || null;
  const lichessUsername = parsed.data.lichessUsername?.replace(/^@/, "") || null;

  await db.transaction(async (tx) => {
    await tx.insert(users)
      .values({
        id: userId,
        email: parsed.data.email,
        name: parsed.data.name,
        passwordHash,
      })
      .run();
    await tx.insert(profiles).values({
      userId,
      chesscomUsername,
      lichessUsername,
    }).run();
  });

  await createSession(userId);
  redirect("/onboarding");
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: field(formData, "email"),
    password: field(formData, "password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your details." };
  }

  if (isRateLimited(parsed.data.email)) {
    return { error: "Too many attempts. Wait a few minutes and try again." };
  }
  recordAttempt(parsed.data.email);

  const user = await db.select().from(users).where(eq(users.email, parsed.data.email)).get();
  if (!user) return { error: "Incorrect email or password." };

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) return { error: "Incorrect email or password." };

  await createSession(user.id);
  const profile = await db
    .select({ onboardingCompleted: profiles.onboardingCompleted })
    .from(profiles)
    .where(eq(profiles.userId, user.id))
    .get();
  redirect(profile?.onboardingCompleted ? "/dashboard" : "/onboarding");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function completeOnboardingAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await getCurrentUser();
  if (!session) redirect("/login");

  const chesscomUsername = field(formData, "chesscomUsername").replace(/^@/, "") || null;
  const lichessUsername = field(formData, "lichessUsername").replace(/^@/, "") || null;
  const preferredFormats = formData.getAll("preferredFormats").map(String);
  const goals = formData.getAll("goals").map(String);
  const playsMostly = field(formData, "playsMostly") || null;

  const existingGoals = safeJsonArray(session.profile?.goals);
  const mergedGoals = Array.from(new Set([...existingGoals, ...goals]));

  await db
    .update(profiles)
    .set({
      chesscomUsername: (chesscomUsername || session.profile?.chesscomUsername) ?? null,
      lichessUsername: (lichessUsername || session.profile?.lichessUsername) ?? null,
      preferredFormats: JSON.stringify(preferredFormats),
      goals: JSON.stringify(mergedGoals),
      playsMostly: (playsMostly || session.profile?.playsMostly) ?? null,
      onboardingCompleted: true,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, session.user.id));

  redirect("/dashboard");
}
