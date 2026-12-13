import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { addToHistory, HistoryEntry, removeFromHistory } from '@/lib/searchHistory';

type SearchHistoryState = {
  entries: HistoryEntry[];
  add: (entry: HistoryEntry) => void;
  remove: (entry: HistoryEntry) => void;
  clear: () => void;
};

export const useSearchHistory = create<SearchHistoryState>()(
  persist(
    (set) => ({
      entries: [],
      add: (entry) => set((s) => ({ entries: addToHistory(s.entries, entry) })),
      remove: (entry) => set((s) => ({ entries: removeFromHistory(s.entries, entry) })),
      clear: () => set({ entries: [] }),
    }),
    { name: 'search-history', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
