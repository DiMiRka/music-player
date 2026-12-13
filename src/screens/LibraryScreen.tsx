import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Album, Artist, Playlist } from '@/api/subsonic';
import { ListRow } from '@/components/Cards';
import { showActions } from '@/components/songMenu';
import { ErrorState, Loading } from '@/components/States';
import { useNav } from '@/lib/nav';
import { useAsync } from '@/lib/useAsync';
import { useAuth, useClient } from '@/store/auth';
import { useDownloads } from '@/store/downloads';
import { colors, CONTENT_BOTTOM_PADDING, font, radius, spacing } from '@/theme';

type Filter = 'playlists' | 'albums' | 'artists';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'playlists', label: 'Плейлисты' },
  { key: 'albums', label: 'Альбомы' },
  { key: 'artists', label: 'Исполнители' },
];

type Item = { kind: 'playlist'; v: Playlist } | { kind: 'album'; v: Album } | { kind: 'artist'; v: Artist };

export default function LibraryScreen() {
  const client = useClient();
  const insets = useSafeAreaInsets();
  const nav = useNav();
  const [filter, setFilter] = useState<Filter>('playlists');
  const downloadsCount = useDownloads((s) => Object.keys(s.items).length);

  const { data, error, loading, refreshing, refresh } = useAsync(async (): Promise<Item[]> => {
    if (filter === 'playlists') return (await client.getPlaylists()).map((v) => ({ kind: 'playlist', v }));
    if (filter === 'artists') return (await client.getArtists()).map((v) => ({ kind: 'artist', v }));
    const albums: Album[] = [];
    for (let offset = 0; offset < 5000; offset += 500) {
      const page = await client.getAlbumList('alphabeticalByName', 500, offset);
      albums.push(...page);
      if (page.length < 500) break;
    }
    return albums.map((v) => ({ kind: 'album', v }));
  }, [client, filter]);

  const openSettings = () =>
    showActions(useAuth.getState().config?.serverUrl ?? 'Настройки', [
      {
        label: 'Удалить все загрузки',
        destructive: true,
        run: () =>
          Alert.alert('Удалить все загрузки?', 'Скачанные треки будут удалены с телефона.', [
            { text: 'Отмена', style: 'cancel' },
            { text: 'Удалить', style: 'destructive', onPress: () => useDownloads.getState().removeAll() },
          ]),
      },
      {
        label: 'Обновить обложки',
        run: async () => {
          await Promise.all([Image.clearDiskCache(), Image.clearMemoryCache()]);
          Alert.alert('Кеш обложек очищен', 'Перезапусти приложение, чтобы обложки загрузились заново.');
        },
      },
      { label: 'Выйти с сервера', destructive: true, run: () => useAuth.getState().logout() },
    ]);

  const header = (
    <View>
      <View style={styles.titleRow}>
        <Text style={font.h1}>Медиатека</Text>
        <Pressable hitSlop={10} onPress={openSettings}>
          <Ionicons name="settings-outline" size={24} color={colors.text} />
        </Pressable>
      </View>
      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[styles.chip, filter === f.key && { backgroundColor: colors.accent, borderColor: colors.accent }]}
          >
            <Text style={styles.chipText}>{f.label}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable style={styles.special} onPress={() => router.push('/library/favorites')}>
        <View style={[styles.specialIcon, { backgroundColor: '#FF4D8D' }]}>
          <Ionicons name="heart" size={26} color="#fff" />
        </View>
        <Text style={styles.specialText}>Избранное</Text>
      </Pressable>
      <Pressable style={styles.special} onPress={() => router.push('/library/downloads')}>
        <View style={[styles.specialIcon, { backgroundColor: colors.accent }]}>
          <Ionicons name="arrow-down" size={26} color="#fff" />
        </View>
        <View>
          <Text style={styles.specialText}>Скачанное</Text>
          <Text style={font.caption}>{downloadsCount} треков · доступно офлайн</Text>
        </View>
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1, paddingTop: insets.top + spacing.md }}>
      <FlatList
        data={loading || error ? [] : data}
        keyExtractor={(i) => `${i.kind}-${i.v.id}`}
        ListHeaderComponent={header}
        ListEmptyComponent={loading ? <Loading /> : error ? <ErrorState error={error} onRetry={refresh} /> : undefined}
        contentContainerStyle={{ paddingBottom: CONTENT_BOTTOM_PADDING }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.textSecondary} />}
        initialNumToRender={20}
        renderItem={({ item }) => {
          if (item.kind === 'playlist') {
            return (
              <ListRow
                title={item.v.name}
                subtitle={`Плейлист · ${item.v.songCount ?? 0} треков`}
                coverArt={item.v.coverArt}
                icon="list"
                onPress={() => nav.openPlaylist(item.v.id)}
              />
            );
          }
          if (item.kind === 'artist') {
            return (
              <ListRow
                title={item.v.name}
                subtitle={`${item.v.albumCount ?? 0} альбомов`}
                coverArt={item.v.coverArt}
                round
                icon="person"
                onPress={() => nav.openArtist(item.v.id)}
              />
            );
          }
          return (
            <ListRow
              title={item.v.name}
              subtitle={[item.v.artist, item.v.year].filter(Boolean).join(' · ')}
              coverArt={item.v.coverArt}
              icon="disc"
              onPress={() => nav.openAlbum(item.v.id)}
            />
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  chips: { flexDirection: 'row', gap: spacing.sm, padding: spacing.lg },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 7,
    borderRadius: radius.round,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { color: colors.text, fontWeight: '600', fontSize: 14 },
  special: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  specialIcon: { width: 56, height: 56, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  specialText: { color: colors.text, fontSize: 16, fontWeight: '600' },
});
