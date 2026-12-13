/// <reference types="node" />
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { SubsonicClient, SubsonicError, normalizeServerUrl } from './subsonic.ts';

const md5 = async (s: string) => createHash('md5').update(s).digest('hex');

function fakeFetch(payload: unknown, status = 200) {
  const calls: string[] = [];
  const fn = (async (url: string) => {
    calls.push(url);
    return { ok: status >= 200 && status < 300, status, json: async () => payload } as Response;
  }) as unknown as typeof fetch;
  return { fn, calls };
}

const ok = (extra: object = {}) => ({ 'subsonic-response': { status: 'ok', ...extra } });

async function makeClient(payload: unknown, status = 200) {
  const f = fakeFetch(payload, status);
  const client = await SubsonicClient.create(
    { serverUrl: 'music.example.com/', username: 'dima', password: 'sesame' },
    md5,
    { salt: 'c19b2d', fetchFn: f.fn },
  );
  return { client, calls: f.calls };
}

describe('normalizeServerUrl', () => {
  it('adds https and strips trailing slashes', () => {
    assert.equal(normalizeServerUrl(' music.example.com// '), 'https://music.example.com');
  });
  it('keeps explicit http', () => {
    assert.equal(normalizeServerUrl('http://192.168.1.5:4533/'), 'http://192.168.1.5:4533');
  });
});

describe('SubsonicClient auth', () => {
  it('uses md5(password + salt) token, matching the Subsonic spec example', async () => {
    const { client } = await makeClient(ok());
    const url = new URL(client.streamUrl('42'));
    assert.equal(url.searchParams.get('t'), '26719a1196d2a940705a59634eb18eab');
    assert.equal(url.searchParams.get('s'), 'c19b2d');
    assert.equal(url.searchParams.get('u'), 'dima');
    assert.equal(url.searchParams.get('f'), 'json');
    assert.equal(url.searchParams.get('id'), '42');
    assert.equal(url.pathname, '/rest/stream');
    assert.equal(url.searchParams.get('p'), null);
  });
});

describe('SubsonicClient requests', () => {
  it('flattens artist index', async () => {
    const { client } = await makeClient(
      ok({ artists: { index: [{ artist: [{ id: '1', name: 'A' }] }, { artist: [{ id: '2', name: 'B' }] }] } }),
    );
    const artists = await client.getArtists();
    assert.deepEqual(artists.map((a) => a.id), ['1', '2']);
  });

  it('passes album list params', async () => {
    const { client, calls } = await makeClient(ok({ albumList2: { album: [{ id: 'x', name: 'X' }] } }));
    const albums = await client.getAlbumList('newest', 10, 5);
    assert.equal(albums.length, 1);
    const url = new URL(calls[0]);
    assert.equal(url.pathname, '/rest/getAlbumList2');
    assert.equal(url.searchParams.get('type'), 'newest');
    assert.equal(url.searchParams.get('size'), '10');
    assert.equal(url.searchParams.get('offset'), '5');
  });

  it('returns empty arrays when server omits fields', async () => {
    const { client } = await makeClient(ok({ searchResult3: {} }));
    assert.deepEqual(await client.search('q'), { artist: [], album: [], song: [] });
  });

  it('repeats array params', async () => {
    const { client, calls } = await makeClient(ok());
    await client.addToPlaylist('p1', ['a', 'b']);
    assert.deepEqual(new URL(calls[0]).searchParams.getAll('songIdToAdd'), ['a', 'b']);
  });

  it('throws SubsonicError on failed status', async () => {
    const { client } = await makeClient({
      'subsonic-response': { status: 'failed', error: { code: 40, message: 'Wrong username or password' } },
    });
    await assert.rejects(client.ping(), (e: unknown) => {
      if (!(e instanceof SubsonicError)) return false;
      assert.equal(e.code, 40);
      assert.equal(e.message, 'Wrong username or password');
      return true;
    });
  });

  it('throws on HTTP error', async () => {
    const { client } = await makeClient({}, 502);
    await assert.rejects(client.ping(), /HTTP 502/);
  });

  it('coverArtUrl returns undefined without id', async () => {
    const { client } = await makeClient(ok());
    assert.equal(client.coverArtUrl(undefined), undefined);
    assert.match(client.coverArtUrl('al-1', 300)!, /getCoverArt\?.*id=al-1&size=300/);
  });
});

describe('SubsonicClient lyrics', () => {
  it('requests getLyricsBySongId and returns structured lyrics', async () => {
    const { client, calls } = await makeClient(
      ok({ lyricsList: { structuredLyrics: [{ synced: true, line: [{ start: 0, value: 'hi' }] }] } }),
    );
    const lyrics = await client.getLyrics('s1');
    assert.equal(lyrics[0].line?.[0].value, 'hi');
    assert.match(calls[0], /\/rest\/getLyricsBySongId\?.*&id=s1$/);
  });

  it('returns an empty list when the song has no lyrics', async () => {
    const { client } = await makeClient(ok({ lyricsList: {} }));
    assert.deepEqual(await client.getLyrics('s1'), []);
  });
});
