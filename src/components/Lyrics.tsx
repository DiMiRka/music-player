import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text } from 'react-native';
import { activeLineIndex, introCountdown, Lyrics as LyricsData } from '@/lib/lyrics';
import { colors, spacing } from '@/theme';

type Props = { lyrics: LyricsData; position: number; playing: boolean; onSeek: (seconds: number) => void };

const TICK_MS = 100;
const LEAD_MS = 150;
const MAX_EXTRAPOLATE_MS = 1000;
const RESUME_AUTOSCROLL_MS = 3000;

/** Status updates arrive every 500 ms; extrapolate between them so the highlight is not late. */
type Progress = { active: number; countdown: number | null };

function useLyricsProgress(lyrics: LyricsData, position: number, playing: boolean) {
  const anchor = useRef({ position, at: Date.now() });
  if (anchor.current.position !== position) anchor.current = { position, at: Date.now() };

  const compute = (): Progress => {
    if (!lyrics.synced) return { active: -1, countdown: null };
    const { position: p, at } = anchor.current;
    const elapsed = playing ? Math.min(Date.now() - at, MAX_EXTRAPOLATE_MS) : 0;
    const ms = p * 1000 + elapsed + LEAD_MS;
    return { active: activeLineIndex(lyrics.lines, ms), countdown: introCountdown(lyrics.lines, ms) };
  };

  const [progress, setProgress] = useState(compute);
  const update = () => {
    const next = compute();
    setProgress((prev) => (prev.active === next.active && prev.countdown === next.countdown ? prev : next));
  };

  useEffect(() => {
    update();
    if (!playing) return;
    const timer = setInterval(update, TICK_MS);
    return () => clearInterval(timer);
  }, [playing, position, lyrics]);

  const jumpTo = (index: number) => {
    anchor.current = { position: (lyrics.lines[index].start ?? 0) / 1000, at: Date.now() };
    update();
  };

  return [progress, jumpTo] as const;
}

export function Lyrics({ lyrics, position, playing, onSeek }: Props) {
  const [{ active, countdown }, jumpTo] = useLyricsProgress(lyrics, position, playing);
  const [height, setHeight] = useState(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<number[]>([]);
  const view = useRef({ active, height, userScrolling: false });
  view.current.active = active;
  view.current.height = height;
  const resumeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const scrollToActive = () => {
    const { active: i, height: h, userScrolling } = view.current;
    const y = offsets.current[i];
    if (userScrolling || i < 0 || y === undefined) return;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - h * 0.3), animated: true });
  };

  useEffect(scrollToActive, [active, height]);
  useEffect(() => () => clearTimeout(resumeTimer.current), []);

  const onDragStart = () => {
    clearTimeout(resumeTimer.current);
    view.current.userScrolling = true;
  };

  const onDragEnd = () => {
    if (!view.current.userScrolling) return;
    clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => {
      view.current.userScrolling = false;
      scrollToActive();
    }, RESUME_AUTOSCROLL_MS);
  };

  const seekToLine = (index: number) => {
    const start = lyrics.lines[index].start;
    if (start === undefined) return;
    clearTimeout(resumeTimer.current);
    view.current.userScrolling = false;
    jumpTo(index);
    onSeek(start / 1000);
  };

  return (
    <ScrollView
      ref={scrollRef}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      contentContainerStyle={{ paddingTop: spacing.lg, paddingBottom: height * 0.6 }}
      showsVerticalScrollIndicator={false}
      onScrollBeginDrag={onDragStart}
      onScrollEndDrag={onDragEnd}
      onMomentumScrollEnd={onDragEnd}
      scrollEventThrottle={16}
    >
      {!lyrics.synced ? <Text style={styles.note}>Текст без синхронизации</Text> : null}
      {lyrics.lines.map((line, i) => (
        <Pressable
          key={i}
          disabled={!lyrics.synced}
          onPress={() => seekToLine(i)}
          onLayout={(e) => {
            offsets.current[i] = e.nativeEvent.layout.y;
          }}
        >
          <Text
            style={[
              styles.line,
              !lyrics.synced ? styles.plain : i === active ? styles.active : i < active ? styles.past : styles.future,
            ]}
          >
            {!line.pause ? line.text : i === 0 && countdown !== null ? countdown : '•  •  •'}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  note: { color: colors.textSecondary, fontSize: 13, marginBottom: spacing.md },
  line: { fontSize: 26, lineHeight: 34, fontWeight: '800', paddingVertical: 8 },
  active: { color: colors.text },
  past: { color: 'rgba(255,255,255,0.3)' },
  future: { color: 'rgba(255,255,255,0.5)' },
  plain: { color: 'rgba(255,255,255,0.85)', fontSize: 22, lineHeight: 30 },
});
