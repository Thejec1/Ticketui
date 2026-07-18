import type { TicketPlugin } from '../src/plugins/types.js';

/**
 * Auto-escalation plugin: bumps priority to "high" when certain keywords
 * appear in new ticket titles.
 */
const plugin: TicketPlugin = {
  manifest: {
    name: 'auto-escalation',
    version: '1.0.0',
    description: 'Automatically escalates tickets with urgent keywords',
    author: 'ticketui',
  },

  hooks: {
    onLoad(ctx) {
      ctx.log('Auto-escalation plugin loaded');
    },

    beforeTicketCreate(input) {
      const urgentKeywords = ['outage', 'down', 'critical', 'security', 'breach'];
      const titleLower = input.title.toLowerCase();

      if (urgentKeywords.some((kw) => titleLower.includes(kw))) {
        return {
          ...input,
          priority: 'urgent',
          tags: [...(input.tags ?? []), 'auto-escalated'],
        };
      }

      if (titleLower.includes('vpn') || titleLower.includes('password')) {
        return {
          ...input,
          priority: 'high',
        };
      }

      return input;
    },

    afterTicketCreate(ticket, ctx) {
      if (ticket.tags.includes('auto-escalated')) {
        ctx.log(`Ticket #${ticket.number} auto-escalated to urgent`);
      }
    },

    onTicketFilter(tickets, filter) {
      if (filter.search?.toLowerCase() === 'escalated') {
        return tickets.filter((t) => t.tags.includes('auto-escalated'));
      }
      return tickets;
    },
  },

  commands: [
    {
      name: 'escalate-stats',
      description: 'Show count of auto-escalated tickets',
      execute(ctx) {
        const escalated = ctx.ticketService
          .listTickets()
          .filter((t) => t.tags.includes('auto-escalated'));
        ctx.log(`Auto-escalated tickets: ${escalated.length}`);
        for (const t of escalated) {
          ctx.log(`  #${t.number} — ${t.title}`);
        }
      },
    },
  ],

  menuItems: [
    {
      label: 'Show escalated tickets',
      description: 'List all auto-escalated tickets',
      action() {
        return 'Use :escalate-stats command for details, or search "escalated" in ticket list';
      },
    },
  ],
};

export default plugin;
