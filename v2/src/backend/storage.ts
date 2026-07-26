import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type {
  Activity,
  Company,
  Contact,
  Deal,
  User,
} from '../shared/types.js';

export interface Database {
  users: User[];
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  activities: Activity[];
}

const now = () => new Date().toISOString();

const DEFAULT_DB: Database = {
  users: [
    { id: 'user-1', name: 'Alex Morgan', email: 'alex@crm.local' },
    { id: 'user-2', name: 'Sam Rivera', email: 'sam@crm.local' },
  ],
  companies: [
    {
      id: 'co-1',
      name: 'Northwind Labs',
      domain: 'northwind.io',
      industry: 'Software',
      employeeCount: 120,
      phone: '+1 555-0100',
      city: 'Seattle',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'co-2',
      name: 'Brightline Retail',
      domain: 'brightline.shop',
      industry: 'Retail',
      employeeCount: 450,
      phone: '+1 555-0142',
      city: 'Chicago',
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  contacts: [
    {
      id: 'ct-1',
      firstName: 'Jordan',
      lastName: 'Lee',
      email: 'jordan@northwind.io',
      phone: '+1 555-0111',
      title: 'VP Engineering',
      companyId: 'co-1',
      ownerId: 'user-1',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'ct-2',
      firstName: 'Taylor',
      lastName: 'Nguyen',
      email: 'taylor@brightline.shop',
      phone: '+1 555-0155',
      title: 'Head of Ops',
      companyId: 'co-2',
      ownerId: 'user-1',
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  deals: [
    {
      id: 'dl-1',
      name: 'Northwind Platform Renewal',
      amount: 84000,
      stage: 'proposal',
      probability: 60,
      contactId: 'ct-1',
      companyId: 'co-1',
      ownerId: 'user-1',
      closeDate: new Date(Date.now() + 86400000 * 21).toISOString(),
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'dl-2',
      name: 'Brightline POS Rollout',
      amount: 125000,
      stage: 'negotiation',
      probability: 75,
      contactId: 'ct-2',
      companyId: 'co-2',
      ownerId: 'user-2',
      closeDate: new Date(Date.now() + 86400000 * 14).toISOString(),
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'dl-3',
      name: 'Northwind Pilot',
      amount: 18000,
      stage: 'qualified',
      probability: 35,
      contactId: 'ct-1',
      companyId: 'co-1',
      ownerId: 'user-2',
      closeDate: new Date(Date.now() + 86400000 * 45).toISOString(),
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  activities: [
    {
      id: 'ac-1',
      type: 'meeting',
      subject: 'Renewal discovery call',
      body: 'Review contract terms and expansion seats.',
      contactId: 'ct-1',
      dealId: 'dl-1',
      dueAt: new Date(Date.now() + 86400000).toISOString(),
      completed: false,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'ac-2',
      type: 'task',
      subject: 'Send revised quote',
      body: 'Include onboarding package line items.',
      contactId: 'ct-2',
      dealId: 'dl-2',
      dueAt: new Date().toISOString(),
      completed: false,
      createdAt: now(),
      updatedAt: now(),
    },
  ],
};

export class CrmStorage {
  private data: Database | null = null;

  constructor(private readonly dbPath: string) {}

  async init(): Promise<void> {
    await mkdir(dirname(this.dbPath), { recursive: true });
    try {
      const raw = await readFile(this.dbPath, 'utf-8');
      this.data = JSON.parse(raw) as Database;
    } catch {
      this.data = structuredClone(DEFAULT_DB);
      await this.persist();
    }
  }

  private loaded(): Database {
    if (!this.data) throw new Error('Storage not initialized');
    return this.data;
  }

  private async persist(): Promise<void> {
    await writeFile(this.dbPath, JSON.stringify(this.loaded(), null, 2), 'utf-8');
  }

  getUsers(): User[] {
    return [...this.loaded().users];
  }

  listCompanies(): Company[] {
    return [...this.loaded().companies];
  }

  getCompany(id: string): Company | undefined {
    return this.loaded().companies.find((c) => c.id === id);
  }

  async createCompany(company: Company): Promise<Company> {
    this.loaded().companies.push(company);
    await this.persist();
    return company;
  }

  async updateCompany(id: string, patch: Partial<Company>): Promise<Company | undefined> {
    const db = this.loaded();
    const idx = db.companies.findIndex((c) => c.id === id);
    if (idx === -1) return undefined;
    db.companies[idx] = { ...db.companies[idx], ...patch, updatedAt: now() };
    await this.persist();
    return db.companies[idx];
  }

  async deleteCompany(id: string): Promise<boolean> {
    const db = this.loaded();
    const before = db.companies.length;
    db.companies = db.companies.filter((c) => c.id !== id);
    if (db.companies.length === before) return false;
    await this.persist();
    return true;
  }

  listContacts(): Contact[] {
    return [...this.loaded().contacts];
  }

  getContact(id: string): Contact | undefined {
    return this.loaded().contacts.find((c) => c.id === id);
  }

  async createContact(contact: Contact): Promise<Contact> {
    this.loaded().contacts.push(contact);
    await this.persist();
    return contact;
  }

  async updateContact(id: string, patch: Partial<Contact>): Promise<Contact | undefined> {
    const db = this.loaded();
    const idx = db.contacts.findIndex((c) => c.id === id);
    if (idx === -1) return undefined;
    db.contacts[idx] = { ...db.contacts[idx], ...patch, updatedAt: now() };
    await this.persist();
    return db.contacts[idx];
  }

  async deleteContact(id: string): Promise<boolean> {
    const db = this.loaded();
    const before = db.contacts.length;
    db.contacts = db.contacts.filter((c) => c.id !== id);
    if (db.contacts.length === before) return false;
    await this.persist();
    return true;
  }

  listDeals(): Deal[] {
    return [...this.loaded().deals];
  }

  getDeal(id: string): Deal | undefined {
    return this.loaded().deals.find((d) => d.id === id);
  }

  async createDeal(deal: Deal): Promise<Deal> {
    this.loaded().deals.push(deal);
    await this.persist();
    return deal;
  }

  async updateDeal(id: string, patch: Partial<Deal>): Promise<Deal | undefined> {
    const db = this.loaded();
    const idx = db.deals.findIndex((d) => d.id === id);
    if (idx === -1) return undefined;
    db.deals[idx] = { ...db.deals[idx], ...patch, updatedAt: now() };
    await this.persist();
    return db.deals[idx];
  }

  async deleteDeal(id: string): Promise<boolean> {
    const db = this.loaded();
    const before = db.deals.length;
    db.deals = db.deals.filter((d) => d.id !== id);
    if (db.deals.length === before) return false;
    await this.persist();
    return true;
  }

  listActivities(): Activity[] {
    return [...this.loaded().activities];
  }

  getActivity(id: string): Activity | undefined {
    return this.loaded().activities.find((a) => a.id === id);
  }

  async createActivity(activity: Activity): Promise<Activity> {
    this.loaded().activities.push(activity);
    await this.persist();
    return activity;
  }

  async updateActivity(id: string, patch: Partial<Activity>): Promise<Activity | undefined> {
    const db = this.loaded();
    const idx = db.activities.findIndex((a) => a.id === id);
    if (idx === -1) return undefined;
    db.activities[idx] = { ...db.activities[idx], ...patch, updatedAt: now() };
    await this.persist();
    return db.activities[idx];
  }

  async deleteActivity(id: string): Promise<boolean> {
    const db = this.loaded();
    const before = db.activities.length;
    db.activities = db.activities.filter((a) => a.id !== id);
    if (db.activities.length === before) return false;
    await this.persist();
    return true;
  }
}

export function defaultDbPath(dataDir: string): string {
  return join(dataDir, 'crm-database.json');
}
