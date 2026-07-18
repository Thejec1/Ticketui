import type { TicketPlugin } from '../src/plugins/types.js';

/**
 * SLA tracker plugin: adds SLA deadline custom fields and flags overdue tickets.
 */
const plugin: TicketPlugin = {
  manifest: {
    name: 'sla-tracker',
    version: '1.0.0',
    description: 'Tracks SLA deadlines based on ticket priority',
    author: 'ticketui',
  },

  ticketFields: [
    {
      key: 'slaDeadline',
      label: 'SLA Deadline',
      type: 'text',
    },
    {
      key: 'slaBreached',
      label: 'SLA Breached',
      type: 'boolean',
      defaultValue: false,
    },
  ],

  hooks: {
    onLoad(ctx) {
      ctx.log('SLA tracker plugin loaded');
    },

    beforeTicketCreate(input) {
      const slaHours: Record<string, number> = {
        urgent: 4,
        high: 8,
        medium: 24,
        low: 72,
      };

      const priority = input.priority ?? 'medium';
      const hours = slaHours[priority] ?? 24;
      const deadline = new Date(Date.now() + hours * 3600000);

      return {
        ...input,
        customFields: {
          ...(input.customFields ?? {}),
          slaDeadline: deadline.toISOString(),
          slaBreached: false,
        },
      };
    },

    beforeTicketUpdate(ticket, input) {
      if (!input.priority || input.priority === ticket.priority) {
        return input;
      }

      const slaHours: Record<string, number> = {
        urgent: 4,
        high: 8,
        medium: 24,
        low: 72,
      };

      const hours = slaHours[input.priority] ?? 24;
      const deadline = new Date(Date.now() + hours * 3600000);

      return {
        ...input,
        customFields: {
          ...ticket.customFields,
          slaDeadline: deadline.toISOString(),
          slaBreached: false,
        },
      };
    },

    onTicketFilter(tickets) {
      const now = Date.now();
      return tickets.map((ticket) => {
        const deadline = ticket.customFields.slaDeadline as string | undefined;
        if (!deadline) return ticket;

        const breached = new Date(deadline).getTime() < now;
        if (breached === ticket.customFields.slaBreached) return ticket;

        return {
          ...ticket,
          customFields: {
            ...ticket.customFields,
            slaBreached: breached,
          },
        };
      });
    },
  },

  commands: [
    {
      name: 'sla-report',
      description: 'Show tickets with breached SLAs',
      execute(ctx) {
        const now = Date.now();
        const breached = ctx.ticketService.listTickets().filter((t) => {
          const deadline = t.customFields.slaDeadline as string | undefined;
          return deadline && new Date(deadline).getTime() < now;
        });

        ctx.log(`SLA breached: ${breached.length} ticket(s)`);
        for (const t of breached) {
          const deadline = t.customFields.slaDeadline as string;
          ctx.log(`  #${t.number} — due ${deadline}`);
        }
      },
    },
  ],

  menuItems: [
    {
      label: 'SLA breach report',
      description: 'Summarize tickets past their SLA deadline',
      async action() {
        return 'Run :sla-report for full details';
      },
    },
  ],
};

export default plugin;
