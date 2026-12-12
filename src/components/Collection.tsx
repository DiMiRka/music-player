import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Song } from '@/api/subsonic';
import { formatTotal } from '@/lib/queue';
import { currentSong, playSongs, usePlayer } from '@/player/player';
import { useDownloads } from '@/store/downloads';
import { colors, CONTENT_BOTTOM_PADDING, font, radius, spacing } from '@/theme';
import { Cover } from './Cover';
import { SongRow } from './SongRow';

type Props = {
  title: string;
  subtitle?: ReactNode;
  coverArt?: string;
  icon?: 'disc' | 'list' | 'heart' | 'arrow-down';
  songs: Song[];
  showTrackNumbers?: boolean;
  headerActions?: ReactNode;
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
};

export function Collection({
  title,
  subtitle,
  coverArt,
  icon = 'disc',
  songs,
  showTrackNumbers,
  headerActions,
  footer,
  refreshing,
  onRefresh,
}: Props) {
  const insets = useSafeAreaInsets();
  const currentId = usePlayer((s) => currentSong(s)?.id);
  const downloadedCount = useDownloads((s) => songs.filter((x) => s.items[x.id]).length);
  const downloadingCount = useDownloads((s) => songs.filter((x) => s.progress[x.id] !== undefined).length);
  const allDownloaded = songs.length > 0 && downloadedCount === songs.length;
  const totalDuration = songs.reduce((sum, s) => sum + (s.duration ?? 0), 0);

  const toggleDownload = () => {
    const { downloadMany, remove } = useDownloads.getState();
    if (allDownloaded) songs.forEach((s) => remove(s.id));
    else downloadMany(songs);
  };

  const header = (
    <View>
      <LinearGradient colors={[colors.accentSoft, colors.bg]} style={[styles.hero, { paddingTop: insets.top + 48 }]}>
        <Cover coverArt={coverArt} size={220} icon={icon} style={styles.cover} />
      </LinearGradient>
      <View style={styles.info}>
        <Text style={font.h2} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? <View style={{ marginTop: spacing.xs }}>{subtitle}</View> : null}
        <Text style={[font.caption, { marginTop: spacing.xs }]}>
          {songs.length} треков · {formatTotal(totalDuration)}
        </Text>
      </View>
      <View style={styles.actions}>
        <Pressable hitSlop={8} onPress={toggleDownload} style={styles.iconBtn}>
          <Ionicons
            name={allDownloaded ? 'arrow-down-circle' : 'arrow-down-circle-outline'}
            size={30}
            color={allDownloaded ? colors.accent : colors.textSecondary}
          />
          {downloadingCount > 0 ? (
            <Text style={styles.dlText}>
              {downloadedCount}/{songs.length}
            </Text>
          ) : null}
        </Pressable>
        {headerActions}
        <View style={{ flex: 1 }} />
        <Pressable
          hitSlop={8}
          onPress={() => playSongs([...songs].reverse(), 0, { shuffle: false })}
          style={styles.iconBtn}
        >
          <Ionicons name="swap-vertical" size={28} color={colors.textSecondary} />
        </Pressable>
        <Pressable hitSlop={8} onPress={() => playSongs(songs, 0, { shuffle: true })} style={styles.iconBtn}>
          <Ionicons name="shuffle" size={28} color={colors.textSecondary} />
        </Pressable>
        <Pressable onPress={() => playSongs(songs, 0, { shuffle: false })} style={styles.play}>
          <Ionicons name="play" size={28} color="#fff" style={{ marginLeft: 3 }} />
        </Pressable>
      </View>
    </View>
  );

  return (
    <FlatList
      data={songs}
      keyExtractor={(s, i) => `${s.id}-${i}`}
      ListHeaderComponent={header}
      ListFooterComponent={<>{footer}</>}
      contentContainerStyle={{ paddingBottom: CONTENT_BOTTOM_PADDING }}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.textSecondary} />
        ) : undefined
      }
      renderItem={({ item, index }) => (
        <SongRow
          song={item}
          index={index + 1}
          showCover={!showTrackNumbers}
          active={item.id === currentId}
          onPress={() => playSongs(songs, index, { shuffle: false })}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingBottom: spacing.lg },
  cover: {
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  },
  info: { paddingHorizontal: spacing.lg },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  iconBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dlText: { color: colors.accent, fontSize: 12 },
  play: {
    width: 56,
    height: 56,
    borderRadius: radius.round,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
