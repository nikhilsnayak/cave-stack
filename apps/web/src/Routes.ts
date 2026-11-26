import { PlaylistId } from '@cave-stack/contracts/modules/Playlist';
import { TrackId } from '@cave-stack/contracts/modules/Track';
import { Route } from '@effect/ui';

export const AppRoute = Route.union({
  NewTrack: Route.make('/new/track'),
  NewPlaylist: Route.make('/new/playlist'),
  EditTrack: Route.make('/tracks/:id/edit', { params: { id: TrackId } }),
  EditPlaylist: Route.make('/playlists/:id/edit', { params: { id: PlaylistId } }),
  Library: Route.make('/'),
  Track: Route.make('/tracks/:id', { params: { id: TrackId } }),
  Playlist: Route.make('/playlists/:id', { params: { id: PlaylistId } }),
  NotFound: Route.make('/*'),
});
export const trackUrl = (id: TrackId) => AppRoute.print(AppRoute.Track({ params: { id } }));
export const playlistUrl = (id: PlaylistId) =>
  AppRoute.print(AppRoute.Playlist({ params: { id } }));
