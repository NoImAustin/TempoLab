import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

/**
 * Database driver: libSQL (works locally with a file and remotely with Turso).
 * - Local dev: TURSO_DATABASE_URL unset -> file:data/tempolab.db (same DB as before)
 * - Production (Vercel): TURSO_DATABASE_URL=libsql://... + TURSO_AUTH_TOKEN set
 */
const localDbPath =
  process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "tempolab.db");

const url = process.env.TURSO_DATABASE_URL ?? `file:${localDbPath}`;

if (url.startsWith("file:")) {
  fs.mkdirSync(path.dirname(localDbPath), { recursive: true });
}

const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
