import { useEffect, useState } from 'react';
import { SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import {
  ChessHabitState,
  DailyMinutes,
  GameEntry,
  JournalTag,
  MissionTask,
  PuzzleTheme,
  TabId,
} from './types';
import { formatShortDate, formatWeekdayShort, toLocalDateKey } from './lib/dates';
import {
  clearStateStorage,
  createDefaultState,
  generateId,
  loadState,
  saveState,
} from './lib/storage';
import {
  ensureDayRecord,
  generateMissionForDate,
  recalculateStreak,
} from './lib/mission';
import { playDayDoneSound } from './lib/sound';
import { TodayView } from './components/TodayView';
import { TrainView } from './components/TrainView';
import { LogView } from './components/LogView';
import { ProgressView } from './components/ProgressView';
import { SettingsModal } from './components/SettingsModal';
import { VerifiedBadge } from './components/MatchaUI';

const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'train', label: 'Train' },
  { id: 'log', label: 'Log' },
  { id: 'progress', label: 'Progress' },
];

export default function App() {
  const [todayKey, setTodayKey] = useState<string>(() => toLocalDateKey());
  const [recoveredNotice, setRecoveredNotice] = useState<boolean>(false);

  const [state, setState] = useState<ChessHabitState>(() => {
    const initialToday = toLocalDateKey();
    const { state: loaded, recovered } = loadState();
    if (recovered) {
      setTimeout(() => setRecoveredNotice(true), 0);
    }
    const withDay = ensureDayRecord(loaded, initialToday);
    return {
      ...withDay,
      streak: recalculateStreak(withDay.days, initialToday, withDay.streak.best),
    };
  });

  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [trainThemeFilter, setTrainThemeFilter] = useState<PuzzleTheme | 'all'>('all');
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const checkDate = () => {
      const current = toLocalDateKey();
      if (current !== todayKey) {
        setTodayKey(current);
        setState((prev) => {
          const withDay = ensureDayRecord(prev, current);
          return {
            ...withDay,
            streak: recalculateStreak(withDay.days, current, withDay.streak.best),
          };
        });
      }
    };
    window.addEventListener('focus', checkDate);
    return () => window.removeEventListener('focus', checkDate);
  }, [todayKey]);

  const handleNavigate = (tab: TabId, focusTheme?: MissionTask['focusTheme']) => {
    if (tab === 'train' && focusTheme) {
      setTrainThemeFilter(focusTheme);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleTask = (taskId: string) => {
    setState((prev) => {
      const base = ensureDayRecord(prev, todayKey);
      const day = base.days[todayKey];
      const nextMission = day.mission.map((task) =>
        task.id === taskId ? { ...task, done: !task.done } : task
      );
      const allDone = nextMission.length > 0 && nextMission.every((t) => t.done);
      const wasCompleted = day.completed;
      const nextCompleted = allDone ? true : wasCompleted && nextMission.every((t) => t.done);

      if (nextCompleted && !wasCompleted) {
        playDayDoneSound(prev.settings.soundEnabled !== false);
      }

      const nextDays = {
        ...base.days,
        [todayKey]: {
          ...day,
          mission: nextMission,
          completed: nextCompleted,
          completedAt: nextCompleted ? day.completedAt || new Date().toISOString() : undefined,
        },
      };

      return {
        ...base,
        days: nextDays,
        streak: recalculateStreak(nextDays, todayKey, base.streak.best),
      };
    });
  };

  const handleToggleDayDone = () => {
    setState((prev) => {
      const base = ensureDayRecord(prev, todayKey);
      const day = base.days[todayKey];
      const markDone = !day.completed;

      if (markDone) {
        playDayDoneSound(prev.settings.soundEnabled !== false);
      }

      const nextMission = markDone
        ? day.mission.map((t) => ({ ...t, done: true }))
        : day.mission;

      const nextDays = {
        ...base.days,
        [todayKey]: {
          ...day,
          mission: nextMission,
          completed: markDone,
          completedAt: markDone ? new Date().toISOString() : undefined,
        },
      };

      return {
        ...base,
        days: nextDays,
        streak: recalculateStreak(nextDays, todayKey, base.streak.best),
      };
    });
  };

  const handlePuzzleResult = (puzzleId: string, correct: boolean) => {
    setState((prev) => {
      const base = ensureDayRecord(prev, todayKey);
      const seenIds = prev.puzzles.seenIds.includes(puzzleId)
        ? prev.puzzles.seenIds
        : [...prev.puzzles.seenIds, puzzleId];

      const existingHistory = prev.puzzles.history || {};
      const entry = existingHistory[puzzleId] || { attempts: 0, solved: false, lastDate: todayKey };

      const day = base.days[todayKey];
      const nextSolvedToday = (day.puzzlesSolvedToday ?? 0) + (correct ? 1 : 0);

      let taskChanged = false;
      const nextMission = day.mission.map((task) => {
        if (task.type === 'puzzles' && !task.done && nextSolvedToday >= task.count) {
          taskChanged = true;
          return { ...task, done: true };
        }
        return task;
      });

      const allDone = nextMission.length > 0 && nextMission.every((t) => t.done);
      const nextCompleted = day.completed || (taskChanged && allDone);
      if (nextCompleted && !day.completed) {
        playDayDoneSound(prev.settings.soundEnabled !== false);
      }

      const nextDays = {
        ...base.days,
        [todayKey]: {
          ...day,
          mission: nextMission,
          completed: nextCompleted,
          completedAt: nextCompleted ? day.completedAt || new Date().toISOString() : undefined,
          puzzlesSolvedToday: nextSolvedToday,
        },
      };

      return {
        ...base,
        days: nextDays,
        puzzles: {
          ...prev.puzzles,
          attempted: prev.puzzles.attempted + 1,
          correct: prev.puzzles.correct + (correct ? 1 : 0),
          seenIds,
          history: {
            ...existingHistory,
            [puzzleId]: {
              attempts: entry.attempts + 1,
              solved: entry.solved || correct,
              lastDate: todayKey,
            },
          },
        },
        streak: recalculateStreak(nextDays, todayKey, base.streak.best),
      };
    });
  };

  const handleSetActivePuzzle = (puzzleId: string) => {
    setState((prev) => ({
      ...prev,
      puzzles: {
        ...prev.puzzles,
        activePuzzleId: puzzleId,
      },
    }));
  };

  const handleToggleSound = () => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        soundEnabled: prev.settings.soundEnabled === false ? true : false,
      },
    }));
  };

  const handleAddJournal = (text: string, tag: JournalTag) => {
    setState((prev) => ({
      ...prev,
      journal: [
        {
          id: generateId('note'),
          date: todayKey,
          text,
          tag,
          createdAt: new Date().toISOString(),
        },
        ...prev.journal,
      ],
    }));
  };

  const handleUpdateJournal = (id: string, text: string, tag: JournalTag) => {
    setState((prev) => ({
      ...prev,
      journal: prev.journal.map((entry) =>
        entry.id === id
          ? { ...entry, text, tag, updatedAt: new Date().toISOString() }
          : entry
      ),
    }));
  };

  const handleDeleteJournal = (id: string) => {
    setState((prev) => ({
      ...prev,
      journal: prev.journal.filter((entry) => entry.id !== id),
    }));
  };

  const handleAddGame = (entry: Omit<GameEntry, 'id' | 'createdAt'>) => {
    setState((prev) => {
      const newGame: GameEntry = {
        ...entry,
        id: generateId('game'),
        createdAt: new Date().toISOString(),
      };
      const base = ensureDayRecord(prev, todayKey);
      const day = base.days[todayKey];

      let missionChanged = false;
      const nextMission = day.mission.map((task) => {
        if (task.type === 'slow_game' && !task.done && entry.date === todayKey) {
          missionChanged = true;
          return { ...task, done: true };
        }
        if (task.type === 'review_game' && !task.done && entry.reviewed) {
          missionChanged = true;
          return { ...task, done: true };
        }
        return task;
      });
      const allDone = nextMission.length > 0 && nextMission.every((t) => t.done);
      const nextCompleted = day.completed || (missionChanged && allDone);
      if (nextCompleted && !day.completed) {
        playDayDoneSound(prev.settings.soundEnabled !== false);
      }

      const nextDays = {
        ...base.days,
        [todayKey]: {
          ...day,
          mission: nextMission,
          completed: nextCompleted,
          completedAt: nextCompleted ? day.completedAt || new Date().toISOString() : undefined,
        },
      };

      return {
        ...base,
        games: [newGame, ...base.games],
        days: nextDays,
        streak: recalculateStreak(nextDays, todayKey, base.streak.best),
      };
    });
  };

  const handleUpdateGame = (updated: GameEntry) => {
    setState((prev) => {
      const previous = prev.games.find((g) => g.id === updated.id);
      const newlyReviewed = updated.reviewed && previous && !previous.reviewed;
      const base = ensureDayRecord(prev, todayKey);
      const day = base.days[todayKey];

      let nextDays = base.days;
      if (newlyReviewed) {
        const nextMission = day.mission.map((t) =>
          t.type === 'review_game' && !t.done ? { ...t, done: true } : t
        );
        const allDone = nextMission.length > 0 && nextMission.every((t) => t.done);
        const nextCompleted = day.completed || allDone;
        if (nextCompleted && !day.completed) {
          playDayDoneSound(prev.settings.soundEnabled !== false);
        }
        nextDays = {
          ...base.days,
          [todayKey]: {
            ...day,
            mission: nextMission,
            completed: nextCompleted,
            completedAt: nextCompleted ? day.completedAt || new Date().toISOString() : undefined,
          },
        };
      }

      return {
        ...base,
        games: base.games.map((g) => (g.id === updated.id ? updated : g)),
        days: nextDays,
        streak: recalculateStreak(nextDays, todayKey, base.streak.best),
      };
    });
  };

  const handleDeleteGame = (id: string) => {
    setState((prev) => ({
      ...prev,
      games: prev.games.filter((g) => g.id !== id),
    }));
  };

  const handleChangeMinutes = (dailyMinutes: DailyMinutes) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        dailyMinutes,
      },
    }));
  };

  const handleRegenerateToday = () => {
    setState((prev) => {
      const mission = generateMissionForDate(prev, todayKey);
      const nextDays = {
        ...prev.days,
        [todayKey]: {
          mission,
          completed: false,
          puzzlesSolvedToday: prev.days[todayKey]?.puzzlesSolvedToday ?? 0,
        },
      };
      return {
        ...prev,
        days: nextDays,
        streak: recalculateStreak(nextDays, todayKey, prev.streak.best),
      };
    });
  };

  const handleImportState = (imported: ChessHabitState) => {
    const withDay = ensureDayRecord(imported, todayKey);
    setState({
      ...withDay,
      streak: recalculateStreak(withDay.days, todayKey, withDay.streak.best),
    });
    setRecoveredNotice(false);
  };

  const handleResetAll = () => {
    clearStateStorage();
    const fresh = ensureDayRecord(createDefaultState(), todayKey);
    setState(fresh);
    setTrainThemeFilter('all');
    setRecoveredNotice(false);
  };

  const isTodayDone = Boolean(state.days[todayKey]?.completed);
  const soundEnabled = state.settings.soundEnabled !== false;

  return (
    <div className="min-h-screen bg-backdrop text-ink px-2.5 sm:px-6 py-3 sm:py-8">
      {/* Main rounded ivory sheet matching the reference app frame */}
      <div className="max-w-[980px] mx-auto bg-canvas border-[2px] border-ink rounded-[28px] sm:rounded-[34px] ink-sheet-frame overflow-hidden">
        {/* Top sheet header */}
        <header className="px-4 sm:px-8 pt-4 sm:pt-6 pb-4">
          {/* Row 1: Circular icon controls (mirroring X on left, Share/Save on right) */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleNavigate('today')}
              aria-label="Go to Today"
              className="w-11 h-11 rounded-full border-[1.75px] border-ink bg-surface flex items-center justify-center text-ink hover:bg-surface-muted transition-colors active:scale-95"
            >
              <span className="text-[20px] leading-none" aria-hidden="true">♞</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                className="w-11 h-11 rounded-full border-[1.75px] border-ink bg-surface flex items-center justify-center text-ink hover:bg-surface-muted transition-colors active:scale-95"
              >
                {soundEnabled ? (
                  <Volume2 className="w-[18px] h-[18px] stroke-[2]" />
                ) : (
                  <VolumeX className="w-[18px] h-[18px] stroke-[2]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings"
                className="w-11 h-11 rounded-full border-[1.75px] border-ink bg-surface flex items-center justify-center text-ink hover:bg-surface-muted transition-colors active:scale-95"
              >
                <SlidersHorizontal className="w-[18px] h-[18px] stroke-[2]" />
              </button>
            </div>
          </div>

          {/* Row 2: Chunky title + verified scallop badge + quiet metadata */}
          <div className="mt-4">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-[30px] sm:text-[36px] font-black tracking-[-0.025em] leading-[1.08] text-ink">
                Chess Habit
              </h1>
              <VerifiedBadge done={isTodayDone} />
            </div>

            <p className="text-[13px] font-medium text-ink-muted mt-1 leading-snug tabular-nums">
              {formatWeekdayShort(todayKey)}, {formatShortDate(todayKey)}
              <span className="mx-1.5 opacity-55" aria-hidden="true">·</span>
              {state.settings.dailyMinutes} min daily
              <span className="mx-1.5 opacity-55" aria-hidden="true">·</span>
              {state.streak.current} {state.streak.current === 1 ? 'day' : 'days'} streak
              <span className="mx-1.5 opacity-55" aria-hidden="true">·</span>
              {isTodayDone ? 'done today' : 'open now'}
            </p>
          </div>

          {/* Row 3: Full-width rounded pill segmented tab bar (exact match to reference!) */}
          <nav
            aria-label="Primary navigation"
            className="mt-4 grid grid-cols-4 items-center gap-1 p-[3px] rounded-full border-[1.75px] border-ink bg-surface"
          >
            {NAV_ITEMS.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavigate(id)}
                  className={`min-h-[42px] px-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-ink text-canvas'
                      : 'text-ink hover:bg-surface-muted'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Sheet Body */}
        <main className="px-4 sm:px-8 pt-2 pb-8 sm:pb-10">
          {recoveredNotice && (
            <div
              role="status"
              className="mb-5 flex items-center justify-between gap-4 px-4 py-3 rounded-[18px] bg-warn-bg border-[1.75px] border-ink text-sm text-warn-ink"
            >
              <p className="font-medium">
                Saved browser data looked corrupted, so Chess Habit started clean instead of crashing.
              </p>
              <button
                type="button"
                onClick={() => setRecoveredNotice(false)}
                className="shrink-0 text-xs font-extrabold underline underline-offset-2"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'today' && (
            <TodayView
              state={state}
              todayKey={todayKey}
              onToggleTask={handleToggleTask}
              onToggleDayDone={handleToggleDayDone}
              onNavigate={handleNavigate}
              onAddJournal={handleAddJournal}
            />
          )}

          {activeTab === 'train' && (
            <TrainView
              state={state}
              todayKey={todayKey}
              initialThemeFilter={trainThemeFilter}
              onClearThemeFilter={() => setTrainThemeFilter('all')}
              onPuzzleResult={handlePuzzleResult}
              onSetActivePuzzle={handleSetActivePuzzle}
              onToggleSound={handleToggleSound}
            />
          )}

          {activeTab === 'log' && (
            <LogView
              state={state}
              todayKey={todayKey}
              onAddJournal={handleAddJournal}
              onUpdateJournal={handleUpdateJournal}
              onDeleteJournal={handleDeleteJournal}
              onAddGame={handleAddGame}
              onUpdateGame={handleUpdateGame}
              onDeleteGame={handleDeleteGame}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressView state={state} todayKey={todayKey} />
          )}
        </main>
      </div>

      <SettingsModal
        open={settingsOpen}
        state={state}
        todayKey={todayKey}
        onClose={() => setSettingsOpen(false)}
        onChangeMinutes={handleChangeMinutes}
        onRegenerateToday={handleRegenerateToday}
        onImportState={handleImportState}
        onResetAll={handleResetAll}
      />
    </div>
  );
}
