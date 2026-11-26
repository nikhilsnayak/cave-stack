import {
  PlaylistAlreadyExists,
  PlaylistNotFound,
  PlaylistRpcs,
  MissingSelection,
} from '@cave-stack/contracts/modules/Playlist';
import { Effect } from 'effect';

import { unavailable } from '#internal/RpcErrors.ts';

import { PlaylistService } from './PlaylistService.ts';
export const PlaylistHandlersLayer = PlaylistRpcs.toLayer(
  Effect.gen(function* () {
    const service = yield* PlaylistService;
    return PlaylistRpcs.of({
      'Playlist.Create': (input) =>
        service.create(input).pipe(
          Effect.catchTags({
            NoSuchElementError: () => Effect.fail(new PlaylistAlreadyExists({ id: input.id })),
            SchemaError: unavailable,
            SqlError: unavailable,
          }),
        ),
      'Playlist.Update': (input) =>
        service.update(input).pipe(
          Effect.catchTags({
            NoSuchElementError: () => Effect.fail(new PlaylistNotFound({ id: input.id })),
            SchemaError: unavailable,
            SqlError: unavailable,
          }),
        ),
      'Playlist.Delete': (input) => service.destroy(input).pipe(Effect.catch(unavailable)),
      'Playlist.List': () => service.list().pipe(Effect.catch(unavailable)),
      'Playlist.AddTrack': (input) =>
        service.add(input).pipe(
          Effect.catchTags({
            NoSuchElementError: () => Effect.fail(new MissingSelection(input)),
            SqlError: unavailable,
            SchemaError: unavailable,
          }),
        ),
      'Playlist.RemoveTrack': (input) => service.remove(input).pipe(Effect.catch(unavailable)),
    });
  }),
);
