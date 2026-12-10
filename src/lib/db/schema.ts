import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const timestamp = (name: string) => integer(name, { mode: "timestamp" });

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at")
    .notNull()
    .$defaultFn(() => new Date()),
});

export const profiles = sqliteTable("profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  chesscomUsername: text("chesscom_username"),
  lichessUsername: text("lichess_username"),
  selfRating: integer("self_rating"),
  goals: text("goals").notNull().default("[]"),
  preferredFormats: text("preferred_formats").notNull().default("[]"),
  playsMostly: text("plays_mostly"),
  onboardingCompleted: integer("onboarding_completed", { mode: "boolean" })
    .notNull()
    .default(false),
  updatedAt: timestamp("updated_at")
    .notNull()
    .$defaultFn(() => new Date()),
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const connectedAccounts = sqliteTable(
  "connected_accounts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    platform: text("platform").notNull(),
    username: text("username").notNull(),
    status: text("status").notNull().default("connected"),
    lastSyncedAt: timestamp("last_synced_at"),
    lastSyncError: text("last_sync_error"),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("connected_platform_uq").on(t.userId, t.platform),
    index("connected_user_idx").on(t.userId),
  ],
);

export const games = sqliteTable(
  "games",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    source: text("source").notNull(),
    sourceGameId: text("source_game_id"),
    fingerprint: text("fingerprint"),
    playedAt: timestamp("played_at").notNull(),
    white: text("white").notNull(),
    black: text("black").notNull(),
    whiteRating: integer("white_rating"),
    blackRating: integer("black_rating"),
    playerColor: text("player_color"),
    result: text("result").notNull().default("unknown"),
    opponent: text("opponent"),
    opponentRating: integer("opponent_rating"),
    playerRating: integer("player_rating"),
    opening: text("opening"),
    openingVariation: text("opening_variation"),
    eco: text("eco"),
    timeControl: text("time_control"),
    timeFormat: text("time_format").notNull().default("unknown"),
    termination: text("termination"),
    event: text("event"),
    site: text("site"),
    url: text("url"),
    pgn: text("pgn").notNull(),
    moveCount: integer("move_count").notNull().default(0),
    accuracy: real("accuracy"),
    analysisStatus: text("analysis_status").notNull().default("none"),
    missedMates: integer("missed_mates").notNull().default(0),
    mateChances: integer("mate_chances").notNull().default(0),
    puzzlesScanned: integer("puzzles_scanned", { mode: "boolean" })
      .notNull()
      .default(false),
    notes: text("notes"),
    tags: text("tags").notNull().default("[]"),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: timestamp("updated_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("games_user_date_idx").on(t.userId, t.playedAt),
    index("games_user_result_idx").on(t.userId, t.result),
    index("games_user_source_idx").on(t.userId, t.source),
    index("games_user_opening_idx").on(t.userId, t.opening),
    uniqueIndex("games_user_fingerprint_uq").on(t.userId, t.fingerprint),
    uniqueIndex("games_user_sourcegame_uq").on(t.userId, t.source, t.sourceGameId),
  ],
);

export const imports = sqliteTable(
  "imports",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    source: text("source").notNull(),
    method: text("method").notNull(),
    status: text("status").notNull(),
    found: integer("found").notNull().default(0),
    imported: integer("imported").notNull().default(0),
    duplicates: integer("duplicates").notNull().default(0),
    failed: integer("failed").notNull().default(0),
    message: text("message"),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
    finishedAt: timestamp("finished_at"),
  },
  (t) => [index("imports_user_idx").on(t.userId, t.createdAt)],
);

export const moveNotes = sqliteTable(
  "move_notes",
  {
    id: text("id").primaryKey(),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ply: integer("ply").notNull(),
    san: text("san").notNull(),
    fenBefore: text("fen_before").notNull(),
    fenAfter: text("fen_after").notNull(),
    category: text("category").notNull().default("general"),
    content: text("content").notNull(),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: timestamp("updated_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("move_notes_game_idx").on(t.gameId), index("move_notes_user_idx").on(t.userId)],
);

export const gameAnalysis = sqliteTable(
  "game_analysis",
  {
    id: text("id").primaryKey(),
    gameId: text("game_id")
      .notNull()
      .unique()
      .references(() => games.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    engine: text("engine").notNull(),
    depth: integer("depth").notNull().default(0),
    status: text("status").notNull(),
    playerAccuracy: real("player_accuracy"),
    acpl: real("acpl"),
    classifications: text("classifications"),
    evalGraph: text("eval_graph"),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("game_analysis_user_idx").on(t.userId)],
);

export const repertoires = sqliteTable(
  "repertoires",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: timestamp("updated_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("repertoires_user_idx").on(t.userId)],
);

export const repertoireLines = sqliteTable(
  "repertoire_lines",
  {
    id: text("id").primaryKey(),
    repertoireId: text("repertoire_id")
      .notNull()
      .references(() => repertoires.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    moves: text("moves").notNull().default(""),
    fenStart: text("fen_start").notNull(),
    eco: text("eco"),
    openingName: text("opening_name"),
    notes: text("notes"),
    attempts: integer("attempts").notNull().default(0),
    studiedMoves: integer("studied_moves").notNull().default(0),
    correctMoves: integer("correct_moves").notNull().default(0),
    lastPracticedAt: timestamp("last_practiced_at"),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: timestamp("updated_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("repertoire_lines_repertoire_idx").on(t.repertoireId)],
);

export const repertoireAttempts = sqliteTable(
  "repertoire_attempts",
  {
    id: text("id").primaryKey(),
    lineId: text("line_id")
      .notNull()
      .references(() => repertoireLines.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    totalMoves: integer("total_moves").notNull(),
    correctMoves: integer("correct_moves").notNull(),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("repertoire_attempts_user_idx").on(t.userId, t.createdAt)],
);

export const puzzles = sqliteTable(
  "puzzles",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    ply: integer("ply").notNull(),
    fen: text("fen").notNull(),
    solutions: text("solutions").notNull(),
    solutionSan: text("solution_san").notNull(),
    playedMove: text("played_move").notNull(),
    sideToMove: text("side_to_move").notNull(),
    theme: text("theme").notNull().default("mate-in-one"),
    difficulty: text("difficulty").notNull().default("beginner"),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("puzzles_user_game_ply_uq").on(t.userId, t.gameId, t.ply),
    index("puzzles_user_idx").on(t.userId, t.createdAt),
  ],
);

export const puzzleAttempts = sqliteTable(
  "puzzle_attempts",
  {
    id: text("id").primaryKey(),
    puzzleId: text("puzzle_id")
      .notNull()
      .references(() => puzzles.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    durationMs: integer("duration_ms").notNull().default(0),
    movesPlayed: text("moves_played").notNull().default("[]"),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("puzzle_attempts_user_idx").on(t.userId, t.createdAt)],
);

export const trainingGoals = sqliteTable(
  "training_goals",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    metric: text("metric").notNull(),
    target: integer("target").notNull(),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
    completedAt: timestamp("completed_at"),
  },
  (t) => [index("training_goals_user_idx").on(t.userId)],
);

export const visionScores = sqliteTable(
  "vision_scores",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mode: text("mode", { enum: ["1min", "3min", "survival"] }).notNull(),
    score: integer("score").notNull(),
    createdAt: timestamp("created_at")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("vision_scores_user_mode_idx").on(t.userId, t.mode),
    index("vision_scores_user_created_idx").on(t.userId, t.createdAt),
  ],
);

export type VisionScore = typeof visionScores.$inferSelect;

export type User = typeof users.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Game = typeof games.$inferSelect;
export type MoveNote = typeof moveNotes.$inferSelect;
export type ImportRecord = typeof imports.$inferSelect;
export type ConnectedAccount = typeof connectedAccounts.$inferSelect;
export type Repertoire = typeof repertoires.$inferSelect;
export type RepertoireLine = typeof repertoireLines.$inferSelect;
export type Puzzle = typeof puzzles.$inferSelect;
export type PuzzleAttempt = typeof puzzleAttempts.$inferSelect;
export type TrainingGoal = typeof trainingGoals.$inferSelect;
