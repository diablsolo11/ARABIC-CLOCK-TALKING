import { Sparkles, Check } from 'lucide-react';

export interface AppUpdateEntry {
  version: string;
  dateLabel: string;
  title: string;
  changes: string[];
}

export const CURRENT_APP_VERSION = '1.8';

export const APP_UPDATES: AppUpdateEntry[] = [
  {
    version: '1.8',
    dateLabel: 'التحديث الحالي',
    title: 'استجابة سلسة للإعدادات وفحص الصامت عند التفعيل',
    changes: [
      'إصلاح استجابة التمرير وأشرطة التحكم في الإعدادات لتعمل بحرية تامة دون أي تجمّد.',
      'فصل الإعدادات عن وضع الهاتف بحيث يمكنك التعديل وتجربة الأصوات دائمًا، مع اقتصار فحص وضع الصامت والوضع العام على النطق التلقائي عند تفعيل الساعة.',
    ],
  },
  {
    version: '1.7',
    dateLabel: 'تحديث سابق',
    title: 'احترام وضع الصامت والاهتزاز تلقائيًا',
    changes: [
      'إيقاف نطق الساعة تلقائيًا عندما يكون الهاتف في وضع الصامت أو الاهتزاز، واستئناف النطق فور عودة الهاتف إلى الوضع العام.',
    ],
  },
  {
    version: '1.6',
    dateLabel: 'تحديث سابق',
    title: 'لافتة التحديثات عند الدخول وتوقيع التطبيق',
    changes: [
      'عرض لافتة التحديثات فور الدخول إلى التطبيق لتبقى ظاهرة حتى الضغط على «فهمت».',
      'دعم توقيع نسخة الأندرويد الرسمية (Signed Release APK) عبر مفتاح التوقيع الخاص.',
    ],
  },
  {
    version: '1.5',
    dateLabel: 'تحديث سابق',
    title: 'تلاؤم كامل مع جميع الهواتف',
    changes: [
      'ضبط أبعاد الساعة والواجهة الافتتاحية لتتطابق بسلاسة مع مختلف أحجام الشاشات والحواف الآمنة.',
      'تنظيم الشاشة الرئيسية لتعرض الساعة وزر التفعيل فقط مع نقل كافة الإعدادات إلى الزر العلوي.',
      'مزامنة عقارب الساعة والأرقام الرقمية للعمل معًا بدقة عند بداية كل ثانية.',
    ],
  },
  {
    version: '1.4',
    dateLabel: 'تحديث سابق',
    title: 'واجهة دخول متحركة بدون أزرار إضافية',
    changes: [
      'إزالة زر الدخول واستبداله بشاشة افتتاحية متحركة تنساب تلقائيًا إلى التطبيق.',
    ],
  },
  {
    version: '1.3',
    dateLabel: 'تحديث سابق',
    title: 'توقيت 12 ساعة وتصميم الزمرد والذهب',
    changes: [
      'توحيد العرض والنطق على نظام 12 ساعة وإزالة كلمة «تمامًا» وكلمات الفترات.',
      'اعتماد التصميم الزمردي والذهبي المعتّق مع شعار الساعة وشعار RED FOX المحفورين.',
      'تكيّف تلقائي مع الوضع النهاري والليلي حسب إعداد الهاتف.',
    ],
  },
  {
    version: '1.2',
    dateLabel: 'تحديث سابق',
    title: 'أصوات رجالية مدمجة بدون إنترنت',
    changes: [
      'دمج 5 أصوات رجالية عربية واضحة (إسماعيل، طارق، جمال، تيم، وعمر) تعمل بدون إنترنت نهائيًا.',
    ],
  },
];

interface UpdatesBannerProps {
  open: boolean;
  onAcknowledge: (version: string) => void;
}

export function UpdatesBanner({ open, onAcknowledge }: UpdatesBannerProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="updates-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#041812]/80 backdrop-blur-md px-safe pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] app-smooth-enter"
    >
      <div className="w-full max-w-md max-h-[86dvh] flex flex-col rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl overflow-hidden">
        {/* Top engraved header */}
        <div className="px-5 pt-5 pb-4 border-b border-[var(--border)] bg-[var(--surface-subtle)]/40 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>الإصدار {CURRENT_APP_VERSION}</span>
          </div>
          <h2
            id="updates-modal-title"
            className="mt-2.5 font-display text-xl sm:text-2xl font-bold text-[var(--ink)]"
          >
            سجل التحديثات والتحسينات
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--ink-muted)]">
            ملخص كل ما أُضيف وتم تحسينه في التطبيق:
          </p>
        </div>

        {/* Scrollable updates list */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {APP_UPDATES.map((item, idx) => {
            const isLatest = idx === 0;
            return (
              <div
                key={item.version}
                className={`rounded-2xl border p-3.5 space-y-2 ${
                  isLatest
                    ? 'border-[var(--accent)]/45 bg-[var(--accent-soft)]/50'
                    : 'border-[var(--border)] bg-[var(--surface-subtle)]/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-semibold text-[var(--ink)]">
                    الإصدار {item.version} — {item.title}
                  </span>
                  <span
                    className={`text-[11px] font-medium shrink-0 ${
                      isLatest ? 'text-[var(--accent)]' : 'text-[var(--ink-soft)]'
                    }`}
                  >
                    {item.dateLabel}
                  </span>
                </div>
                <ul className="space-y-1.5 pr-1 text-xs sm:text-[13px] text-[var(--ink-muted)] list-disc list-inside leading-relaxed">
                  {item.changes.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Fixed bottom button: only way to dismiss */}
        <div className="px-5 py-4 border-t border-[var(--border)] bg-[var(--surface)] shrink-0">
          <button
            type="button"
            onClick={() => onAcknowledge(CURRENT_APP_VERSION)}
            className="w-full min-h-[50px] px-6 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer shadow-sm"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>فهمت</span>
          </button>
        </div>
      </div>
    </div>
  );
}
