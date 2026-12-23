import { defineRule } from 'vite-plus/lint/plugins';

const disableDirective = /^\s*(?:oxlint|eslint)-disable(?:-next-line|-line)?(?:\s|$)/u;
const reason = /\s--\s+\S/u;

export const noUnexplainedDisables = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      giveReason: 'Say why the rule is off here: `oxlint-disable-next-line <rule> -- <reason>`.',
    },
  },
  create: (context) => ({
    Program: () => {
      for (const comment of context.sourceCode.getAllComments()) {
        if (disableDirective.test(comment.value) && !reason.test(comment.value)) {
          context.report({ loc: comment.loc, messageId: 'giveReason' });
        }
      }
    },
  }),
});
