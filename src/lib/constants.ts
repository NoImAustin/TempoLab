export const NOTE_CATEGORIES = [
  { value: "general", label: "General note" },
  { value: "tactical", label: "Tactical idea" },
  { value: "opening", label: "Opening knowledge" },
  { value: "positional", label: "Positional observation" },
  { value: "missed", label: "Missed opportunity" },
  { value: "calculation", label: "Calculation" },
  { value: "time", label: "Time management" },
  { value: "thought", label: "What I was thinking" },
] as const;

export const GOAL_OPTIONS = [
  "Reduce tactical oversights",
  "Improve endgame technique",
  "Build a reliable opening repertoire",
  "Manage the clock better",
  "Prepare for tournaments",
  "Understand my weaknesses",
];

export const PREFERRED_FORMAT_OPTIONS = ["bullet", "blitz", "rapid", "classical", "over-the-board"];

export const TRAINING_METRICS = [
  { value: "puzzles", label: "Puzzles attempted" },
  { value: "games", label: "Games added" },
  { value: "study", label: "Repertoire moves practised" },
] as const;

export const MAX_PGN_GAMES = 500;
