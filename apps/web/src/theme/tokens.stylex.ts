import * as stylex from '@stylexjs/stylex';

const DARK = '@media (prefers-color-scheme: dark)';

export const colors = stylex.defineVars({
  page: { default: '#ededea', [DARK]: '#141716' },
  surface: { default: '#f8f8f6', [DARK]: '#1c201e' },
  ink: { default: '#252b28', [DARK]: '#e4e7e3' },
  muted: { default: '#68706c', [DARK]: '#959d98' },
  rule: { default: '#d5d8d3', [DARK]: '#2b302e' },
  ruleStrong: { default: '#a9afaa', [DARK]: '#48504c' },
  accent: { default: '#252b28', [DARK]: '#e4e7e3' },
  accentInk: { default: '#f8f8f6', [DARK]: '#141716' },
  accentHover: { default: '#3b4440', [DARK]: '#c5cac5' },
  danger: { default: '#b0261c', [DARK]: '#f08a80' },
});

export const fonts = stylex.defineVars({
  sans: "'Helvetica Neue', Helvetica, Arial, system-ui, sans-serif",
  wordmark: "'Times New Roman', Times, serif",
});

export const text = stylex.defineVars({
  small: '0.8125rem',
  body: '0.9375rem',
  lead: '1.125rem',
  display: 'clamp(2.25rem, 1.5rem + 3vw, 3.25rem)',
});

export const space = stylex.defineVars({
  xxs: '0.25rem',
  xs: '0.5rem',
  sm: '0.75rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2.5rem',
  xxl: '4rem',
});

export const radii = stylex.defineVars({
  control: '2px',
});

export const layout = stylex.defineVars({
  column: '38rem',
});
