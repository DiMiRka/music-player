/// <reference types="node" />
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, formatTotal, restoreUpcoming, shuffleUpcoming, shuffled } from './queue.ts';

const items = (...keys: string[]) => keys.map((key) => ({ key }));
const keys = (list: { key: string }[]) => list.map((i) => i.key);

function seeded(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    return seed / 2 ** 31;
  };
}

describe('shuffled', () => {
  it('keeps all items and does not mutate input', () => {
    const input = [1, 2, 3, 4, 5, 6];
    const out = shuffled(input, seeded(1));
    assert.deepEqual(input, [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(out.slice().sort(), input);
  });
});

describe('shuffleUpcoming', () => {
  it('keeps played and current tracks in place', () => {
    const q = items('a', 'b', 'c', 'd', 'e', 'f');
    const out = shuffleUpcoming(q, 2, seeded(7));
    assert.deepEqual(keys(out).slice(0, 3), ['a', 'b', 'c']);
    assert.deepEqual(keys(out).slice(3).sort(), ['d', 'e', 'f']);
  });
});

describe('restoreUpcoming', () => {
  it('puts upcoming tracks back in original order', () => {
    const original = items('a', 'b', 'c', 'd', 'e');
    const shuffledQueue = items('c', 'e', 'a', 'd', 'b');
    const out = restoreUpcoming(shuffledQueue, original, 1);
    assert.deepEqual(keys(out), ['c', 'e', 'a', 'b', 'd']);
  });
});

describe('formatDuration', () => {
  it('formats minutes and hours', () => {
    assert.equal(formatDuration(0), '0:00');
    assert.equal(formatDuration(65.7), '1:05');
    assert.equal(formatDuration(3725), '1:02:05');
    assert.equal(formatDuration(undefined), '0:00');
    assert.equal(formatDuration(NaN), '0:00');
  });
  it('formats totals', () => {
    assert.equal(formatTotal(42 * 60), '42 мин');
    assert.equal(formatTotal(3 * 3600 + 5 * 60), '3 ч 5 мин');
  });
});
