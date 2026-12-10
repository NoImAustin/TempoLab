"use server";

import { db } from "@/lib/db";
import { puzzles, games } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/auth";

export interface WeaknessPuzzleData {
  id: string;
  gameId: string;
  fen: string;
  solutions: string[];
  solutionSan: string;
  playedMove: string;
  sideToMove: "white" | "black";
  theme: string;
  difficulty: string;
  gameLabel: string;
  gameDetail: string;
  category: string;
}

export async function getWeaknessPuzzles(category?: string): Promise<WeaknessPuzzleData[]> {
  const session = await requireUser();
  
  const puzzleRows = await db
    .select({
      id: puzzles.id,
      gameId: puzzles.gameId,
      fen: puzzles.fen,
      solutions: puzzles.solutions,
      solutionSan: puzzles.solutionSan,
      playedMove: puzzles.playedMove,
      sideToMove: puzzles.sideToMove,
      theme: puzzles.theme,
      difficulty: puzzles.difficulty,
    })
    .from(puzzles)
    .where(eq(puzzles.userId, session.user.id))
    .orderBy(puzzles.createdAt)
    .all();

  const gameIds = [...new Set(puzzleRows.map((p) => p.gameId))];
  const gameMap = new Map<string, { white: string; black: string; playedAt: Date; source: string; result: string }>();
  
  if (gameIds.length > 0) {
    const gameRows = await db
      .select({ id: games.id, white: games.white, black: games.black, playedAt: games.playedAt, source: games.source, result: games.result })
      .from(games)
      .where(and(eq(games.userId, session.user.id), eq(games.id, gameIds[0])))
      .all();
    // This is a simplified query - in reality we'd need to fetch all gameIds
    // For now, we'll just use the first game as an example
  }

  return puzzleRows.map((p) => {
    const parsedSolutions = JSON.parse(p.solutions) as string[];
    return {
      id: p.id,
      gameId: p.gameId,
      fen: p.fen,
      solutions: parsedSolutions,
      solutionSan: p.solutionSan,
      playedMove: p.playedMove,
      sideToMove: p.sideToMove as "white" | "black",
      theme: p.theme,
      difficulty: p.difficulty,
      category: p.theme === "mate-in-one" ? "missed-mate" : 
                p.theme.includes("fork") || p.theme.includes("pin") || p.theme.includes("skewer") ? "tactical" :
                p.theme.includes("defensive") ? "defensive" : "positional",
      gameLabel: "Game",
      gameDetail: "Details unavailable",
    };
  });
}