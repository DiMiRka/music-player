import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cover } from '@/components/Cover';
import { removeFromQueue, skipTo, usePlayer } from '@/player/player';
import { colors, font, spacing } from '@/theme';

export default function QueueScreen() {
  const queue = usePlayer((s) => s.queue);
  const currentIndex = usePlayer((s) => s.currentIndex);
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: spacing.lg }}>
      <View style={styles.header}>
        <Text style={font.h2}>Очередь</Text>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>Готово</Text>
        </Pressable>
      </View>
      <FlatList
        data={queue}
        keyExtractor={(e) => e.key}
        initialScrollIndex={currentIndex > 2 ? currentIndex - 2 : 0}
        getItemLayout={(_, index) => ({ length: 64, offset: 64 * index, index })}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }}
        renderItem={({ item, index }) => {
          const active = index === currentIndex;
          const played = index < currentIndex;
          return (
            <Pressable
              onPress={() => skipTo(index)}
              style={[styles.row, active && { backgroundColor: colors.surface }, played && { opacity: 0.45 }]}
            >
              <Cover coverArt={item.song.coverArt} size={44} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[styles.title, active && { color: colors.accent }]}>
                  {item.song.title}
                </Text>
                <Text numberOfLines={1} style={styles.artist}>
                  {item.song.artist}
                </Text>
              </View>
              {active ? (
                <Ionicons name="volume-high" size={20} color={colors.accent} />
              ) : (
                <Pressable hitSlop={10} onPress={() => removeFromQueue(index)}>
                  <Ionicons name="close" size={22} color={colors.textMuted} />
                </Pressable>
              )}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  row: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  title: { color: colors.text, fontSize: 15, fontWeight: '500' },
  artist: { color: colors.textSecondary, fontSize: 13 },
});
