"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import { registerAction, type FormState } from "@/server/actions/auth-actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(registerAction, null);

  return (
    <div className="w-full max-w-[400px]">
      <p className="eyebrow mb-3">Create your workspace</p>
      <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-cream">
        Start with your real games
      </h1>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        No credit card. Import your own games now; connect platform accounts whenever you are
        ready.
      </p>

      <form action={formAction} className="mt-7 space-y-4">
        {state?.error && (
          <div className="flex items-start gap-2 rounded-lg border border-negative/25 bg-negative/[0.06] px-3 py-2.5 text-[12px] text-negative">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {state.error}
          </div>
        )}
        <Field label="Display name" htmlFor="name">
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="How should we address you?"
            required
            minLength={2}
          />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          hint="At least 8 characters. Passwords are hashed with bcrypt."
        >
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Create a password"
            required
            minLength={8}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Chess.com username (optional)" htmlFor="chesscomUsername">
            <Input
              id="chesscomUsername"
              name="chesscomUsername"
              placeholder="e.g. Hikaru"
              autoComplete="off"
            />
          </Field>
          <Field label="Lichess username (optional)" htmlFor="lichessUsername">
            <Input
              id="lichessUsername"
              name="lichessUsername"
              placeholder="e.g. DrNykterstein"
              autoComplete="off"
            />
          </Field>
        </div>
        <p className="text-[10.5px] leading-relaxed text-muted/70">
          Adding usernames here will pre-fill your connected accounts. You can always add or change them later in Settings.
        </p>
        <Button type="submit" className="mt-1 w-full" size="lg" disabled={pending}>
          {pending ? "Creating workspace…" : "Create account"}
          {!pending && <ArrowRight className="h-4 w-4" />}
        </Button>
      </form>

      <p className="mt-6 text-[12px] text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-gold transition hover:text-gold-bright">
          Sign in
        </Link>
      </p>

      <p className="mt-8 border-t border-line/70 pt-4 text-[10.5px] leading-relaxed text-muted/80">
        Your imported games and notes are private to your account. TempoLab never asks for your
        Chess.com or Lichess password.
      </p>
    </div>
  );
}
