import { THEME_PRESETS } from './presets';

const { dark } = THEME_PRESETS.ember;

export const sharePosters = {
  track: {
    paper: dark.background,
    ink: dark.text,
    accent: dark.accent,
    detail: '#9E3114',
    font: 'HelveticaNeue-CondensedBlack',
  },
  echo: {
    paper: '#102891',
    ink: '#F6FBFF',
    accent: '#57FFEB',
    detail: '#267CC7',
    font: 'Menlo',
  },
  fold: {
    paper: '#F4F34A',
    ink: '#2A1039',
    accent: '#6811AD',
    detail: '#B897D3',
    font: 'Georgia',
  },
  doomed: {
    paper: '#0c1716',
    ink: '#e7faf1',
    accent: '#afffd8',
    detail: '#354d45',
    font: 'HelveticaNeue-CondensedBlack',
  },
  editorial: {
    paper: '#f4ead6',
    ink: '#21221c',
    accent: '#a53b28',
    detail: '#b5a486',
    font: 'Georgia',
  },
  impacto: {
    paper: '#fc593e',
    ink: '#231412',
    accent: '#231412',
    detail: '#fff1c9',
    font: 'HelveticaNeue-CondensedBlack',
  },
  nocturno: {
    paper: '#131721',
    ink: '#f1f3ef',
    accent: '#cefa79',
    detail: '#404855',
    font: 'Menlo',
  },
} as const;

export type PosterSet = keyof typeof sharePosters;
