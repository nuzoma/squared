import {
  ChessHabitState,
  DayRecord,
  MissionTask,
  PuzzleTheme,
  StreakState,
} from '../types';
import { addDays, createSeededRng, daysBetween } from './dates';

export function getTaskLabel(task: MissionTask): string {
  switch (task.type) {
    case 'puzzles':
      if (task.focusTheme === 'hanging piece') {
        return `Solve ${task.count} hanging-piece puzzles`;
      }
      return `Solve ${task.count} ${task.count === 1 ? 'puzzle' : 'puzzles'}`;
    case 'slow_game':
      return 'Play 1 slow game (10+ min)';
    case 'review_game':
      return `Review ${task.count === 1 ? '1 unreviewed game' : `${task.count} games`}`;
    case 'endgame_drill':
      return 'Practice 1 endgame drill';
  }
}

export function getTaskMinutes(task: MissionTask): number {
  switch (task.type) {
    case 'puzzles':
      return Math.max(3, Math.round(task.count * 1.2));
    case 'slow_game':
      return 12;
    case 'review_game':
      return 5;
    case 'endgame_drill':
      return 5;
  }
}

export function generateMissionForDate(state: ChessHabitState, dateKey: string): MissionTask[] {
  const rng = createSeededRng(`chesshabit:${dateKey}`);
  const dailyMinutes = state.settings.dailyMinutes;

  // Base puzzle count scaled by daily budget
  let puzzleCount = dailyMinutes === 10 ? 3 : dailyMinutes === 15 ? 5 : 7;
  const puzzleReasons: string[] = [];
  let focusTheme: PuzzleTheme | undefined;

  // Rule: puzzle accuracy < 60% (with at least 3 attempts) -> increase puzzle count
  const { attempted, correct } = state.puzzles;
  if (attempted >= 3 && correct / attempted < 0.6) {
    puzzleCount += 2;
    puzzleReasons.push(`Accuracy is ${Math.round((correct / attempted) * 100)}% — extra reps`);
  }

  // Rule: 2+ journal entries tagged "hanging pieces" in the last 14 days -> focus on hanging pieces
  const recentWindowStart = addDays(dateKey, -13);
  const recentHangingCount = state.journal.filter(
    (entry) =>
      entry.tag === 'hanging pieces' &&
      entry.date >= recentWindowStart &&
      entry.date <= dateKey
  ).length;

  if (recentHangingCount >= 2) {
    focusTheme = 'hanging piece';
    puzzleReasons.push(`${recentHangingCount} recent "hanging pieces" notes`);
  }

  if (recentHangingCount >= 3) {
    puzzleCount = Math.min(12, puzzleCount * 2);
  }

  const tasks: MissionTask[] = [
    {
      id: `${dateKey}-puzzles`,
      type: 'puzzles',
      count: puzzleCount,
      done: false,
      reason:
        puzzleReasons.length > 0
          ? puzzleReasons.join(' · ')
          : `Daily tactical warm-up (${dailyMinutes} min budget)`,
      focusTheme,
    },
  ];

  // Check game history for slow_game and review_game rules
  const sortedGames = [...state.games].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const lastGameDate = sortedGames[0]?.date ?? null;
  const daysSinceSlowGame = lastGameDate ? daysBetween(lastGameDate, dateKey) : Infinity;
  const unreviewedCount = state.games.filter((g) => !g.reviewed).length;

  const recentEndgameNotes = state.journal.filter(
    (entry) =>
      entry.tag === 'endgame' &&
      entry.date >= recentWindowStart &&
      entry.date <= dateKey
  ).length;

  // Pick 1–2 complementary tasks (max 3 tasks total)
  const needsSlowGame = daysSinceSlowGame >= 5;
  const hasUnreviewed = unreviewedCount > 0;

  if (hasUnreviewed) {
    tasks.push({
      id: `${dateKey}-review_game`,
      type: 'review_game',
      count: 1,
      done: false,
      reason: `${unreviewedCount} unreviewed ${unreviewedCount === 1 ? 'game' : 'games'} waiting in your log`,
    });
  }

  if (tasks.length < 3) {
    if (needsSlowGame && (dailyMinutes >= 15 || !hasUnreviewed)) {
      tasks.push({
        id: `${dateKey}-slow_game`,
        type: 'slow_game',
        count: 1,
        done: false,
        reason:
          lastGameDate === null
            ? 'No games logged yet — play one calm game'
            : `${daysSinceSlowGame} days since your last logged game`,
      });
    } else if (recentEndgameNotes >= 1 || rng() < 0.55) {
      tasks.push({
        id: `${dateKey}-endgame_drill`,
        type: 'endgame_drill',
        count: 1,
        done: false,
        reason:
          recentEndgameNotes >= 1
            ? 'Follows up on your recent endgame note'
            : 'King & pawn activity keeps endgames simple',
      });
    } else {
      tasks.push({
        id: `${dateKey}-slow_game`,
        type: 'slow_game',
        count: 1,
        done: false,
        reason: 'Practice thinking before moving',
      });
    }
  }

  // Optional 3rd task when budget is 20 min and only 2 tasks so far
  if (dailyMinutes === 20 && tasks.length < 3) {
    const hasEndgame = tasks.some((t) => t.type === 'endgame_drill');
    if (!hasEndgame) {
      tasks.push({
        id: `${dateKey}-endgame_drill`,
        type: 'endgame_drill',
        count: 1,
        done: false,
        reason: 'Bonus drill for your 20 min budget',
      });
    }
  }

  return tasks;
}

export function ensureDayRecord(state: ChessHabitState, dateKey: string): ChessHabitState {
  if (state.days[dateKey]) {
    return state;
  }
  const mission = generateMissionForDate(state, dateKey);
  const newDay: DayRecord = {
    mission,
    completed: false,
    puzzlesSolvedToday: 0,
  };
  return {
    ...state,
    days: {
      ...state.days,
      [dateKey]: newDay,
    },
  };
}

export function recalculateStreak(
  days: Record<string, DayRecord>,
  todayKey: string,
  previousBest = 0
): StreakState {
  const completedDates = Object.entries(days)
    .filter(([, record]) => record.completed)
    .map(([dateKey]) => dateKey)
    .sort();

  if (completedDates.length === 0) {
    return {
      current: 0,
      best: previousBest,
      lastDoneDate: null,
    };
  }

  const lastDoneDate = completedDates[completedDates.length - 1];

  // Compute best consecutive run across all recorded days
  let best = previousBest;
  let run = 0;
  let prev: string | null = null;
  for (const dateKey of completedDates) {
    if (prev && daysBetween(prev, dateKey) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prev = dateKey;
  }

  // Current streak only counts if today or yesterday is completed
  const yesterdayKey = addDays(todayKey, -1);
  let anchor: string | null = null;
  if (days[todayKey]?.completed) {
    anchor = todayKey;
  } else if (days[yesterdayKey]?.completed) {
    anchor = yesterdayKey;
  }

  let current = 0;
  if (anchor) {
    let cursor = anchor;
    while (days[cursor]?.completed) {
      current += 1;
      cursor = addDays(cursor, -1);
    }
  }

  return {
    current,
    best,
    lastDoneDate,
  };
}

export function shouldShowNeverMissTwice(
  days: Record<string, DayRecord>,
  todayKey: string
): boolean {
  if (days[todayKey]?.completed) return false;
  const yesterdayKey = addDays(todayKey, -1);
  if (days[yesterdayKey]?.completed) return false;

  // Show when the user has previously completed at least one day (or started before today)
  const hasPriorCompleted = Object.entries(days).some(
    ([dateKey, record]) => dateKey < todayKey && record.completed
  );
  if (hasPriorCompleted) return true;

  // Also show if yesterday has an incomplete mission record
  return Boolean(days[yesterdayKey]);
}
