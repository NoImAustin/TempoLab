import Link from "next/link";
import type { Metadata } from "next";
import { count, desc, eq, inArray } from "drizzle-orm";
import { ArrowRight, Info, ShieldCheck } from "lucide-react";
import { db } from "@/lib/db";
import { connectedAccounts, games, imports } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AccountCard, ConnectAccountForm } from "@/components/accounts/account-manager";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Connected Accounts" };

export default async function AccountsPage() {
  const session = await requireUser();

  const [accounts, sourceCounts, syncHistory] = await Promise.all([
    db
      .select()
      .from(connectedAccounts)
      .where(eq(connectedAccounts.userId, session.user.id))
      .orderBy(connectedAccounts.createdAt),
    db
      .select({ source: games.source, value: count() })
      .from(games)
      .where(eq(games.userId, session.user.id))
      .groupBy(games.source),
    db
      .select()
      .from(imports)
      .where(eq(imports.userId, session.user.id))
      .orderBy(desc(imports.createdAt))
      .limit(8),
  ]);

  const bySource = new Map(sourceCounts.map((row) => [row.source, row.value]));
  const chesscom = accounts.find((account) => account.platform === "chesscom");
  const lichess = accounts.find((account) => account.platform === "lichess");
  const platformImports = syncHistory.filter((entry) => ["chesscom", "lichess"].includes(entry.source));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Connect"
        title="Connected Accounts"
        description="Link public Chess.com and Lichess profiles, then pull your games into the journal. TempoLab never asks for a platform password."
        actions={
          <Link href="/sync" className={buttonVariants({ variant: "secondary", size: "sm" })}>
            PGN &amp; manual import <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-cream">Chess.com games</p>
            <span className="text-[18px] font-semibold tabular-nums text-cream">
              {bySource.get("chesscom") ?? 0}
            </span>
          </div>
          <p className="mt-1 text-[10.5px] text-muted">Imported from public monthly archives</p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-cream">Lichess games</p>
            <span className="text-[18px] font-semibold tabular-nums text-cream">
              {bySource.get("lichess") ?? 0}
            </span>
          </div>
          <p className="mt-1 text-[10.5px] text-muted">Imported from the public game export API</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-cream">Chess.com</h2>
            {chesscom && <Badge variant="positive">Connected</Badge>}
          </div>
          {chesscom ? (
            <AccountCard
              account={{
                id: chesscom.id,
                platform: chesscom.platform,
                username: chesscom.username,
                status: chesscom.status,
                lastSyncedAt: chesscom.lastSyncedAt?.getTime() ?? null,
                lastSyncError: chesscom.lastSyncError,
              }}
            />
          ) : (
            <ConnectAccountForm platform="chesscom" />
          )}
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-cream">Lichess</h2>
            {lichess && <Badge variant="positive">Connected</Badge>}
          </div>
          {lichess ? (
            <AccountCard
              account={{
                id: lichess.id,
                platform: lichess.platform,
                username: lichess.username,
                status: lichess.status,
                lastSyncedAt: lichess.lastSyncedAt?.getTime() ?? null,
                lastSyncError: lichess.lastSyncError,
              }}
            />
          ) : (
            <ConnectAccountForm platform="lichess" />
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader
            title="Recent platform syncs"
            description="Import counts from account syncs. PGN and manual imports are logged on the Custom Sync page."
          />
          {platformImports.length === 0 ? (
            <p className="px-5 py-8 text-center text-[11.5px] text-muted">
              No platform syncs yet. Connect an account and press Sync now.
            </p>
          ) : (
            <div className="mt-3">
              {platformImports.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-line/50 px-5 py-2.5 first:border-t-0"
                >
                  <div>
                    <p className="text-[11.5px] text-cream">
                      {entry.source === "chesscom" ? "Chess.com" : "Lichess"} sync
                      <span className="ml-2 text-[9.5px] uppercase tracking-[0.1em] text-muted/80">
                        {entry.status}
                      </span>
                    </p>
                    <p className="text-[10px] text-muted/70">
                      {timeAgo(entry.createdAt)} · {entry.found} found · {entry.imported} new ·{" "}
                      {entry.duplicates} duplicates
                    </p>
                  </div>
                  <span className="text-[10px] tabular-nums text-muted">{entry.failed} failed</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <div className="rounded-xl border border-info/15 bg-info/[0.04] p-4">
            <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-info">
              <Info className="h-3.5 w-3.5" /> What this connection does
            </p>
            <ul className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed text-muted">
              <li>• Validates that the public username exists.</li>
              <li>• Downloads public game archives you choose to sync.</li>
              <li>• Stores games, results, ratings and PGNs in your journal.</li>
              <li>• Never stores a password, token or private-game access.</li>
            </ul>
          </div>
          <div className="rounded-xl border border-line/70 bg-[#0C0E11] p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-cream">
              <ShieldCheck className="h-3.5 w-3.5 text-gold" /> Not implemented yet
            </p>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
              Lichess OAuth for private games and automatic background syncing are not part of this
              build. Sync happens only when you request it, or through the documented cron endpoint
              if a secret is configured.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
