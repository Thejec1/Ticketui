import React from 'react';
import { Box, Text } from 'ink';
import { colors } from './theme.js';

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Text bold color={colors.brand}>
        {title}
      </Text>
      {subtitle ? <Text color={colors.muted}>{subtitle}</Text> : null}
    </Box>
  );
}

interface KeyHintProps {
  keys: Array<{ key: string; label: string }>;
}

export function KeyHints({ keys }: KeyHintProps) {
  return (
    <Box marginTop={1} gap={2}>
      {keys.map(({ key, label }) => (
        <Text key={key} color={colors.muted}>
          <Text bold color={colors.highlight}>
            {key}
          </Text>{' '}
          {label}
        </Text>
      ))}
    </Box>
  );
}

interface StatusBarProps {
  left?: string;
  right?: string;
}

export function StatusBar({ left, right }: StatusBarProps) {
  return (
    <Box
      borderStyle="single"
      borderColor={colors.muted}
      paddingX={1}
      justifyContent="space-between"
    >
      <Text color={colors.muted}>{left ?? ''}</Text>
      <Text color={colors.muted}>{right ?? 'ticketui v0.1.0'}</Text>
    </Box>
  );
}

interface PanelProps {
  title?: string;
  children: React.ReactNode;
  flexGrow?: number;
  width?: number | string;
}

export function Panel({ title, children, flexGrow, width }: PanelProps) {
  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={colors.brand}
      paddingX={1}
      flexGrow={flexGrow}
      width={width}
    >
      {title ? (
        <Text bold color={colors.brand} underline>
          {title}
        </Text>
      ) : null}
      <Box flexDirection="column" marginTop={title ? 1 : 0}>
        {children}
      </Box>
    </Box>
  );
}
