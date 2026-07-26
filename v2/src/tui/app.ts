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
import { symbols, theme } from './theme.js';

export type ModuleId =
  | 'dashboard'
  | 'contacts'
  | 'companies'
  | 'deals'
  | 'activities';

interface ListRow {
  id: string;
  label: string;
  sublabel?: string;
}

export class CrmTuiApp {
  private readonly screen: Widgets.Screen;
  private readonly menuBar: Widgets.BoxElement;
  private readonly sidebar: Widgets.ListElement;
  private readonly toolbar: Widgets.BoxElement;
  private readonly list: Widgets.ListElement;
  private readonly detail: Widgets.BoxElement;
  private readonly statusBar: Widgets.BoxElement;
  private readonly searchInput: Widgets.TextboxElement;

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
      title: 'CRM Desktop TUI',
      dockBorders: false,
      bg: theme.bg,
    });

    this.menuBar = blessed.box({
      parent: this.screen,
      top: 0,
      left: 0,
      width: '100%',
      height: 3,
      tags: true,
      style: {
        fg: theme.text,
        bg: theme.panelAlt,
        bold: true,
      },
      content: ' File ',
    });

    this.createMenuButtons();

    this.sidebar = blessed.list({
      parent: this.screen,
      top: 3,
      left: 0,
      width: 22,
      bottom: 1,
      label: ' Navigation ',
      border: { type: 'line' },
      style: {
        fg: theme.text,
        bg: theme.panel,
        border: { fg: theme.border },
        selected: { bg: theme.menuActive, fg: theme.accent, bold: true },
        item: { hover: { bg: theme.panelAlt } },
      },
      keys: true,
      vi: true,
      mouse: true,
      items: [
        ' Dashboard',
        ' Contacts',
        ' Companies',
        ' Deals',
        ' Activities',
      ],
    });

    this.toolbar = blessed.box({
      parent: this.screen,
      top: 3,
      left: 22,
      width: '100%-22',
      height: 3,
      tags: true,
      style: { fg: theme.text, bg: theme.panelAlt },
      content: '',
    });

    this.searchInput = blessed.textbox({
      parent: this.screen,
      top: 6,
      left: 24,
      width: '50%',
      height: 3,
      label: ' Search ',
      border: { type: 'line' },
      inputOnFocus: true,
      hidden: true,
      style: {
        fg: theme.text,
        bg: theme.panel,
        border: { fg: theme.accent },
        focus: { border: { fg: theme.focus } },
      },
    });

    this.list = blessed.list({
      parent: this.screen,
      top: 6,
      left: 22,
      width: '38%',
      bottom: 1,
      label: ' Records ',
      border: { type: 'line' },
      keys: true,
      vi: true,
      mouse: true,
      scrollbar: {
        ch: ' ',
        style: { bg: theme.accentDim },
      },
      style: {
        fg: theme.text,
        bg: theme.panel,
        border: { fg: theme.border },
        selected: { bg: theme.menuActive, fg: theme.accent },
        item: { hover: { bg: theme.panelAlt } },
      },
      items: [],
    });

    this.detail = blessed.box({
      parent: this.screen,
      top: 6,
      left: '60%',
      width: '40%-2',
      bottom: 1,
      label: ' Details ',
      border: { type: 'line' },
      tags: true,
      scrollable: true,
      alwaysScroll: true,
      mouse: true,
      keys: true,
      vi: true,
      scrollbar: {
        ch: ' ',
        style: { bg: theme.accentDim },
      },
      style: {
        fg: theme.text,
        bg: theme.panel,
        border: { fg: theme.border },
      },
      padding: { left: 1, right: 1, top: 0, bottom: 0 },
      content: 'Select a record or open the dashboard.',
    });

    this.statusBar = blessed.box({
      parent: this.screen,
      bottom: 0,
      left: 0,
      width: '100%',
      height: 1,
      tags: true,
      style: { fg: theme.muted, bg: theme.panelAlt },
      content: '',
    });

    this.wireEvents();
  }

  private createMenuButtons(): void {
    const items: Array<{ label: string; module: ModuleId }> = [
      { label: 'Contacts', module: 'contacts' },
      { label: 'Companies', module: 'companies' },
      { label: 'Deals', module: 'deals' },
      { label: 'Activities', module: 'activities' },
      { label: 'Dashboard', module: 'dashboard' },
    ];

    let left = 8;
    for (const item of items) {
      const button = blessed.button({
        parent: this.screen,
        top: 0,
        left,
        height: 3,
        content: ` ${item.label} `,
        mouse: true,
        keys: true,
        style: {
          fg: theme.text,
          bg: theme.panelAlt,
          hover: { bg: theme.menuActive, fg: theme.accent },
          focus: { bg: theme.accentDim, fg: theme.text },
        },
      });

      button.on('press', () => {
        void this.loadModule(item.module);
      });

      left += item.label.length + 3;
    }
  }

  private wireEvents(): void {
    this.screen.enableMouse();

    this.screen.key(['escape'], () => {
      if (!this.searchInput.hidden) {
        this.searchInput.hide();
        this.list.focus();
        this.renderToolbar();
        this.screen.render();
        return;
      }
      this.list.focus();
    });

    this.screen.key(['C-c'], () => this.destroy());

    this.screen.key(['f'], () => {
      if (this.module === 'dashboard') return;
      this.searchInput.show();
      this.searchInput.focus();
      this.setStatus('Type search query, press Enter to filter, Esc to cancel');
      this.screen.render();
    });

    this.searchInput.on('submit', () => {
      const q = this.searchInput.getValue().trim();
      this.searchInput.clearValue();
      this.searchInput.hide();
      void this.loadModule(this.module, q);
      this.list.focus();
    });

    this.sidebar.on('select', (_item, index) => {
      const modules: ModuleId[] = [
        'dashboard',
        'contacts',
        'companies',
        'deals',
        'activities',
      ];
      void this.loadModule(modules[index] ?? 'dashboard');
    });

    this.list.on('select', (_item, index) => {
      const row = this.rows[index];
      if (!row) return;
      this.selectedId = row.id;
      void this.renderDetail(row.id);
    });

    this.menuBar.on('click', () => {
      void this.loadModule('dashboard');
    });

    this.screen.on('element click', () => {
      // focus follows click for blessed widgets
    });

    // Clickable menu labels via coordinates — use keymap on menubar content
    const menuModules: Array<{ label: string; id: ModuleId }> = [
      { label: 'Contacts', id: 'contacts' },
      { label: 'Companies', id: 'companies' },
      { label: 'Deals', id: 'deals' },
      { label: 'Activities', id: 'activities' },
    ];

    for (const entry of menuModules) {
      this.screen.key([entry.label[0]!.toLowerCase()], () => {
        if (entry.id === 'contacts' && this.module !== 'contacts') {
          void this.loadModule('contacts');
        }
      });
    }

    this.screen.key(['d'], () => void this.loadModule('dashboard'));
    this.screen.key(['c'], () => void this.loadModule('contacts'));
    this.screen.key(['o'], () => void this.loadModule('companies'));
    this.screen.key(['l'], () => void this.loadModule('deals'));
    this.screen.key(['a'], () => void this.loadModule('activities'));
    this.screen.key(['r'], () => void this.loadModule(this.module));
    this.screen.key(['n'], () => void this.openCreateDialog());

    this.screen.key(['delete'], () => void this.deleteSelected());
  }

  private renderToolbar(): void {
    if (this.module === 'dashboard') {
      this.toolbar.setContent(
        ` {${theme.accent}-fg}{bold}Dashboard{/bold}{/}   ` +
          `[R]efresh   Mouse: click sidebar · ↑↓ lists · Scroll detail pane`,
      );
      return;
    }

    this.toolbar.setContent(
      ` {${theme.accent}-fg}{bold}${this.moduleTitle()}{/bold}{/}   ` +
        `[N]ew   [R]efresh   [F]ind   [Del] Delete   Tab/Click to focus panes`,
    );
  }

  private moduleTitle(): string {
    switch (this.module) {
      case 'contacts':
        return 'Contacts';
      case 'companies':
        return 'Companies';
      case 'deals':
        return 'Deals';
      case 'activities':
        return 'Activities';
      default:
        return 'Dashboard';
    }
  }

  private setStatus(message: string): void {
    this.statusBar.setContent(
      ` ${symbols.bullet} ${message}{|}{right}Mouse + keyboard  ·  Esc back  ·  Ctrl+C quit{/right}`,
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
    this.detail.top = 6;
    this.detail.left = 22;
    this.detail.width = '100%-24';
    this.detail.height = '100%-7';
    this.detail.setLabel(' Overview ');
  }

  private layoutForMasterDetail(): void {
    this.list.show();
    this.detail.top = 6;
    this.detail.left = '60%';
    this.detail.width = '40%-2';
    this.detail.height = '100%-7';
    this.detail.setLabel(' Details ');
  }

  async loadModule(module: ModuleId, query = ''): Promise<void> {
    this.module = module;
    this.selectedId = null;
    this.renderToolbar();
    this.setStatus(`Loading ${module}...`);

    try {
      if (module === 'dashboard') {
        this.layoutForDashboard();
        this.stats = await this.api.dashboard();
        this.rows = [];
        this.list.setItems([]);
        await this.renderDetail('dashboard');
        this.setStatus('Dashboard ready — use sidebar or keys (c/o/l/a) to navigate');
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
        r.sublabel ? `${r.label}  {${theme.muted}-fg}${r.sublabel}{/}` : r.label,
      );

      this.list.setItems(labels.length ? labels : ['(no records)']);
      this.detail.setContent('Select a record from the list (click or arrow keys).');

      const sidebarIndex = ['dashboard', 'contacts', 'companies', 'deals', 'activities'].indexOf(
        module,
      );
      if (sidebarIndex >= 0) this.sidebar.select(sidebarIndex);

      this.setStatus(
        `${this.moduleTitle()} — ${this.rows.length} record(s)${query ? ` matching "${query}"` : ''}`,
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
          `{bold}{${theme.accent}-fg}CRM Dashboard{/}{/}\n\n` +
            `Contacts: {bold}${stats.contacts}{/}\n` +
            `Companies: {bold}${stats.companies}{/}\n` +
            `Open deals: {bold}${stats.openDeals}{/}\n` +
            `Pipeline value: {bold}${formatMoney(stats.pipelineValue)}{/}\n` +
            `Activities due today: {bold}${stats.activitiesDueToday}{/}\n\n` +
            `{underline}Deals by stage{/}\n${stageLines}\n\n` +
            `{${theme.muted}-fg}Tip: Click a module in the sidebar or use keyboard shortcuts.{/}`,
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
      `{bold}{${theme.accent}-fg}${contactDisplayName(contact)}{/}{/}\n\n` +
      `Email: ${contact.email}\n` +
      `Phone: ${contact.phone ?? '—'}\n` +
      `Title: ${contact.title ?? '—'}\n` +
      `Company: ${companyName}\n` +
      `Owner: ${contact.ownerId}\n\n` +
      `{${theme.muted}-fg}Updated ${new Date(contact.updatedAt).toLocaleString()}{/}`
    );
  }

  private formatCompany(company: Company): string {
    return (
      `{bold}{${theme.accent}-fg}${company.name}{/}{/}\n\n` +
      `Domain: ${company.domain ?? '—'}\n` +
      `Industry: ${company.industry ?? '—'}\n` +
      `Employees: ${company.employeeCount ?? '—'}\n` +
      `Phone: ${company.phone ?? '—'}\n` +
      `City: ${company.city ?? '—'}\n\n` +
      `{${theme.muted}-fg}Updated ${new Date(company.updatedAt).toLocaleString()}{/}`
    );
  }

  private formatDeal(deal: Deal): string {
    const contact = deal.contactId ? this.contacts.get(deal.contactId) : null;
    const company = deal.companyId ? this.companies.get(deal.companyId) : null;
    return (
      `{bold}{${theme.accent}-fg}${deal.name}{/}{/}\n\n` +
      `Amount: {bold}${formatMoney(deal.amount)}{/}\n` +
      `Stage: ${formatStage(deal.stage)}\n` +
      `Probability: ${deal.probability}%\n` +
      `Close date: ${deal.closeDate ? new Date(deal.closeDate).toLocaleDateString() : '—'}\n` +
      `Contact: ${contact ? contactDisplayName(contact) : '—'}\n` +
      `Company: ${company?.name ?? '—'}\n\n` +
      `{${theme.muted}-fg}Updated ${new Date(deal.updatedAt).toLocaleString()}{/}`
    );
  }

  private formatActivity(activity: Activity): string {
    const contact = activity.contactId ? this.contacts.get(activity.contactId) : null;
    return (
      `{bold}{${theme.accent}-fg}${activity.subject}{/}{/}\n\n` +
      `Type: ${activity.type}\n` +
      `Status: ${activity.completed ? `{${theme.success}-fg}Completed{/}` : `{${theme.warning}-fg}Open{/}`}\n` +
      `Due: ${activity.dueAt ? new Date(activity.dueAt).toLocaleString() : '—'}\n` +
      `Contact: ${contact ? contactDisplayName(contact) : '—'}\n\n` +
      `${activity.body}\n\n` +
      `{${theme.muted}-fg}Updated ${new Date(activity.updatedAt).toLocaleString()}{/}`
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
      label: ` New ${this.moduleTitle().slice(0, -1)} `,
      style: {
        fg: theme.text,
        bg: theme.panelAlt,
        border: { fg: theme.accent },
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
        style: { fg: theme.muted },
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
        style: {
          fg: theme.text,
          bg: theme.panel,
          border: { fg: theme.border },
          focus: { border: { fg: theme.focus } },
        },
      });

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
        bg: theme.accentDim,
        focus: { bg: theme.accent, fg: theme.bg },
        hover: { bg: theme.accent },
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
        bg: theme.panel,
        focus: { bg: theme.danger, fg: theme.text },
        hover: { bg: theme.panelAlt },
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
          bg: theme.panelAlt,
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
          focus: { bg: theme.focus },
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
          bg: theme.panel,
          fg: theme.text,
          focus: { bg: theme.accentDim },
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
    this.screen.destroy();
  }
}

export async function runTui(api: ApiClient): Promise<void> {
  const app = new CrmTuiApp(api);
  await app.start();
}
