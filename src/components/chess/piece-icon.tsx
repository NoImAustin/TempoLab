"use client";

import type { CSSProperties } from "react";
import { pieceCell, pieceSheetUrl, type PieceSetId } from "@/lib/game-settings";
import { cn } from "@/lib/utils";
import { PieceSvg } from "./piece-svg";

export function PieceIcon({
  color,
  type,
  pieceSet = "flat",
  className,
  style,
}: {
  color: "w" | "b";
  type: string;
  pieceSet?: PieceSetId;
  className?: string;
  style?: CSSProperties;
}) {
  if (pieceSet === "classic") {
    // Sliced from the user's own sheet (public/pieces/classic/<color><type>.png).
    // The sheet has no queen, so queens use the matching cartoon SVG.
    if (type.toLowerCase() === "q") {
      return <PieceSvg color={color} type={type} className={className} />;
    }
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/pieces/classic/${color}${type.toLowerCase()}.png`}
        alt=""
        draggable={false}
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
