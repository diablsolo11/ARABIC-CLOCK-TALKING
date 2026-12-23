import { Play, Trash2, Clock } from 'lucide-react';
import type { AnnouncementLogEntry } from '../types/clock';
import { formatDigitalTime } from '../lib/arabicTime';

interface HistoryPanelProps {
  entries: AnnouncementLogEntry[];
  onReplay: (entry: AnnouncementLogEntry) => void;
  onClear: () => void;
}

const SOURCE_LABELS: Record<AnnouncementLogEntry['source'], string> = {
  auto: 'تلقائي',
  preview: 'تجربة',
};

export function HistoryPanel({ entries, onReplay, onClear }: HistoryPanelProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[var(--ink)]">سجل التنبيهات الصوتية</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            آخر الأوقات التي نطقتها الساعة على هذا الجهاز.
          </p>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-[40px] px-3 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--danger)] hover:border-[var(--danger)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>مسح السجل</span>
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 flex flex-col items-center justify-center text-center">
          <Clock className="w-8 h-8 text-[var(--ink-soft)] mb-3" aria-hidden="true" />
          <p className="text-sm font-medium text-[var(--ink)]">لا توجد تنبيهات مسجلة بعد</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)] max-w-xs leading-relaxed">
            فعّل النطق التلقائي لتظهر الساعات المنطوقة هنا.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          {entries.map((entry) => {
            const time = formatDigitalTime(new Date(entry.timestamp), false);
            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5 hover:bg-[var(--surface-subtle)]/40 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-[var(--ink)] leading-relaxed">{entry.displayText}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                    <span dir="ltr" className="font-mono-num">
                      {time}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.voiceName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{SOURCE_LABELS[entry.source]}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onReplay(entry)}
                  aria-label={`إعادة سماع ${entry.displayText}`}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--accent)] hover:border-[var(--accent)] shrink-0 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
