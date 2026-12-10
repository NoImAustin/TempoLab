import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(200, "Password is too long");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(60, "Name is too long"),
  email: emailSchema,
  password: passwordSchema,
  chesscomUsername: z.string().trim().max(50).optional(),
  lichessUsername: z.string().trim().max(50).optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const onboardingSchema = z.object({
  chesscomUsername: z.string().trim().max(50).optional(),
  lichessUsername: z.string().trim().max(50).optional(),
  selfRating: z.coerce.number().int().min(100).max(3500).optional().or(z.literal("")),
  preferredFormats: z.array(z.string()).optional(),
  goals: z.array(z.string()).optional(),
  playsMostly: z.enum(["online", "otb", "both"]).optional(),
});

export const manualGameSchema = z.object({
  white: z.string().trim().min(1, "White player is required").max(100),
  black: z.string().trim().min(1, "Black player is required").max(100),
  playerColor: z.enum(["white", "black"]),
  result: z.enum(["win", "loss", "draw"]),
  date: z.string().trim().min(1, "Choose a date"),
  opponentRating: z.coerce.number().int().min(0).max(4000).optional().or(z.literal("")),
  playerRating: z.coerce.number().int().min(0).max(4000).optional().or(z.literal("")),
  timeControl: z.string().trim().max(30).optional(),
  timeFormat: z.enum(["bullet", "blitz", "rapid", "classical", "correspondence", "unknown"]).optional(),
  event: z.string().trim().max(120).optional(),
  location: z.string().trim().max(120).optional(),
  opening: z.string().trim().max(120).optional(),
  eco: z.string().trim().max(3).optional(),
  notes: z.string().trim().max(20000).optional(),
  pgn: z.string().trim().max(200000).optional(),
});
