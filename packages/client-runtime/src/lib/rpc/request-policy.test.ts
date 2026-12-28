import { RequestTimeout } from '@cave-stack/contracts/lib/request-policy';
import { assert, it } from '@effect/vitest';
import { Context, Effect, Fiber } from 'effect';
import { TestClock } from 'effect/testing';

import { withRequestPolicy } from './request-policy.ts';

it.effect('fails instead of crashing on a response it cannot read', () =>
  Effect.gen(function* () {
    const error = yield* Effect.die('unreadable').pipe(
      withRequestPolicy(Context.empty()),
      Effect.flip,
    );
    assert.strictEqual(error._tag, 'RpcClientError');
  }),
);

it.effect('waits as long as the contract allows', () =>
  Effect.gen(function* () {
    const request = yield* Effect.succeed('answer').pipe(
      Effect.delay('20 seconds'),
      withRequestPolicy(Context.make(RequestTimeout, '30 seconds')),
      Effect.forkChild,
    );
    yield* TestClock.adjust('20 seconds');
    const answer = yield* Fiber.join(request);
    assert.strictEqual(answer, 'answer');
  }),
);
