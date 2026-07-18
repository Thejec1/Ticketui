import React from 'react';
import { Box, Text } from 'ink';
import type { TicketStats, TicketStatus } from '../../core/types.js';
import { formatStatus } from '../../core/types.js';
import { useServices } from '../context.js';
import { Header, KeyHints, Panel } from '../components.js';
import { colors } from '../theme.js';

export function DashboardScreen() {
  const { ticketService } = useServices();
  const stats: TicketStats = ticketService.getStats();

  return (
    <Box flexDirection="column">
      <Header
        title="Service Desk Dashboard"
        subtitle="Overview of your ticketing queue"
      />

      <Box gap={2}>
        <Panel title="Summary" width="40%">
          <Text>
            Total tickets: <Text bold>{stats.total}</Text>
          </Text>
          <Text>
            Unassigned:{' '}
            <Text bold color={stats.unassigned > 0 ? colors.warning : colors.success}>
              {stats.unassigned}
            </Text>
          </Text>
        </Panel>

        <Panel title="By Status" flexGrow={1}>
          {Object.entries(stats.byStatus).map(([status, count]) => (
            <Text key={status}>
              {formatStatus(status as TicketStatus)}:{' '}
              <Text bold>{count}</Text>
            </Text>
          ))}
        </Panel>
      </Box>

      <Box marginTop={1}>
        <Panel title="By Priority">
          {Object.entries(stats.byPriority).map(([priority, count]) => (
            <Text key={priority}>
              {priority}: <Text bold>{count}</Text>
            </Text>
          ))}
        </Panel>
      </Box>

      <KeyHints
        keys={[
          { key: 'l', label: 'Tickets' },
          { key: 'n', label: 'New ticket' },
          { key: 'p', label: 'Plugins' },
          { key: '?', label: 'Help' },
        ]}
      />
    </Box>
  );
}
