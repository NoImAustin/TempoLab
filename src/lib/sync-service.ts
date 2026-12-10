import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { connectedAccounts, imports } from "@/lib/db/schema";
import { ingestPgnText } from "@/lib/ingest";
import {
  fetchChesscomArchive,
  listChesscomArchives,
  selectRecentArchives,
} from "@/lib/integrations/chesscom";
import { fetchLichessGames } from "@/lib/integrations/lichess";

export type SyncSummary = {
  ok: boolean;
  error?: string;
  found: number;
  imported: number;
  duplicates: number;
  failed: number;
  errors: string[];
};

const emptySummary = (): SyncSummary => ({
  ok: true,
  found: 0,
  imported: 0,
  duplicates: 0,
  failed: 0,
  errors: [],
});

function mergeSummary(target: SyncSummary, source: {
  found: number;
  imported: number;
  duplicates: number;
  failed: number;
  errors: string[];
}) {
  target.found += source.found;
  target.imported += source.imported;
  target.duplicates += source.duplicates;
  target.failed += source.failed;
  target.errors.push(...source.errors);
}

async function updateAccount(
  accountId: string,
  values: { status: string; lastSyncError: string | null; lastSyncedAt?: Date },
) {
  await db.update(connectedAccounts).set(values).where(eq(connectedAccounts.id, accountId));
}

function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}

export async function runChesscomSync(params: {
  accountId: string;
  userId: string;
  username: string;
  months: number;
}): Promise<SyncSummary> {
  const summary = emptySummary();
  try {
    const archives = await listChesscomArchives(params.username);
    const selected = selectRecentArchives(archives, params.months).sort().reverse();
    if (selected.length === 0) {
      const message = "No Chess.com archives were found for the selected period.";
      await updateAccount(params.accountId, {
        status: "connected",
        lastSyncError: message,
        lastSyncedAt: new Date(),
      });
      return { ...summary, ok: false, error: message };
    }

    const pgns: string[] = [];
    for (const archiveUrl of selected) {
      try {
        const archive = await fetchChesscomArchive(archiveUrl);
        pgns.push(...archive.pgns);
      } catch (error) {
        summary.errors.push(
          error instanceof Error ? error.message : "An archive could not be downloaded.",
        );
      }
    }

    if (pgns.length === 0) {
      const message = summary.errors[0] ?? "Chess.com returned no games for the selected period.";
      await db.insert(imports).values({
        id: crypto.randomUUID(),
        userId: params.userId,
        source: "chesscom",
        method: "archive",
        status: "failed",
        found: 0,
        imported: 0,
        duplicates: 0,
        failed: 1,
        message,
        finishedAt: new Date(),
      });
      await updateAccount(params.accountId, {
        status: "error",
        lastSyncError: message,
        lastSyncedAt: new Date(),
      });
      return { ...summary, ok: false, error: message };
    }

    for (const batch of chunk(pgns, 300)) {
      const outcome = await ingestPgnText({
        userId: params.userId,
        pgnText: batch.join("\n\n"),
        source: "chesscom",
        identities: [params.username],
        mateScanLimit: 12,
        maxGames: 300,
      });
      mergeSummary(summary, outcome);
    }

    const status = summary.failed > 0 ? "partial" : "completed";
    await db.insert(imports).values({
      id: crypto.randomUUID(),
      userId: params.userId,
      source: "chesscom",
      method: "archive",
      status,
      found: summary.found,
      imported: summary.imported,
      duplicates: summary.duplicates,
      failed: summary.failed,
      message:
        `${selected.length} archive month${selected.length === 1 ? "" : "s"} checked. ` +
        (summary.errors.slice(0, 3).join(" ") || ""),
      finishedAt: new Date(),
    });
    await updateAccount(params.accountId, {
      status: "connected",
      lastSyncError: summary.errors[0] ?? null,
      lastSyncedAt: new Date(),
    });
    summary.errors = summary.errors.slice(0, 5);
    return summary;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Chess.com sync failed.";
    await updateAccount(params.accountId, {
      status: "error",
      lastSyncError: message,
      lastSyncedAt: new Date(),
    });
    await db.insert(imports).values({
      id: crypto.randomUUID(),
      userId: params.userId,
      source: "chesscom",
      method: "archive",
      status: "failed",
      message,
      finishedAt: new Date(),
    });
    return { ...summary, ok: false, error: message };
  }
}

export async function runLichessSync(params: {
  accountId: string;
  userId: string;
  username: string;
  maxGames: number;
}): Promise<SyncSummary> {
  const summary = emptySummary();
  try {
    const { pgnText } = await fetchLichessGames(params.username, params.maxGames);
    if (!pgnText.trim()) {
      const message = "Lichess returned no public games for this account.";
      await updateAccount(params.accountId, {
        status: "connected",
        lastSyncError: message,
        lastSyncedAt: new Date(),
      });
      return { ...summary, ok: false, error: message };
    }

    const outcome = await ingestPgnText({
      userId: params.userId,
      pgnText,
      source: "lichess",
      identities: [params.username],
      mateScanLimit: 12,
      maxGames: 300,
    });
    mergeSummary(summary, outcome);

    await db.insert(imports).values({
      id: crypto.randomUUID(),
      userId: params.userId,
      source: "lichess",
      method: "api-export",
      status: outcome.failed > 0 ? "partial" : "completed",
      found: summary.found,
      imported: summary.imported,
      duplicates: summary.duplicates,
      failed: summary.failed,
      message: summary.errors.slice(0, 3).join(" ") || null,
      finishedAt: new Date(),
    });
    await updateAccount(params.accountId, {
      status: "connected",
      lastSyncError: summary.errors[0] ?? null,
      lastSyncedAt: new Date(),
    });
    summary.errors = summary.errors.slice(0, 5);
    return summary;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Lichess sync failed.";
    await updateAccount(params.accountId, {
      status: "error",
      lastSyncError: message,
      lastSyncedAt: new Date(),
    });
    await db.insert(imports).values({
      id: crypto.randomUUID(),
      userId: params.userId,
      source: "lichess",
      method: "api-export",
      status: "failed",
      message,
      finishedAt: new Date(),
    });
    return { ...summary, ok: false, error: message };
  }
}

export async function getAccountForUser(userId: string, accountId: string) {
  return db
    .select()
    .from(connectedAccounts)
    .where(and(eq(connectedAccounts.id, accountId), eq(connectedAccounts.userId, userId)))
    .get();
}
