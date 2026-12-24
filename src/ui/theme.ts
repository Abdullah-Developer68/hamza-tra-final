import type { Rating, Verdict } from '@/shared/types';

export const color = {
  bg: '#F2F4ED',
  card: '#FFFFFF',
  ink: '#10201D',
  muted: '#55645F',
  line: '#D9DDD0',
  sage: '#E5E9DA',
  mint: '#DCEBE7',
  teal: '#0A7C78',
  forest: '#083C35',
  onForest: '#C9DAD5',
  amber: '#8F5200',
  amberBg: '#FBEBD3',
  coral: '#B23A1C',
  coralBg: '#FBE2DA',
} as const;

export const font = {
  display: 'Sora_700Bold',
  title: 'Sora_600SemiBold',
  body: 'IBMPlexSans_400Regular',
  medium: 'IBMPlexSans_500Medium',
  strong: 'IBMPlexSans_600SemiBold',
} as const;

export const MAX_WIDTH = 620;
export const WIDE_WIDTH = 1080;

type Tone = { label: string; fg: string; bg: string };
export const verdictTone: Record<Verdict, Tone> = {
  great: { label: 'Great match', fg: color.teal, bg: color.mint },
  good: { label: 'Good match', fg: color.teal, bg: color.mint },
  caution: { label: 'Use with care', fg: color.amber, bg: color.amberBg },
  poor: { label: 'Poor match', fg: color.coral, bg: color.coralBg },
  avoid: { label: 'Avoid', fg: color.coral, bg: color.coralBg },
  unknown: { label: 'Not enough data', fg: color.muted, bg: color.sage },
};
export const ratingTone: Record<Rating, Tone> = {
  avoid: { label: 'Avoid', fg: color.coral, bg: color.coralBg },
  caution: { label: 'Watch', fg: color.amber, bg: color.amberBg },
  good: { label: 'Helpful', fg: color.teal, bg: color.mint },
  neutral: { label: 'Neutral', fg: color.muted, bg: color.sage },
  unknown: { label: 'Not recognized', fg: color.muted, bg: color.bg },
};
