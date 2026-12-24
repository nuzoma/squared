import { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Crown,
  Flame,
  Puzzle,
  RotateCcw,
} from 'lucide-react';
import {
  ChessHabitState,
  JOURNAL_TAGS,
  JournalTag,
  MissionTask,
  TabId,
} from '../types';
import {
  formatWeekdayShort,
  getLastNDates,
  parseLocalDateKey,
} from '../lib/dates';
import { getTaskLabel, getTaskMinutes, shouldShowNeverMissTwice } from '../lib/mission';
import { IconTile, ScoreRing, Squiggle, StampCircle } from './MatchaUI';

interface TodayViewProps {
  state: ChessHabitState;
  todayKey: string;
  onToggleTask: (taskId: string) => void;
  onToggleDayDone: () => void;
  onNavigate: (tab: TabId, focusTheme?: MissionTask['focusTheme']) => void;
  onAddJournal: (text: string, tag: JournalTag) => void;
}

const QUICK_TAG_STAMPS: { tag: JournalTag; label: string; glyph: string }[] = [
  { tag: 'hanging pieces', label: 'Hanging piece', glyph: '!' },
  { tag: 'tactics', label: 'Tactics', glyph: '♞' },
  { tag: 'opening', label: 'Opening', glyph: '♙' },
  { tag: 'endgame', label: 'Endgame', glyph: '♔' },
  { tag: 'time', label: 'Time', glyph: '◷' },
];

function TaskIcon({ type }: { type: MissionTask['type'] }) {
  switch (type) {
    case 'puzzles':
      return <Puzzle className="w-[22px] h-[22px] stroke-[1.9]" />;
    case 'slow_game':
      return <Clock className="w-[22px] h-[22px] stroke-[1.9]" />;
    case 'review_game':
      return <BookOpen className="w-[22px] h-[22px] stroke-[1.9]" />;
    case 'endgame_drill':
      return <Crown className="w-[22px] h-[22px] stroke-[1.9]" />;
  }
}

export function TodayView({
  state,
  todayKey,
  onToggleTask,
  onToggleDayDone,
  onNavigate,
  onAddJournal,
}: TodayViewProps) {
  const [lessonText, setLessonText] = useState('');
  const [lessonTag, setLessonTag] = useState<JournalTag>('hanging pieces');
  const [lessonSaved, setLessonSaved] = useState(false);

  const dayRecord = state.days[todayKey];
  const mission = dayRecord?.mission ?? [];
  const completedTasks = mission.filter((t) => t.done).length;
  const totalTasks = mission.length;
  const isDayDone = Boolean(dayRecord?.completed);
  const showNeverMissTwice = shouldShowNeverMissTwice(state.days, todayKey);
  const puzzlesSolvedToday = dayRecord?.puzzlesSolvedToday ?? 0;

  const last7 = getLastNDates(todayKey, 7);
  const accuracy =
    state.puzzles.attempted > 0
      ? Math.round((state.puzzles.correct / state.puzzles.attempted) * 100)
      : null;

  const handleSaveLesson = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lessonText.trim();
    if (!trimmed) return;
    onAddJournal(trimmed, lessonTag);
    setLessonText('');
    setLessonSaved(true);
    window.setTimeout(() => setLessonSaved(false), 2400);
  };

  return (
    <div className="space-y-6">
      {/* Never Miss Twice banner */}
      {showNeverMissTwice && (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 rounded-[22px] bg-warn-bg border-[2px] border-ink text-warn-ink"
        >
          <div className="space-y-0.5">
            <p className="font-display font-extrabold text-[17px] leading-tight">
              Never miss twice
            </p>
            <p className="text-[13.5px] text-warn-ink/90">
              Yesterday slipped by. Knock out one quick puzzle today to keep the streak alive.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('train')}
            className="shrink-0 self-start sm:self-center min-h-[44px] px-5 rounded-full bg-ink text-canvas text-sm font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            Do 1 puzzle
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left main column — mirrors "Get this" + stacked white card + "Had it? Rate it:" */}
        <div className="lg:col-span-8 space-y-5">
          <div>
            <Squiggle className="mb-1.5" />
            <div className="flex items-baseline justify-between gap-3">
              <h1 className="font-display text-[26px] sm:text-[28px] font-extrabold tracking-[-0.02em] text-ink leading-tight">
                {isDayDone ? 'Done for today' : 'Do this'}
              </h1>
              <span className="text-[13px] font-semibold text-ink-muted tabular-nums">
                {completedTasks} of {totalTasks} checked
              </span>
            </div>

            {/* Unified white rounded mission card */}
            <div className="mt-3 bg-surface border-[2px] border-ink rounded-[24px] overflow-hidden">
              <ul className="divide-y divide-rule">
                {mission.map((task) => {
                  const label = getTaskLabel(task);
                  const isInteractiveJump =
                    (task.type === 'puzzles' || task.type === 'review_game') && !task.done;
                  const showLiveCount =
                    task.type === 'puzzles' && puzzlesSolvedToday > 0 && !task.done;

                  const badgeValue = task.done ? (
                    <Check className="w-4 h-4 stroke-[3] text-[#173428]" />
                  ) : task.type === 'puzzles' ? (
                    Math.max(0, task.count - puzzlesSolvedToday)
                  ) : (
                    `${getTaskMinutes(task)}`
                  );

                  return (
                    <li key={task.id} className="px-4 sm:px-5 py-4">
                      <div className="flex items-start gap-3.5">
                        {/* Main check toggle area */}
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          className="group flex items-start gap-3.5 text-left flex-1 min-w-0 min-h-[50px]"
                        >
                          <IconTile done={task.done}>
                            <TaskIcon type={task.type} />
                          </IconTile>
                          <div className="min-w-0 flex-1 pt-0.5">
                            <p
                              className={`font-display text-[19px] font-extrabold leading-[1.18] tracking-[-0.015em] ${
                                task.done ? 'line-through text-ink-subtle' : 'text-ink'
                              }`}
                            >
                              {label}
                            </p>
                            <p className="text-[13.5px] text-ink-muted mt-1 leading-snug">
                              {task.reason || `About ${getTaskMinutes(task)} min`}
                              {showLiveCount && (
                                <span className="ml-1.5 font-semibold text-club-ink tabular-nums">
                                  · {puzzlesSolvedToday}/{task.count} done
                                </span>
                              )}
                            </p>
                          </div>
                        </button>

                        {/* Right double-ring score badge + chevron action */}
                        <div className="flex items-center gap-1 shrink-0 pt-1">
                          <button
                            type="button"
                            onClick={() => onToggleTask(task.id)}
                            aria-label={task.done ? `Uncheck ${label}` : `Mark ${label} complete`}
                            className="rounded-full transition-transform active:scale-95"
                          >
                            <ScoreRing
                              tone={task.done ? 'emerald' : showLiveCount ? 'honey' : 'cream'}
                              value={badgeValue}
                            />
                          </button>

                          {isInteractiveJump && (
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate(
                                  task.type === 'puzzles' ? 'train' : 'log',
                                  task.focusTheme
                                )
                              }
                              aria-label={task.type === 'puzzles' ? 'Open puzzle trainer' : 'Open game log'}
                              className="min-h-[40px] min-w-[28px] flex items-center justify-center text-ink hover:translate-x-0.5 transition-transform"
                            >
                              <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Bottom action footer inside the card */}
              <div className="px-4 sm:px-5 py-3.5 bg-[#FDF9F1] border-t border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[13px] text-ink-muted">
                  {isDayDone
                    ? 'Streak updated. Tomorrow’s mission picks itself.'
                    : 'Tap any badge to check off, or tap the arrow to start.'}
                </p>

                <button
                  type="button"
                  onClick={onToggleDayDone}
                  className={`min-h-[44px] px-6 rounded-full text-[14px] font-bold inline-flex items-center justify-center gap-2 border-[2px] border-ink transition-all active:scale-[0.98] whitespace-nowrap ${
                    isDayDone
                      ? 'bg-club-soft text-club-ink hover:bg-[#D4EEE0]'
                      : 'bg-ink text-canvas hover:opacity-92'
                  }`}
                >
                  {isDayDone ? (
                    <>
                      <RotateCcw className="w-4 h-4 stroke-[2.3]" />
                      Completed · undo
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[2.8]" />
                      Mark day done
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Quick lesson card — inspired by "Had it? Rate it: Ceremonial Matcha Latte" */}
          <form
            onSubmit={handleSaveLesson}
            className="bg-surface border-[2px] border-ink rounded-[24px] p-5 space-y-4"
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-[17px] font-extrabold text-ink">
                Done practicing? Log one lesson
              </p>
              {lessonSaved && (
                <span className="text-xs font-bold text-club">Saved ✓</span>
              )}
            </div>

            {/* 5 adorable tactile stamp circles to pick the mistake tag */}
            <div className="flex items-center justify-between gap-2 max-w-sm" role="group" aria-label="Choose lesson tag">
              {QUICK_TAG_STAMPS.map(({ tag, label, glyph }) => (
                <div key={tag} className="flex flex-col items-center gap-1">
                  <StampCircle
                    active={lessonTag === tag}
                    label={label}
                    onClick={() => setLessonTag(tag)}
                  >
                    <span className="text-[17px] font-bold leading-none" aria-hidden="true">
                      {glyph}
                    </span>
                  </StampCircle>
                  <span className={`text-[10.5px] font-semibold leading-tight text-center ${
                    lessonTag === tag ? 'text-ink' : 'text-ink-subtle'
                  }`}>
                    {label.split(' ')[0]}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <input
                type="text"
                value={lessonText}
                onChange={(e) => setLessonText(e.target.value)}
                placeholder="One honest sentence about what happened..."
                aria-label="Lesson note"
                className="flex-1 min-h-[46px] px-4 rounded-full border-[1.75px] border-ink bg-[#FDF8EE] text-[14px] text-ink placeholder:text-ink-subtle"
              />
              <button
                type="submit"
                disabled={!lessonText.trim()}
                className="min-h-[46px] px-6 rounded-full bg-club border-[1.75px] border-ink text-club-ink text-[14px] font-extrabold disabled:opacity-45 hover:bg-club-hover transition-colors whitespace-nowrap"
              >
                Save note
              </button>
            </div>

            {/* Fallback select if user wants "other" */}
            <div className="sr-only">
              <select value={lessonTag} onChange={(e) => setLessonTag(e.target.value as JournalTag)}>
                {JOURNAL_TAGS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </form>
        </div>

        {/* Right column — Streak & quick weekly rhythm */}
        <aside className="lg:col-span-4 space-y-5">
          <div>
            <Squiggle className="mb-1.5" />
            <h2 className="font-display text-[22px] font-extrabold tracking-[-0.015em] text-ink">
              Streak
            </h2>

            <div className="mt-3 bg-surface border-[2px] border-ink rounded-[24px] p-5 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-semibold text-ink-muted">Current run</p>
                  <p className="font-display text-[38px] font-black leading-none text-ink tabular-nums mt-1">
                    {state.streak.current}
                    <span className="text-[16px] font-bold text-ink-muted ml-1.5">
                      {state.streak.current === 1 ? 'day' : 'days'}
                    </span>
                  </p>
                </div>
                <ScoreRing
                  size="lg"
                  tone={state.streak.current > 0 ? 'emerald' : 'cream'}
                  value={<Flame className="w-6 h-6 stroke-[2.2]" />}
                  ariaLabel={`Best streak ${state.streak.best} days`}
                />
              </div>

              <div className="grid grid-cols-7 gap-1.5" aria-label="Last 7 days">
                {last7.map((dKey) => {
                  const done = Boolean(state.days[dKey]?.completed);
                  const isToday = dKey === todayKey;
                  const dayNum = parseLocalDateKey(dKey).getDate();
                  return (
                    <div key={dKey} className="flex flex-col items-center gap-1">
                      <span className="text-[11px] font-bold text-ink-subtle">
                        {formatWeekdayShort(dKey).slice(0, 1)}
                      </span>
                      <div
                        title={`${dKey}: ${done ? 'Done' : isToday ? 'Today' : 'Open'}`}
                        className={`w-full aspect-square max-w-[36px] rounded-full border-[1.75px] flex items-center justify-center text-[12px] font-display font-extrabold tabular-nums ${
                          done
                            ? 'bg-club border-ink text-[#163024]'
                            : isToday
                            ? 'bg-warn-bg border-ink text-ink'
                            : 'bg-[#FDF6EA] border-ink/25 text-ink-subtle'
                        }`}
                      >
                        {done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : dayNum}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-rule grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[11px] font-semibold text-ink-muted">Best</p>
                  <p className="font-display text-[20px] font-extrabold text-ink tabular-nums">
                    {state.streak.best}
                  </p>
                </div>
                <div className="border-x border-rule">
                  <p className="text-[11px] font-semibold text-ink-muted">Accuracy</p>
                  <p className="font-display text-[20px] font-extrabold text-ink tabular-nums">
                    {accuracy === null ? '—' : `${accuracy}%`}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-ink-muted">Games</p>
                  <p className="font-display text-[20px] font-extrabold text-ink tabular-nums">
                    {state.games.length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
