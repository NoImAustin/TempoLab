"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { profiles, users } from "@/lib/db/schema";
import { destroySession, requireUser } from "@/lib/auth";
import type { FormState } from "@/server/actions/auth-actions";

function field(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function updateAccountAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireUser();
  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  const chesscomUsername = field(formData, "chesscomUsername").replace(/^@/, "");
  const lichessUsername = field(formData, "lichessUsername").replace(/^@/, "");
  const ratingRaw = field(formData, "selfRating");
  const goalsRaw = field(formData, "goals");

  if (name.length < 2) return { error: "Enter a display name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).get();
  if (existing && existing.id !== session.user.id) {
    return { error: "Another account already uses that email." };
  }

  const rating = ratingRaw ? Number.parseInt(ratingRaw, 10) : null;
  const goals = goalsRaw
    .split(",")
    .map((g) => g.trim())
    .filter((g) => g.length > 0 && g.length <= 80)
    .slice(0, 12);

  await db.transaction(async (tx) => {
    await tx.update(users)
      .set({ name, email })
      .where(eq(users.id, session.user.id))
      .run();
    await tx.update(profiles)
      .set({
        chesscomUsername: chesscomUsername || null,
        lichessUsername: lichessUsername || null,
        selfRating:
          rating !== null && Number.isFinite(rating)
            ? Math.min(3500, Math.max(100, rating))
            : null,
        goals: JSON.stringify(goals),
        updatedAt: new Date(),
      })
      .where(eq(profiles.userId, session.user.id))
      .run();
  });

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { success: "Settings saved." };
}

export async function changePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireUser();
  const current = field(formData, "currentPassword");
  const next = field(formData, "newPassword");
  const confirm = field(formData, "confirmPassword");

  if (!current || !next) return { error: "Complete all password fields." };
  if (next.length < 8) return { error: "The new password must be at least 8 characters." };
  if (next !== confirm) return { error: "The new passwords do not match." };

  const valid = await bcrypt.compare(current, session.user.passwordHash);
  if (!valid) return { error: "The current password is incorrect." };

  const passwordHash = await bcrypt.hash(next, 12);
  await db.update(users).set({ passwordHash }).where(eq(users.id, session.user.id));
  return { success: "Password changed." };
}

export async function deleteAccountAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireUser();
  const emailConfirmation = field(formData, "confirmEmail").toLowerCase();
  if (emailConfirmation !== session.user.email.toLowerCase()) {
    return { error: "Type your account email exactly to confirm deletion." };
  }

  await db.delete(users).where(eq(users.id, session.user.id));
  await destroySession();
  redirect("/");
}
