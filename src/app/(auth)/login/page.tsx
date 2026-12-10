import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  const session = await getCurrentUser();
  if (session) redirect(session.profile?.onboardingCompleted ? "/dashboard" : "/onboarding");
  return <LoginForm />;
}
