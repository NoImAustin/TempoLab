import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { games } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return new Response("Sign in to export your games.", { status: 401 });
  }

  const rows = await db
    .select({ pgn: games.pgn, source: games.source })
    .from(games)
    .where(eq(games.userId, session.user.id))
    .orderBy(asc(games.playedAt));

  const body =
    rows
      .map((row) => row.pgn.trim())
      .filter(Boolean)
      .join("\n\n") + (rows.length > 0 ? "\n" : "");

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "Content-Type": "application/x-chess-pgn; charset=utf-8",
      "Content-Disposition": `attachment; filename="tempolab-games-${stamp}.pgn"`,
      "Cache-Control": "no-store",
    },
  });
}
