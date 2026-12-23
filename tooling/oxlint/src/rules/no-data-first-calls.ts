import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, objectName } from '#lib/ast.ts';

const noArguments = 0;

const oneArgument = 1;

const dataLastArity = new Map<string, ReadonlyMap<string, number>>([
  [
    'Effect',
    new Map([
      ...[
        'map',
        'flatMap',
        'andThen',
        'tap',
        'match',
        'mapError',
        'catchCause',
        'tapError',
        'as',
      ].map((name) => [name, oneArgument] as const),
      ...['asVoid', 'flip', 'orDie', 'exit'].map((name) => [name, noArguments] as const),
    ]),
  ],
  [
    'Option',
    new Map([
      ...['map', 'flatMap', 'andThen', 'tap', 'match', 'filter', 'getOrElse', 'orElse'].map(
        (name) => [name, oneArgument] as const,
      ),
      ...['getOrNull', 'getOrUndefined', 'toArray'].map((name) => [name, noArguments] as const),
    ]),
  ],
  [
    'Result',
    new Map(
      ['map', 'flatMap', 'andThen', 'tap', 'match', 'getOrElse', 'orElse', 'mapError'].map(
        (name) => [name, oneArgument] as const,
      ),
    ),
  ],
  ['Exit', new Map(['map', 'match', 'mapError'].map((name) => [name, oneArgument] as const))],
  [
    'Stream',
    new Map(
      ['map', 'filter', 'mapError', 'catchCause', 'tapError'].map(
        (name) => [name, oneArgument] as const,
      ),
    ),
  ],
  [
    'Layer',
    new Map([
      ...['flatMap', 'tap', 'catchCause', 'tapError', 'merge', 'provide', 'provideMerge'].map(
        (name) => [name, oneArgument] as const,
      ),
      ...['launch', 'unwrap', 'orDie'].map((name) => [name, noArguments] as const),
    ]),
  ],
  [
    'AsyncResult',
    new Map(['map', 'match', 'getOrElse'].map((name) => [name, oneArgument] as const)),
  ],
]);

export const noDataFirstCalls = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      usePipe: 'Call `{{module}}.{{name}}` data-last inside `value.pipe(...)`.',
    },
  },
  create: (context) => ({
    CallExpression: (node) => {
      const module = objectName(node.callee) ?? '';
      const name = memberName(node.callee) ?? '';
      const arity = dataLastArity.get(module)?.get(name);
      if (arity === undefined || node.arguments.length <= arity) {
        return;
      }

      context.report({ node, messageId: 'usePipe', data: { module, name } });
    },
  }),
});
