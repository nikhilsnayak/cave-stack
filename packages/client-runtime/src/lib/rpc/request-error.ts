import { InternalServerError } from '@cave-stack/contracts/lib/errors';
import { Schema } from 'effect';
import { UiRpc } from 'effect/ui';

export const RequestError = Schema.Union([InternalServerError, UiRpc.UiRpcError]).pipe(
  Schema.toTaggedUnion('_tag'),
);
export type RequestError = typeof RequestError.Type;

export function requestErrorMessage(error: RequestError) {
  return RequestError.match(error, {
    InternalServerError: ({ errorId }) => `Something went wrong on our side. Reference ${errorId}.`,
    UiRpcError: ({ kind }) =>
      kind === 'TransportError'
        ? "Couldn't reach the server. Check your connection and try again."
        : 'Something went wrong. Try again.',
  });
}
