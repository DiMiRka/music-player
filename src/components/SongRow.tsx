import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Song } from '@/api/subsonic';
import { formatDuration } from '@/lib/queue';
import { useDownloads } from '@/store/downloads';
import { colors, spacing } from '@/theme';
import { Cover } from './Cover';
import { useSongMenu } from './songMenu';

type Props = {
  song: Song;
  index?: number;
  showCover?: boolean;
  active?: boolean;
  onPress: () => void;
};

function SongRowBase({ song, index, showCover = true, active, onPress }: Props) {
  const downloaded = useDownloads((s) => !!s.items[song.id]);
  const progress = useDownloads((s) => s.progress[song.id]);
  const openMenu = useSongMenu();

  return (
    <Pressable
      onPress={onPress}
      onLongPress={() => openMenu(song)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}
    >
      {showCover ? (
        <Cover coverArt={song.coverArt} size={48} />
      ) : (
        <Text style={[styles.index, active && { color: colors.accent }]}>{index ?? song.track ?? ''}</Text>
      )}
      <View style={styles.meta}>
        <Text numberOfLines={1} style={[styles.title, active && { color: colors.accent }]}>
          {song.title}
        </Text>
        <View style={styles.subRow}>
          {downloaded ? <Ionicons name="arrow-down-circle" size={14} color={colors.accent} /> : null}
          {progress !== undefined ? (
            <Text style={styles.progress}>{Math.round(progress * 100)}%</Text>
          ) : null}
          <Text numberOfLines={1} style={styles.sub}>
            {song.artist}
          </Text>
        </View>
      </View>
      <Text style={styles.duration}>{formatDuration(song.duration)}</Text>
      <Pressable hitSlop={12} onPress={() => openMenu(song)}>
        <Ionicons name="ellipsis-horizontal" size={20} color={colors.textSecondary} />
      </Pressable>
    </Pressable>
  );
}

export const SongRow = memo(SongRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  index: { width: 28, textAlign: 'center', color: colors.textSecondary, fontSize: 15 },
  meta: { flex: 1, minWidth: 0 },
  title: { color: colors.text, fontSize: 16, fontWeight: '500' },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  sub: { color: colors.textSecondary, fontSize: 13, flexShrink: 1 },
  progress: { color: colors.accent, fontSize: 12 },
  duration: { color: colors.textMuted, fontSize: 13 },
});
