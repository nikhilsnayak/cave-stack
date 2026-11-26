import { TrackAlreadyExists, TrackNotFound, TrackRpcs } from '@cave-stack/contracts/modules/Track';
import { Effect } from 'effect';

import { unavailable } from '#internal/RpcErrors.ts';

import { TrackService } from './TrackService.ts';
export const TrackHandlersLayer = TrackRpcs.toLayer(
  Effect.gen(function* () {
    const service = yield* TrackService;
    return TrackRpcs.of({
      'Track.Create': (input) =>
        service.create(input).pipe(
          Effect.catchTags({
            NoSuchElementError: () => Effect.fail(new TrackAlreadyExists({ id: input.id })),
            SchemaError: unavailable,
            SqlError: unavailable,
          }),
        ),
      'Track.Update': (input) =>
        service.update(input).pipe(
          Effect.catchTags({
            NoSuchElementError: () => Effect.fail(new TrackNotFound({ id: input.id })),
            SchemaError: unavailable,
            SqlError: unavailable,
          }),
        ),
      'Track.Delete': (input) => service.destroy(input).pipe(Effect.catch(unavailable)),
      'Track.List': () => service.list().pipe(Effect.catch(unavailable)),
    });
  }),
);
