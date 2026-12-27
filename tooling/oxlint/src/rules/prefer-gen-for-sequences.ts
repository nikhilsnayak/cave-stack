import { defineRule } from 'vite-plus/lint/plugins';

import { isCallOf, memberName, type Node } from '#lib/ast.ts';

const sequencingSteps = ['andThen', 'flatMap', 'tap'];

const minimumSteps = 2;

function isSequencingStep(node: Node) {
  return sequencingSteps.some((property) => isCallOf(node, { object: 'Effect', property }));
}

export const preferGenForSequences = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useGen:
        'Write two or more sequencing steps (`Effect.andThen`, `Effect.flatMap`, `Effect.tap`) as one `Effect.gen`.',
    },
  },
  create: (context) => ({
    CallExpression: (node) => {
      if (memberName(node.callee) !== 'pipe') {
        return;
      }
      const steps = node.arguments.filter((argument) => isSequencingStep(argument));
      if (steps.length < minimumSteps) {
        return;
      }

      context.report({ node, messageId: 'useGen' });
    },
  }),
});
