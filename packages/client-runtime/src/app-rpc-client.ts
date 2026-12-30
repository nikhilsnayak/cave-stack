import { AppRpcs, AppRpcSerializationLayer, rpcPath } from '@cave-stack/contracts/app-rpcs';
import { Context, Effect, Layer, Record } from 'effect';
import { RpcClient } from 'effect/rpc';

import { withRequestPolicy } from '#lib/rpc/request-policy.ts';

export class AppRpcClient extends Context.Service<AppRpcClient>()(
  '@cave-stack/client-runtime/app-rpc-client/AppRpcClient',
  {
    make: Effect.gen(function* () {
      const client = yield* RpcClient.make(AppRpcs);

      const calls = Record.map(
        client,
        (
          call: (input: never, options: never) => Effect.Effect<unknown, { readonly _tag: string }>,
          tag,
        ) => {
          const policy = withRequestPolicy(
            AppRpcs.requests.get(tag)?.annotations ?? Context.empty(),
          );
          return (input: never, options: never) => policy(call(input, options));
        },
      );

      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- TypeScript can't check a wrapper around generic functions
      return calls as typeof client;
    }),
  },
) {
  static readonly layer = Layer.effect(this, this.make);

  static readonly layerHttp = this.layer.pipe(
    Layer.provide(RpcClient.layerProtocolHttp({ url: rpcPath })),
    Layer.provide(AppRpcSerializationLayer),
  );
}

export const appRpcTarget = { group: AppRpcs, client: AppRpcClient } as const;
