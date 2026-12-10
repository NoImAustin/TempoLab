export type ScorecardMode =
  | "lobby" | "learn" | "basics" | "mates" | "tactics" | "analyze"
  | "play" | "openings" | "guess" | "puzzles" | "endgame" | "vision" | "blind" | "setup" | "judge";

export const SCORECARD_MODES: Array<{ mode: ScorecardMode; label: string; tip: string; href: string }> = [
  { mode: "lobby", label: "Quick Game", tip: "Play a full game against the engine, with clocks.", href: "/play?mode=play" },
  { mode: "play", label: "Board", tip: "Play the engine, then review with evals.", href: "/play?mode=play" },
  { mode: "blind", label: "Blindfold", tip: "Play with pieces hidden to train calculation.", href: "/learn/blind" },
  { mode: "tactics", label: "Puzzles", tip: "Themed puzzles targeted at your detected weaknesses.", href: "/puzzles?theme=mate1" },
  { mode: "puzzles", label: "Your Slips", tip: "Your own missed mates from your imported games.", href: "/puzzles" },
  { mode: "mates", label: "Mates", tip: "Six classic checkmate patterns, one position each.", href: "/mates" },
  { mode: "learn", label: "Learn", tip: "Every skill, your progress, and what to do next.", href: "/learn" },
  { mode: "basics", label: "Basics", tip: "How each piece moves: collect the dots, then knight routes.", href: "/learn/basics" },
  { mode: "tactics", label: "Tactics", tip: "Interactive tactical patterns: forks, pins, skewers, discovered attacks, and mates.", href: "/learn/tactics" },
  { mode: "openings", label: "Openings", tip: "Drill named opening lines until they're automatic.", href: "/repertoire" },
  { mode: "endgame", label: "Endgames", tip: "Key endings to win or hold against the engine.", href: "/learn/endgame" },
  { mode: "vision", label: "Vision", tip: "Tap the named square: learn the board's coordinates.", href: "/learn/vision" },
  { mode: "guess", label: "Guess", tip: "Guess a master's move at each turn.", href: "/learn/guess" },
  { mode: "judge", label: "Judge It", tip: "Say who stands better, then see the engine verdict.", href: "/learn/judge" },
  { mode: "analyze", label: "Analysis", tip: "Any position: engine reads it and grades candidate moves.", href: "/play?mode=analyze" },
  { mode: "setup", label: "Editor", tip: "Paste any FEN or PGN and analyse the position.", href: "/play?mode=setup" },
];

export const SCORECARD_TAB_GROUPS: Array<{ label: string; modes: ScorecardMode[] }> = [
  { label: "Play", modes: ["lobby", "play", "blind"] },
  { label: "Puzzles", modes: ["tactics", "puzzles", "mates"] },
  { label: "Learn", modes: ["learn", "basics", "tactics", "openings", "endgame", "vision", "guess", "judge"] },
  { label: "Tools", modes: ["analyze", "setup"] },
];

export function isScorecardMode(value: string | null | undefined): value is ScorecardMode {
  return SCORECARD_MODES.some((m) => m.mode === value);
}

// Map a detected TempoLab weakness category to the puzzle theme(s) that train it.
export const WEAKNESS_THEME_HINTS: Record<string, string[]> = {
  tactics: ["mate1", "mate2", "fork", "material"],
  openings: ["mate1"],
  practical: ["mate1"],
  opponents: ["material", "fork"],
};

export const TACTIC_THEMES = ["mate1", "mate2", "fork", "material"] as const;
export type TacticTheme = (typeof TACTIC_THEMES)[number];
