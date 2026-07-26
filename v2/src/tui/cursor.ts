import type { Widgets } from 'blessed';
import { focusBorder, theme } from './theme.js';

/** Steady blinking block cursor (OpenCode default). */
const BLOCK_CURSOR_STEADY = '\x1b[1 q';
const BLOCK_CURSOR_BLINK = '\x1b[2 q';

export function enableTerminalBlockCursor(screen: Widgets.Screen, blink = true): void {
  const seq = blink ? BLOCK_CURSOR_BLINK : BLOCK_CURSOR_STEADY;
  screen.program?.write?.(seq);
}

export function resetTerminalCursor(screen: Widgets.Screen): void {
  screen.program?.write?.('\x1b[0 q');
}

export const blockTextboxStyle = {
  fg: theme.text,
  bg: theme.surfaceRaised,
  border: focusBorder,
  focus: {
    border: { fg: theme.primary },
    bg: theme.surfaceRaised,
  },
} as const;

export const blockTextboxCursor = {
  artificial: true,
  blink: true,
  shape: 'block' as const,
  color: theme.cursor,
};

export function wireBlockCursorOnFocus(
  screen: Widgets.Screen,
  input: Widgets.TextboxElement,
): void {
  input.on('focus', () => {
    enableTerminalBlockCursor(screen, true);
    screen.render();
  });
}
