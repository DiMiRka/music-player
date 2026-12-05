import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Collection } from '@/components/Collection';
import { ErrorState, Loading } from '@/components/States';
import { useNav } from '@/lib/nav';
import { useAsync } from '@/lib/useAsync';
import { useClient } from '@/store/auth';
import { colors } from '@/theme';

export default function AlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const client = useClient();
  const nav = useNav();
  const { data: album, error, loading, refresh, refreshing } = useAsync(() => client.getAlbum(id), [client, id]);
  const [starred, setStarred] = useState<boolean | null>(null);

  if (loading) return <Loading />;
  if (error || !album) return <ErrorState error={error ?? new Error('Альбом не найден')} onRetry={refresh} />;

  const isStarred = starred ?? !!album.starred;
  const toggleStar = async () => {
    setStarred(!isStarred);
    try {
      await (isStarred ? client.unstar(album.id) : client.star(album.id));
    } catch {
      setStarred(isStarred);
    }
  };

  return (
    <Collection
      title={album.name}
      coverArt={album.coverArt}
      songs={album.song ?? []}
      showTrackNumbers
      refreshing={refreshing}
      onRefresh={refresh}
      subtitle={
        <Pressable onPress={() => nav.openArtist(album.artistId)}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
            {album.artist}
            {album.year ? <Text style={{ color: colors.textSecondary, fontWeight: '400' }}> · {album.year}</Text> : null}
          </Text>
        </Pressable>
      }
      headerActions={
        <Pressable hitSlop={8} onPress={toggleStar}>
          <Ionicons
            name={isStarred ? 'heart' : 'heart-outline'}
            size={28}
            color={isStarred ? colors.accent : colors.textSecondary}
          />
        </Pressable>
      }
    />
  );
}
