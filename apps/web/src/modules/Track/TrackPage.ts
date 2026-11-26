import { PlaylistId } from '@cave-stack/contracts/modules/Playlist';
import { Track } from '@cave-stack/contracts/modules/Track';
import { Command, Component, UiSchema } from '@effect/ui';
import { Button, Checkbox } from '@effect/ui-kit';
import { Html } from '@effect/ui/html';
import * as stylex from '@stylexjs/stylex';
import { Effect, Layer, Schema } from 'effect';
import { AsyncResult } from 'effect/reactivity';

import { AppRoute, playlistUrl } from '#internal/Routes.ts';
import { Playlists, AddTrack, RemoveTrack } from '#modules/Playlist/Playlists.ts';

const Mode = UiSchema.TaggedEnum({
  Ready: {},
  Saving: { id: PlaylistId },
  Failed: { id: PlaylistId },
});
const Msg = UiSchema.TaggedEnum({
  Add: { id: PlaylistId },
  Remove: { id: PlaylistId },
  Saved: {},
  Failed: {},
  Retry: {},
});
const Reload = Command.make('ReloadMemberships', { args: {} }, () =>
  Playlists.invalidate().pipe(Effect.as(Component.noop)),
);
export const TrackPage = Html.component({
  name: 'TrackPage',
  props: Schema.Struct({ track: Track }),
  model: Mode,
  message: Msg,
  restore: (model) => (model._tag === 'Saving' ? Mode.Ready() : model),
  queries: { lists: { query: Playlists, args: () => ({}) } },
})
  .make({
    init: () => Mode.Ready(),
    update: ($, msg) => {
      switch (msg._tag) {
        case 'Add':
        case 'Remove': {
          if ($.model._tag === 'Saving') {
            return $.model;
          }
          const input = { trackId: $.props.track.id, playlistId: msg.id };
          const result = {
            onSuccess: () => Msg.Saved(),
            onFailure: () => Msg.Failed(),
          };
          const cmd =
            msg._tag === 'Add'
              ? AddTrack.make(input).pipe(Command.afterRefetch('Infinity'), Command.match(result))
              : RemoveTrack.make(input).pipe(
                  Command.afterRefetch('Infinity'),
                  Command.match(result),
                );
          return $.set(Mode.Saving({ id: msg.id })).run(cmd);
        }
        case 'Saved':
          return Mode.Ready();
        case 'Failed':
          return $.model._tag === 'Saving' ? Mode.Failed({ id: $.model.id }) : $.model;
        case 'Retry':
          return $.run(Reload.make());
      }
    },
    view: (h, model) => {
      const t = h.props.track;
      return h.article.attrs(stylex.attrs(styles.detail)).children(
        h.h1.attrs(stylex.attrs(styles.heading)).children(t.title),
        h.p.children(t.artist),
        h.a
          .attrs(stylex.attrs(styles.link))
          .attr('href', AppRoute.print(AppRoute.EditTrack({ params: { id: t.id } })))
          .children('Edit track'),
        h.h2.attrs(stylex.attrs(styles.sub)).children('Your playlists'),
        h.p
          .attrs(stylex.attrs(styles.cue))
          .children('Check the playlists that should contain this track.'),
        AsyncResult.match(h.queries.lists, {
          onInitial: () => h.p.children('Loading playlists…'),
          onFailure: () => Button(h, { onPress: Msg.Retry() }).children('Retry loading playlists'),
          onSuccess: ({ value }) =>
            h.ul.attrs(stylex.attrs(styles.list)).children(
              value.map((p) => {
                const included = p.trackIds.includes(t.id);
                return h.li
                  .key(p.id)
                  .attrs(stylex.attrs(styles.row))
                  .children(
                    h.a
                      .attrs(stylex.attrs(styles.link))
                      .attr('href', playlistUrl(p.id))
                      .children(p.title),
                    h.span
                      .attr('role', 'status')
                      .children(
                        model._tag === 'Saving' && model.id === p.id
                          ? 'Saving…'
                          : model._tag === 'Failed' && model.id === p.id
                            ? 'Could not save. Try again.'
                            : included
                              ? 'Added'
                              : '',
                      ),
                    Checkbox(h, {
                      key: p.id,
                      props: { checked: included, readOnly: model._tag === 'Saving' },
                      onEmit: {
                        Toggled: ({ checked }) =>
                          checked ? Msg.Add({ id: p.id }) : Msg.Remove({ id: p.id }),
                      },
                      view: (box) =>
                        box
                          .root(h.button)
                          .attrs(stylex.attrs(styles.checkbox))
                          .attr('aria-label', p.title)
                          .children(box.checked && box.indicator(h.span).children('✓')),
                    }),
                  );
              }),
            ),
        }),
      );
    },
  })
  .pipe(Component.provide(Layer.mergeAll(Playlists.layer, AddTrack.layer, RemoveTrack.layer)));

const styles = stylex.create({
  checkbox: {
    width: '2.5rem',
    height: '2.5rem',
    font: 'inherit',
    fontWeight: 700,
    color: '#19271a',
    border: '1px solid #85935f',
    backgroundColor: '#e9f3d2',
    cursor: 'pointer',
  },
  heading: {
    fontSize: 'clamp(2.6rem,7vw,5.2rem)',
    lineHeight: 0.96,
    letterSpacing: '-.065em',
    marginBlock: '1.5rem .6rem',
    overflowWrap: 'anywhere',
  },
  sub: { fontSize: 'clamp(1.5rem,4vw,2.3rem)', letterSpacing: '-.05em', marginBlock: '2rem .6rem' },
  row: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    overflowWrap: 'anywhere',
    gap: '.7rem',
    justifyContent: 'space-between',
    paddingBlock: '.85rem',
    borderTop: '1px solid #b8bcb0',
  },
  list: { listStyleType: 'none', margin: 0, padding: 0 },
  link: { textUnderlineOffset: '.2em', fontWeight: 650 },
  detail: { maxWidth: '45rem', marginInline: 'auto', paddingTop: '1.6rem' },
  cue: { color: '#485744', fontSize: '.9rem' },
});
