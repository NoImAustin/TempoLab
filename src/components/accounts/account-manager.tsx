"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  Loader2,
  RefreshCw,
  Unlink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select } from "@/components/ui/field";
import { cn, timeAgo } from "@/lib/utils";
import {
  connectAccountAction,
  disconnectAccountAction,
  syncAccountAction,
  type ImportResultState,
} from "@/server/actions/sync-actions";

type Account = {
  id: string;
  platform: string;
  username: string;
  status: string;
  lastSyncedAt: number | null;
  lastSyncError: string | null;
};

const PLATFORM_META: Record<string, { name: string; note: string; placeholder: string }> = {
  chesscom: {
    name: "Chess.com",
    note: "Public monthly archives. No password required.",
    placeholder: "Chess.com username",
  },
  lichess: {
    name: "Lichess",
    note: "Public game export. No password required.",
    placeholder: "Lichess username",
  },
};

export function ConnectAccountForm({ platform }: { platform: "chesscom" | "lichess" }) {
  const router = useRouter();
  const meta = PLATFORM_META[platform];
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function connect() {
    setMessage(null);
    startTransition(async () => {
      const result = await connectAccountAction({ platform, username });
      if (result.ok) {
        setMessage({ ok: true, text: result.message ?? "Account connected." });
        setUsername("");
        router.refresh();
      } else {
        setMessage({ ok: false, text: result.error ?? "Could not connect that account." });
      }
    });
  }

  return (
    <div className="rounded-xl border border-line/80 bg-surface p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-cream">{meta.name}</p>
        <Badge variant="outline">Public API</Badge>
      </div>
      <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{meta.note}</p>
      <div className="mt-3">
        <Field label="Username" htmlFor={`connect-${platform}`}>
          <Input
            id={`connect-${platform}`}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder={meta.placeholder}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                if (username.trim()) connect();
              }
            }}
          />
        </Field>
      </div>
      <Button
        className="mt-3 w-full"
        size="sm"
        variant="secondary"
        disabled={pending || username.trim().length < 2}
        onClick={connect}
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
        {pending ? "Validating…" : `Connect ${meta.name}`}
      </Button>
      {message && (
        <p
          className={cn(
            "mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed",
            message.ok ? "text-positive" : "text-negative",
          )}
        >
          {message.ok ? (
            <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
          )}
          {message.text}
        </p>
      )}
    </div>
  );
}

export function AccountCard({ account }: { account: Account }) {
  const router = useRouter();
  const meta = PLATFORM_META[account.platform] ?? {
    name: account.platform,
    note: "",
    placeholder: "",
  };
  const [months, setMonths] = useState("3");
  const [maxGames, setMaxGames] = useState("100");
  const [result, setResult] = useState<ImportResultState | null>(null);
  const [pending, startTransition] = useTransition();
  const [disconnectPending, startDisconnect] = useTransition();

  function sync() {
    setResult(null);
    startTransition(async () => {
      const outcome = await syncAccountAction({
        accountId: account.id,
        months: Number(months),
        maxGames: Number(maxGames),
      });
      setResult(outcome);
      router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-line/80 bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[13px] font-semibold text-cream">{meta.name}</p>
            <Badge variant={account.status === "error" ? "negative" : account.status === "connected" ? "positive" : "neutral"}>
              {account.status}
            </Badge>
          </div>
          <p className="mt-0.5 text-[11px] text-muted">@{account.username}</p>
          <p className="mt-1 text-[10px] text-muted/80">
            {account.lastSyncedAt
              ? `Last synced ${timeAgo(account.lastSyncedAt)}`
              : "Never synced from this app"}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          disabled={disconnectPending}
          onClick={() => {
            if (!window.confirm(`Disconnect ${meta.name} @${account.username}? Imported games stay in your journal.`)) {
              return;
            }
            startDisconnect(async () => {
              await disconnectAccountAction(account.id);
              router.refresh();
            });
          }}
        >
          {disconnectPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Unlink className="h-3.5 w-3.5" />}
          Disconnect
        </Button>
      </div>

      {account.lastSyncError && (
        <p className="mt-2 rounded-md border border-negative/20 bg-negative/[0.05] px-2.5 py-1.5 text-[10px] leading-relaxed text-negative">
          {account.lastSyncError}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-end gap-2">
        {account.platform === "chesscom" ? (
          <Field label="Archives" htmlFor={`months-${account.id}`} className="w-[140px]">
            <Select id={`months-${account.id}`} value={months} onChange={(event) => setMonths(event.target.value)}>
              <option value="1">Last month</option>
              <option value="3">Last 3 months</option>
              <option value="6">Last 6 months</option>
              <option value="12">Last 12 months</option>
            </Select>
          </Field>
        ) : (
          <Field label="Most recent games" htmlFor={`max-${account.id}`} className="w-[150px]">
            <Select id={`max-${account.id}`} value={maxGames} onChange={(event) => setMaxGames(event.target.value)}>
              <option value="50">50 games</option>
              <option value="100">100 games</option>
              <option value="200">200 games</option>
              <option value="300">300 games</option>
            </Select>
          </Field>
        )}
        <Button size="sm" onClick={sync} disabled={pending}>
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          {pending ? "Syncing…" : "Sync now"}
        </Button>
      </div>

      {pending && (
        <p className="mt-2 text-[10px] text-muted">
          Downloading public games and checking every one for duplicates. Larger ranges take longer.
        </p>
      )}

      {result && (
        <div
          className={cn(
            "mt-2 rounded-md border px-2.5 py-2 text-[10.5px]",
            result.ok
              ? "border-positive/25 bg-positive/[0.05] text-positive"
              : "border-negative/25 bg-negative/[0.05] text-negative",
          )}
        >
          {result.message}
          {result.imported !== undefined && (
            <p className="mt-0.5 text-muted">
              Found {result.found ?? 0} · new {result.imported ?? 0} · duplicates{" "}
              {result.duplicates ?? 0} · failed {result.failed ?? 0}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
