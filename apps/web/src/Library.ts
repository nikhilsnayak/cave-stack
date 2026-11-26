import type { Playlist } from '@cave-stack/contracts/modules/Playlist';
import type { Track } from '@cave-stack/contracts/modules/Track';
import type { Html } from '@effect/ui/html';
import * as stylex from '@stylexjs/stylex';

import { AppRoute, playlistUrl, trackUrl } from './Routes.ts';
export const Library = <M>(
  h: Html.H<M>,
  tracks: ReadonlyArray<Track>,
  lists: ReadonlyArray<Playlist>,
) =>
  h.section.children(
    h.h1.attrs(stylex.attrs(styles.heading)).children('Music library'),
    h.div
      .attrs(stylex.attrs(styles.sectionHeading))
      .children(
        h.h2.attrs(stylex.attrs(styles.sub)).children('Tracks'),
        h.a
          .attrs(stylex.attrs(styles.link))
          .attr('href', AppRoute.print(AppRoute.NewTrack()))
          .children('New track'),
      ),
    tracks.length === 0 &&
      h.p.children('No tracks yet. Add your first track to start your library.'),
    h.ul.attrs(stylex.attrs(styles.shelf)).children(
      tracks.map((t) =>
        h.li.key(t.id).children(
          h.a
            .attrs(stylex.attrs(styles.sleeve, cover(t.id)))
            .attr('href', trackUrl(t.id))
            .children(
              h.span.attrs(stylex.attrs(styles.name)).children(t.title),
              h.span.attrs(stylex.attrs(styles.artist)).children(t.artist),
            ),
        ),
      ),
    ),
    h.div
      .attrs(stylex.attrs(styles.sectionHeading))
      .children(
        h.h2.attrs(stylex.attrs(styles.sub)).children('Your playlists'),
        h.a
          .attrs(stylex.attrs(styles.link))
          .attr('href', AppRoute.print(AppRoute.NewPlaylist()))
          .children('New playlist'),
      ),
    lists.length === 0 && h.p.children('No playlists yet. Create one to group your tracks.'),
    h.ul.attrs(stylex.attrs(styles.list)).children(
      lists.map((p) =>
        h.li
          .key(p.id)
          .attrs(stylex.attrs(styles.row))
          .children(
            h.a.attrs(stylex.attrs(styles.link)).attr('href', playlistUrl(p.id)).children(p.title),
            h.span
              .attrs(stylex.attrs(styles.cue))
              .children(p.trackIds.length + ' ' + (p.trackIds.length === 1 ? 'track' : 'tracks')),
          ),
      ),
    ),
  );

const styles = stylex.create({
  sectionHeading: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: '1rem',
  },
  heading: {
    fontSize: 'clamp(2.6rem,7vw,5.2rem)',
    lineHeight: 0.96,
    letterSpacing: '-.065em',
    marginBlock: '1.5rem .6rem',
    overflowWrap: 'anywhere',
  },
  sub: { fontSize: 'clamp(1.5rem,4vw,2.3rem)', letterSpacing: '-.05em', marginBlock: '2rem .6rem' },
  shelf: {
    listStyleType: 'none',
    padding: 0,
    display: 'grid',
    gridTemplateColumns: { default: 'repeat(3,minmax(0,1fr))', '@media(max-width: 36rem)': '1fr' },
    gap: '1rem',
  },
  sleeve: {
    display: 'grid',
    alignContent: 'end',
    position: 'relative',
    isolation: 'isolate',
    overflow: 'hidden',
    padding: 'clamp(1rem,2.4vw,1.8rem)',
    minHeight: { default: 'clamp(8rem,15vw,12rem)', '@media(max-width: 36rem)': '4rem' },
    overflowWrap: 'anywhere',
    textDecoration: 'none',
    color: 'white',
    backgroundColor: '#273548',
    borderBottom: '5px solid #181c20',
  },
  night: {
    backgroundImage:
      'radial-gradient(ellipse at 90% 0%, transparent 28%, #ea99a3 29%, #ea99a3 31%, transparent 32%),linear-gradient(135deg,#642e53,#25253e)',
  },
  coast: {
    backgroundImage:
      'repeating-linear-gradient(145deg,transparent 0 22px,#e7cf8322 23px 27px),linear-gradient(110deg,#1d4e45,#347765)',
  },
  soft: {
    backgroundImage:
      'radial-gradient(ellipse at 92% 8%,#f3bc79 0 11%, transparent 12%),linear-gradient(35deg,#4c2d29,#99583d)',
  },
  name: {
    fontSize: 'clamp(1.5rem,3.5vw,2.65rem)',
    lineHeight: 1.04,
    fontWeight: 700,
    letterSpacing: '-.045em',
  },
  artist: { fontSize: '.95rem', marginTop: '.4rem' },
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
  cue: { color: '#485744', fontSize: '.9rem' },
});
const cover = (id: string) =>
  id === 'coast-road' ? styles.coast : id === 'soft-focus' ? styles.soft : styles.night;
