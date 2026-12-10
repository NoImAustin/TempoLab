import Link from "next/link";
import type { Metadata } from "next";
import { and, count, eq } from "drizzle-orm";
import {
  Database,
  Download,
  KeyRound,
  ShieldCheck,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { db } from "@/lib/db";
import { games } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth";
import { safeJsonArray } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  AccountSettingsForm,
  DeleteAccountForm,
  GameSettingsForm,
  PasswordSettingsForm,
  SampleDataManager,
} from "@/components/settings/settings-forms";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user, profile } = await requireUser();
  const profileDefaults = profile ?? {
    chesscomUsername: null,
    lichessUsername: null,
    selfRating: null,
    goals: "[]",
    preferredFormats: "[]",
  };
  const sampleRow = await db
    .select({ value: count() })
    .from(games)
    .where(and(eq(games.userId, user.id), eq(games.source, "sample")))
    .get();
  const sampleCount = sampleRow?.value ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your profile, password, sample data, exports and account deletion."
        actions={<Badge variant="outline">Local-first build</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardHeader
              eyebrow="Profile"
              title="Account & identity"
              description="Your display name and usernames are used to recognise your games in imported PGN headers."
              action={<UserRound className="h-4 w-4 text-muted/80" />}
            />
            <div className="p-5 pt-4">
              <AccountSettingsForm
                defaults={{
                  name: user.name,
                  email: user.email,
                  chesscomUsername: profileDefaults.chesscomUsername ?? "",
                  lichessUsername: profileDefaults.lichessUsername ?? "",
                  selfRating: profileDefaults.selfRating ? String(profileDefaults.selfRating) : "",
                  goals: safeJsonArray(profileDefaults.goals).join(", "),
                }}
              />
            </div>
          </Card>

          <Card>
            <CardHeader
              eyebrow="Game"
              title="Board & premoves"
              description="Premoves and piece style apply to every board and puzzle, and take effect immediately."
            />
            <div className="p-5 pt-4">
              <GameSettingsForm />
            </div>
          </Card>

          <Card>
            <CardHeader
              eyebrow="Security"
              title="Password"
              description="Passwords are hashed with bcrypt. Sessions are stored as hashed tokens in httpOnly cookies."
              action={<KeyRound className="h-4 w-4 text-muted/80" />}
            />
            <div className="p-5 pt-4">
              <PasswordSettingsForm />
            </div>
          </Card>

          <Card className="border-negative/20">
            <CardHeader
              eyebrow="Danger zone"
              title="Delete account"
              description="This removes every game, note, repertoire, puzzle, goal and session belonging to your account."
              action={<TriangleAlert className="h-4 w-4 text-negative/70" />}
            />
            <div className="p-5 pt-4">
              <DeleteAccountForm email={user.email} />
            </div>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader
              title="Export your data"
              description="Take your games with you at any time."
              action={<Download className="h-4 w-4 text-muted/80" />}
            />
            <div className="space-y-2 p-5 pt-4">
              <a
                href="/api/export/pgn"
                className={buttonVariants({ variant: "secondary", size: "sm", className: "w-full" })}
              >
                <Download className="h-3.5 w-3.5" /> Download all games as PGN
              </a>
              <a
                href="/api/export/json"
                className={buttonVariants({ variant: "secondary", size: "sm", className: "w-full" })}
              >
                <Download className="h-3.5 w-3.5" /> Download journal as JSON
              </a>
              <p className="pt-1 text-[10px] leading-relaxed text-muted/70">
                PGN export preserves the original game text. JSON export includes the journal fields
                and your notes. Repertoires and puzzles are not included in these exports yet.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Sample data"
              description="The optional historical dataset is always labelled."
            />
            <div className="p-5 pt-4">
              <SampleDataManager sampleCount={sampleCount} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Data & privacy"
              description="How this build stores your information."
              action={<ShieldCheck className="h-4 w-4 text-gold/70" />}
            />
            <div className="space-y-2.5 p-5 pt-4 text-[10.5px] leading-relaxed text-muted">
              <p className="flex gap-2">
                <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold/70" />
                Games are stored in a SQLite database inside the application&apos;s{" "}
                <code className="rounded bg-white/[0.04] px-1">data</code> directory. This is a
                local-first build; serverless deployment requires a hosted database such as Postgres.
              </p>
              <p>
                Authentication uses a signed session cookie with a hashed token stored server-side.
                Data is scoped by user ID on every query. No third-party analytics are loaded.
              </p>
              <p>
                Chess.com and Lichess access uses only their public APIs. No platform passwords or
                OAuth tokens are stored.
              </p>
              <p className="text-muted/80">
                Backup: copy the SQLite file while the server is stopped. Deleting sample data never
                affects imported games.
              </p>
            </div>
          </Card>

          <div className="rounded-xl border border-line/70 bg-[#0C0E11] p-4">
            <p className="text-[10.5px] font-medium text-cream">Connected accounts</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted/70">
              Manage platform links and manual sync from the Connected Accounts page.
            </p>
            <Link
              href="/accounts"
              className="mt-2 inline-flex text-[10.5px] font-medium text-gold hover:underline"
            >
              Open connected accounts →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
