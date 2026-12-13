import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useRef } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/theme';

const DELETE_RATIO = 0.35;
const DELETE_VELOCITY = 1.2;

/** Swipe the row to the left to delete it. */
export function SwipeToDelete({ children, onDelete }: { children: ReactNode; onDelete: () => void }) {
  const x = useRef(new Animated.Value(0)).current;
  const width = useRef(1);
  const onDeleteRef = useRef(onDelete);
  onDeleteRef.current = onDelete;

  const springBack = () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => g.dx < -12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => x.setValue(Math.min(0, g.dx)),
      onPanResponderRelease: (_, g) => {
        if (-g.dx > width.current * DELETE_RATIO || g.vx < -DELETE_VELOCITY) {
          Animated.timing(x, { toValue: -width.current, duration: 180, useNativeDriver: true }).start(() =>
            onDeleteRef.current(),
          );
        } else {
          springBack();
        }
      },
      onPanResponderTerminate: springBack,
    }),
  ).current;

  return (
    <View onLayout={(e) => (width.current = e.nativeEvent.layout.width)}>
      <View style={styles.behind}>
        <Ionicons name="trash-outline" size={22} color="#fff" />
        <Text style={styles.label}>Удалить</Text>
      </View>
      <Animated.View style={[styles.front, { transform: [{ translateX: x }] }]} {...responder.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  behind: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.danger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  label: { color: '#fff', fontSize: 15, fontWeight: '700' },
  front: { backgroundColor: colors.bg },
});
