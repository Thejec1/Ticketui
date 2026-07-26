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
  DealStage,
  UpdateActivityInput,
  UpdateCompanyInput,
  UpdateContactInput,
  UpdateDealInput,
  User,
} from './types.js';

export interface ApiRoutes {
  health: { method: 'GET'; response: { ok: boolean; version: string } };
  dashboard: { method: 'GET'; response: DashboardStats };
  users: { method: 'GET'; response: User[] };
  companies: {
    list: { method: 'GET'; response: Company[] };
    get: { method: 'GET'; response: Company };
    create: { method: 'POST'; body: CreateCompanyInput; response: Company };
    update: { method: 'PATCH'; body: UpdateCompanyInput; response: Company };
    remove: { method: 'DELETE'; response: { ok: boolean } };
  };
  contacts: {
    list: { method: 'GET'; response: Contact[] };
    get: { method: 'GET'; response: Contact };
    create: { method: 'POST'; body: CreateContactInput; response: Contact };
    update: { method: 'PATCH'; body: UpdateContactInput; response: Contact };
    remove: { method: 'DELETE'; response: { ok: boolean } };
  };
  deals: {
    list: { method: 'GET'; response: Deal[] };
    get: { method: 'GET'; response: Deal };
    create: { method: 'POST'; body: CreateDealInput; response: Deal };
    update: { method: 'PATCH'; body: UpdateDealInput; response: Deal };
    remove: { method: 'DELETE'; response: { ok: boolean } };
  };
  activities: {
    list: { method: 'GET'; response: Activity[] };
    get: { method: 'GET'; response: Activity };
    create: { method: 'POST'; body: CreateActivityInput; response: Activity };
    update: { method: 'PATCH'; body: UpdateActivityInput; response: Activity };
    remove: { method: 'DELETE'; response: { ok: boolean } };
  };
}

export type SearchQuery = {
  q?: string;
  stage?: DealStage;
};
