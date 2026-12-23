import type { ChimeId, PhraseStyleId, VoiceId } from '../types/clock';

let sharedAudioCtx: AudioContext | null = null;
let activeSources: AudioBufferSourceNode[] = [];
let activePlaybackCancel: (() => void) | null = null;

const decodedBufferCache = new Map<string, AudioBuffer>();
const rawFetchInFlight = new Map<string, Promise<AudioBuffer>>();

function getAudioContext(): AudioContext {
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {
      // Browser may require user gesture
    });
  }
  return sharedAudioCtx;
}

export function unlockAudioEngine(): void {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // Ignore edge cases
  }
}

export function buildClipUrlsForTime(
  hour24: number,
  minute: number,
  voice: VoiceId,
  phraseStyle: PhraseStyleId
): string[] {
  const base = `/audio/${voice}`;
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const h12 = hour24 % 12 || 12;

  // Exact top-of-the-hour in classic style uses a single unbroken 12h studio MP3 clip (no تمامًا, no period word!)
  if (minute === 0 && phraseStyle === 'classic') {
    return [`${base}/h_${pad2(h12)}.mp3`];
  }

  const clips: string[] = [];

  if (phraseStyle === 'warm') {
    clips.push(`${base}/intro_warm.mp3`);
  } else if (phraseStyle === 'broadcast') {
    clips.push(`${base}/intro_broadcast.mp3`);
  } else if (phraseStyle === 'classic') {
    clips.push(`${base}/intro_classic.mp3`);
  }

  clips.push(`${base}/hr_${h12}.mp3`);

  if (minute > 0) {
    clips.push(`${base}/m_${pad2(minute)}.mp3`);
  }

  return clips;
}

async function loadAudioBuffer(url: string): Promise<AudioBuffer> {
  const cached = decodedBufferCache.get(url);
  if (cached) return cached;

  const existing = rawFetchInFlight.get(url);
  if (existing) return existing;

  const promise = (async () => {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`تعذّر قراءة ملف الصوت المدمج (${res.status}).`);
    }
    const arrayBuffer = await res.arrayBuffer();
    const ctx = getAudioContext();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    // Keep decoded buffer cache lean to minimize memory usage on phones
    if (decodedBufferCache.size > 24) {
      const oldestKey = decodedBufferCache.keys().next().value;
      if (oldestKey) decodedBufferCache.delete(oldestKey);
    }
    decodedBufferCache.set(url, audioBuffer);
    return audioBuffer;
  })();

  rawFetchInFlight.set(url, promise);
  promise.finally(() => {
    rawFetchInFlight.delete(url);
  });

  return promise;
}

export async function preloadClips(urls: string[]): Promise<void> {
  await Promise.allSettled(urls.map((u) => loadAudioBuffer(u)));
}

export function stopCurrentSpeech(): void {
  if (activePlaybackCancel) {
    activePlaybackCancel();
    activePlaybackCancel = null;
  }
  for (const src of activeSources) {
    try {
      src.stop();
      src.disconnect();
    } catch {
      // Already stopped
    }
  }
  activeSources = [];
}

export async function playPreChime(chime: ChimeId, volume: number): Promise<void> {
  if (chime === 'none' || volume <= 0.01) return;

  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.min(1, volume * 0.42), now);
    masterGain.connect(ctx.destination);

    if (chime === 'bell') {
      const freqs = [523.25, 1046.5, 1567.98];
      const amps = [0.65, 0.25, 0.12];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(amps[idx], now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.05 - idx * 0.22);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 1.1);
      });
      await new Promise((r) => setTimeout(r, 760));
    } else if (chime === 'crystal') {
      const notes = [
        { f: 783.99, t: 0 },
        { f: 1174.66, t: 0.16 },
      ];
      notes.forEach(({ f, t }) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + t);
        g.gain.setValueAtTime(0.001, now + t);
        g.gain.exponentialRampToValueAtTime(0.42, now + t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.65);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now + t);
        osc.stop(now + t + 0.7);
      });
      await new Promise((r) => setTimeout(r, 600));
    } else if (chime === 'soft') {
      const beats = [0, 0.15];
      beats.forEach((t, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 440 : 554.37, now + t);
        g.gain.setValueAtTime(0.001, now + t);
        g.gain.exponentialRampToValueAtTime(0.4, now + t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.24);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now + t);
        osc.stop(now + t + 0.28);
      });
      await new Promise((r) => setTimeout(r, 420));
    }
  } catch {
    // Never block speech playback
  }
}

export async function playEmbeddedOfflineTime(options: {
  hour24: number;
  minute: number;
  voice: VoiceId;
  phraseStyle: PhraseStyleId;
  volume: number;
  playbackRate: number;
}): Promise<void> {
  stopCurrentSpeech();

  const urls = buildClipUrlsForTime(
    options.hour24,
    options.minute,
    options.voice,
    options.phraseStyle
  );

  const buffers = await Promise.all(urls.map((u) => loadAudioBuffer(u)));
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }

  const rate = Math.max(0.8, Math.min(1.3, options.playbackRate));
  const targetVol = Math.max(0.05, Math.min(1, options.volume));

  return new Promise((resolve) => {
    let finished = false;
    let timeoutId: number | null = null;
    const sources: AudioBufferSourceNode[] = [];

    const finish = () => {
      if (finished) return;
      finished = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      activeSources = activeSources.filter((s) => !sources.includes(s));
      activePlaybackCancel = null;
      resolve();
    };

    activePlaybackCancel = finish;

    let cursor = ctx.currentTime + 0.03;
    const interGap = buffers.length > 1 ? 0.035 : 0;

    for (let i = 0; i < buffers.length; i++) {
      const buf = buffers[i];
      const source = ctx.createBufferSource();
      source.buffer = buf;
      source.playbackRate.value = rate;

      const gain = ctx.createGain();
      const duration = buf.duration / rate;
      gain.gain.setValueAtTime(0.001, cursor);
      gain.gain.linearRampToValueAtTime(targetVol, cursor + Math.min(0.012, duration * 0.1));
      gain.gain.setValueAtTime(targetVol, cursor + Math.max(0.012, duration - 0.015));
      gain.gain.linearRampToValueAtTime(0.001, cursor + duration);

      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(cursor);
      sources.push(source);

      cursor += duration + interGap;
    }

    activeSources = sources;
    const totalMs = Math.max(150, (cursor - ctx.currentTime) * 1000 + 80);
    timeoutId = window.setTimeout(finish, totalMs);
  });
}
