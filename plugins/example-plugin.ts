import type { TicketPlugin } from '../src/plugins/types.js';

/**
 * Template for building your own ticketui plugins.
 *
 * Copy this file to ~/.ticketui/plugins/ or ./plugins/ and customize.
 */
const plugin: TicketPlugin = {
  manifest: {
    name: 'my-plugin',
    version: '0.1.0',
    description: 'Starter template — rename and extend me',
    author: 'you',
  },

  hooks: {
    onLoad(ctx) {
      ctx.log('Plugin loaded successfully');
    },

    onUnload(ctx) {
      ctx.log('Plugin unloaded');
    },

    // beforeTicketCreate(input, ctx) {
    //   return { ...input, tags: [...(input.tags ?? []), 'from-plugin'] };
    // },

    // afterTicketCreate(ticket, ctx) {
    //   ctx.log(`Created ticket #${ticket.number}`);
    // },
  },

  commands: [
    {
      name: 'hello',
      description: 'Say hello from your plugin',
      usage: 'hello [name]',
      execute(ctx) {
        const name = ctx.args[0] ?? 'world';
        ctx.log(`Hello, ${name}!`);
      },
    },
  ],

  menuItems: [
    {
      label: 'Say hello',
      description: 'Greet from the plugin menu',
      action() {
        return 'Hello from my-plugin! Try :hello command too.';
      },
    },
  ],
};

export default plugin;
