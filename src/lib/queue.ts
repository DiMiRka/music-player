export type Rng = () => number;

export function shuffled<T>(items: T[], rng: Rng = Math.random): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type QueueItem = { key: string };

export function shuffleUpcoming<T extends QueueItem>(queue: T[], currentIndex: number, rng: Rng = Math.random): T[] {
  const head = queue.slice(0, currentIndex + 1);
  return [...head, ...shuffled(queue.slice(currentIndex + 1), rng)];
}

export function restoreUpcoming<T extends QueueItem>(queue: T[], original: T[], currentIndex: number): T[] {
  const head = queue.slice(0, currentIndex + 1);
  const upcomingKeys = new Set(queue.slice(currentIndex + 1).map((i) => i.key));
  return [...head, ...original.filter((i) => upcomingKeys.has(i.key))];
}

export function formatDuration(totalSeconds: number | undefined): string {
  if (!totalSeconds || !Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const s = Math.floor(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

export function formatTotal(totalSeconds: number | undefined): string {
  const s = Math.floor(totalSeconds ?? 0);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h} ч ${m} мин` : `${m} мин`;
}
