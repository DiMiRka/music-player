import { router, useSegments } from 'expo-router';
import { useCallback } from 'react';

const TABS = ['home', 'search', 'library'] as const;
type Tab = (typeof TABS)[number];

export function useNav() {
  const segments = useSegments() as string[];
  const tab: Tab = (TABS as readonly string[]).includes(segments[1]) ? (segments[1] as Tab) : 'home';

  const go = useCallback(
    (kind: 'album' | 'artist' | 'playlist', id: string | undefined) => {
      if (!id) return;
      router.push(`/${tab}/${kind}/${encodeURIComponent(id)}` as never);
    },
    [tab],
  );

  return {
    openAlbum: (id?: string) => go('album', id),
    openArtist: (id?: string) => go('artist', id),
    openPlaylist: (id?: string) => go('playlist', id),
  };
}
