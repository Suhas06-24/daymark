import type { ThemePreference } from './domain/types';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentText: string;
  danger: string;
}

const light: ThemeColors = {
  background: '#FAF9F5',
  surface: '#FFFFFF',
  surfaceMuted: '#EAF3EB',
  text: '#1C302A',
  muted: '#66716A',
  border: '#E6E7DF',
  accent: '#215D49',
  accentText: '#FFFFFF',
  danger: '#A44732',
};

const dark: ThemeColors = {
  background: '#14201C',
  surface: '#1D2B26',
  surfaceMuted: '#263B32',
  text: '#F2F4EC',
  muted: '#B4C0B7',
  border: '#35483F',
  accent: '#9FD3B4',
  accentText: '#14201C',
  danger: '#F0A58E',
};

export function resolveTheme(preference: ThemePreference, system: 'light' | 'dark' | null | undefined): 'light' | 'dark' {
  if (preference === 'system') return system === 'dark' ? 'dark' : 'light';
  return preference;
}

export function colorsFor(theme: 'light' | 'dark'): ThemeColors {
  return theme === 'dark' ? dark : light;
}
