import { useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import {
  ChessHabitState,
  GameColour,
  GameEntry,
  GameResult,
  JOURNAL_TAGS,
  JournalEntry,
  JournalTag,
} from '../types';
import { formatShortDate, formatTimestamp } from '../lib/dates';
import { ScoreRing, Squiggle } from './MatchaUI';

interface LogViewProps {
  state: ChessHabitState;
  todayKey: string;
  onAddJournal: (text: string, tag: JournalTag) => void;
  onUpdateJournal: (id: string, text: string, tag: JournalTag) => void;
  onDeleteJournal: (id: string) => void;
  onAddGame: (entry: Omit<GameEntry, 'id' | 'createdAt'>) => void;
  onUpdateGame: (entry: GameEntry) => void;
  onDeleteGame: (id: string) => void;
}

export function LogView({
  state,
  todayKey,
  onAddJournal,
  onUpdateJournal,
  onDeleteJournal,
  onAddGame,
  onUpdateGame,
  onDeleteGame,
}: LogViewProps) {
  const [section, setSection] = useState<'journal' | 'games'>('journal');

  const [noteText, setNoteText] = useState('');
  const [noteTag, setNoteTag] = useState<JournalTag>('hanging pieces');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState('');
  const [editNoteTag, setEditNoteTag] = useState<JournalTag>('other');

  const [gameDate, setGameDate] = useState(todayKey);
  const [gameColour, setGameColour] = useState<GameColour>('white');
  const [gameResult, setGameResult] = useState<GameResult>('win');
  const [gameOpponent, setGameOpponent] = useState('');
  const [gameLesson, setGameLesson] = useState('');
  const [gameReviewed, setGameReviewed] = useState(false);

  const [editingGameId, setEditingGameId] = useState<string | null>(null);
  const [editGame, setEditGame] = useState<GameEntry | null>(null);

  const sortedJournal = [...state.journal].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || '') < (a.createdAt || '') ? -1 : 1;
  });

  const sortedGames = [...state.games].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || '') < (a.createdAt || '') ? -1 : 1;
  });

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed) return;
    onAddJournal(trimmed, noteTag);
    setNoteText('');
  };

  const startEditNote = (entry: JournalEntry) => {
    setEditingNoteId(entry.id);
    setEditNoteText(entry.text);
    setEditNoteTag(entry.tag);
  };

  const saveEditNote = () => {
    if (!editingNoteId || !editNoteText.trim()) return;
    onUpdateJournal(editingNoteId, editNoteText.trim(), editNoteTag);
    setEditingNoteId(null);
  };

  const handleGameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddGame({
      date: gameDate || todayKey,
      colour: gameColour,
      result: gameResult,
      opponent: gameOpponent.trim() || undefined,
      lesson: gameLesson.trim(),
      reviewed: gameReviewed,
    });
    setGameOpponent('');
    setGameLesson('');
    setGameReviewed(false);
  };

  const startEditGame = (game: GameEntry) => {
    setEditingGameId(game.id);
    setEditGame({ ...game });
  };

  const saveEditGame = () => {
    if (!editGame) return;
    onUpdateGame({
      ...editGame,
      opponent: editGame.opponent?.trim() || undefined,
      lesson: editGame.lesson.trim(),
    });
    setEditingGameId(null);
    setEditGame(null);
  };

  return (
    <div className="space-y-5">
      {/* Mobile toggle pill */}
      <div
        className="flex lg:hidden w-full rounded-full border-[1.75px] border-ink bg-surface p-1"
        role="tablist"
        aria-label="Log section"
      >
        <button
          type="button"
          role="tab"
          aria-selected={section === 'journal'}
          onClick={() => setSection('journal')}
          className={`flex-1 min-h-[40px] rounded-full text-sm font-bold transition-colors whitespace-nowrap ${
            section === 'journal' ? 'bg-ink text-canvas' : 'text-ink-muted hover:text-ink'
          }`}
        >
          Journal ({state.journal.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'games'}
          onClick={() => setSection('games')}
          className={`flex-1 min-h-[40px] rounded-full text-sm font-bold transition-colors whitespace-nowrap ${
            section === 'games' ? 'bg-ink text-canvas' : 'text-ink-muted hover:text-ink'
          }`}
        >
          Games ({state.games.length})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Journal card */}
        <div className={section === 'journal' ? 'block' : 'hidden lg:block'}>
          <Squiggle className="mb-1.5" />
          <div className="flex items-baseline justify-between mb-2.5">
            <h1 className="font-display text-[24px] font-extrabold text-ink">Journal</h1>
            <span className="text-xs font-bold text-ink-muted tabular-nums">
              {state.journal.length} {state.journal.length === 1 ? 'note' : 'notes'}
            </span>
          </div>

          <section className="bg-surface border-[2px] border-ink rounded-[24px] p-5 space-y-4">
            <form onSubmit={handleNoteSubmit} className="space-y-3 pb-4 border-b border-rule">
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="One-line lesson (e.g., Missed a fork on move 14)"
                aria-label="Journal lesson"
                className="w-full min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm text-ink placeholder:text-ink-subtle"
              />
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={noteTag}
                  onChange={(e) => setNoteTag(e.target.value as JournalTag)}
                  aria-label="Tag"
                  className="flex-1 min-w-[140px] min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm font-medium text-ink capitalize"
                >
                  {JOURNAL_TAGS.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!noteText.trim()}
                  className="min-h-[44px] px-5 rounded-full bg-club border-[1.75px] border-ink text-club-ink text-sm font-extrabold disabled:opacity-45 hover:bg-club-hover transition-colors whitespace-nowrap"
                >
                  Add note
                </button>
              </div>
            </form>

            {sortedJournal.length === 0 ? (
              <p className="text-sm text-ink-muted py-6 text-center">
                No journal notes yet. Capture one lesson after your next session.
              </p>
            ) : (
              <ul className="divide-y divide-rule">
                {sortedJournal.map((entry) => {
                  const isEditing = editingNoteId === entry.id;
                  return (
                    <li key={entry.id} className="py-3.5 first:pt-0 last:pb-0">
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <input
                            type="text"
                            value={editNoteText}
                            onChange={(e) => setEditNoteText(e.target.value)}
                            className="w-full min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm text-ink"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={editNoteTag}
                              onChange={(e) => setEditNoteTag(e.target.value as JournalTag)}
                              className="flex-1 min-w-[130px] min-h-[44px] px-3.5 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm text-ink capitalize"
                            >
                              {JOURNAL_TAGS.map((tag) => (
                                <option key={tag} value={tag}>
                                  {tag}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={saveEditNote}
                              className="min-h-[44px] px-4 rounded-full bg-ink text-canvas text-sm font-bold inline-flex items-center gap-1"
                            >
                              <Check className="w-4 h-4" />
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              aria-label="Cancel edit"
                              className="w-10 h-10 rounded-full border-[1.75px] border-ink text-ink flex items-center justify-center hover:bg-surface-muted"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-[15px] font-semibold text-ink leading-snug break-words">
                              {entry.text}
                            </p>
                            <p className="text-xs text-ink-muted mt-1 capitalize">
                              {entry.tag}
                              <span className="mx-1.5 opacity-50" aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums normal-case">
                                {formatShortDate(entry.date)}
                                {entry.createdAt ? ` · ${formatTimestamp(entry.createdAt)}` : ''}
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditNote(entry)}
                              aria-label={`Edit note "${entry.text}"`}
                              className="w-10 h-10 flex items-center justify-center text-ink-muted hover:text-ink rounded-full hover:bg-surface-muted transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteJournal(entry.id)}
                              aria-label={`Delete note "${entry.text}"`}
                              className="w-10 h-10 flex items-center justify-center text-ink-muted hover:text-danger rounded-full hover:bg-danger-soft transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Games card */}
        <div className={section === 'games' ? 'block' : 'hidden lg:block'}>
          <Squiggle className="mb-1.5" />
          <div className="flex items-baseline justify-between mb-2.5">
            <h2 className="font-display text-[24px] font-extrabold text-ink">Games</h2>
            <span className="text-xs font-bold text-ink-muted tabular-nums">
              {state.games.filter((g) => g.reviewed).length} / {state.games.length} reviewed
            </span>
          </div>

          <section className="bg-surface border-[2px] border-ink rounded-[24px] p-5 space-y-4">
            <form onSubmit={handleGameSubmit} className="space-y-3 pb-4 border-b border-rule">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="date"
                  value={gameDate}
                  max={todayKey}
                  onChange={(e) => setGameDate(e.target.value)}
                  aria-label="Game date"
                  className="min-h-[44px] px-3 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-xs text-ink font-mono"
                />
                <select
                  value={gameColour}
                  onChange={(e) => setGameColour(e.target.value as GameColour)}
                  aria-label="Colour played"
                  className="min-h-[44px] px-3.5 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm font-medium text-ink"
                >
                  <option value="white">White</option>
                  <option value="black">Black</option>
                </select>
                <select
                  value={gameResult}
                  onChange={(e) => setGameResult(e.target.value as GameResult)}
                  aria-label="Result"
                  className="min-h-[44px] px-3.5 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm font-medium text-ink"
                >
                  <option value="win">Win</option>
                  <option value="loss">Loss</option>
                  <option value="draw">Draw</option>
                </select>
              </div>

              <input
                type="text"
                value={gameOpponent}
                onChange={(e) => setGameOpponent(e.target.value)}
                placeholder="Opponent (optional)"
                aria-label="Opponent"
                className="w-full min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm text-ink placeholder:text-ink-subtle"
              />

              <input
                type="text"
                value={gameLesson}
                onChange={(e) => setGameLesson(e.target.value)}
                placeholder="One lesson from this game"
                aria-label="Game lesson"
                className="w-full min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm text-ink placeholder:text-ink-subtle"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={gameReviewed}
                    onChange={(e) => setGameReviewed(e.target.checked)}
                    className="w-4 h-4 accent-ink rounded"
                  />
                  Reviewed
                </label>

                <button
                  type="submit"
                  className="min-h-[44px] px-6 rounded-full bg-club border-[1.75px] border-ink text-club-ink text-sm font-extrabold hover:bg-club-hover transition-colors whitespace-nowrap"
                >
                  Log game
                </button>
              </div>
            </form>

            {sortedGames.length === 0 ? (
              <p className="text-sm text-ink-muted py-6 text-center">
                No games logged yet. Play one calm game and record a single lesson.
              </p>
            ) : (
              <ul className="divide-y divide-rule">
                {sortedGames.map((game) => {
                  const isEditing = editingGameId === game.id && editGame;
                  return (
                    <li key={game.id} className="py-3.5 first:pt-0 last:pb-0">
                      {isEditing && editGame ? (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="date"
                              value={editGame.date}
                              onChange={(e) => setEditGame({ ...editGame, date: e.target.value })}
                              className="min-h-[44px] px-2.5 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-xs font-mono text-ink"
                            />
                            <select
                              value={editGame.colour}
                              onChange={(e) => setEditGame({ ...editGame, colour: e.target.value as GameColour })}
                              className="min-h-[44px] px-2.5 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm text-ink"
                            >
                              <option value="white">White</option>
                              <option value="black">Black</option>
                            </select>
                            <select
                              value={editGame.result}
                              onChange={(e) => setEditGame({ ...editGame, result: e.target.value as GameResult })}
                              className="min-h-[44px] px-2.5 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm text-ink"
                            >
                              <option value="win">Win</option>
                              <option value="loss">Loss</option>
                              <option value="draw">Draw</option>
                            </select>
                          </div>
                          <input
                            type="text"
                            value={editGame.opponent || ''}
                            onChange={(e) => setEditGame({ ...editGame, opponent: e.target.value })}
                            placeholder="Opponent (optional)"
                            className="w-full min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm text-ink"
                          />
                          <input
                            type="text"
                            value={editGame.lesson}
                            onChange={(e) => setEditGame({ ...editGame, lesson: e.target.value })}
                            placeholder="One lesson"
                            className="w-full min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-sm text-ink"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={saveEditGame}
                              className="min-h-[44px] px-4 rounded-full bg-ink text-canvas text-sm font-bold inline-flex items-center gap-1"
                            >
                              <Check className="w-4 h-4" />
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGameId(null);
                                setEditGame(null);
                              }}
                              aria-label="Cancel edit"
                              className="w-10 h-10 rounded-full border-[1.75px] border-ink text-ink flex items-center justify-center hover:bg-surface-muted"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <ScoreRing
                            size="sm"
                            tone={
                              game.result === 'win'
                                ? 'emerald'
                                : game.result === 'loss'
                                ? 'honey'
                                : 'cream'
                            }
                            value={game.result === 'win' ? 'W' : game.result === 'loss' ? 'L' : 'D'}
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="text-sm font-bold text-ink">
                              <span className="capitalize">{game.result}</span>
                              <span className="mx-1.5 opacity-40" aria-hidden="true">·</span>
                              <span className="capitalize font-semibold">{game.colour}</span>
                              {game.opponent && (
                                <>
                                  <span className="mx-1.5 opacity-40" aria-hidden="true">·</span>
                                  <span className="font-medium text-ink-muted">vs {game.opponent}</span>
                                </>
                              )}
                            </p>
                            {game.lesson && (
                              <p className="text-[13.5px] text-ink-muted leading-snug break-words">
                                {game.lesson}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-3 pt-1">
                              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={game.reviewed}
                                  onChange={() => onUpdateGame({ ...game, reviewed: !game.reviewed })}
                                  className="w-3.5 h-3.5 accent-ink rounded"
                                />
                                {game.reviewed ? 'Reviewed' : 'Needs review'}
                              </label>
                              <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
                                {formatShortDate(game.date)}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditGame(game)}
                              aria-label="Edit game"
                              className="w-10 h-10 flex items-center justify-center text-ink-muted hover:text-ink rounded-full hover:bg-surface-muted transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteGame(game.id)}
                              aria-label="Delete game"
                              className="w-10 h-10 flex items-center justify-center text-ink-muted hover:text-danger rounded-full hover:bg-danger-soft transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
