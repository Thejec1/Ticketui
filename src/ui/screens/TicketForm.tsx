import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type { CreateTicketInput } from '../../core/types.js';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  formatCategory,
  formatPriority,
} from '../../core/types.js';
import { useServices } from '../context.js';
import { Header, KeyHints } from '../components.js';
import { colors } from '../theme.js';

interface TicketFormScreenProps {
  currentUserId: string;
  onCreated: (ticketId: string) => void;
  onBack: () => void;
}

type FormField = 'title' | 'description' | 'priority' | 'category';

const FIELDS: FormField[] = ['title', 'description', 'priority', 'category'];

export function TicketFormScreen({
  currentUserId,
  onCreated,
  onBack,
}: TicketFormScreenProps) {
  const { ticketService, pluginManager } = useServices();
  const [fieldIndex, setFieldIndex] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priorityIndex, setPriorityIndex] = useState(1);
  const [categoryIndex, setCategoryIndex] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const currentField = FIELDS[fieldIndex];

  const submit = async () => {
    if (!title.trim()) {
      setError('Title is required.');
      setFieldIndex(0);
      return;
    }
    if (!description.trim()) {
      setError('Description is required.');
      setFieldIndex(1);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      let input: CreateTicketInput = {
        title: title.trim(),
        description: description.trim(),
        priority: TICKET_PRIORITIES[priorityIndex],
        category: TICKET_CATEGORIES[categoryIndex],
        requesterId: currentUserId,
        assigneeId: null,
      };

      input = await pluginManager.runBeforeTicketCreate(input);
      const ticket = await ticketService.createTicket(input);
      await pluginManager.runAfterTicketCreate(ticket);
      onCreated(ticket.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ticket');
      setSubmitting(false);
    }
  };

  useInput((input, key) => {
    if (submitting) return;

    if (key.escape) {
      onBack();
      return;
    }

    if (key.tab || key.downArrow) {
      setFieldIndex((i) => (i + 1) % FIELDS.length);
      return;
    }

    if (key.upArrow) {
      setFieldIndex((i) => (i - 1 + FIELDS.length) % FIELDS.length);
      return;
    }

    if (currentField === 'priority') {
      if (key.leftArrow || input === 'h') {
        setPriorityIndex((i) => Math.max(0, i - 1));
      } else if (key.rightArrow || input === 'l') {
        setPriorityIndex((i) => Math.min(TICKET_PRIORITIES.length - 1, i + 1));
      }
    }

    if (currentField === 'category') {
      if (key.leftArrow || input === 'h') {
        setCategoryIndex((i) => Math.max(0, i - 1));
      } else if (key.rightArrow || input === 'l') {
        setCategoryIndex((i) => Math.min(TICKET_CATEGORIES.length - 1, i + 1));
      }
    }

    if (key.return && fieldIndex === FIELDS.length - 1) {
      void submit();
    }
  });

  return (
    <Box flexDirection="column">
      <Header title="New Ticket" subtitle="Create a service desk request" />

      {error ? (
        <Box marginBottom={1}>
          <Text color={colors.danger}>{error}</Text>
        </Box>
      ) : null}

      <Box flexDirection="column" marginBottom={1}>
        <Text color={currentField === 'title' ? colors.brand : colors.muted}>
          Title {currentField === 'title' ? '▸' : ' '}
        </Text>
        {currentField === 'title' ? (
          <TextInput value={title} onChange={setTitle} placeholder="Brief summary..." />
        ) : (
          <Text color={title ? undefined : colors.muted}>{title || '(empty)'}</Text>
        )}
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text color={currentField === 'description' ? colors.brand : colors.muted}>
          Description {currentField === 'description' ? '▸' : ' '}
        </Text>
        {currentField === 'description' ? (
          <TextInput
            value={description}
            onChange={setDescription}
            placeholder="Detailed description..."
          />
        ) : (
          <Text color={description ? undefined : colors.muted}>
            {description || '(empty)'}
          </Text>
        )}
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text color={currentField === 'priority' ? colors.brand : colors.muted}>
          Priority {currentField === 'priority' ? '▸' : ' '}
        </Text>
        <Text>
          {TICKET_PRIORITIES.map((p, i) => (
            <Text
              key={p}
              color={i === priorityIndex ? colors.highlight : colors.muted}
              bold={i === priorityIndex}
            >
              {i === priorityIndex ? `[${formatPriority(p)}]` : ` ${formatPriority(p)} `}
            </Text>
          ))}
        </Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text color={currentField === 'category' ? colors.brand : colors.muted}>
          Category {currentField === 'category' ? '▸' : ' '}
        </Text>
        <Text>
          {TICKET_CATEGORIES.map((c, i) => (
            <Text
              key={c}
              color={i === categoryIndex ? colors.highlight : colors.muted}
              bold={i === categoryIndex}
            >
              {i === categoryIndex ? `[${formatCategory(c)}]` : ` ${formatCategory(c)} `}
            </Text>
          ))}
        </Text>
      </Box>

      {submitting ? (
        <Text color={colors.brand}>Creating ticket...</Text>
      ) : (
        <KeyHints
          keys={[
            { key: 'Tab', label: 'Next field' },
            { key: '←/→', label: 'Cycle options' },
            { key: 'Enter', label: 'Submit (on last field)' },
            { key: 'Esc', label: 'Cancel' },
          ]}
        />
      )}
    </Box>
  );
}
