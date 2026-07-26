import Fastify from 'fastify';
import type { CrmService } from './crm-service.js';
import type {
  CreateActivityInput,
  CreateCompanyInput,
  CreateContactInput,
  CreateDealInput,
  UpdateActivityInput,
  UpdateCompanyInput,
  UpdateContactInput,
  UpdateDealInput,
} from '../shared/types.js';

export async function createServer(crm: CrmService) {
  const app = Fastify({ logger: false });

  app.get('/health', async () => ({ ok: true, version: '2.0.0' }));

  app.get('/dashboard', async () => crm.getDashboard());

  app.get('/users', async () => crm.getUsers());

  app.get<{ Querystring: { q?: string } }>('/companies', async (req) =>
    crm.listCompanies(req.query.q),
  );

  app.get<{ Params: { id: string } }>('/companies/:id', async (req, reply) => {
    const company = crm.getCompany(req.params.id);
    if (!company) return reply.code(404).send({ error: 'Not found' });
    return company;
  });

  app.post<{ Body: CreateCompanyInput }>('/companies', async (req) =>
    crm.createCompany(req.body),
  );

  app.patch<{ Params: { id: string }; Body: UpdateCompanyInput }>(
    '/companies/:id',
    async (req, reply) => {
      const company = await crm.updateCompany(req.params.id, req.body);
      if (!company) return reply.code(404).send({ error: 'Not found' });
      return company;
    },
  );

  app.delete<{ Params: { id: string } }>('/companies/:id', async (req, reply) => {
    const ok = await crm.deleteCompany(req.params.id);
    if (!ok) return reply.code(404).send({ error: 'Not found' });
    return { ok: true };
  });

  app.get<{ Querystring: { q?: string } }>('/contacts', async (req) =>
    crm.listContacts(req.query.q),
  );

  app.get<{ Params: { id: string } }>('/contacts/:id', async (req, reply) => {
    const contact = crm.getContact(req.params.id);
    if (!contact) return reply.code(404).send({ error: 'Not found' });
    return contact;
  });

  app.post<{ Body: CreateContactInput }>('/contacts', async (req) =>
    crm.createContact(req.body),
  );

  app.patch<{ Params: { id: string }; Body: UpdateContactInput }>(
    '/contacts/:id',
    async (req, reply) => {
      const contact = await crm.updateContact(req.params.id, req.body);
      if (!contact) return reply.code(404).send({ error: 'Not found' });
      return contact;
    },
  );

  app.delete<{ Params: { id: string } }>('/contacts/:id', async (req, reply) => {
    const ok = await crm.deleteContact(req.params.id);
    if (!ok) return reply.code(404).send({ error: 'Not found' });
    return { ok: true };
  });

  app.get<{ Querystring: { q?: string } }>('/deals', async (req) =>
    crm.listDeals(req.query.q),
  );

  app.get<{ Params: { id: string } }>('/deals/:id', async (req, reply) => {
    const deal = crm.getDeal(req.params.id);
    if (!deal) return reply.code(404).send({ error: 'Not found' });
    return deal;
  });

  app.post<{ Body: CreateDealInput }>('/deals', async (req) => crm.createDeal(req.body));

  app.patch<{ Params: { id: string }; Body: UpdateDealInput }>(
    '/deals/:id',
    async (req, reply) => {
      const deal = await crm.updateDeal(req.params.id, req.body);
      if (!deal) return reply.code(404).send({ error: 'Not found' });
      return deal;
    },
  );

  app.delete<{ Params: { id: string } }>('/deals/:id', async (req, reply) => {
    const ok = await crm.deleteDeal(req.params.id);
    if (!ok) return reply.code(404).send({ error: 'Not found' });
    return { ok: true };
  });

  app.get<{ Querystring: { q?: string } }>('/activities', async (req) =>
    crm.listActivities(req.query.q),
  );

  app.get<{ Params: { id: string } }>('/activities/:id', async (req, reply) => {
    const activity = crm.getActivity(req.params.id);
    if (!activity) return reply.code(404).send({ error: 'Not found' });
    return activity;
  });

  app.post<{ Body: CreateActivityInput }>('/activities', async (req) =>
    crm.createActivity(req.body),
  );

  app.patch<{ Params: { id: string }; Body: UpdateActivityInput }>(
    '/activities/:id',
    async (req, reply) => {
      const activity = await crm.updateActivity(req.params.id, req.body);
      if (!activity) return reply.code(404).send({ error: 'Not found' });
      return activity;
    },
  );

  app.delete<{ Params: { id: string } }>('/activities/:id', async (req, reply) => {
    const ok = await crm.deleteActivity(req.params.id);
    if (!ok) return reply.code(404).send({ error: 'Not found' });
    return { ok: true };
  });

  return app;
}

export async function startServer(
  crm: CrmService,
  host = '127.0.0.1',
  port = 0,
): Promise<{ app: Awaited<ReturnType<typeof createServer>>; url: string }> {
  const app = await createServer(crm);
  const address = await app.listen({ host, port });
  const url = typeof address === 'string' ? `http://${address}` : `http://${host}:${port}`;
  // Fastify listen returns full URL in v5 when using string
  const actualUrl =
    typeof address === 'string' && address.startsWith('http')
      ? address
      : `http://${host}:${(app.server.address() as { port: number }).port}`;
  return { app, url: actualUrl };
}
