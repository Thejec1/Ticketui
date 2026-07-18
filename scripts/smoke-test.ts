import { Storage } from '../src/core/storage.js';
import { TicketService } from '../src/core/ticket-service.js';
import {
  getDataDirectory,
  getDefaultPluginDirectories,
  getProjectRoot,
  PluginManager,
} from '../src/plugins/index.js';

async function smokeTest(): Promise<void> {
  const dataDir = getDataDirectory();
  const storage = new Storage(dataDir);
  await storage.init();

  const ticketService = new TicketService(storage);
  const pluginManager = new PluginManager(ticketService, dataDir);

  await pluginManager.loadFromDirectories(getDefaultPluginDirectories(getProjectRoot()));

  const plugins = pluginManager.getPlugins();
  console.log(`Loaded ${plugins.length} plugins:`);
  for (const p of plugins) {
    console.log(`  - ${p.plugin.manifest.name} v${p.plugin.manifest.version}`);
  }

  const input = await pluginManager.runBeforeTicketCreate({
    title: 'Critical outage in production',
    description: 'All services are down',
  });
  const ticket = await ticketService.createTicket(input);
  await pluginManager.runAfterTicketCreate(ticket);

  console.log(`Created ticket #${ticket.number} priority=${ticket.priority} tags=${ticket.tags.join(',')}`);
  console.log(`SLA deadline: ${ticket.customFields.slaDeadline ?? 'none'}`);

  const stats = ticketService.getStats();
  console.log(`Total tickets: ${stats.total}`);

  await pluginManager.unloadAll();
  console.log('Smoke test passed.');
}

smokeTest().catch((err) => {
  console.error('Smoke test failed:', err);
  process.exit(1);
});
