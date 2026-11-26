import { AppUnavailable } from '@cave-stack/contracts/AppRpcs';
import {
  PlaylistAlreadyExists,
  PlaylistId,
  PlaylistInput,
  PlaylistNotFound,
} from '@cave-stack/contracts/modules/Playlist';
import {
  TrackAlreadyExists,
  TrackId,
  TrackInput,
  TrackNotFound,
} from '@cave-stack/contracts/modules/Track';
import { Command, Component, Router, UiSchema } from '@effect/ui';
import { AlertDialog, Button, Field, Form, Input } from '@effect/ui-kit';
import { Html } from '@effect/ui/html';
import * as stylex from '@stylexjs/stylex';
import { Effect, Layer, Schema } from 'effect';
import { RpcClientError } from 'effect/rpc';

import { Playlists } from '#modules/Playlist/Playlists.ts';
import { Tracks } from '#modules/Track/Tracks.ts';

import { AppRoute, playlistUrl, trackUrl } from './Routes.ts';
import { AppRpcClient, recoverRpcDefect } from './Rpc.ts';

const title = { title: Schema.String };
const trackFields = { ...title, artist: Schema.String };
const existing = { Track: { id: TrackId, ...trackFields }, Playlist: { id: PlaylistId, ...title } };
export const Existing = UiSchema.TaggedEnum(existing);
const NewKind = Schema.Literals(['NewTrack', 'NewPlaylist']);
export const EditorInput = Schema.NullOr(Schema.Union([NewKind, Existing]));
const Draft = UiSchema.TaggedEnum({
  NewTrack: existing.Track,
  NewPlaylist: existing.Playlist,
  ...existing,
});
const SavedItem = UiSchema.TaggedEnum({ Track: { id: TrackId }, Playlist: { id: PlaylistId } });
const isTrack = (draft: typeof Draft.Type) => draft._tag === 'Track' || draft._tag === 'NewTrack';
const validTitle = Schema.is(PlaylistInput.fields.title);
const validArtist = Schema.is(TrackInput.fields.artist);
const complete = (draft: typeof Draft.Type) =>
  validTitle(draft.title.trim()) && (!('artist' in draft) || validArtist(draft.artist.trim()));
const CompleteDraft = Draft.check(Schema.makeFilter(complete)).pipe(Schema.brand('CompleteDraft'));
const isComplete = Schema.is(CompleteDraft);
const readError = Schema.Union([AppUnavailable, RpcClientError.RpcClientError]);
export class SaveItem extends Command.Service<SaveItem>()('Library/Save', {
  args: { draft: CompleteDraft },
  success: SavedItem,
  error: Schema.Union([
    readError,
    TrackNotFound,
    PlaylistNotFound,
    TrackAlreadyExists,
    PlaylistAlreadyExists,
  ]),
  invalidates: ({ draft }) => (isTrack(draft) ? [Tracks] : [Playlists]),
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;
      return Effect.fn(function* ({ draft }: { draft: typeof CompleteDraft.Type }) {
        const title = draft.title.trim();
        if (draft._tag === 'Track' || draft._tag === 'NewTrack') {
          const input = { id: draft.id, title, artist: draft.artist.trim() };
          const track = yield* draft._tag === 'Track'
            ? client['Track.Update'](input)
            : client['Track.Create'](input);
          return SavedItem.Track({ id: track.id });
        }
        const playlist = yield* draft._tag === 'Playlist'
          ? client['Playlist.Update']({ title, id: draft.id })
          : client['Playlist.Create']({ id: draft.id, title });
        return SavedItem.Playlist({ id: playlist.id });
      }, recoverRpcDefect);
    }),
  );
}
export class DeleteItem extends Command.Service<DeleteItem>()('Library/Delete', {
  args: { item: SavedItem },
  success: Schema.Void,
  error: readError,
  invalidates: ({ item }) => (item._tag === 'Track' ? [Tracks, Playlists] : [Playlists]),
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;
      return ({ item }) =>
        (item._tag === 'Track'
          ? client['Track.Delete']({ id: item.id })
          : client['Playlist.Delete']({ id: item.id })
        ).pipe(recoverRpcDefect);
    }),
  );
}
const deleting = { draft: Existing };
const Model = UiSchema.TaggedEnum({
  Missing: {},
  Preparing: { kind: NewKind },
  Conflict: { draft: Existing },
  Editing: { draft: Draft },
  Invalid: { draft: Draft.check(Schema.makeFilter((draft) => !complete(draft))) },
  Saving: { draft: CompleteDraft },
  SaveFailed: { draft: CompleteDraft },
  Confirming: deleting,
  Deleting: deleting,
  DeleteFailed: deleting,
});
const editable = (state: typeof Model.Type) =>
  state._tag === 'Editing' ||
  state._tag === 'Invalid' ||
  state._tag === 'SaveFailed' ||
  state._tag === 'Conflict';
const Msg = UiSchema.TaggedEnum({
  Prepared: { id: Schema.String.check(Schema.isUUID(4)) },
  Conflict: {},
  Changed: { field: Schema.Literals(['title', 'artist']), value: Schema.String },
  Submit: {},
  Saved: { item: SavedItem },
  SaveFailed: {},
  OpenDelete: {},
  CloseDelete: {},
  Delete: {},
  Deleted: {},
  DeleteFailed: {},
});
export const PrepareDraft = Command.make('PrepareDraft', { args: {} }, () =>
  Effect.sync(() => Msg.Prepared({ id: crypto.randomUUID() })),
);
export const LibraryEditor = Html.component({
  name: 'LibraryEditor',
  props: Schema.Struct({ initial: EditorInput }),
  model: Model,
  message: Msg,
  restore: (model) =>
    model._tag === 'Saving' || model._tag === 'Deleting'
      ? Model.Editing({ draft: model.draft })
      : model,
})
  .make({
    init: ($) => {
      const initial = $.props.initial;
      if (typeof initial === 'string') {
        return $.set(Model.Preparing({ kind: initial })).run(PrepareDraft.make());
      }
      return initial ? Model.Editing({ draft: initial }) : Model.Missing();
    },
    update: ($, msg) => {
      const state = $.model;
      if (state._tag === 'Missing') {
        return state;
      }
      if (state._tag === 'Preparing') {
        if (msg._tag !== 'Prepared') {
          return state;
        }
        return Model.Editing({
          draft:
            state.kind === 'NewTrack'
              ? Draft.NewTrack({ id: TrackId.make(msg.id), title: '', artist: '' })
              : Draft.NewPlaylist({ id: PlaylistId.make(msg.id), title: '' }),
        });
      }
      const draft = state.draft;
      switch (msg._tag) {
        case 'Prepared':
          return state;
        case 'Conflict':
          if (state._tag === 'Saving' && draft._tag === 'NewTrack') {
            return Model.Conflict({
              draft: Existing.Track({ id: draft.id, title: draft.title, artist: draft.artist }),
            });
          }
          if (state._tag === 'Saving' && draft._tag === 'NewPlaylist') {
            return Model.Conflict({
              draft: Existing.Playlist({ id: draft.id, title: draft.title }),
            });
          }
          return state;
        case 'Changed': {
          if (!editable(state)) {
            return state;
          }
          if (msg.field === 'artist' && !('artist' in draft)) {
            return state;
          }
          const next = { ...draft, [msg.field]: msg.value };
          return state._tag === 'Invalid' && !complete(next)
            ? Model.Invalid({ draft: next })
            : Model.Editing({ draft: next });
        }
        case 'Submit': {
          if (!editable(state)) {
            return state;
          }
          if (!isComplete(draft)) {
            return Model.Invalid({ draft });
          }
          return $.set(Model.Saving({ draft })).run(
            SaveItem.make({ draft }).pipe(
              Command.afterRefetch('Infinity'),
              Command.match({
                onSuccess: (item) => Msg.Saved({ item }),
                onFailure: (error) =>
                  error._tag === 'TrackAlreadyExists' || error._tag === 'PlaylistAlreadyExists'
                    ? Msg.Conflict()
                    : Msg.SaveFailed(),
              }),
            ),
          );
        }
        case 'Saved':
          if (state._tag !== 'Saving') {
            return state;
          }
          return $.run(
            Router.replace(
              AppRoute,
              msg.item._tag === 'Track'
                ? AppRoute.Track({ params: { id: msg.item.id } })
                : AppRoute.Playlist({ params: { id: msg.item.id } }),
            ).pipe(Command.asNoop),
          );
        case 'SaveFailed':
          return state._tag === 'Saving' ? Model.SaveFailed({ draft: state.draft }) : state;
        case 'OpenDelete':
          return (draft._tag === 'Track' || draft._tag === 'Playlist') && editable(state)
            ? Model.Confirming({ draft })
            : state;
        case 'CloseDelete':
          return state._tag === 'Confirming' || state._tag === 'DeleteFailed'
            ? Model.Editing({ draft })
            : state;
        case 'Delete': {
          if (state._tag !== 'Confirming' && state._tag !== 'DeleteFailed') {
            return state;
          }
          const item = state.draft;
          return $.set(Model.Deleting({ draft: item })).run(
            DeleteItem.make({
              item:
                item._tag === 'Track'
                  ? SavedItem.Track({ id: item.id })
                  : SavedItem.Playlist({ id: item.id }),
            }).pipe(
              Command.afterRefetch('Infinity'),
              Command.match({
                onSuccess: () => Msg.Deleted(),
                onFailure: () => Msg.DeleteFailed(),
              }),
            ),
          );
        }
        case 'Deleted':
          if (state._tag !== 'Deleting') {
            return state;
          }
          return $.run(Router.replace(AppRoute, AppRoute.Library()).pipe(Command.asNoop));
        case 'DeleteFailed':
          return state._tag === 'Deleting' ? Model.DeleteFailed({ draft: state.draft }) : state;
      }
    },
    view: (h, state) => {
      if (state._tag === 'Preparing') {
        return h.p.attr('role', 'status').children('Opening editor…');
      }
      if (state._tag === 'Missing') {
        return h.h1.children('Item not found');
      }
      const draft = state.draft;
      const kind = isTrack(draft) ? 'track' : 'playlist';
      const edit = draft._tag === 'Track' || draft._tag === 'Playlist';
      const busy = state._tag === 'Saving' || state._tag === 'Deleting';
      const field = (name: 'title' | 'artist', label: string, value: string) =>
        Field(h, {
          key: name,
          props: { invalid: state._tag === 'Invalid' && !value.trim() },
          view: (f) =>
            f
              .root(h.div)
              .attrs(stylex.attrs(styles.field))
              .children(
                f.label(h.label).children(label),
                Input(h, {
                  element: f.control(h.input),
                  props: { value },
                  onUpdate: ({ value }) => Msg.Changed({ field: name, value }),
                })
                  .attrs(stylex.attrs(styles.input))
                  .attr('readonly', busy ? '' : undefined)
                  .attr('name', name)
                  .attr('required', ''),
                f.error(h.span)?.children('Enter ' + label.toLowerCase() + '.'),
              ),
        });
      return h.section.attrs(stylex.attrs(styles.detail)).children(
        h.h1.attrs(stylex.attrs(styles.heading)).children((edit ? 'Edit ' : 'New ') + kind),
        Form(h, {
          onEmit: () => Msg.Submit(),
          view: (form) =>
            form
              .root(h.form)
              .attrs(stylex.attrs(styles.form))
              .attr('aria-label', (edit ? 'Edit ' : 'New ') + kind)
              .children(
                field('title', kind === 'track' ? 'Track title' : 'Playlist name', draft.title),
                'artist' in draft && field('artist', 'Artist', draft.artist),
                state._tag === 'Conflict' &&
                  h.p
                    .attr('role', 'alert')
                    .children(
                      'This ' +
                        kind +
                        ' was already created with different details. Save again to apply your changes.',
                    ),
                state._tag === 'SaveFailed' &&
                  h.p
                    .attr('role', 'alert')
                    .children('Could not save. Your changes are still here.'),
                h.div.attrs(stylex.attrs(styles.formActions)).children(
                  Button(h, {
                    props: { type: 'submit', disabled: busy, focusableWhenDisabled: true },
                  })
                    .attrs(stylex.attrs(styles.button))
                    .children(state._tag === 'Saving' ? 'Saving…' : 'Save ' + kind),
                  !busy &&
                    h.a
                      .attrs(stylex.attrs(styles.link))
                      .attr(
                        'href',
                        draft._tag === 'Track'
                          ? trackUrl(draft.id)
                          : draft._tag === 'Playlist'
                            ? playlistUrl(draft.id)
                            : AppRoute.print(AppRoute.Library()),
                      )
                      .children('Cancel'),
                ),
              ),
        }),
        edit &&
          AlertDialog(h, {
            props: {
              open:
                state._tag === 'Confirming' ||
                state._tag === 'Deleting' ||
                state._tag === 'DeleteFailed',
            },
            onEmit: {
              RequestedOpen: () => Msg.OpenDelete(),
              RequestedClose: () => Msg.CloseDelete(),
              Settled: () => undefined,
            },
            view: (dialog) =>
              h.div.children(
                dialog
                  .trigger(h.button)
                  .disabled(busy)
                  .attrs(stylex.attrs(styles.secondary))
                  .children('Delete ' + kind),
                dialog.portal(h.dialog)?.children(
                  dialog.backdrop(h.div)?.attrs(stylex.attrs(styles.backdrop)),
                  dialog
                    .popup(h.div)
                    .attrs(stylex.attrs(styles.dialog))
                    .children(
                      dialog.title(h.h2).children('Delete this ' + kind + '?'),
                      dialog
                        .description(h.p)
                        .children(
                          kind === 'track'
                            ? 'This removes the track from every playlist.'
                            : 'The tracks in this playlist will stay in your library.',
                        ),
                      state._tag === 'DeleteFailed' &&
                        h.p.attr('role', 'alert').children('Could not delete. Try again.'),
                      h.div.attrs(stylex.attrs(styles.dialogActions)).children(
                        dialog
                          .initialFocus(dialog.close(h.button))
                          .disabled(busy)
                          .attrs(stylex.attrs(styles.secondary))
                          .children('Cancel'),
                        Button(h, {
                          props: { disabled: busy, focusableWhenDisabled: true },
                          onPress: Msg.Delete(),
                        })
                          .attrs(stylex.attrs(styles.button, styles.destructive))
                          .children(busy ? 'Deleting…' : 'Confirm delete'),
                      ),
                    ),
                ),
              ),
          }),
      );
    },
  })
  .pipe(Component.provide(Layer.merge(SaveItem.layer, DeleteItem.layer)));

const styles = stylex.create({
  form: {
    display: 'grid',
    justifyItems: 'start',
    gap: '1.25rem',
    maxWidth: '32rem',
    marginBlock: '1.5rem',
  },
  formActions: { display: 'flex', alignItems: 'center', gap: '1.25rem' },
  field: { display: 'grid', gap: '.45rem', width: '100%' },
  input: {
    font: 'inherit',
    padding: '.7rem',
    backgroundColor: '#fff',
    color: 'inherit',
    border: '1px solid #85935f',
    borderRadius: '2px',
  },
  secondary: { font: 'inherit', padding: '.5rem .75rem', cursor: 'pointer' },
  backdrop: { position: 'fixed', inset: 0, backgroundColor: '#171d1899' },
  dialog: {
    position: 'fixed',
    insetInlineStart: '50%',
    insetBlockStart: '50%',
    transform: 'translate(-50%, -50%)',
    width: 'min(25rem,calc(100vw - 4rem))',
    padding: '1.5rem',
    backgroundColor: '#f5f5ec',
    color: '#202622',
    border: '1px solid #85935f',
  },
  dialogActions: { display: 'flex', gap: '.65rem', justifyContent: 'flex-end' },
  destructive: { backgroundColor: '#802c29', color: '#fff', borderColor: '#802c29' },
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
  detail: { maxWidth: '45rem', marginInline: 'auto', paddingTop: '1.6rem' },
});
