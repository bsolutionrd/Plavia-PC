import type { MessageKey } from '@/i18n';

/**
 * The library sections, signed in (prompt §5.3), in Apple's sidebar order
 * (report §1: Recently Added · Artists · Albums · Songs · Made for You). Each
 * is a YouTube Music library page; YouTube has no "recently added" view of its
 * own, so that slot is the listening history, which is what the clock means
 * there anyway.
 *
 * `title` stays English for the browse mapper; `titleKey` is what the UI shows.
 */
export const LIBRARY_SECTIONS = {
  recent: { title: 'Recently Played', titleKey: 'nav.recentlyPlayed', browseId: 'FEmusic_history' },
  artists: { title: 'Artists', titleKey: 'common.artists', browseId: 'FEmusic_library_corpus_track_artists' },
  albums: { title: 'Albums', titleKey: 'common.albums', browseId: 'FEmusic_liked_albums' },
  songs: { title: 'Songs', titleKey: 'common.songs', browseId: 'FEmusic_liked_videos' },
  'made-for-you': { title: 'Made for You', titleKey: 'nav.madeForYou', browseId: 'FEmusic_mixed_for_you' },
  playlists: { title: 'All Playlists', titleKey: 'nav.allPlaylists', browseId: 'FEmusic_liked_playlists' },
} as const satisfies Record<string, { title: string; titleKey: MessageKey; browseId: string }>;

export type LibrarySection = keyof typeof LIBRARY_SECTIONS;

export function isLibrarySection(value: string): value is LibrarySection {
  return Object.hasOwn(LIBRARY_SECTIONS, value);
}

/** YouTube's "Liked Music" auto-playlist. */
export const LIKED_MUSIC_PLAYLIST = 'LM';
