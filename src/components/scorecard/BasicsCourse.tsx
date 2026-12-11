"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { Chess, type Square } from "chess.js";
import { ChevronRight, CheckCircle, XCircle, ArrowRight, RotateCcw, Target, HelpCircle } from "lucide-react";
import { Chessboard } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const;

type PieceKey = "pawn" | "rook" | "bishop" | "knight" | "queen" | "king";

interface Phase {
  id: string;
  title: string;
  instruction: string;
  fen: string;
  targetSquares: Square[];
  pieceSquare: Square;
  pieceColor: "w" | "b";
  isCapture?: boolean;
  capturedPieceSquare?: Square;
  capturedPieceType?: string;
  promotionChoices?: ("q" | "r" | "b" | "n")[];
  feedback?: {
    correct: string;
    incorrect: string;
  };
}

interface PieceLesson {
  key: PieceKey;
  name: string;
  symbol: string;
  color: "w" | "b";
  description: string;
  phases: Phase[];
}

const PIECE_LESSONS: PieceLesson[] = [
  {
    key: "pawn",
    name: "Pawn",
    symbol: "♙",
    color: "w",
    description: "Pawns move forward one square (two from the start), capture diagonally, and promote on the last rank.",
    phases: [
      {
        id: "pawn-1",
        title: "Two-Square Advance",
        instruction: "Move your pawn forward from its starting position — one or two squares!",
        fen: "4k3/8/8/8/8/8/3P4/4K3 w - - 0 1",
        pieceSquare: "d2",
        pieceColor: "w",
        targetSquares: ["d3", "d4"],
        feedback: {
          correct: "Great! Pawns can move two squares forward from their starting rank.",
          incorrect: "Pawns move straight forward. From the starting position, they can move one or two squares.",
        },
      },
      {
        id: "pawn-2",
        title: "Single Step Forward",
        instruction: "Now move the pawn one square forward.",
        fen: "4k3/8/8/8/3P4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["d5"],
        feedback: {
          correct: "Perfect! After the initial move, pawns move only one square forward.",
          incorrect: "Pawns move one square forward at a time (after their first move).",
        },
      },
      {
        id: "pawn-3",
        title: "Diagonal Capture",
        instruction: "Capture the black pawn diagonally!",
        fen: "4k3/8/8/4p3/3P4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["e5"],
        isCapture: true,
        capturedPieceSquare: "e5",
        capturedPieceType: "p",
        feedback: {
          correct: "Excellent! Pawns capture diagonally, not straight ahead.",
          incorrect: "Pawns capture diagonally. Click the black pawn on e5.",
        },
      },
      {
        id: "pawn-4",
        title: "Promotion!",
        instruction: "Advance the pawn to the last rank and promote it to a Queen!",
        fen: "4k3/3P4/8/8/8/8/8/4K3 w - - 0 1",
        pieceSquare: "d7",
        pieceColor: "w",
        targetSquares: ["d8"],
        promotionChoices: ["q", "r", "b", "n"],
        feedback: {
          correct: "Amazing! The pawn promotes. You chose a Queen — the most powerful piece.",
          incorrect: "Move the pawn to d8 to promote. Choose a Queen for maximum power!",
        },
      },
    ],
  },
  {
    key: "rook",
    name: "Rook",
    symbol: "♖",
    color: "w",
    description: "Rooks slide straight — along ranks and files — any distance until blocked.",
    phases: [
      {
        id: "rook-1",
        title: "Horizontal Movement",
        instruction: "Move the rook horizontally to the right edge!",
        fen: "4k3/8/8/8/3R4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["e4", "f4", "g4", "h4"],
        feedback: {
          correct: "Perfect! Rooks move any number of squares horizontally.",
          incorrect: "Rooks slide along ranks (rows). Try moving to e4, f4, g4, or h4.",
        },
      },
      {
        id: "rook-2",
        title: "Vertical Movement",
        instruction: "Now move the rook vertically to the top rank!",
        fen: "4k3/8/3R4/8/8/8/8/4K3 w - - 0 1",
        pieceSquare: "d6",
        pieceColor: "w",
        targetSquares: ["d7", "d8"],
        feedback: {
          correct: "Great! Rooks also move vertically along files.",
          incorrect: "Rooks move along files (columns) too. Try d7 or d8.",
        },
      },
      {
        id: "rook-3",
        title: "Capture",
        instruction: "Capture the black bishop!",
        fen: "4k3/8/8/3b4/3R4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["d5"],
        isCapture: true,
        capturedPieceSquare: "d5",
        capturedPieceType: "b",
        feedback: {
          correct: "Excellent! Rooks capture by landing on the enemy piece's square.",
          incorrect: "Rooks capture by moving onto the enemy piece's square. The bishop is on d5.",
        },
      },
    ],
  },
  {
    key: "bishop",
    name: "Bishop",
    symbol: "♗",
    color: "w",
    description: "Bishops slide diagonally any distance. A bishop never changes the color of its square.",
    phases: [
      {
        id: "bishop-1",
        title: "Diagonal Movement",
        instruction: "Move the bishop along the diagonal!",
        fen: "4k3/8/8/8/3B4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["c5", "b6", "a7", "e5", "f6", "g7", "h8", "c3", "b2", "a1", "e3", "f2", "g1"],
        feedback: {
          correct: "Perfect! Bishops move diagonally any distance.",
          incorrect: "Bishops move diagonally. Notice the bishop stays on light squares only.",
        },
      },
      {
        id: "bishop-2",
        title: "Long Diagonal",
        instruction: "Slide the bishop all the way to the corner!",
        fen: "4k3/8/8/8/3B4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["a7", "h8"],
        feedback: {
          correct: "Great! Bishops can travel the full length of a diagonal.",
          incorrect: "Try moving to a7 or h8 — the corners of the long diagonal.",
        },
      },
      {
        id: "bishop-3",
        title: "Capture",
        instruction: "Capture the black knight!",
        fen: "4k3/8/8/2n5/3B4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["c5"],
        isCapture: true,
        capturedPieceSquare: "c5",
        capturedPieceType: "n",
        feedback: {
          correct: "Excellent! Bishops capture diagonally.",
          incorrect: "The knight is on c5, diagonally from your bishop.",
        },
      },
    ],
  },
  {
    key: "knight",
    name: "Knight",
    symbol: "♘",
    color: "w",
    description: "Knights jump in an L: two squares one way, one square sideways. Nothing blocks them.",
    phases: [
      {
        id: "knight-1",
        title: "L-Shaped Jumps",
        instruction: "Move the knight to any highlighted square!",
        fen: "4k3/8/8/8/3N4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["c6", "e6", "f5", "f3", "e2", "c2", "b3", "b5"],
        feedback: {
          correct: "Perfect! Knights move in an L-shape: two squares one direction, one square perpendicular.",
          incorrect: "Knights jump in an L: two squares one way, one square sideways. They jump over pieces!",
        },
      },
      {
        id: "knight-2",
        title: "Capture",
        instruction: "Capture the black pawn!",
        fen: "4k3/8/4p3/8/3N4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["e6"],
        isCapture: true,
        capturedPieceSquare: "e6",
        capturedPieceType: "p",
        feedback: {
          correct: "Excellent! Knights capture by landing on the enemy piece.",
          incorrect: "The pawn is on e6 — an L-shaped jump from d4.",
        },
      },
      {
        id: "knight-3",
        title: "Jumping Over Pieces",
        instruction: "Jump over the pawns to capture the bishop!",
        fen: "4k3/8/8/5b2/3Npp2/2pP4/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["f5"],
        isCapture: true,
        capturedPieceSquare: "f5",
        capturedPieceType: "b",
        feedback: {
          correct: "Amazing! Knights are the only pieces that can jump over other pieces.",
          incorrect: "Knights jump over pieces. The bishop on f5 is reachable via an L-shape.",
        },
      },
    ],
  },
  {
    key: "queen",
    name: "Queen",
    symbol: "♕",
    color: "w",
    description: "The queen combines rook and bishop: straight or diagonal, any distance.",
    phases: [
      {
        id: "queen-1",
        title: "Rook-like Movement",
        instruction: "Move the queen horizontally like a rook!",
        fen: "4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["a4", "b4", "c4", "e4", "f4", "g4", "h4", "d1", "d2", "d3", "d5", "d6", "d7", "d8"],
        feedback: {
          correct: "Perfect! The queen moves like a rook — horizontally and vertically.",
          incorrect: "The queen moves like a rook. Try any square on the d-file or 4th rank.",
        },
      },
      {
        id: "queen-2",
        title: "Bishop-like Movement",
        instruction: "Now move the queen diagonally like a bishop!",
        fen: "4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["c5", "b6", "a7", "e5", "f6", "g7", "h8", "c3", "b2", "a1", "e3", "f2", "g1"],
        feedback: {
          correct: "Great! The queen also moves like a bishop — diagonally.",
          incorrect: "The queen moves diagonally too. Try the diagonal squares.",
        },
      },
      {
        id: "queen-3",
        title: "Capture",
        instruction: "Capture the black rook!",
        fen: "4k3/8/8/3r4/3Q4/8/8/4K3 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["d5"],
        isCapture: true,
        capturedPieceSquare: "d5",
        capturedPieceType: "r",
        feedback: {
          correct: "Excellent! The queen captures by landing on the enemy piece.",
          incorrect: "The rook is on d5, straight up the file from your queen.",
        },
      },
    ],
  },
  {
    key: "king",
    name: "King",
    symbol: "♔",
    color: "w",
    description: "The king moves one square in any direction. Checkmate means the king has no safe square.",
    phases: [
      {
        id: "king-1",
        title: "One Square Any Direction",
        instruction: "Move the king to any adjacent square!",
        fen: "4k3/8/8/8/3K4/8/8/8 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["c3", "d3", "e3", "c4", "e4", "c5", "d5", "e5"],
        feedback: {
          correct: "Perfect! The king moves one square in any direction.",
          incorrect: "The king moves one square in any direction — horizontally, vertically, or diagonally.",
        },
      },
      {
        id: "king-2",
        title: "Capture",
        instruction: "Capture the black pawn!",
        fen: "4k3/8/8/3p4/3K4/8/8/8 w - - 0 1",
        pieceSquare: "d4",
        pieceColor: "w",
        targetSquares: ["d5"],
        isCapture: true,
        capturedPieceSquare: "d5",
        capturedPieceType: "p",
        feedback: {
          correct: "Excellent! The king captures by moving onto the enemy piece.",
          incorrect: "The pawn is on d5, one square forward from your king.",
        },
      },
      {
        id: "king-3",
        title: "Checkmate!",
        instruction: "Your king on f6 supports the queen — move the queen to g7 for checkmate!",
        fen: "7k/7p/5KQ1/8/8/8/8/8 w - - 0 1",
        pieceSquare: "g6",
        pieceColor: "w",
        targetSquares: ["g7"],
        feedback: {
          correct: "Checkmate! Qg7# — the black king has no legal escape squares, and the queen is protected by your king.",
          incorrect: "Move the queen from g6 to g7. It is protected by the king on f6, so the black king cannot capture it and has no escape.",
        },
      },
    ],
  },
];

const PIECE_ORDER: PieceKey[] = ["pawn", "rook", "bishop", "knight", "queen", "king"];

export function BasicsCourse() {
  const [pieceIndex, setPieceIndex] = useState(0);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [completedPhases, setCompletedPhases] = useState<Set<string>>(new Set());
  const [completedPieces, setCompletedPieces] = useState<Set<PieceKey>>(new Set());
  const [showIntro, setShowIntro] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "correct" | "incorrect"; message: string } | null>(null);
  const [phaseCorrect, setPhaseCorrect] = useState(false);

  const currentPiece = PIECE_LESSONS.find((p) => p.key === PIECE_ORDER[pieceIndex])!;
  const currentPhase = currentPiece.phases[phaseIndex];
  const isLastPhase = phaseIndex === currentPiece.phases.length - 1;
  const isLastPiece = pieceIndex === PIECE_ORDER.length - 1;
  const totalPhases = PIECE_LESSONS.reduce((sum, p) => sum + p.phases.length, 0);
  const completedCount = completedPhases.size;
  const progress = totalPhases > 0 ? Math.round((completedCount / totalPhases) * 100) : 0;

  const phaseId = `${currentPiece.key}-${phaseIndex}`;

  const handleMove = useCallback((move: { from: Square; to: Square }) => {
    if (!currentPhase || phaseCorrect) return;
    // Must move the lesson piece itself.
    if (move.from !== currentPhase.pieceSquare) {
      setFeedback({ type: "incorrect", message: `Click the ${currentPiece.name.toLowerCase()} on ${currentPhase.pieceSquare} first, then a highlighted square.` });
      setTimeout(() => setFeedback(null), 2000);
      return;
    }
    const isCorrect = currentPhase.targetSquares.includes(move.to);
    const phaseKey = `${currentPiece.key}-${phaseIndex}`;

    if (isCorrect) {
      setFeedback({ type: "correct", message: currentPhase.feedback?.correct || "Correct!" });
      setCompletedPhases((prev) => new Set(prev).add(phaseKey));
      setPhaseCorrect(true);
    } else {
      setFeedback({ type: "incorrect", message: currentPhase.feedback?.incorrect || "Try again!" });
      setTimeout(() => setFeedback(null), 2500);
    }
  }, [currentPhase, currentPiece, phaseIndex, phaseCorrect]);

  const goNext = useCallback(() => {
    setFeedback(null);
    setPhaseCorrect(false);
    if (isLastPhase) {
      setCompletedPieces((prev) => new Set(prev).add(currentPiece.key));
      if (!isLastPiece) {
        setPieceIndex((i) => i + 1);
        setPhaseIndex(0);
      }
    } else {
      setPhaseIndex((i) => i + 1);
    }
  }, [isLastPhase, isLastPiece, currentPiece.key]);

  const fen = useMemo(() => currentPhase?.fen ?? currentPiece.phases[0].fen, [currentPhase, currentPiece]);

  const legalTargets = useMemo(() => {
    if (!currentPhase) return new Map();
    const map = new Map<string, { promotions: string[] }>();
    try {
      const position = new Chess(fen);
      const moves = position.moves({ square: currentPhase.pieceSquare, verbose: true });
      for (const move of moves) {
        if (currentPhase.targetSquares.includes(move.to)) {
          map.set(move.to, { promotions: move.promotion ? [move.promotion] : [] });
        }
      }
    } catch {
      return map;
    }
    return map;
  }, [fen, currentPhase]);

  const handlePhaseSelect = (pieceIdx: number, phaseIdx: number) => {
    if (completedPieces.has(PIECE_ORDER[pieceIdx]) || pieceIdx === pieceIndex) {
      setPieceIndex(pieceIdx);
      setPhaseIndex(phaseIdx);
      setPhaseCorrect(false);
      setFeedback(null);
    }
  };

  if (showIntro) {
    return (
      <div className="mx-auto max-w-[680px] space-y-6">
        <div className="rounded-2xl border border-gold/30 bg-gold/[0.05] p-8 text-center">
          <Target className="h-16 w-16 mx-auto text-gold mb-4" />
          <h1 className="font-display text-3xl font-semibold text-cream">Welcome to Learn Chess!</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-cream/80 max-w-[500px] mx-auto">
            Hi! Welcome to the Learn Chess section. Here, you&apos;ll learn how every chess piece moves, captures, and interacts with the board.
            We&apos;ll start with the pawn and work our way up to the king.
          </p>
          <div className="mt-6 space-y-2 text-left max-w-[400px] mx-auto text-[13px] text-muted">
            <p className="flex gap-2"><span className="text-gold">▸</span> 6 pieces, 19 interactive lessons</p>
            <p className="flex gap-2"><span className="text-gold">▸</span> Green highlights show legal moves</p>
            <p className="flex gap-2"><span className="text-gold">▸</span> Immediate feedback on every move</p>
            <p className="flex gap-2"><span className="text-gold">▸</span> Progress tracked automatically</p>
          </div>
        </div>
        <Button className="w-full" size="lg" onClick={() => setShowIntro(false)}>
          Start Learning
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="mx-auto w-full max-w-[680px]">
        <div className="relative">
          <Chessboard
            key={phaseId}
            fen={fen}
            orientation="white"
            interactive
            onMove={handleMove}
            highlightSquares={Array.from(legalTargets.keys())}
            hintSquares={currentPhase?.targetSquares ?? []}
            ariaLabel={`${currentPiece.name} — ${currentPhase?.title}`}
          />
          {feedback && (
            <div
              className={cn(
                "absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                feedback.type === "correct"
                  ? "bg-positive/90 text-white shadow-[0_0_20px_rgba(56,189,104,0.4)]"
                  : "bg-negative/90 text-white shadow-[0_0_20px_rgba(210,124,124,0.4)]",
              )}
            >
              {feedback.message}
            </div>
          )}
          {phaseCorrect && currentPiece.key === "king" && isLastPhase && (
            <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center">
              <p className="rounded-lg bg-gold px-4 py-2 font-display text-lg font-bold text-black shadow-soft">Checkmate! The king has no legal escape.</p>
            </div>
          )}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted">
          {currentPhase
            ? `Click the ${currentPiece.name.toLowerCase()} on ${currentPhase.pieceSquare}, then click a highlighted square`
            : ""}
        </p>
      </div>

      <div className="space-y-3">
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-3xl">{currentPiece.symbol}</span>
              <div>
                <p className="font-display text-xl font-semibold text-cream">{currentPiece.name}</p>
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Lesson {pieceIndex + 1} of 6</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-bold text-gold">{progress}%</p>
              <p className="text-[10px] text-muted">Complete</p>
            </div>
          </div>

          <div className="h-2 bg-raised rounded-full overflow-hidden">
            <div
              className="h-full bg-gold transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-3 text-[12px] leading-relaxed text-muted">{currentPiece.description}</p>

          {currentPhase && (
            <div className="mt-3 p-3 rounded-lg bg-raised border border-line/60">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted mb-1">Phase {phaseIndex + 1} of {currentPiece.phases.length}</p>
              <p className="font-medium text-cream">{currentPhase.title}</p>
              <p className="mt-1 text-[12px] text-muted">{currentPhase.instruction}</p>
            </div>
          )}

          {feedback && (
            <div
              className={cn(
                "mt-3 flex items-start gap-2 rounded-lg border p-3 text-[13px]",
                feedback.type === "correct"
                  ? "border-positive/40 bg-positive/10 text-cream"
                  : "border-negative/40 bg-negative/10 text-cream",
              )}
            >
              {feedback.type === "correct" ? (
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-negative" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {phaseCorrect && !(isLastPhase && isLastPiece) && (
            <Button className="mt-3 w-full" size="lg" onClick={goNext}>
              {isLastPhase ? "Next Piece" : "Next"}
              <ChevronRight className="h-4 w-4" />
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          {phaseCorrect && isLastPhase && isLastPiece && (
            <Button className="mt-3 w-full" size="lg" onClick={goNext}>
              Finish Course
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}

          <div className="mt-3 space-y-2">
            {PIECE_ORDER.map((pieceKey, pIdx) => {
              const piece = PIECE_LESSONS.find((p) => p.key === pieceKey)!;
              const isCompleted = completedPieces.has(pieceKey);
              const isCurrent = pIdx === pieceIndex;
              const isLocked = !isCompleted && pIdx > pieceIndex;
              return (
                <button
                  key={pieceKey}
                  type="button"
                  onClick={() => !isLocked && handlePhaseSelect(pIdx, 0)}
                  disabled={isLocked}
                  className={cn(
                    "w-full text-left p-3 rounded-lg border transition flex items-center gap-3",
                    isCurrent
                      ? "border-gold/40 bg-gold/[0.05] text-cream"
                      : isCompleted
                      ? "border-positive/30 bg-positive/[0.05] text-cream"
                      : isLocked
                      ? "border-line/30 bg-raised/50 text-muted/50"
                      : "border-line/60 bg-raised text-cream/70 hover:border-gold/30 hover:bg-gold/[0.02]",
                  )}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border text-lg font-semibold shrink-0"
                    style={{
                      borderColor: isCurrent
                        ? "rgba(201,164,92,0.4)"
                        : isCompleted
                        ? "rgba(56,189,104,0.3)"
                        : isLocked
                        ? "rgba(255,255,255,0.06)"
                        : "rgba(255,255,255,0.08)",
                      backgroundColor: isCurrent
                        ? "rgba(201,164,92,0.1)"
                        : isCompleted
                        ? "rgba(56,189,104,0.1)"
                        : isLocked
                        ? "transparent"
                        : "rgba(255,255,255,0.02)",
                    }}
                  >
                    {isCompleted ? (
                      <CheckCircle className="h-4 w-4 text-positive" />
                    ) : isLocked ? (
                      <HelpCircle className="h-4 w-4 text-muted" />
                    ) : (
                      piece.symbol
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{piece.name}</p>
                    <p className="text-[10px] text-muted">{piece.phases.length} phases</p>
                  </div>
                  {isCompleted && <CheckCircle className="h-5 w-5 text-positive shrink-0" />}
                  {isLocked && <HelpCircle className="h-5 w-5 text-muted shrink-0" />}
                </button>
              );
            })}
          </div>

          {isLastPiece && completedPieces.size === 6 && (
            <div className="mt-4 p-4 rounded-xl border border-gold/30 bg-gold/[0.03] text-center">
              <CheckCircle className="h-10 w-10 mx-auto text-gold mb-2" />
              <p className="font-display text-xl font-semibold text-cream">Course Complete!</p>
              <p className="mt-1 text-muted">You&apos;ve learned how all six pieces move. Ready for Tactics?</p>
              <Button className="mt-3" variant="outline" size="sm">
                Continue to Tactics
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}