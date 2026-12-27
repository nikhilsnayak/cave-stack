import { defineRule } from 'vite-plus/lint/plugins';

export const noTopLevelArrowFunction = defineRule({
  meta: {
    type: 'suggestion',
    fixable: 'code',
    schema: [],
    messages: {
      useDeclaration: 'Define top-level functions with `function`.',
    },
  },
  create: (context) => ({
    VariableDeclaration: (node) => {
      if (
        node.kind !== 'const' ||
        (node.parent.type !== 'Program' && node.parent.type !== 'ExportNamedDeclaration')
      ) {
        return;
      }

      for (const { id, init } of node.declarations) {
        if (
          id.type !== 'Identifier' ||
          (id.typeAnnotation !== null && id.typeAnnotation !== undefined) ||
          init?.type !== 'ArrowFunctionExpression'
        ) {
          continue;
        }

        const { text } = context.sourceCode;
        const [start, end] = node.range;
        const [bodyStart, bodyEnd] = init.body.range;
        const losesComment = context.sourceCode
          .getAllComments()
          .some(
            ({ range: [from, to] }) =>
              from >= start && to <= end && (to <= bodyStart || from >= bodyEnd),
          );

        if (losesComment || node.declarations.length > 1) {
          context.report({ node: id, messageId: 'useDeclaration' });
          continue;
        }

        const head = text
          .slice(init.range[0], bodyStart)
          .replace(/^async\b\s*/u, '')
          .replace(/\s*=>[\s(]*$/u, '');
        const signature = /^[(<]/u.test(head) ? head : `(${head})`;
        const body = text.slice(bodyStart, bodyEnd);
        const block = init.body.type === 'BlockStatement' ? body : `{ return ${body}; }`;
        const async = init.async ? 'async ' : '';

        context.report({
          node: id,
          messageId: 'useDeclaration',
          fix: (fixer) =>
            fixer.replaceText(node, `${async}function ${id.name}${signature} ${block}`),
        });
      }
    },
  }),
});
