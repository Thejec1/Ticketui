import blessed from 'neo-blessed';
import type { Widgets } from 'blessed';
import type { ApiClient } from './api-client.js';
import type {
  Activity,
  Company,
  Contact,
  DashboardStats,
  Deal,
} from '../shared/types.js';
import {
  contactDisplayName,
  formatMoney,
  formatStage,
} from '../shared/types.js';
import { parseCommandLine } from './commands.js';
import {
  blockTextboxCursor,
  blockTextboxStyle,
  enableTerminalBlockCursor,
  resetTerminalCursor,
  wireBlockCursorOnFocus,
} from './cursor.js';
import { borderStyle, layout, symbols, theme } from './theme.js';
import { MODULE_LABELS, MODULES, type ModuleId } from './types.js';

interface ListRow {
  id: string;
  label: string;
  sublabel?: string;
}

export class CrmTuiApp {
  private readonly screen: Widgets.Screen;
  private readonly headerBar: Widgets.BoxElement;
  private readonly sidebar: Widgets.ListElement;
  private readonly list: Widgets.ListElement;
  private readonly detail: Widgets.BoxElement;
  private readonly promptBox: Widgets.BoxElement;
  private readonly commandPrompt: Widgets.TextboxElement;
  private readonly statusBar: Widgets.BoxElement;

  private module: ModuleId = 'dashboard';
  private rows: ListRow[] = [];
  private selectedId: string | null = null;
  private stats: DashboardStats | null = null;
  private companies = new Map<string, Company>();
  private contacts = new Map<string, Contact>();

  constructor(private readonly api: ApiClient) {
    this.screen = blessed.screen({
      smartCSR: true,
      fullUnicode: true,
      title: 'crm-tui',
      dockBorders: false,
      bg: theme.bg,
    });

    enableTerminalBlockCursor(this.screen, true);

    this.headerBar = blessed.box({
      parent: this.screen,
      top: 0,
      left: 0,
      width: '100%',
      height: layout.headerHeight,
      tags: true,
      style: { fg: theme.textMuted, bg: theme.header },
      content: '',
    });

    this.sidebar = blessed.list({
      parent: this.screen,
      top: layout.headerHeight,
      left: 0,
      width: layout.sidebarWidth,
      bottom: layout.bottomChrome,
      label: ' workspace ',
      border: borderStyle,
      style: {
        fg: theme.textMuted,
        bg: theme.surface,
        border: { fg: theme.border },
        selected: {
          bg: theme.cursor,
          fg: theme.cursorText,
          bold: true,
        },
        item: { hover: { bg: theme.surfaceRaised, fg: theme.text } },
      },
      keys: true,
      vi: true,
      mouse: true,
      items: MODULES.map((m) => ` ${symbols.arrow} ${MODULE_LABELS[m]}`),
    });

    this.list = blessed.list({
      parent: this.screen,
      top: layout.headerHeight,
      left: layout.sidebarWidth,
      width: '38%',
      bottom: layout.bottomChrome,
      label: ' records ',
      border: borderStyle,
      keys: true,
      vi: true,
      mouse: true,
      scrollbar: { ch: ' ', style: { bg: theme.borderFocus } },
      style: {
        fg: theme.text,
        bg: theme.bg,
        border: { fg: theme.border },
        selected: {
          bg: theme.cursor,
          fg: theme.cursorText,
          bold: true,
        },
        item: { hover: { bg: theme.surfaceRaised } },
      },
      items: [],
    });

    this.detail = blessed.box({
      parent: this.screen,
      top: layout.headerHeight,
      left: '58%',
      width: '42%-20',
      bottom: layout.bottomChrome,
      label: ' panel ',
      border: borderStyle,
      tags: true,
      scrollable: true,
      alwaysScroll: true,
      mouse: true,
      keys: true,
      vi: true,
      scrollbar: { ch: ' ', style: { bg: theme.borderFocus } },
      style: {
        fg: theme.text,
        bg: theme.bg,
        border: { fg: theme.border },
      },
      padding: { left: 1, right: 1, top: 0, bottom: 0 },
      content: '',
    });

    this.promptBox = blessed.box({
      parent: this.screen,
      left: 0,
      bottom: layout.statusHeight,
      width: '100%',
      height: layout.promptHeight,
      tags: true,
      border: borderStyle,
      label: ` ${symbols.prompt} command `,
      style: {
        fg: theme.text,
        bg: theme.surfaceRaised,
        border: { fg: theme.borderFocus },
      },
      content: '',
    });

    this.commandPrompt = blessed.textbox({
      parent: this.promptBox,
      top: 0,
      left: 1,
      width: '100%-2',
      height: 1,
      inputOnFocus: true,
      keys: true,
      mouse: true,
      style: blockTextboxStyle,
      cursor: blockTextboxCursor,
    });

    wireBlockCursorOnFocus(this.screen, this.commandPrompt);

    this.statusBar = blessed.box({
      parent: this.screen,
      bottom: 0,
      left: 0,
      width: '100%',
      height: layout.statusHeight,
      tags: true,
      style: { fg: theme.textDim, bg: theme.header },
      content: '',
    });

    this.wireEvents();
  }

  private wireEvents(): void {
    this.screen.enableMouse();

    this.screen.key(['escape'], () => {
      this.commandPrompt.clearValue();
      this.list.focus();
      this.screen.render();
    });

    this.screen.key(['C-c'], () => this.destroy());

    this.screen.key(['C-p'], () => {
      this.commandPrompt.focus();
      this.setStatus('Command mode — /help · block cursor active');
      this.screen.render();
    });

    this.commandPrompt.key(['C-p'], () => {
      this.commandPrompt.focus();
    });

    this.commandPrompt.on('submit', () => {
      void this.handleCommand(this.commandPrompt.getValue());
      this.commandPrompt.clearValue();
      this.list.focus();
    });

    this.sidebar.on('select', (_item, index) => {
      void this.loadModule(MODULES[index] ?? 'dashboard');
    });

    this.list.on('select', (_item, index) => {
      const row = this.rows[index];
      if (!row) return;
      this.selectedId = row.id;
      void this.renderDetail(row.id);
    });

    this.screen.key(['d'], () => void this.loadModule('dashboard'));
    this.screen.key(['c'], () => void this.loadModule('contacts'));
    this.screen.key(['o'], () => void this.loadModule('companies'));
    this.screen.key(['l'], () => void this.loadModule('deals'));
    this.screen.key(['a'], () => void this.loadModule('activities'));
    this.screen.key(['r'], () => void this.loadModule(this.module));
    this.screen.key(['n'], () => void this.openCreateDialog());
    this.screen.key(['delete'], () => void this.deleteSelected());
  }

  private async handleCommand(raw: string): Promise<void> {
    const result = parseCommandLine(raw);
    if (!result.handled) return;

    if (result.message) this.setStatus(result.message);

    const action = result.action;
    if (!action) {
      this.screen.render();
      return;
    }

    switch (action.type) {
      case 'navigate':
        await this.loadModule(action.module, action.query ?? '');
        break;
      case 'refresh':
        await this.loadModule(this.module);
        break;
      case 'new':
        await this.openCreateDialog();
        break;
      case 'delete':
        await this.deleteSelected();
        break;
      case 'find':
        if (action.query) await this.loadModule(this.module, action.query);
        else this.setStatus('Usage: /find <query>');
        break;
    }
  }

  private renderHeader(recordCount?: number): void {
    const module = MODULE_LABELS[this.module];
    const count =
      recordCount !== undefined ? `{${theme.textMuted}-fg}${recordCount} rows{/}` : '';
    this.headerBar.setContent(
      ` {${theme.primary}-fg}{bold}crm-tui{/}{/} {${theme.textDim}-fg}${symbols.branch}{/} ` +
        `{bold}${module}{/} ${count}{|}{right}{${theme.textDim}-fg}ctrl+p command · /help{/}{/right}`,
    );
  }

  private setStatus(message: string): void {
    this.statusBar.setContent(
      ` ${symbols.dot} {${theme.textMuted}-fg}${message}{/}{|}{right}{${theme.textDim}-fg}mouse + kb · chunky block cursor{/}{/right}`,
    );
  }

  private async ensureLookups(): Promise<void> {
    const [companies, contacts] = await Promise.all([
      this.api.listCompanies(),
      this.api.listContacts(),
    ]);
    this.companies = new Map(companies.map((c) => [c.id, c]));
    this.contacts = new Map(contacts.map((c) => [c.id, c]));
  }

  async start(): Promise<void> {
    await this.ensureLookups();
    await this.loadModule('dashboard');
    this.sidebar.select(0);
    this.screen.render();

    await new Promise<void>((resolve) => {
      const quit = () => {
        this.destroy();
        resolve();
      };
      this.screen.once('destroy', () => resolve());
      this.screen.key(['C-c'], quit);
    });
  }

  private layoutForDashboard(): void {
    this.list.hide();
    this.detail.top = layout.headerHeight;
    this.detail.left = layout.sidebarWidth;
    this.detail.width = '100%-20';
    this.detail.bottom = layout.bottomChrome;
    this.detail.setLabel(' overview ');
  }

  private layoutForMasterDetail(): void {
    this.list.show();
    this.detail.top = layout.headerHeight;
    this.detail.left = '58%';
    this.detail.width = '42%-20';
    this.detail.bottom = layout.bottomChrome;
    this.detail.setLabel(' panel ');
  }

  async loadModule(module: ModuleId, query = ''): Promise<void> {
    this.module = module;
    this.selectedId = null;
    this.renderHeader();
    this.setStatus(`Loading ${MODULE_LABELS[module]}...`);

    try {
      if (module === 'dashboard') {
        this.layoutForDashboard();
        this.stats = await this.api.dashboard();
        this.rows = [];
        this.list.setItems([]);
        await this.renderDetail('dashboard');
        this.renderHeader();
        this.setStatus('Ready — type /help in the command bar (ctrl+p)');
        this.screen.render();
        return;
      }

      this.layoutForMasterDetail();
      await this.ensureLookups();

      if (module === 'contacts') {
        const items = await this.api.listContacts(query);
        this.rows = items.map((c) => ({
          id: c.id,
          label: contactDisplayName(c),
          sublabel: c.email,
        }));
      } else if (module === 'companies') {
        const items = await this.api.listCompanies(query);
        this.rows = items.map((c) => ({
          id: c.id,
          label: c.name,
          sublabel: c.domain ?? c.industry ?? '',
        }));
      } else if (module === 'deals') {
        const items = await this.api.listDeals(query);
        this.rows = items.map((d) => ({
          id: d.id,
          label: d.name,
          sublabel: `${formatStage(d.stage)} · ${formatMoney(d.amount)}`,
        }));
      } else {
        const items = await this.api.listActivities(query);
        this.rows = items.map((a) => ({
          id: a.id,
          label: a.subject,
          sublabel: `${a.type}${a.completed ? ' (done)' : ''}`,
        }));
      }

      const labels = this.rows.map((r) =>
        r.sublabel ? `${r.label}  {${theme.textMuted}-fg}${r.sublabel}{/}` : r.label,
      );

      this.list.setItems(labels.length ? labels : ['(no records)']);
      this.detail.setContent('Select a record from the list (click or arrow keys).');

      const sidebarIndex = MODULES.indexOf(module);
      if (sidebarIndex >= 0) this.sidebar.select(sidebarIndex);

      this.renderHeader(this.rows.length);
      this.setStatus(
        `${MODULE_LABELS[module]}${query ? ` · filter "${query}"` : ''} — /new /delete`,
      );
      this.list.focus();
      this.screen.render();
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.setStatus(`Error: ${msg}`);
      this.screen.render();
    }
  }

  private async renderDetail(id: string): Promise<void> {
    try {
      if (id === 'dashboard' || this.module === 'dashboard') {
        const stats = this.stats ?? (await this.api.dashboard());
        this.stats = stats;
        const stageLines = Object.entries(stats.dealsByStage)
          .map(([stage, count]) => `  ${formatStage(stage as keyof typeof stats.dealsByStage)}: ${count}`)
          .join('\n');

        this.detail.setContent(
          `{bold}{${theme.primary}-fg}CRM Dashboard{/}{/}\n\n` +
            `Contacts: {bold}${stats.contacts}{/}\n` +
            `Companies: {bold}${stats.companies}{/}\n` +
            `Open deals: {bold}${stats.openDeals}{/}\n` +
            `Pipeline value: {bold}${formatMoney(stats.pipelineValue)}{/}\n` +
            `Activities due today: {bold}${stats.activitiesDueToday}{/}\n\n` +
            `{underline}Deals by stage{/}\n${stageLines}\n\n` +
            `{${theme.textMuted}-fg}Tip: ctrl+p for command bar · chunky block cursor · /contacts /deals{/}`,
        );
        this.screen.render();
        return;
      }

      if (this.module === 'contacts') {
        const contacts = await this.api.listContacts();
        const contact = contacts.find((c) => c.id === id);
        if (!contact) return;
        const company = contact.companyId ? this.companies.get(contact.companyId) : null;
        this.detail.setContent(this.formatContact(contact, company?.name ?? '—'));
      } else if (this.module === 'companies') {
        const companies = await this.api.listCompanies();
        const company = companies.find((c) => c.id === id);
        if (!company) return;
        this.detail.setContent(this.formatCompany(company));
      } else if (this.module === 'deals') {
        const deals = await this.api.listDeals();
        const deal = deals.find((d) => d.id === id);
        if (!deal) return;
        this.detail.setContent(this.formatDeal(deal));
      } else {
        const activities = await this.api.listActivities();
        const activity = activities.find((a) => a.id === id);
        if (!activity) return;
        this.detail.setContent(this.formatActivity(activity));
      }

      this.screen.render();
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.detail.setContent(`{${theme.danger}-fg}Failed to load details: ${msg}{/}`);
      this.screen.render();
    }
  }

  private formatContact(contact: Contact, companyName: string): string {
    return (
      `{bold}{${theme.primary}-fg}${contactDisplayName(contact)}{/}{/}\n\n` +
      `Email: ${contact.email}\n` +
      `Phone: ${contact.phone ?? '—'}\n` +
      `Title: ${contact.title ?? '—'}\n` +
      `Company: ${companyName}\n` +
      `Owner: ${contact.ownerId}\n\n` +
      `{${theme.textMuted}-fg}Updated ${new Date(contact.updatedAt).toLocaleString()}{/}`
    );
  }

  private formatCompany(company: Company): string {
    return (
      `{bold}{${theme.primary}-fg}${company.name}{/}{/}\n\n` +
      `Domain: ${company.domain ?? '—'}\n` +
      `Industry: ${company.industry ?? '—'}\n` +
      `Employees: ${company.employeeCount ?? '—'}\n` +
      `Phone: ${company.phone ?? '—'}\n` +
      `City: ${company.city ?? '—'}\n\n` +
      `{${theme.textMuted}-fg}Updated ${new Date(company.updatedAt).toLocaleString()}{/}`
    );
  }

  private formatDeal(deal: Deal): string {
    const contact = deal.contactId ? this.contacts.get(deal.contactId) : null;
    const company = deal.companyId ? this.companies.get(deal.companyId) : null;
    return (
      `{bold}{${theme.primary}-fg}${deal.name}{/}{/}\n\n` +
      `Amount: {bold}${formatMoney(deal.amount)}{/}\n` +
      `Stage: ${formatStage(deal.stage)}\n` +
      `Probability: ${deal.probability}%\n` +
      `Close date: ${deal.closeDate ? new Date(deal.closeDate).toLocaleDateString() : '—'}\n` +
      `Contact: ${contact ? contactDisplayName(contact) : '—'}\n` +
      `Company: ${company?.name ?? '—'}\n\n` +
      `{${theme.textMuted}-fg}Updated ${new Date(deal.updatedAt).toLocaleString()}{/}`
    );
  }

  private formatActivity(activity: Activity): string {
    const contact = activity.contactId ? this.contacts.get(activity.contactId) : null;
    return (
      `{bold}{${theme.primary}-fg}${activity.subject}{/}{/}\n\n` +
      `Type: ${activity.type}\n` +
      `Status: ${activity.completed ? `{${theme.success}-fg}Completed{/}` : `{${theme.warning}-fg}Open{/}`}\n` +
      `Due: ${activity.dueAt ? new Date(activity.dueAt).toLocaleString() : '—'}\n` +
      `Contact: ${contact ? contactDisplayName(contact) : '—'}\n\n` +
      `${activity.body}\n\n` +
      `{${theme.textMuted}-fg}Updated ${new Date(activity.updatedAt).toLocaleString()}{/}`
    );
  }

  private async openCreateDialog(): Promise<void> {
    if (this.module === 'dashboard') {
      this.setStatus('Open Contacts, Companies, Deals, or Activities to create records');
      this.screen.render();
      return;
    }

    const modal = blessed.form({
      parent: this.screen,
      top: 'center',
      left: 'center',
      width: '60%',
      height: this.module === 'deals' ? 22 : 18,
      keys: true,
      border: { type: 'line' },
      label: ` New ${MODULE_LABELS[this.module].replace(/s$/, '')} `,
      style: {
        fg: theme.text,
        bg: theme.surfaceRaised,
        border: { fg: theme.primary },
      },
      tags: true,
    });

    const fields: Array<{ name: string; label: string; value?: string }> = [];

    if (this.module === 'contacts') {
      fields.push(
        { name: 'firstName', label: 'First name' },
        { name: 'lastName', label: 'Last name' },
        { name: 'email', label: 'Email' },
        { name: 'phone', label: 'Phone' },
        { name: 'title', label: 'Title' },
      );
    } else if (this.module === 'companies') {
      fields.push(
        { name: 'name', label: 'Company name' },
        { name: 'domain', label: 'Domain' },
        { name: 'industry', label: 'Industry' },
        { name: 'city', label: 'City' },
      );
    } else if (this.module === 'deals') {
      fields.push(
        { name: 'name', label: 'Deal name' },
        { name: 'amount', label: 'Amount' },
        { name: 'stage', label: 'Stage (lead/qualified/...)' },
        { name: 'probability', label: 'Probability %' },
      );
    } else {
      fields.push(
        { name: 'subject', label: 'Subject' },
        { name: 'type', label: 'Type (call/email/meeting/note/task)' },
        { name: 'body', label: 'Notes' },
      );
    }

    const inputs: Widgets.TextboxElement[] = [];
    let top = 1;

    for (const field of fields) {
      blessed.text({
        parent: modal,
        top,
        left: 1,
        height: 1,
        content: field.label,
        style: { fg: theme.textMuted },
      });

      const input = blessed.textbox({
        parent: modal,
        top: top + 1,
        left: 1,
        width: '90%',
        height: 3,
        name: field.name,
        border: { type: 'line' },
        inputOnFocus: true,
        value: field.value ?? '',
        style: blockTextboxStyle,
        cursor: blockTextboxCursor,
      });

      wireBlockCursorOnFocus(this.screen, input);

      inputs.push(input);
      top += 4;
    }

    const submit = blessed.button({
      parent: modal,
      bottom: 1,
      left: 1,
      width: 12,
      height: 3,
      content: ' Save ',
      mouse: true,
      keys: true,
      style: {
        fg: theme.text,
        bg: theme.primaryDim,
        focus: { bg: theme.primary, fg: theme.bg },
        hover: { bg: theme.primary },
      },
    });

    const cancel = blessed.button({
      parent: modal,
      bottom: 1,
      left: 14,
      width: 12,
      height: 3,
      content: ' Cancel ',
      mouse: true,
      keys: true,
      style: {
        fg: theme.text,
        bg: theme.surface,
        focus: { bg: theme.danger, fg: theme.text },
        hover: { bg: theme.surfaceRaised },
      },
    });

    const closeModal = () => {
      modal.destroy();
      this.list.focus();
      this.screen.render();
    };

    cancel.on('press', closeModal);
    modal.key(['escape'], closeModal);

    submit.on('press', () => {
      void (async () => {
        const values: Record<string, string> = {};
        for (const input of inputs) {
          values[input.name] = input.getValue().trim();
        }

        try {
          if (this.module === 'contacts') {
            await this.api.createContact({
              firstName: values.firstName || 'New',
              lastName: values.lastName || 'Contact',
              email: values.email || 'new@example.com',
              phone: values.phone || null,
              title: values.title || null,
              companyId: null,
              ownerId: 'user-1',
            });
          } else if (this.module === 'companies') {
            await this.api.createCompany({
              name: values.name || 'New Company',
              domain: values.domain || null,
              industry: values.industry || null,
              employeeCount: null,
              phone: null,
              city: values.city || null,
            });
          } else if (this.module === 'deals') {
            await this.api.createDeal({
              name: values.name || 'New Deal',
              amount: Number(values.amount) || 0,
              stage: (values.stage as Deal['stage']) || 'lead',
              probability: Number(values.probability) || 10,
              contactId: null,
              companyId: null,
              ownerId: 'user-1',
              closeDate: null,
            });
          } else {
            await this.api.createActivity({
              type: (values.type as Activity['type']) || 'task',
              subject: values.subject || 'Follow up',
              body: values.body || '',
              contactId: null,
              dealId: null,
              dueAt: new Date().toISOString(),
              completed: false,
            });
          }

          closeModal();
          await this.loadModule(this.module);
          this.setStatus('Record created');
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          this.setStatus(`Create failed: ${msg}`);
          this.screen.render();
        }
      })();
    });

    modal.on('submit', () => submit.emit('press'));
    modal.append(submit);
    modal.append(cancel);
    inputs[0]?.focus();
    this.screen.render();
  }

  private async deleteSelected(): Promise<void> {
    if (!this.selectedId || this.module === 'dashboard') return;

    const confirmed = await this.confirmDialog('Delete selected record?');
    if (!confirmed) return;

    try {
      if (this.module === 'contacts') await this.api.deleteContact(this.selectedId);
      else if (this.module === 'companies') await this.api.deleteCompany(this.selectedId);
      else if (this.module === 'deals') await this.api.deleteDeal(this.selectedId);
      else await this.api.deleteActivity(this.selectedId);

      this.selectedId = null;
      await this.loadModule(this.module);
      this.setStatus('Record deleted');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.setStatus(`Delete failed: ${msg}`);
      this.screen.render();
    }
  }

  private confirmDialog(message: string): Promise<boolean> {
    return new Promise((resolve) => {
      const modal = blessed.box({
        parent: this.screen,
        top: 'center',
        left: 'center',
        width: 48,
        height: 9,
        border: { type: 'line' },
        label: ' Confirm ',
        tags: true,
        style: {
          fg: theme.text,
          bg: theme.surfaceRaised,
          border: { fg: theme.warning },
        },
      });

      blessed.text({
        parent: modal,
        top: 1,
        left: 1,
        tags: true,
        content: message,
      });

      const yes = blessed.button({
        parent: modal,
        bottom: 1,
        left: 1,
        width: 10,
        height: 3,
        content: ' Yes ',
        mouse: true,
        keys: true,
        style: {
          bg: theme.danger,
          fg: theme.text,
          focus: { bg: theme.primary },
        },
      });

      const no = blessed.button({
        parent: modal,
        bottom: 1,
        left: 12,
        width: 10,
        height: 3,
        content: ' No ',
        mouse: true,
        keys: true,
        style: {
          bg: theme.surface,
          fg: theme.text,
          focus: { bg: theme.primaryDim },
        },
      });

      const done = (value: boolean) => {
        modal.destroy();
        this.list.focus();
        this.screen.render();
        resolve(value);
      };

      yes.on('press', () => done(true));
      no.on('press', () => done(false));
      modal.key(['escape'], () => done(false));
      no.focus();
      this.screen.render();
    });
  }

  destroy(): void {
    resetTerminalCursor(this.screen);
    this.screen.destroy();
  }
}

export async function runTui(api: ApiClient): Promise<void> {
  const app = new CrmTuiApp(api);
  await app.start();
}
