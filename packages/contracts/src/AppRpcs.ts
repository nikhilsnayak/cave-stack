import { PlaylistRpcs } from '#modules/Playlist/Rpcs.ts';
import { TrackRpcs } from '#modules/Track/Rpcs.ts';

export { AppUnavailable } from './AppUnavailable.ts';

export const AppRpcs = TrackRpcs.merge(PlaylistRpcs);
