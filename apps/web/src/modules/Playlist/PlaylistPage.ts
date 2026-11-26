import { Playlist } from '@cave-stack/contracts/modules/Playlist';
import { Track, TrackId } from '@cave-stack/contracts/modules/Track';
import { Command, Component, UiSchema } from '@effect/ui';
import { Button } from '@effect/ui-kit';
import { Html } from '@effect/ui/html';
import * as stylex from '@stylexjs/stylex';
import { Schema } from 'effect';

import { AppRoute, trackUrl } from '#internal/Routes.ts';

import { AddTrack } from './Playlists.ts';

const Mode = UiSchema.TaggedEnum({
  Ready: {},
  Adding: { id: TrackId },
  Failed: { id: TrackId },
});
const Msg = UiSchema.TaggedEnum({ Add: { id: TrackId }, Saved: {}, Failed: {} });

export const PlaylistPage = Html.component({
  name: 'PlaylistPage',
  props: Schema.Struct({ playlist: Playlist, tracks: Schema.Array(Track) }),
  model: Mode,
  message: Msg,
  restore: (state) => (state._tag === 'Adding' ? Mode.Ready() : state),
})
  .make({
    init: () => Mode.Ready(),
    update: {
      Add: ($, { id }) =>
        $.model._tag === 'Adding'
          ? $.model
          : $.set(Mode.Adding({ id })).run(
              AddTrack.make({ playlistId: $.props.playlist.id, trackId: id }).pipe(
                Command.afterRefetch('Infinity'),
                Command.match({
                  onSuccess: () => Msg.Saved(),
                  onFailure: () => Msg.Failed(),
                }),
              ),
            ),
      Saved: () => Mode.Ready(),
      Failed: ({ model }) => (model._tag === 'Adding' ? Mode.Failed({ id: model.id }) : model),
    },
    view: (h, state) => {
      const { playlist, tracks } = h.props;
      const byId = new Map(tracks.map((track) => [track.id, track]));
      const members = playlist.trackIds.flatMap((id) => byId.get(id) ?? []);
      const included = new Set(playlist.trackIds);
      return h.article.attrs(stylex.attrs(styles.detail)).children(
        h.h1.attrs(stylex.attrs(styles.heading)).children(playlist.title),
        h.a
          .attrs(stylex.attrs(styles.link))
          .attr('href', AppRoute.print(AppRoute.EditPlaylist({ params: { id: playlist.id } })))
          .children('Edit playlist'),
        h.h2.attrs(stylex.attrs(styles.sub)).children('Tracks'),
        members.length
          ? h.ol.attrs(stylex.attrs(styles.list)).children(
              members.map((track) =>
                h.li
                  .key(track.id)
                  .attrs(stylex.attrs(styles.row))
                  .children(
                    h.a
                      .attrs(stylex.attrs(styles.link))
                      .attr('href', trackUrl(track.id))
                      .children(track.title),
                    h.span.attrs(stylex.attrs(styles.cue)).children(track.artist),
                  ),
              ),
            )
          : h.p.children('This playlist is empty.'),
        tracks.length
          ? h.details.attrs(stylex.attrs(styles.picker)).children(
              h.summary.attrs(stylex.attrs(styles.summary)).children('Add tracks'),
              h.ul.attrs(stylex.attrs(styles.list)).children(
                tracks.map((track) => {
                  const added = included.has(track.id);
                  const pending = state._tag === 'Adding' && state.id === track.id;
                  return h.li
                    .key(track.id)
                    .attrs(stylex.attrs(styles.row))
                    .children(
                      h.div
                        .attrs(stylex.attrs(styles.trackLabel))
                        .children(
                          h.strong.children(track.title),
                          h.span.attrs(stylex.attrs(styles.cue)).children(track.artist),
                        ),
                      !added &&
                        state._tag === 'Failed' &&
                        state.id === track.id &&
                        h.span.attr('role', 'alert').children('Could not add track. Try again.'),
                      Button(h, {
                        props: {
                          disabled: added || state._tag === 'Adding',
                          focusableWhenDisabled: true,
                        },
                        onPress: Msg.Add({ id: track.id }),
                      })
                        .attr('aria-label', added ? track.title + ' added' : 'Add ' + track.title)
                        .attrs(stylex.attrs(styles.button, added && styles.added))
                        .children(added ? 'Added' : pending ? 'Adding…' : 'Add'),
                    );
                }),
              ),
            )
          : h.a
              .attr('href', AppRoute.print(AppRoute.NewTrack()))
              .children('Create your first track'),
      );
    },
  })
  .pipe(Component.provide(AddTrack.layer));

const styles = stylex.create({
  picker: { marginBlock: '1.5rem', borderBlockStart: '1px solid #b8bcb0' },
  summary: { paddingBlock: '.85rem', fontWeight: 650, cursor: 'pointer' },
  trackLabel: { display: 'grid', gap: '.2rem' },
  added: { backgroundColor: '#e8ebdf', borderColor: '#bbc1af', cursor: 'default' },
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
  detail: { maxWidth: '45rem', marginInline: 'auto', paddingTop: '1.6rem' },
  cue: { color: '#485744', fontSize: '.9rem' },
});
