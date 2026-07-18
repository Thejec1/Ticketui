import React, { useMemo, useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type { Ticket, TicketStatus } from '../../core/types.js';
import { formatCategory, formatPriority, formatStatus } from '../../core/types.js';
import { useServices } from '../context.js';
import { Header, KeyHints } from '../components.js';
import { colors, formatRelativeTime, priorityColor, statusColor, truncate } from '../theme.js';

export type TicketListFilter = 'all' | 'open' | 'mine' | 'unassigned';

interface TicketListScreenProps {
  currentUserId: string;
  onSelect: (ticket: Ticket) => void;
  onBack: () => void;
}

const FILTERS: Array<{ key: TicketListFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'mine', label: 'My tickets' },
  { key: 'unassigned', label: 'Unassigned' },
];

export function TicketListScreen({
  currentUserId,
  onSelect,
  onBack,
}: TicketListScreenProps) {
  const { ticketService, pluginManager } = useServices();
  const [filter, setFilter] = useState<TicketListFilter>('all');
  const [search, setSearch] = useState('');
  const [searchMode, setSearchMode] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const tickets = useMemo(() => {
    let result = ticketService.listTickets();

    switch (filter) {
      case 'open':
        result = result.filter((t) => t.status !== 'closed' && t.status !== 'resolved');
        break;
      case 'mine':
        result = result.filter((t) => t.assigneeId === currentUserId);
        break;
      case 'unassigned':
        result = result.filter((t) => !t.assigneeId);
        break;
    }

    if (search.trim()) {
      result = ticketService.listTickets({ search: search.trim() });
    }

    return result;
  }, [ticketService, filter, search, currentUserId]);

  const [displayTickets, setDisplayTickets] = useState<Ticket[]>(tickets);

  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      const filtered = await pluginManager.applyTicketFilters(tickets, {
        search: search.trim() || undefined,
      });
      if (!cancelled) {
        setDisplayTickets(filtered);
        setSelectedIndex(0);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tickets, pluginManager, search]);

  useInput((input, key) => {
    if (searchMode) {
      if (key.escape) {
        setSearchMode(false);
        setSearch('');
      }
      return;
    }

    if (input === '/') {
      setSearchMode(true);
      return;
    }

    if (input === 'q' || key.escape) {
      onBack();
      return;
    }

    if (key.upArrow || input === 'k') {
      setSelectedIndex((i) => Math.max(0, i - 1));
      return;
    }

    if (key.downArrow || input === 'j') {
      setSelectedIndex((i) => Math.min(displayTickets.length - 1, i + 1));
      return;
    }

    if (key.return && displayTickets[selectedIndex]) {
      onSelect(displayTickets[selectedIndex]);
      return;
    }

    const filterIndex = FILTERS.findIndex((f) => f.key === input);
    if (filterIndex >= 0) {
      setFilter(FILTERS[filterIndex].key);
      setSelectedIndex(0);
    }
  });

  return (
    <Box flexDirection="column">
      <Header
        title="Tickets"
        subtitle={`${displayTickets.length} ticket(s) · filter: ${filter}`}
      />

      {searchMode ? (
        <Box marginBottom={1}>
          <Text color={colors.brand}>Search: </Text>
          <TextInput value={search} onChange={setSearch} placeholder="title, #, tags..." />
        </Box>
      ) : null}

      <Box flexDirection="column" marginBottom={1}>
        <Text color={colors.muted}>
          Filters:{' '}
          {FILTERS.map((f) => (
            <Text
              key={f.key}
              color={filter === f.key ? colors.brand : colors.muted}
              bold={filter === f.key}
            >
              [{f.key[0]}]{f.label}{' '}
            </Text>
          ))}
        </Text>
      </Box>

      <Box flexDirection="column" flexGrow={1}>
        {displayTickets.length === 0 ? (
          <Text color={colors.muted}>No tickets found.</Text>
        ) : (
          displayTickets.map((ticket, index) => {
            const assignee = ticket.assigneeId
              ? ticketService.getUser(ticket.assigneeId)?.name ?? 'Unknown'
              : 'Unassigned';
            const isSelected = index === selectedIndex;

            return (
              <Box key={ticket.id}>
                <Text
                  color={isSelected ? colors.highlight : undefined}
                  backgroundColor={isSelected ? 'blue' : undefined}
                >
                  {' '}
                  #{ticket.number}{' '}
                  <Text color={priorityColor(ticket.priority)}>
                    {formatPriority(ticket.priority).padEnd(6)}
                  </Text>{' '}
                  <Text color={statusColor(ticket.status)}>
                    {formatStatus(ticket.status).padEnd(11)}
                  </Text>{' '}
                  {truncate(ticket.title, 40).padEnd(42)}{' '}
                  <Text color={colors.muted}>
                    {formatCategory(ticket.category).padEnd(9)}{' '}
                    {assignee.padEnd(14)}{' '}
                    {formatRelativeTime(ticket.updatedAt)}
                  </Text>
                </Text>
              </Box>
            );
          })
        )}
      </Box>

      <KeyHints
        keys={[
          { key: 'j/k', label: 'Navigate' },
          { key: 'Enter', label: 'Open' },
          { key: '/', label: 'Search' },
          { key: 'a/o/m/u', label: 'Filter' },
          { key: 'Esc', label: 'Back' },
        ]}
      />
    </Box>
  );
}
