import { homedir } from 'node:os';
import { join } from 'node:path';
import { CrmService } from './backend/crm-service.js';
import { startServer } from './backend/server.js';
import { CrmStorage, defaultDbPath } from './backend/storage.js';
import { ApiClient } from './tui/api-client.js';
import { runTui } from './tui/app.js';

async function main(): Promise<void> {
  const dataDir = join(homedir(), '.crm-tui');
  const storage = new CrmStorage(defaultDbPath(dataDir));
  await storage.init();

  const crm = new CrmService(storage);
  const { app, url } = await startServer(crm, '127.0.0.1', 0);

  const api = new ApiClient(url);
  await api.health();

  const shutdown = async () => {
    try {
      await app.close();
    } catch {
      // ignore
    }
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());

  if (!process.stdout.isTTY) {
    console.error('CRM TUI requires an interactive terminal (TTY).');
    await shutdown();
    return;
  }

  await runTui(api);
  await shutdown();
}

main().catch(async (error) => {
  console.error('Failed to start CRM TUI:', error instanceof Error ? error.message : error);
  process.exit(1);
});
