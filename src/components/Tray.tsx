import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { GameState, isUsed } from '../engine';
import { colors, gradients } from '../theme';
import { Panel } from './Panel';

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
  const radius = Math.round(size * 0.26);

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
          { minWidth: size, height: size, borderRadius: radius },
          selected && styles.selected,
          pressed && { opacity: 0.85 },
        ]}
      >
        <LinearGradient
          colors={gradients.tile}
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
              borderWidth: selected ? 1.5 : 1,
              borderColor: selected ? colors.champagne : colors.tileEdge,
            },
          ]}
        />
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
  const size = tiles.length > 16 ? 42 : tiles.length > 10 ? 46 : 50;

  // Skip the entrance animation for the first render of a level.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  return (
    <Panel radius={28} style={styles.panel}>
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
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    padding: 18,
    marginHorizontal: 14,
  },
  tile: {
    paddingHorizontal: 12,
    backgroundColor: colors.tile,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  selected: {
    shadowColor: colors.champagne,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
  },
  slot: {
    backgroundColor: colors.well,
    borderWidth: 1,
    borderColor: colors.edgeSoft,
  },
  text: { fontWeight: '700', color: colors.ivory, fontVariant: ['tabular-nums'] },
});
