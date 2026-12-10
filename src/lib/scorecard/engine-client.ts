// @ts-nocheck
import { Position, Searcher, scoreText, MATE } from "./engine";

export type EngineLine = { score: number; scoreText: string; san: string; pv: string[] };
export type EngineAnalysis = { lines: EngineLine[]; depth: number; nodes: number; done: boolean };

const searcher = new Searcher();

function pvToSans(pos, pvMoves) {
  const sp = pos.clone();
  const sans: string[] = [];
  let k = 0;
  for (const m of pvMoves) {
    const legal = sp.legal();
    if (!legal.includes(m)) break;
    sans.push(sp.san(m, legal));
    sp.make(m);
    k++;
  }
  while (k--) sp.unmake();
  return sans;
}

export function analyzeFen(fen: string, opts?: { lines?: number; maxDepth?: number; budgetMs?: number }): EngineAnalysis {
  let pos: any;
  try {
    pos = new Position(fen);
  } catch {
    return { lines: [], depth: 0, nodes: 0, done: true };
  }
  searcher.start(pos, opts?.lines ?? 3, opts?.maxDepth ?? 24);
  const deadline = Date.now() + (opts?.budgetMs ?? 600);
  while (!searcher.done && Date.now() < deadline) {
    searcher.think(10);
  }
  const r = searcher.result;
  const sp = searcher.pos ?? pos;
  const lines: EngineLine[] = (r.lines ?? []).map((l: any) => {
    const pv = pvToSans(sp, l.pv ?? []);
    return { score: l.score, scoreText: scoreText(l.score), san: pv[0] ?? "", pv };
  });
  return { lines, depth: r.depth ?? 0, nodes: r.nodes ?? 0, done: !!searcher.done };
}

export function bestMoveSan(fen: string): string | null {
  const a = analyzeFen(fen, { lines: 1, maxDepth: 18, budgetMs: 400 });
  return a.lines[0]?.san ?? null;
}

export { MATE };
