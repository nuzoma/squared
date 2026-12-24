import { useRef, useState } from 'react';
import { Download, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { ChessHabitState, DailyMinutes } from '../types';
import { validateAndMigrateState } from '../lib/storage';

interface SettingsModalProps {
  open: boolean;
  state: ChessHabitState;
  todayKey: string;
  onClose: () => void;
  onChangeMinutes: (minutes: DailyMinutes) => void;
  onRegenerateToday: () => void;
  onImportState: (newState: ChessHabitState) => void;
  onResetAll: () => void;
}

const MINUTE_OPTIONS: DailyMinutes[] = [10, 15, 20];

export function SettingsModal({
  open,
  state,
  todayKey,
  onClose,
  onChangeMinutes,
  onRegenerateToday,
  onImportState,
  onResetAll,
}: SettingsModalProps) {
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; message: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleExportDownload = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess-habit-${todayKey}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setFeedback({ kind: 'ok', message: `Exported chess-habit-${todayKey}.json.` });
  };

  const applyImportJson = (rawText: string) => {
    try {
      const parsed: unknown = JSON.parse(rawText);
      const result = validateAndMigrateState(parsed);
      if (!result.ok) {
        setFeedback({ kind: 'error', message: result.error });
        return;
      }
      onImportState(result.state);
      setImportText('');
      setFeedback({ kind: 'ok', message: 'Backup restored successfully.' });
    } catch {
      setFeedback({ kind: 'error', message: 'Could not parse JSON. Check the file format and try again.' });
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      applyImportJson(String(reader.result || ''));
      e.target.value = '';
    };
    reader.onerror = () => {
      setFeedback({ kind: 'error', message: 'Failed to read the selected file.' });
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#332724]/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-canvas rounded-t-[28px] sm:rounded-[28px] border-[2px] border-ink shadow-[4px_5px_0_#332724] p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-rule pb-4">
          <h2 id="settings-title" className="font-display text-[24px] font-extrabold text-ink">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-11 h-11 flex items-center justify-center rounded-full border-[1.75px] border-ink bg-surface text-ink hover:bg-surface-muted transition-colors"
          >
            <X className="w-5 h-5 stroke-[2.2]" />
          </button>
        </div>

        {/* Daily time budget */}
        <section className="space-y-3">
          <div>
            <h3 className="font-display text-[16px] font-extrabold text-ink">Daily time budget</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Keep sessions tiny so you show up even on busy days.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {MINUTE_OPTIONS.map((mins) => {
              const active = state.settings.dailyMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onChangeMinutes(mins)}
                  className={`min-h-[46px] rounded-full border-[1.75px] border-ink text-sm font-display font-extrabold tabular-nums transition-colors ${
                    active
                      ? 'bg-ink text-canvas'
                      : 'bg-surface text-ink hover:bg-surface-muted'
                  }`}
                >
                  {mins} min
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              onRegenerateToday();
              setFeedback({ kind: 'ok', message: 'Today’s mission refreshed.' });
            }}
            className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-bold text-club-ink underline underline-offset-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh today’s mission
          </button>
        </section>

        {/* Export / Import */}
        <section className="space-y-3 pt-4 border-t border-rule">
          <div>
            <h3 className="font-display text-[16px] font-extrabold text-ink">Backup & restore</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Stored locally under <code className="font-mono text-ink">chesshabit.v1</code>. Export JSON anytime.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportDownload}
              className="flex-1 min-w-[140px] min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-surface text-ink text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-surface-muted transition-colors"
            >
              <Download className="w-4 h-4" />
              Export JSON
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 min-w-[140px] min-h-[44px] px-4 rounded-full border-[1.75px] border-ink bg-surface text-ink text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-surface-muted transition-colors"
            >
              <Upload className="w-4 h-4" />
              Import file
            </button>
          </div>

          <div className="space-y-2 pt-1">
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={3}
              placeholder="Or paste exported JSON backup here..."
              aria-label="Paste JSON backup"
              className="w-full p-3.5 rounded-[16px] border-[1.75px] border-ink bg-surface text-xs font-mono text-ink placeholder:text-ink-subtle resize-y"
            />
            {importText.trim() && (
              <button
                type="button"
                onClick={() => applyImportJson(importText)}
                className="min-h-[44px] px-5 rounded-full bg-ink text-canvas text-sm font-bold hover:opacity-92 transition-opacity"
              >
                Restore pasted JSON
              </button>
            )}
          </div>

          {feedback && (
            <p
              role="status"
              className={`px-4 py-2.5 rounded-[14px] border-[1.75px] border-ink text-xs font-bold ${
                feedback.kind === 'ok'
                  ? 'bg-club-soft text-club-ink'
                  : 'bg-danger-soft text-danger'
              }`}
            >
              {feedback.message}
            </p>
          )}
        </section>

        {/* Danger zone */}
        <section className="space-y-3 pt-4 border-t border-rule">
          <h3 className="font-display text-[16px] font-extrabold text-ink">Reset data</h3>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-5 rounded-full border-[1.75px] border-danger bg-surface text-danger text-sm font-bold inline-flex items-center gap-2 hover:bg-danger-soft transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Erase all progress
            </button>
          ) : (
            <div className="p-4 rounded-[18px] bg-danger-soft border-[1.75px] border-ink space-y-3">
              <p className="text-xs text-danger font-bold">
                This permanently clears your streak, puzzles, games, and notes from this browser.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                    setFeedback({ kind: 'ok', message: 'All data cleared. Fresh start!' });
                  }}
                  className="min-h-[44px] px-5 rounded-full bg-danger border-[1.75px] border-ink text-white text-sm font-bold hover:opacity-92"
                >
                  Confirm erase
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] px-5 rounded-full border-[1.75px] border-ink bg-surface text-ink text-sm font-bold"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
