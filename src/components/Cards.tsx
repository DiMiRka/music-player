import { ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Album, Artist, Playlist } from '@/api/subsonic';
import { colors, font, spacing } from '@/theme';
import { Cover } from './Cover';

const CARD = 148;

export function AlbumCard({ album, onPress, size = CARD }: { album: Album; onPress: () => void; size?: number }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ width: size }, pressed && styles.pressed]}>
      <Cover coverArt={album.coverArt} size={size} />
      <Text numberOfLines={1} style={styles.title}>
        {album.name}
      </Text>
      <Text numberOfLines={1} style={styles.sub}>
        {[album.artist, album.year].filter(Boolean).join(' · ')}
      </Text>
    </Pressable>
  );
}

export function ArtistCard({ artist, onPress }: { artist: Artist; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ width: CARD, alignItems: 'center' }, pressed && styles.pressed]}>
      <Cover coverArt={artist.coverArt} size={CARD} round icon="person" />
      <Text numberOfLines={1} style={[styles.title, { textAlign: 'center' }]}>
        {artist.name}
      </Text>
    </Pressable>
  );
}

export function PlaylistCard({ playlist, onPress }: { playlist: Playlist; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ width: CARD }, pressed && styles.pressed]}>
      <Cover coverArt={playlist.coverArt} size={CARD} icon="list" />
      <Text numberOfLines={1} style={styles.title}>
        {playlist.name}
      </Text>
      <Text numberOfLines={1} style={styles.sub}>
        {playlist.songCount ?? 0} треков
      </Text>
    </Pressable>
  );
}

export function Shelf<T>({
  title,
  data,
  renderItem,
  keyOf,
}: {
  title: string;
  data: T[] | undefined;
  renderItem: (item: T) => ReactNode;
  keyOf: (item: T) => string;
}) {
  if (!data?.length) return null;
  return (
    <View style={styles.shelf}>
      <Text style={[font.h2, styles.shelfTitle]}>{title}</Text>
      <FlatList
        horizontal
        data={data}
        keyExtractor={keyOf}
        renderItem={({ item }) => <>{renderItem(item)}</>}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
      />
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  coverArt,
  round,
  icon,
  onPress,
}: {
  title: string;
  subtitle?: string;
  coverArt?: string;
  round?: boolean;
  icon?: 'person' | 'list' | 'disc' | 'musical-notes';
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.listRow, pressed && { backgroundColor: colors.surface }]}>
      <Cover coverArt={coverArt} size={56} round={round} icon={icon} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={styles.listTitle}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={styles.sub}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  title: { color: colors.text, fontSize: 14, fontWeight: '600', marginTop: spacing.sm },
  sub: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  shelf: { marginTop: spacing.xl },
  shelfTitle: { paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  listTitle: { color: colors.text, fontSize: 16, fontWeight: '500' },
});
