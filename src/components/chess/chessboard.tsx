"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { cn } from "@/lib/utils";
import { useGameSettings } from "@/lib/game-settings";
import { PieceIcon } from "./piece-icon";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const;
const PIECE_NAMES: Record<string, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

export type BoardMove = {
  from: Square;
  to: Square;
  promotion?: "q" | "r" | "b" | "n";
};

type Premovermove = { from: Square; to: Square; colorChar: "w" | "b" };

export function Chessboard({
  fen,
  orientation = "white",
  interactive = false,
  allowBothSides = false,
  onMove,
  onSquareClick,
  lastMove = null,
  highlightSquares = [],
  hintSquares = [],
  checkSquare = null,
  coordinates = true,
  frame = true,
  className,
  ariaLabel = "Chess board",
}: {
  fen: string;
  orientation?: "white" | "black";
  interactive?: boolean;
  /**
   * Both-sides entry boards (repertoire builder, manual game entry): either
   * colour may be moved when it is their turn. Without this, only the
   * orientation colour can move and the opponent's replies can only be
   * premoved — which breaks line building after the first move.
   */
  allowBothSides?: boolean;
  onMove?: (move: BoardMove) => void;
  onSquareClick?: (square: string) => void;
  lastMove?: { from: string; to: string } | null;
  highlightSquares?: string[];
  hintSquares?: string[];
  checkSquare?: string | null;
  coordinates?: boolean;
  frame?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const { premoves: premovesEnabled, pieceSet } = useGameSettings();
  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);
  const board = useMemo(() => chess.board(), [chess]);
  const flipped = orientation === "black";
  const userColorChar: "w" | "b" = flipped ? "b" : "w";
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [premove, setPremove] = useState<Premovermove | null>(null);
  const [drag, setDrag] = useState<{
    from: Square;
    type: string;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const [dragTargets, setDragTargets] = useState<string[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    setSelected(null);
    setPromotion(null);
    setDragTargets([]);
  }, [fen]);

  const legalTargets = useMemo(() => {
    const map = new Map<string, { promotions: string[] }>();
    if (!selected || !interactive) return map;
    try {
      const position = new Chess(fen);
      const moves = position.moves({ square: selected, verbose: true });
      for (const move of moves) {
        const existing = map.get(move.to);
        if (existing) {
          if (move.promotion) existing.promotions.push(move.promotion);
        } else {
          map.set(move.to, { promotions: move.promotion ? [move.promotion] : [] });
        }
      }
    } catch {
      return map;
    }
    return map;
  }, [fen, selected, interactive]);

  const checkedKingSquare = useMemo(() => {
    if (!chess.isCheck()) return null;
    const turn = chess.turn();
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const piece = board[row][col];
        if (piece?.type === "k" && piece.color === turn) {
          return `${FILES[col]}${8 - row}`;
        }
      }
    }
    return null;
  }, [board, chess]);

  function emitMove(from: Square, to: Square, choice?: "q" | "r" | "b" | "n") {
    onMove?.({ from, to, promotion: choice });
    setSelected(null);
  }

  // Fire a stored premove as soon as it becomes that side's turn.
  useEffect(() => {
    if (!premove || !interactive) return;
    const c = new Chess(fen);
    if (c.turn() !== premove.colorChar) return;
    const move = premove;
    setPremove(null);
    const piece = c.get(move.from);
    const promo =
      piece?.type === "p" && (move.to[1] === "8" || move.to[1] === "1") ? ("q" as const) : undefined;
    onMove?.({ from: move.from, to: move.to, promotion: promo });
  }, [fen, premove, interactive, onMove]);

  function squareFromPoint(clientX: number, clientY: number): Square | null {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;
    if (relX < 0 || relX >= 1 || relY < 0 || relY >= 1) return null;
    const displayCol = Math.floor(relX * 8);
    const displayRow = Math.floor(relY * 8);
    const col = flipped ? 7 - displayCol : displayCol;
    const row = flipped ? 7 - displayRow : displayRow;
    return `${FILES[col]}${RANKS[row]}` as Square;
  }

  function attemptMoveOrPremove(from: Square, to: Square) {
    const c = new Chess(fen);
    if (allowBothSides && c.get(from)?.color !== c.turn()) return;
    if (c.turn() === userColorChar || allowBothSides) {
      const targets = c.moves({ square: from, verbose: true });
      const target = targets.find((m) => m.to === to);
      if (!target) return;
      if (target.promotion) {
        setPromotion({ from, to });
        return;
      }
      emitMove(from, to);
    } else if (premovesEnabled) {
      setPremove({ from, to, colorChar: userColorChar });
      setSelected(null);
    }
  }

  function handleSquareClick(square: Square) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (!interactive) return;

    // Call onSquareClick if provided (for position memory mode etc.)
    onSquareClick?.(square);

    // Cancel a stored premove by clicking its origin again; any other click replaces it.
    if (premove) {
      if (square === premove.from) {
        setPremove(null);
        setSelected(null);
        return;
      }
      if (square !== premove.to) setPremove(null);
    }

    if (selected === square) {
      setSelected(null);
      return;
    }

    // Premove selection: own piece selected while opponent is to move, click a target.
    if (selected && !allowBothSides && chess.turn() !== userColorChar && premovesEnabled) {
      setPremove({ from: selected, to: square, colorChar: userColorChar });
      setSelected(null);
      return;
    }

    if (selected && legalTargets.has(square)) {
      const target = legalTargets.get(square);
      if (target && target.promotions.length > 0) {
        setPromotion({ from: selected, to: square });
        return;
      }
      emitMove(selected, square);
      return;
    }
    const piece = chess.get(square);
    if (allowBothSides) {
      // Both-sides entry: select whichever piece is to move.
      setSelected(piece && piece.color === chess.turn() ? square : null);
      return;
    }
    if (piece && piece.color === userColorChar) {
      // Own piece selected during opponent turn is a premove source (if enabled).
      if (piece.color === chess.turn() || premovesEnabled) {
        setSelected(square);
      }
    } else {
      setSelected(null);
    }
  }

  function legalTargetsFor(from: Square): string[] {
    try {
      if (allowBothSides || chess.turn() === userColorChar) {
        return new Chess(fen)
          .moves({ square: from, verbose: true })
          .map((m) => m.to);
      }
      // Premove: preview targets from the same position with the turn flipped.
      const parts = fen.split(" ");
      parts[1] = userColorChar;
      return new Chess(parts.join(" "))
        .moves({ square: from, verbose: true })
        .filter((m) => m.san !== undefined)
        .map((m) => m.to);
    } catch {
      return [];
    }
  }

  function handlePointerDown(e: React.PointerEvent, square: Square) {
    if (!interactive) return;
    const piece = chess.get(square);
    if (!piece) return;
    if (allowBothSides) {
      if (piece.color !== chess.turn()) return;
    } else {
      if (piece.color !== userColorChar) return;
      if (piece.color !== chess.turn() && !premovesEnabled) return;
    }
    setDragTargets(legalTargetsFor(square));
    setDrag({
      from: square,
      type: piece.type,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    });
  }

  useEffect(() => {
    if (!drag) return;
    const onMovePointer = (e: PointerEvent) => {
      setDrag((d) =>
        d
          ? {
              ...d,
              x: e.clientX,
              y: e.clientY,
              moved: d.moved || Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 6,
            }
          : d,
      );
    };
    const onUp = (e: PointerEvent) => {
      setDrag((d) => {
        if (!d) return null;
        if (d.moved) {
          const target = squareFromPoint(e.clientX, e.clientY);
          if (target && target !== d.from) {
            suppressClickRef.current = true;
            attemptMoveOrPremove(d.from, target);
          }
        }
        return null;
      });
      setDragTargets([]);
    };
    window.addEventListener("pointermove", onMovePointer);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMovePointer);
      window.removeEventListener("pointerup", onUp);
    };
    // attemptMoveOrPremove reads current fen/selection via closure at drag start; fen changes end drags via effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null]);

  const squares: React.ReactNode[] = [];
  for (let displayRow = 0; displayRow < 8; displayRow += 1) {
    for (let displayCol = 0; displayCol < 8; displayCol += 1) {
      const row = flipped ? 7 - displayRow : displayRow;
      const col = flipped ? 7 - displayCol : displayCol;
      const square = `${FILES[col]}${RANKS[row]}` as Square;
      const piece = board[row][col];
      const isLight = (row + col) % 2 === 0;
      const isSelected = selected === square;
      const isLast = lastMove?.from === square || lastMove?.to === square;
      const isTarget = legalTargets.has(square) || dragTargets.includes(square);
      const isCaptureTarget = isTarget && Boolean(piece);
      const isHint = hintSquares.includes(square);
      const isHighlighted = highlightSquares.includes(square);
      const isCheck = (checkSquare ?? checkedKingSquare) === square;
      const isPremoveFrom = premove?.from === square;
      const isPremoveTo = premove?.to === square;
      const isDraggingFrom = drag?.from === square && drag.moved;

      squares.push(
        <button
          key={square}
          type="button"
          tabIndex={interactive ? 0 : -1}
          aria-label={`${square}${piece ? `, ${piece.color === "w" ? "white" : "black"} ${PIECE_NAMES[piece.type]}` : ""}`}
          onClick={() => handleSquareClick(square)}
          onPointerDown={(e) => handlePointerDown(e, square)}
          className={cn(
            "relative flex touch-none items-center justify-center outline-none transition-[box-shadow] duration-75",
            interactive ? "cursor-pointer" : "cursor-default",
            interactive && "focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/80",
          )}
          style={{ backgroundColor: isLight ? "#E6DDCB" : "#7B654C" }}
        >
          {isLast && (
            <span
              className="pointer-events-none absolute inset-0"
              style={{ boxShadow: "inset 0 0 0 100px rgba(201, 164, 92, 0.23)" }}
            />
          )}
          {isHighlighted && (
            <span
              className="pointer-events-none absolute inset-0"
              style={{ boxShadow: "inset 0 0 0 100px rgba(228, 197, 127, 0.22)" }}
            />
          )}
          {isSelected && (
            <span
              className="pointer-events-none absolute inset-0"
              style={{ boxShadow: "inset 0 0 0 3px rgba(228, 197, 127, 0.95)" }}
            />
          )}
          {(isPremoveFrom || isPremoveTo) && (
            <span className="pointer-events-none absolute inset-[3px] rounded-[3px] border-2 border-dashed border-orange-400/90 bg-orange-400/15" />
          )}
          {isCheck && (
            <span
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle, rgba(210,124,124,0.82) 0%, rgba(210,124,124,0.35) 48%, transparent 72%)",
              }}
            />
          )}
          {isHint && (
            <span className="pointer-events-none absolute inset-[3px] rounded-[3px] border-2 border-dashed border-gold-bright/80" />
          )}

          {isTarget && !isCaptureTarget && (
            <span className="pointer-events-none absolute z-10 h-[20%] w-[20%] rounded-full bg-[#1D1A12]/40 shadow-[0_1px_1px_rgba(255,255,255,0.15)]" />
          )}
          {isCaptureTarget && (
            <span className="pointer-events-none absolute z-10 inset-[7%] rounded-full border-[3px] border-[#1D1A12]/30" />
          )}

          {piece && (
            <span
              className={cn(
                "pointer-events-none relative z-[5] flex w-full items-center justify-center",
                isDraggingFrom && "opacity-30",
              )}
            >
              <PieceIcon color={piece.color} type={piece.type} pieceSet={pieceSet} />
            </span>
          )}

          {coordinates && displayRow === 7 && (
            <span
              className={cn(
                "pointer-events-none absolute bottom-[2px] right-[3px] text-[7px] font-semibold tabular-nums sm:text-[8px]",
                isLight ? "text-[#6B563D]/70" : "text-[#EFE5D2]/60",
              )}
            >
              {FILES[col]}
            </span>
          )}
          {coordinates && displayCol === 0 && (
            <span
              className={cn(
                "pointer-events-none absolute left-[3px] top-[2px] text-[7px] font-semibold tabular-nums sm:text-[8px]",
                isLight ? "text-[#6B563D]/70" : "text-[#EFE5D2]/60",
              )}
            >
              {RANKS[row]}
            </span>
          )}
        </button>,
      );
    }
  }

  const boardRect = boardRef.current?.getBoundingClientRect();
  const dragLeft = drag && boardRect ? drag.x - boardRect.left : 0;
  const dragTop = drag && boardRect ? drag.y - boardRect.top : 0;
  const squarePx = boardRect ? boardRect.width / 8 : 0;

  return (
    <div
      className={cn(
        "relative w-full",
        frame &&
          "rounded-2xl border border-white/10 bg-[#101114] p-2 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.04)_inset] sm:p-2.5",
        className,
      )}
    >
      <div
        ref={boardRef}
        role="group"
        aria-label={ariaLabel}
        className="relative aspect-square w-full select-none overflow-hidden rounded-[7px] [container-type:inline-size] [touch-action:none]"
      >
        <div className="grid h-full w-full grid-cols-8 grid-rows-8">{squares}</div>

        {drag?.moved && squarePx > 0 && (
          <div
            className="pointer-events-none absolute z-30 flex items-center justify-center"
            style={{
              left: dragLeft - squarePx / 2,
              top: dragTop - squarePx / 2,
              width: squarePx,
              height: squarePx,
            }}
          >
            <PieceIcon
              color={chess.get(drag.from)?.color ?? userColorChar}
              type={drag.type}
              pieceSet={pieceSet}
              className="w-[92%]"
            />
          </div>
        )}

        {promotion && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-[1px]">
            <div className="rounded-xl border border-white/15 bg-surface p-3 shadow-soft">
              <p className="mb-2 text-center text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                Promote to
              </p>
              <div className="flex gap-1.5">
                {(["q", "r", "b", "n"] as const).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => {
                      const move = promotion;
                      setPromotion(null);
                      emitMove(move.from, move.to, choice);
                    }}
                    className="flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-raised transition hover:border-gold/50 hover:bg-gold/10"
                    aria-label={`Promote to ${PIECE_NAMES[choice]}`}
                  >
                    <PieceIcon color={chess.turn()} type={choice} pieceSet={pieceSet} className="w-10" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
