import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type { Ticket, TicketPriority, TicketStatus } from '../../core/types.js';
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  formatCategory,
  formatPriority,
  formatStatus,
} from '../../core/types.js';
import { useServices } from '../context.js';
import { Header, KeyHints } from '../components.js';
import { colors, formatRelativeTime, priorityColor, statusColor } from '../theme.js';

interface TicketDetailScreenProps {
  ticketId: string;
  currentUserId: string;
  onBack: () => void;
}

type DetailMode = 'view' | 'edit-status' | 'edit-priority' | 'add-comment';

export function TicketDetailScreen({
  ticketId,
  currentUserId,
  onBack,
}: TicketDetailScreenProps) {
  const { ticketService, pluginManager } = useServices();
  const [ticket, setTicket] = useState<Ticket | undefined>(
    () => ticketService.getTicket(ticketId),
  );
  const [mode, setMode] = useState<DetailMode>('view');
  const [statusIndex, setStatusIndex] = useState(0);
  const [priorityIndex, setPriorityIndex] = useState(0);
  const [comment, setComment] = useState('');
  const [internalNote, setInternalNote] = useState(false);
  const [message, setMessage] = useState('');

  const refresh = () => {
    setTicket(ticketService.getTicket(ticketId));
  };

  if (!ticket) {
    return (
      <Box flexDirection="column">
        <Text color={colors.danger}>Ticket not found.</Text>
        <KeyHints keys={[{ key: 'Esc', label: 'Back' }]} />
      </Box>
    );
  }

  const requester = ticketService.getUser(ticket.requesterId);
  const assignee = ticket.assigneeId
    ? ticketService.getUser(ticket.assigneeId)
    : null;
  const comments = ticketService.getComments(ticket.id);

  const updateTicket = async (updates: Partial<Ticket>) => {
    const processed = await pluginManager.runBeforeTicketUpdate(ticket, updates);
    const updated = await ticketService.updateTicket(ticket.id, processed);
    if (updated) {
      await pluginManager.runAfterTicketUpdate(updated);
      setTicket(updated);
      setMessage('Ticket updated.');
    }
    setMode('view');
  };

  useInput((input, key) => {
    if (mode === 'edit-status') {
      if (key.upArrow || input === 'k') {
        setStatusIndex((i) => Math.max(0, i - 1));
      } else if (key.downArrow || input === 'j') {
        setStatusIndex((i) => Math.min(TICKET_STATUSES.length - 1, i + 1));
      } else if (key.return) {
        void updateTicket({ status: TICKET_STATUSES[statusIndex] });
      } else if (key.escape) {
        setMode('view');
      }
      return;
    }

    if (mode === 'edit-priority') {
      if (key.upArrow || input === 'k') {
        setPriorityIndex((i) => Math.max(0, i - 1));
      } else if (key.downArrow || input === 'j') {
        setPriorityIndex((i) => Math.min(TICKET_PRIORITIES.length - 1, i + 1));
      } else if (key.return) {
        void updateTicket({ priority: TICKET_PRIORITIES[priorityIndex] });
      } else if (key.escape) {
        setMode('view');
      }
      return;
    }

    if (mode === 'add-comment') {
      if (key.escape) {
        setMode('view');
        setComment('');
        setInternalNote(false);
        return;
      }
      if (key.return && comment.trim()) {
        void ticketService
          .addComment({
            ticketId: ticket.id,
            authorId: currentUserId,
            body: comment.trim(),
            isInternal: internalNote,
          })
          .then(() => {
            setComment('');
            setInternalNote(false);
            setMode('view');
            setMessage('Comment added.');
            refresh();
          });
      }
      if (input === 'i') {
        setInternalNote((v) => !v);
      }
      return;
    }

    if (key.escape || input === 'q') {
      onBack();
      return;
    }

    if (input === 's') {
      setStatusIndex(TICKET_STATUSES.indexOf(ticket.status));
      setMode('edit-status');
    } else if (input === 'p') {
      setPriorityIndex(TICKET_PRIORITIES.indexOf(ticket.priority));
      setMode('edit-priority');
    } else if (input === 'a') {
      const agents = ticketService.getAgents();
      const currentIdx = agents.findIndex((a) => a.id === ticket.assigneeId);
      const next = agents[(currentIdx + 1) % agents.length];
      void updateTicket({ assigneeId: next?.id ?? null });
    } else if (input === 'c') {
      setMode('add-comment');
    }
  });

  return (
    <Box flexDirection="column">
      <Header
        title={`#${ticket.number} — ${ticket.title}`}
        subtitle={`${formatCategory(ticket.category)} · Updated ${formatRelativeTime(ticket.updatedAt)}`}
      />

      {message ? (
        <Box marginBottom={1}>
          <Text color={colors.success}>{message}</Text>
        </Box>
      ) : null}

      <Box gap={2}>
        <Box flexDirection="column" width="50%">
          <Text>
            Status:{' '}
            <Text bold color={statusColor(ticket.status)}>
              {formatStatus(ticket.status)}
            </Text>
          </Text>
          <Text>
            Priority:{' '}
            <Text bold color={priorityColor(ticket.priority)}>
              {formatPriority(ticket.priority)}
            </Text>
          </Text>
          <Text>Requester: {requester?.name ?? 'Unknown'}</Text>
          <Text>Assignee: {assignee?.name ?? 'Unassigned'}</Text>
          <Text>Tags: {ticket.tags.length ? ticket.tags.join(', ') : '—'}</Text>

          <Box marginTop={1} flexDirection="column">
            <Text bold underline>
              Description
            </Text>
            <Text wrap="wrap">{ticket.description}</Text>
          </Box>

          {Object.keys(ticket.customFields).length > 0 ? (
            <Box marginTop={1} flexDirection="column">
              <Text bold underline>
                Custom Fields
              </Text>
              {Object.entries(ticket.customFields).map(([key, value]) => (
                <Text key={key}>
                  {key}: {String(value)}
                </Text>
              ))}
            </Box>
          ) : null}
        </Box>

        <Box flexDirection="column" flexGrow={1}>
          <Text bold underline>
            Activity ({comments.length})
          </Text>
          {comments.length === 0 ? (
            <Text color={colors.muted}>No comments yet.</Text>
          ) : (
            comments.map((c) => {
              const author = ticketService.getUser(c.authorId);
              return (
                <Box key={c.id} flexDirection="column" marginBottom={1}>
                  <Text color={colors.muted}>
                    {author?.name ?? 'Unknown'}
                    {c.isInternal ? ' (internal)' : ''} ·{' '}
                    {formatRelativeTime(c.createdAt)}
                  </Text>
                  <Text wrap="wrap">{c.body}</Text>
                </Box>
              );
            })
          )}
        </Box>
      </Box>

      {mode === 'edit-status' ? (
        <Box marginTop={1} flexDirection="column">
          <Text bold color={colors.brand}>
            Change status (↑↓ + Enter):
          </Text>
          {TICKET_STATUSES.map((s, i) => (
            <Text key={s} color={i === statusIndex ? colors.highlight : colors.muted}>
              {i === statusIndex ? '▸ ' : '  '}
              {formatStatus(s)}
            </Text>
          ))}
        </Box>
      ) : null}

      {mode === 'edit-priority' ? (
        <Box marginTop={1} flexDirection="column">
          <Text bold color={colors.brand}>
            Change priority (↑↓ + Enter):
          </Text>
          {TICKET_PRIORITIES.map((p, i) => (
            <Text key={p} color={i === priorityIndex ? colors.highlight : colors.muted}>
              {i === priorityIndex ? '▸ ' : '  '}
              {formatPriority(p)}
            </Text>
          ))}
        </Box>
      ) : null}

      {mode === 'add-comment' ? (
        <Box marginTop={1}>
          <Text color={colors.brand}>
            Comment {internalNote ? '(internal)' : '(public)'}:{' '}
          </Text>
          <TextInput value={comment} onChange={setComment} placeholder="Type comment..." />
          <Text color={colors.muted}> Press i to toggle internal · Enter to submit</Text>
        </Box>
      ) : null}

      {mode === 'view' ? (
        <KeyHints
          keys={[
            { key: 's', label: 'Status' },
            { key: 'p', label: 'Priority' },
            { key: 'a', label: 'Assign' },
            { key: 'c', label: 'Comment' },
            { key: 'Esc', label: 'Back' },
          ]}
        />
      ) : (
        <KeyHints keys={[{ key: 'Esc', label: 'Cancel' }]} />
      )}
    </Box>
  );
}
