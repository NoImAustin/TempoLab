import Link from "next/link";
import type { Metadata } from "next";
import { and, count, desc, eq } from "drizzle-orm";
import { ArrowRight, CheckCircle2, CircleAlert, Clock3, Database, FlaskConical } from "lucide-react";
import { db } from "@/lib/db";
import { games, imports } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate, timeAgo } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ImportPanel } from "@/components/sync/import-panel";
import { SampleDataButton } from "@/components/data-actions";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Custom Sync" };

export default async function SyncPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await requireUser();
  const params = await searchParams;

  const [history, totalRow, sampleRow, latest] = await Promise.all([
    db
      .select()
      .from(imports)
      .where(eq(imports.userId, session.user.id))
      .orderBy(desc(imports.createdAt))
      .limit(12),
    db.select({ value: count() }).from(games).where(eq(games.userId, session.user.id)).get(),
    db
      .select({ value: count() })
      .from(games)
      .where(and(eq(games.userId, session.user.id), eq(games.source, "sample")))
      .get(),
    db
      .select({ createdAt: imports.createdAt })
      .from(imports)
      .where(eq(imports.userId, session.user.id))
      .orderBy(desc(imports.createdAt))
      .limit(1)
      .get(),
  ]);

  const total = totalRow?.value ?? 0;
  const sample = sampleRow?.value ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Connect"
        title="Custom Sync"
        description="Bring games in from a PGN file, paste a collection, or record an over-the-board game move by move. Everything joins the same journal."
        actions={
          <Link href="/accounts" className={buttonVariants({ variant: "secondary", size: "sm" })}>
            Platform sync <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center gap-2 text-muted">
            <Database className="h-3.5 w-3.5" /> <span className="text-[10px] uppercase tracking-[0.14em]">Journal</span>
          </div>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{total}</p>
          <p className="text-[10.5px] text-muted">games stored</p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center gap-2 text-muted">
            <FlaskConical className="h-3.5 w-3.5" /> <span className="text-[10px] uppercase tracking-[0.14em]">Sample data</span>
          </div>
          <p className="mt-2 text-[24px] font-semibold tabular-nums text-cream">{sample}</p>
          <p className="text-[10.5px] text-muted">{sample > 0 ? "clearly labelled games" : "no sample games loaded"}</p>
        </div>
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center gap-2 text-muted">
            <Clock3 className="h-3.5 w-3.5" /> <span className="text-[10px] uppercase tracking-[0.14em]">Last import</span>
          </div>
          <p className="mt-2 text-[15px] font-medium text-cream">
            {latest ? timeAgo(latest.createdAt) : "Never"}
          </p>
          <p className="text-[10.5px] text-muted">{latest ? formatDate(latest.createdAt) : "No imports recorded yet"}</p>
        </div>
      </div>

      <ImportPanel initialTab={params.tab} defaultName={session.user.name} />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader
            title="Import history"
            description="Every import attempt is logged, including failures, so nothing is silently dropped."
            action={<Badge variant="outline">Last 12</Badge>}
          />
          {history.length === 0 ? (
            <div className="px-5 py-10 text-center text-[12px] text-muted">
              No imports yet. Your first import will appear here with its counts.
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="border-y border-line/60 bg-[#0C0E11] text-[9px] uppercase tracking-[0.12em] text-muted/80">
                  <tr>
                    <th className="px-5 py-2">When</th>
                    <th className="px-2 py-2">Source</th>
                    <th className="px-2 py-2 text-right">Found</th>
                    <th className="px-2 py-2 text-right">New</th>
                    <th className="px-2 py-2 text-right">Dupes</th>
                    <th className="px-2 py-2 text-right">Failed</th>
                    <th className="px-5 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((entry) => (
                    <tr key={entry.id} className="border-b border-line/40 last:border-b-0">
                      <td className="whitespace-nowrap px-5 py-2.5 text-muted" title={entry.createdAt.toISOString()}>
                        {timeAgo(entry.createdAt)}
                      </td>
                      <td className="px-2 py-2.5 text-cream">
                        {entry.source}
                        <span className="ml-1 text-[9.5px] text-muted/80">{entry.method}</span>
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-muted">{entry.found}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-positive">{entry.imported}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-muted">{entry.duplicates}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-negative">{entry.failed}</td>
                      <td className="px-5 py-2.5">
                        <span
                          className={
                            entry.status === "completed"
                              ? "inline-flex items-center gap-1 text-positive"
                              : entry.status === "partial"
                                ? "inline-flex items-center gap-1 text-gold"
                                : "inline-flex items-center gap-1 text-negative"
                          }
                        >
                          {entry.status === "completed" ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <CircleAlert className="h-3 w-3" />
                          )}
                          {entry.status}
                        </span>
                        {entry.message && (
                          <p className="mt-0.5 max-w-[260px] truncate text-[9.5px] text-muted/80" title={entry.message}>
                            {entry.message}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Explore with sample games"
              description="Five real historical games, labelled as samples wherever they appear."
            />
            <div className="px-5 pb-5 pt-4">
              <SampleDataButton className="w-full" />
              <p className="mt-3 text-[10px] leading-relaxed text-muted/80">
                Sample games are excluded from your statistics while loaded, but are clearly marked in the
                journal. Remove them from Settings at any time. They are not your games.
              </p>
            </div>
          </Card>
          <Card>
            <CardHeader title="Other routes" description="The same journal, different sources." />
            <div className="space-y-2 px-5 pb-5 pt-4">
              <Link
                href="/accounts"
                className="flex items-center justify-between rounded-lg border border-line/70 bg-[#0C0E11] px-3 py-2.5 text-[11.5px] text-cream transition hover:border-gold/25"
              >
                Chess.com &amp; Lichess <ArrowRight className="h-3 w-3 text-muted" />
              </Link>
              <Link
                href="/games"
                className="flex items-center justify-between rounded-lg border border-line/70 bg-[#0C0E11] px-3 py-2.5 text-[11.5px] text-cream transition hover:border-gold/25"
              >
                Browse the journal <ArrowRight className="h-3 w-3 text-muted" />
              </Link>
            </div>
          </Card>
          <div className="rounded-xl border border-line/70 bg-[#0C0E11] p-4">
            <p className="text-[10.5px] font-medium text-cream">Automatic syncing</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted/70">
              Scheduled sync is available through the documented cron endpoint when a secret is
              configured. Without it, sync runs only when you press the button on a connected
              account. Nothing is fetched in the background by this local build.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
