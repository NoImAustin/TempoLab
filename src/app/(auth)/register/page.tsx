import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage() {
  const session = await getCurrentUser();
  if (session) redirect(session.profile?.onboardingCompleted ? "/dashboard" : "/onboarding");
  return <RegisterForm />;
}
