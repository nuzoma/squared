import {
  ChessHabitState,
  DailyMinutes,
  DayRecord,
  GameEntry,
  JOURNAL_TAGS,
  JournalEntry,
  JournalTag,
  MissionTask,
  PUZZLE_THEMES,
  PuzzleTheme,
  TaskType,
} from '../types';

export const STORAGE_KEY = 'chesshabit.v1';

const VALID_TASK_TYPES: TaskType[] = ['puzzles', 'slow_game', 'review_game', 'endgame_drill'];
const VALID_MINUTES: DailyMinutes[] = [10, 15, 20];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function createDefaultState(): ChessHabitState {
  return {
    version: 1,
    settings: {
      dailyMinutes: 15,
      soundEnabled: true,
    },
    days: {},
    puzzles: {
      attempted: 0,
      correct: 0,
      seenIds: [],
      history: {},
      activePuzzleId: null,
    },
    games: [],
    journal: [],
    streak: {
      current: 0,
      best: 0,
      lastDoneDate: null,
    },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeMissionTask(raw: unknown, idx: number): MissionTask | null {
  if (!isObject(raw)) return null;
  const type = raw.type;
  if (typeof type !== 'string' || !VALID_TASK_TYPES.includes(type as TaskType)) {
    return null;
  }
  const focusTheme =
    typeof raw.focusTheme === 'string' && PUZZLE_THEMES.includes(raw.focusTheme as PuzzleTheme)
      ? (raw.focusTheme as PuzzleTheme)
      : undefined;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `task-${idx}`,
    type: type as TaskType,
    count: typeof raw.count === 'number' && Number.isFinite(raw.count) && raw.count > 0 ? Math.round(raw.count) : 1,
    done: Boolean(raw.done),
    reason: typeof raw.reason === 'string' ? raw.reason : undefined,
    focusTheme,
  };
}

export function validateAndMigrateState(raw: unknown): { ok: true; state: ChessHabitState } | { ok: false; error: string } {
  if (!isObject(raw)) {
    return { ok: false, error: 'Backup must be a JSON object.' };
  }
  if (raw.version !== 1) {
    return { ok: false, error: 'Unsupported backup version. Expected version 1.' };
  }
  if (!isObject(raw.settings)) {
    return { ok: false, error: 'Missing or invalid "settings" object.' };
  }
  if (!isObject(raw.days)) {
    return { ok: false, error: 'Missing or invalid "days" object.' };
  }
  if (!isObject(raw.puzzles)) {
    return { ok: false, error: 'Missing or invalid "puzzles" object.' };
  }
  if (!Array.isArray(raw.games)) {
    return { ok: false, error: 'Missing or invalid "games" list.' };
  }
  if (!Array.isArray(raw.journal)) {
    return { ok: false, error: 'Missing or invalid "journal" list.' };
  }
  if (!isObject(raw.streak)) {
    return { ok: false, error: 'Missing or invalid "streak" object.' };
  }

  const dailyMinutes = VALID_MINUTES.includes(raw.settings.dailyMinutes as DailyMinutes)
    ? (raw.settings.dailyMinutes as DailyMinutes)
    : 15;

  const days: Record<string, DayRecord> = {};
  for (const [dateKey, dayVal] of Object.entries(raw.days)) {
    if (!DATE_RE.test(dateKey) || !isObject(dayVal)) continue;
    const rawMission = Array.isArray(dayVal.mission) ? dayVal.mission : [];
    const mission = rawMission
      .map((item, idx) => sanitizeMissionTask(item, idx))
      .filter((t): t is MissionTask => t !== null);
    days[dateKey] = {
      mission,
      completed: Boolean(dayVal.completed),
      completedAt: typeof dayVal.completedAt === 'string' ? dayVal.completedAt : undefined,
      puzzlesSolvedToday:
        typeof dayVal.puzzlesSolvedToday === 'number' && Number.isFinite(dayVal.puzzlesSolvedToday)
          ? Math.max(0, Math.round(dayVal.puzzlesSolvedToday))
          : 0,
    };
  }

  const games: GameEntry[] = [];
  for (const item of raw.games) {
    if (!isObject(item)) continue;
    if (typeof item.date !== 'string' || !DATE_RE.test(item.date)) continue;
    if (item.colour !== 'white' && item.colour !== 'black') continue;
    if (item.result !== 'win' && item.result !== 'loss' && item.result !== 'draw') continue;
    games.push({
      id: typeof item.id === 'string' && item.id ? item.id : `game-${games.length}-${Date.now()}`,
      date: item.date,
      colour: item.colour,
      result: item.result,
      opponent: typeof item.opponent === 'string' ? item.opponent.trim() : undefined,
      lesson: typeof item.lesson === 'string' ? item.lesson : '',
      reviewed: Boolean(item.reviewed),
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : undefined,
    });
  }

  const journal: JournalEntry[] = [];
  for (const item of raw.journal) {
    if (!isObject(item)) continue;
    if (typeof item.date !== 'string' || !DATE_RE.test(item.date)) continue;
    if (typeof item.text !== 'string' || !item.text.trim()) continue;
    const tag = JOURNAL_TAGS.includes(item.tag as JournalTag) ? (item.tag as JournalTag) : 'other';
    journal.push({
      id: typeof item.id === 'string' && item.id ? item.id : `note-${journal.length}-${Date.now()}`,
      date: item.date,
      text: item.text.trim(),
      tag,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : undefined,
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : undefined,
    });
  }

  const attempted =
    typeof raw.puzzles.attempted === 'number' && Number.isFinite(raw.puzzles.attempted)
      ? Math.max(0, Math.round(raw.puzzles.attempted))
      : 0;
  const correct =
    typeof raw.puzzles.correct === 'number' && Number.isFinite(raw.puzzles.correct)
      ? Math.min(attempted, Math.max(0, Math.round(raw.puzzles.correct)))
      : 0;
  const seenIds = Array.isArray(raw.puzzles.seenIds)
    ? raw.puzzles.seenIds.filter((id): id is string => typeof id === 'string')
    : [];

  const history: NonNullable<ChessHabitState['puzzles']['history']> = {};
  if (isObject(raw.puzzles.history)) {
    for (const [id, entry] of Object.entries(raw.puzzles.history)) {
      if (!isObject(entry)) continue;
      history[id] = {
        attempts:
          typeof entry.attempts === 'number' && Number.isFinite(entry.attempts)
            ? Math.max(0, Math.round(entry.attempts))
            : 0,
        solved: Boolean(entry.solved),
        lastDate: typeof entry.lastDate === 'string' && DATE_RE.test(entry.lastDate) ? entry.lastDate : '',
      };
    }
  }

  const currentStreak =
    typeof raw.streak.current === 'number' && Number.isFinite(raw.streak.current)
      ? Math.max(0, Math.round(raw.streak.current))
      : 0;
  const bestStreak =
    typeof raw.streak.best === 'number' && Number.isFinite(raw.streak.best)
      ? Math.max(currentStreak, Math.round(raw.streak.best))
      : currentStreak;
  const lastDoneDate =
    typeof raw.streak.lastDoneDate === 'string' && DATE_RE.test(raw.streak.lastDoneDate)
      ? raw.streak.lastDoneDate
      : null;

  return {
    ok: true,
    state: {
      version: 1,
      settings: {
        dailyMinutes,
        soundEnabled: raw.settings.soundEnabled !== false,
      },
      days,
      puzzles: {
        attempted,
        correct,
        seenIds,
        history,
        activePuzzleId: typeof raw.puzzles.activePuzzleId === 'string' ? raw.puzzles.activePuzzleId : null,
      },
      games,
      journal,
      streak: {
        current: currentStreak,
        best: bestStreak,
        lastDoneDate,
      },
    },
  };
}

export function loadState(): { state: ChessHabitState; recovered: boolean } {
  try {
    const rawText = window.localStorage.getItem(STORAGE_KEY);
    if (!rawText) {
      return { state: createDefaultState(), recovered: false };
    }
    const parsed: unknown = JSON.parse(rawText);
    const result = validateAndMigrateState(parsed);
    if (!result.ok) {
      return { state: createDefaultState(), recovered: true };
    }
    return { state: result.state, recovered: false };
  } catch {
    return { state: createDefaultState(), recovered: true };
  }
}

export function saveState(state: ChessHabitState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota full or unavailable — keep app running in memory
  }
}

export function clearStateStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
