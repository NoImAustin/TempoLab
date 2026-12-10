"use client";

import { useState } from "react";
import { Loader2, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { analyzeFen, type EngineAnalysis } from "@/lib/scorecard/engine-client";

export function EngineAnalysisPanel({ fen, label = "Engine analysis" }: { fen: string; label?: string }) {
  const [analysis, setAnalysis] = useState<EngineAnalysis | null>(null);
  const [analyzedFen, setAnalyzedFen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = () => {
    setBusy(true);
    // Yield so the click registers before the synchronous search blocks the thread briefly.
    setTimeout(() => {
      try {
        setAnalysis(analyzeFen(fen, { lines: 3, maxDepth: 24, budgetMs: 700 }));
        setAnalyzedFen(fen);
      } finally {
        setBusy(false);
      }
    }, 30);
  };

  const best = analysis?.lines[0];
  const score = best?.score;
  const barPct =
    score === undefined
      ? 50
      : Math.abs(score) > 29000
        ? score > 0
          ? 100
          : 0
        : 50 + Math.max(-48, Math.min(48, score / 20));

  return (
    <div className="rounded-xl border border-line/80 bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[12px] font-semibold text-cream">
          <ScanSearch className="h-3.5 w-3.5 text-gold" /> {label}
        </p>
        {analysis && analyzedFen === fen && <Badge variant="outline">depth {analysis.depth}</Badge>}
      </div>

      {!analysis || analyzedFen !== fen ? (
        <div className="mt-3">
          <p className="text-[11px] leading-relaxed text-muted">
            Runs the built-in Scorecard engine on the current position. Mate scores and pawn scores are shown as the
            engine reports them — no invented accuracy.
          </p>
          <Button className="mt-3" size="sm" onClick={run} disabled={busy}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {busy ? "Analysing…" : "Analyse position"}
          </Button>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div>
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span>Eval (White →)</span>
              <span className="tabular-nums font-semibold text-cream">{best?.scoreText ?? "—"}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#25272C]">
              <div className="h-full rounded-full bg-gold transition-all duration-500" style={{ width: `${barPct}%` }} />
            </div>
          </div>
          <div className="space-y-1.5">
            {analysis.lines.map((line, i) => (
              <div key={i} className="flex items-baseline justify-between gap-3 rounded-lg border border-line/60 bg-[#0C0E11] px-3 py-2">
                <span className="min-w-0 truncate text-[11.5px] text-cream">{line.pv.join(" ") || line.san}</span>
                <span className="shrink-0 text-[10.5px] tabular-nums text-muted">{line.scoreText}</span>
              </div>
            ))}
            {analysis.lines.length === 0 && <p className="text-[11px] text-muted">No legal lines — terminal position.</p>}
          </div>
          <Button size="sm" variant="secondary" onClick={run} disabled={busy}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Re-analyse
          </Button>
        </div>
      )}
    </div>
  );
}
