import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, objectName } from '#lib/ast.ts';

const operatorsByArgumentCount = [
  {
    AsyncResult: ['getOrThrow', 'value'],
    Atom: ['keepAlive', 'refreshOnWindowFocus'],
    Config: ['option'],
    Effect: [
      'asSome',
      'asVoid',
      'cached',
      'exit',
      'flip',
      'option',
      'orDie',
      'result',
      'runSync',
      'scoped',
      'uninterruptible',
    ],
    HttpClient: ['filterStatusOk'],
    HttpClientRequest: ['acceptJson'],
    HttpClientResponse: ['filterStatusOk'],
    HttpMiddleware: ['withLoggerDisabled'],
    Layer: ['build', 'launch', 'orDie', 'unwrap'],
    Option: ['flatten', 'getOrNull', 'getOrThrow', 'getOrUndefined', 'toArray'],
    Result: ['getFailure', 'getOrThrow', 'getSuccess'],
    Schedule: ['jittered'],
    Stream: [
      'drain',
      'encodeText',
      'flattenIterable',
      'mkString',
      'runCollect',
      'runDrain',
      'runHead',
      'runLast',
      'unwrap',
    ],
  },
  {
    AsyncResult: ['getOrElse', 'map', 'match'],
    Atom: ['initialValue', 'map', 'setIdleTTL', 'withEquality', 'withRefresh'],
    Config: ['map', 'withDefault'],
    Effect: [
      'andThen',
      'as',
      'cachedInvalidateWithTTL',
      'cachedWithTTL',
      'catch',
      'catchCause',
      'catchDefect',
      'delay',
      'ensuring',
      'flatMap',
      'map',
      'mapBoth',
      'mapError',
      'match',
      'onError',
      'onInterrupt',
      'provideContext',
      'repeat',
      'retry',
      'tap',
      'tapCause',
      'tapError',
      'timeout',
      'timeoutOrElse',
    ],
    Exit: ['map', 'mapError', 'match'],
    HttpClient: ['mapRequest', 'mapRequestEffect', 'mapRequestInput'],
    HttpClientRequest: ['bearerToken', 'prependUrl', 'setBody', 'setHeaders'],
    Layer: ['catchCause', 'flatMap', 'merge', 'provide', 'provideMerge', 'tap', 'tapError'],
    Metric: ['withAttributes'],
    Option: [
      'andThen',
      'contains',
      'exists',
      'filter',
      'flatMap',
      'getOrElse',
      'getOrThrowWith',
      'map',
      'match',
      'orElse',
      'tap',
    ],
    RequestResolver: ['asCache', 'batchN', 'setDelay'],
    Result: [
      'andThen',
      'flatMap',
      'fromOption',
      'getOrElse',
      'map',
      'mapError',
      'match',
      'orElse',
      'tap',
    ],
    Schedule: ['modifyDelay', 'upTo'],
    Stream: [
      'catchCause',
      'concat',
      'ensuring',
      'filter',
      'map',
      'mapError',
      'prepend',
      'provideContext',
      'take',
      'tapCause',
      'tapError',
    ],
  },
  {
    Effect: ['catchCauseIf', 'filterOrElse', 'provideService'],
    HttpClientRequest: ['basicAuth', 'setHeader'],
    Result: ['filterOrFail'],
    Stream: ['limitBytes', 'runFold'],
  },
];

const argumentCounts = new Map<string, number>(
  operatorsByArgumentCount.flatMap((operators, count) =>
    Object.entries(operators).flatMap(([module, names]) =>
      names.map((name) => [`${module}.${name}`, count] as const),
    ),
  ),
);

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
      const count = argumentCounts.get(`${module}.${name}`);
      if (count === undefined || node.arguments.length <= count) {
        return;
      }

      context.report({ node, messageId: 'usePipe', data: { module, name } });
    },
  }),
});
