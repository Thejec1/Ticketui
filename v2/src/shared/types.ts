export type DealStage =
  | 'lead'
  | 'qualified'
  | 'proposal'
  | 'negotiation'
  | 'won'
  | 'lost';

export type ActivityType = 'call' | 'email' | 'meeting' | 'note' | 'task';

export interface Company {
  id: string;
  name: string;
  domain: string | null;
  industry: string | null;
  employeeCount: number | null;
  phone: string | null;
  city: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  title: string | null;
  companyId: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Deal {
  id: string;
  name: string;
  amount: number;
  stage: DealStage;
  probability: number;
  contactId: string | null;
  companyId: string | null;
  ownerId: string;
  closeDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  subject: string;
  body: string;
  contactId: string | null;
  dealId: string | null;
  dueAt: string | null;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface DashboardStats {
  contacts: number;
  companies: number;
  openDeals: number;
  pipelineValue: number;
  activitiesDueToday: number;
  dealsByStage: Record<DealStage, number>;
}

export type CreateCompanyInput = Omit<Company, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateCompanyInput = Partial<CreateCompanyInput>;

export type CreateContactInput = Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateContactInput = Partial<CreateContactInput>;

export type CreateDealInput = Omit<Deal, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateDealInput = Partial<CreateDealInput>;

export type CreateActivityInput = Omit<Activity, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateActivityInput = Partial<CreateActivityInput>;

export const DEAL_STAGES: DealStage[] = [
  'lead',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost',
];

export const ACTIVITY_TYPES: ActivityType[] = [
  'call',
  'email',
  'meeting',
  'note',
  'task',
];

export function formatStage(stage: DealStage): string {
  return stage.charAt(0).toUpperCase() + stage.slice(1);
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function contactDisplayName(c: Pick<Contact, 'firstName' | 'lastName'>): string {
  return `${c.firstName} ${c.lastName}`.trim();
}
