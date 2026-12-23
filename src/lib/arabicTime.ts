import type { ClockSettings, PhraseStyleId } from '../types/clock';

const HOURS_12_TASHKEEL = [
  '',
  'الوَاحِدَةُ',
  'الثَّانِيَةُ',
  'الثَّالِثَةُ',
  'الرَّابِعَةُ',
  'الخَامِسَةُ',
  'السَّادِسَةُ',
  'السَّابِعَةُ',
  'الثَّامِنَةُ',
  'التَّاسِعَةُ',
  'العَاشِرَةُ',
  'الحَادِيَةَ عَشْرَةَ',
  'الثَّانِيَةَ عَشْرَةَ',
];

const HOURS_12_PLAIN = [
  '',
  'الواحدة',
  'الثانية',
  'الثالثة',
  'الرابعة',
  'الخامسة',
  'السادسة',
  'السابعة',
  'الثامنة',
  'التاسعة',
  'العاشرة',
  'الحادية عشرة',
  'الثانية عشرة',
];

const UNITS_TASHKEEL = [
  '',
  'إِحْدَى',
  'اثْنَتَا',
  'ثَلَاثُ',
  'أَرْبَعُ',
  'خَمْسُ',
  'سِتُّ',
  'سَبْعُ',
  'ثَمَانِي',
  'تِسْعُ',
  'عَشْرُ',
];

const UNITS_PLAIN = [
  '',
  'إحدى',
  'اثنتا',
  'ثلاث',
  'أربع',
  'خمس',
  'ست',
  'سبع',
  'ثماني',
  'تسع',
  'عشر',
];

const UNITS_WITH_TANWIN_TASHKEEL = [
  '',
  'إِحْدَى',
  'اثْنَتَانِ',
  'ثَلَاثٌ',
  'أَرْبَعٌ',
  'خَمْسٌ',
  'سِتٌّ',
  'سَبْعٌ',
  'ثَمَانٍ',
  'تِسْعٌ',
];

const UNITS_WITH_TANWIN_PLAIN = [
  '',
  'إحدى',
  'اثنتان',
  'ثلاث',
  'أربع',
  'خمس',
  'ست',
  'سبع',
  'ثمان',
  'تسع',
];

const TENS_TASHKEEL = ['', '', 'عِشْرُونَ', 'ثَلَاثُونَ', 'أَرْبَعُونَ', 'خَمْسُونَ'];
const TENS_PLAIN = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون'];

const TEENS_TASHKEEL: Record<number, string> = {
  11: 'إِحْدَى عَشْرَةَ',
  12: 'اثْنَتَا عَشْرَةَ',
  13: 'ثَلَاثَ عَشْرَةَ',
  14: 'أَرْبَعَ عَشْرَةَ',
  15: 'خَمْسَ عَشْرَةَ',
  16: 'سِتَّ عَشْرَةَ',
  17: 'سَبْعَ عَشْرَةَ',
  18: 'ثَمَانِيَ عَشْرَةَ',
  19: 'تِسْعَ عَشْرَةَ',
};

const TEENS_PLAIN: Record<number, string> = {
  11: 'إحدى عشرة',
  12: 'اثنتا عشرة',
  13: 'ثلاث عشرة',
  14: 'أربع عشرة',
  15: 'خمس عشرة',
  16: 'ست عشرة',
  17: 'سبع عشرة',
  18: 'ثماني عشرة',
  19: 'تسع عشرة',
};

function formatMinutes(minute: number, tashkeel: boolean): string {
  if (minute === 0) return '';
  if (minute === 1) return tashkeel ? 'وَدَقِيقَةٌ وَاحِدَةٌ' : 'ودقيقة واحدة';
  if (minute === 2) return tashkeel ? 'وَدَقِيقَتَانِ' : 'ودقيقتان';
  if (minute === 15) return tashkeel ? 'وَالرُّبْعُ' : 'والربع';
  if (minute === 20) return tashkeel ? 'وَالثُّلْثُ' : 'والثلث';
  if (minute === 30) return tashkeel ? 'وَالنِّصْفُ' : 'والنصف';

  if (minute >= 3 && minute <= 10) {
    const unit = tashkeel ? UNITS_TASHKEEL[minute] : UNITS_PLAIN[minute];
    return tashkeel ? `وَ${unit} دَقَائِقَ` : `و${unit} دقائق`;
  }

  if (minute >= 11 && minute <= 19) {
    const teen = tashkeel ? TEENS_TASHKEEL[minute] : TEENS_PLAIN[minute];
    return tashkeel ? `وَ${teen} دَقِيقَةً` : `و${teen} دقيقة`;
  }

  const tenIdx = Math.floor(minute / 10);
  const unitIdx = minute % 10;
  const tenWord = tashkeel ? TENS_TASHKEEL[tenIdx] : TENS_PLAIN[tenIdx];
  if (unitIdx === 0) {
    return tashkeel ? `وَ${tenWord} دَقِيقَةً` : `و${tenWord} دقيقة`;
  }
  const unitWord = tashkeel
    ? UNITS_WITH_TANWIN_TASHKEEL[unitIdx]
    : UNITS_WITH_TANWIN_PLAIN[unitIdx];
  return tashkeel ? `وَ${unitWord} وَ${tenWord} دَقِيقَةً` : `و${unitWord} و${tenWord} دقيقة`;
}

export function formatArabicDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat('ar-DZ', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('ar', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  }
}

export interface ArabicTimePhrase {
  spokenText: string;
  displayText: string;
}

export function buildArabicTimePhrase(
  date: Date,
  options: { phraseStyle: PhraseStyleId }
): ArabicTimePhrase {
  const hour12 = date.getHours() % 12 || 12;
  const minute = date.getMinutes();
  const { phraseStyle } = options;

  const hourPartT = HOURS_12_TASHKEEL[hour12];
  const hourPartP = HOURS_12_PLAIN[hour12];
  const minutePartT = formatMinutes(minute, true);
  const minutePartP = formatMinutes(minute, false);

  const timeCoreT = minutePartT ? `${hourPartT} ${minutePartT}` : hourPartT;
  const timeCoreP = minutePartP ? `${hourPartP} ${minutePartP}` : hourPartP;

  if (phraseStyle === 'concise') {
    return {
      spokenText: timeCoreT,
      displayText: timeCoreP,
    };
  }
  if (phraseStyle === 'warm') {
    return {
      spokenText: `طَابَ وَقْتُكَ، السَّاعَةُ الآنَ ${timeCoreT}.`,
      displayText: `طاب وقتك، الساعة الآن ${timeCoreP}.`,
    };
  }
  if (phraseStyle === 'broadcast') {
    return {
      spokenText: `نُعْلِمُكُمْ أَنَّ السَّاعَةَ الآنَ ${timeCoreT}.`,
      displayText: `نعلمكم أن الساعة الآن ${timeCoreP}.`,
    };
  }
  return {
    spokenText: `السَّاعَةُ الآنَ ${timeCoreT}.`,
    displayText: `الساعة الآن ${timeCoreP}.`,
  };
}

export function isHourQuiet(
  hour: number,
  settings: Pick<ClockSettings, 'quietEnabled' | 'quietStartHour' | 'quietEndHour'>
): boolean {
  if (!settings.quietEnabled) {
    return false;
  }
  const { quietStartHour: start, quietEndHour: end } = settings;
  if (start === end) return false;
  if (start < end) {
    return hour >= start && hour < end;
  }
  return hour >= start || hour < end;
}

export function getNextAnnouncementDate(now: Date, settings: ClockSettings): Date | null {
  const step = settings.interval;
  const candidate = new Date(now.getTime());
  candidate.setSeconds(0, 0);

  const currentMin = candidate.getMinutes();
  const nextMinBlock = Math.floor(currentMin / step) * step + step;
  if (nextMinBlock >= 60) {
    candidate.setHours(candidate.getHours() + 1, 0, 0, 0);
  } else {
    candidate.setMinutes(nextMinBlock, 0, 0);
  }

  const maxSteps = Math.ceil((48 * 60) / step);
  for (let i = 0; i < maxSteps; i++) {
    if (!isHourQuiet(candidate.getHours(), settings)) {
      return candidate;
    }
    candidate.setMinutes(candidate.getMinutes() + step);
  }

  return null;
}

export function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function formatHourLabel(hour24: number): string {
  const h12 = hour24 % 12 || 12;
  const suffix = hour24 < 12 ? 'ص' : 'م';
  return `${h12}:00 ${suffix}`;
}

export function formatDigitalTime(date: Date, showSeconds = true): string {
  const h12 = date.getHours() % 12 || 12;
  const m = date.getMinutes();
  const s = date.getSeconds();
  const pad = (n: number) => String(n).padStart(2, '0');
  return showSeconds ? `${pad(h12)}:${pad(m)}:${pad(s)}` : `${pad(h12)}:${pad(m)}`;
}
