interface EntryScreenProps {
  onEnter: () => void;
}

export function EntryScreen({ onEnter }: EntryScreenProps) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden emerald-splash-bg text-[#F5F0E3] flex flex-col items-center justify-between px-4 py-5 select-none">
      {/* Subtle hairline antique-gold rounded outer frame matching the reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-3 sm:inset-5 rounded-[28px] sm:rounded-[34px] border border-[#D8B467]/22"
      />
      {/* Bottom centered gold diamond resting on the outer frame */}
      <span
        aria-hidden="true"
        className="pointer-events-none fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 translate-y-1/2 w-3.5 h-3.5 rotate-45 bg-[#D8B467] shadow-[0_0_14px_rgba(216,180,103,0.45)]"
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

      {/* Top breathing spacer to mirror vertical balance */}
      <div className="h-8 sm:h-12" aria-hidden="true" />

      {/* Center composition: Title + diamond divider + deeply engraved clock emblem + Enter */}
      <div className="relative z-10 flex flex-col items-center text-center w-full max-w-md px-4">
        <h1 className="font-display text-[clamp(2.6rem,9vw,3.6rem)] font-bold leading-tight tracking-normal text-[#F5F0E3] drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]">
          الساعة الناطقة
        </h1>

        {/* Fine horizontal gold rule with hollow diamond center */}
        <div className="mt-5 flex items-center justify-center gap-4 w-56 sm:w-64" aria-hidden="true">
          <span className="h-px flex-1 bg-gradient-to-l from-[#D8B467]/65 to-transparent" />
          <span className="w-2.5 h-2.5 rotate-45 border border-[#D8B467]/85" />
          <span className="h-px flex-1 bg-gradient-to-r from-[#D8B467]/65 to-transparent" />
        </div>

        {/* Orbital geometric rings + deeply engraved golden clock squircle */}
        <div className="relative mt-10 sm:mt-12 flex items-center justify-center w-[248px] h-[248px] sm:w-[276px] sm:h-[276px]">
          <svg
            viewBox="0 0 280 280"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {/* Outer dashed circle */}
            <circle
              cx="140"
              cy="140"
              r="128"
              fill="none"
              stroke="#D8B467"
              strokeWidth="0.9"
              strokeDasharray="2 7"
              strokeOpacity="0.34"
            />
            {/* Soft harmonic wavy ring */}
            <path
              d="M140 28 C166 28 182 44 198 58 C214 72 246 86 246 140 C246 194 214 208 198 222 C182 236 166 252 140 252 C114 252 98 236 82 222 C66 208 34 194 34 140 C34 86 66 72 82 58 C98 44 114 28 140 28 Z"
              fill="none"
              stroke="#D8B467"
              strokeWidth="0.8"
              strokeOpacity="0.22"
            />
            {/* Rotated inner soft ring */}
            <path
              d="M140 28 C166 28 182 44 198 58 C214 72 246 86 246 140 C246 194 214 208 198 222 C182 236 166 252 140 252 C114 252 98 236 82 222 C66 208 34 194 34 140 C34 86 66 72 82 58 C98 44 114 28 140 28 Z"
              fill="none"
              stroke="#D8B467"
              strokeWidth="0.8"
              strokeOpacity="0.18"
              transform="rotate(45 140 140)"
            />
          </svg>

          {/* Engraved golden talking clock emblem */}
          <button
            type="button"
            onClick={onEnter}
            aria-label="الدخول إلى الساعة الناطقة"
            className="relative z-10 w-[144px] h-[144px] sm:w-[162px] sm:h-[162px] rounded-[34px] overflow-hidden border border-[#D8B467]/38 engraved-emblem-shadow bg-[#07281E] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
          >
            <img
              src="/icons/clock-emblem.png"
              alt="شعار الساعة الناطقة الذهبي المحفور"
              className="w-full h-full object-cover scale-[1.16]"
            />
          </button>
        </div>

        {/* Subtle refined enter button to unlock audio on phones */}
        <button
          type="button"
          onClick={onEnter}
          className="mt-7 min-h-[48px] px-11 rounded-full border border-[#D8B467]/65 bg-[#0A3527]/75 text-[#F5F0E3] text-sm font-medium tracking-wide hover:bg-[#D8B467] hover:text-[#062018] active:scale-[0.98] transition-all shadow-[0_6px_22px_rgba(0,0,0,0.3)] cursor-pointer"
        >
          دخول
        </button>
      </div>

      {/* Bottom developer credit with deeply engraved golden RED FOX crest */}
      <footer className="relative z-10 pb-6 sm:pb-8 flex flex-col items-center text-center">
        <div className="w-[78px] h-[78px] sm:w-[86px] sm:h-[86px] rounded-full overflow-hidden flex items-center justify-center crest-fade-mask">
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
