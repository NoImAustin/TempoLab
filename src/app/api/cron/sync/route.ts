import { db } from "@/lib/db";
import { connectedAccounts } from "@/lib/db/schema";
import { runChesscomSync, runLichessSync } from "@/lib/sync-service";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json(
      {
        ok: false,
        error:
          "CRON_SECRET is not configured. Set it in .env.local to enable scheduled syncing.",
      },
      { status: 501 },
    );
  }

  const authorization = request.headers.get("authorization") ?? "";
  if (authorization !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const accounts = await db.select().from(connectedAccounts);
  const results: Array<{
    platform: string;
    username: string;
    ok: boolean;
    imported: number;
    duplicates: number;
    failed: number;
    error?: string;
  }> = [];

  for (const account of accounts) {
    try {
      const summary =
        account.platform === "chesscom"
          ? await runChesscomSync({
              accountId: account.id,
              userId: account.userId,
              username: account.username,
              months: 1,
            })
          : await runLichessSync({
              accountId: account.id,
              userId: account.userId,
              username: account.username,
              maxGames: 50,
            });
      results.push({
        platform: account.platform,
        username: account.username,
        ok: summary.ok,
        imported: summary.imported,
        duplicates: summary.duplicates,
        failed: summary.failed,
        error: summary.error,
      });
    } catch (error) {
      results.push({
        platform: account.platform,
        username: account.username,
        ok: false,
        imported: 0,
        duplicates: 0,
        failed: 0,
        error: error instanceof Error ? error.message : "Unknown sync error",
      });
    }
  }

  return Response.json({
    ok: true,
    accounts: accounts.length,
    imported: results.reduce((sum, result) => sum + result.imported, 0),
    results,
  });
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
