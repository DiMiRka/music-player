import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlbumCard } from '@/components/Cards';
import { Cover } from '@/components/Cover';
import { ErrorState, Loading } from '@/components/States';
import { useNav } from '@/lib/nav';
import { useAsync } from '@/lib/useAsync';
import { playSongs } from '@/player/player';
import { useClient } from '@/store/auth';
import { colors, CONTENT_BOTTOM_PADDING, font, radius, spacing } from '@/theme';

export default function ArtistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const client = useClient();
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [starting, setStarting] = useState(false);
  const { data: artist, error, loading, refresh } = useAsync(() => client.getArtist(id), [client, id]);

  if (loading) return <Loading />;
  if (error || !artist) return <ErrorState error={error ?? new Error('Исполнитель не найден')} onRetry={refresh} />;

  const albums = (artist.album ?? []).slice().sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  const cardSize = (width - spacing.lg * 2 - spacing.md) / 2;

  const playAll = async (shuffle: boolean) => {
    setStarting(true);
    try {
      const full = await Promise.all(albums.map((a) => client.getAlbum(a.id)));
      await playSongs(full.flatMap((a) => a.song ?? []), 0, { shuffle });
    } finally {
      setStarting(false);
    }
  };

  return (
    <FlatList
      data={albums}
      numColumns={2}
      keyExtractor={(a) => a.id}
      columnWrapperStyle={{ gap: spacing.md, paddingHorizontal: spacing.lg }}
      contentContainerStyle={{ gap: spacing.lg, paddingBottom: CONTENT_BOTTOM_PADDING }}
      ListHeaderComponent={
        <View>
          <LinearGradient colors={[colors.accentSoft, colors.bg]} style={[styles.hero, { paddingTop: insets.top + 48 }]}>
            <Cover coverArt={artist.coverArt} size={180} round icon="person" />
            <Text style={[font.h1, { marginTop: spacing.lg, textAlign: 'center' }]}>{artist.name}</Text>
            <Text style={font.caption}>{albums.length} альбомов</Text>
          </LinearGradient>
          <View style={styles.actions}>
            <Pressable onPress={() => playAll(true)} style={styles.secondary} disabled={starting}>
              <Ionicons name="shuffle" size={20} color={colors.text} />
              <Text style={styles.secondaryText}>Перемешать</Text>
            </Pressable>
            <Pressable onPress={() => playAll(false)} style={styles.play} disabled={starting}>
              {starting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Ionicons name="play" size={28} color="#fff" style={{ marginLeft: 3 }} />
              )}
            </Pressable>
          </View>
          <Text style={[font.h2, { paddingHorizontal: spacing.lg, marginBottom: spacing.md }]}>Альбомы</Text>
        </View>
      }
      renderItem={({ item }) => <AlbumCard album={item} size={cardSize} onPress={() => nav.openAlbum(item.id)} />}
    />
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingBottom: spacing.md, paddingHorizontal: spacing.lg },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  secondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.round,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryText: { color: colors.text, fontWeight: '600' },
  play: {
    width: 56,
    height: 56,
    borderRadius: radius.round,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
