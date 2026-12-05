import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Song } from '@/api/subsonic';
import { getClient } from './auth';

export type DownloadedSong = { song: Song; fileName: string; size: number; addedAt: number };

type DownloadsState = {
  items: Record<string, DownloadedSong>;
  progress: Record<string, number>;
  download: (song: Song) => Promise<void>;
  downloadMany: (songs: Song[]) => Promise<void>;
  remove: (songId: string) => void;
  removeAll: () => void;
};

const musicDir = () => new Directory(Paths.document, 'music');

export function localFile(fileName: string): File {
  return new File(musicDir(), fileName);
}

export const useDownloads = create<DownloadsState>()(
  persist(
    (set, get) => ({
      items: {},
      progress: {},

      download: async (song) => {
        if (get().items[song.id] || get().progress[song.id] !== undefined) return;
        const dir = musicDir();
        if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
        const fileName = `${song.id}.${song.suffix ?? 'mp3'}`;
        set((s) => ({ progress: { ...s.progress, [song.id]: 0 } }));
        try {
          const file = await File.downloadFileAsync(getClient().downloadUrl(song.id), localFile(fileName), {
            idempotent: true,
            onProgress: ({ bytesWritten, totalBytes }) => {
              if (totalBytes > 0) {
                set((s) => ({ progress: { ...s.progress, [song.id]: bytesWritten / totalBytes } }));
              }
            },
          });
          set((s) => ({
            items: { ...s.items, [song.id]: { song, fileName, size: file.size, addedAt: Date.now() } },
          }));
        } finally {
          set((s) => {
            const { [song.id]: _, ...rest } = s.progress;
            return { progress: rest };
          });
        }
      },

      downloadMany: async (songs) => {
        for (const song of songs) {
          try {
            await get().download(song);
          } catch (e) {
            console.warn('Download failed', song.id, e);
          }
        }
      },

      remove: (songId) => {
        const item = get().items[songId];
        if (!item) return;
        const file = localFile(item.fileName);
        if (file.exists) file.delete();
        set((s) => {
          const { [songId]: _, ...rest } = s.items;
          return { items: rest };
        });
      },

      removeAll: () => {
        const dir = musicDir();
        if (dir.exists) dir.delete();
        set({ items: {} });
      },
    }),
    {
      name: 'downloads',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ items: s.items }),
    },
  ),
);

export function localUriFor(songId: string): string | undefined {
  const item = useDownloads.getState().items[songId];
  if (!item) return undefined;
  const file = localFile(item.fileName);
  return file.exists ? file.uri : undefined;
}
