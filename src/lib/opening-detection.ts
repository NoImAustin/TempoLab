import { Chess } from "chess.js";
import { BOOK } from "@/lib/scorecard/openings";

export interface OpeningMatch {
  name: string;
  eco: string | null;
  moves: string[];
  plyCount: number;
  isExact: boolean;
}

const OPENING_NAME_TO_ECO: Record<string, string> = {
  "Ruy Lopez": "C60",
  "Ruy Lopez, Berlin": "C67",
  "Italian Game": "C50",
  "Two Knights": "C57",
  "Scotch Game": "C45",
  "Petrov Defence": "C42",
  "King's Gambit": "C30",
  "Vienna Game": "C25",
  "Sicilian, Najdorf": "B90",
  "Sicilian, Dragon": "B70",
  "Sicilian, Alapin": "B22",
  "French Defence": "C00",
  "French, Advance": "C02",
  "Caro-Kann": "B10",
  "Caro-Kann, Advance": "B12",
  "Scandinavian": "B01",
  "Pirc Defence": "B07",
  "Alekhine's Defence": "B02",
  "Queen's Gambit Declined": "D30",
  "Queen's Gambit Accepted": "D20",
  "Slav Defence": "D10",
  "London System": "D02",
  "King's Indian": "E60",
  "Nimzo-Indian": "E20",
  "Queen's Indian": "E12",
  "Grünfeld": "D85",
  "Dutch Defence": "A80",
  "Benoni": "A60",
  "English Opening": "A10",
  "Réti Opening": "A04",
};

function normalizeMoveList(moves: string[]): string[] {
  return moves.filter((m) => m && m.trim().length > 0);
}

function movesMatch(gameMoves: string[], bookMoves: string[], maxPly: number): { match: boolean; ply: number; isExact: boolean } {
  const normalizedGame = normalizeMoveList(gameMoves);
  const normalizedBook = normalizeMoveList(bookMoves);
  
  let matchPly = 0;
  const minLen = Math.min(normalizedGame.length, normalizedBook.length, maxPly);
  
  for (let i = 0; i < minLen; i++) {
    if (normalizedGame[i] !== normalizedBook[i]) {
      break;
    }
    matchPly = i + 1;
  }
  
  const isExact = matchPly === normalizedBook.length && matchPly <= normalizedGame.length;
  return { match: matchPly > 0, ply: matchPly, isExact };
}

export function detectOpeningFromMoves(moves: string[]): OpeningMatch | null {
  const normalizedMoves = normalizeMoveList(moves);
  if (normalizedMoves.length === 0) return null;

  let bestMatch: OpeningMatch | null = null;
  let bestPly = 0;

  for (const [name, moveString] of BOOK) {
    const bookMoves = moveString.split(" ").filter(Boolean);
    const { match, ply, isExact } = movesMatch(normalizedMoves, bookMoves, 20);
    
    if (match && ply > bestPly) {
      bestPly = ply;
      bestMatch = {
        name,
        eco: OPENING_NAME_TO_ECO[name] ?? null,
        moves: normalizedMoves.slice(0, ply),
        plyCount: ply,
        isExact,
      };
    }
  }

  return bestMatch;
}

export function getOpeningFamily(opening: string | null): string {
  if (!opening) return "Unknown opening";
  // Return the first part before colon, dash, or comma
  return opening.split(":")[0]?.split(" - ")[0]?.split(",")[0]?.trim() || opening;
}

export function getOpeningVariation(opening: string | null): string | null {
  if (!opening) return null;
  const parts = opening.split(":")[1]?.split(" - ")[1]?.split(",")[1]?.trim();
  return parts || null;
}

export async function findOrCreateRepertoireForGame(
  userId: string,
  db: any,
  gameData: {
    playerColor: "white" | "black";
    moves: string[];
    opening: string | null;
    openingVariation: string | null;
    eco: string | null;
  }
) {
  const detectedOpening = detectOpeningFromMoves(db.moves);
  
  if (!detectedOpening) return null;

  // Determine which repertoire this belongs to
  // If player was White, this is their White repertoire
  // If player was Black, this is their Black repertoire
  const repertoireColor = gameData.playerColor;
  const repertoireName = `${detectedOpening.name} (${repertoireColor === "white" ? "White" : "Black"})`;

  // Find or create repertoire
  let repertoire = await db
    .select()
    .from(await import("@/lib/db/schema").then((m) => m.repertoires))
    .where((t: any) => t.userId === userId && t.color === repertoireColor && t.name === repertoireName)
    .get();

  if (!repertoire) {
    const { repertoires } = await import("@/lib/db/schema");
    await db.insert(repertoires).values({
      id: crypto.randomUUID(),
      userId,
      name: repertoireName,
      color: repertoireColor,
      description: `Auto-detected from ${detectedOpening.name} games`,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    repertoire = await db
      .select()
      .from(await import("@/lib/db/schema").then((m) => m.repertoires))
      .where((t: any) => t.userId === userId && t.color === repertoireColor && t.name === repertoireName)
      .get();
  }

  // Check if this line already exists
  const movesString = detectedOpening.moves.join(" ");
  const { repertoireLines } = await import("@/lib/db/schema");
  
  let line = await db
    .select()
    .from(repertoireLines)
    .where((t: any) => t.repertoireId === repertoire!.id && t.moves === movesString)
    .get();

  if (!line) {
    await db.insert(repertoireLines).values({
      id: crypto.randomUUID(),
      repertoireId: repertoire!.id,
      userId,
      name: detectedOpening.name,
      moves: movesString,
      fenStart: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      eco: detectedOpening.eco,
      openingName: detectedOpening.name,
      notes: "",
      attempts: 0,
      studiedMoves: 0,
      correctMoves: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  return repertoire;
}