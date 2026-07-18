export type {
  Comment,
  CreateCommentInput,
  CreateTicketInput,
  Ticket,
  TicketCategory,
  TicketFilter,
  TicketPriority,
  TicketStats,
  TicketStatus,
  UpdateTicketInput,
  User,
  UserRole,
} from './core/types.js';

export {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  formatCategory,
  formatPriority,
  formatStatus,
} from './core/types.js';

export type {
  LoadedPlugin,
  PluginCommand,
  PluginCommandContext,
  PluginContext,
  PluginHooks,
  PluginLogEntry,
  PluginManifest,
  PluginMenuItem,
  PluginTicketField,
  TicketPlugin,
} from './plugins/index.js';
