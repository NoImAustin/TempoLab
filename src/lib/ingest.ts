import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { games, puzzles, repertoireLines, repertoires } from "@/lib/db/schema";
import {
  parsePgnGame,
  scanMateOpportunities,
  splitPgnGames,
  type MateStats,
  type ParsedGame,
} from "@/lib/pgn";
import {
  detectPlayerColorFromHeaders,
  resultForPlayer,
  type PlayerColor,
} from "@/lib/chess-utils";
import { detectOpeningFromMoves, type OpeningMatch } from "@/lib/opening-detection";

export type IngestSource = "chesscom" | "lichess" | "pgn" | "manual" | "sample";

export type IngestOptions = {
  userId: string;
  pgnText: string;
  source: IngestSource;
  playerColor?: PlayerColor | "auto";
  identities?: string[];
  tags?: string[];
  maxGames?: number;
  /** Limits expensive mate scanning per import. Remaining games can be scanned later. */
  mateScanLimit?: number;
};

export type IngestOutcome = {
  found: number;
  imported: number;
  duplicates: number;
  failed: number;
  errors: string[];
  gameIds: string[];
};

function resolveColor(
  parsed: ParsedGame,
  options: IngestOptions,
): PlayerColor | null {
  if (options.playerColor === "white" || options.playerColor === "black") {
    return options.playerColor;
  }
  const identities = options.identities ?? [];
  return detectPlayerColorFromHeaders(parsed.headers, identities);
}

export async function ingestPgnText(options: IngestOptions): Promise<IngestOutcome> {
  const rawGames = splitPgnGames(options.pgnText);
  const maxGames = options.maxGames ?? 500;
  const limited = rawGames.slice(0, maxGames);
  const outcome: IngestOutcome = {
    found: rawGames.length,
    imported: 0,
    duplicates: 0,
    failed: rawGames.length - limited.length,
    errors: [],
    gameIds: [],
  };

  if (rawGames.length > maxGames) {
    outcome.errors.push(
      `Only the first ${maxGames} games were processed. Import the remainder in another batch.`,
    );
  }

  const existingTags = options.tags ?? [];
  let scanBudget = options.mateScanLimit ?? 60;

  for (let index = 0; index < limited.length; index += 1) {
    const raw = limited[index];
    let parsed: ParsedGame;
    try {
      parsed = parsePgnGame(raw, {
        sourceIsPlatform: options.source === "chesscom" || options.source === "lichess",
        identities: options.identities,
        scanMates: false,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid PGN";
      // Skip games with no moves (aborted/unplayed) silently - they're not useful for analysis
      if (message === "PGN contains no moves") {
        outcome.duplicates += 1; // Count as duplicate to avoid inflating "failed" count
        continue;
      }
      outcome.failed += 1;
      outcome.errors.push(`Game ${index + 1}: ${message}`);
      continue;
    }

    const color = resolveColor(parsed, options);
    let mateStats: MateStats | null = null;
    let puzzlesScanned = false;
    if (color && scanBudget > 0) {
      mateStats = scanMateOpportunities(parsed.rawPgn, color)?.stats ?? null;
      scanBudget -= 1;
      puzzlesScanned = true;
    }
    const result = resultForPlayer(parsed.resultToken, color);
    const opponent =
      color === "white" ? parsed.black : color === "black" ? parsed.white : null;
    const opponentRating =
      color === "white" ? parsed.blackRating : color === "black" ? parsed.whiteRating : null;
    const playerRating =
      color === "white" ? parsed.whiteRating : color === "black" ? parsed.blackRating : null;

    const id = crypto.randomUUID();

    try {
      const inserted = await db.transaction(async (tx) => {
        const row = await tx
          .insert(games)
          .values({
            id,
            userId: options.userId,
            source: options.source,
            sourceGameId: parsed.sourceGameId,
            fingerprint: parsed.fingerprint,
            playedAt: parsed.playedAt,
            white: parsed.white,
            black: parsed.black,
            whiteRating: parsed.whiteRating,
            blackRating: parsed.blackRating,
            playerColor: color,
            result,
            opponent,
            opponentRating,
            playerRating,
            opening: parsed.opening,
            openingVariation: parsed.openingVariation,
            eco: parsed.eco,
            timeControl: parsed.timeControl,
            timeFormat: parsed.timeFormat,
            termination: parsed.termination,
            event: parsed.event,
            site: parsed.site,
            url: parsed.url,
            pgn: parsed.rawPgn,
            moveCount: parsed.moveCount,
            analysisStatus: "none",
            missedMates: mateStats?.missed ?? 0,
            mateChances: mateStats?.chances ?? 0,
            puzzlesScanned,
            tags: JSON.stringify(existingTags),
          })
          .onConflictDoNothing()
          .returning({ id: games.id })
          .get();

        if (!row) return null;

        if (mateStats && color && mateStats.puzzles.length > 0) {
          for (const candidate of mateStats.puzzles) {
            await tx.insert(puzzles)
              .values({
                id: crypto.randomUUID(),
                userId: options.userId,
                gameId: row.id,
                ply: candidate.ply,
                fen: candidate.fen,
                solutions: JSON.stringify(candidate.solutionsUci),
                solutionSan: candidate.solutionSan,
                playedMove: candidate.playedMove,
                sideToMove: color,
                theme: "mate-in-one",
                difficulty: "beginner",
              })
              .onConflictDoNothing()
              .run();
          }
        }

        // Auto-detect opening and update repertoire
        try {
          const gameMoves = parsed.rawPgn.split(/\s+/).filter((m) => m && m.match(/^\d+\./) === null && m.length > 0);
          const openingMatch = detectOpeningFromMoves(gameMoves);
          
          if (openingMatch && color) {
            const repertoireColor = color;
            const repertoireName = `${openingMatch.name} (${repertoireColor === "white" ? "White" : "Black"})`;
            
            // Find or create repertoire
            let repertoire = await tx
              .select()
              .from(repertoires)
              .where(and(
                eq(repertoires.userId, options.userId),
                eq(repertoires.color, repertoireColor),
                eq(repertoires.name, repertoireName)
              ))
              .get();

            if (!repertoire) {
              const repertoireId = crypto.randomUUID();
              await tx.insert(repertoires).values({
                id: repertoireId,
                userId: options.userId,
                name: repertoireName,
                color: repertoireColor,
                description: `Auto-detected from ${openingMatch.name} games`,
                createdAt: new Date(),
                updatedAt: new Date(),
              });
              repertoire = { id: repertoireId, userId: options.userId, name: repertoireName, color: repertoireColor, description: `Auto-detected from ${openingMatch.name} games`, createdAt: new Date(), updatedAt: new Date() };
            }

            // Check if line exists
            const movesString = openingMatch.moves.join(" ");
            let line = await tx
              .select()
              .from(repertoireLines)
              .where(and(
                eq(repertoireLines.repertoireId, repertoire!.id),
                eq(repertoireLines.moves, movesString)
              ))
              .get();

            if (!line) {
              await tx.insert(repertoireLines).values({
                id: crypto.randomUUID(),
                repertoireId: repertoire!.id,
                userId: options.userId,
                name: openingMatch.name,
                moves: movesString,
                fenStart: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
                eco: openingMatch.eco,
                openingName: openingMatch.name,
                notes: "",
                attempts: 0,
                studiedMoves: 0,
                correctMoves: 0,
                createdAt: new Date(),
                updatedAt: new Date(),
              });
            }
          }
        } catch (repertoireError) {
          // Silently fail repertoire updates - don't break game import
          console.warn("Failed to update repertoire:", repertoireError);
        }

        return row;
      });

      if (inserted) {
        outcome.imported += 1;
        outcome.gameIds.push(inserted.id);
      } else {
        outcome.duplicates += 1;
      }
    } catch (error) {
      outcome.failed += 1;
      const message = error instanceof Error ? error.message : "Database error";
      outcome.errors.push(`Game ${index + 1}: ${message}`);
    }
  }

  return outcome;
}

export async function rescanGamesForPuzzles(userId: string, limit = 25) {
  const unscanned = await db
    .select()
    .from(games)
    .where(and(eq(games.userId, userId), eq(games.puzzlesScanned, false)))
    .limit(limit);

  let generated = 0;
  let scanned = 0;

  for (const game of unscanned) {
    if (!game.playerColor || (game.playerColor !== "white" && game.playerColor !== "black")) {
      await db
        .update(games)
        .set({ puzzlesScanned: true })
        .where(eq(games.id, game.id));
      scanned += 1;
      continue;
    }
    let parsed: ParsedGame;
    try {
      parsed = parsePgnGame(game.pgn, { playerColor: game.playerColor });
    } catch {
      await db.update(games).set({ puzzlesScanned: true }).where(eq(games.id, game.id));
      scanned += 1;
      continue;
    }
    const stats = parsed.mateStats;
    if (stats) {
      for (const candidate of stats.puzzles) {
        await db
          .insert(puzzles)
          .values({
            id: crypto.randomUUID(),
            userId,
            gameId: game.id,
            ply: candidate.ply,
            fen: candidate.fen,
            solutions: JSON.stringify(candidate.solutionsUci),
            solutionSan: candidate.solutionSan,
            playedMove: candidate.playedMove,
            sideToMove: game.playerColor,
            theme: "mate-in-one",
            difficulty: "beginner",
          })
          .onConflictDoNothing();
        generated += 1;
      }
      await db
        .update(games)
        .set({
          missedMates: stats.missed,
          mateChances: stats.chances,
          puzzlesScanned: true,
        })
        .where(eq(games.id, game.id));
    } else {
      await db.update(games).set({ puzzlesScanned: true }).where(eq(games.id, game.id));
    }
    scanned += 1;
  }

  return { scanned, generated };
}
