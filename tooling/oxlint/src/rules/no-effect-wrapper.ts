import { defineRule } from 'vite-plus/lint/plugins';

import { isEffectFunction } from '#lib/ast.ts';

export const noEffectWrapper = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      usePlainEffect:
        'Use the effect directly: this function takes nothing and only returns it. Keep a named span with `Effect.withSpan`. If its arguments must be read on each run, return it from a plain function.',
    },
  },
  create: (context) => ({
    CallExpression: (node) => {
      const [wrapped] = node.arguments;
      if (
        !isEffectFunction(node) ||
        wrapped?.type !== 'FunctionExpression' ||
        !wrapped.generator ||
        wrapped.params.length > 0 ||
        wrapped.body?.body.length !== 1
      ) {
        return;
      }
      const [statement] = wrapped.body.body;
      if (
        statement?.type === 'ReturnStatement' &&
        statement.argument?.type === 'YieldExpression' &&
        statement.argument.delegate
      ) {
        context.report({ node, messageId: 'usePlainEffect' });
      }
    },
  }),
});
