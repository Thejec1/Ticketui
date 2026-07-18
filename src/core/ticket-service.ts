import { randomUUID } from 'node:crypto';
import type { Storage } from './storage.js';
import type {
  Comment,
  CreateCommentInput,
  CreateTicketInput,
  Ticket,
  TicketFilter,
  TicketStats,
  TicketStatus,
  UpdateTicketInput,
  User,
} from './types.js';
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from './types.js';

export class TicketService {
  constructor(private readonly storage: Storage) {}

  getUsers(): User[] {
    return this.storage.getUsers();
  }

  getUser(id: string): User | undefined {
    return this.storage.getUser(id);
  }

  getAgents(): User[] {
    return this.storage.getUsers().filter((u) => u.role === 'agent' || u.role === 'admin');
  }

  getTicket(id: string): Ticket | undefined {
    return this.storage.getTicket(id);
  }

  getTicketByNumber(number: number): Ticket | undefined {
    return this.storage.getTickets().find((t) => t.number === number);
  }

  listTickets(filter?: TicketFilter): Ticket[] {
    let tickets = this.storage.getTickets();

    if (filter?.status) {
      const statuses = Array.isArray(filter.status) ? filter.status : [filter.status];
      tickets = tickets.filter((t) => statuses.includes(t.status));
    }

    if (filter?.priority) {
      const priorities = Array.isArray(filter.priority)
        ? filter.priority
        : [filter.priority];
      tickets = tickets.filter((t) => priorities.includes(t.priority));
    }

    if (filter?.category) {
      const categories = Array.isArray(filter.category)
        ? filter.category
        : [filter.category];
      tickets = tickets.filter((t) => categories.includes(t.category));
    }

    if (filter?.assigneeId !== undefined) {
      tickets = tickets.filter((t) => t.assigneeId === filter.assigneeId);
    }

    if (filter?.requesterId) {
      tickets = tickets.filter((t) => t.requesterId === filter.requesterId);
    }

    if (filter?.tags?.length) {
      tickets = tickets.filter((t) =>
        filter.tags!.some((tag) => t.tags.includes(tag)),
      );
    }

    if (filter?.search) {
      const query = filter.search.toLowerCase();
      tickets = tickets.filter(
        (t) =>
          t.title.toLowerCase().includes(query) ||
          t.description.toLowerCase().includes(query) ||
          String(t.number).includes(query) ||
          t.tags.some((tag) => tag.toLowerCase().includes(query)),
      );
    }

    return tickets.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }

  getComments(ticketId: string): Comment[] {
    return this.storage
      .getComments(ticketId)
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
  }

  async createTicket(input: CreateTicketInput): Promise<Ticket> {
    const number = await this.storage.nextTicketNumber();
    const now = new Date().toISOString();

    const ticket: Ticket = {
      id: randomUUID(),
      number,
      title: input.title,
      description: input.description,
      status: input.status ?? 'open',
      priority: input.priority ?? 'medium',
      category: input.category ?? 'request',
      requesterId: input.requesterId ?? 'user-requester-1',
      assigneeId: input.assigneeId ?? null,
      tags: input.tags ?? [],
      customFields: input.customFields ?? {},
      createdAt: now,
      updatedAt: now,
    };

    await this.storage.addTicket(ticket);
    return ticket;
  }

  async updateTicket(id: string, input: UpdateTicketInput): Promise<Ticket | undefined> {
    return this.storage.updateTicket(id, input);
  }

  async addComment(input: CreateCommentInput): Promise<Comment> {
    const comment: Comment = {
      id: randomUUID(),
      ticketId: input.ticketId,
      authorId: input.authorId,
      body: input.body,
      isInternal: input.isInternal ?? false,
      createdAt: new Date().toISOString(),
    };

    await this.storage.addComment(comment);
    return comment;
  }

  getStats(): TicketStats {
    const tickets = this.storage.getTickets();

    const byStatus = Object.fromEntries(
      TICKET_STATUSES.map((s) => [s, 0]),
    ) as Record<TicketStatus, number>;

    const byPriority = Object.fromEntries(
      TICKET_PRIORITIES.map((p) => [p, 0]),
    ) as TicketStats['byPriority'];

    for (const ticket of tickets) {
      byStatus[ticket.status] += 1;
      byPriority[ticket.priority] += 1;
    }

    return {
      total: tickets.length,
      byStatus,
      byPriority,
      unassigned: tickets.filter((t) => !t.assigneeId && t.status !== 'closed').length,
    };
  }
}
