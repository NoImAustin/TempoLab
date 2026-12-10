"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { connectedAccounts, imports, profiles } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { validateChesscomUser } from "@/lib/integrations/chesscom";
import { validateLichessUser } from "@/lib/integrations/lichess";
import { ingestPgnText } from "@/lib/ingest";
import { splitPgnGames, summarizePgnForPreview } from "@/lib/pgn";
import { SAMPLE_PGN_TEXT } from "@/lib/sample-games";
import { MAX_PGN_GAMES } from "@/lib/constants";
import { getAccountForUser, runChesscomSync, runLichessSync } from "@/lib/sync-service";
import { games } from "@/lib/db/schema";
import { count } from "drizzle-orm";
import { detectPlayerColorFromHeaders } from "@/lib/chess-utils";

function revalidateAll() {
  for (const path of [
    "/dashboard",
    "/games",
    "/analytics",
    "/weaknesses",
    "/profile",
    "/puzzles",
    "/training",
    "/sync",
    "/accounts",
  ]) {
    revalidatePath(path);
  }
}

export type ImportResultState = {
  ok: boolean;
  message: string;
  found?: number;
  imported?: number;
  duplicates?: number;
  failed?: number;
  errors?: string[];
};

export async function previewPgnAction(text: string): Promise<{
  ok: boolean;
  error?: string;
  total: number;
  valid: number;
  invalid: number;
  games: Array<{
    white: string;
    black: string;
    result: string;
    date: string | null;
    event: string | null;
    opening: string | null;
    timeControl: string | null;
    moveCount: number;
    error: string | null;
    guessedColor: "white" | "black" | null;
  }>;
}> {
  const session = await requireUser();
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, error: "Paste at least one PGN game.", total: 0, valid: 0, invalid: 0, games: [] };
  }
  if (trimmed.length > 8_000_000) {
    return { ok: false, error: "That PGN is too large. Use a file under 8 MB or split it up.", total: 0, valid: 0, invalid: 0, games: [] };
  }

  const rawGames = splitPgnGames(trimmed);
  if (rawGames.length === 0) {
    return { ok: false, error: "No PGN games were detected. Check that the text includes move notation.", total: 0, valid: 0, invalid: 0, games: [] };
  }

  const identities = [
    session.profile?.chesscomUsername,
    session.profile?.lichessUsername,
    session.user.name,
  ]
    .filter((v): v is string => Boolean(v && v.trim()));
  const previewGames = rawGames.slice(0, 25).map((raw) => {
    const summary = summarizePgnForPreview(raw);
    const headers: Record<string, string> = {};
    for (const match of raw.matchAll(/^\[([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\]/gm)) {
      headers[match[1]] = match[2];
    }
    const guessedColor = detectPlayerColorFromHeaders(headers, identities);
    return { ...summary, guessedColor };
  });

  const invalid = rawGames.reduce((countValue, raw) => {
    const summary = summarizePgnForPreview(raw);
    return summary.error ? countValue + 1 : countValue;
  }, 0);

  return {
    ok: true,
    total: rawGames.length,
    valid: rawGames.length - invalid,
    invalid,
    games: previewGames,
  };
}

export async function importPgnAction(input: {
  text: string;
  playerColor: "auto" | "white" | "black";
}): Promise<ImportResultState> {
  const session = await requireUser();
  const trimmed = input.text.trim();
  if (!trimmed) return { ok: false, message: "No PGN text supplied." };

  const rawCount = splitPgnGames(trimmed).length;
  if (rawCount > MAX_PGN_GAMES) {
    return {
      ok: false,
      message: `This file contains ${rawCount} games. Import at most ${MAX_PGN_GAMES} at a time.`,
    };
  }

  const identities = [
    session.profile?.chesscomUsername,
    session.profile?.lichessUsername,
    session.user.name,
  ].filter((v): v is string => Boolean(v && v.trim()));

  const outcome = await ingestPgnText({
    userId: session.user.id,
    pgnText: trimmed,
    source: "pgn",
    playerColor: input.playerColor,
    identities,
    mateScanLimit: 60,
  });

  await db.insert(imports).values({
    id: crypto.randomUUID(),
    userId: session.user.id,
    source: "pgn",
    method: "paste",
    status: outcome.found === 0 ? "failed" : outcome.failed > 0 ? "partial" : "completed",
    found: outcome.found,
    imported: outcome.imported,
    duplicates: outcome.duplicates,
    failed: outcome.failed,
    message:
      outcome.found === 0
        ? "No games were detected in the pasted text."
        : outcome.errors.slice(0, 5).join(" ") || null,
    finishedAt: new Date(),
  });

  revalidateAll();
  return {
    ok: outcome.imported > 0,
    message:
      outcome.imported > 0
        ? `Imported ${outcome.imported} game${outcome.imported === 1 ? "" : "s"}.`
        : outcome.duplicates > 0
          ? "Those games are already in your journal."
          : "No games could be imported. Review the errors below.",
    found: outcome.found,
    imported: outcome.imported,
    duplicates: outcome.duplicates,
    failed: outcome.failed,
    errors: outcome.errors.slice(0, 8),
  };
}

export async function loadSampleGamesAction(): Promise<ImportResultState> {
  const session = await requireUser();
  const existing = await db
    .select({ value: count() })
    .from(games)
    .where(and(eq(games.userId, session.user.id), eq(games.source, "sample")))
    .get();
  if ((existing?.value ?? 0) > 0) {
    return { ok: true, message: "The historical sample games are already loaded." };
  }

  const outcome = await ingestPgnText({
    userId: session.user.id,
    pgnText: SAMPLE_PGN_TEXT,
    source: "sample",
    playerColor: "white",
    tags: ["sample"],
    mateScanLimit: 20,
  });

  await db.insert(imports).values({
    id: crypto.randomUUID(),
    userId: session.user.id,
    source: "sample",
    method: "sample",
    status: "completed",
    found: outcome.found,
    imported: outcome.imported,
    duplicates: outcome.duplicates,
    failed: outcome.failed,
    message: "Historical games loaded for exploring the interface. Not your own games.",
    finishedAt: new Date(),
  });

  revalidateAll();
  return {
    ok: outcome.imported > 0,
    message: `Loaded ${outcome.imported} historical sample games.`,
    ...outcome,
  };
}

export async function removeSampleGamesAction() {
  const session = await requireUser();
  await db
    .delete(games)
    .where(and(eq(games.userId, session.user.id), eq(games.source, "sample")));
  revalidateAll();
  revalidatePath("/settings");
}

export async function connectAccountAction(input: {
  platform: "chesscom" | "lichess";
  username: string;
}): Promise<{ ok: boolean; error?: string; message?: string }> {
  const session = await requireUser();
  const username = input.username.trim().replace(/^@/, "");
  if (username.length < 2 || username.length > 50) {
    return { ok: false, error: "Enter a valid username." };
  }

  try {
    const validated =
      input.platform === "chesscom"
        ? await validateChesscomUser(username)
        : await validateLichessUser(username);

    const now = new Date();
    await db
      .insert(connectedAccounts)
      .values({
        id: crypto.randomUUID(),
        userId: session.user.id,
        platform: input.platform,
        username: validated.username,
        status: "connected",
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: [connectedAccounts.userId, connectedAccounts.platform],
        set: {
          username: validated.username,
          status: "connected",
          lastSyncError: null,
        },
      });

    await db
      .update(profiles)
      .set(
        input.platform === "chesscom"
          ? { chesscomUsername: validated.username, updatedAt: now }
          : { lichessUsername: validated.username, updatedAt: now },
      )
      .where(eq(profiles.userId, session.user.id));

    revalidatePath("/accounts");
    revalidatePath("/settings");
    return { ok: true, message: `Connected to ${validated.username}. You can sync games when ready.` };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not connect that account.",
    };
  }
}

export async function disconnectAccountAction(accountId: string) {
  const session = await requireUser();
  await db
    .delete(connectedAccounts)
    .where(
      and(
        eq(connectedAccounts.id, accountId),
        eq(connectedAccounts.userId, session.user.id),
      ),
    );
  revalidatePath("/accounts");
  return { ok: true };
}

export async function syncAccountAction(input: {
  accountId: string;
  months: number;
  maxGames: number;
}): Promise<ImportResultState> {
  const session = await requireUser();
  const account = await getAccountForUser(session.user.id, input.accountId);
  if (!account) return { ok: false, message: "Connected account not found." };

  const summary =
    account.platform === "chesscom"
      ? await runChesscomSync({
          accountId: account.id,
          userId: session.user.id,
          username: account.username,
          months: Math.min(Math.max(input.months, 1), 12),
        })
      : await runLichessSync({
          accountId: account.id,
          userId: session.user.id,
          username: account.username,
          maxGames: Math.min(Math.max(input.maxGames, 20), 300),
        });

  revalidateAll();
  revalidatePath("/accounts");

  if (!summary.ok) {
    return { ok: false, message: summary.error ?? "Synchronization failed." };
  }

  return {
    ok: true,
    message:
      summary.imported > 0
        ? `Imported ${summary.imported} new game${summary.imported === 1 ? "" : "s"}; ${summary.duplicates} duplicate${summary.duplicates === 1 ? "" : "s"} skipped.`
        : "No new games were found. Everything available is already in your journal.",
    found: summary.found,
    imported: summary.imported,
    duplicates: summary.duplicates,
    failed: summary.failed,
    errors: summary.errors,
  };
}
