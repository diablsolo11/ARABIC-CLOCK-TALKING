import { useEffect, useRef, useState } from 'react';

interface EntryScreenProps {
  onComplete: () => void;
  onUserInteraction?: () => void;
}

const SPLASH_HOLD_MS = 2150;
const SPLASH_EXIT_MS = 520;

export function EntryScreen({ onComplete, onUserInteraction }: EntryScreenProps) {
  const [exiting, setExiting] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const holdMs = prefersReduced ? 900 : SPLASH_HOLD_MS;
    const exitMs = prefersReduced ? 220 : SPLASH_EXIT_MS;

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, holdMs);

    const doneTimer = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }, holdMs + exitMs);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const handleEarlySkip = () => {
    onUserInteraction?.();
    if (exiting || completedRef.current) return;
    setExiting(true);
    window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }, 360);
  };

  return (
    <div
      onClick={handleEarlySkip}
      className={`fixed inset-0 z-50 h-[100dvh] w-full overflow-hidden emerald-splash-bg text-[#F5F0E3] flex flex-col items-center justify-between px-safe pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none transition-all duration-500 ease-out ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      aria-label="واجهة افتتاحية الساعة الناطقة"
    >
      {/* Subtle hairline antique-gold rounded outer frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-[max(0.75rem,env(safe-area-inset-top))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:inset-5 rounded-[26px] sm:rounded-[34px] border border-[#D8B467]/22"
      />
      {/* Bottom centered gold diamond resting on the outer frame */}
      <span
        aria-hidden="true"
        className="pointer-events-none fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-5 left-1/2 -translate-x-1/2 translate-y-1/2 w-3.5 h-3.5 rotate-45 bg-[#D8B467] shadow-[0_0_14px_rgba(216,180,103,0.45)]"
      />

      {/* Sparse delicate background gold specks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[24.5%] right-[17%] w-1.5 h-1.5 rounded-full bg-[#D8B467]/25"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[61%] left-[21%] w-1.5 h-1.5 rounded-full bg-[#E6C67C]/75 shadow-[0_0_8px_rgba(230,198,124,0.5)]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[22%] right-[14%] w-1.5 h-1.5 rounded-full bg-[#D8B467]/18"
      />

      {/* Top breathing spacer */}
      <div className="h-4 sm:h-10 shrink-0" aria-hidden="true" />

      {/* Center composition: Title + diamond divider + animated orbital rings + engraved clock emblem */}
      <div className="relative z-10 flex flex-col items-center text-center w-full max-w-md px-4 my-auto">
        <h1 className="splash-title-enter font-display text-[clamp(2.2rem,8.5vw,3.5rem)] font-bold leading-tight tracking-normal text-[#F5F0E3] drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]">
          الساعة الناطقة
        </h1>

        {/* Fine horizontal gold rule with hollow diamond center */}
        <div
          className="splash-divider-enter mt-4 sm:mt-5 flex items-center justify-center gap-4 w-48 sm:w-64"
          aria-hidden="true"
        >
          <span className="h-px flex-1 bg-gradient-to-l from-[#D8B467]/65 to-transparent" />
          <span className="w-2.5 h-2.5 rotate-45 border border-[#D8B467]/85" />
          <span className="h-px flex-1 bg-gradient-to-r from-[#D8B467]/65 to-transparent" />
        </div>

        {/* Orbital geometric rings + deeply engraved golden clock squircle */}
        <div className="splash-emblem-enter relative mt-6 sm:mt-10 flex items-center justify-center w-[clamp(192px,54vw,268px)] h-[clamp(192px,54vw,268px)] max-h-[34dvh] max-w-[34dvh]">
          <svg
            viewBox="0 0 280 280"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {/* Outer dashed circle rotating slowly */}
            <circle
              cx="140"
              cy="140"
              r="128"
              fill="none"
              stroke="#D8B467"
              strokeWidth="0.9"
              strokeDasharray="2 7"
              strokeOpacity="0.38"
              className="splash-orbit-cw"
            />
            {/* Soft harmonic wavy ring */}
            <path
              d="M140 28 C166 28 182 44 198 58 C214 72 246 86 246 140 C246 194 214 208 198 222 C182 236 166 252 140 252 C114 252 98 236 82 222 C66 208 34 194 34 140 C34 86 66 72 82 58 C98 44 114 28 140 28 Z"
              fill="none"
              stroke="#D8B467"
              strokeWidth="0.8"
              strokeOpacity="0.24"
              className="splash-orbit-ccw"
            />
            {/* Rotated inner soft ring */}
            <path
              d="M140 28 C166 28 182 44 198 58 C214 72 246 86 246 140 C246 194 214 208 198 222 C182 236 166 252 140 252 C114 252 98 236 82 222 C66 208 34 194 34 140 C34 86 66 72 82 58 C98 44 114 28 140 28 Z"
              fill="none"
              stroke="#D8B467"
              strokeWidth="0.8"
              strokeOpacity="0.18"
              transform="rotate(45 140 140)"
              className="splash-orbit-cw"
            />
          </svg>

          {/* Engraved golden talking clock emblem */}
          <div className="relative z-10 w-[58%] h-[58%] rounded-[24%] overflow-hidden border border-[#D8B467]/38 engraved-emblem-shadow bg-[#07281E]">
            <img
              src="/icons/clock-emblem.png"
              alt="شعار الساعة الناطقة الذهبي المحفور"
              className="w-full h-full object-cover scale-[1.16]"
            />
          </div>
        </div>
      </div>

      {/* Bottom developer credit with deeply engraved golden RED FOX crest */}
      <footer className="splash-footer-enter relative z-10 pb-4 sm:pb-6 shrink-0 flex flex-col items-center text-center">
        <div className="w-[64px] h-[64px] sm:w-[80px] sm:h-[80px] rounded-full overflow-hidden flex items-center justify-center crest-fade-mask">
          <img
            src="/icons/red-fox-emblem.png"
            alt="شعار RED FOX الذهبي المحفور"
            className="w-full h-full object-cover mix-blend-lighten scale-[1.08]"
          />
        </div>
        <span className="mt-1.5 text-[12px] text-[#DCE5DF]/85 font-medium">من تطوير</span>
        <span
          dir="ltr"
          className="mt-1 text-sm sm:text-[15px] font-semibold tracking-[0.28em] text-[#E3C172]"
        >
          RED FOX
        </span>
      </footer>
    </div>
  );
}
