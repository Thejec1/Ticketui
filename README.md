# ticketui

> **v2 preview:** [`v2/`](v2/) is a separate **CRM** app (TypeScript backend + GUI-style TUI with mouse support). See [`v2/README.md`](v2/README.md).

A **TypeScript-only** terminal UI (TUI) for IT service desk ticketing — inspired by FreshService — with a first-class **plugin system** for extending capabilities.

![ticketui dashboard](https://img.shields.io/badge/runtime-Node.js%2018%2B-green) ![TypeScript](https://img.shields.io/badge/language-TypeScript-blue)

## Features

- **Ticket management** — create, view, update, assign, and comment on tickets
- **Service desk workflows** — statuses, priorities, categories, tags, and internal notes
- **Dashboard** — queue overview with counts by status and priority
- **Search & filters** — full-text search, open/mine/unassigned filters
- **Plugin architecture** — hooks, commands, menu items, and custom ticket fields
- **Local persistence** — data stored in `~/.ticketui/database.json`

## Quick Start

```bash
npm install
npm run dev
```

Or build and run:

```bash
npm run build
npm start
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `d` | Dashboard |
| `l` | Ticket list |
| `n` | New ticket |
| `p` | Plugins |
| `?` | Help |
| `q` | Quit |

### Ticket List

| Key | Action |
|-----|--------|
| `j` / `k` or `↑` / `↓` | Navigate |
| `Enter` | Open ticket |
| `/` | Search |
| `a` / `o` / `m` / `u` | Filter: all / open / mine / unassigned |

### Ticket Detail

| Key | Action |
|-----|--------|
| `s` | Change status |
| `p` | Change priority |
| `a` | Cycle assignee |
| `c` | Add comment |

## Plugin System

Plugins extend ticketui without modifying core code. Drop a `.ts` or `.js` file (or a folder with `index.ts`) into:

- `./plugins/` (project-local)
- `~/.ticketui/plugins/` (user-global)

### Plugin API

Export a default `TicketPlugin` object:

```typescript
import type { TicketPlugin } from 'ticketui';

const plugin: TicketPlugin = {
  manifest: {
    name: 'my-plugin',
    version: '1.0.0',
    description: 'Does something useful',
  },

  hooks: {
    onLoad(ctx) {
      ctx.log('Loaded!');
    },
    beforeTicketCreate(input) {
      return { ...input, tags: [...(input.tags ?? []), 'tagged'] };
    },
    afterTicketCreate(ticket, ctx) {
      ctx.log(`Created #${ticket.number}`);
    },
    beforeTicketUpdate(ticket, input) {
      return input;
    },
    afterTicketUpdate(ticket, ctx) {
      ctx.log(`Updated #${ticket.number}`);
    },
    onTicketFilter(tickets, filter) {
      return tickets;
    },
  },

  commands: [
    {
      name: 'my-cmd',
      description: 'Run from Plugins screen with :my-cmd',
      execute(ctx) {
        ctx.log('Hello from plugin!');
      },
    },
  ],

  menuItems: [
    {
      label: 'My Action',
      description: 'Press number key in Plugins screen',
      action() {
        return 'Action completed';
      },
    },
  ],

  ticketFields: [
    { key: 'customField', label: 'Custom Field', type: 'text' },
  ],
};

export default plugin;
```

### Available Hooks

| Hook | When |
|------|------|
| `onLoad` | Plugin is loaded at startup |
| `onUnload` | App is shutting down |
| `beforeTicketCreate` | Before a ticket is saved (can modify input) |
| `afterTicketCreate` | After a ticket is created |
| `beforeTicketUpdate` | Before a ticket is updated (can modify input) |
| `afterTicketUpdate` | After a ticket is updated |
| `onTicketFilter` | After built-in filters are applied |

### Built-in Example Plugins

| Plugin | Description |
|--------|-------------|
| `auto-escalation` | Bumps priority when urgent keywords appear in titles |
| `sla-tracker` | Adds SLA deadline fields based on priority |
| `example-plugin` | Starter template to copy and customize |

Run plugin commands from the **Plugins** screen with `:` (e.g. `:escalate-stats`, `:sla-report`, `:hello`).

## Project Structure

```
ticketui/
├── src/
│   ├── cli.tsx              # Entry point
│   ├── core/                # Types, storage, ticket service
│   ├── plugins/             # Plugin manager & types
│   └── ui/                  # Ink TUI screens
├── plugins/                 # Bundled example plugins
└── package.json
```

## Data Storage

All data is stored locally at `~/.ticketui/database.json`. Sample tickets and users are seeded on first run.

## License

MIT
