import * as stylex from '@stylexjs/stylex';

import { colors, fonts, radii, space, text } from './tokens.stylex.ts';

const focusRing = {
  outlineWidth: { default: '0', ':focus-visible': '2px' },
  outlineStyle: 'solid',
  outlineColor: colors.accent,
  outlineOffset: '2px',
} as const;

export const heading = stylex.create({
  page: {
    fontSize: text.display,
    fontWeight: 800,
    lineHeight: 1,
    letterSpacing: '-0.04em',
    overflowWrap: 'anywhere',
  },
});

export const button = stylex.create({
  base: {
    ...focusRing,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '2.5rem',
    paddingInline: space.md,
    borderWidth: '1px',
    borderStyle: 'solid',
    borderRadius: radii.control,
    fontFamily: fonts.sans,
    fontSize: text.body,
    fontWeight: 700,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    transitionProperty: 'background-color, border-color, color',
    transitionDuration: '120ms',
  },
  primary: {
    color: colors.accentInk,
    backgroundColor: { default: colors.accent, ':hover': colors.accentHover },
    borderColor: 'transparent',
  },
  secondary: {
    color: colors.ink,
    backgroundColor: { default: 'transparent', ':hover': colors.surface },
    borderColor: colors.ruleStrong,
  },
  quiet: {
    minHeight: '2rem',
    paddingInline: space.xs,
    color: { default: colors.muted, ':hover': colors.danger },
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    fontSize: text.small,
  },
  disabled: {
    opacity: 0.55,
    cursor: 'not-allowed',
  },
});

export const field = stylex.create({
  label: {
    fontSize: text.small,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
  },
  control: {
    ...focusRing,
    outlineOffset: '0',
    width: '100%',
    minHeight: '2.5rem',
    paddingInline: space.sm,
    backgroundColor: colors.surface,
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: { default: colors.ruleStrong, ':focus': colors.ink },
    borderRadius: radii.control,
    '::placeholder': { color: colors.muted },
  },
  invalid: {
    borderColor: colors.danger,
  },
  error: {
    fontSize: text.small,
    color: colors.danger,
  },
});

export const checkbox = stylex.create({
  box: {
    ...focusRing,
    flexShrink: 0,
    display: 'grid',
    placeItems: 'center',
    width: '1.25rem',
    height: '1.25rem',
    padding: 0,
    backgroundColor: colors.surface,
    borderWidth: '1.5px',
    borderStyle: 'solid',
    borderColor: { default: colors.ruleStrong, ':hover': colors.ink },
    borderRadius: radii.control,
    cursor: 'pointer',
  },
  checked: {
    backgroundColor: colors.ink,
    borderColor: { default: colors.ink, ':hover': colors.ink },
  },
  tick: {
    width: '0.375rem',
    height: '0.6875rem',
    marginTop: `calc(-0.5 * ${space.xxs})`,
    borderStyle: 'solid',
    borderColor: colors.page,
    borderWidth: 0,
    borderRightWidth: '2px',
    borderBottomWidth: '2px',
    transform: 'rotate(45deg)',
  },
});
