import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Mic, CalendarClock, History, Play, Square } from 'lucide-react';
import type {
  AnnouncementLogEntry,
  ChimeId,
  ClockSettings,
  TabId,
  VoiceId,
} from './types/clock';
import { DEFAULT_SETTINGS } from './types/clock';
import {
  buildArabicTimePhrase,
  formatCountdown,
  formatDigitalTime,
  formatHourLabel,
  getNextAnnouncementDate,
  isHourQuiet,
} from './lib/arabicTime';
import { getVoicePersona, VOICE_PERSONAS } from './lib/voices';
import {
  buildClipUrlsForTime,
  playEmbeddedOfflineTime,
  playPreChime,
  preloadClips,
  stopCurrentSpeech,
  unlockAudioEngine,
} from './lib/audioEngine';
import { ClockDial } from './components/ClockDial';
import { EntryScreen } from './components/EntryScreen';
import { PWAInstallButton } from './components/PWAInstallButton';
import { VoicePicker } from './components/VoicePicker';
import { SchedulePanel } from './components/SchedulePanel';
import { HistoryPanel } from './components/HistoryPanel';

const SETTINGS_STORAGE_KEY = 'arabic_talking_clock_settings_v4';
const HISTORY_STORAGE_KEY = 'arabic_talking_clock_history_v4';
const MAX_HISTORY_ITEMS = 40;

const VALID_VOICE_IDS = new Set<VoiceId>(VOICE_PERSONAS.map((v) => v.id));

function loadSettings(): ClockSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ClockSettings>;
    const safeVoice =
      parsed.voice && VALID_VOICE_IDS.has(parsed.voice) ? parsed.voice : DEFAULT_SETTINGS.voice;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      voice: safeVoice,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadHistory(): AnnouncementLogEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof Clock }> = [
  { id: 'clock', label: 'الساعة', icon: Clock },
  { id: 'voices', label: 'الأصوات', icon: Mic },
  { id: 'schedule', label: 'الجدول', icon: CalendarClock },
  { id: 'history', label: 'السجل', icon: History },
];

export default function App() {
  const [entered, setEntered] = useState(false);
  const [settings, setSettings] = useState<ClockSettings>(() => loadSettings());
  const [history, setHistory] = useState<AnnouncementLogEntry[]>(() => loadHistory());
  const [activeTab, setActiveTab] = useState<TabId>('clock');
  const [now, setNow] = useState<Date>(() => new Date());

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<VoiceId | null>(null);
  const [previewingChimeId, setPreviewingChimeId] = useState<ChimeId | null>(null);

  const lastTriggeredSlotRef = useRef<string | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Automatically follow the phone/system light or dark mode
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = (isDark: boolean) => {
      document.documentElement.classList.toggle('dark', isDark);
    };
    apply(mq.matches);
    const onChange = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Persist settings & history locally
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS)));
    } catch {
      // Ignore
    }
  }, [history]);

  // Low-resource UI clock ticker: runs only while the page is visible and entered
  useEffect(() => {
    if (!entered) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const intervalMs = prefersReduced ? 1000 : 500;
    let timerId: number | null = null;

    const startTicker = () => {
      if (timerId !== null) return;
      setNow(new Date());
      timerId = window.setInterval(() => setNow(new Date()), intervalMs);
    };

    const stopTicker = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    if (document.visibilityState === 'visible') {
      startTicker();
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        startTicker();
      } else {
        stopTicker();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopTicker();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [entered]);

  const updateSettings = useCallback((patch: Partial<ClockSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const nextChime = useMemo(() => getNextAnnouncementDate(now, settings), [now, settings]);

  const currentPhrase = useMemo(
    () => buildArabicTimePhrase(now, { phraseStyle: settings.phraseStyle }),
    [now.getMinutes(), now.getHours(), settings.phraseStyle]
  );

  const selectedVoice = useMemo(() => getVoicePersona(settings.voice), [settings.voice]);

  // Preload only the single upcoming announcement clips for minimal memory usage
  useEffect(() => {
    if (!entered || !nextChime) return;
    const urls = buildClipUrlsForTime(
      nextChime.getHours(),
      nextChime.getMinutes(),
      settings.voice,
      settings.phraseStyle
    );
    void preloadClips(urls);
  }, [entered, nextChime, settings.voice, settings.phraseStyle]);

  const appendHistory = useCallback((entry: Omit<AnnouncementLogEntry, 'id'>) => {
    setHistory((prev) =>
      [
        { ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` },
        ...prev,
      ].slice(0, MAX_HISTORY_ITEMS)
    );
  }, []);

  const speakTime = useCallback(
    async (
      hour24: number,
      minute: number,
      options: {
        voice?: VoiceId;
        source: AnnouncementLogEntry['source'];
        withChime?: boolean;
        logTimestamp?: number;
      }
    ) => {
      const s = settingsRef.current;
      const targetVoice = options.voice || s.voice;
      const persona = getVoicePersona(targetVoice);

      const sampleDate = new Date();
      sampleDate.setHours(hour24, minute, 0, 0);
      const phrase = buildArabicTimePhrase(sampleDate, { phraseStyle: s.phraseStyle });

      setIsSpeaking(true);
      try {
        unlockAudioEngine();

        if (options.withChime !== false && s.chime !== 'none') {
          await playPreChime(s.chime, s.volume);
        }

        await playEmbeddedOfflineTime({
          hour24,
          minute,
          voice: targetVoice,
          phraseStyle: s.phraseStyle,
          volume: s.volume,
          playbackRate: s.speechRate,
        });

        appendHistory({
          timestamp: options.logTimestamp ?? Date.now(),
          displayText: phrase.displayText,
          voiceName: persona.name,
          voiceId: targetVoice,
          hour: hour24,
          minute,
          source: options.source,
        });
      } finally {
        setIsSpeaking(false);
        setPreviewingVoiceId(null);
      }
    },
    [appendHistory]
  );

  // Single low-power exact-boundary timeout scheduler (zero polling in background!)
  useEffect(() => {
    if (!entered || !settings.enabled) return;

    let timeoutId: number | null = null;

    const triggerIfDue = () => {
      const current = new Date();
      const h = current.getHours();
      const m = current.getMinutes();
      const s = current.getSeconds();
      const cfg = settingsRef.current;

      if (m % cfg.interval === 0 && s <= 45 && !isHourQuiet(h, cfg)) {
        const slotKey = `${current.getFullYear()}-${current.getMonth() + 1}-${current.getDate()} ${h}:${m}`;
        if (lastTriggeredSlotRef.current !== slotKey) {
          lastTriggeredSlotRef.current = slotKey;
          const chimeDate = new Date(current);
          chimeDate.setSeconds(0, 0);
          void speakTime(h, m, {
            source: 'auto',
            withChime: true,
            logTimestamp: chimeDate.getTime(),
          });
        }
      }
    };

    const scheduleNext = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
      const next = getNextAnnouncementDate(new Date(), settingsRef.current);
      if (!next) return;
      const delayMs = Math.max(250, next.getTime() - Date.now() + 50);
      timeoutId = window.setTimeout(() => {
        triggerIfDue();
        setNow(new Date());
        scheduleNext();
      }, delayMs);
    };

    scheduleNext();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerIfDue();
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [entered, settings.enabled, settings.interval, settings.quietEnabled, settings.quietStartHour, settings.quietEndHour, speakTime]);

  useEffect(() => {
    return () => {
      stopCurrentSpeech();
    };
  }, []);

  const handleEnter = useCallback(() => {
    unlockAudioEngine();
    setNow(new Date());
    setEntered(true);
  }, []);

  const handleToggleEnabled = () => {
    const nextEnabled = !settings.enabled;
    if (nextEnabled) {
      unlockAudioEngine();
      const d = new Date();
      if (d.getMinutes() % settings.interval === 0) {
        lastTriggeredSlotRef.current = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()} ${d.getHours()}:${d.getMinutes()}`;
      }
    } else {
      stopCurrentSpeech();
      setIsSpeaking(false);
    }
    updateSettings({ enabled: nextEnabled });
  };

  const handlePreviewVoice = useCallback(
    (voiceId: VoiceId) => {
      const d = new Date();
      setPreviewingVoiceId(voiceId);
      void speakTime(d.getHours(), 0, {
        voice: voiceId,
        source: 'preview',
        withChime: false,
      });
    },
    [speakTime]
  );

  const handlePreviewChime = useCallback(async (chimeId: ChimeId) => {
    unlockAudioEngine();
    setPreviewingChimeId(chimeId);
    try {
      await playPreChime(chimeId, settingsRef.current.volume);
    } finally {
      setPreviewingChimeId(null);
    }
  }, []);

  const handleStopPreview = useCallback(() => {
    stopCurrentSpeech();
    setPreviewingVoiceId(null);
    setIsSpeaking(false);
  }, []);

  const handleReplayHistory = useCallback(
    (entry: AnnouncementLogEntry) => {
      void speakTime(entry.hour, entry.minute, {
        voice: entry.voiceId,
        source: 'preview',
        withChime: false,
      });
    },
    [speakTime]
  );

  if (!entered) {
    return <EntryScreen onEnter={handleEnter} />;
  }

  const countdownStr =
    nextChime && settings.enabled ? formatCountdown(nextChime.getTime() - now.getTime()) : null;
  const nextChimeLabel = nextChime ? formatDigitalTime(nextChime, false) : null;

  return (
    <div className="min-h-screen flex flex-col emerald-app-bg text-[var(--ink)]">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-30 h-[58px] md:h-[68px] border-b border-[var(--border)] bg-[var(--canvas)]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('clock')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src="/icons/clock-emblem.png"
              alt=""
              aria-hidden="true"
              className="w-9 h-9 rounded-xl border border-[var(--border-strong)] bg-[#07281E]"
            />
            <span className="font-display text-xl sm:text-2xl font-bold leading-none text-[var(--ink)]">
              الساعة الناطقة
            </span>
          </button>

          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                    active
                      ? 'text-[var(--ink)] border-[var(--accent)]'
                      : 'text-[var(--ink-muted)] border-transparent hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-28 md:pb-12">
        {/* CLOCK VIEW */}
        {activeTab === 'clock' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <section className="lg:col-span-7 flex flex-col items-center">
              <div className="w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-8 sm:px-8 sm:py-10 flex flex-col items-center">
                <ClockDial
                  now={now}
                  settings={settings}
                  nextChime={nextChime}
                  isSpeaking={isSpeaking}
                />

                <div className="mt-6 w-full max-w-lg text-center">
                  <p className="font-display text-xl sm:text-2xl leading-relaxed text-[var(--ink)]">
                    «{currentPhrase.displayText}»
                  </p>
                  {isSpeaking && (
                    <div
                      className="mt-3 flex items-center justify-center gap-1 h-5"
                      aria-hidden="true"
                    >
                      <span className="w-1 h-3 bg-[var(--accent)] rounded-full voice-bar" />
                      <span
                        className="w-1 h-5 bg-[var(--accent)] rounded-full voice-bar"
                        style={{ animationDelay: '0.15s' }}
                      />
                      <span
                        className="w-1 h-4 bg-[var(--accent)] rounded-full voice-bar"
                        style={{ animationDelay: '0.3s' }}
                      />
                      <span
                        className="w-1 h-3 bg-[var(--accent)] rounded-full voice-bar"
                        style={{ animationDelay: '0.45s' }}
                      />
                    </div>
                  )}
                </div>

                {/* Unboxed metadata line */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[var(--ink-muted)]">
                  <span>{settings.enabled ? 'النطق التلقائي مفعّل' : 'النطق التلقائي متوقف'}</span>
                  <span aria-hidden="true">·</span>
                  <span>صوت {selectedVoice.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>توقيت 12 ساعة</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--accent)] font-medium">مدمج بدون إنترنت</span>
                  {settings.enabled && nextChimeLabel && countdownStr && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        التالي{' '}
                        <span dir="ltr" className="font-mono-num text-[var(--accent)] font-medium">
                          {nextChimeLabel}
                        </span>{' '}
                        (بعد{' '}
                        <span dir="ltr" className="font-mono-num">
                          {countdownStr}
                        </span>
                        )
                      </span>
                    </>
                  )}
                </div>

                {/* Single primary action */}
                <div className="mt-7 w-full max-w-md">
                  <button
                    type="button"
                    onClick={handleToggleEnabled}
                    className={`w-full min-h-[52px] px-6 rounded-2xl text-sm sm:text-base font-semibold transition-all inline-flex items-center justify-center gap-2.5 active:scale-[0.99] cursor-pointer ${
                      settings.enabled
                        ? 'bg-[var(--surface-subtle)] border border-[var(--border-strong)] text-[var(--ink)] hover:border-[var(--accent)]'
                        : 'bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]'
                    }`}
                  >
                    {settings.enabled ? (
                      <>
                        <Square className="w-4 h-4" aria-hidden="true" />
                        <span>إيقاف النطق التلقائي</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>تفعيل النطق كل ساعة</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>

            {/* Quick Companion Controls */}
            <aside className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-6">
                <div className="pb-4 border-b border-[var(--border)]">
                  <h2 className="text-base font-semibold text-[var(--ink)]">إعدادات سريعة</h2>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    المظهر النهاري والليلي يتغيّر تلقائيًا حسب إعداد هاتفك.
                  </p>
                </div>

                {/* Repeat Interval quick segmented switch */}
                <div className="space-y-2.5">
                  <span className="text-xs font-medium text-[var(--ink-muted)]">تكرار النطق</span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)]">
                    {([60, 30, 15] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updateSettings({ interval: val })}
                        className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          settings.interval === val
                            ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {val === 60 ? 'كل ساعة' : val === 30 ? 'كل 30 د' : 'كل 15 د'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Embedded Male Voice Select */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--ink-muted)]">الصوت المختار</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('voices')}
                      className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      كل الأصوات الرجالية (5)
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {VOICE_PERSONAS.slice(0, 3).map((v) => {
                      const active = settings.voice === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => updateSettings({ voice: v.id })}
                          className={`min-h-[44px] px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]/55 text-[var(--ink)]'
                              : 'border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {v.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Volume Slider */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--ink-muted)]">مستوى الصوت</span>
                    <span className="font-mono-num text-[var(--ink)]">
                      {Math.round(settings.volume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={settings.volume}
                    onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
                    className="w-full brass-slider"
                    aria-label="مستوى الصوت"
                  />
                </div>

                {/* Quiet hours toggle */}
                <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[var(--ink)]">ساعات الهدوء</p>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      {settings.quietEnabled ? (
                        <>
                          صامت من{' '}
                          <span dir="ltr" className="font-mono-num">
                            {formatHourLabel(settings.quietStartHour)}
                          </span>{' '}
                          إلى{' '}
                          <span dir="ltr" className="font-mono-num">
                            {formatHourLabel(settings.quietEndHour)}
                          </span>
                        </>
                      ) : (
                        'الساعة تنطق طوال اليوم'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.quietEnabled}
                    onClick={() => updateSettings({ quietEnabled: !settings.quietEnabled })}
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
              </div>
            </aside>
          </div>
        )}

        {/* VOICES VIEW */}
        {activeTab === 'voices' && (
          <div className="max-w-3xl mx-auto">
            <VoicePicker
              settings={settings}
              isSpeaking={isSpeaking}
              previewingVoiceId={previewingVoiceId}
              previewingChimeId={previewingChimeId}
              onChange={updateSettings}
              onPreviewVoice={handlePreviewVoice}
              onPreviewChime={handlePreviewChime}
              onStopPreview={handleStopPreview}
            />
          </div>
        )}

        {/* SCHEDULE VIEW */}
        {activeTab === 'schedule' && (
          <div className="max-w-3xl mx-auto">
            <SchedulePanel settings={settings} onChange={updateSettings} />
          </div>
        )}

        {/* HISTORY VIEW */}
        {activeTab === 'history' && (
          <div className="max-w-3xl mx-auto">
            <HistoryPanel
              entries={history}
              onReplay={handleReplayHistory}
              onClear={() => setHistory([])}
            />
          </div>
        )}
      </main>

      {/* Subtle engraved RED FOX footer attribution */}
      <footer className="pb-24 md:pb-8 pt-4 flex flex-col items-center justify-center text-center">
        <div className="flex items-center gap-3 mb-2 w-40" aria-hidden="true">
          <span className="h-px flex-1 bg-gradient-to-l from-[var(--accent)]/45 to-transparent" />
          <span className="w-1.5 h-1.5 rotate-45 border border-[var(--accent)]/60" />
          <span className="h-px flex-1 bg-gradient-to-r from-[var(--accent)]/45 to-transparent" />
        </div>
        <div className="inline-flex items-center gap-2">
          <div className="w-7 h-7 rounded-full overflow-hidden border border-[var(--border-strong)] bg-[#06241B] shrink-0">
            <img
              src="/icons/red-fox-emblem.png"
              alt="RED FOX"
              className="w-full h-full object-cover"
            />
          </div>
          <span className="text-xs text-[var(--ink-muted)]">من تطوير</span>
          <span
            dir="ltr"
            className="text-xs font-semibold tracking-[0.22em] text-[var(--accent)]"
          >
            RED FOX
          </span>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 items-center h-[58px]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
