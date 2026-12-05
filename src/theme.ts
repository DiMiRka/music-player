export const colors = {
  bg: '#0E0E10',
  surface: '#1A1A1E',
  surfaceHigh: '#26262B',
  border: '#2E2E34',
  text: '#FFFFFF',
  textSecondary: '#A7A7B0',
  textMuted: '#6E6E78',
  accent: '#8B5CFF',
  accentSoft: 'rgba(139,92,255,0.18)',
  danger: '#FF5C6C',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 6, md: 10, lg: 16, round: 999 };

export const font = {
  h1: { fontSize: 30, fontWeight: '800' as const, color: colors.text },
  h2: { fontSize: 22, fontWeight: '700' as const, color: colors.text },
  h3: { fontSize: 17, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  caption: { fontSize: 13, color: colors.textSecondary },
};

export const MINI_PLAYER_HEIGHT = 64;
export const CONTENT_BOTTOM_PADDING = MINI_PLAYER_HEIGHT + 24;
