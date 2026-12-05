import { useMemo } from 'react';
import { Text } from 'react-native';
import { Collection } from '@/components/Collection';
import { useDownloads } from '@/store/downloads';
import { font } from '@/theme';

export default function DownloadsScreen() {
  const items = useDownloads((s) => s.items);
  const { songs, bytes } = useMemo(() => {
    const list = Object.values(items).sort((a, b) => b.addedAt - a.addedAt);
    return { songs: list.map((i) => i.song), bytes: list.reduce((sum, i) => sum + i.size, 0) };
  }, [items]);

  return (
    <Collection
      title="Скачанное"
      icon="arrow-down"
      songs={songs}
      subtitle={<Text style={font.caption}>Доступно без интернета · {(bytes / 1024 / 1024).toFixed(0)} МБ</Text>}
    />
  );
}
