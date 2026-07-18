import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Comment, Ticket, User } from './types.js';

export interface Database {
  users: User[];
  tickets: Ticket[];
  comments: Comment[];
  ticketCounter: number;
}

const DEFAULT_DB: Database = {
  users: [
    {
      id: 'user-admin',
      name: 'Admin Agent',
      email: 'admin@ticketui.local',
      role: 'admin',
    },
    {
      id: 'user-agent-1',
      name: 'Support Agent',
      email: 'agent@ticketui.local',
      role: 'agent',
    },
    {
      id: 'user-requester-1',
      name: 'Jane Requester',
      email: 'jane@example.com',
      role: 'requester',
    },
  ],
  tickets: [
    {
      id: 'ticket-1',
      number: 1001,
      title: 'Cannot access VPN from home',
      description:
        'User reports VPN connection fails with error code 619 when connecting from home network.',
      status: 'open',
      priority: 'high',
      category: 'incident',
      requesterId: 'user-requester-1',
      assigneeId: null,
      tags: ['vpn', 'remote'],
      customFields: {},
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'ticket-2',
      number: 1002,
      title: 'Request new laptop for onboarding',
      description:
        'New hire starting next Monday needs a MacBook Pro with standard dev tooling.',
      status: 'in_progress',
      priority: 'medium',
      category: 'request',
      requesterId: 'user-requester-1',
      assigneeId: 'user-agent-1',
      tags: ['hardware', 'onboarding'],
      customFields: {},
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'ticket-3',
      number: 1003,
      title: 'Email delivery delays to external domains',
      description:
        'Outbound emails to @gmail.com addresses are delayed by 2+ hours.',
      status: 'pending',
      priority: 'urgent',
      category: 'problem',
      requesterId: 'user-requester-1',
      assigneeId: 'user-agent-1',
      tags: ['email', 'mail-server'],
      customFields: {},
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      updatedAt: new Date(Date.now() - 7200000).toISOString(),
    },
  ],
  comments: [
    {
      id: 'comment-1',
      ticketId: 'ticket-2',
      authorId: 'user-agent-1',
      body: 'Ordered laptop from procurement. ETA 3 business days.',
      isInternal: true,
      createdAt: new Date(Date.now() - 1800000).toISOString(),
    },
  ],
  ticketCounter: 1003,
};

export class Storage {
  private readonly dbPath: string;
  private data: Database | null = null;

  constructor(dataDir: string) {
    this.dbPath = join(dataDir, 'database.json');
  }

  async init(): Promise<void> {
    await mkdir(dirname(this.dbPath), { recursive: true });

    try {
      const raw = await readFile(this.dbPath, 'utf-8');
      this.data = JSON.parse(raw) as Database;
    } catch {
      this.data = structuredClone(DEFAULT_DB);
      await this.save();
    }
  }

  private ensureLoaded(): Database {
    if (!this.data) {
      throw new Error('Storage not initialized. Call init() first.');
    }
    return this.data;
  }

  async save(): Promise<void> {
    const data = this.ensureLoaded();
    await writeFile(this.dbPath, JSON.stringify(data, null, 2), 'utf-8');
  }

  getUsers(): User[] {
    return [...this.ensureLoaded().users];
  }

  getUser(id: string): User | undefined {
    return this.ensureLoaded().users.find((u) => u.id === id);
  }

  getTickets(): Ticket[] {
    return [...this.ensureLoaded().tickets];
  }

  getTicket(id: string): Ticket | undefined {
    return this.ensureLoaded().tickets.find((t) => t.id === id);
  }

  getComments(ticketId?: string): Comment[] {
    const comments = this.ensureLoaded().comments;
    if (!ticketId) return [...comments];
    return comments.filter((c) => c.ticketId === ticketId);
  }

  async addTicket(ticket: Ticket): Promise<void> {
    const data = this.ensureLoaded();
    data.tickets.push(ticket);
    await this.save();
  }

  async updateTicket(id: string, updates: Partial<Ticket>): Promise<Ticket | undefined> {
    const data = this.ensureLoaded();
    const index = data.tickets.findIndex((t) => t.id === id);
    if (index === -1) return undefined;

    data.tickets[index] = {
      ...data.tickets[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await this.save();
    return data.tickets[index];
  }

  async addComment(comment: Comment): Promise<void> {
    const data = this.ensureLoaded();
    data.comments.push(comment);
    await this.save();
  }

  async nextTicketNumber(): Promise<number> {
    const data = this.ensureLoaded();
    data.ticketCounter += 1;
    await this.save();
    return data.ticketCounter;
  }
}
