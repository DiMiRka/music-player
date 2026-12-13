import { Ionicons } from '@expo/vector-icons';
import { useAudioPlaylistStatus } from 'expo-audio';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cover } from '@/components/Cover';
import { Lyrics } from '@/components/Lyrics';
import { SeekBar } from '@/components/SeekBar';
import { showActions } from '@/components/songMenu';
import {
  currentSong,
  getPlaylist,
  next,
  previous,
  seekTo,
  togglePlay,
  toggleRepeat,
  toggleRepeatOne,
  toggleShuffle,
  usePlayer,
} from '@/player/player';
import { toggleLyricsMode, useLyrics, useLyricsMode } from '@/player/lyrics';
import { getClient, useAuth } from '@/store/auth';
import { useDownloads } from '@/store/downloads';
import { colors, spacing } from '@/theme';

export default function PlayerScreen() {
  const song = usePlayer(currentSong);
  useEffect(() => {
    if (!song) router.back();
  }, [song]);
  if (!song) return null;
  return <Player />;
}

function Player() {
  const song = usePlayer(currentSong)!;
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const status = useAudioPlaylistStatus(getPlaylist());
  const lyrics = useLyrics(song.id);
  const lyricsVisible = useLyricsMode((s) => s.visible);
  const showLyrics = lyricsVisible && !!lyrics;
  const client = useAuth((s) => s.client);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [starredIds, setStarredIds] = useState<Record<string, boolean>>({});
  const starred = starredIds[song.id] ?? !!song.starred;
  const coverSize = width - spacing.xl * 2;

  const toggleStar = async () => {
    setStarredIds((s) => ({ ...s, [song.id]: !starred }));
    try {
      await (starred ? getClient().unstar(song.id) : getClient().star(song.id));
      song.starred = starred ? undefined : new Date().toISOString();
    } catch {
      setStarredIds((s) => ({ ...s, [song.id]: starred }));
    }
  };

  const goTo = (path: string) => {
    router.back();
    setTimeout(() => router.push(path as never), 300);
  };

  const openMenu = () => {
    const downloads = useDownloads.getState();
    showActions(song.title, [
      downloads.items[song.id]
        ? { label: 'Удалить загрузку', destructive: true, run: () => downloads.remove(song.id) }
        : { label: 'Скачать', run: () => downloads.download(song).catch(() => {}) },
      ...(song.albumId ? [{ label: 'Перейти к альбому', run: () => goTo(`/home/album/${song.albumId}`) }] : []),
      ...(song.artistId ? [{ label: 'Перейти к исполнителю', run: () => goTo(`/home/artist/${song.artistId}`) }] : []),
    ]);
  };

  const bg = client?.coverArtUrl(song.coverArt, 150);

  return (
    <View style={[styles.root, { paddingTop: insets.top || spacing.lg, paddingBottom: insets.bottom + spacing.lg }]}>
      {bg ? (
        <Image
          source={{ uri: bg, cacheKey: `cover-${song.coverArt}-150` }}
          style={StyleSheet.absoluteFill}
          blurRadius={60}
          cachePolicy="disk"
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,10,12,0.62)' }]} />

      <View style={styles.topBar}>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <Ionicons name="chevron-down" size={30} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.topLabel}>Сейчас играет</Text>
          <Text numberOfLines={1} style={styles.topAlbum}>
            {song.album}
          </Text>
        </View>
        <Pressable hitSlop={12} onPress={openMenu}>
          <Ionicons name="ellipsis-horizontal" size={26} color={colors.text} />
        </Pressable>
      </View>

      {showLyrics && lyrics ? (
        <View style={styles.lyricsWrap}>
          <Lyrics
            key={song.id}
            lyrics={lyrics}
            position={status.currentTime}
            playing={status.playing}
            onSeek={seekTo}
          />
        </View>
      ) : (
        <View style={styles.coverWrap}>
          <Cover coverArt={song.coverArt} size={coverSize} />
        </View>
      )}

      <View style={styles.titleRow}>
        {showLyrics ? <Cover coverArt={song.coverArt} size={52} /> : null}
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={styles.title}>
            {song.title}
          </Text>
          <Pressable onPress={() => song.artistId && goTo(`/home/artist/${song.artistId}`)}>
            <Text numberOfLines={1} style={styles.artist}>
              {song.artist}
            </Text>
          </Pressable>
        </View>
        <Pressable hitSlop={10} onPress={toggleStar}>
          <Ionicons name={starred ? 'heart' : 'heart-outline'} size={30} color={starred ? colors.accent : colors.text} />
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: spacing.xl }}>
        <SeekBar position={status.currentTime} duration={status.duration || song.duration || 0} onSeek={seekTo} />
      </View>

      <View style={styles.controls}>
        <Pressable hitSlop={10} onPress={toggleShuffle}>
          <Ionicons name="shuffle" size={26} color={shuffle ? colors.accent : colors.text} />
        </Pressable>
        <Pressable hitSlop={10} onPress={previous}>
          <Ionicons name="play-skip-back" size={36} color={colors.text} />
        </Pressable>
        <Pressable onPress={togglePlay} style={styles.playBtn}>
          <Ionicons
            name={status.playing ? 'pause' : 'play'}
            size={38}
            color={colors.bg}
            style={!status.playing && { marginLeft: 4 }}
          />
        </Pressable>
        <Pressable hitSlop={10} onPress={next}>
          <Ionicons name="play-skip-forward" size={36} color={colors.text} />
        </Pressable>
        <Pressable hitSlop={10} onPress={toggleRepeat} onLongPress={toggleRepeatOne}>
          <View>
            <Ionicons name="repeat" size={26} color={repeat === 'none' ? colors.text : colors.accent} />
            {repeat === 'single' ? <Text style={styles.repeatOne}>1</Text> : null}
          </View>
        </Pressable>
      </View>

      <View style={styles.bottomRow}>
        <Pressable hitSlop={12} onPress={toggleLyricsMode} disabled={!lyrics}>
          <View style={[styles.lyricsBtn, showLyrics && styles.lyricsBtnOn, !lyrics && { opacity: 0.35 }]}>
            <Text style={[styles.lyricsBtnText, showLyrics && { color: colors.bg }]}>Т</Text>
          </View>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          {status.isBuffering ? <Text style={styles.buffering}>Загрузка…</Text> : null}
        </View>
        <Pressable hitSlop={12} onPress={() => router.push('/queue')}>
          <Ionicons name="list" size={26} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, justifyContent: 'space-between' },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, gap: spacing.md },
  topLabel: { color: colors.textSecondary, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 },
  topAlbum: { color: colors.text, fontSize: 14, fontWeight: '600' },
  coverWrap: {
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xl, gap: spacing.md },
  title: { color: colors.text, fontSize: 24, fontWeight: '800' },
  artist: { color: colors.textSecondary, fontSize: 17, marginTop: 2 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
  },
  playBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatOne: {
    position: 'absolute',
    right: -6,
    top: -6,
    color: colors.accent,
    fontSize: 11,
    fontWeight: '800',
  },
  lyricsWrap: { flex: 1, paddingHorizontal: spacing.xl, marginVertical: spacing.md },
  lyricsBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lyricsBtnOn: { backgroundColor: colors.text },
  lyricsBtnText: { color: colors.text, fontSize: 15, fontWeight: '800' },
  bottomRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xl },
  buffering: { color: colors.textSecondary, fontSize: 13 },
});
