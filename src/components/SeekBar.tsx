import { useRef, useState } from 'react';
import { LayoutChangeEvent, PanResponder, StyleSheet, Text, View } from 'react-native';
import { formatDuration } from '@/lib/queue';
import { colors } from '@/theme';

type Props = { position: number; duration: number; onSeek: (seconds: number) => void };

export function SeekBar({ position, duration, onSeek }: Props) {
  const [width, setWidth] = useState(1);
  const [dragRatio, setDragRatio] = useState<number | null>(null);
  const state = useRef({ width: 1, duration: 0, onSeek });
  state.current = { width, duration, onSeek };

  const ratioAt = (x: number) => Math.min(Math.max(x / state.current.width, 0), 1);

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => setDragRatio(ratioAt(e.nativeEvent.locationX)),
      onPanResponderMove: (e) => setDragRatio(ratioAt(e.nativeEvent.locationX)),
      onPanResponderRelease: (e) => {
        const r = ratioAt(e.nativeEvent.locationX);
        state.current.onSeek(r * state.current.duration);
        setDragRatio(null);
      },
      onPanResponderTerminate: () => setDragRatio(null),
    }),
  ).current;

  const ratio = dragRatio ?? (duration > 0 ? Math.min(position / duration, 1) : 0);
  const shown = dragRatio !== null ? dragRatio * duration : position;

  return (
    <View>
      <View
        style={styles.hit}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width || 1)}
        {...responder.panHandlers}
      >
        <View style={styles.track} pointerEvents="none">
          <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
        </View>
        <View
          pointerEvents="none"
          style={[styles.thumb, { left: ratio * width - 7 }, dragRatio !== null && styles.thumbActive]}
        />
      </View>
      <View style={styles.times}>
        <Text style={styles.time}>{formatDuration(shown)}</Text>
        <Text style={styles.time}>-{formatDuration(Math.max(duration - shown, 0))}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hit: { height: 28, justifyContent: 'center' },
  track: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
  fill: { height: 4, backgroundColor: colors.text },
  thumb: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: colors.text, top: 7 },
  thumbActive: { transform: [{ scale: 1.3 }] },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: colors.textSecondary, fontSize: 12, fontVariant: ['tabular-nums'] },
});
