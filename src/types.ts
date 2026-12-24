export type TaskType = 'puzzles' | 'slow_game' | 'review_game' | 'endgame_drill';

export type JournalTag =
  | 'opening'
  | 'tactics'
  | 'endgame'
  | 'time'
  | 'hanging pieces'
  | 'other';

export const JOURNAL_TAGS: JournalTag[] = [
  'opening',
  'tactics',
  'endgame',
  'time',
  'hanging pieces',
  'other',
];

export type PuzzleTheme =
  | 'mate-in-1'
  | 'fork'
  | 'pin'
  | 'back-rank'
  | 'hanging piece'
  | 'promotion';

export const PUZZLE_THEMES: PuzzleTheme[] = [
  'mate-in-1',
  'fork',
  'pin',
  'back-rank',
  'hanging piece',
  'promotion',
];

export const PUZZLE_THEME_LABELS: Record<PuzzleTheme, string> = {
  'mate-in-1': 'Mate in 1',
  fork: 'Fork',
  pin: 'Pin',
  'back-rank': 'Back-rank',
  'hanging piece': 'Hanging piece',
  promotion: 'Promotion',
};

export interface MissionTask {
  id: string;
  type: TaskType;
  count: number;
  done: boolean;
  reason?: string;
  focusTheme?: PuzzleTheme;
}

export interface DayRecord {
  mission: MissionTask[];
  completed: boolean;
  completedAt?: string;
  puzzlesSolvedToday?: number;
}

export interface PuzzleHistoryEntry {
  attempts: number;
  solved: boolean;
  lastDate: string;
}

export interface PuzzlesState {
  attempted: number;
  correct: number;
  seenIds: string[];
  history?: Record<string, PuzzleHistoryEntry>;
  activePuzzleId?: string | null;
}

export type GameColour = 'white' | 'black';
export type GameResult = 'win' | 'loss' | 'draw';

export interface GameEntry {
  id: string;
  date: string;
  colour: GameColour;
  result: GameResult;
  opponent?: string;
  lesson: string;
  reviewed: boolean;
  createdAt?: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  text: string;
  tag: JournalTag;
  createdAt?: string;
  updatedAt?: string;
}

export interface StreakState {
  current: number;
  best: number;
  lastDoneDate: string | null;
}

export type DailyMinutes = 10 | 15 | 20;

export interface ChessHabitState {
  version: 1;
  settings: {
    dailyMinutes: DailyMinutes;
    soundEnabled?: boolean;
  };
  days: Record<string, DayRecord>;
  puzzles: PuzzlesState;
  games: GameEntry[];
  journal: JournalEntry[];
  streak: StreakState;
}

export interface Puzzle {
  id: string;
  fen: string;
  solution: string[];
  rating: number;
  theme: PuzzleTheme;
  title: string;
}

export type TabId = 'today' | 'train' | 'log' | 'progress';
