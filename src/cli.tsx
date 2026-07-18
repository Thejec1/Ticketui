#!/usr/bin/env node
import { render } from 'ink';
import React from 'react';
import { Storage } from './core/storage.js';
import { TicketService } from './core/ticket-service.js';
import {
  getDataDirectory,
  getDefaultPluginDirectories,
  getProjectRoot,
  PluginManager,
} from './plugins/index.js';
import { App } from './ui/App.js';

async function main(): Promise<void> {
  const dataDir = getDataDirectory();
  const storage = new Storage(dataDir);
  await storage.init();

  const ticketService = new TicketService(storage);
  const pluginManager = new PluginManager(ticketService, dataDir);

  const pluginDirs = getDefaultPluginDirectories(getProjectRoot());
  await pluginManager.loadFromDirectories(pluginDirs);

  const { waitUntilExit } = render(
    <App ticketService={ticketService} pluginManager={pluginManager} />,
  );

  await waitUntilExit();
  await pluginManager.unloadAll();
}

main().catch((error) => {
  console.error('Fatal error:', error instanceof Error ? error.message : error);
  process.exit(1);
});
