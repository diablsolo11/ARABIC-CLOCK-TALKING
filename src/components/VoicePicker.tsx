import { Play, Square, Volume2, Bell } from 'lucide-react';
import type { ChimeId, ClockSettings, PhraseStyleId, VoiceId } from '../types/clock';
import { CHIME_OPTIONS, PHRASE_STYLES, VOICE_PERSONAS } from '../lib/voices';

interface VoicePickerProps {
  settings: ClockSettings;
  isSpeaking: boolean;
  previewingVoiceId: VoiceId | null;
  previewingChimeId: ChimeId | null;
  onChange: (patch: Partial<ClockSettings>) => void;
  onPreviewVoice: (voiceId: VoiceId) => void;
  onPreviewChime: (chimeId: ChimeId) => void;
  onStopPreview: () => void;
}

export function VoicePicker({
  settings,
  isSpeaking,
  previewingVoiceId,
  previewingChimeId,
  onChange,
  onPreviewVoice,
  onPreviewChime,
  onStopPreview,
}: VoicePickerProps) {
  return (
    <div className="space-y-8">
      {/* Voice Personas — all 5 male voices embedded offline */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--ink)]">الأصوات الرجالية المدمجة (بدون إنترنت)</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)] leading-relaxed">
            خمسة أصوات رجالية مدمجة بالكامل داخل التطبيق تنطق الساعة فقط بوضوح تام، دون إنترنت أو إطالة.
          </p>
        </div>

        <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          {VOICE_PERSONAS.map((persona) => {
            const isSelected = settings.voice === persona.id;
            const isPreviewing = previewingVoiceId === persona.id && isSpeaking;

            return (
              <div
                key={persona.id}
                className={`flex items-center justify-between gap-4 px-4 py-4 sm:px-5 transition-colors ${
                  isSelected ? 'bg-[var(--accent-soft)]/50' : 'hover:bg-[var(--surface-subtle)]/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onChange({ voice: persona.id })}
                  className="flex-1 text-right min-h-[44px] flex flex-col justify-center cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-[var(--ink)]">{persona.name}</span>
                    <span aria-hidden="true" className="text-[var(--ink-soft)]">·</span>
                    <span className="text-[var(--ink-muted)]">رجالي</span>
                    <span aria-hidden="true" className="text-[var(--ink-soft)]">·</span>
                    <span className="text-[var(--ink-muted)]">{persona.accent}</span>
                    {isSelected && (
                      <>
                        <span aria-hidden="true" className="text-[var(--ink-soft)]">·</span>
                        <span className="text-[var(--accent)] font-medium">مختار</span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                    {persona.description}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => (isPreviewing ? onStopPreview() : onPreviewVoice(persona.id))}
                  className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isPreviewing
                      ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-strong)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                  }`}
                  aria-label={
                    isPreviewing ? `إيقاف تجربة صوت ${persona.name}` : `تجربة صوت ${persona.name}`
                  }
                >
                  {isPreviewing ? (
                    <>
                      <Square className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>إيقاف</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>استمع</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Phrase Style */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--ink)]">أسلوب نطق الوقت</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            اختر الصياغة العربية الأقرب لذوقك — جميع الأساليب مدمجة وتعمل بدون إنترنت.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PHRASE_STYLES.map((style) => {
            const active = settings.phraseStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => onChange({ phraseStyle: style.id as PhraseStyleId })}
                className={`text-right p-4 rounded-2xl border transition-colors min-h-[76px] cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/55'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--ink)]">{style.label}</span>
                  {active && <span className="text-xs font-medium text-[var(--accent)]">مختار</span>}
                </div>
                <p className="mt-1.5 text-xs text-[var(--ink-muted)] leading-relaxed">
                  {style.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pre-chime selection */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--ink)]">نغمة التنبيه قبل الكلام</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            تنبيه هادئ يُسمع قبل بدء الصوت حتى لا تفوتك بداية الساعة.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CHIME_OPTIONS.map((chime) => {
            const active = settings.chime === chime.id;
            const isPlaying = previewingChimeId === chime.id;
            return (
              <div
                key={chime.id}
                className={`flex items-center justify-between gap-2 p-3.5 rounded-2xl border transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onChange({ chime: chime.id })}
                  className="flex-1 text-right min-h-[44px] cursor-pointer"
                >
                  <span className="block text-sm font-medium text-[var(--ink)]">{chime.label}</span>
                  <span className="block mt-0.5 text-xs text-[var(--ink-muted)]">
                    {chime.description}
                  </span>
                </button>
                {chime.id !== 'none' && (
                  <button
                    type="button"
                    onClick={() => onPreviewChime(chime.id)}
                    aria-label={`تشغيل ${chime.label}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--accent)] hover:border-[var(--accent)] shrink-0 cursor-pointer"
                  >
                    {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Bell className="w-4 h-4" />}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Volume & Speed */}
      <section className="space-y-5 pt-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-[var(--ink)] flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              مستوى الصوت
            </span>
            <span className="font-mono-num text-xs text-[var(--ink-muted)]">
              {Math.round(settings.volume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={settings.volume}
            onChange={(e) => onChange({ volume: Number(e.target.value) })}
            className="w-full brass-slider"
            aria-label="مستوى الصوت"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-[var(--ink)]">سرعة النطق</span>
            <span className="font-mono-num text-xs text-[var(--ink-muted)]" dir="ltr">
              {settings.speechRate.toFixed(2)}×
            </span>
          </div>
          <input
            type="range"
            min={0.85}
            max={1.2}
            step={0.05}
            value={settings.speechRate}
            onChange={(e) => onChange({ speechRate: Number(e.target.value) })}
            className="w-full brass-slider"
            aria-label="سرعة النطق"
          />
          <div className="flex items-center justify-between text-[11px] text-[var(--ink-soft)]">
            <span>أبطأ وأوضح</span>
            <span>طبيعي</span>
            <span>أسرع</span>
          </div>
        </div>
      </section>
    </div>
  );
}
