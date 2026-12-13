/// <reference types="node" />
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { activeLineIndex, pickLyrics } from './lyrics.ts';

describe('pickLyrics', () => {
  it('prefers synced lyrics and sorts lines by time', () => {
    const lyrics = pickLyrics([
      { synced: false, line: [{ value: 'plain' }] },
      { synced: true, line: [{ start: 2000, value: 'second' }, { start: 1000, value: 'first' }] },
    ]);
    assert.deepEqual(lyrics, {
      synced: true,
      lines: [
        { start: 1000, text: 'first' },
        { start: 2000, text: 'second' },
      ],
    });
  });

  it('applies offset: positive offset shows lines sooner', () => {
    const lyrics = pickLyrics([{ synced: true, offset: 300, line: [{ start: 1000, value: 'a' }] }]);
    assert.equal(lyrics?.lines[0].start, 700);
  });

  it('turns empty lines into a single pause and drops trailing empties', () => {
    const lyrics = pickLyrics([
      {
        synced: true,
        line: [
          { start: 1000, value: 'a' },
          { start: 3000, value: '' },
          { start: 3500, value: ' ' },
          { start: 9000, value: 'b' },
          { start: 12000, value: '' },
        ],
      },
    ]);
    assert.deepEqual(lyrics?.lines, [
      { start: 1000, text: 'a' },
      { start: 3000, text: '', pause: true },
      { start: 9000, text: 'b' },
    ]);
  });

  it('adds an intro pause when singing starts late', () => {
    const lyrics = pickLyrics([{ synced: true, line: [{ start: 15000, value: 'late' }] }]);
    assert.deepEqual(lyrics?.lines[0], { start: 0, text: '', pause: true });
    assert.equal(lyrics?.lines.length, 2);
  });

  it('falls back to plain lyrics', () => {
    const lyrics = pickLyrics([{ synced: false, line: [{ value: '' }, { value: 'one' }, { value: 'two' }] }]);
    assert.deepEqual(lyrics, { synced: false, lines: [{ text: 'one' }, { text: 'two' }] });
  });

  it('returns null when there is no text', () => {
    assert.equal(pickLyrics([]), null);
    assert.equal(pickLyrics([{ synced: true, line: [{ start: 0, value: '' }] }]), null);
  });
});

describe('activeLineIndex', () => {
  const lines = [{ start: 0, text: '' }, { start: 1000, text: 'a' }, { start: 2000, text: 'b' }];

  it('finds the last line that has started', () => {
    assert.equal(activeLineIndex(lines, 1500), 1);
    assert.equal(activeLineIndex(lines, 2000), 2);
    assert.equal(activeLineIndex(lines, 99999), 2);
  });

  it('returns -1 before the first line', () => {
    assert.equal(activeLineIndex([{ start: 500, text: 'a' }], 100), -1);
  });

  it('returns -1 for unsynced lines', () => {
    assert.equal(activeLineIndex([{ text: 'a' }], 1000), -1);
  });
});
