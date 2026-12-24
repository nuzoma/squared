import { FILES, ParsedFen, coordToSquare, getPieceColor } from '../lib/chess';
import { ChessPiece } from './ChessPiece';

interface ChessBoardProps {
  position: ParsedFen;
  orientation: 'white' | 'black';
  selectedSquare: string | null;
  legalDestinations: string[];
  lastMove?: { from: string; to: string } | null;
  solutionMove?: { from: string; to: string } | null;
  wrongMove?: { from: string; to: string } | null;
  disabled?: boolean;
  onSquareClick: (square: string) => void;
}

const PIECE_NAMES: Record<string, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

export function ChessBoard({
  position,
  orientation,
  selectedSquare,
  legalDestinations,
  lastMove,
  solutionMove,
  wrongMove,
  disabled,
  onSquareClick,
}: ChessBoardProps) {
  const rows = orientation === 'white' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const cols = orientation === 'white' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <div
      className="w-full max-w-[464px] mx-auto aspect-square rounded-[20px] overflow-hidden border-[2px] border-ink shadow-[3px_4px_0_#332724] select-none bg-surface"
      role="grid"
      aria-label="Chessboard"
    >
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {rows.map((r, visualRowIdx) =>
          cols.map((c, visualColIdx) => {
            const sq = coordToSquare(r, c);
            const piece = position.board[r][c];
            const isLight = (r + c) % 2 === 0;

            const isSelected = selectedSquare === sq;
            const isLegalDest = legalDestinations.includes(sq);
            const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isSolution = solutionMove && (solutionMove.from === sq || solutionMove.to === sq);
            const isWrong = wrongMove && (wrongMove.from === sq || wrongMove.to === sq);

            let bgClass = isLight ? 'bg-board-light' : 'bg-board-dark';
            if (isLast) bgClass = 'bg-board-last';
            if (isSelected) bgClass = 'bg-board-selected';
            if (isSolution) bgClass = 'bg-board-hint';
            if (isWrong) bgClass = 'bg-board-wrong';

            const showRank = visualColIdx === 0;
            const showFile = visualRowIdx === 7;
            const coordColor = isLight ? 'text-[#59715F]' : 'text-[#E7E4D3]';

            const pieceColor = getPieceColor(piece);
            const pieceLabel = piece
              ? `${pieceColor === 'w' ? 'White' : 'Black'} ${PIECE_NAMES[piece.toLowerCase()] || 'piece'}`
              : 'empty';

            return (
              <button
                key={sq}
                type="button"
                role="gridcell"
                disabled={disabled}
                onClick={() => onSquareClick(sq)}
                aria-label={`${sq}, ${pieceLabel}${isSelected ? ', selected' : ''}`}
                className={`relative flex items-center justify-center w-full h-full p-0 border-0 transition-colors duration-100 ${bgClass} ${
                  disabled ? 'cursor-default' : 'cursor-pointer hover:brightness-[0.97] active:brightness-[0.93]'
                } focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-club`}
              >
                {showRank && (
                  <span
                    className={`absolute top-0.5 left-1 text-[10px] font-mono font-semibold leading-none pointer-events-none ${coordColor}`}
                    aria-hidden="true"
                  >
                    {8 - r}
                  </span>
                )}
                {showFile && (
                  <span
                    className={`absolute bottom-0.5 right-1 text-[10px] font-mono font-semibold leading-none pointer-events-none ${coordColor}`}
                    aria-hidden="true"
                  >
                    {FILES[c]}
                  </span>
                )}

                {piece && (
                  <div className="flex items-center justify-center w-full h-full pointer-events-none">
                    <ChessPiece piece={piece} />
                  </div>
                )}

                {isLegalDest && !piece && (
                  <span
                    className="w-[26%] h-[26%] rounded-full bg-club/35 pointer-events-none"
                    aria-hidden="true"
                  />
                )}
                {isLegalDest && piece && (
                  <span
                    className="absolute inset-[6%] rounded-full border-[3.5px] border-club/45 pointer-events-none"
                    aria-hidden="true"
                  />
                )}
                {isSolution && solutionMove?.to === sq && (
                  <span
                    className="absolute inset-[4%] rounded-md border-2 border-club pointer-events-none"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
