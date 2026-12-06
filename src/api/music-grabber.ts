// src/api/music-grabber.ts

// URL вашего сервера с MusicGrabber
const MUSIC_GRABBER_URL = 'https://82-47-164-229.sslip.io/musicgrabber';
// Вставьте сюда ключ, который вы сгенерировали в настройках
const API_KEY = 'dfsgkjsdfnhgkl,uhaerkvjreterthg';

export type MusicGrabberTrack = {
  video_id: string;
  title: string;
  artist: string | null;
  channel: string; // Исполнитель часто тут
  duration: string;
  thumbnail: string;
  source: string;
  source_url: string; // Прямая ссылка на аудио!
  quality: string;
  album?: string | null;
  year?: number | null;
};

export type MusicGrabberResponse = {
  results: MusicGrabberTrack[];
  search_token: string;
  unavailable_sources?: any[];
};

export class MusicGrabberError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'MusicGrabberError';
  }
}

export class MusicGrabberClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(baseUrl: string = MUSIC_GRABBER_URL, apiKey: string = API_KEY) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers = {
      'Content-Type': 'application/json',
      'X-API-Key': this.apiKey,
      ...options.headers,
    };

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new MusicGrabberError(`HTTP ${response.status}: ${response.statusText}`, response.status);
    }

    return response.json();
  }

  /**
   * Поиск треков во внешних источниках
   */
  async search(query: string, limit = 10): Promise<MusicGrabberTrack[]> {
    const data = await this.request<MusicGrabberResponse>('/api/search', {
      method: 'POST',
      body: JSON.stringify({ query, limit }),
    });
    return data.results || [];
  }

  /**
   * Отправить трек на скачивание на сервер (в папку Navidrome)
   */
  async downloadTrack(track: MusicGrabberTrack): Promise<void> {
    await this.request('/api/download', {
      method: 'POST',
      body: JSON.stringify({
        video_id: track.video_id,
        source: track.source,
        title: track.title,
        artist: track.channel || track.artist || 'Unknown',
      }),
    });
  }
}

export const musicGrabber = new MusicGrabberClient();