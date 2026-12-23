import { defineRule } from 'vite-plus/lint/plugins';

export const noSwitch = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useMatch: "Dispatch with the union's own matcher or an exhaustive `Match`, not `switch`.",
    },
  },
  create: (context) => ({
    SwitchStatement: (node) => {
      context.report({ node, messageId: 'useMatch' });
    },
  }),
});
