import React, { useState } from 'react';
import { Box, Text, useApp, useInput } from 'ink';
import type { TicketService } from '../core/ticket-service.js';
import type { PluginManager } from '../plugins/manager.js';
import { StatusBar } from './components.js';
import { ServicesContext } from './context.js';
import { DashboardScreen } from './screens/Dashboard.js';
import { HelpScreen } from './screens/Help.js';
import { PluginsScreen } from './screens/Plugins.js';
import { TicketDetailScreen } from './screens/TicketDetail.js';
import { TicketFormScreen } from './screens/TicketForm.js';
import { TicketListScreen } from './screens/TicketList.js';
import { colors } from './theme.js';

export type Screen =
  | { name: 'dashboard' }
  | { name: 'tickets' }
  | { name: 'ticket-detail'; ticketId: string }
  | { name: 'ticket-new' }
  | { name: 'plugins' }
  | { name: 'help' };

interface AppProps {
  ticketService: TicketService;
  pluginManager: PluginManager;
  currentUserId?: string;
}

export function App({
  ticketService,
  pluginManager,
  currentUserId = 'user-agent-1',
}: AppProps) {
  const { exit } = useApp();
  const [screen, setScreen] = useState<Screen>({ name: 'dashboard' });
  const [statusMessage, setStatusMessage] = useState('Ready');

  const navigate = (next: Screen) => {
    setScreen(next);
    setStatusMessage(`Viewing ${next.name}`);
  };

  useInput((input, key) => {
    const isDetail = screen.name === 'ticket-detail';
    const isForm = screen.name === 'ticket-new';
    const isList = screen.name === 'tickets';
    const isPlugins = screen.name === 'plugins';
    const isHelp = screen.name === 'help';

    if (isDetail || isForm || isList || isPlugins || isHelp) return;

    if (input === 'q' || (key.ctrl && input === 'c')) {
      void pluginManager.unloadAll().finally(() => exit());
      return;
    }

    if (input === 'l') navigate({ name: 'tickets' });
    else if (input === 'n') navigate({ name: 'ticket-new' });
    else if (input === 'd') navigate({ name: 'dashboard' });
    else if (input === 'p') navigate({ name: 'plugins' });
    else if (input === '?') navigate({ name: 'help' });
  });

  const renderScreen = () => {
    switch (screen.name) {
      case 'dashboard':
        return <DashboardScreen />;
      case 'tickets':
        return (
          <TicketListScreen
            currentUserId={currentUserId}
            onSelect={(ticket) => navigate({ name: 'ticket-detail', ticketId: ticket.id })}
            onBack={() => navigate({ name: 'dashboard' })}
          />
        );
      case 'ticket-detail':
        return (
          <TicketDetailScreen
            ticketId={screen.ticketId}
            currentUserId={currentUserId}
            onBack={() => navigate({ name: 'tickets' })}
          />
        );
      case 'ticket-new':
        return (
          <TicketFormScreen
            currentUserId={currentUserId}
            onCreated={(ticketId) => navigate({ name: 'ticket-detail', ticketId })}
            onBack={() => navigate({ name: 'dashboard' })}
          />
        );
      case 'plugins':
        return <PluginsScreen onBack={() => navigate({ name: 'dashboard' })} />;
      case 'help':
        return <HelpScreen onBack={() => navigate({ name: 'dashboard' })} />;
      default:
        return null;
    }
  };

  return (
    <ServicesContext.Provider value={{ ticketService, pluginManager }}>
      <Box flexDirection="column" padding={1} height="100%">
        <Box marginBottom={1}>
          <Text bold color={colors.brand}>
            ticketui
          </Text>
          <Text color={colors.muted}> — Service Desk TUI</Text>
        </Box>

        <Box flexDirection="column" flexGrow={1}>
          {renderScreen()}
        </Box>

        <StatusBar
          left={statusMessage}
          right="Press ? for help · q to quit"
        />
      </Box>
    </ServicesContext.Provider>
  );
}
