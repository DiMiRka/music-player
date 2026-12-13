import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Pressable, SectionList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Album, Artist, SearchResult, Song } from '@/api/subsonic';
import { musicGrabber, MusicGrabberTrack } from '@/api/music-grabber'; // <-- Импорт нового клиента
import { ListRow } from '@/components/Cards';
import { SongRow } from '@/components/SongRow';
import { SwipeToDelete } from '@/components/SwipeToDelete';
import { Empty } from '@/components/States';
import { useNav } from '@/lib/nav';
import { currentSong, playSongs, usePlayer } from '@/player/player';
import { useClient } from '@/store/auth';
import { useSearchHistory } from '@/store/searchHistory';
import { colors, CONTENT_BOTTOM_PADDING, font, radius, spacing } from '@/theme';

type Row = { kind: 'artist'; item: Artist } | { kind: 'album'; item: Album } | { kind: 'song'; item: Song; songs: Song[] };
type SearchMode = 'local' | 'web';

export default function SearchScreen() {
  const client = useClient();
  const insets = useSafeAreaInsets();
  const nav = useNav();
  const currentId = usePlayer((s) => currentSong(s)?.id);

  const history = useSearchHistory((s) => s.entries);
  const addToHistory = useSearchHistory((s) => s.add);
  const removeFromHistory = useSearchHistory((s) => s.remove);

  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('local');

  // Стейты для локального поиска
  const [result, setResult] = useState<SearchResult | null>(null);

  // Стейты для поиска в сети
  const [webResults, setWebResults] = useState<MusicGrabberTrack[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);

  // Эффект поиска (работает и для локального, и для веб-поиска)
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResult(null);
      setWebResults([]);
      return;
    }

    let cancelled = false;
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        if (mode === 'local') {
          const r = await client.search(q, 20);
          if (!cancelled) setResult(r);
        } else {
          const r = await musicGrabber.search(q, 15);
          if (!cancelled) setWebResults(r);
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          if (mode === 'local') setResult({ artist: [], album: [], song: [] });
          else setWebResults([]);
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 500); // Увеличил задержку до 500мс для веб-поиска, чтобы не спамить API

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, client, mode]);

  // Обработчик скачивания внешнего трека на сервер
  const handleDownload = async (track: MusicGrabberTrack) => {
    setDownloadingId(track.video_id);
    try {
      await musicGrabber.downloadTrack(track);
      Alert.alert('Успех', `Трек "${track.title}" добавлен в очередь на скачивание.\nОн появится в медиатеке через минуту.`);
    } catch (e) {
      Alert.alert('Ошибка', 'Не удалось запустить скачивание. Проверьте настройки сервера.');
    } finally {
      setDownloadingId(null);
    }
  };

  const showHistory = !query.trim();
  const historyRows = history.map((e): Row => (e.kind === 'song' ? { ...e, songs: [e.item] } : e));

  // Формирование секций для локального поиска
  const sections = showHistory
    ? [{ title: 'История поиска', data: historyRows }].filter((s) => s.data.length)
    : result
      ? [
          { title: 'Исполнители', data: result.artist.slice(0, 5).map((item): Row => ({ kind: 'artist', item })) },
          { title: 'Альбомы', data: result.album.slice(0, 8).map((item): Row => ({ kind: 'album', item })) },
          { title: 'Треки', data: result.song.map((item): Row => ({ kind: 'song', item, songs: result.song })) },
        ].filter((s) => s.data.length)
      : [];

  const renderRow = (row: Row) => {
    if (row.kind === 'artist') {
      return (
        <ListRow
          title={row.item.name}
          subtitle="Исполнитель"
          coverArt={row.item.coverArt}
          round
          icon="person"
          onPress={() => {
            addToHistory({ kind: 'artist', item: row.item });
            nav.openArtist(row.item.id);
          }}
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
          onPress={() => {
            addToHistory({ kind: 'album', item: row.item });
            nav.openAlbum(row.item.id);
          }}
        />
      );
    }
    return (
      <SongRow
        song={row.item}
        active={row.item.id === currentId}
        onPress={() => {
          addToHistory({ kind: 'song', item: row.item });
          playSongs(row.songs, row.songs.indexOf(row.item));
        }}
      />
    );
  };

  const confirmClearHistory = () =>
    Alert.alert('Очистить историю поиска?', undefined, [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Очистить', style: 'destructive', onPress: () => useSearchHistory.getState().clear() },
    ]);

  return (
    <View style={{ flex: 1, paddingTop: insets.top + spacing.md }}>
      <Text style={[font.h1, { paddingHorizontal: spacing.lg }]}>Поиск</Text>

      {/* Переключатель режимов поиска */}
      <View style={styles.modeToggleContainer}>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'local' && styles.modeBtnActive]}
          onPress={() => setMode('local')}
        >
          <Text style={[styles.modeText, mode === 'local' && styles.modeTextActive]}>Медиатека</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'web' && styles.modeBtnActive]}
          onPress={() => setMode('web')}
        >
          <Text style={[styles.modeText, mode === 'web' && styles.modeTextActive]}>Поиск в сети</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search" size={20} color={colors.textSecondary} />
        <TextInput
          style={styles.input}
          placeholder={mode === 'local' ? 'В моей медиатеке...' : 'Найти и скачать трек...'}
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        {busy ? <ActivityIndicator color={colors.textSecondary} /> : null}
      </View>

      {/* Рендер результатов в зависимости от режима */}
      {mode === 'local' ? (
        <SectionList
          sections={sections}
          keyExtractor={(row) => `${row.kind}-${row.item.id}`}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{ paddingBottom: CONTENT_BOTTOM_PADDING }}
          renderSectionHeader={({ section }) => <Text style={[font.h3, styles.section]}>{section.title}</Text>}
          renderItem={({ item: row }) => {
            const content = renderRow(row);
            return showHistory ? (
              <SwipeToDelete onDelete={() => removeFromHistory(row)}>{content}</SwipeToDelete>
            ) : (
              content
            );
          }}
          ListFooterComponent={
            showHistory && history.length ? (
              <Pressable onPress={confirmClearHistory} style={styles.clearBtn}>
                <Text style={styles.clearText}>Очистить историю</Text>
              </Pressable>
            ) : undefined
          }
          ListEmptyComponent={
            query.trim() && !busy ? <Empty text="Ничего не найдено" /> : <Empty text="Что хочешь послушать?" />
          }
        />
      ) : (
        <FlatList
          data={webResults}
          keyExtractor={(item) => `${item.source}-${item.video_id}`}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: CONTENT_BOTTOM_PADDING }}
          ListHeaderComponent={webResults.length > 0 ? <Text style={[font.h3, styles.section]}>Найдено в сети</Text> : undefined}
          renderItem={({ item }) => (
            <View style={styles.webRow}>
              <Image source={{ uri: item.thumbnail }} style={styles.webCover} />
              <View style={styles.webInfo}>
                <Text numberOfLines={1} style={styles.webTitle}>{item.title}</Text>
                <Text numberOfLines={1} style={styles.webSubtitle}>
                  {item.channel} • {item.duration} • {item.source.toUpperCase()}
                </Text>
                <Text style={styles.webQuality}>{item.quality}</Text>
              </View>
              <TouchableOpacity
                style={styles.downloadBtn}
                onPress={() => handleDownload(item)}
                disabled={downloadingId === item.video_id}
              >
                {downloadingId === item.video_id ? (
                  <ActivityIndicator size="small" color={colors.text} />
                ) : (
                  <Ionicons name="cloud-download-outline" size={24} color={colors.accent} />
                )}
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={
            query.trim() && !busy ? <Empty text="В сети ничего не найдено" /> : <Empty text="Введите название трека для скачивания" />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 12 },
  section: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  clearBtn: {
    alignSelf: 'center',
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.round,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearText: { color: colors.textSecondary, fontSize: 14, fontWeight: '600' },

  // Стили для переключателя
  modeToggleContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  modeBtnActive: {
  backgroundColor: colors.surfaceHigh,
  },
  modeText: {
    color: colors.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
  modeTextActive: {
    color: colors.text,
  },

  // Стили для карточек веб-поиска
  webRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  webCover: {
    width: 50,
    height: 50,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  webInfo: {
    flex: 1,
    marginLeft: spacing.md,
    justifyContent: 'center',
  },
  webTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  webSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: 2,
  },
  webQuality: {
    color: colors.textMuted,
    fontSize: 11,
  },
  downloadBtn: {
    padding: spacing.sm,
    marginLeft: spacing.sm,
  },
});

