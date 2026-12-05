import { Text } from 'react-native';
import { AlbumCard, Shelf } from '@/components/Cards';
import { Collection } from '@/components/Collection';
import { ErrorState, Loading } from '@/components/States';
import { useNav } from '@/lib/nav';
import { useAsync } from '@/lib/useAsync';
import { useClient } from '@/store/auth';
import { font } from '@/theme';

export default function FavoritesScreen() {
  const client = useClient();
  const nav = useNav();
  const { data, error, loading, refresh, refreshing } = useAsync(() => client.getStarred(), [client]);

  if (loading) return <Loading />;
  if (error || !data) return <ErrorState error={error ?? new Error('Нет данных')} onRetry={refresh} />;

  return (
    <Collection
      title="Избранное"
      icon="heart"
      songs={data.song}
      refreshing={refreshing}
      onRefresh={refresh}
      subtitle={<Text style={font.caption}>Треки, которые ты отметил ♥</Text>}
      footer={
        <Shelf
          title="Любимые альбомы"
          data={data.album}
          keyOf={(a) => a.id}
          renderItem={(a) => <AlbumCard album={a} onPress={() => nav.openAlbum(a.id)} />}
        />
      }
    />
  );
}
