# CRM TUI v2

A **100% TypeScript** CRM with a separate **backend API** and a **GUI-style terminal UI** (not command-driven). Built for **mouse and keyboard** interaction using a traditional desktop layout: menu bar, sidebar, toolbar, master–detail panes, dialogs, and buttons.

## Architecture

| Layer | Role |
|-------|------|
| `src/backend/` | Fastify REST API, CRM services, JSON persistence |
| `src/tui/` | neo-blessed front-end (mouse + keyboard) |
| `src/shared/` | Shared TypeScript types |

On startup, `main.ts` launches the API on `127.0.0.1` (random port) and connects the TUI over HTTP.

## CRM modules

- **Dashboard** — contacts, companies, pipeline value, deals by stage
- **Contacts** — people records linked to companies
- **Companies** — accounts / organizations
- **Deals** — pipeline stages, amounts, probability
- **Activities** — calls, emails, meetings, notes, tasks

Data is stored at `~/.crm-tui/crm-database.json` (sample data on first run).

## Quick start

```bash
cd v2
npm install
npm run dev
```

Requires a real terminal (TTY) with mouse support (most modern terminals: iTerm2, Terminal.app, Windows Terminal, etc.).

## Using the UI (GUI-first)

- **Mouse**: click sidebar items, list rows, scroll the detail pane, click **Save** / **Cancel** in dialogs
- **Keyboard** (shortcuts supplement the GUI):
  - `d` dashboard · `c` contacts · `o` companies · `l` deals · `a` activities
  - `n` new record (modal form) · `r` refresh · `f` search · `Delete` remove selected
  - Arrow keys / `j` `k` in lists · `Esc` cancel · `Ctrl+C` quit

## API (local)

The backend exposes REST endpoints such as:

- `GET /dashboard`
- `GET|POST|PATCH|DELETE /contacts`
- `GET|POST|PATCH|DELETE /companies`
- `GET|POST|PATCH|DELETE /deals`
- `GET|POST|PATCH|DELETE /activities`

Useful if you want to attach another client later while keeping the TUI as the primary desktop UI.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run API + TUI (tsx) |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run compiled app |
| `npm run typecheck` | TypeScript check |

## Differences from v1 (ticketui)

- **CRM** focus (contacts, companies, deals, activities) instead of IT tickets
- **Client/server** TypeScript stack instead of a single-process Ink CLI
- **Traditional GUI layout** with mouse support instead of shortcut-heavy CLI navigation
