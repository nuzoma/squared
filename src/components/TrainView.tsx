import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Volume2, VolumeX, XCircle } from 'lucide-react';
import {
  ChessHabitState,
  PUZZLE_THEMES,
  PUZZLE_THEME_LABELS,
  Puzzle,
  PuzzleTheme,
} from '../types';
import { PUZZLES } from '../data/puzzles';
import {
  ParsedFen,
  applyUciMove,
  buildMoveUci,
  formatUciReadable,
  getLegalDestinations,
  getPieceColor,
  isLegalMove,
  isSameMove,
  parseFen,
} from '../lib/chess';
import {
  playCaptureSound,
  playErrorSound,
  playMoveSound,
  playSolvedSound,
} from '../lib/sound';
import { ChessBoard } from './ChessBoard';
import { ScoreRing, Squiggle } from './MatchaUI';

type PuzzleStatus = 'playing' | 'replying' | 'solved' | 'failed';

interface TrainViewProps {
  state: ChessHabitState;
  todayKey: string;
  initialThemeFilter: PuzzleTheme | 'all';
  onClearThemeFilter: () => void;
  onPuzzleResult: (puzzleId: string, correct: boolean) => void;
  onSetActivePuzzle: (puzzleId: string) => void;
  onToggleSound: () => void;
}

export function TrainView({
  state,
  todayKey,
  initialThemeFilter,
  onClearThemeFilter,
  onPuzzleResult,
  onSetActivePuzzle,
  onToggleSound,
}: TrainViewProps) {
  const [themeFilter, setThemeFilter] = useState<PuzzleTheme | 'all'>(initialThemeFilter);
  const replyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setThemeFilter(initialThemeFilter);
  }, [initialThemeFilter]);

  const filteredPuzzles = useMemo(() => {
    if (themeFilter === 'all') return PUZZLES;
    return PUZZLES.filter((p) => p.theme === themeFilter);
  }, [themeFilter]);

  const pickNextPuzzle = (pool: Puzzle[], excludeId?: string | null): Puzzle => {
    const unseen = pool.filter((p) => !state.puzzles.seenIds.includes(p.id) && p.id !== excludeId);
    if (unseen.length > 0) return unseen[0];
    const others = pool.filter((p) => p.id !== excludeId);
    if (others.length > 0) {
      const idx = excludeId ? (pool.findIndex((p) => p.id === excludeId) + 1) % pool.length : 0;
      return pool[idx] || others[0];
    }
    return pool[0] || PUZZLES[0];
  };

  const [puzzleId, setPuzzleId] = useState<string>(() => {
    const saved = state.puzzles.activePuzzleId;
    const pool = initialThemeFilter === 'all' ? PUZZLES : PUZZLES.filter((p) => p.theme === initialThemeFilter);
    if (saved && pool.some((p) => p.id === saved)) return saved;
    return pickNextPuzzle(pool).id;
  });

  useEffect(() => {
    if (!filteredPuzzles.some((p) => p.id === puzzleId)) {
      const next = pickNextPuzzle(filteredPuzzles, puzzleId);
      loadPuzzle(next.id, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeFilter]);

  const puzzle = useMemo(
    () => PUZZLES.find((p) => p.id === puzzleId) || PUZZLES[0],
    [puzzleId]
  );

  const [position, setPosition] = useState<ParsedFen>(() => parseFen(puzzle.fen));
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [status, setStatus] = useState<PuzzleStatus>('playing');
  const [isRetryAttempt, setIsRetryAttempt] = useState<boolean>(false);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [solutionMove, setSolutionMove] = useState<{ from: string; to: string } | null>(null);
  const [wrongMove, setWrongMove] = useState<{ from: string; to: string } | null>(null);
  const [expectedUci, setExpectedUci] = useState<string | null>(null);

  const soundEnabled = state.settings.soundEnabled !== false;

  const orientation: 'white' | 'black' = useMemo(() => {
    return parseFen(puzzle.fen).turn === 'w' ? 'white' : 'black';
  }, [puzzle.fen]);

  const legalDestinations = useMemo(() => {
    if (!selectedSquare || status !== 'playing') return [];
    return getLegalDestinations(position, selectedSquare);
  }, [position, selectedSquare, status]);

  const clearTimer = () => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const loadPuzzle = (nextId: string, persist = true) => {
    clearTimer();
    const target = PUZZLES.find((p) => p.id === nextId) || PUZZLES[0];
    setPuzzleId(target.id);
    setPosition(parseFen(target.fen));
    setStepIndex(0);
    setStatus('playing');
    setIsRetryAttempt(false);
    setSelectedSquare(null);
    setLastMove(null);
    setSolutionMove(null);
    setWrongMove(null);
    setExpectedUci(null);
    if (persist) onSetActivePuzzle(target.id);
  };

  const handleRetry = () => {
    clearTimer();
    setPosition(parseFen(puzzle.fen));
    setStepIndex(0);
    setStatus('playing');
    setIsRetryAttempt(true);
    setSelectedSquare(null);
    setLastMove(null);
    setSolutionMove(null);
    setWrongMove(null);
    setExpectedUci(null);
  };

  const handleNext = () => {
    const next = pickNextPuzzle(filteredPuzzles, puzzle.id);
    loadPuzzle(next.id, true);
  };

  const handleSquareClick = (sq: string) => {
    if (status !== 'playing') return;

    const clickedPiece = position.board[8 - Number(sq[1])][sq.charCodeAt(0) - 97];
    const clickedColor = getPieceColor(clickedPiece);

    if (!selectedSquare) {
      if (clickedColor === position.turn) {
        setSelectedSquare(sq);
      }
      return;
    }

    if (selectedSquare === sq) {
      setSelectedSquare(null);
      return;
    }

    if (clickedColor === position.turn) {
      setSelectedSquare(sq);
      return;
    }

    if (!isLegalMove(position, selectedSquare, sq)) {
      setSelectedSquare(null);
      return;
    }

    const uci = buildMoveUci(position, selectedSquare, sq);
    const expected = puzzle.solution[stepIndex];
    const fromSq = selectedSquare;
    setSelectedSquare(null);

    if (isSameMove(uci, expected)) {
      const { next, captured } = applyUciMove(position, uci);
      setPosition(next);
      setLastMove({ from: fromSq, to: sq });
      setWrongMove(null);
      setSolutionMove(null);

      const nextStep = stepIndex + 1;
      if (nextStep >= puzzle.solution.length) {
        playSolvedSound(soundEnabled);
        setStatus('solved');
        setStepIndex(nextStep);
        if (!isRetryAttempt) {
          onPuzzleResult(puzzle.id, true);
        }
      } else {
        if (captured) playCaptureSound(soundEnabled);
        else playMoveSound(soundEnabled);

        setStatus('replying');
        setStepIndex(nextStep);
        const replyUci = puzzle.solution[nextStep];

        replyTimerRef.current = window.setTimeout(() => {
          const replyRes = applyUciMove(next, replyUci);
          setPosition(replyRes.next);
          setLastMove({ from: replyUci.slice(0, 2), to: replyUci.slice(2, 4) });
          if (replyRes.captured) playCaptureSound(soundEnabled);
          else playMoveSound(soundEnabled);
          setStepIndex(nextStep + 1);
          setStatus('playing');
          replyTimerRef.current = null;
        }, 420);
      }
    } else {
      playErrorSound(soundEnabled);
      setWrongMove({ from: fromSq, to: sq });
      setSolutionMove({ from: expected.slice(0, 2), to: expected.slice(2, 4) });
      setExpectedUci(expected);
      setStatus('failed');
      if (!isRetryAttempt) {
        onPuzzleResult(puzzle.id, false);
      }
    }
  };

  const accuracy =
    state.puzzles.attempted > 0
      ? Math.round((state.puzzles.correct / state.puzzles.attempted) * 100)
      : null;

  const puzzlesTask = state.days[todayKey]?.mission.find((t) => t.type === 'puzzles');
  const solvedToday = state.days[todayKey]?.puzzlesSolvedToday ?? 0;

  const totalMovesForUser = Math.ceil(puzzle.solution.length / 2);
  const currentUserMove = Math.min(totalMovesForUser, Math.floor(stepIndex / 2) + 1);

  return (
    <div className="space-y-5">
      {/* Pill theme filter row */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 -mx-1 px-1">
        <button
          type="button"
          onClick={() => {
            setThemeFilter('all');
            onClearThemeFilter();
          }}
          className={`shrink-0 min-h-[40px] px-4 rounded-full text-[13px] font-bold border-[1.75px] border-ink transition-colors whitespace-nowrap ${
            themeFilter === 'all'
              ? 'bg-ink text-canvas'
              : 'bg-surface text-ink hover:bg-surface-muted'
          }`}
        >
          All ({PUZZLES.length})
        </button>
        {PUZZLE_THEMES.map((theme) => (
          <button
            key={theme}
            type="button"
            onClick={() => setThemeFilter(theme)}
            className={`shrink-0 min-h-[40px] px-4 rounded-full text-[13px] font-bold border-[1.75px] border-ink transition-colors whitespace-nowrap ${
              themeFilter === theme
                ? 'bg-club text-[#163024]'
                : 'bg-surface text-ink hover:bg-surface-muted'
            }`}
          >
            {PUZZLE_THEME_LABELS[theme]}
          </button>
        ))}
      </div>

      {/* Board + Coaching side column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <ChessBoard
            position={position}
            orientation={orientation}
            selectedSquare={selectedSquare}
            legalDestinations={legalDestinations}
            lastMove={lastMove}
            solutionMove={solutionMove}
            wrongMove={wrongMove}
            disabled={status !== 'playing'}
            onSquareClick={handleSquareClick}
          />
          <p className="text-center text-[12.5px] font-medium text-ink-muted mt-3">
            Tap a piece, then tap the destination. Pawns auto-promote to a queen.
          </p>
        </div>

        <aside className="lg:col-span-5 space-y-5">
          <div>
            <Squiggle className="mb-1.5" />
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-[13px] font-semibold text-ink-muted">
                {PUZZLE_THEME_LABELS[puzzle.theme]}
                <span className="mx-1.5 opacity-50" aria-hidden="true">·</span>
                <span className="capitalize">{orientation} to move</span>
              </p>
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                className="w-10 h-10 rounded-full border-[1.75px] border-ink bg-surface flex items-center justify-center text-ink hover:bg-surface-muted transition-colors shrink-0"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>

            <section className="bg-surface border-[2px] border-ink rounded-[24px] p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="font-display text-[23px] font-extrabold text-ink leading-tight">
                    {puzzle.title}
                  </h1>
                  <p className="text-[12.5px] font-mono text-ink-muted mt-0.5 tabular-nums">
                    Rating {puzzle.rating}
                    {totalMovesForUser > 1 && ` · Move ${currentUserMove} of ${totalMovesForUser}`}
                  </p>
                </div>
                <ScoreRing
                  tone={status === 'solved' ? 'emerald' : status === 'failed' ? 'honey' : 'cream'}
                  value={status === 'solved' ? '✓' : puzzle.rating}
                  size="md"
                />
              </div>

              {/* Dynamic status box */}
              {status === 'playing' && (
                <div className="px-4 py-3 rounded-[16px] bg-[#FDF6EA] border-[1.5px] border-ink/20 text-[13.5px] font-medium text-ink">
                  Find the winning move for {orientation === 'white' ? 'White' : 'Black'}.
                </div>
              )}

              {status === 'replying' && (
                <div className="px-4 py-3 rounded-[16px] bg-club-soft border-[1.75px] border-ink text-[13.5px] text-club-ink font-bold">
                  Nice move — opponent replying...
                </div>
              )}

              {status === 'solved' && (
                <div
                  role="status"
                  className="px-4 py-3.5 rounded-[16px] bg-club-soft border-[1.75px] border-ink text-club-ink flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-display font-extrabold text-[15px]">
                      {isRetryAttempt ? 'Solved on retry!' : 'Solved!'}
                    </p>
                    <p className="text-xs font-mono mt-0.5">
                      {puzzle.solution.map((m) => formatUciReadable(m)).join('  ·  ')}
                    </p>
                  </div>
                </div>
              )}

              {status === 'failed' && (
                <div
                  role="status"
                  className="px-4 py-3.5 rounded-[16px] bg-danger-soft border-[1.75px] border-ink text-danger flex items-start gap-2.5"
                >
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-display font-extrabold text-[15px]">Not quite</p>
                    <p className="text-xs mt-0.5">
                      Best move:{' '}
                      <span className="font-mono font-bold">
                        {expectedUci ? formatUciReadable(expectedUci) : ''}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              {/* Controls */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {(status === 'solved' || status === 'failed') && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="flex-1 min-h-[46px] px-5 rounded-full bg-ink text-canvas border-[1.75px] border-ink text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-92 transition-opacity whitespace-nowrap"
                  >
                    Next puzzle
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {status === 'failed' && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="min-h-[46px] px-5 rounded-full border-[1.75px] border-ink bg-surface text-ink text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-surface-muted transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Retry
                  </button>
                )}

                {status === 'playing' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const expected = puzzle.solution[stepIndex];
                        setSolutionMove({ from: expected.slice(0, 2), to: expected.slice(2, 4) });
                        setExpectedUci(expected);
                        setStatus('failed');
                        if (!isRetryAttempt) onPuzzleResult(puzzle.id, false);
                      }}
                      className="min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-surface text-sm font-bold text-ink hover:bg-surface-muted transition-colors whitespace-nowrap"
                    >
                      Reveal move
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-surface text-sm font-bold text-ink hover:bg-surface-muted transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      Skip
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </section>
          </div>

          {/* Score ring trio summary card */}
          <div className="bg-surface border-[2px] border-ink rounded-[24px] p-4 grid grid-cols-3 gap-2 divide-x divide-rule text-center">
            <div className="flex flex-col items-center gap-1.5">
              <ScoreRing
                size="sm"
                tone={puzzlesTask && solvedToday >= puzzlesTask.count ? 'emerald' : 'cream'}
                value={solvedToday}
              />
              <span className="text-[11px] font-bold text-ink-muted tabular-nums">
                Today{puzzlesTask ? ` / ${puzzlesTask.count}` : ''}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <ScoreRing
                size="sm"
                tone={accuracy !== null && accuracy >= 70 ? 'emerald' : accuracy !== null ? 'honey' : 'cream'}
                value={accuracy === null ? '–' : accuracy}
              />
              <span className="text-[11px] font-bold text-ink-muted">Accuracy %</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <ScoreRing size="sm" tone="cream" value={state.puzzles.attempted} />
              <span className="text-[11px] font-bold text-ink-muted">Attempted</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
