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
  User,
} from '../shared/types.js';

export class ApiClient {
  constructor(private readonly baseUrl: string) {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `HTTP ${res.status}`);
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  health() {
    return this.request<{ ok: boolean; version: string }>('/health');
  }

  dashboard() {
    return this.request<DashboardStats>('/dashboard');
  }

  users() {
    return this.request<User[]>('/users');
  }

  listCompanies(q?: string) {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    return this.request<Company[]>(`/companies${qs}`);
  }

  createCompany(body: CreateCompanyInput) {
    return this.request<Company>('/companies', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  updateCompany(id: string, body: UpdateCompanyInput) {
    return this.request<Company>(`/companies/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  deleteCompany(id: string) {
    return this.request<{ ok: boolean }>(`/companies/${id}`, { method: 'DELETE' });
  }

  listContacts(q?: string) {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    return this.request<Contact[]>(`/contacts${qs}`);
  }

  createContact(body: CreateContactInput) {
    return this.request<Contact>('/contacts', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  updateContact(id: string, body: UpdateContactInput) {
    return this.request<Contact>(`/contacts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  deleteContact(id: string) {
    return this.request<{ ok: boolean }>(`/contacts/${id}`, { method: 'DELETE' });
  }

  listDeals(q?: string) {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    return this.request<Deal[]>(`/deals${qs}`);
  }

  createDeal(body: CreateDealInput) {
    return this.request<Deal>('/deals', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  updateDeal(id: string, body: UpdateDealInput) {
    return this.request<Deal>(`/deals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  deleteDeal(id: string) {
    return this.request<{ ok: boolean }>(`/deals/${id}`, { method: 'DELETE' });
  }

  listActivities(q?: string) {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    return this.request<Activity[]>(`/activities${qs}`);
  }

  createActivity(body: CreateActivityInput) {
    return this.request<Activity>('/activities', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  updateActivity(id: string, body: UpdateActivityInput) {
    return this.request<Activity>(`/activities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  deleteActivity(id: string) {
    return this.request<{ ok: boolean }>(`/activities/${id}`, { method: 'DELETE' });
  }
}
