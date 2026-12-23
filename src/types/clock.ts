export type VoiceId = 'ismael' | 'tariq' | 'jamal' | 'taim' | 'omar';

export type PhraseStyleId = 'classic' | 'warm' | 'concise' | 'broadcast';

export type ChimeId = 'bell' | 'crystal' | 'soft' | 'none';

export type IntervalMinutes = 15 | 30 | 60;

export type TabId = 'clock' | 'voices' | 'schedule' | 'history';

export interface VoicePersona {
  id: VoiceId;
  name: string;
  gender: 'male';
  accent: string;
  tone: string;
  description: string;
}

export interface ClockSettings {
  enabled: boolean;
  interval: IntervalMinutes;
  voice: VoiceId;
  phraseStyle: PhraseStyleId;
  chime: ChimeId;
  volume: number; // 0 to 1
  speechRate: number; // 0.85 to 1.2
  quietEnabled: boolean;
  quietStartHour: number; // 0..23
  quietEndHour: number; // 0..23
}

export interface AnnouncementLogEntry {
  id: string;
  timestamp: number;
  displayText: string;
  voiceName: string;
  voiceId: VoiceId;
  hour: number;
  minute: number;
  source: 'auto' | 'preview';
}

export const DEFAULT_SETTINGS: ClockSettings = {
  enabled: false,
  interval: 60,
  voice: 'ismael',
  phraseStyle: 'classic',
  chime: 'bell',
  volume: 0.9,
  speechRate: 1.0,
  quietEnabled: true,
  quietStartHour: 23,
  quietEndHour: 7,
};
