export type TicketStatus =
  | 'open'
  | 'in_progress'
  | 'pending'
  | 'resolved'
  | 'closed';

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

export type TicketCategory = 'incident' | 'request' | 'problem' | 'change';

export type UserRole = 'agent' | 'admin' | 'requester';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Comment {
  id: string;
  ticketId: string;
  authorId: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface Ticket {
  id: string;
  number: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  requesterId: string;
  assigneeId: string | null;
  tags: string[];
  customFields: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface TicketFilter {
  status?: TicketStatus | TicketStatus[];
  priority?: TicketPriority | TicketPriority[];
  category?: TicketCategory | TicketCategory[];
  assigneeId?: string | null;
  requesterId?: string;
  search?: string;
  tags?: string[];
}

export interface CreateTicketInput {
  title: string;
  description: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  requesterId?: string;
  assigneeId?: string | null;
  tags?: string[];
  customFields?: Record<string, unknown>;
}

export interface UpdateTicketInput {
  title?: string;
  description?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  assigneeId?: string | null;
  tags?: string[];
  customFields?: Record<string, unknown>;
}

export interface CreateCommentInput {
  ticketId: string;
  authorId: string;
  body: string;
  isInternal?: boolean;
}

export interface TicketStats {
  total: number;
  byStatus: Record<TicketStatus, number>;
  byPriority: Record<TicketPriority, number>;
  unassigned: number;
}

export const TICKET_STATUSES: TicketStatus[] = [
  'open',
  'in_progress',
  'pending',
  'resolved',
  'closed',
];

export const TICKET_PRIORITIES: TicketPriority[] = [
  'low',
  'medium',
  'high',
  'urgent',
];

export const TICKET_CATEGORIES: TicketCategory[] = [
  'incident',
  'request',
  'problem',
  'change',
];

export function formatStatus(status: TicketStatus): string {
  return status.replace(/_/g, ' ');
}

export function formatPriority(priority: TicketPriority): string {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

export function formatCategory(category: TicketCategory): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}
