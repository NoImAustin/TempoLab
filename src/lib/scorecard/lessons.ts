export type LessonPosition = {
  name: string;
  idea: string;
  fen: string;
  ok: string[];
  why: string;
};

export type EndgameDrill = {
  name: string;
  fen: string;
  goal: string;
};

// Ported from the Scorecard repo (board.js LESSONS/MATES/DRILLS).
export const LESSONS: LessonPosition[] = [
  { name: "Fork", idea: "One piece attacks two at once. Knights fork best: they hop, and nothing blocks them.", fen: "r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1", ok: ["Nc7+"], why: "Nc7+ checks the king and hits the rook. The king steps away, the rook falls." },
  { name: "Pin", idea: "A piece that can't move without exposing something bigger behind it is pinned.", fen: "6k1/6pp/8/3q4/8/1P6/P4PPP/5BK1 w - - 0 1", ok: ["Bc4"], why: "Bc4 pins the queen to the king. She can only take the bishop, and b3 takes her back." },
  { name: "Skewer", idea: "A pin turned around: attack the big piece in front, take the one behind once it moves.", fen: "3q4/8/8/3k4/8/8/4K3/7R w - - 0 1", ok: ["Rd1+"], why: "Rd1+ checks along the file. The king has to step off it, and the rook takes the queen on d8." },
  { name: "Discovered attack", idea: "Move one piece out of the way and the piece behind it attacks. The piece that moved gets a free hit.", fen: "4k3/8/8/7q/8/8/4N3/4R1K1 w - - 0 1", ok: ["Nf4+", "Ng3+"], why: "The knight steps aside: the rook checks the king, the knight hits the queen. Black can't deal with both." },
  { name: "Back rank", idea: "A king behind its own unmoved pawns has no air. A rook or queen on the last rank mates.", fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", ok: ["Ra8#"], why: "Ra8#: the pawns on f7, g7 and h7 box their own king in. Give your king a square (h3 or g3) before this happens to you." },
  { name: "Smothered mate", idea: "A king walled in by its own pieces can be mated by a single knight.", fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1", ok: ["Nf7#"], why: "Nf7#: the rook and pawns take every square the king could use. The knight's check can't be blocked." },
  { name: "Passed pawn", idea: "A pawn no enemy pawn can stop must be pushed. The further it runs, the more it costs them.", fen: "8/5k2/8/1P6/8/8/5K2/8 w - - 0 1", ok: ["b6"], why: "b6! The black king is too far away to catch it. Count the squares: it queens first." },
  { name: "Opposition", idea: "In king-and-pawn endings, the king in front of the pawn wins. Take the square ahead of it.", fen: "8/8/4k3/8/4P3/4K3/8/8 w - - 0 1", ok: ["Kd4", "Kf4"], why: "The king goes ahead of the pawn, not behind it. Now Black's king gets pushed back and the pawn walks through." },
  { name: "The square", idea: "Draw a square from the pawn to its queening rank. If the enemy king can't step into it, the pawn queens alone.", fen: "8/8/8/6k1/P7/8/8/6K1 w - - 0 1", ok: ["a5"], why: "a5: the square is now a5 to d8, and the king on g5 can't get into it. Run, pawn." },
  { name: "Take what's free", idea: "Before anything clever, count: is something of theirs attacked and not defended?", fen: "rn1qkbnr/ppp2ppp/8/3pp3/6b1/5N1P/PPPPPPP1/RNBQKB1R w KQkq - 0 1", ok: ["hxg4"], why: "hxg4 wins a whole bishop. Black put it where a pawn could take it. Always check what's hanging first." },
];

export const MATES: LessonPosition[] = [
  { name: "Ladder mate", idea: "Two rooks take turns: one holds a rank, the other checks on the next.", fen: "6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1", ok: ["Rb8#"], why: "Rb8#: the rook on a7 holds the 7th rank, the other checks on the 8th. The king has nowhere left to go." },
  { name: "Queen kiss", idea: "The queen right next to the king, guarded by her own king, mates.", fen: "6k1/8/6K1/8/8/8/1Q6/8 w - - 0 1", ok: ["Qg7#", "Qb8#"], why: "The queen touches the king and your king guards her, so she can't be taken." },
  { name: "Anastasia's mate", idea: "A knight shuts the king's escape, a rook mates on the edge.", fen: "5r2/4Nppk/8/8/8/8/6K1/R7 w - - 0 1", ok: ["Rh1#"], why: "Rh1#: the knight on e7 covers g8 and g6, and the g-pawn blocks g7." },
  { name: "Arabian mate", idea: "Rook and knight in the corner: the knight guards the rook and a flight square.", fen: "7k/R7/5N2/8/8/8/8/6K1 w - - 0 1", ok: ["Rh7#"], why: "Rh7#: the knight on f6 guards h7 and g8. One of the oldest mates there is." },
  { name: "Boden's mate", idea: "Two bishops on crossing diagonals mate a castled-long king.", fen: "2kr4/3p4/8/8/5B2/8/8/4KB2 w - - 0 1", ok: ["Ba6#"], why: "Ba6#: one bishop checks, the other covers b8 and c7. Black's own pieces block the rest." },
  { name: "Epaulette mate", idea: "A king between its own rooks, like shoulder pads, mated from the front.", fen: "3rkr2/8/8/8/8/1Q6/8/6K1 w - - 0 1", ok: ["Qe6#"], why: "Qe6#: the rooks on d8 and f8 take the king's sideways squares; the queen covers the rest." },
];

export const ENDGAME_DRILLS: EndgameDrill[] = [
  { name: "queen mates", fen: "8/8/8/4k3/8/8/8/3QK3 w - - 0 1", goal: "checkmate with king and queen" },
  { name: "rook mates", fen: "8/8/8/4k3/8/8/8/R3K3 w - - 0 1", goal: "checkmate with king and rook" },
  { name: "two bishops", fen: "8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1", goal: "checkmate with the bishop pair" },
  { name: "pawn to queen", fen: "8/8/8/4k3/8/4K3/4P3/8 w - - 0 1", goal: "promote the pawn and win" },
  { name: "Lucena", fen: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1", goal: "build the bridge and queen" },
  { name: "Philidor hold", fen: "4k3/R7/8/3KP3/8/8/8/r7 b - - 0 1", goal: "black to move: hold the draw" },
  { name: "opposition", fen: "8/4k3/8/4K3/4P3/8/8/8 w - - 0 1", goal: "keep the opposition and promote" },
];
