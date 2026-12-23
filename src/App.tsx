import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  CalendarClock,
  History,
  Play,
  Square,
  Settings,
  ArrowRight,
} from 'lucide-react';
import type {
  AnnouncementLogEntry,
  ChimeId,
  ClockSettings,
  SettingsTabId,
  VoiceId,
} from './types/clock';
import { DEFAULT_SETTINGS } from './types/clock';
import {
  buildArabicTimePhrase,
  formatCountdown,
  formatDigitalTime,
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

const SETTINGS_TABS: Array<{ id: SettingsTabId; label: string; icon: typeof Mic }> = [
  { id: 'voices', label: 'الأصوات', icon: Mic },
  { id: 'schedule', label: 'الجدول والهدوء', icon: CalendarClock },
  { id: 'history', label: 'السجل', icon: History },
];

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [settings, setSettings] = useState<ClockSettings>(() => loadSettings());
  const [history, setHistory] = useState<AnnouncementLogEntry[]>(() => loadHistory());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>('voices');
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

  // Precision exact-second UI clock ticker: keeps digital digits and analog hands 100% in sync while visible
  useEffect(() => {
    let timeoutId: number | null = null;
    let active = true;

    const scheduleTick = () => {
      if (!active) return;
      const nowMs = Date.now();
      setNow(new Date(nowMs));
      const msToNextSecond = 1000 - (nowMs % 1000) + 8;
      timeoutId = window.setTimeout(scheduleTick, msToNextSecond);
    };

    const stopTicker = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    if (document.visibilityState === 'visible') {
      scheduleTick();
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        stopTicker();
        scheduleTick();
      } else {
        stopTicker();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      stopTicker();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Allow Escape key to return from settings back to the clock
  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen]);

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
    if (!nextChime) return;
    const urls = buildClipUrlsForTime(
      nextChime.getHours(),
      nextChime.getMinutes(),
      settings.voice,
      settings.phraseStyle
    );
    void preloadClips(urls);
  }, [nextChime, settings.voice, settings.phraseStyle]);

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
    if (!settings.enabled) return;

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
  }, [
    settings.enabled,
    settings.interval,
    settings.quietEnabled,
    settings.quietStartHour,
    settings.quietEndHour,
    speakTime,
  ]);

  // Unlock Web Audio cleanly on the first pointer or key interaction anywhere in the app
  useEffect(() => {
    const onFirstGesture = () => {
      unlockAudioEngine();
    };
    window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { once: true });
    return () => {
      stopCurrentSpeech();
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  const handleSplashComplete = useCallback(() => {
    setNow(new Date());
    setShowSplash(false);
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

  const countdownStr =
    nextChime && settings.enabled ? formatCountdown(nextChime.getTime() - now.getTime()) : null;
  const nextChimeLabel = nextChime ? formatDigitalTime(nextChime, false) : null;

  const activateButtonLabel =
    settings.interval === 60
      ? 'تفعيل النطق كل ساعة'
      : settings.interval === 30
      ? 'تفعيل النطق كل نصف ساعة'
      : 'تفعيل النطق كل ربع ساعة';

  return (
    <>
      {showSplash && (
        <EntryScreen
          onComplete={handleSplashComplete}
          onUserInteraction={unlockAudioEngine}
        />
      )}

      <div className="min-h-screen flex flex-col emerald-app-bg text-[var(--ink)] app-smooth-enter">
        {/* Clean Minimal Top Bar with Settings button */}
        <header className="sticky top-0 z-30 h-[60px] md:h-[68px] border-b border-[var(--border)] bg-[var(--canvas)]/90 backdrop-blur-md">
          <div className="max-w-4xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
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

            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton />

              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-expanded={settingsOpen}
                aria-label={settingsOpen ? 'العودة إلى الساعة' : 'فتح الإعدادات'}
                className={`min-h-[42px] px-3.5 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settingsOpen
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-strong)] bg-[var(--surface)]/80 text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                }`}
              >
                {settingsOpen ? (
                  <>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    <span>الساعة</span>
                  </>
                ) : (
                  <>
                    <Settings className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                    <span>الإعدادات</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Content: either clean Clock + Activation button, or full Settings panel */}
        <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center">
          {!settingsOpen ? (
            <section className="w-full max-w-lg mx-auto">
              <div className="w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-8 sm:px-9 sm:py-10 flex flex-col items-center">
                <ClockDial
                  now={now}
                  settings={settings}
                  nextChime={nextChime}
                  isSpeaking={isSpeaking}
                />

                <div className="mt-6 w-full text-center">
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

                {/* Clean subtle single-line status */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[var(--ink-muted)]">
                  <span>{settings.enabled ? 'مفعّل' : 'متوقف'}</span>
                  <span aria-hidden="true">·</span>
                  <span>صوت {selectedVoice.name}</span>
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

                {/* Single Activation Button */}
                <div className="mt-7 w-full">
                  <button
                    type="button"
                    onClick={handleToggleEnabled}
                    className={`w-full min-h-[54px] px-6 rounded-2xl text-sm sm:text-base font-semibold transition-all inline-flex items-center justify-center gap-2.5 active:scale-[0.99] cursor-pointer ${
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
                        <span>{activateButtonLabel}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>
          ) : (
            <section className="w-full max-w-3xl mx-auto self-start space-y-6 app-smooth-enter">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[var(--ink)]">الإعدادات</h1>
                  <p className="mt-1 text-xs sm:text-sm text-[var(--ink-muted)]">
                    اختر الصوت، معدل التكرار، ساعات الهدوء، أو راجع سجل النطق.
                  </p>
                </div>
              </div>

              {/* Clean segmented switcher inside Settings */}
              <div
                role="tablist"
                aria-label="أقسام الإعدادات"
                className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
              >
                {SETTINGS_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = settingsTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSettingsTab(tab.id)}
                      className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {settingsTab === 'voices' && (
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
              )}

              {settingsTab === 'schedule' && (
                <SchedulePanel settings={settings} onChange={updateSettings} />
              )}

              {settingsTab === 'history' && (
                <HistoryPanel
                  entries={history}
                  onReplay={handleReplayHistory}
                  onClear={() => setHistory([])}
                />
              )}
            </section>
          )}
        </main>

        {/* Engraved RED FOX footer attribution */}
        <footer className="pb-6 pt-3 flex flex-col items-center justify-center text-center">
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
      </div>
    </>
  );
}
