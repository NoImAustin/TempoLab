"use client";

import { useActionState, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { completeOnboardingAction, type FormState } from "@/server/actions/auth-actions";
import { Button } from "@/components/ui/button";
import { CheckPill, Field, Input, Select } from "@/components/ui/field";
import { GOAL_OPTIONS, PREFERRED_FORMAT_OPTIONS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STEPS = ["Identity", "Playing habits", "Goals"];

export function OnboardingForm({
  defaultName,
  defaults,
}: {
  defaultName: string;
  defaults?: {
    chesscomUsername: string | null;
    lichessUsername: string | null;
    selfRating: number | null;
    preferredFormats: string[];
    goals: string[];
    playsMostly: string | null;
  };
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    completeOnboardingAction,
    null,
  );
  const [step, setStep] = useState(0);

  return (
    <div className="w-full max-w-[440px]">
      <p className="eyebrow mb-3">A short setup</p>
      <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-cream">
        Give TempoLab a starting point
      </h1>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        These answers are saved on your profile and can be edited later. Nothing is verified or
        treated as an imported fact until you connect an account.
      </p>

      <div className="mt-6 flex items-center gap-2">
        {STEPS.map((label, index) => (
          <div key={label} className="flex flex-1 items-center gap-2">
            <div
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-medium transition",
                index < step && "border-gold/40 bg-gold/15 text-gold",
                index === step && "border-gold bg-gold text-[#17130A]",
                index > step && "border-line bg-raised text-muted",
              )}
            >
              {index < step ? <Check className="h-3 w-3" /> : index + 1}
            </div>
            <span
              className={cn(
                "hidden text-[10px] uppercase tracking-[0.14em] sm:block",
                index === step ? "text-cream" : "text-muted/80",
              )}
            >
              {label}
            </span>
            {index < STEPS.length - 1 && <div className="ml-auto h-px flex-1 bg-line" />}
          </div>
        ))}
      </div>

      <form action={formAction} className="mt-7">
        {state?.error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-negative/25 bg-negative/[0.06] px-3 py-2.5 text-[12px] text-negative">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {state.error}
          </div>
        )}

        <div className={cn(step !== 0 && "hidden", "space-y-4")}>
          <div className="rounded-lg border border-line/80 bg-surface px-4 py-3">
            <p className="text-[11px] text-muted">Display name</p>
            <p className="mt-0.5 text-[13px] font-medium text-cream">{defaultName}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Chess.com username" htmlFor="chesscomUsername">
              <Input
                id="chesscomUsername"
                name="chesscomUsername"
                placeholder="e.g. Hikaru"
                defaultValue={defaults?.chesscomUsername ?? ""}
              />
            </Field>
            <Field label="Lichess username" htmlFor="lichessUsername">
              <Input
                id="lichessUsername"
                name="lichessUsername"
                placeholder="e.g. DrNykterstein"
                defaultValue={defaults?.lichessUsername ?? ""}
              />
            </Field>
          </div>
          <Field
            label="Approximate rating"
            htmlFor="selfRating"
            hint="Self-reported. It will never be mixed into imported rating history."
          >
            <Input
              id="selfRating"
              name="selfRating"
              type="number"
              min={100}
              max={3500}
              placeholder="e.g. 1450"
              defaultValue={defaults?.selfRating ?? ""}
            />
          </Field>
          <p className="text-[10.5px] leading-relaxed text-muted/70">
            Adding usernames here does not connect an account or import games. Validation and
            syncing happen on the Connected Accounts page.
          </p>
        </div>

        <div className={cn(step !== 1 && "hidden", "space-y-5")}>
          <div>
            <p className="mb-2 text-[12px] font-medium text-muted">Preferred time controls</p>
            <div className="flex flex-wrap gap-2">
              {PREFERRED_FORMAT_OPTIONS.map((format) => (
                <CheckPill
                  key={format}
                  name="preferredFormats"
                  value={format}
                  label={format === "over-the-board" ? "Over the board" : format[0].toUpperCase() + format.slice(1)}
                  defaultChecked={defaults?.preferredFormats.includes(format)}
                />
              ))}
            </div>
          </div>
          <Field label="Where do you mostly play?" htmlFor="playsMostly">
            <Select id="playsMostly" name="playsMostly" defaultValue={defaults?.playsMostly ?? ""}>
              <option value="">Select one (optional)</option>
              <option value="online">Mostly online</option>
              <option value="otb">Mostly over the board</option>
              <option value="both">A mix of both</option>
            </Select>
          </Field>
        </div>

        <div className={cn(step !== 2 && "hidden", "space-y-5")}>
          <div>
            <p className="mb-2 text-[12px] font-medium text-muted">What are you working on?</p>
            <div className="flex flex-wrap gap-2">
              {GOAL_OPTIONS.map((goal) => (
                <CheckPill
                  key={goal}
                  name="goals"
                  value={goal}
                  label={goal}
                  defaultChecked={defaults?.goals.includes(goal)}
                />
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-line/70 bg-surface p-4">
            <p className="text-[11px] font-medium text-cream">What happens next</p>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted">
              <li className="flex gap-2">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-gold" />
                Import public games from Chess.com or Lichess, or upload a PGN.
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-gold" />
                The dashboard stays empty until you add real games — no placeholder statistics.
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-gold" />
                You can load a clearly-labelled historical sample set to explore first.
              </li>
            </ul>
          </div>
        </div>

        <p aria-live="polite" className="mt-5 text-[11px] text-muted">
          Step {step + 1} of 3 — everything on this screen is optional. Continue works at any time; you can change
          these later in Settings.
        </p>

        <div className="mt-3 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Button>
          {step < 2 ? (
            <Button type="button" onClick={() => setStep((s) => Math.min(2, s + 1))}>
              Continue
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button type="submit" disabled={pending}>
              {pending ? "Finishing…" : "Finish setup"}
              {!pending && <Check className="h-4 w-4" />}
            </Button>
          )}
        </div>

        <div className="mt-4 text-center">
          <Button type="submit" variant="ghost" size="sm" className="text-muted/70" disabled={pending}>
            Skip for now
          </Button>
        </div>
      </form>
    </div>
  );
}
