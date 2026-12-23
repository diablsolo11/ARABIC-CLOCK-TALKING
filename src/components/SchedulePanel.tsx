import type { ClockSettings, IntervalMinutes } from '../types/clock';
import { formatHourLabel } from '../lib/arabicTime';

interface SchedulePanelProps {
  settings: ClockSettings;
  onChange: (patch: Partial<ClockSettings>) => void;
}

const INTERVAL_OPTIONS: Array<{ value: IntervalMinutes; label: string; sub: string }> = [
  { value: 60, label: 'كل ساعة', sub: 'عند رأس كل ساعة (:00)' },
  { value: 30, label: 'كل نصف ساعة', sub: 'عند :00 و :30' },
  { value: 15, label: 'كل ربع ساعة', sub: 'عند :00 و :15 و :30 و :45' },
];

export function SchedulePanel({ settings, onChange }: SchedulePanelProps) {
  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="space-y-8">
      {/* Repeat Interval */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--ink)]">معدل التكرار</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            حدد كل كم دقيقة تنطق الساعة بالوقت بتوقيت 12 ساعة.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {INTERVAL_OPTIONS.map((opt) => {
            const active = settings.interval === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ interval: opt.value })}
                className={`text-right p-4 rounded-2xl border transition-colors min-h-[76px] cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/55'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span className="block text-sm font-semibold text-[var(--ink)]">{opt.label}</span>
                <span className="block mt-1 text-xs text-[var(--ink-muted)]">{opt.sub}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quiet Hours */}
      <section className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--ink)]">ساعات الهدوء</h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              يتوقف النطق التلقائي خلال هذه الفترة للراحة والهدوء.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.quietEnabled}
            onClick={() => onChange({ quietEnabled: !settings.quietEnabled })}
            className={`min-h-[34px] w-14 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
              settings.quietEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
            }`}
          >
            <span
              className={`block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                settings.quietEnabled ? '-translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {settings.quietEnabled && (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--ink-muted)]">يبدأ الهدوء عند</span>
              <select
                value={settings.quietStartHour}
                onChange={(e) => onChange({ quietStartHour: Number(e.target.value) })}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--canvas)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] font-mono-num"
              >
                {hours.map((h) => (
                  <option key={h} value={h}>
                    {formatHourLabel(h)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--ink-muted)]">ينتهي الهدوء عند</span>
              <select
                value={settings.quietEndHour}
                onChange={(e) => onChange({ quietEndHour: Number(e.target.value) })}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--canvas)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] font-mono-num"
              >
                {hours.map((h) => (
                  <option key={h} value={h}>
                    {formatHourLabel(h)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </section>

      {/* Honest low-resource & background note */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/60 p-5 space-y-2">
        <h3 className="text-sm font-semibold text-[var(--ink)]">أداء خفيف على الهاتف</h3>
        <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
          تستخدم الساعة مؤقتًا دقيقًا واحدًا للموعد القادم وتوقف حركة العقارب عند إخفاء الشاشة
          لتوفير البطارية والذاكرة. يمكنك تثبيت التطبيق على الشاشة الرئيسية للوصول السريع والعمل
          بدون إنترنت.
        </p>
        <p className="text-xs text-[var(--ink-soft)] leading-relaxed">
          ملاحظة تقنية: لأن التطبيق يعمل عبر المتصفح، فإن أنظمة أندرويد وiOS توقف تطبيقات الويب
          عند إطفاء الهاتف أو مسح الذاكرة؛ وللتشغيل الإلزامي بعد مسح الرامات يتطلب الأمر تطبيق
          أندرويد أصليًا.
        </p>
      </section>
    </div>
  );
}
