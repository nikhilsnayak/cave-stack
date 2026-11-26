import { AppUnavailable } from '@cave-stack/contracts/AppRpcs';
import { TrackId, TrackAlreadyExists } from '@cave-stack/contracts/modules/Track';
import { Form } from '@effect/ui-kit';
import { HtmlLocator, HtmlScene } from '@effect/ui/html/testing';
import { assert, it } from '@effect/vitest';
import { Effect } from 'effect';

import { PrepareDraft, LibraryEditor, SaveItem } from '#internal/LibraryEditor.ts';

it.effect('rejects a blank artist and preserves the track draft when saving fails', () =>
  Effect.gen(function* () {
    const scene = yield* HtmlScene.make(LibraryEditor, { initial: 'NewTrack' });
    const id = TrackId.make('22bee724-ee9a-440c-9738-04e1dde635ab');
    scene.resolve(PrepareDraft, { _tag: 'Prepared', id });
    const title = HtmlLocator.label('Track title');
    const artist = HtmlLocator.label('Artist');
    scene
      .type(artist, '   ')
      .childEmit(Form, { _tag: 'Submitted', fields: {}, entries: [] })
      .expect(title)
      .toHaveAttribute('aria-invalid', 'true')
      .type(title, 'New song')
      .expect(artist)
      .toHaveAttribute('aria-invalid', 'true')
      .childEmit(Form, { _tag: 'Submitted', fields: {}, entries: [] })
      .expectNone()
      .expect(artist)
      .toHaveAttribute('aria-invalid', 'true')
      .type(artist, 'The Band')
      .childEmit(Form, { _tag: 'Submitted', fields: {}, entries: [] })
      .expectExact(SaveItem)
      .expect(artist)
      .toHaveAttribute('readonly')
      .fail(SaveItem, new AppUnavailable({}))
      .expect(HtmlLocator.role('alert'))
      .toHaveText('Could not save. Your changes are still here.')
      .expect(artist)
      .toHaveValue('The Band')
      .expect(title)
      .toHaveValue('New song')
      .type(title, 'Revised song')
      .childEmit(Form, { _tag: 'Submitted', fields: {}, entries: [] })
      .expectExact(SaveItem);
    assert.deepEqual(scene.pending[0]?.command.args, {
      draft: { _tag: 'NewTrack', id, title: 'Revised song', artist: 'The Band' },
    });
    scene
      .fail(SaveItem, new TrackAlreadyExists({ id }))
      .expect(HtmlLocator.role('alert'))
      .toHaveText(
        'This track was already created with different details. Save again to apply your changes.',
      )
      .childEmit(Form, { _tag: 'Submitted', fields: {}, entries: [] })
      .expectExact(SaveItem);
    assert.deepEqual(scene.pending[0]?.command.args, {
      draft: { _tag: 'Track', id, title: 'Revised song', artist: 'The Band' },
    });
    scene.fail(SaveItem, new AppUnavailable({}));
  }),
);
