import { useLocalSearchParams } from 'expo-router';
import { Collection } from '@/components/Collection';
import { ErrorState, Loading } from '@/components/States';
import { useAsync } from '@/lib/useAsync';
import { useClient } from '@/store/auth';
import { font } from '@/theme';
import { Text } from 'react-native';

export default function PlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const client = useClient();
  const { data, error, loading, refresh, refreshing } = useAsync(() => client.getPlaylist(id), [client, id]);

  if (loading) return <Loading />;
  if (error || !data) return <ErrorState error={error ?? new Error('Плейлист не найден')} onRetry={refresh} />;

  return (
    <Collection
      title={data.name}
      coverArt={data.coverArt}
      icon="list"
      songs={data.entry ?? []}
      refreshing={refreshing}
      onRefresh={refresh}
      subtitle={data.owner ? <Text style={font.caption}>Плейлист · {data.owner}</Text> : null}
    />
  );
}
