import { homedir } from 'node:os';
import { join } from 'node:path';
import { CrmService } from '../src/backend/crm-service.js';
import { startServer } from '../src/backend/server.js';
import { CrmStorage, defaultDbPath } from '../src/backend/storage.js';

async function smoke(): Promise<void> {
  const dataDir = join(homedir(), '.crm-tui');
  const storage = new CrmStorage(defaultDbPath(dataDir));
  await storage.init();
  const crm = new CrmService(storage);
  const { app, url } = await startServer(crm, '127.0.0.1', 0);

  const dashboard = await fetch(`${url}/dashboard`).then((r) => r.json());
  const contacts = await fetch(`${url}/contacts`).then((r) => r.json());

  console.log('API URL:', url);
  console.log('Dashboard:', dashboard);
  console.log('Contacts:', contacts.length);

  await app.close();
  console.log('v2 API smoke test passed');
}

smoke().catch((err) => {
  console.error(err);
  process.exit(1);
});
