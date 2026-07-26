import { randomUUID } from 'node:crypto';
import type {
  Activity,
  Company,
  Contact,
  CreateActivityInput,
  CreateCompanyInput,
  CreateContactInput,
  CreateDealInput,
  DashboardStats,
  Deal,
  UpdateActivityInput,
  UpdateCompanyInput,
  UpdateContactInput,
  UpdateDealInput,
} from '../shared/types.js';
import { DEAL_STAGES as STAGES } from '../shared/types.js';
import type { CrmStorage } from './storage.js';

const now = () => new Date().toISOString();

export class CrmService {
  constructor(private readonly storage: CrmStorage) {}

  getUsers() {
    return this.storage.getUsers();
  }

  listCompanies(q?: string): Company[] {
    let items = this.storage.listCompanies();
    if (q) {
      const query = q.toLowerCase();
      items = items.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          (c.domain?.toLowerCase().includes(query) ?? false),
      );
    }
    return items.sort((a, b) => a.name.localeCompare(b.name));
  }

  getCompany(id: string) {
    return this.storage.getCompany(id);
  }

  async createCompany(input: CreateCompanyInput): Promise<Company> {
    const company: Company = {
      id: randomUUID(),
      ...input,
      createdAt: now(),
      updatedAt: now(),
    };
    return this.storage.createCompany(company);
  }

  async updateCompany(id: string, input: UpdateCompanyInput) {
    return this.storage.updateCompany(id, input);
  }

  async deleteCompany(id: string) {
    return this.storage.deleteCompany(id);
  }

  listContacts(q?: string): Contact[] {
    let items = this.storage.listContacts();
    if (q) {
      const query = q.toLowerCase();
      items = items.filter(
        (c) =>
          `${c.firstName} ${c.lastName}`.toLowerCase().includes(query) ||
          c.email.toLowerCase().includes(query),
      );
    }
    return items.sort((a, b) =>
      `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`),
    );
  }

  getContact(id: string) {
    return this.storage.getContact(id);
  }

  async createContact(input: CreateContactInput): Promise<Contact> {
    const contact: Contact = {
      id: randomUUID(),
      ...input,
      createdAt: now(),
      updatedAt: now(),
    };
    return this.storage.createContact(contact);
  }

  async updateContact(id: string, input: UpdateContactInput) {
    return this.storage.updateContact(id, input);
  }

  async deleteContact(id: string) {
    return this.storage.deleteContact(id);
  }

  listDeals(q?: string): Deal[] {
    let items = this.storage.listDeals();
    if (q) {
      const query = q.toLowerCase();
      items = items.filter((d) => d.name.toLowerCase().includes(query));
    }
    return items.sort((a, b) => b.amount - a.amount);
  }

  getDeal(id: string) {
    return this.storage.getDeal(id);
  }

  async createDeal(input: CreateDealInput): Promise<Deal> {
    const deal: Deal = {
      id: randomUUID(),
      ...input,
      createdAt: now(),
      updatedAt: now(),
    };
    return this.storage.createDeal(deal);
  }

  async updateDeal(id: string, input: UpdateDealInput) {
    return this.storage.updateDeal(id, input);
  }

  async deleteDeal(id: string) {
    return this.storage.deleteDeal(id);
  }

  listActivities(q?: string): Activity[] {
    let items = this.storage.listActivities();
    if (q) {
      const query = q.toLowerCase();
      items = items.filter(
        (a) =>
          a.subject.toLowerCase().includes(query) ||
          a.body.toLowerCase().includes(query),
      );
    }
    return items.sort((a, b) => {
      const ad = a.dueAt ? new Date(a.dueAt).getTime() : 0;
      const bd = b.dueAt ? new Date(b.dueAt).getTime() : 0;
      return ad - bd;
    });
  }

  getActivity(id: string) {
    return this.storage.getActivity(id);
  }

  async createActivity(input: CreateActivityInput): Promise<Activity> {
    const activity: Activity = {
      id: randomUUID(),
      ...input,
      createdAt: now(),
      updatedAt: now(),
    };
    return this.storage.createActivity(activity);
  }

  async updateActivity(id: string, input: UpdateActivityInput) {
    return this.storage.updateActivity(id, input);
  }

  async deleteActivity(id: string) {
    return this.storage.deleteActivity(id);
  }

  getDashboard(): DashboardStats {
    const deals = this.storage.listDeals();
    const activities = this.storage.listActivities();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dealsByStage = Object.fromEntries(STAGES.map((s) => [s, 0])) as DashboardStats['dealsByStage'];

    let pipelineValue = 0;
    let openDeals = 0;

    for (const deal of deals) {
      dealsByStage[deal.stage] += 1;
      if (deal.stage !== 'won' && deal.stage !== 'lost') {
        openDeals += 1;
        pipelineValue += deal.amount;
      }
    }

    const activitiesDueToday = activities.filter((a) => {
      if (!a.dueAt || a.completed) return false;
      const due = new Date(a.dueAt);
      return due >= today && due < tomorrow;
    }).length;

    return {
      contacts: this.storage.listContacts().length,
      companies: this.storage.listCompanies().length,
      openDeals,
      pipelineValue,
      activitiesDueToday,
      dealsByStage,
    };
  }
}
