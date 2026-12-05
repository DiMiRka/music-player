import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useAuth } from '@/store/auth';
import { colors, radius } from '@/theme';

type Props = {
  coverArt?: string;
  size: number;
  round?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: keyof typeof Ionicons.glyphMap;
};

export function Cover({ coverArt, size, round, style, icon = 'musical-notes' }: Props) {
  const client = useAuth((s) => s.client);
  const pixel = size <= 64 ? 150 : size <= 200 ? 400 : 800;
  const uri = client?.coverArtUrl(coverArt, pixel);
  const shape = { width: size, height: size, borderRadius: round ? size / 2 : size > 100 ? radius.md : radius.sm };

  return (
    <View style={[styles.box, shape, style]}>
      <Ionicons name={icon} size={size * 0.38} color={colors.textMuted} />
      {uri ? (
        <Image
          source={{ uri, cacheKey: `cover-${coverArt}-${pixel}` }}
          style={[StyleSheet.absoluteFill, { borderRadius: shape.borderRadius }]}
          cachePolicy="disk"
          transition={150}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surfaceHigh,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
