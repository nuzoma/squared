import { useState } from 'react';
import { Check } from 'lucide-react';
import { ChessHabitState, JournalTag } from '../types';
import {
  formatReadableDate,
  formatShortDate,
  formatWeekdayShort,
  getLastNDates,
  isSameMonth,
  parseLocalDateKey,
} from '../lib/dates';
import { ScoreRing, Squiggle } from './MatchaUI';

interface ProgressViewProps {
  state: ChessHabitState;
  todayKey: string;
}

export function ProgressView({ state, todayKey }: ProgressViewProps) {
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);

  const last14 = getLastNDates(todayKey, 14);
  const gamesPlayed = state.games.length;
  const gamesReviewed = state.games.filter((g) => g.reviewed).length;
  const puzzlesAttempted = state.puzzles.attempted;
  const puzzlesCorrect = state.puzzles.correct;
  const accuracy =
    puzzlesAttempted > 0 ? Math.round((puzzlesCorrect / puzzlesAttempted) * 100) : null;

  const tagCounts: Partial<Record<JournalTag, number>> = {};
  for (const entry of state.journal) {
    if (isSameMonth(entry.date, todayKey)) {
      tagCounts[entry.tag] = (tagCounts[entry.tag] || 0) + 1;
    }
  }
  const topTags = Object.entries(tagCounts)
    .map(([tag, count]) => ({ tag: tag as JournalTag, count: count || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
  const maxTagCount = topTags[0]?.count || 1;
  const totalMonthNotes = Object.values(tagCounts).reduce((sum, n) => sum + (n || 0), 0);

  const doneInLast14 = last14.filter((d) => Boolean(state.days[d]?.completed)).length;
  const selectedRecord = state.days[selectedDay];

  return (
    <div className="space-y-6">
      <div>
        <Squiggle className="mb-1.5" />
        <h1 className="font-display text-[26px] font-extrabold text-ink">Your stats</h1>
      </div>

      {/* 4 tactile stat cards with double-ring score badges */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-surface border-[2px] border-ink rounded-[22px] p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-ink-muted">Streak</p>
            <p className="text-[11px] text-ink-subtle mt-1">Current run</p>
          </div>
          <ScoreRing
            tone={state.streak.current > 0 ? 'emerald' : 'cream'}
            value={state.streak.current}
          />
        </div>

        <div className="bg-surface border-[2px] border-ink rounded-[22px] p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-ink-muted">Best</p>
            <p className="text-[11px] text-ink-subtle mt-1">
              {state.streak.lastDoneDate ? formatShortDate(state.streak.lastDoneDate) : 'Day 1'}
            </p>
          </div>
          <ScoreRing tone={state.streak.best > 0 ? 'emerald' : 'cream'} value={state.streak.best} />
        </div>

        <div className="bg-surface border-[2px] border-ink rounded-[22px] p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-ink-muted">Accuracy</p>
            <p className="text-[11px] text-ink-subtle font-mono tabular-nums mt-1">
              {puzzlesCorrect}/{puzzlesAttempted}
            </p>
          </div>
          <ScoreRing
            tone={accuracy !== null && accuracy >= 70 ? 'emerald' : accuracy !== null ? 'honey' : 'cream'}
            value={accuracy === null ? '–' : accuracy}
          />
        </div>

        <div className="bg-surface border-[2px] border-ink rounded-[22px] p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-ink-muted">Games</p>
            <p className="text-[11px] text-ink-subtle font-mono tabular-nums mt-1">
              {gamesReviewed} rev.
            </p>
          </div>
          <ScoreRing tone={gamesPlayed > 0 ? 'emerald' : 'cream'} value={gamesPlayed} />
        </div>
      </div>

      {/* 14-day grid + Top tags */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <Squiggle className="mb-1.5" />
          <div className="flex items-baseline justify-between mb-2.5">
            <h2 className="font-display text-[22px] font-extrabold text-ink">Last 14 days</h2>
            <span className="text-xs font-bold text-ink-muted tabular-nums">
              {doneInLast14} / 14 done
            </span>
          </div>

          <section className="bg-surface border-[2px] border-ink rounded-[24px] p-5 space-y-4">
            <div className="grid grid-cols-7 gap-2">
              {last14.map((dKey) => {
                const record = state.days[dKey];
                const done = Boolean(record?.completed);
                const isToday = dKey === todayKey;
                const isSelected = dKey === selectedDay;
                const dayNum = parseLocalDateKey(dKey).getDate();

                return (
                  <button
                    key={dKey}
                    type="button"
                    onClick={() => setSelectedDay(dKey)}
                    aria-label={`${formatReadableDate(dKey)}: ${done ? 'Completed' : isToday ? 'Today' : 'Open'}`}
                    className={`flex flex-col items-center justify-center min-h-[56px] rounded-[14px] border-[1.75px] transition-all ${
                      done
                        ? 'bg-club border-ink text-[#163024]'
                        : isToday
                        ? 'bg-warn-bg border-ink text-ink'
                        : 'bg-[#FDF6EA] border-ink/20 text-ink-muted hover:border-ink/50'
                    } ${isSelected ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`}
                  >
                    <span className={`text-[10px] font-bold uppercase ${done ? 'text-[#163024]/75' : 'text-ink-subtle'}`}>
                      {formatWeekdayShort(dKey).slice(0, 2)}
                    </span>
                    <span className="font-display text-[14px] font-extrabold tabular-nums mt-0.5 flex items-center gap-0.5">
                      {done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : null}
                      {dayNum}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3.5 border-t border-rule flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="font-display font-bold text-ink">
                {formatReadableDate(selectedDay)}
              </span>
              <span className="text-xs font-mono text-ink-muted tabular-nums">
                {selectedRecord
                  ? selectedRecord.completed
                    ? `Done · ${selectedRecord.mission.filter((t) => t.done).length}/${selectedRecord.mission.length} tasks`
                    : `Open · ${selectedRecord.mission.filter((t) => t.done).length}/${selectedRecord.mission.length} tasks`
                  : 'No session'}
              </span>
            </div>
          </section>
        </div>

        <div className="lg:col-span-5">
          <Squiggle className="mb-1.5" />
          <div className="flex items-baseline justify-between mb-2.5">
            <h2 className="font-display text-[22px] font-extrabold text-ink">Top tags</h2>
            <span className="text-xs font-bold text-ink-muted tabular-nums">
              {totalMonthNotes} this month
            </span>
          </div>

          <section className="bg-surface border-[2px] border-ink rounded-[24px] p-5 space-y-4">
            {topTags.length === 0 ? (
              <p className="text-sm text-ink-muted py-4">
                Add a few tagged lessons in Log to see your recurring patterns here.
              </p>
            ) : (
              <ul className="space-y-3.5">
                {topTags.map(({ tag, count }) => (
                  <li key={tag} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="capitalize font-bold text-ink">{tag}</span>
                      <span className="font-mono text-xs font-semibold text-ink-muted tabular-nums">
                        {count}
                      </span>
                    </div>
                    <div className="h-3.5 w-full bg-[#FDF6EA] border-[1.5px] border-ink rounded-full overflow-hidden">
                      <div
                        className="h-full bg-club rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(14, Math.round((count / maxTagCount) * 100))}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <p className="pt-3 border-t border-rule text-xs text-ink-muted leading-relaxed">
              {tagCounts['hanging pieces'] && tagCounts['hanging pieces'] >= 2
                ? 'Your daily mission is focusing on hanging pieces based on your recent notes.'
                : 'Tip: 2+ "hanging pieces" notes in 14 days shifts tomorrow’s mission to focus on them.'}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
