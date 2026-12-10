"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { AlertCircle, Check, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { PIECE_SETS, useGameSettings, writeGameSettings, type PieceSetId } from "@/lib/game-settings";
import {
  changePasswordAction,
  deleteAccountAction,
  updateAccountAction,
} from "@/server/actions/settings-actions";
import type { FormState } from "@/server/actions/auth-actions";
import { removeSampleGamesAction, loadSampleGamesAction } from "@/server/actions/sync-actions";

function Alert({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <div
      className={
        state.error
          ? "flex items-start gap-2 rounded-lg border border-negative/25 bg-negative/[0.06] px-3 py-2 text-[11px] text-negative"
          : "flex items-start gap-2 rounded-lg border border-positive/25 bg-positive/[0.06] px-3 py-2 text-[11px] text-positive"
      }
    >
      {state.error ? (
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      ) : (
        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      )}
      {state.error ?? state.success}
    </div>
  );
}

export function AccountSettingsForm({
  defaults,
}: {
  defaults: {
    name: string;
    email: string;
    chesscomUsername: string;
    lichessUsername: string;
    selfRating: string;
    goals: string;
  };
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    updateAccountAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-3">
      <Alert state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Display name" htmlFor="settings-name">
          <Input id="settings-name" name="name" defaultValue={defaults.name} required minLength={2} />
        </Field>
        <Field label="Email" htmlFor="settings-email">
          <Input id="settings-email" name="email" type="email" defaultValue={defaults.email} required />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Chess.com username" htmlFor="settings-chesscom" hint="Used to recognise your games in PGN headers.">
          <Input
            id="settings-chesscom"
            name="chesscomUsername"
            defaultValue={defaults.chesscomUsername}
            placeholder="Not set"
          />
        </Field>
        <Field label="Lichess username" htmlFor="settings-lichess">
          <Input
            id="settings-lichess"
            name="lichessUsername"
            defaultValue={defaults.lichessUsername}
            placeholder="Not set"
          />
        </Field>
      </div>
      <Field
        label="Self-reported rating"
        htmlFor="settings-rating"
        hint="Shown on your profile but never mixed into imported rating history."
      >
        <Input
          id="settings-rating"
          name="selfRating"
          type="number"
          min={100}
          max={3500}
          defaultValue={defaults.selfRating}
          placeholder="Not set"
        />
      </Field>
      <Field
        label="Goals"
        htmlFor="settings-goals"
        hint="Comma separated. These appear on your profile."
      >
        <Textarea
          id="settings-goals"
          name="goals"
          defaultValue={defaults.goals}
          placeholder="Reduce tactical oversights, Build a reliable repertoire"
          className="min-h-[70px]"
        />
      </Field>
      <Button type="submit" size="sm" disabled={pending}>
        {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        Save account details
      </Button>
    </form>
  );
}

export function PasswordSettingsForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    changePasswordAction,
    null,
  );
  return (
    <form action={formAction} className="space-y-3">
      <Alert state={state} />
      <Field label="Current password" htmlFor="current-password">
        <Input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="New password" htmlFor="new-password" hint="At least 8 characters.">
          <Input id="new-password" name="newPassword" type="password" autoComplete="new-password" minLength={8} required />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm-password">
          <Input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required />
        </Field>
      </div>
      <Button type="submit" size="sm" variant="secondary" disabled={pending}>
        {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        Change password
      </Button>
    </form>
  );
}

export function GameSettingsForm() {
  const settings = useGameSettings();

  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer items-start justify-between gap-3">
        <span>
          <span className="block text-[12.5px] font-medium text-cream">Premoves</span>
          <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
            Queue your next move while your opponent is thinking. The move plays automatically when it becomes your
            turn (promotions premove as queens). Applies to every board and puzzle.
          </span>
        </span>
        <input
          type="checkbox"
          checked={settings.premoves}
          onChange={(e) => writeGameSettings({ ...settings, premoves: e.target.checked })}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#C9A45C]"
          aria-label="Enable premoves"
        />
      </label>
      <Field label="Piece set" htmlFor="piece-set" hint="Applies to all boards and puzzles immediately.">
        <Select
          id="piece-set"
          value={settings.pieceSet}
          onChange={(e) => writeGameSettings({ ...settings, pieceSet: e.target.value as PieceSetId })}
        >
          {PIECE_SETS.map((set) => (
            <option key={set.id} value={set.id}>
              {set.label}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

export function DeleteAccountForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(deleteAccountAction, null);
  const [confirmation, setConfirmation] = useState("");
  return (
    <form
      action={formAction}
      className="space-y-3"
      onSubmit={(event) => {
        if (!window.confirm("Permanently delete your account and ALL its data? This cannot be undone.")) {
          event.preventDefault();
        }
      }}
    >
      <Alert state={state} />
      <Field
        label="Type your email to confirm"
        htmlFor="confirm-email"
        hint={`This permanently deletes your account, games, notes, repertoires, puzzles and goals. Type ${email} exactly.`}
      >
        <Input
          id="confirm-email"
          name="confirmEmail"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          placeholder={email}
          autoComplete="off"
        />
      </Field>
      <Button
        type="submit"
        size="sm"
        variant="danger"
        disabled={pending || confirmation.trim().toLowerCase() !== email.toLowerCase()}
      >
        {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        <Trash2 className="h-3.5 w-3.5" /> Delete my account
      </Button>
    </form>
  );
}

export function SampleDataManager({ sampleCount }: { sampleCount: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 rounded-lg border border-line/60 bg-[#0C0E11] px-3 py-2.5">
        <div>
          <p className="text-[11.5px] font-medium text-cream">
            {sampleCount > 0 ? `${sampleCount} sample game${sampleCount === 1 ? "" : "s"} loaded` : "No sample games loaded"}
          </p>
          <p className="mt-0.5 text-[10px] text-muted">
            Real historical games, clearly labelled. Remove them whenever you like.
          </p>
        </div>
        {sampleCount > 0 ? (
          <Button
            size="sm"
            variant="danger"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await removeSampleGamesAction();
                setMessage("Sample games removed.");
                router.refresh();
              })
            }
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Remove
          </Button>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await loadSampleGamesAction();
                setMessage(result.message);
                router.refresh();
              })
            }
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Load sample
          </Button>
        )}
      </div>
      {message && <p className="text-[10.5px] text-muted">{message}</p>}
    </div>
  );
}
