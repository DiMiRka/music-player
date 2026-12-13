import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { Lyrics, pickLyrics } from '@/lib/lyrics';
import { getClient } from '@/store/auth';

export const useLyricsMode = create<{ visible: boolean }>(() => ({ visible: false }));

export const toggleLyricsMode = () => useLyricsMode.setState((s) => ({ visible: !s.visible }));

const cache = new Map<string, Lyrics | null>();
const pending = new Map<string, Promise<Lyrics | null>>();

function fetchLyrics(songId: string): Promise<Lyrics | null> {
  let request = pending.get(songId);
  if (!request) {
    request = getClient()
      .getLyrics(songId)
      .then((list) => {
        const lyrics = pickLyrics(list);
        cache.set(songId, lyrics);
        return lyrics;
      })
      .catch(() => null)
      .finally(() => pending.delete(songId));
    pending.set(songId, request);
  }
  return request;
}

/** undefined while loading, null when the song has no lyrics. */
export function useLyrics(songId: string | undefined): Lyrics | null | undefined {
  const [loaded, setLoaded] = useState<{ id: string; lyrics: Lyrics | null }>();

  useEffect(() => {
    if (!songId || cache.has(songId)) return;
    let alive = true;
    fetchLyrics(songId).then((lyrics) => alive && setLoaded({ id: songId, lyrics }));
    return () => {
      alive = false;
    };
  }, [songId]);

  if (!songId) return null;
  if (cache.has(songId)) return cache.get(songId);
  return loaded?.id === songId ? loaded.lyrics : undefined;
}
