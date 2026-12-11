import { LinearGradient } from 'expo-linear-gradient';
import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, gradients } from '../theme';

export type CellVisual =
  | { kind: 'empty' }
  | { kind: 'op'; text: string }
  | { kind: 'given'; text: string }
  | { kind: 'blank'; text: string | null; selected: boolean; locked: boolean };

interface Props {
  size: number;
  visual: CellVisual;
  /** Changes each time this cell is flagged wrong. */
  flashKey: number;
  /** Changes when the board is solved; the tile gives a small staggered pulse. */
  celebrateKey: number;
  celebrateDelay: number;
  onPress?: () => void;
}

const DISPLAY: Record<string, string> = { '-': '−' };

function CellImpl({ size, visual, flashKey, celebrateKey, celebrateDelay, onPress }: Props) {
  const shake = useRef(new Animated.Value(0)).current;
  const wrong = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const bump = useRef(new Animated.Value(0)).current;
  const exit = useRef(new Animated.Value(0)).current;
  const prevText = useRef<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);

  const text = visual.kind === 'blank' ? visual.text : null;

  // Placing: the tile settles in. Removing: it fades and shrinks away.
  useEffect(() => {
    if (visual.kind === 'blank') {
      if (text !== null && prevText.current !== text) {
        pop.setValue(0.82);
        Animated.spring(pop, { toValue: 1, friction: 6, tension: 240, useNativeDriver: true }).start();
      }
      if (text === null && prevText.current !== null) {
        setLeaving(prevText.current);
        exit.setValue(1);
        Animated.timing(exit, { toValue: 0, duration: 170, useNativeDriver: true }).start(() => setLeaving(null));
      }
    }
    prevText.current = text;
  }, [text, visual.kind, pop, exit]);

  // Submitting a wrong board.
  useEffect(() => {
    if (flashKey === 0) return;
    shake.setValue(0);
    wrong.setValue(1);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(shake, { toValue: 1, duration: 55, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -1, duration: 100, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 55, useNativeDriver: true }),
      ]),
      Animated.timing(wrong, { toValue: 0, duration: 1000, useNativeDriver: true }),
    ]).start();
  }, [flashKey, shake, wrong]);

  // Solved: a soft ripple across the board.
  useEffect(() => {
    if (celebrateKey === 0) return;
    bump.setValue(0);
    Animated.sequence([
      Animated.delay(celebrateDelay),
      Animated.timing(bump, { toValue: 1, duration: 170, useNativeDriver: true }),
      Animated.timing(bump, { toValue: 0, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [celebrateKey, celebrateDelay, bump]);

  const box = { width: size, height: size, margin: 2 };
  if (visual.kind === 'empty') return <View style={box} />;

  if (visual.kind === 'op') {
    return (
      <View style={[box, styles.center]}>
        <Text style={[styles.glyph, { fontSize: Math.round(size * 0.5) }]} allowFontScaling={false}>
          {DISPLAY[visual.text] ?? visual.text}
        </Text>
      </View>
    );
  }

  const fontSize = Math.round(size * 0.44);
  const radius = Math.round(size * 0.24);
  const isGiven = visual.kind === 'given';
  const filled = isGiven || visual.text !== null;
  const selected = visual.kind === 'blank' && visual.selected;
  const locked = visual.kind === 'blank' && visual.locked;
  const label = isGiven ? visual.text : visual.text ?? '';
  const fill = isGiven ? gradients.tile : gradients.champagne;

  const scale = Animated.add(pop, bump.interpolate({ inputRange: [0, 1], outputRange: [0, 0.12] }));

  return (
    <Animated.View
      style={[
        box,
        { borderRadius: radius, transform: [{ translateX: Animated.multiply(shake, size * 0.08) }, { scale }] },
        filled ? [styles.raised, { backgroundColor: isGiven ? colors.tile : colors.champagne }] : styles.slot,
        selected && styles.selected,
      ]}
    >
      {filled && (
        <>
          <LinearGradient
            colors={fill}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
          />
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: radius,
                borderWidth: 1,
                borderColor: isGiven ? colors.tileEdge : 'rgba(255,255,255,0.35)',
              },
            ]}
          />
        </>
      )}
      <Pressable
        disabled={!onPress}
        onPress={onPress}
        style={styles.fill}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={visual.kind === 'blank' ? (visual.text ? `Cell ${visual.text}` : 'Empty cell') : label}
      >
        <Text
          style={[styles.number, { fontSize }, !isGiven && { color: colors.onChampagne }]}
          allowFontScaling={false}
        >
          {label}
        </Text>
      </Pressable>

      {locked && <View style={[styles.lockDot, { top: size * 0.12, right: size * 0.12 }]} />}

      {leaving !== null && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.ghost,
            {
              borderRadius: radius,
              backgroundColor: colors.champagne,
              opacity: exit,
              transform: [{ scale: exit.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
            },
          ]}
        >
          <Text style={[styles.number, { fontSize, color: colors.onChampagne }]} allowFontScaling={false}>
            {leaving}
          </Text>
        </Animated.View>
      )}

      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: colors.rose, opacity: wrong }]}
      />
    </Animated.View>
  );
}

export const Cell = memo(CellImpl);

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  glyph: { fontWeight: '500', color: colors.champagne },
  number: { fontWeight: '700', color: colors.ivory, fontVariant: ['tabular-nums'] },
  ghost: { alignItems: 'center', justifyContent: 'center' },

  // Raised tile: soft drop shadow, gradient and rim added as children.
  raised: {
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  // Empty: sunk into the board, dashed champagne outline.
  slot: {
    backgroundColor: colors.well,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.champagneDim,
  },
  selected: {
    borderStyle: 'solid',
    borderWidth: 2,
    borderColor: colors.champagne,
    backgroundColor: colors.champagneWash,
    shadowColor: colors.champagne,
    shadowOpacity: 0.55,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  lockDot: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.onChampagne,
    opacity: 0.55,
  },
});
