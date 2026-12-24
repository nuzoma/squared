import { Puzzle } from '../types';

/**
 * 30 hand-curated puzzles across all 6 core themes:
 * - mate-in-1 (5)
 * - fork (5)
 * - pin (5)
 * - back-rank (5)
 * - hanging piece (5)
 * - promotion (5)
 *
 * Every FEN and UCI solution sequence (1 or 3 plies) is verified for legality.
 */
export const PUZZLES: Puzzle[] = [
  // ── Mate in 1 (5) ────────────────────────────────────────────────────────
  {
    id: 'm1-01',
    title: 'Scholar’s Finale',
    theme: 'mate-in-1',
    rating: 620,
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solution: ['h5f7'],
  },
  {
    id: 'm1-02',
    title: 'Queen on the Back Rank',
    theme: 'mate-in-1',
    rating: 640,
    fen: '6k1/5ppp/8/8/8/8/5PPP/Q5K1 w - - 0 1',
    solution: ['a1a8'],
  },
  {
    id: 'm1-03',
    title: 'Arabian Mate',
    theme: 'mate-in-1',
    rating: 760,
    fen: '7k/R7/5N2/8/8/8/8/6K1 w - - 0 1',
    solution: ['a7h7'],
  },
  {
    id: 'm1-04',
    title: 'Bishop & Queen Battery',
    theme: 'mate-in-1',
    rating: 720,
    fen: '6k1/5ppp/6b1/8/8/6Q1/1B3PPP/6K1 w - - 0 1',
    solution: ['g3b8'],
  },
  {
    id: 'm1-05',
    title: 'Black Smothered Mate',
    theme: 'mate-in-1',
    rating: 860,
    fen: '6k1/5ppp/8/8/4n3/8/6PP/6RK b - - 0 1',
    solution: ['e4f2'],
  },

  // ── Fork (5) ─────────────────────────────────────────────────────────────
  {
    id: 'fk-01',
    title: 'Royal Knight Fork',
    theme: 'fork',
    rating: 810,
    fen: 'r3k3/8/8/3N4/8/8/5PPP/6K1 w - - 0 1',
    solution: ['d5c7', 'e8d7', 'c7a8'],
  },
  {
    id: 'fk-02',
    title: 'Forking King and Queen',
    theme: 'fork',
    rating: 860,
    fen: '6k1/3q4/8/8/6N1/7P/5PP1/6K1 w - - 0 1',
    solution: ['g4f6', 'g8f8', 'f6d7'],
  },
  {
    id: 'fk-03',
    title: 'Forking King and Rook',
    theme: 'fork',
    rating: 830,
    fen: '8/r3k3/8/4N3/8/8/5PPP/6K1 w - - 0 1',
    solution: ['e5c6', 'e7d6', 'c6a7'],
  },
  {
    id: 'fk-04',
    title: 'Black Knight Forks King & Queen',
    theme: 'fork',
    rating: 880,
    fen: '6k1/5ppp/8/8/5n2/8/5PPP/2Q1K3 b - - 0 1',
    solution: ['f4d3', 'e1d2', 'd3c1'],
  },
  {
    id: 'fk-05',
    title: 'Center Pawn Fork',
    theme: 'fork',
    rating: 760,
    fen: '6k1/5ppp/2n1r3/8/3P4/7P/5PP1/6K1 w - - 0 1',
    solution: ['d4d5', 'e6e7', 'd5c6'],
  },

  // ── Pin (5) ──────────────────────────────────────────────────────────────
  {
    id: 'pn-01',
    title: 'Diagonal Pin on the Rook',
    theme: 'pin',
    rating: 820,
    fen: '6k1/6pp/4r3/8/8/8/2B5/6K1 w - - 0 1',
    solution: ['c2b3', 'g8f7', 'b3e6'],
  },
  {
    id: 'pn-02',
    title: 'Winning the Pinned Queen',
    theme: 'pin',
    rating: 880,
    fen: '4k3/4q3/8/8/8/8/8/4RK2 w - - 0 1',
    solution: ['e1e7', 'e8e7', 'f1e2'],
  },
  {
    id: 'pn-03',
    title: 'Bishop Pins the Queen',
    theme: 'pin',
    rating: 860,
    fen: '6k1/8/4q3/8/2B5/8/8/6K1 w - - 0 1',
    solution: ['c4e6', 'g8f8', 'g1f2'],
  },
  {
    id: 'pn-04',
    title: 'Take the Pinned Knight',
    theme: 'pin',
    rating: 870,
    fen: '4k3/8/4n3/8/2B5/8/8/4R1K1 w - - 0 1',
    solution: ['e1e6'],
  },
  {
    id: 'pn-05',
    title: 'Black Rook Pins the Queen',
    theme: 'pin',
    rating: 890,
    fen: 'r4rk1/5ppp/8/8/8/4Q3/6PP/4K3 b - - 0 1',
    solution: ['a8e8', 'e1f2', 'e8e3'],
  },

  // ── Back-rank (5) ────────────────────────────────────────────────────────
  {
    id: 'br-01',
    title: 'Classic Back-Rank Rook',
    theme: 'back-rank',
    rating: 710,
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    solution: ['d1d8'],
  },
  {
    id: 'br-02',
    title: 'Overloaded Defender',
    theme: 'back-rank',
    rating: 980,
    fen: '3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    solution: ['d1d8'],
  },
  {
    id: 'br-03',
    title: 'Doubled Rooks Break Through',
    theme: 'back-rank',
    rating: 870,
    fen: '4r1k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1',
    solution: ['d2d8', 'e8d8', 'd1d8'],
  },
  {
    id: 'br-04',
    title: 'Queen Sacrifice for Mate',
    theme: 'back-rank',
    rating: 950,
    fen: '5rk1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1',
    solution: ['e2e8', 'f8e8', 'e1e8'],
  },
  {
    id: 'br-05',
    title: 'Black Back-Rank Strike',
    theme: 'back-rank',
    rating: 740,
    fen: '3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',
    solution: ['d8d1'],
  },

  // ── Hanging piece (5) ────────────────────────────────────────────────────
  {
    id: 'hp-01',
    title: 'Undefended Knight on d5',
    theme: 'hanging piece',
    rating: 620,
    fen: '4k3/ppp2ppp/8/3n4/8/3Q4/PPP2PPP/4K3 w - - 0 1',
    solution: ['d3d5'],
  },
  {
    id: 'hp-02',
    title: 'Free Rook on the a-File',
    theme: 'hanging piece',
    rating: 590,
    fen: '4k3/5ppp/8/r7/8/8/5PPP/R3K3 w - - 0 1',
    solution: ['a1a5'],
  },
  {
    id: 'hp-03',
    title: 'Stranded Bishop on c4',
    theme: 'hanging piece',
    rating: 640,
    fen: '4k3/5ppp/8/8/2b5/8/5PPP/2R3K1 w - - 0 1',
    solution: ['c1c4'],
  },
  {
    id: 'hp-04',
    title: 'Queen Left on the Open File',
    theme: 'hanging piece',
    rating: 580,
    fen: '4k3/5ppp/8/4q3/8/8/4RPPP/6K1 w - - 0 1',
    solution: ['e2e5'],
  },
  {
    id: 'hp-05',
    title: 'Free Knight on e5',
    theme: 'hanging piece',
    rating: 630,
    fen: '4k3/4rppp/8/4N3/8/8/5PPP/6K1 b - - 0 1',
    solution: ['e7e5'],
  },

  // ── Promotion (5) ────────────────────────────────────────────────────────
  {
    id: 'pr-01',
    title: 'Coronation on a8',
    theme: 'promotion',
    rating: 610,
    fen: '8/P5k1/8/8/8/8/8/6K1 w - - 0 1',
    solution: ['a7a8q'],
  },
  {
    id: 'pr-02',
    title: 'Promote with Check',
    theme: 'promotion',
    rating: 700,
    fen: '4k3/2P5/8/8/8/8/8/6K1 w - - 0 1',
    solution: ['c7c8q'],
  },
  {
    id: 'pr-03',
    title: 'Capture and Queen',
    theme: 'promotion',
    rating: 820,
    fen: '3n4/2P5/4k3/8/8/8/8/4K3 w - - 0 1',
    solution: ['c7d8q'],
  },
  {
    id: 'pr-04',
    title: 'Unstoppable g-Pawn',
    theme: 'promotion',
    rating: 780,
    fen: '8/8/6P1/8/8/4k3/8/4K3 w - - 0 1',
    solution: ['g6g7', 'e3f4', 'g7g8q'],
  },
  {
    id: 'pr-05',
    title: 'Black Pawn Races to g1',
    theme: 'promotion',
    rating: 660,
    fen: '6k1/8/8/8/8/8/6p1/4K3 b - - 0 1',
    solution: ['g2g1q'],
  },
];
