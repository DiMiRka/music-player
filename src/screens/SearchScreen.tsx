import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Album, Artist, SearchResult, Song } from '@/api/subsonic';
import { ListRow } from '@/components/Cards';
import { SongRow } from '@/components/SongRow';
import { Empty } from '@/components/States';
import { useNav } from '@/lib/nav';
import { currentSong, playSongs, usePlayer } from '@/player/player';
import { useClient } from '@/store/auth';
import { colors, CONTENT_BOTTOM_PADDING, font, radius, spacing } from '@/theme';

type Row = { kind: 'artist'; item: Artist } | { kind: 'album'; item: Album } | { kind: 'song'; item: Song; songs: Song[] };

export default function SearchScreen() {
  const client = useClient();
  const insets = useSafeAreaInsets();
  const nav = useNav();
  const currentId = usePlayer((s) => currentSong(s)?.id);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResult(null);
      return;
    }
    let cancelled = false;
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const r = await client.search(q, 20);
        if (!cancelled) setResult(r);
      } catch {
        if (!cancelled) setResult({ artist: [], album: [], song: [] });
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, client]);

  const sections = result
    ? [
        { title: 'Исполнители', data: result.artist.slice(0, 5).map((item): Row => ({ kind: 'artist', item })) },
        { title: 'Альбомы', data: result.album.slice(0, 8).map((item): Row => ({ kind: 'album', item })) },
        { title: 'Треки', data: result.song.map((item): Row => ({ kind: 'song', item, songs: result.song })) },
      ].filter((s) => s.data.length)
    : [];

  return (
    <View style={{ flex: 1, paddingTop: insets.top + spacing.md }}>
      <Text style={[font.h1, { paddingHorizontal: spacing.lg }]}>Поиск</Text>
      <View style={styles.searchBox}>
        <Ionicons name="search" size={20} color={colors.textSecondary} />
        <TextInput
          style={styles.input}
          placeholder="Исполнители, альбомы, треки"
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        {busy ? <ActivityIndicator color={colors.textSecondary} /> : null}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(row) => `${row.kind}-${row.item.id}`}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: CONTENT_BOTTOM_PADDING }}
        renderSectionHeader={({ section }) => <Text style={[font.h3, styles.section]}>{section.title}</Text>}
        renderItem={({ item: row }) => {
          if (row.kind === 'artist') {
            return (
              <ListRow
                title={row.item.name}
                subtitle="Исполнитель"
                coverArt={row.item.coverArt}
                round
                icon="person"
                onPress={() => nav.openArtist(row.item.id)}
              />
            );
          }
          if (row.kind === 'album') {
            return (
              <ListRow
                title={row.item.name}
                subtitle={['Альбом', row.item.artist].filter(Boolean).join(' · ')}
                coverArt={row.item.coverArt}
                icon="disc"
                onPress={() => nav.openAlbum(row.item.id)}
              />
            );
          }
          return (
            <SongRow
              song={row.item}
              active={row.item.id === currentId}
              onPress={() => playSongs(row.songs, row.songs.indexOf(row.item))}
            />
          );
        }}
        ListEmptyComponent={
          query.trim() && !busy ? <Empty text="Ничего не найдено" /> : <Empty text="Что хочешь послушать?" />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    margin: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 12 },
  section: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
});

