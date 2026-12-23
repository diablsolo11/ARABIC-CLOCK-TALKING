import type { ChimeId, PhraseStyleId, VoicePersona } from '../types/clock';

export const VOICE_PERSONAS: VoicePersona[] = [
  {
    id: 'ismael',
    name: 'إسماعيل',
    gender: 'male',
    accent: 'جزائري وفصيح',
    tone: 'رزين ومسموع',
    description: 'صوت رجالي واضح ومتزن بنطق جزائري وفصيح مدمج بالكامل بدون إنترنت.',
  },
  {
    id: 'tariq',
    name: 'طارق',
    gender: 'male',
    accent: 'فصيح إذاعي',
    tone: 'عميق ووقور',
    description: 'صوت رجالي إذاعي قوي وواضح يُسمع بسهولة حتى خارج المنزل.',
  },
  {
    id: 'jamal',
    name: 'جمال',
    gender: 'male',
    accent: 'مغاربي واضح',
    tone: 'هادئ ومتزن',
    description: 'صوت رجالي مغاربي نقي ومريح للأذن، مثالي للاستماع في الجيب.',
  },
  {
    id: 'taim',
    name: 'تيم',
    gender: 'male',
    accent: 'فصيح دافئ',
    tone: 'واضح ومشرق',
    description: 'صوت رجالي دافئ بمخارج حروف واضحة، ينطق الساعة مباشرة بدون إطالة.',
  },
  {
    id: 'omar',
    name: 'عمر',
    gender: 'male',
    accent: 'مغاربي عميق',
    tone: 'نقي ووقور',
    description: 'صوت رجالي عميق وهادئ يمنح بداية كل ساعة تنبيهًا واضحًا ومميزًا.',
  },
];

export interface PhraseStyleOption {
  id: PhraseStyleId;
  label: string;
  description: string;
}

export const PHRASE_STYLES: PhraseStyleOption[] = [
  {
    id: 'classic',
    label: 'فصيح واضح',
    description: 'الساعة الآن الثالثة',
  },
  {
    id: 'warm',
    label: 'ودود ودافئ',
    description: 'طاب وقتك، الساعة الآن الثالثة',
  },
  {
    id: 'concise',
    label: 'مختصر ومباشر',
    description: 'الثالثة',
  },
  {
    id: 'broadcast',
    label: 'إذاعي رسمي',
    description: 'نعلمكم أن الساعة الآن الثالثة',
  },
];

export interface ChimeOption {
  id: ChimeId;
  label: string;
  description: string;
}

export const CHIME_OPTIONS: ChimeOption[] = [
  {
    id: 'bell',
    label: 'جرس نحاسي هادئ',
    description: 'رنين دافئ ينبّه الأذن قبل سماع الوقت',
  },
  {
    id: 'crystal',
    label: 'نغمة كريستال صافية',
    description: 'نغمة عالية الرقة تسمع بوضوح في الضوضاء',
  },
  {
    id: 'soft',
    label: 'نقرة مزدوجة لطيفة',
    description: 'إشارة سريعة وخفيفة دون إزعاج',
  },
  {
    id: 'none',
    label: 'بدون نغمة',
    description: 'يبدأ نطق الوقت مباشرة',
  },
];

export function getVoicePersona(id: string): VoicePersona {
  return VOICE_PERSONAS.find((v) => v.id === id) || VOICE_PERSONAS[0];
}
