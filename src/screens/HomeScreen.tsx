import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlbumCard, PlaylistCard, Shelf } from '@/components/Cards';
import { ErrorState, Loading } from '@/components/States';
import { useNav } from '@/lib/nav';
import { useAsync } from '@/lib/useAsync';
import { playSongs } from '@/player/player';
import { getClient, useClient } from '@/store/auth';
import { colors, CONTENT_BOTTOM_PADDING, font, radius, spacing } from '@/theme';

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}

export default function HomeScreen() {
  const client = useClient();
  const insets = useSafeAreaInsets();
  const nav = useNav();

  const { data, error, loading, refreshing, refresh } = useAsync(async () => {
    const [recent, newest, frequent, random, playlists] = await Promise.all([
      client.getAlbumList('recent', 12),
      client.getAlbumList('newest', 12),
      client.getAlbumList('frequent', 12),
      client.getAlbumList('random', 12),
      client.getPlaylists(),
    ]);
    return { recent, newest, frequent, random, playlists };
  }, [client]);

  const playMix = async () => playSongs(await getClient().getRandomSongs(100));

  if (loading) return <Loading />;
  if (error || !data) return <ErrorState error={error ?? new Error('Нет данных')} onRetry={refresh} />;

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingBottom: CONTENT_BOTTOM_PADDING }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.textSecondary} />}
    >
      <LinearGradient
        colors={[colors.accentSoft, 'transparent']}
        style={[StyleSheet.absoluteFill, { height: 320 }]}
        pointerEvents="none"
      />
      <Text style={[font.h1, styles.header]}>{greeting()}</Text>

      <Pressable onPress={playMix} style={({ pressed }) => [styles.mix, pressed && { opacity: 0.8 }]}>
        <LinearGradient colors={['#8B5CFF', '#FF4D8D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mixIcon}>
          <Ionicons name="shuffle" size={30} color="#fff" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={font.h3}>Моя волна</Text>
          <Text style={font.caption}>Случайные треки из всей библиотеки</Text>
        </View>
        <Ionicons name="play-circle" size={44} color={colors.accent} />
      </Pressable>

      <Shelf
        title="Недавно слушали"
        data={data.recent}
        keyOf={(a) => a.id}
        renderItem={(a) => <AlbumCard album={a} onPress={() => nav.openAlbum(a.id)} />}
      />
      <Shelf
        title="Плейлисты"
        data={data.playlists}
        keyOf={(p) => p.id}
        renderItem={(p) => <PlaylistCard playlist={p} onPress={() => nav.openPlaylist(p.id)} />}
      />
      <Shelf
        title="Новое в библиотеке"
        data={data.newest}
        keyOf={(a) => a.id}
        renderItem={(a) => <AlbumCard album={a} onPress={() => nav.openAlbum(a.id)} />}
      />
      <Shelf
        title="Чаще всего"
        data={data.frequent}
        keyOf={(a) => a.id}
        renderItem={(a) => <AlbumCard album={a} onPress={() => nav.openAlbum(a.id)} />}
      />
      <Shelf
        title="Случайные альбомы"
        data={data.random}
        keyOf={(a) => a.id}
        renderItem={(a) => <AlbumCard album={a} onPress={() => nav.openAlbum(a.id)} />}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, marginBottom: spacing.lg },
  mix: {
    marginHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  mixIcon: { width: 64, height: 64, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
