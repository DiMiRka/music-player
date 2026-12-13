/// <reference types="node" />
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addToHistory, historyKey, removeFromHistory, type HistoryEntry } from './searchHistory.ts';

const song = (id: string): HistoryEntry => ({ kind: 'song', item: { id, title: id } });
const keys = (list: HistoryEntry[]) => list.map(historyKey);

describe('addToHistory', () => {
  it('puts the newest entry first', () => {
    const list = addToHistory(addToHistory([], song('a')), song('b'));
    assert.deepEqual(keys(list), ['song:b', 'song:a']);
  });

  it('moves a repeated entry to the top instead of duplicating it', () => {
    const list = addToHistory([song('b'), song('a')], song('a'));
    assert.deepEqual(keys(list), ['song:a', 'song:b']);
  });

  it('treats a song and an album with the same id as different entries', () => {
    const album: HistoryEntry = { kind: 'album', item: { id: 'a', name: 'A' } };
    assert.deepEqual(keys(addToHistory([song('a')], album)), ['album:a', 'song:a']);
  });

  it('keeps at most the limit', () => {
    const list = addToHistory([song('c'), song('b'), song('a')], song('d'), 3);
    assert.deepEqual(keys(list), ['song:d', 'song:c', 'song:b']);
  });

  it('does not mutate the input', () => {
    const input = [song('a')];
    addToHistory(input, song('b'));
    assert.deepEqual(keys(input), ['song:a']);
  });
});

describe('removeFromHistory', () => {
  it('removes only the matching entry', () => {
    const album: HistoryEntry = { kind: 'album', item: { id: 'a', name: 'A' } };
    const list = removeFromHistory([song('b'), song('a'), album], song('a'));
    assert.deepEqual(keys(list), ['song:b', 'album:a']);
  });
});
