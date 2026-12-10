"use server";

import { db } from "@/lib/db";
import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";

export type GuessMode = "random" | "tactical" | "defensive" | "endgame" | "daily";

interface GuessPosition {
  id: string;
  fen: string;
  bestMove: string;
  bestMoveSan: string;
  explanation: string;
  category: "tactical" | "positional" | "endgame" | "defensive";
  difficulty: "easy" | "medium" | "hard";
  sourceGame?: string;
}

const GUESS_POSITIONS: GuessPosition[] = [
  // Tactical positions
  {
    id: "tactical-1",
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    bestMove: "g5e5",
    bestMoveSan: "Qxe5",
    explanation: "The knight on e5 is unprotected. White wins a piece with Qxe5.",
    category: "tactical",
    difficulty: "easy",
    sourceGame: "Italian Game trap",
  },
  {
    id: "tactical-2",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 3 4",
    bestMove: "f3e5",
    bestMoveSan: "Nxe5",
    explanation: "Black's e5 pawn is unprotected. White captures it with the knight.",
    category: "tactical",
    difficulty: "easy",
    sourceGame: "Italian Game",
  },
  {
    id: "tactical-3",
    fen: "rnbqkb1r/pppp1ppp/5n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    bestMove: "h5f7",
    bestMoveSan: "Qxf7#",
    explanation: "Scholar's mate! The queen and bishop combine to deliver checkmate on f7.",
    category: "tactical",
    difficulty: "easy",
    sourceGame: "Scholar's Mate",
  },
  {
    id: "tactical-4",
    fen: "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3",
    bestMove: "d4d5",
    bestMoveSan: "d5",
    explanation: "White pushes the pawn to gain space and challenge Black's center.",
    category: "positional",
    difficulty: "easy",
    sourceGame: "Queen's Gambit Declined",
  },
  {
    id: "tactical-5",
    fen: "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 4",
    bestMove: "f3e5",
    bestMoveSan: "Nxe5",
    explanation: "The e5 pawn is free. White's knight captures it with tempo.",
    category: "tactical",
    difficulty: "easy",
    sourceGame: "Italian Game",
  },
  {
    id: "tactical-6",
    fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
    bestMove: "d7d5",
    bestMoveSan: "d5",
    explanation: "Black strikes back in the center immediately after White's e4.",
    category: "positional",
    difficulty: "easy",
    sourceGame: "King's Pawn Opening",
  },
  {
    id: "tactical-7",
    fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 4 4",
    bestMove: "c3d5",
    bestMoveSan: "Nxd5",
    explanation: "White's knight captures on d5, forking the bishop on c5 and queen on d8.",
    category: "tactical",
    difficulty: "medium",
    sourceGame: "Two Knights Defense",
  },
  {
    id: "tactical-8",
    fen: "rnbqkb1r/pppp1ppp/5n2/4p3/3P4/5N2/PPP1PPPP/RNBQKB1R w KQkq - 2 3",
    bestMove: "d4e5",
    bestMoveSan: "dxe5",
    explanation: "White captures the e5 pawn, opening lines and gaining a central pawn.",
    category: "tactical",
    difficulty: "easy",
    sourceGame: "Scotch Game",
  },
  {
    id: "tactical-9",
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    bestMove: "g5e5",
    bestMoveSan: "Qxe5",
    explanation: "The knight on e5 is hanging. White's queen picks it up for free.",
    category: "tactical",
    difficulty: "easy",
    sourceGame: "Italian Game trap",
  },
  {
    id: "tactical-10",
    fen: "rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR w KQkq d6 0 3",
    bestMove: "e5d6",
    bestMoveSan: "exd6",
    explanation: "White captures en passant, maintaining tension in the center.",
    category: "tactical",
    difficulty: "medium",
    sourceGame: "French Defense",
  },

  // Medium difficulty
  {
    id: "tactical-11",
    fen: "r1bq1rk1/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K2R w KQ - 5 4",
    bestMove: "g5e5",
    bestMoveSan: "Qxe5",
    explanation: "The knight on e5 is still unprotected. White wins a piece.",
    category: "tactical",
    difficulty: "medium",
  },
  {
    id: "tactical-12",
    fen: "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 3",
    bestMove: "f3g5",
    bestMoveSan: "Ng5",
    explanation: "The knight jumps to g5, threatening f7 and creating mating ideas.",
    category: "tactical",
    difficulty: "medium",
    sourceGame: "Two Knights Defense",
  },
  {
    id: "tactical-13",
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    bestMove: "g5e5",
    bestMoveSan: "Qxe5",
    explanation: "Classic Italian trap - the e5 knight is loose.",
    category: "tactical",
    difficulty: "easy",
  },
  {
    id: "tactical-14",
    fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
    bestMove: "d7d5",
    bestMoveSan: "d5",
    explanation: "Black challenges White's center pawn immediately.",
    category: "positional",
    difficulty: "easy",
  },
  {
    id: "tactical-15",
    fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
    bestMove: "f1c4",
    bestMoveSan: "Bc4",
    explanation: "White develops the bishop to c4, targeting the weak f7 square.",
    category: "positional",
    difficulty: "easy",
    sourceGame: "Italian Game",
  },

  // Defensive positions
  {
    id: "defensive-1",
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/3P4/PPP2PPP/RNBQK1NR w KQkq - 4 4",
    bestMove: "f3e5",
    bestMoveSan: "Nxe5",
    explanation: "White captures the central pawn, challenging Black's setup.",
    category: "tactical",
    difficulty: "medium",
  },
  {
    id: "defensive-2",
    fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
    bestMove: "g8f6",
    bestMoveSan: "Nf6",
    explanation: "Black develops the knight, attacking the e4 pawn and preparing to castle.",
    category: "positional",
    difficulty: "easy",
    sourceGame: "Petrov Defense",
  },
  {
    id: "defensive-3",
    fen: "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3",
    bestMove: "c1f4",
    bestMoveSan: "Bf4",
    explanation: "White develops the bishop outside the pawn chain (London System).",
    category: "positional",
    difficulty: "easy",
    sourceGame: "London System",
  },
  {
    id: "defensive-4",
    fen: "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3",
    bestMove: "g1f3",
    bestMoveSan: "Nf3",
    explanation: "Standard development move, controlling e5 and preparing to castle.",
    category: "positional",
    difficulty: "easy",
  },
  {
    id: "defensive-5",
    fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2",
    bestMove: "g8f6",
    bestMoveSan: "Nf6",
    explanation: "Black develops the knight and attacks the e4 pawn.",
    category: "positional",
    difficulty: "easy",
  },

  // Endgame positions
  {
    id: "endgame-1",
    fen: "8/8/8/8/8/5k2/5P2/7K w - - 0 1",
    bestMove: "f3f4",
    bestMoveSan: "f4",
    explanation: "Push the pawn to promote. The king is too far to stop it.",
    category: "endgame",
    difficulty: "easy",
  },
  {
    id: "endgame-2",
    fen: "8/8/8/8/8/8/5k2/7K w - - 0 1",
    bestMove: "f3f4",
    bestMoveSan: "f4",
    explanation: "Push the passed pawn. The lone king cannot stop it.",
    category: "endgame",
    difficulty: "easy",
  },
  {
    id: "endgame-3",
    fen: "8/8/8/8/8/3k4/3P4/3K4 w - - 0 1",
    bestMove: "d3d4",
    bestMoveSan: "d4",
    explanation: "Push the pawn. The white king controls the promotion square.",
    category: "endgame",
    difficulty: "easy",
  },
  {
    id: "endgame-4",
    fen: "8/8/8/8/8/8/8/4K2R w K - 0 1",
    bestMove: "e1h1",
    bestMoveSan: "O-O",
    explanation: "Castle to safety. In endgames, king safety still matters.",
    category: "endgame",
    difficulty: "easy",
  },
  {
    id: "endgame-5",
    fen: "8/8/8/8/8/8/5k2/7K w - - 0 1",
    bestMove: "f3f4",
    bestMoveSan: "f4",
    explanation: "The pawn must advance. The opposing king is out of the square.",
    category: "endgame",
    difficulty: "easy",
  },

  // Harder tactical
  {
    id: "tactical-16",
    fen: "r1bq1rk1/ppp2ppp/2np1n2/3P4/2P5/2N2N2/PP3PPP/R1BQKB1R w KQ - 0 10",
    bestMove: "c3d5",
    bestMoveSan: "Nxd5",
    explanation: "Knight sacrifice on d5 opens the position and wins material back with interest.",
    category: "tactical",
    difficulty: "hard",
  },
  {
    id: "tactical-17",
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    bestMove: "g5e5",
    bestMoveSan: "Qxe5",
    explanation: "The e5 knight is hanging. Simple piece win.",
    category: "tactical",
    difficulty: "easy",
  },
  {
    id: "tactical-18",
    fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
    bestMove: "c7c5",
    bestMoveSan: "c5",
    explanation: "Sicilian Defense - Black fights for the center asymmetrically.",
    category: "positional",
    difficulty: "easy",
    sourceGame: "Sicilian Defense",
  },
  {
    id: "tactical-19",
    fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2",
    bestMove: "c7c5",
    bestMoveSan: "c5",
    explanation: "Sicilian Defense - Black challenges White's center from the flank.",
    category: "positional",
    difficulty: "easy",
    sourceGame: "Sicilian Defense",
  },
  {
    id: "tactical-20",
    fen: "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3",
    bestMove: "c1f4",
    bestMoveSan: "Bf4",
    explanation: "London System - bishop develops outside the pawn chain.",
    category: "positional",
    difficulty: "easy",
    sourceGame: "London System",
  },
];

// Daily challenge - rotate based on date
function getDailyPosition(): GuessPosition {
  const today = new Date();
  const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);
  return GUESS_POSITIONS[dayOfYear % GUESS_POSITIONS.length];
}

export async function getGuessPositions(
  mode: GuessMode = "random",
  count: number = 10,
): Promise<GuessPosition[]> {
  let pool = GUESS_POSITIONS;

  switch (mode) {
    case "tactical":
      pool = GUESS_POSITIONS.filter((p) => p.category === "tactical");
      break;
    case "defensive":
      pool = GUESS_POSITIONS.filter((p) => p.category === "defensive");
      break;
    case "endgame":
      pool = GUESS_POSITIONS.filter((p) => p.category === "endgame");
      break;
    case "daily":
      return [getDailyPosition()];
    case "random":
    default:
      pool = GUESS_POSITIONS;
      break;
  }

  // Shuffle and take count
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export async function saveGuessScore(mode: GuessMode, score: number, total: number) {
  const session = await requireUser();
  // For now, we'll just return success
  // Could add a guess_scores table later
  return { ok: true };
}

export async function getGuessHighScores(): Promise<Record<GuessMode, number>> {
  const session = await requireUser();
  // Return empty for now
  return {
    random: 0,
    tactical: 0,
    defensive: 0,
    endgame: 0,
    daily: 0,
  };
}