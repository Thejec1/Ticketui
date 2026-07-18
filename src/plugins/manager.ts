import { readdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';
import type { TicketService } from '../core/ticket-service.js';
import type {
  CreateTicketInput,
  Ticket,
  TicketFilter,
  UpdateTicketInput,
} from '../core/types.js';
import type {
  LoadedPlugin,
  PluginCommand,
  PluginContext,
  PluginLogEntry,
  PluginMenuItem,
  TicketPlugin,
} from './types.js';

function isTicketPlugin(value: unknown): value is TicketPlugin {
  if (!value || typeof value !== 'object') return false;
  const plugin = value as TicketPlugin;
  return (
    typeof plugin.manifest?.name === 'string' &&
    typeof plugin.manifest?.version === 'string'
  );
}

export class PluginManager {
  private plugins: LoadedPlugin[] = [];
  private logs: PluginLogEntry[] = [];
  private readonly dataDir: string;

  constructor(
    private readonly ticketService: TicketService,
    dataDir: string,
  ) {
    this.dataDir = dataDir;
  }

  private createContext(pluginName: string): PluginContext {
    return {
      ticketService: this.ticketService,
      dataDir: this.dataDir,
      log: (message: string) => {
        this.logs.push({
          plugin: pluginName,
          message,
          timestamp: new Date().toISOString(),
        });
      },
    };
  }

  async loadFromDirectories(directories: string[]): Promise<void> {
    const seen = new Set<string>();

    for (const dir of directories) {
      let entries: string[];
      try {
        entries = await readdir(dir);
      } catch {
        continue;
      }

      for (const entry of entries) {
        const fullPath = resolve(dir, entry);
        if (seen.has(fullPath)) continue;
        seen.add(fullPath);

        try {
          const info = await stat(fullPath);
          if (info.isDirectory()) {
            const indexTs = join(fullPath, 'index.ts');
            const indexJs = join(fullPath, 'index.js');
            try {
              await stat(indexTs);
              await this.loadPlugin(indexTs);
            } catch {
              try {
                await stat(indexJs);
                await this.loadPlugin(indexJs);
              } catch {
                // no index file
              }
            }
          } else if (info.isFile() && ['.ts', '.js', '.mjs'].includes(extname(entry))) {
            await this.loadPlugin(fullPath);
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          this.logs.push({
            plugin: entry,
            message: `Failed to load: ${message}`,
            timestamp: new Date().toISOString(),
          });
        }
      }
    }
  }

  async loadPlugin(filePath: string): Promise<void> {
    const resolved = resolve(filePath);
    const module = await import(pathToFileURL(resolved).href);
    const plugin: unknown = module.default ?? module.plugin;

    if (!isTicketPlugin(plugin)) {
      throw new Error(`Invalid plugin at ${resolved}: missing manifest`);
    }

    const duplicate = this.plugins.find(
      (p) => p.plugin.manifest.name === plugin.manifest.name,
    );
    if (duplicate) {
      throw new Error(
        `Plugin "${plugin.manifest.name}" already loaded from ${duplicate.sourcePath}`,
      );
    }

    const loaded: LoadedPlugin = {
      plugin,
      sourcePath: resolved,
      loadedAt: new Date().toISOString(),
    };

    if (plugin.hooks?.onLoad) {
      await plugin.hooks.onLoad(this.createContext(plugin.manifest.name));
    }

    this.plugins.push(loaded);
  }

  async unloadAll(): Promise<void> {
    for (const loaded of [...this.plugins].reverse()) {
      if (loaded.plugin.hooks?.onUnload) {
        await loaded.plugin.hooks.onUnload(
          this.createContext(loaded.plugin.manifest.name),
        );
      }
    }
    this.plugins = [];
  }

  getPlugins(): LoadedPlugin[] {
    return [...this.plugins];
  }

  getLogs(): PluginLogEntry[] {
    return [...this.logs];
  }

  getCommands(): Array<PluginCommand & { pluginName: string }> {
    return this.plugins.flatMap((loaded) =>
      (loaded.plugin.commands ?? []).map((cmd) => ({
        ...cmd,
        pluginName: loaded.plugin.manifest.name,
      })),
    );
  }

  getMenuItems(): Array<PluginMenuItem & { pluginName: string }> {
    return this.plugins.flatMap((loaded) =>
      (loaded.plugin.menuItems ?? []).map((item) => ({
        ...item,
        pluginName: loaded.plugin.manifest.name,
      })),
    );
  }

  async runBeforeTicketCreate(input: CreateTicketInput): Promise<CreateTicketInput> {
    let result = { ...input };

    for (const loaded of this.plugins) {
      const hook = loaded.plugin.hooks?.beforeTicketCreate;
      if (!hook) continue;
      result = await hook(result, this.createContext(loaded.plugin.manifest.name));
    }

    return result;
  }

  async runAfterTicketCreate(ticket: Ticket): Promise<void> {
    for (const loaded of this.plugins) {
      const hook = loaded.plugin.hooks?.afterTicketCreate;
      if (!hook) continue;
      await hook(ticket, this.createContext(loaded.plugin.manifest.name));
    }
  }

  async runBeforeTicketUpdate(
    ticket: Ticket,
    input: UpdateTicketInput,
  ): Promise<UpdateTicketInput> {
    let result = { ...input };

    for (const loaded of this.plugins) {
      const hook = loaded.plugin.hooks?.beforeTicketUpdate;
      if (!hook) continue;
      result = await hook(ticket, result, this.createContext(loaded.plugin.manifest.name));
    }

    return result;
  }

  async runAfterTicketUpdate(ticket: Ticket): Promise<void> {
    for (const loaded of this.plugins) {
      const hook = loaded.plugin.hooks?.afterTicketUpdate;
      if (!hook) continue;
      await hook(ticket, this.createContext(loaded.plugin.manifest.name));
    }
  }

  async applyTicketFilters(
    tickets: Ticket[],
    filter: TicketFilter,
  ): Promise<Ticket[]> {
    let result = tickets;

    for (const loaded of this.plugins) {
      const hook = loaded.plugin.hooks?.onTicketFilter;
      if (!hook) continue;
      result = await hook(result, filter, this.createContext(loaded.plugin.manifest.name));
    }

    return result;
  }

  async executeCommand(
    name: string,
    args: string[],
    log: (message: string) => void,
  ): Promise<boolean> {
    const command = this.getCommands().find((c) => c.name === name);
    if (!command) return false;

    await command.execute({
      ticketService: this.ticketService,
      args,
      log,
    });

    return true;
  }
}

export function getDefaultPluginDirectories(projectRoot: string): string[] {
  return [
    join(projectRoot, 'plugins'),
    join(homedir(), '.ticketui', 'plugins'),
  ];
}

export function getDataDirectory(): string {
  return join(homedir(), '.ticketui');
}

export function getProjectRoot(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), '../..');
}
