type OpeningRule = {
  prefix: string[];
  name: string;
  eco: string;
};

const RULES: OpeningRule[] = [
  { prefix: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"], name: "Sicilian Defense: Najdorf Variation", eco: "B90" },
  { prefix: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3"], name: "Sicilian Defense: Open", eco: "B50" },
  { prefix: ["e4", "c5", "Nf3", "Nc6"], name: "Sicilian Defense: Old Sicilian", eco: "B30" },
  { prefix: ["e4", "c5", "Nf3"], name: "Sicilian Defense", eco: "B20" },
  { prefix: ["e4", "c5", "Nc3"], name: "Sicilian Defense: Closed", eco: "B23" },
  { prefix: ["e4", "c5"], name: "Sicilian Defense", eco: "B20" },
  { prefix: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"], name: "Italian Game: Giuoco Piano", eco: "C50" },
  { prefix: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6"], name: "Italian Game: Two Knights Defense", eco: "C55" },
  { prefix: ["e4", "e5", "Nf3", "Nc6", "Bc4"], name: "Italian Game", eco: "C50" },
  { prefix: ["e4", "e5", "Nf3", "Nc6", "Bb5"], name: "Ruy Lopez", eco: "C60" },
  { prefix: ["e4", "e5", "Nf3", "Nc6", "d4"], name: "Scotch Game", eco: "C45" },
  { prefix: ["e4", "e5", "Nf3", "Nf6"], name: "Petrov's Defense", eco: "C42" },
  { prefix: ["e4", "e5", "Nf3", "d6"], name: "Philidor Defense", eco: "C41" },
  { prefix: ["e4", "e5", "Nf3", "Nc6"], name: "King's Knight Opening", eco: "C40" },
  { prefix: ["e4", "e5", "Bc4"], name: "Bishop's Opening", eco: "C20" },
  { prefix: ["e4", "e5", "Nc3"], name: "Vienna Game", eco: "C25" },
  { prefix: ["e4", "e5", "f4"], name: "King's Gambit", eco: "C30" },
  { prefix: ["e4", "e5"], name: "Open Game", eco: "C20" },
  { prefix: ["e4", "e6"], name: "French Defense", eco: "C00" },
  { prefix: ["e4", "c6"], name: "Caro-Kann Defense", eco: "B10" },
  { prefix: ["e4", "d5"], name: "Scandinavian Defense", eco: "B01" },
  { prefix: ["e4", "d6"], name: "Pirc Defense", eco: "B07" },
  { prefix: ["e4", "Nf6"], name: "Alekhine's Defense", eco: "B02" },
  { prefix: ["e4", "g6"], name: "Modern Defense", eco: "B06" },
  { prefix: ["e4"], name: "King's Pawn Opening", eco: "B00" },
  { prefix: ["d4", "d5", "c4", "c6"], name: "Slav Defense", eco: "D10" },
  { prefix: ["d4", "d5", "c4", "e6"], name: "Queen's Gambit Declined", eco: "D30" },
  { prefix: ["d4", "d5", "c4", "dxc4"], name: "Queen's Gambit Accepted", eco: "D20" },
  { prefix: ["d4", "d5", "c4"], name: "Queen's Gambit", eco: "D06" },
  { prefix: ["d4", "d5", "Bf4"], name: "London System", eco: "D02" },
  { prefix: ["d4", "Nf6", "Bf4"], name: "London System", eco: "D02" },
  { prefix: ["d4", "Nf6", "c4", "g6", "Nc3", "d5"], name: "Grünfeld Defense", eco: "D80" },
  { prefix: ["d4", "Nf6", "c4", "g6"], name: "King's Indian Defense", eco: "E60" },
  { prefix: ["d4", "Nf6", "c4", "e6", "Nc3", "Bb4"], name: "Nimzo-Indian Defense", eco: "E20" },
  { prefix: ["d4", "Nf6", "c4", "e6", "Nf3", "b6"], name: "Queen's Indian Defense", eco: "E12" },
  { prefix: ["d4", "Nf6", "c4", "e6"], name: "Indian Game", eco: "E00" },
  { prefix: ["d4", "f5"], name: "Dutch Defense", eco: "A80" },
  { prefix: ["d4"], name: "Queen's Pawn Opening", eco: "D00" },
  { prefix: ["Nf3"], name: "Réti Opening", eco: "A04" },
  { prefix: ["c4"], name: "English Opening", eco: "A10" },
  { prefix: ["b3"], name: "Nimzo-Larsen Attack", eco: "A01" },
  { prefix: ["g3"], name: "King's Indian Attack", eco: "A07" },
  { prefix: ["f4"], name: "Bird's Opening", eco: "A02" },
];

function normalizeCastling(move: string) {
  return move.replace(/^0-0-0$/, "O-O-O").replace(/^0-0$/, "O-O");
}

export function identifyOpening(moves: string[]): { name: string; eco: string } {
  const normalized = moves.map(normalizeCastling);
  let best: OpeningRule | null = null;
  for (const rule of RULES) {
    if (rule.prefix.length > normalized.length) continue;
    const matches = rule.prefix.every((move, index) => normalized[index] === move);
    if (matches && (!best || rule.prefix.length > best.prefix.length)) {
      best = rule;
    }
  }
  return best
    ? { name: best.name, eco: best.eco }
    : { name: "Custom line", eco: "—" };
}
