import { createContext, useContext } from 'react';
import type { TicketService } from '../core/ticket-service.js';
import type { PluginManager } from '../plugins/manager.js';

export interface AppServices {
  ticketService: TicketService;
  pluginManager: PluginManager;
}

export const ServicesContext = createContext<AppServices | null>(null);

export function useServices(): AppServices {
  const ctx = useContext(ServicesContext);
  if (!ctx) {
    throw new Error('useServices must be used within ServicesContext');
  }
  return ctx;
}
