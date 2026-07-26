/** OpenCode-inspired palette: deep neutral shell, soft borders, high-contrast focus. */
export const theme = {
  bg: '#09090b',
  surface: '#111113',
  surfaceRaised: '#18181b',
  border: '#27272a',
  borderFocus: '#3f3f46',
  text: '#fafafa',
  textMuted: '#a1a1aa',
  textDim: '#71717a',
  primary: '#22d3ee',
  primaryDim: '#0891b2',
  accent: '#f97316',
  danger: '#f43f5e',
  success: '#4ade80',
  warning: '#facc15',
  /** Selection / block cursor fill */
  cursor: '#fafafa',
  cursorText: '#09090b',
  header: '#0c0c0e',
} as const;

export const symbols = {
  prompt: '›',
  dot: '●',
  arrow: '▸',
  bar: '▌',
  branch: '│',
} as const;

export const layout = {
  headerHeight: 1,
  statusHeight: 1,
  promptHeight: 3,
  sidebarWidth: 20,
  bottomChrome: 4,
} as const;

export const borderStyle = {
  type: 'line' as const,
  fg: theme.border,
};

export const focusBorder = {
  type: 'line' as const,
  fg: theme.primary,
};
