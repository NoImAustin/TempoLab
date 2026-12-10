"use client";

import { useState, type CSSProperties } from "react";
import { pieceCell, pieceSheetUrl, type PieceSetId } from "@/lib/game-settings";
import { cn } from "@/lib/utils";
import { PieceSvg } from "./piece-svg";

const CHESSCOM_CDN =
  "https://images.chesscomfiles.com/chess-themes/pieces/classic/300";

export function PieceIcon({
  color,
  type,
  pieceSet = "classic",
  className,
  style,
}: {
  color: "w" | "b";
  type: string;
  pieceSet?: PieceSetId;
  className?: string;
  style?: CSSProperties;
}) {
  const [stage, setStage] = useState(0);
  const t = type.toLowerCase();

  if (pieceSet === "classic") {
    // Primary: Chess.com classic CDN (all 12 pieces, 300px).
    // Fallback 1: pieces sliced from the user's own sheet in public/pieces/classic/.
    // Fallback 2: cartoon SVG (also covers queen if both images fail).
    if (stage === 2) {
      return <PieceSvg color={color} type={type} className={className} />;
    }
    const src =
      stage === 0
        ? `${CHESSCOM_CDN}/${color}${t}.png`
        : `/pieces/classic/${color}${t}.png`;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        draggable={false}
        onError={() => setStage((s) => s + 1)}
        className={cn("block h-auto w-[92%] max-w-[94%] select-none object-contain", className)}
        style={style}
      />
    );
  }
  if (pieceSet === "cartoon") {
    return <PieceSvg color={color} type={type} className={className} />;
  }
  const cell = pieceCell(color, type);
  return (
    <span
      aria-hidden="true"
      className={cn("block aspect-square w-[88%] select-none", className)}
      style={{
        backgroundImage: `url(${pieceSheetUrl(pieceSet)})`,
        backgroundSize: "1200% 100%",
        backgroundPosition: `${(cell / 11) * 100}% 0%`,
        backgroundRepeat: "no-repeat",
        filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.35))",
        ...style,
      }}
    />
  );
}
