import type { Playlist } from '@cave-stack/contracts/modules/Playlist';
import type { Track } from '@cave-stack/contracts/modules/Track';
import { Command, Component, Head, Router, UiSchema } from '@effect/ui';
import { Button } from '@effect/ui-kit';
import { Html } from '@effect/ui/html';
import * as stylex from '@stylexjs/stylex';
import { Effect, Layer, Option, Schema } from 'effect';
import { AsyncResult } from 'effect/reactivity';

import { PlaylistPage } from '#modules/Playlist/PlaylistPage.ts';
import { Playlists } from '#modules/Playlist/Playlists.ts';
import { TrackPage } from '#modules/Track/TrackPage.ts';
import { Tracks } from '#modules/Track/Tracks.ts';

import { Library } from './Library.ts';
import { LibraryEditor, EditorInput, Existing } from './LibraryEditor.ts';
import { AppRoute } from './Routes.ts';
import { AppRpcClient } from './Rpc.ts';

const Msg = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute }, Retry: {} });
const Reload = Command.make('ReloadLibrary', { args: {} }, () =>
  Effect.all([Playlists.invalidate(), Tracks.invalidate()]).pipe(Effect.as(Component.noop)),
);
export const App = Html.component({
  name: 'App',
  props: Schema.Struct({ route: AppRoute }),
  model: AppRoute,
  message: Msg,
  queries: {
    tracks: {
      query: Tracks,
      args: ({ model }) =>
        model._tag === 'NotFound' || model._tag === 'NewPlaylist' || model._tag === 'EditPlaylist'
          ? undefined
          : {},
    },
    lists: {
      query: Playlists,
      args: ({ model }) =>
        model._tag === 'Track' ||
        model._tag === 'NewTrack' ||
        model._tag === 'EditTrack' ||
        model._tag === 'NotFound'
          ? undefined
          : {},
    },
  },
})
  .make({
    init: ({ props }) => props.route,
    update: { ChangedRoute: (_, { route }) => route, Retry: ($) => $.run(Reload.make()) },
    subscriptions: ({ model }) => [
      Router.subscription(AppRoute, model, (route) => Msg.ChangedRoute({ route })),
    ],
    head: ({ model }) => [
      Head.title(
        {
          Library: 'Music library',
          NewTrack: 'New track',
          NewPlaylist: 'New playlist',
          EditTrack: 'Edit track',
          EditPlaylist: 'Edit playlist',
          Playlist: 'Playlist',
          Track: 'Track',
          NotFound: 'Page not found',
        }[model._tag],
      ),
    ],
    view: (h, route) => {
      const home = AppRoute.print(AppRoute.Library());
      const missing = (name: string) =>
        h.section.children(
          h.h1.attrs(stylex.attrs(styles.heading)).children(name + ' not found'),
          h.a.attr('href', home).children('Back to library'),
        );
      const retry = () =>
        h.div
          .attr('role', 'alert')
          .children(
            h.p.children('Could not load your music library.'),
            Button(h, { onPress: Msg.Retry() })
              .attrs(stylex.attrs(styles.button))
              .children('Try again'),
          );
      const loading = () => h.p.attr('role', 'status').children('Loading music…');
      const pending = { onInitial: loading, onFailure: retry };
      const editor = (initial: typeof EditorInput.Type) =>
        LibraryEditor(h, { key: AppRoute.print(route), props: { initial } });
      const editPage = <A, E>(
        result: AsyncResult.AsyncResult<A, E>,
        draft: (value: A) => typeof EditorInput.Type,
      ) =>
        Option.match(AsyncResult.value(result), {
          onNone: () => (AsyncResult.isFailure(result) ? retry() : loading()),
          onSome: (value) => editor(draft(value)),
        });
      const withLibrary = <A>(
        render: (tracks: ReadonlyArray<Track>, lists: ReadonlyArray<Playlist>) => A,
      ) =>
        AsyncResult.match(h.queries.tracks, {
          ...pending,
          onSuccess: ({ value: tracks }) =>
            AsyncResult.match(h.queries.lists, {
              ...pending,
              onSuccess: ({ value: lists }) => render(tracks, lists),
            }),
        });
      const page = AppRoute.match(route, {
        NotFound: () => missing('Page'),
        NewTrack: () => editor('NewTrack'),
        NewPlaylist: () => editor('NewPlaylist'),
        EditPlaylist: ({ params }) =>
          editPage(h.queries.lists, (lists) => {
            const playlist = lists.find((p) => p.id === params.id);
            return playlist ? Existing.Playlist({ id: playlist.id, title: playlist.title }) : null;
          }),
        EditTrack: ({ params }) =>
          editPage(h.queries.tracks, (tracks) => {
            const track = tracks.find((t) => t.id === params.id);
            return track ? Existing.Track(track) : null;
          }),
        Track: ({ params }) =>
          AsyncResult.match(h.queries.tracks, {
            ...pending,
            onSuccess: ({ value: tracks }) => {
              const track = tracks.find((t) => t.id === params.id);
              return track ? TrackPage(h, { key: track.id, props: { track } }) : missing('Track');
            },
          }),
        Library: () => withLibrary((tracks, lists) => Library(h, tracks, lists)),
        Playlist: ({ params }) =>
          withLibrary((tracks, lists) => {
            const playlist = lists.find((p) => p.id === params.id);
            return playlist
              ? PlaylistPage(h, { key: playlist.id, props: { playlist, tracks } })
              : missing('Playlist');
          }),
      });
      return h.div
        .attrs(stylex.attrs(styles.shell))
        .children(
          route._tag !== 'Library' &&
            h.nav
              .attrs(stylex.attrs(styles.header))
              .children(
                h.a.attrs(stylex.attrs(styles.link)).attr('href', home).children('← Music library'),
              ),
          h.main.children(page),
        );
    },
  })
  .pipe(
    Component.provide(
      Layer.merge(Tracks.layer, Playlists.layer).pipe(Layer.provideMerge(AppRpcClient.layer)),
    ),
  );

const styles = stylex.create({
  shell: { width: 'min(65rem, calc(100% - 2.5rem))', marginInline: 'auto', paddingBottom: '4rem' },
  header: {
    paddingBlock: '1.15rem',
    borderBottom: '2px solid #222623',
  },
  heading: {
    fontSize: 'clamp(2.6rem,7vw,5.2rem)',
    lineHeight: 0.96,
    letterSpacing: '-.065em',
    marginBlock: '1.5rem .6rem',
    overflowWrap: 'anywhere',
  },
  link: { textUnderlineOffset: '.2em', fontWeight: 650 },
  button: {
    font: 'inherit',
    fontWeight: 650,
    color: '#19271a',
    backgroundColor: { default: '#d4ee8a', ':hover': '#c5e378' },
    border: '1px solid #85935f',
    borderRadius: '2px',
    padding: '.55rem .95rem',
    cursor: 'pointer',
  },
});
