import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { Predicate, Schema } from 'effect';
import { RpcClientError } from 'effect/rpc';

export const RequestError = Schema.Union([InternalServerError, RpcClientError.RpcClientError]).pipe(
  Schema.toTaggedUnion('_tag'),
);
export type RequestError = typeof RequestError.Type;

export const isUnreachable = (error: RpcClientError.RpcClientError) =>
  Predicate.isTagged(error.reason, 'HttpError') && error.reason.kind === 'TransportError';

export const requestErrorMessage = (error: RequestError) =>
  RequestError.match(error, {
    InternalServerError: ({ errorId }) => `Something went wrong on our side. Reference ${errorId}.`,
    RpcClientError: (clientError) =>
      isUnreachable(clientError)
        ? "Couldn't reach the server. Check your connection and try again."
        : 'Something went wrong. Try again.',
  });
