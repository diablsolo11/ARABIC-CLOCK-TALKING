import { useMemo } from 'react';
import type { ClockSettings } from '../types/clock';
import { formatArabicDate, formatDigitalTime, isHourQuiet } from '../lib/arabicTime';

interface ClockDialProps {
  now: Date;
  settings: ClockSettings;
  nextChime: Date | null;
  isSpeaking: boolean;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export function ClockDial({ now, settings, nextChime, isSpeaking }: ClockDialProps) {
  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6;
  const hourAngle = hours * 30;

  const digitalTime = formatDigitalTime(now, true);
  const arabicDate = formatArabicDate(now);

  // Show subtle marker dots on the 12-hour dial rim indicating quiet/muted hours in the upcoming 12-hour window
  const quietHourSegments = useMemo(() => {
    const cx = 160;
    const cy = 160;
    const r = 144;
    const baseHour = now.getHours();
    const segments: Array<{ key: number; d: string; muted: boolean }> = [];

    for (let offset = 0; offset < 12; offset++) {
      const targetHour24 = (baseHour + offset) % 24;
      const muted = isHourQuiet(targetHour24, settings);
      if (!muted) continue;

      const h12 = targetHour24 % 12;
      const startDeg = h12 * 30 + 1.5;
      const endDeg = h12 * 30 + 28.5;
      const start = polarToCartesian(cx, cy, r, endDeg);
      const end = polarToCartesian(cx, cy, r, startDeg);
      const d = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
      segments.push({ key: targetHour24, d, muted });
    }
    return segments;
  }, [now.getHours(), settings]);

  // Next chime marker on the minute ring
  const nextChimeMarker = useMemo(() => {
    if (!nextChime || !settings.enabled) return null;
    const angle = nextChime.getMinutes() * 6;
    return polarToCartesian(160, 160, 134, angle);
  }, [nextChime, settings.enabled]);

  return (
    <div className="flex flex-col items-center">
      {/* Precision Analog Watch Face — scales cleanly across all phone dimensions */}
      <div className="relative flex items-center justify-center w-[clamp(200px,56vw,296px)] h-[clamp(200px,56vw,296px)] max-h-[38dvh] max-w-[38dvh]">
        {isSpeaking && (
          <>
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-[var(--accent)]/60 animate-voice-ripple pointer-events-none"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-[var(--accent)]/40 animate-voice-ripple-delay pointer-events-none"
            />
          </>
        )}

        <svg
          viewBox="0 0 320 320"
          className="w-full h-full select-none"
          role="img"
          aria-label={`الساعة التناظرية ${digitalTime}`}
        >
          {/* Outer bezel ring */}
          <circle
            cx="160"
            cy="160"
            r="152"
            fill="var(--dial-face)"
            stroke="var(--border-strong)"
            strokeWidth="1.5"
          />

          {/* Inner subtle chapter ring */}
          <circle
            cx="160"
            cy="160"
            r="144"
            fill="none"
            stroke="var(--border)"
            strokeWidth="1"
            strokeOpacity="0.65"
          />

          {/* Quiet hours shaded arcs on chapter ring */}
          {quietHourSegments.map((seg) => (
            <path
              key={seg.key}
              d={seg.d}
              fill="none"
              stroke="var(--quiet-arc)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          ))}

          {/* 60 minute ticks */}
          {Array.from({ length: 60 }).map((_, idx) => {
            const isHour = idx % 5 === 0;
            const angle = idx * 6;
            const outer = polarToCartesian(160, 160, isHour ? 137 : 135, angle);
            const inner = polarToCartesian(160, 160, isHour ? 123 : 129, angle);
            return (
              <line
                key={idx}
                x1={outer.x}
                y1={outer.y}
                x2={inner.x}
                y2={inner.y}
                stroke={isHour ? 'var(--ink)' : 'var(--ink-soft)'}
                strokeWidth={isHour ? 2.2 : 1}
                strokeLinecap="round"
                strokeOpacity={isHour ? 0.88 : 0.45}
              />
            );
          })}

          {/* Cardinal numerals */}
          <text
            x="160"
            y="62"
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--ink)"
            fontSize="16"
            fontFamily="var(--font-mono)"
            fontWeight="500"
          >
            12
          </text>
          <text
            x="258"
            y="160"
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--ink)"
            fontSize="16"
            fontFamily="var(--font-mono)"
            fontWeight="500"
          >
            3
          </text>
          <text
            x="160"
            y="258"
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--ink)"
            fontSize="16"
            fontFamily="var(--font-mono)"
            fontWeight="500"
          >
            6
          </text>
          <text
            x="62"
            y="160"
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--ink)"
            fontSize="16"
            fontFamily="var(--font-mono)"
            fontWeight="500"
          >
            9
          </text>

          {/* Subtle horological wordmark inside dial */}
          <text
            x="160"
            y="112"
            textAnchor="middle"
            fill="var(--ink-soft)"
            fontSize="12"
            fontFamily="var(--font-display)"
          >
            الساعة الناطقة
          </text>

          {/* Next chime marker diamond */}
          {nextChimeMarker && (
            <circle
              cx={nextChimeMarker.x}
              cy={nextChimeMarker.y}
              r="4.2"
              fill="var(--accent)"
              stroke="var(--dial-face)"
              strokeWidth="1.5"
            />
          )}

          {/* Hour Hand */}
          <g transform={`rotate(${hourAngle} 160 160)`}>
            <line
              x1="160"
              y1="174"
              x2="160"
              y2="92"
              stroke="var(--ink)"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>

          {/* Minute Hand */}
          <g transform={`rotate(${minuteAngle} 160 160)`}>
            <line
              x1="160"
              y1="178"
              x2="160"
              y2="60"
              stroke="var(--ink)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>

          {/* Second Hand in Brushed Brass */}
          <g transform={`rotate(${secondAngle} 160 160)`}>
            <line
              x1="160"
              y1="188"
              x2="160"
              y2="46"
              stroke="var(--accent)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>

          {/* Center Pin */}
          <circle cx="160" cy="160" r="6" fill="var(--accent)" />
          <circle cx="160" cy="160" r="2.2" fill="var(--dial-face)" />
        </svg>
      </div>

      {/* Digital Tabular Time Readout (12h) */}
      <div className="mt-4 sm:mt-5 flex flex-col items-center text-center">
        <span
          dir="ltr"
          className="font-mono-num text-[clamp(2.15rem,8vw,3.35rem)] leading-none font-semibold tracking-tight text-[var(--ink)]"
        >
          {digitalTime}
        </span>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">{arabicDate}</p>
      </div>
    </div>
  );
}
