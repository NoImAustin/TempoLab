"use client";

import { useState } from "react";
import { PlayVsEngine } from "./PlayVsEngine";
import { Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { START_FEN } from "@/lib/chess-utils";

export function SetupBoard() {
  const [fenInput, setFenInput] = useState(START_FEN);
  const [activeFen, setActiveFen] = useState(START_FEN);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    const trimmed = fenInput.trim();
    if (!trimmed) return;
    // Chessboard falls back to start position on bad FEN; validate with chess.js here.
    try {
      const { Chess } = require("chess.js");
      new Chess(trimmed);
      setActiveFen(trimmed);
      setError(null);
    } catch {
      setError("That FEN couldn't be loaded. Check the position string and try again.");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[260px] flex-1">
          <Input
            value={fenInput}
            onChange={(e) => setFenInput(e.target.value)}
            placeholder="Paste a FEN position…"
            aria-label="FEN position"
            className="font-mono text-[11px]"
          />
        </div>
        <Button size="sm" onClick={load}>
          Load position
        </Button>
      </div>
      {error && <p className="text-[11px] text-negative">{error}</p>}
      <PlayVsEngine key={activeFen} initialFen={activeFen} goal="editor — analyse any position" />
    </div>
  );
}
