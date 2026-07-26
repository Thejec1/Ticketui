import type { ModuleId } from './types.js';

export interface CommandResult {
  handled: boolean;
  message?: string;
  action?:
    | { type: 'navigate'; module: ModuleId; query?: string }
    | { type: 'refresh' }
    | { type: 'new' }
    | { type: 'delete' }
    | { type: 'find'; query: string };
}

export function parseCommandLine(raw: string): CommandResult {
  const line = raw.trim();
  if (!line) return { handled: false };

  if (!line.startsWith('/')) {
    return { handled: true, action: { type: 'find', query: line } };
  }

  const [cmd, ...rest] = line.slice(1).split(/\s+/);
  const arg = rest.join(' ').trim();
  const c = cmd.toLowerCase();

  const nav: Record<string, ModuleId> = {
    dashboard: 'dashboard',
    home: 'dashboard',
    contacts: 'contacts',
    companies: 'companies',
    deals: 'deals',
    activities: 'activities',
    activity: 'activities',
  };

  if (c === 'help' || c === '?') {
    return {
      handled: true,
      message:
        '/dashboard /contacts /companies /deals /activities · /new /refresh /delete · /find <q> · or type to filter',
    };
  }

  if (c === 'new') return { handled: true, action: { type: 'new' } };
  if (c === 'refresh' || c === 'r') return { handled: true, action: { type: 'refresh' } };
  if (c === 'delete' || c === 'del') return { handled: true, action: { type: 'delete' } };
  if (c === 'find' || c === 'search') {
    return { handled: true, action: { type: 'find', query: arg } };
  }

  const module = nav[c];
  if (module) {
    if (arg) {
      return { handled: true, action: { type: 'navigate', module, query: arg } };
    }
    return { handled: true, action: { type: 'navigate', module } };
  }

  return { handled: true, message: `Unknown command /${cmd} — try /help` };
}
