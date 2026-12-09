import { LinearGradient } from 'expo-linear-gradient';
import React, { memo, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

export type CellVisual =
  | { kind: 'empty' }
  | { kind: 'op'; text: string }
  | { kind: 'given'; text: string }
  | { kind: 'blank'; text: string | null; selected: boolean; locked: boolean };

interface Props {
  size: number;
  visual: CellVisual;
  /** Changes each time this cell is flagged wrong, to trigger the shake. */
  flashKey: number;
  onPress?: () => void;
}

const GOLD = [colors.goldTop, colors.gold, colors.goldBottom] as const;
const IVORY = [colors.ivoryTop, colors.ivory, colors.ivoryBottom] as const;

function CellImpl({ size, visual, flashKey, onPress }: Props) {
  const shake = useRef(new Animated.Value(0)).current;
  const wrong = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const prevText = useRef<string | null>(null);

  const text = visual.kind === 'blank' ? visual.text : null;
  useEffect(() => {
    if (visual.kind === 'blank' && text !== null && prevText.current === null) {
      pop.setValue(0.7);
      Animated.spring(pop, { toValue: 1, friction: 6, tension: 220, useNativeDriver: true }).start();
    }
    prevText.current = text;
  }, [text, visual.kind, pop]);

  useEffect(() => {
    if (flashKey === 0) return;
    shake.setValue(0);
    wrong.setValue(1);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(shake, { toValue: 1, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -1, duration: 90, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]),
      Animated.timing(wrong, { toValue: 0, duration: 900, useNativeDriver: true }),
    ]).start();
  }, [flashKey, shake, wrong]);

  const box = { width: size, height: size, margin: 1.5 };
  if (visual.kind === 'empty') return <Animated.View style={box} />;

  if (visual.kind === 'op') {
    const isEquals = visual.text === '=';
    return (
      <Animated.View style={[box, styles.center]}>
        <Text
          style={[
            styles.glyph,
            { fontSize: Math.round(size * (isEquals ? 0.5 : 0.58)), color: isEquals ? colors.inkFaint : colors.gold },
          ]}
          allowFontScaling={false}
        >
          {visual.text}
        </Text>
      </Animated.View>
    );
  }

  const fontSize = Math.round(size * 0.46);
  const radius = Math.round(size * 0.18);
  const label = visual.kind === 'given' ? visual.text : visual.text ?? '';
  const filled = visual.kind === 'given' || visual.text !== null;
  const gradient = visual.kind === 'given' ? GOLD : IVORY;
  const selected = visual.kind === 'blank' && visual.selected;
  const locked = visual.kind === 'blank' && visual.locked;

  return (
    <Animated.View
      style={[
        box,
        { borderRadius: radius, transform: [{ translateX: Animated.multiply(shake, size * 0.08) }, { scale: pop }] },
        filled ? styles.raised : styles.well,
        selected && styles.selected,
        locked && styles.locked,
      ]}
    >
      {filled && (
        <LinearGradient
          colors={gradient}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
      )}
      <Pressable
        disabled={!onPress}
        onPress={onPress}
        style={styles.fill}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={visual.kind === 'blank' ? (visual.text ? `Cell ${visual.text}` : 'Empty cell') : label}
      >
        <Text style={[styles.number, { fontSize }]} allowFontScaling={false}>
          {label}
        </Text>
      </Pressable>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: colors.crimson, opacity: wrong }]}
      />
    </Animated.View>
  );
}

export const Cell = memo(CellImpl);

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  glyph: { fontWeight: '600' },
  number: { fontWeight: '800', color: colors.onGold, fontVariant: ['tabular-nums'] },
  raised: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderBottomColor: 'rgba(0,0,0,0.35)',
    borderBottomWidth: 2,
  },
  well: {
    backgroundColor: colors.well,
    borderWidth: 1,
    borderColor: colors.edge,
  },
  selected: {
    borderColor: colors.gold,
    borderWidth: 2,
    shadowColor: colors.gold,
    shadowOpacity: 0.9,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  locked: { borderColor: colors.gold, borderWidth: 2 },
});
