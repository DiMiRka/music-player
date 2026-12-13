import type { Album, Artist, Song } from '@/api/subsonic';

export type HistoryEntry =
  | { kind: 'song'; item: Song }
  | { kind: 'album'; item: Album }
  | { kind: 'artist'; item: Artist };

export const HISTORY_LIMIT = 30;

export const historyKey = (entry: HistoryEntry) => `${entry.kind}:${entry.item.id}`;

export function removeFromHistory(list: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const key = historyKey(entry);
  return list.filter((e) => historyKey(e) !== key);
}

/** Puts the entry on top, removing an older copy of it and keeping at most `limit` entries. */
export function addToHistory(list: HistoryEntry[], entry: HistoryEntry, limit = HISTORY_LIMIT): HistoryEntry[] {
  const key = historyKey(entry);
  return [entry, ...list.filter((e) => historyKey(e) !== key)].slice(0, limit);
}
