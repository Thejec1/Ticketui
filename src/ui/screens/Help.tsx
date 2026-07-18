import React from 'react';
import { Box, Text, useInput } from 'ink';
import { Header, KeyHints } from '../components.js';
import { colors } from '../theme.js';

interface HelpScreenProps {
  onBack: () => void;
}

export function HelpScreen({ onBack }: HelpScreenProps) {
  useInput((input, key) => {
    if (key.escape || input === 'q') {
      onBack();
    }
  });
  return (
    <Box flexDirection="column">
      <Header title="Help" subtitle="Keyboard shortcuts and plugin development" />

      <Box flexDirection="column" marginBottom={1}>
        <Text bold underline color={colors.brand}>
          Global
        </Text>
        <Text>l — Ticket list</Text>
        <Text>n — New ticket</Text>
        <Text>d — Dashboard</Text>
        <Text>p — Plugins</Text>
        <Text>? — This help screen</Text>
        <Text>q / Ctrl+C — Quit</Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text bold underline color={colors.brand}>
          Ticket List
        </Text>
        <Text>j/k or ↑/↓ — Navigate</Text>
        <Text>Enter — Open ticket</Text>
        <Text>/ — Search</Text>
        <Text>a/o/m/u — Filter (all/open/mine/unassigned)</Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text bold underline color={colors.brand}>
          Ticket Detail
        </Text>
        <Text>s — Change status</Text>
        <Text>p — Change priority</Text>
        <Text>a — Cycle assignee</Text>
        <Text>c — Add comment</Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text bold underline color={colors.brand}>
          Writing Plugins
        </Text>
        <Text>
          Drop a .ts or .js file (or folder with index.ts) into ./plugins or
          ~/.ticketui/plugins
        </Text>
        <Text>Export a default TicketPlugin object with manifest, hooks, commands, and menuItems</Text>
        <Text>See plugins/ directory for examples</Text>
      </Box>

      <KeyHints keys={[{ key: 'Esc', label: 'Back' }]} />
    </Box>
  );
}
