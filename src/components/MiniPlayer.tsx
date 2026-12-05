import { Ionicons } from '@expo/vector-icons';
import { useAudioPlaylistStatus } from 'expo-audio';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { currentSong, getPlaylist, next, togglePlay, usePlayer } from '@/player/player';
import { colors, MINI_PLAYER_HEIGHT, radius, spacing } from '@/theme';
import { Cover } from './Cover';

export function MiniPlayer({ bottom }: { bottom: number }) {
  const song = usePlayer(currentSong);
  if (!song) return null;
  return <MiniPlayerInner bottom={bottom} />;
}

function MiniPlayerInner({ bottom }: { bottom: number }) {
  const song = usePlayer(currentSong)!;
  const status = useAudioPlaylistStatus(getPlaylist());
  const progress = status.duration > 0 ? Math.min(status.currentTime / status.duration, 1) : 0;

  return (
    <Pressable onPress={() => router.push('/player')} style={[styles.wrap, { bottom }]}>
      <View style={styles.card}>
        <Cover coverArt={song.coverArt} size={44} />
        <View style={styles.meta}>
          <Text numberOfLines={1} style={styles.title}>
            {song.title}
          </Text>
          <Text numberOfLines={1} style={styles.artist}>
            {song.artist}
          </Text>
        </View>
        <Pressable hitSlop={10} onPress={togglePlay} style={styles.btn}>
          <Ionicons name={status.playing ? 'pause' : 'play'} size={26} color={colors.text} />
        </Pressable>
        <Pressable hitSlop={10} onPress={next} style={styles.btn}>
          <Ionicons name="play-skip-forward" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.sm, right: spacing.sm, height: MINI_PLAYER_HEIGHT - 8 },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceHigh,
    overflow: 'hidden',
  },
  meta: { flex: 1, minWidth: 0 },
  title: { color: colors.text, fontSize: 14, fontWeight: '600' },
  artist: { color: colors.textSecondary, fontSize: 13 },
  btn: { padding: 4 },
  track: { position: 'absolute', left: spacing.sm, right: spacing.sm, bottom: 0, height: 2, backgroundColor: colors.border },
  fill: { height: 2, backgroundColor: colors.text },
});
