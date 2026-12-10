"use client";

import { useEffect, useState } from "react";

export type PieceSetId = "classic" | "cartoon" | "flat" | "ink" | "marble" | "wood" | "neon";

export const PIECE_SETS: Array<{ id: PieceSetId; label: string; file: string }> = [
  { id: "classic", label: "Classic (your sheet)", file: "" },
  { id: "cartoon", label: "Cartoon", file: "" },
  { id: "flat", label: "Flat", file: "flat.png" },
  { id: "ink", label: "Ink", file: "ink.png" },
  { id: "marble", label: "Marble", file: "marble.png" },
  { id: "wood", label: "Wood", file: "wood.png" },
  { id: "neon", label: "Neon", file: "neon.png" },
];

export interface GameSettings {
  premoves: boolean;
  pieceSet: PieceSetId;
}

const DEFAULTS: GameSettings = { premoves: true, pieceSet: "classic" };
const STORAGE_KEY = "tempolab-game-settings";
const EVENT_NAME = "tempolab-game-settings-changed";

export function readGameSettings(): GameSettings {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      premoves: typeof parsed.premoves === "boolean" ? parsed.premoves : DEFAULTS.premoves,
      pieceSet: PIECE_SETS.some((s) => s.id === parsed.pieceSet)
        ? (parsed.pieceSet as PieceSetId)
        : DEFAULTS.pieceSet,
    };
  } catch {
    return DEFAULTS;
  }
}

export function writeGameSettings(next: GameSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable (private mode) — settings still apply in-memory via event
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: next }));
}

export function useGameSettings(): GameSettings {
  const [settings, setSettings] = useState<GameSettings>(DEFAULTS);

  useEffect(() => {
    setSettings(readGameSettings());
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<GameSettings>).detail;
      setSettings(detail ?? readGameSettings());
    };
    const onStorage = () => setSettings(readGameSettings());
    window.addEventListener(EVENT_NAME, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT_NAME, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return settings;
}

export function pieceSheetUrl(pieceSet: PieceSetId): string {
  const set = PIECE_SETS.find((s) => s.id === pieceSet) ?? PIECE_SETS[0];
  return `/pieces/${set.file}`;
}

/** Sprite cell index in the 12-wide sheet: white p,n,b,r,q,k = 0..5, black = 6..11. */
export function pieceCell(color: "w" | "b", type: string): number {
  const order = ["p", "n", "b", "r", "q", "k"];
  const idx = Math.max(0, order.indexOf(type.toLowerCase()));
  return (color === "w" ? 0 : 6) + idx;
}
