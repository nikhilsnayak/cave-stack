import { AppUnavailable } from '@cave-stack/contracts/AppRpcs';
import { PlaylistId } from '@cave-stack/contracts/modules/Playlist';
import { TrackId } from '@cave-stack/contracts/modules/Track';
import { Checkbox } from '@effect/ui-kit';
import { HtmlLocator, HtmlScene } from '@effect/ui/html/testing';
import { assert, it } from '@effect/vitest';
import { Effect } from 'effect';

import { AddTrack, RemoveTrack } from '#modules/Playlist/Playlists.ts';
import { TrackPage } from '#modules/Track/TrackPage.ts';

it.effect('adding a track can be retried after failure and links to the updated playlist', () =>
  Effect.gen(function* () {
    const track = { id: TrackId.make('after-hours'), title: 'After Hours', artist: 'Low Orbit' };
    const playlist = { id: PlaylistId.make('road-trip'), title: 'Road Trip', trackIds: [] };
    const add = HtmlLocator.role('checkbox', { name: 'Road Trip' });
    const scene = yield* HtmlScene.make(TrackPage, { track });
    scene
      .loaded('lists', [playlist])
      .expect(add)
      .toHaveText('')
      .childEmit(Checkbox, playlist.id, { _tag: 'Toggled', checked: true })
      .expectExact(AddTrack);
    assert.deepEqual(scene.pending[0]?.command.args, {
      trackId: track.id,
      playlistId: playlist.id,
    });
    scene
      .expect(add)
      .toHaveAttribute('aria-readonly', 'true')
      .fail(AddTrack, new AppUnavailable({}))
      .expect(HtmlLocator.role('status'))
      .toHaveText('Could not save. Try again.')
      .childEmit(Checkbox, playlist.id, { _tag: 'Toggled', checked: true })
      .expectExact(AddTrack)
      .resolve(AddTrack, undefined)
      .loaded('lists', [{ ...playlist, trackIds: [track.id] }])
      .expect(add)
      .toHaveAttribute('aria-checked', 'true')
      .expect(add)
      .toHaveText('✓')
      .expect(HtmlLocator.role('link', { name: 'Road Trip' }))
      .toHaveAttribute('href', '/playlists/road-trip')
      .childEmit(Checkbox, playlist.id, { _tag: 'Toggled', checked: false })
      .expectExact(RemoveTrack)
      .resolve(RemoveTrack, undefined)
      .loaded('lists', [playlist])
      .expect(add)
      .toHaveAttribute('aria-checked', 'false')
      .expect(add)
      .toHaveText('');
  }),
);
