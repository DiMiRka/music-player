import { ActionSheetIOS, Alert, Platform } from 'react-native';
import { Song } from '@/api/subsonic';
import { useNav } from '@/lib/nav';
import { addToQueue, playNext } from '@/player/player';
import { getClient } from '@/store/auth';
import { useDownloads } from '@/store/downloads';

type Action = { label: string; run: () => void; destructive?: boolean };

export function showActions(title: string, actions: Action[]) {
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title,
        options: [...actions.map((a) => a.label), 'Отмена'],
        cancelButtonIndex: actions.length,
        destructiveButtonIndex: actions.some((a) => a.destructive)
          ? actions.findIndex((a) => a.destructive)
          : undefined,
        userInterfaceStyle: 'dark',
      },
      (i) => actions[i]?.run(),
    );
  } else {
    Alert.alert(title, undefined, [
      ...actions.map((a) => ({ text: a.label, onPress: a.run, style: a.destructive ? ('destructive' as const) : undefined })),
      { text: 'Отмена', style: 'cancel' as const },
    ]);
  }
}

export function useSongMenu() {
  const nav = useNav();
  return (song: Song) => {
    const { items, download, remove } = useDownloads.getState();
    const downloaded = !!items[song.id];
    const actions: Action[] = [
      { label: 'Играть следующим', run: () => playNext([song]) },
      { label: 'Добавить в очередь', run: () => addToQueue([song]) },
      song.starred
        ? { label: 'Убрать из избранного', run: () => getClient().unstar(song.id).then(() => (song.starred = undefined)) }
        : {
            label: 'В избранное',
            run: () => getClient().star(song.id).then(() => (song.starred = new Date().toISOString())),
          },
      downloaded
        ? { label: 'Удалить загрузку', run: () => remove(song.id), destructive: true }
        : { label: 'Скачать', run: () => download(song).catch((e) => Alert.alert('Ошибка загрузки', String(e))) },
    ];
    if (song.albumId) actions.push({ label: 'Перейти к альбому', run: () => nav.openAlbum(song.albumId) });
    if (song.artistId) actions.push({ label: 'Перейти к исполнителю', run: () => nav.openArtist(song.artistId) });
    showActions(song.title, actions);
  };
}
