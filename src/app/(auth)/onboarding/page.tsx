import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { safeJsonArray } from "@/lib/utils";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function OnboardingPage() {
  const { user, profile } = await requireUser();
  if (profile?.onboardingCompleted) redirect("/dashboard");

  return (
    <OnboardingForm
      defaultName={user.name}
      defaults={{
        chesscomUsername: profile?.chesscomUsername ?? null,
        lichessUsername: profile?.lichessUsername ?? null,
        selfRating: profile?.selfRating ?? null,
        preferredFormats: safeJsonArray(profile?.preferredFormats ?? "[]"),
        goals: safeJsonArray(profile?.goals ?? "[]"),
        playsMostly: profile?.playsMostly ?? null,
      }}
    />
  );
}
