import {DefaultTheme, type Theme} from '@react-navigation/native';

/** Prabodh brand palette. Every colour in the app comes from here. */
export const colors = {
  background: '#F9F7F3',
  surface: '#FFFFFF',
  surfaceHighlight: '#F2E5DB',
  iconCircle: '#F2EDE9',
  border: '#EAE3DB',

  textPrimary: '#2A211D',
  textSecondary: '#70635E',
  onAccent: '#FFFFFF',

  accentPrimary: '#D65A2A',
  accentLight: '#E8BBA1',
  terracottaDeep: '#7A3018',
  danger: '#E5484D',

  // Sender bubbles are deep brown so white body text stays crisp.
  bubbleSender: '#3A2E2A',
  bubbleReceiver: '#FFFFFF',
  tickRead: '#2B73E8',

  // Warm neutrals for initials avatars, picked by name hash.
  avatarPalette: [
    '#F2E5DB',
    '#EDDCCB',
    '#F5E7DB',
    '#E8D9CC',
    '#F0DFD2',
    '#E5D5C6',
  ],

  // Streak honeycomb, light peach -> deep terracotta as activity rises.
  streakEmpty: '#EAE3DB',
  streakLow: '#E8BBA1',
  streakHigh: '#D65A2A',
  heatmap: ['#EFE6DD', '#F6D8C4', '#F0BC9C', '#E49A70', '#D6743F', '#A8431F'],
  collage: ['#E8BBA1', '#D9A08A', '#C97B58', '#F2D9C8', '#B65E3C'],

  roomDark: '#241C19',
  roomDarkSurface: '#332824',

  // Live audio rooms: warm cream canvas with Clubhouse-style accents.
  roomCanvas: '#FDFBF7',
  roomBlue: '#2F6BFF',
  roomGreen: '#3DDC84',
  roomGreenGlow: 'rgba(61, 220, 132, 0.18)',
  gold: '#D9A441',
  goldSoft: 'rgba(217, 164, 65, 0.14)',

  glass: 'rgba(249, 247, 243, 0.65)',
  glassBorder: 'rgba(255, 255, 255, 0.7)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 22,
  card: 24,
  xl: 28,
  pill: 999,
  bubble: 18,
  tail: 4,
} as const;

export const type = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 24,
  xxl: 32,
} as const;

export const shadow = {
  card: {
    shadowColor: '#3A2E2A',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: {width: 0, height: 6},
    elevation: 3,
  },
  dock: {
    shadowColor: '#3A2E2A',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: {width: 0, height: 10},
    elevation: 12,
  },
  bubble: {
    shadowColor: '#3A2E2A',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: {width: 0, height: 2},
    elevation: 1,
  },
  composer: {
    shadowColor: '#3A2E2A',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 4},
    elevation: 6,
  },
} as const;

export const layout = {
  fill: {flex: 1},
  screenPadding: spacing.lg,
  dockGap: spacing.lg,
  dockHeight: 56,
} as const;

export const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.accentPrimary,
    background: colors.background,
    card: colors.surface,
    text: colors.textPrimary,
    border: colors.border,
    notification: colors.accentPrimary,
  },
};
