import type { TicketService } from '../core/ticket-service.js';
import type {
  CreateTicketInput,
  Ticket,
  TicketFilter,
  UpdateTicketInput,
} from '../core/types.js';

export interface PluginManifest {
  name: string;
  version: string;
  description?: string;
  author?: string;
}

export interface PluginCommandContext {
  ticketService: TicketService;
  args: string[];
  log: (message: string) => void;
}

export interface PluginCommand {
  name: string;
  description: string;
  usage?: string;
  execute: (ctx: PluginCommandContext) => Promise<void> | void;
}

export interface PluginMenuItem {
  label: string;
  description?: string;
  action: () => Promise<string> | string;
}

export interface PluginTicketField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'select';
  options?: string[];
  defaultValue?: unknown;
}

export interface PluginContext {
  ticketService: TicketService;
  dataDir: string;
  log: (message: string) => void;
}

export interface PluginHooks {
  onLoad?: (ctx: PluginContext) => Promise<void> | void;
  onUnload?: (ctx: PluginContext) => Promise<void> | void;
  beforeTicketCreate?: (
    input: CreateTicketInput,
    ctx: PluginContext,
  ) => Promise<CreateTicketInput> | CreateTicketInput;
  afterTicketCreate?: (ticket: Ticket, ctx: PluginContext) => Promise<void> | void;
  beforeTicketUpdate?: (
    ticket: Ticket,
    input: UpdateTicketInput,
    ctx: PluginContext,
  ) => Promise<UpdateTicketInput> | UpdateTicketInput;
  afterTicketUpdate?: (
    ticket: Ticket,
    ctx: PluginContext,
  ) => Promise<void> | void;
  onTicketFilter?: (
    tickets: Ticket[],
    filter: TicketFilter,
    ctx: PluginContext,
  ) => Promise<Ticket[]> | Ticket[];
}

export interface TicketPlugin {
  manifest: PluginManifest;
  hooks?: PluginHooks;
  commands?: PluginCommand[];
  menuItems?: PluginMenuItem[];
  ticketFields?: PluginTicketField[];
}

export interface LoadedPlugin {
  plugin: TicketPlugin;
  sourcePath: string;
  loadedAt: string;
}

export interface PluginLogEntry {
  plugin: string;
  message: string;
  timestamp: string;
}
