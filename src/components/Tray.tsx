import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { GameState, isUsed } from '../engine';
import { colors } from '../theme';

interface Props {
  game: GameState;
  selectedId: number | null;
  onPress: (id: number) => void;
}

function TrayTile({
  value,
  size,
  selected,
  animateIn,
  onPress,
}: {
  value: number;
  size: number;
  selected: boolean;
  animateIn: boolean;
  onPress: () => void;
}) {
  // A tile coming back from the board settles into its place.
  const enter = useRef(new Animated.Value(animateIn ? 0.8 : 1)).current;
  const lift = useRef(new Animated.Value(selected ? 1 : 0)).current;

  useEffect(() => {
    if (animateIn) Animated.spring(enter, { toValue: 1, friction: 6, tension: 220, useNativeDriver: true }).start();
  }, [animateIn, enter]);

  useEffect(() => {
    Animated.timing(lift, { toValue: selected ? 1 : 0, duration: 140, useNativeDriver: true }).start();
  }, [selected, lift]);

  return (
    <Animated.View
      style={{
        transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }, { scale: enter }],
      }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Tile ${value}`}
        style={({ pressed }) => [
          styles.tile,
          { minWidth: size, height: size, borderRadius: Math.round(size * 0.26) },
          selected && styles.selected,
          pressed && { opacity: 0.8 },
        ]}
      >
        <Text style={[styles.text, { fontSize: Math.round(size * 0.42) }]} allowFontScaling={false}>
          {value}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function Tray({ game, selectedId, onPress }: Props) {
  // Sorted once by value (ties by id) so tiles never jump around as they are used.
  const tiles = [...game.tray].sort((a, b) => a.value - b.value || a.id - b.id);
  const size = tiles.length > 16 ? 40 : tiles.length > 10 ? 44 : 48;

  // Skip the entrance animation for the first render of a level.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  return (
    <View style={styles.tray}>
      {tiles.map((t) =>
        isUsed(game, t.id) ? (
          <View
            key={`slot-${t.id}`}
            style={[styles.slot, { minWidth: size, height: size, borderRadius: Math.round(size * 0.26) }]}
          />
        ) : (
          <TrayTile
            key={`tile-${t.id}`}
            value={t.value}
            size={size}
            selected={selectedId === t.id}
            animateIn={mounted.current}
            onPress={() => onPress(t.id)}
          />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tray: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  tile: {
    paddingHorizontal: 10,
    backgroundColor: colors.tile,
    borderWidth: 1,
    borderColor: colors.tileEdge,
    borderBottomColor: colors.tileBottom,
    borderBottomWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    borderColor: colors.champagne,
    borderBottomColor: colors.champagne,
    backgroundColor: colors.champagneWash,
    shadowColor: colors.champagne,
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  slot: {
    backgroundColor: colors.well,
    borderWidth: 1,
    borderColor: colors.edgeSoft,
  },
  text: { fontWeight: '700', color: colors.ivory, fontVariant: ['tabular-nums'] },
});
