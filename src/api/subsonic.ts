export type ServerConfig = {
  serverUrl: string;
  username: string;
  password: string;
};

export type Md5 = (input: string) => Promise<string>;

export type Song = {
  id: string;
  title: string;
  artist?: string;
  artistId?: string;
  album?: string;
  albumId?: string;
  coverArt?: string;
  duration?: number;
  track?: number;
  suffix?: string;
  starred?: string;
};

export type Album = {
  id: string;
  name: string;
  artist?: string;
  artistId?: string;
  coverArt?: string;
  songCount?: number;
  duration?: number;
  year?: number;
  starred?: string;
  song?: Song[];
};

export type Artist = {
  id: string;
  name: string;
  coverArt?: string;
  artistImageUrl?: string;
  albumCount?: number;
  album?: Album[];
};

export type Playlist = {
  id: string;
  name: string;
  songCount?: number;
  duration?: number;
  coverArt?: string;
  owner?: string;
  entry?: Song[];
};

export type StructuredLyrics = {
  synced?: boolean;
  offset?: number;
  lang?: string;
  line?: { start?: number; value?: string }[];
};

export type AlbumListType =
  | 'random'
  | 'newest'
  | 'frequent'
  | 'recent'
  | 'starred'
  | 'alphabeticalByName'
  | 'alphabeticalByArtist';

export type SearchResult = {
  artist: Artist[];
  album: Album[];
  song: Song[];
};

export class SubsonicError extends Error {
  code?: number;
  constructor(message: string, code?: number) {
    super(message);
    this.name = 'SubsonicError';
    this.code = code;
  }
}

const API_VERSION = '1.16.1';
const CLIENT_NAME = 'music-player';

export function normalizeServerUrl(url: string): string {
  let u = url.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  return u;
}

export function randomSalt(length = 12): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < length; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

type Params = Record<string, string | number | boolean | undefined | string[]>;

export class SubsonicClient {
  readonly baseUrl: string;
  private readonly authQuery: string;
  private readonly fetchFn: typeof fetch;

  private constructor(baseUrl: string, authQuery: string, fetchFn: typeof fetch) {
    this.baseUrl = baseUrl;
    this.authQuery = authQuery;
    this.fetchFn = fetchFn;
  }

  static async create(
    config: ServerConfig,
    md5: Md5,
    options: { salt?: string; fetchFn?: typeof fetch } = {},
  ): Promise<SubsonicClient> {
    const salt = options.salt ?? randomSalt();
    const token = await md5(config.password + salt);
    const auth = new URLSearchParams({
      u: config.username,
      t: token,
      s: salt,
      v: API_VERSION,
      c: CLIENT_NAME,
      f: 'json',
    }).toString();
    return new SubsonicClient(
      normalizeServerUrl(config.serverUrl),
      auth,
      options.fetchFn ?? ((...args) => fetch(...args)),
    );
  }

  buildUrl(endpoint: string, params: Params = {}): string {
    const q = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) value.forEach((v) => q.append(key, v));
      else q.append(key, String(value));
    }
    const extra = q.toString();
    return `${this.baseUrl}/rest/${endpoint}?${this.authQuery}${extra ? `&${extra}` : ''}`;
  }

  private async request<T = any>(endpoint: string, params: Params = {}): Promise<T> {
    const res = await this.fetchFn(this.buildUrl(endpoint, params));
    if (!res.ok) throw new SubsonicError(`HTTP ${res.status}`, res.status);
    const json: any = await res.json();
    const body = json?.['subsonic-response'];
    if (!body) throw new SubsonicError('Invalid server response');
    if (body.status !== 'ok') {
      throw new SubsonicError(body.error?.message ?? 'Unknown error', body.error?.code);
    }
    return body as T;
  }

  async ping(): Promise<void> {
    await this.request('ping');
  }

  async getAlbumList(type: AlbumListType, size = 20, offset = 0): Promise<Album[]> {
    const r = await this.request('getAlbumList2', { type, size, offset });
    return r.albumList2?.album ?? [];
  }

  async getAlbum(id: string): Promise<Album> {
    const r = await this.request('getAlbum', { id });
    return { ...r.album, song: r.album?.song ?? [] };
  }

  async getArtists(): Promise<Artist[]> {
    const r = await this.request('getArtists');
    const index: { artist?: Artist[] }[] = r.artists?.index ?? [];
    return index.flatMap((i) => i.artist ?? []);
  }

  async getArtist(id: string): Promise<Artist> {
    const r = await this.request('getArtist', { id });
    return { ...r.artist, album: r.artist?.album ?? [] };
  }

  async getPlaylists(): Promise<Playlist[]> {
    const r = await this.request('getPlaylists');
    return r.playlists?.playlist ?? [];
  }

  async getPlaylist(id: string): Promise<Playlist> {
    const r = await this.request('getPlaylist', { id });
    return { ...r.playlist, entry: r.playlist?.entry ?? [] };
  }

  async createPlaylist(name: string, songIds: string[] = []): Promise<void> {
    await this.request('createPlaylist', { name, songId: songIds });
  }

  async addToPlaylist(playlistId: string, songIds: string[]): Promise<void> {
    await this.request('updatePlaylist', { playlistId, songIdToAdd: songIds });
  }

  async search(query: string, limit = 20): Promise<SearchResult> {
    const r = await this.request('search3', {
      query,
      artistCount: limit,
      albumCount: limit,
      songCount: limit,
    });
    const s = r.searchResult3 ?? {};
    return { artist: s.artist ?? [], album: s.album ?? [], song: s.song ?? [] };
  }

  async getRandomSongs(size = 50): Promise<Song[]> {
    const r = await this.request('getRandomSongs', { size });
    return r.randomSongs?.song ?? [];
  }

  async getStarred(): Promise<SearchResult> {
    const r = await this.request('getStarred2');
    const s = r.starred2 ?? {};
    return { artist: s.artist ?? [], album: s.album ?? [], song: s.song ?? [] };
  }

  async star(id: string): Promise<void> {
    await this.request('star', { id });
  }

  async unstar(id: string): Promise<void> {
    await this.request('unstar', { id });
  }

  async getLyrics(songId: string): Promise<StructuredLyrics[]> {
    const r = await this.request('getLyricsBySongId', { id: songId });
    return r.lyricsList?.structuredLyrics ?? [];
  }

  async scrobble(id: string, submission = true): Promise<void> {
    await this.request('scrobble', { id, submission });
  }

  streamUrl(id: string, maxBitRate?: number): string {
    return this.buildUrl('stream', { id, maxBitRate });
  }

  downloadUrl(id: string): string {
    return this.buildUrl('download', { id });
  }

  coverArtUrl(id: string | undefined, size = 600): string | undefined {
    return id ? this.buildUrl('getCoverArt', { id, size }) : undefined;
  }
}
