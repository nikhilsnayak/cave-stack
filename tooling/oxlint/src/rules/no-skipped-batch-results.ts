import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { isFunction, memberName, type Node } from '#lib/ast.ts';

const readingSteps = new Set(['map', 'flatMap', 'andThen', 'tap']);
const replacingSteps = new Set([
  'map',
  'mapBoth',
  'flatMap',
  'andThen',
  'as',
  'match',
  'matchEffect',
  'matchCause',
  'matchCauseEffect',
]);

function stepName(step: Node) {
  return step.type === 'CallExpression' ? (memberName(step.callee) ?? '') : '';
}

function pipedFrom({ callee }: ESTree.CallExpression) {
  return callee.type === 'MemberExpression' && memberName(callee) === 'pipe'
    ? callee.object
    : undefined;
}

function isBatch(node: Node | null | undefined): boolean {
  if (node?.type === 'YieldExpression') {
    return isBatch(node.argument);
  }
  if (node?.type !== 'CallExpression') {
    return false;
  }
  return (
    memberName(node.callee) === 'batch' ||
    (isBatch(pipedFrom(node)) && !node.arguments.some((step) => replacingSteps.has(stepName(step))))
  );
}

function readsByPosition({ parent }: Node) {
  if (parent?.type !== 'MemberExpression') {
    return false;
  }
  return parent.computed
    ? parent.property.type === 'Literal' && typeof parent.property.value === 'number'
    : ['at', 'slice'].includes(memberName(parent) ?? '');
}

function skipsResults(pattern: Node) {
  return (
    pattern.type === 'ArrayPattern' &&
    pattern.elements.some((element) => element === null || element.type === 'RestElement')
  );
}

export const noSkippedBatchResults = defineRule({
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      nameEach:
        "Name each batch result up to the last one you read, with `_` before the ones you don't: `const [_updated, rows]`. A skipped, collected or indexed result changes meaning when a statement is added.",
    },
  },
  create: (context) => {
    const checkResults = (results: Node, declaredBy: Node) => {
      if (skipsResults(results)) {
        context.report({ node: results, messageId: 'nameEach' });
      }
      if (results.type !== 'Identifier') {
        return;
      }
      const references = context.sourceCode
        .getDeclaredVariables(declaredBy)
        .filter(({ name }) => name === results.name)
        .flatMap((variable) => variable.references);
      for (const { identifier } of references) {
        if (readsByPosition(identifier)) {
          context.report({ node: identifier, messageId: 'nameEach' });
        }
        const { parent } = identifier;
        if (parent?.type === 'VariableDeclarator' && parent.init === identifier) {
          checkResults(parent.id, parent);
        }
      }
    };

    return {
      VariableDeclarator: (node) => {
        if (isBatch(node.init)) {
          checkResults(node.id, node);
        }
      },
      CallExpression: (node) => {
        if (!isBatch(pipedFrom(node))) {
          return;
        }
        const replacing = node.arguments.findIndex((step) => replacingSteps.has(stepName(step)));
        const steps = replacing === -1 ? node.arguments : node.arguments.slice(0, replacing + 1);
        for (const step of steps) {
          const [read] = step.type === 'CallExpression' ? step.arguments : [];
          if (readingSteps.has(stepName(step)) && read !== undefined && isFunction(read)) {
            const [results] = read.params;
            if (results !== undefined) {
              checkResults(results, read);
            }
          }
        }
      },
    };
  },
});
