import Link from "next/link";
import type { Metadata } from "next";
import { and, count, desc, eq, like, or, sql } from "drizzle-orm";
import {
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  UploadCloud,
} from "lucide-react";
import { db } from "@/lib/db";
import { games } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { cn, formatShortDate, FORMAT_LABELS, SOURCE_LABELS } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, ResultBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { QuerySelect } from "@/components/ui/query-select";
import { buttonVariants } from "@/components/ui/button";
import { SampleDataButton } from "@/components/data-actions";
import { JournalSearchInput } from "@/components/games/journal-search";

export const metadata: Metadata = { title: "Game Journal" };

const PAGE_SIZE = 25;

type SearchParams = Promise<{
  q?: string;
  result?: string;
  color?: string;
  source?: string;
  format?: string;
  opening?: string;
  page?: string;
}>;

function buildHref(params: Record<string, string | undefined>, patch: Record<string, string | undefined>) {
  const merged = { ...params, ...patch };
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value && value !== "all" && !(key === "page" && value === "1")) search.set(key, value);
  }
  const query = search.toString();
  return `/games${query ? `?${query}` : ""}`;
}

export default async function GamesPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireUser();
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 80);
  const result = ["win", "loss", "draw", "unknown"].includes(params.result ?? "")
    ? (params.result ?? "all")
    : "all";
  const color = ["white", "black"].includes(params.color ?? "") ? (params.color ?? "all") : "all";
  const source = params.source && params.source !== "all" ? params.source : "all";
  const format = params.format && params.format !== "all" ? params.format : "all";
  const opening = (params.opening ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const conditions = [eq(games.userId, session.user.id)];
  if (result !== "all") conditions.push(eq(games.result, result));
  if (color !== "all") conditions.push(eq(games.playerColor, color));
  if (source !== "all") conditions.push(eq(games.source, source));
  if (format !== "all") conditions.push(eq(games.timeFormat, format));
  if (opening) conditions.push(like(games.opening, `%${opening}%`));
  if (q) {
    const needle = `%${q.toLowerCase()}%`;
    const searchClause = or(
      sql`lower(${games.opponent}) like ${needle}`,
      sql`lower(${games.white}) like ${needle}`,
      sql`lower(${games.black}) like ${needle}`,
      sql`lower(${games.opening}) like ${needle}`,
      sql`lower(${games.event}) like ${needle}`,
      sql`lower(${games.notes}) like ${needle}`,
    );
    if (searchClause) conditions.push(searchClause);
  }

  const where = and(...conditions);

  const [rows, totalRow, sourceRows, importTotals] = await Promise.all([
    db
      .select()
      .from(games)
      .where(where)
      .orderBy(desc(games.playedAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ value: count() }).from(games).where(where).get(),
    db
      .select({ source: games.source, value: count() })
      .from(games)
      .where(eq(games.userId, session.user.id))
      .groupBy(games.source),
    db
      .select({ value: count() })
      .from(games)
      .where(eq(games.userId, session.user.id))
      .get(),
  ]);

  const total = totalRow?.value ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeFilters = [result, color, source, format].filter((v) => v !== "all").length + (q ? 1 : 0) + (opening ? 1 : 0);
  const allGames = importTotals?.value ?? 0;

  if (allGames === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Analyse"
          title="Game Journal"
          description="Every game you import lands here: one searchable, annotated record regardless of where it was played."
          actions={
            <Link href="/sync" className={buttonVariants({ size: "sm" })}>
              <UploadCloud className="h-3.5 w-3.5" /> Import games
            </Link>
          }
        />
        <EmptyState
          icon={<BookOpenText className="h-5 w-5" />}
          title="Your journal is empty"
          description="Import a PGN collection, sync public platform games, or record an over-the-board game manually. Duplicate games are detected across every source."
          actions={
            <>
              <Link href="/sync" className={buttonVariants({ size: "sm" })}>
                Import games
              </Link>
              <Link href="/accounts" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                Connect an account
              </Link>
            </>
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line/70 bg-surface/60 px-4 py-3">
          <div>
            <p className="text-[12px] font-medium text-cream">Just exploring?</p>
            <p className="mt-0.5 text-[11px] text-muted">
              Load five real historical games, clearly labelled as sample data and removable at any time.
            </p>
          </div>
          <SampleDataButton />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Analyse"
        title="Game Journal"
        description={`${allGames} game${allGames === 1 ? "" : "s"} in your unified record. Filter, search, replay and annotate any game.`}
        actions={
          <>
            <Link href="/accounts" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              Sync accounts
            </Link>
            <Link href="/sync" className={buttonVariants({ size: "sm" })}>
              <UploadCloud className="h-3.5 w-3.5" /> Import
            </Link>
          </>
        }
      />

      <form action="/games" className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-muted/80" />
          <JournalSearchInput
            initialQuery={q}
            result={result}
            color={color}
            source={source}
            format={format}
            opening={opening}
          />
        </div>
        {result !== "all" && <input type="hidden" name="result" value={result} />}
        {color !== "all" && <input type="hidden" name="color" value={color} />}
        {source !== "all" && <input type="hidden" name="source" value={source} />}
        {format !== "all" && <input type="hidden" name="format" value={format} />}
        {opening && <input type="hidden" name="opening" value={opening} />}
        <button type="submit" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <Filter className="h-3.5 w-3.5" /> Search
        </button>
        {activeFilters > 0 && (
          <Link href="/games" className="text-[11px] text-muted hover:text-cream">
            Clear filters ({activeFilters})
          </Link>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <QuerySelect
            param="result"
            value={result}
            label="Result"
            options={[
              { value: "all", label: "Any result" },
              { value: "win", label: "Wins" },
              { value: "draw", label: "Draws" },
              { value: "loss", label: "Losses" },
              { value: "unknown", label: "Unknown" },
            ]}
          />
          <QuerySelect
            param="color"
            value={color}
            label="Colour"
            options={[
              { value: "all", label: "Both colours" },
              { value: "white", label: "As White" },
              { value: "black", label: "As Black" },
            ]}
          />
          <QuerySelect
            param="source"
            value={source}
            label="Source"
            options={[
              { value: "all", label: "All sources" },
              ...sourceRows.map((row) => ({
                value: row.source,
                label: SOURCE_LABELS[row.source] ?? row.source,
              })),
            ]}
          />
          <QuerySelect
            param="format"
            value={format}
            label="Time control"
            options={[
              { value: "all", label: "All formats" },
              { value: "bullet", label: "Bullet" },
              { value: "blitz", label: "Blitz" },
              { value: "rapid", label: "Rapid" },
              { value: "classical", label: "Classical" },
              { value: "correspondence", label: "Correspondence" },
              { value: "unknown", label: "Unknown" },
            ]}
          />
        </div>
      </form>

      {opening && (
        <div className="flex items-center gap-2 text-[11.5px] text-muted">
          <span>Filtered to openings containing</span>
          <Badge variant="gold">{opening}</Badge>
          <Link href={buildHref(params, { opening: undefined })} className="text-gold hover:underline">
            remove
          </Link>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-line/80 bg-surface">
        <div className="hidden grid-cols-[42px_1fr_150px_120px_100px] gap-3 border-b border-line/70 bg-[#0C0E11] px-4 py-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted/80 lg:grid">
          <span>Result</span>
          <span>Game</span>
          <span>Opening</span>
          <span>Format</span>
          <span className="text-right">Date</span>
        </div>
        {rows.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-[13px] font-medium text-cream">No games match these filters</p>
            <p className="mt-1 text-[11.5px] text-muted">Clear a filter or search for something else.</p>
          </div>
        ) : (
          rows.map((game) => (
            <Link
              key={game.id}
              href={`/games/${game.id}`}
              className="group grid grid-cols-[34px_1fr_auto] items-center gap-3 border-b border-line/50 px-4 py-3 transition-colors last:border-b-0 hover:bg-white/[0.02] lg:grid-cols-[42px_1fr_150px_120px_100px]"
            >
              <ResultBadge result={game.result} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[12.5px] font-medium text-cream group-hover:text-gold-bright">
                    {game.playerColor === "black" ? game.black : game.playerColor === "white" ? game.white : game.white}
                    <span className="mx-1.5 text-muted/40">vs</span>
                    {game.opponent ?? (game.playerColor === "black" ? game.white : game.black)}
                  </p>
                  <span className="chess-glyph text-[12px] text-muted/70">
                    {game.playerColor === "white" ? "♔" : game.playerColor === "black" ? "♚" : "?"}
                  </span>
                  {game.source === "sample" && (
                    <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
                      sample
                    </Badge>
                  )}
                  {game.notes && <span className="text-[9px] text-gold/70">noted</span>}
                </div>
                <p className="mt-0.5 truncate text-[10.5px] text-muted/70 lg:hidden">
                  {game.opening ?? "Opening not recorded"} · {formatShortDate(game.playedAt)} ·{" "}
                  {SOURCE_LABELS[game.source] ?? game.source}
                </p>
                <p className="mt-0.5 hidden truncate text-[10.5px] text-muted/70 lg:block">
                  {game.event ?? SOURCE_LABELS[game.source] ?? game.source} ·{" "}
                  {game.playerRating ?? "—"}
                  {game.opponentRating ? ` vs ${game.opponentRating}` : ""} · {game.moveCount} plies
                </p>
              </div>
              <p className="hidden truncate text-[11px] text-muted lg:block">
                {game.opening ?? "—"}
              </p>
              <p className="hidden text-[11px] text-muted lg:block">
                {FORMAT_LABELS[game.timeFormat] ?? game.timeFormat}
              </p>
              <p className="hidden text-right text-[10.5px] tabular-nums text-muted/70 lg:block">
                {formatShortDate(game.playedAt)}
              </p>
              <span className="text-[10px] tabular-nums text-muted/80 lg:hidden">
                {formatShortDate(game.playedAt)}
              </span>
            </Link>
          ))
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[10.5px] text-muted/80">
          Showing {rows.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
          {(page - 1) * PAGE_SIZE + rows.length} of {total}
        </p>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Link
              href={buildHref(params, { page: String(Math.max(1, page - 1)) })}
              aria-disabled={page <= 1}
              className={cn(
                buttonVariants({ variant: "secondary", size: "sm" }),
                page <= 1 && "pointer-events-none opacity-40",
              )}
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </Link>
            <span className="px-1 text-[11px] tabular-nums text-muted">
              {page} / {totalPages}
            </span>
            <Link
              href={buildHref(params, { page: String(Math.min(totalPages, page + 1)) })}
              aria-disabled={page >= totalPages}
              className={cn(
                buttonVariants({ variant: "secondary", size: "sm" }),
                page >= totalPages && "pointer-events-none opacity-40",
              )}
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
