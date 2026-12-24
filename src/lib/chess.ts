export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ParsedFen {
  board: (string | null)[][]; // 8x8, row 0 = rank 8, row 7 = rank 1
  turn: PieceColor;
  castling: string;
  enPassant: string;
}

export interface SquareCoord {
  row: number;
  col: number;
}

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export function parseFen(fen: string): ParsedFen {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] || '';
  const turn: PieceColor = parts[1] === 'b' ? 'b' : 'w';
  const castling = parts[2] || '-';
  const enPassant = parts[3] || '-';

  const rows = placement.split('/');
  const board: (string | null)[][] = [];

  for (let r = 0; r < 8; r++) {
    const rowArr: (string | null)[] = [];
    const fenRow = rows[r] || '';
    for (const ch of fenRow) {
      if (ch >= '1' && ch <= '8') {
        const emptyCount = Number(ch);
        for (let k = 0; k < emptyCount; k++) {
          rowArr.push(null);
        }
      } else {
        rowArr.push(ch);
      }
    }
    while (rowArr.length < 8) rowArr.push(null);
    board.push(rowArr.slice(0, 8));
  }

  return { board, turn, castling, enPassant };
}

export function cloneBoard(board: (string | null)[][]): (string | null)[][] {
  return board.map((row) => [...row]);
}

export function squareToCoord(sq: string): SquareCoord | null {
  if (sq.length < 2) return null;
  const col = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const rank = Number(sq[1]);
  if (col < 0 || rank < 1 || rank > 8 || Number.isNaN(rank)) return null;
  return { row: 8 - rank, col };
}

export function coordToSquare(row: number, col: number): string {
  return `${FILES[col]}${8 - row}`;
}

export function getPieceColor(piece: string | null): PieceColor | null {
  if (!piece) return null;
  return piece === piece.toUpperCase() ? 'w' : 'b';
}

export function getPieceType(piece: string | null): PieceType | null {
  if (!piece) return null;
  return piece.toLowerCase() as PieceType;
}

export function applyUciMove(state: ParsedFen, uci: string): { next: ParsedFen; captured: boolean; promoted: boolean } {
  const from = squareToCoord(uci.slice(0, 2));
  const to = squareToCoord(uci.slice(2, 4));
  const promo = uci.length >= 5 ? uci[4].toLowerCase() : null;

  if (!from || !to) {
    return { next: state, captured: false, promoted: false };
  }

  const board = cloneBoard(state.board);
  const piece = board[from.row][from.col];
  if (!piece) {
    return { next: state, captured: false, promoted: false };
  }

  const color = getPieceColor(piece)!;
  const type = getPieceType(piece)!;
  let captured = board[to.row][to.col] !== null;

  // En passant capture
  if (type === 'p' && from.col !== to.col && board[to.row][to.col] === null) {
    const capRow = color === 'w' ? to.row + 1 : to.row - 1;
    if (board[capRow]?.[to.col]) {
      board[capRow][to.col] = null;
      captured = true;
    }
  }

  board[from.row][from.col] = null;

  let promoted = false;
  if (type === 'p' && (to.row === 0 || to.row === 7)) {
    const targetPromo = promo || 'q';
    board[to.row][to.col] = color === 'w' ? targetPromo.toUpperCase() : targetPromo;
    promoted = true;
  } else {
    board[to.row][to.col] = piece;
  }

  // Castling rook move
  if (type === 'k' && Math.abs(to.col - from.col) === 2) {
    if (to.col === 6) {
      board[to.row][5] = board[to.row][7];
      board[to.row][7] = null;
    } else if (to.col === 2) {
      board[to.row][3] = board[to.row][0];
      board[to.row][0] = null;
    }
  }

  // Update en passant square
  let enPassant = '-';
  if (type === 'p' && Math.abs(to.row - from.row) === 2) {
    const epRow = (from.row + to.row) / 2;
    enPassant = coordToSquare(epRow, from.col);
  }

  // Update castling rights
  let castling = state.castling;
  if (type === 'k') {
    castling = color === 'w' ? castling.replace(/[KQ]/g, '') : castling.replace(/[kq]/g, '');
  }
  if (from.row === 7 && from.col === 7) castling = castling.replace('K', '');
  if (from.row === 7 && from.col === 0) castling = castling.replace('Q', '');
  if (from.row === 0 && from.col === 7) castling = castling.replace('k', '');
  if (from.row === 0 && from.col === 0) castling = castling.replace('q', '');
  if (!castling) castling = '-';

  return {
    next: {
      board,
      turn: state.turn === 'w' ? 'b' : 'w',
      castling,
      enPassant,
    },
    captured,
    promoted,
  };
}

export function buildMoveUci(state: ParsedFen, fromSq: string, toSq: string): string {
  const from = squareToCoord(fromSq);
  const to = squareToCoord(toSq);
  if (!from || !to) return `${fromSq}${toSq}`;
  const piece = state.board[from.row][from.col];
  if (piece && getPieceType(piece) === 'p' && (to.row === 0 || to.row === 7)) {
    return `${fromSq}${toSq}q`;
  }
  return `${fromSq}${toSq}`;
}

export function isSameMove(a: string, b: string): boolean {
  const norm = (m: string) => m.trim().toLowerCase();
  const na = norm(a);
  const nb = norm(b);
  if (na === nb) return true;
  // Auto-queen equivalence if one omits 'q'
  if (na.length === 4 && nb.length === 5 && nb.endsWith('q') && nb.slice(0, 4) === na) return true;
  if (nb.length === 4 && na.length === 5 && na.endsWith('q') && na.slice(0, 4) === nb) return true;
  return false;
}

export function formatUciReadable(uci: string): string {
  if (!uci || uci.length < 4) return uci;
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promo = uci.length >= 5 ? `=${uci[4].toUpperCase()}` : '';
  return `${from} → ${to}${promo}`;
}

export function isPseudoLegalMove(board: (string | null)[][], from: SquareCoord, to: SquareCoord, enPassant = '-'): boolean {
  const piece = board[from.row][from.col];
  if (!piece) return false;
  if (from.row === to.row && from.col === to.col) return false;

  const color = getPieceColor(piece)!;
  const type = getPieceType(piece)!;
  const target = board[to.row][to.col];
  if (target && getPieceColor(target) === color) return false;

  const dr = to.row - from.row;
  const dc = to.col - from.col;
  const adr = Math.abs(dr);
  const adc = Math.abs(dc);

  const isPathClear = (rStep: number, cStep: number) => {
    let r = from.row + rStep;
    let c = from.col + cStep;
    while (r !== to.row || c !== to.col) {
      if (board[r][c] !== null) return false;
      r += rStep;
      c += cStep;
    }
    return true;
  };

  switch (type) {
    case 'p': {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      if (dc === 0) {
        if (dr === dir && target === null) return true;
        if (dr === 2 * dir && from.row === startRow && target === null && board[from.row + dir][from.col] === null) {
          return true;
        }
        return false;
      }
      if (adc === 1 && dr === dir) {
        if (target !== null && getPieceColor(target) !== color) return true;
        if (enPassant !== '-' && coordToSquare(to.row, to.col) === enPassant) return true;
      }
      return false;
    }
    case 'n':
      return (adr === 2 && adc === 1) || (adr === 1 && adc === 2);
    case 'b':
      if (adr !== adc) return false;
      return isPathClear(Math.sign(dr), Math.sign(dc));
    case 'r':
      if (dr !== 0 && dc !== 0) return false;
      return isPathClear(Math.sign(dr), Math.sign(dc));
    case 'q':
      if (adr !== adc && dr !== 0 && dc !== 0) return false;
      return isPathClear(Math.sign(dr), Math.sign(dc));
    case 'k':
      return adr <= 1 && adc <= 1;
  }
}

export function isSquareAttacked(board: (string | null)[][], target: SquareCoord, byColor: PieceColor): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || getPieceColor(p) !== byColor) continue;
      const type = getPieceType(p)!;
      if (type === 'p') {
        const dir = byColor === 'w' ? -1 : 1;
        if (target.row - r === dir && Math.abs(target.col - c) === 1) return true;
      } else if (isPseudoLegalMove(board, { row: r, col: c }, target)) {
        return true;
      }
    }
  }
  return false;
}

export function findKing(board: (string | null)[][], color: PieceColor): SquareCoord | null {
  const target = color === 'w' ? 'K' : 'k';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === target) return { row: r, col: c };
    }
  }
  return null;
}

export function isInCheck(board: (string | null)[][], color: PieceColor): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king, color === 'w' ? 'b' : 'w');
}

export function isLegalMove(state: ParsedFen, fromSq: string, toSq: string): boolean {
  const from = squareToCoord(fromSq);
  const to = squareToCoord(toSq);
  if (!from || !to) return false;
  const piece = state.board[from.row][from.col];
  if (!piece || getPieceColor(piece) !== state.turn) return false;

  const type = getPieceType(piece)!;
  // Support castling legality check
  if (type === 'k' && from.row === to.row && Math.abs(to.col - from.col) === 2) {
    const enemy: PieceColor = state.turn === 'w' ? 'b' : 'w';
    if (isInCheck(state.board, state.turn)) return false;
    if (to.col === 6) {
      const right = state.turn === 'w' ? 'K' : 'k';
      if (!state.castling.includes(right)) return false;
      if (state.board[from.row][5] || state.board[from.row][6]) return false;
      if (isSquareAttacked(state.board, { row: from.row, col: 5 }, enemy)) return false;
      if (isSquareAttacked(state.board, { row: from.row, col: 6 }, enemy)) return false;
      return true;
    }
    if (to.col === 2) {
      const right = state.turn === 'w' ? 'Q' : 'q';
      if (!state.castling.includes(right)) return false;
      if (state.board[from.row][1] || state.board[from.row][2] || state.board[from.row][3]) return false;
      if (isSquareAttacked(state.board, { row: from.row, col: 3 }, enemy)) return false;
      if (isSquareAttacked(state.board, { row: from.row, col: 2 }, enemy)) return false;
      return true;
    }
    return false;
  }

  if (!isPseudoLegalMove(state.board, from, to, state.enPassant)) return false;

  const uci = buildMoveUci(state, fromSq, toSq);
  const { next } = applyUciMove(state, uci);
  return !isInCheck(next.board, state.turn);
}

export function getLegalDestinations(state: ParsedFen, fromSq: string): string[] {
  const dests: string[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const toSq = coordToSquare(r, c);
      if (isLegalMove(state, fromSq, toSq)) {
        dests.push(toSq);
      }
    }
  }
  return dests;
}

export function hasAnyLegalMove(state: ParsedFen): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || getPieceColor(p) !== state.turn) continue;
      const fromSq = coordToSquare(r, c);
      for (let tr = 0; tr < 8; tr++) {
        for (let tc = 0; tc < 8; tc++) {
          if (isLegalMove(state, fromSq, coordToSquare(tr, tc))) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

export function isCheckmate(state: ParsedFen): boolean {
  return isInCheck(state.board, state.turn) && !hasAnyLegalMove(state);
}
