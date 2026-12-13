import type { StructuredLyrics } from '@/api/subsonic';

export type LyricLine = { start?: number; text: string; pause?: boolean };
export type Lyrics = { synced: boolean; lines: LyricLine[] };

const INTRO_PAUSE_MS = 5000;

function trimEmpty(lines: LyricLine[]): LyricLine[] {
  let from = 0;
  let to = lines.length;
  while (from < to && !lines[from].text) from++;
  while (to > from && !lines[to - 1].text) to--;
  return lines.slice(from, to);
}

function buildSynced(source: StructuredLyrics): Lyrics | null {
  const offset = source.offset ?? 0;
  const raw = (source.line ?? [])
    .filter((l) => typeof l.start === 'number')
    .map((l) => ({ start: Math.max(0, l.start! - offset), text: (l.value ?? '').trim() }))
    .sort((a, b) => a.start - b.start);
  const lines: LyricLine[] = [];
  for (const l of trimEmpty(raw)) {
    if (l.text) lines.push(l);
    else if (!lines[lines.length - 1]?.pause) lines.push({ start: l.start, text: '', pause: true });
  }
  if (!lines.length) return null;
  if (lines[0].start! >= INTRO_PAUSE_MS) lines.unshift({ start: 0, text: '', pause: true });
  return { synced: true, lines };
}

function buildPlain(source: StructuredLyrics): Lyrics | null {
  const lines = trimEmpty((source.line ?? []).map((l) => ({ text: (l.value ?? '').trim() })));
  return lines.length ? { synced: false, lines } : null;
}

export function pickLyrics(list: StructuredLyrics[]): Lyrics | null {
  for (const source of list) {
    if (source.synced) {
      const lyrics = buildSynced(source);
      if (lyrics) return lyrics;
    }
  }
  for (const source of list) {
    const lyrics = buildPlain(source);
    if (lyrics) return lyrics;
  }
  return null;
}

export function activeLineIndex(lines: LyricLine[], ms: number): number {
  let lo = 0;
  let hi = lines.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((lines[mid].start ?? Infinity) <= ms) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}
