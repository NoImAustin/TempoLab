import Link from "next/link";
import type { Game } from "@/lib/db/schema";
import { Badge, ResultBadge } from "@/components/ui/badge";
import { formatShortDate, FORMAT_LABELS, SOURCE_LABELS } from "@/lib/utils";

export function RecentGameRow({ game }: { game: Game }) {
  const rating =
    typeof game.playerRating === "number"
      ? `${game.playerRating}${typeof game.opponentRating === "number" ? ` vs ${game.opponentRating}` : ""}`
      : "—";
  return (
    <Link
      href={`/games/${game.id}`}
      className="group flex items-center gap-3 border-b border-line/50 px-5 py-3 transition-colors last:border-b-0 hover:bg-white/[0.02]"
    >
      <ResultBadge result={game.result} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[12.5px] font-medium text-cream group-hover:text-gold-bright">
            {game.opponent ?? "Unknown opponent"}
          </p>
          <span
            className="text-[11px] text-muted/80"
            title={game.playerColor ? `Played as ${game.playerColor}` : "Colour unknown"}
          >
            {game.playerColor === "white" ? "♔" : game.playerColor === "black" ? "♚" : "?"}
          </span>
          {game.source === "sample" && <Badge variant="outline" className="px-1.5 py-0 text-[9px]">sample</Badge>}
        </div>
        <p className="mt-0.5 truncate text-[10.5px] text-muted/70">
          {game.opening ?? "Opening not recorded"}
          {game.timeFormat !== "unknown" ? ` · ${FORMAT_LABELS[game.timeFormat] ?? game.timeFormat}` : ""}
        </p>
      </div>
      <div className="hidden shrink-0 text-right sm:block">
        <p className="text-[11px] font-medium tabular-nums text-muted">{rating}</p>
        <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.08em] text-muted/80">
          {SOURCE_LABELS[game.source] ?? game.source} · {formatShortDate(game.playedAt)}
        </p>
      </div>
      <span className="text-[10px] tabular-nums text-muted/80 sm:hidden">
        {formatShortDate(game.playedAt)}
      </span>
    </Link>
  );
}
