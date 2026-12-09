import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GameState, isUsed } from '../engine';
import { colors } from '../theme';

interface Props {
  game: GameState;
  selectedId: number | null;
  onPress: (id: number) => void;
}

export function Tray({ game, selectedId, onPress }: Props) {
  // Sorted once by value (ties by id) so tiles never jump around as they're used.
  const tiles = [...game.tray].sort((a, b) => a.value - b.value || a.id - b.id);
  return (
    <View style={styles.panel}>
      {tiles.map((t) => {
        const used = isUsed(game, t.id);
        const selected = selectedId === t.id;
        if (used) return <View key={t.id} style={[styles.tile, styles.slot]} />;
        return (
          <Pressable
            key={t.id}
            onPress={() => onPress(t.id)}
            accessibilityRole="button"
            accessibilityLabel={`Tile ${t.value}`}
            style={({ pressed }) => [
              styles.tile,
              styles.key,
              selected && styles.selected,
              pressed && { transform: [{ translateY: 1 }] },
            ]}
          >
            <Text style={styles.text} allowFontScaling={false}>
              {t.value}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 14,
    padding: 14,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.edge,
  },
  tile: { minWidth: 48, height: 48, borderRadius: 12 },
  slot: {
    backgroundColor: colors.well,
    borderWidth: 1,
    borderColor: colors.edgeSoft,
  },
  key: {
    paddingHorizontal: 10,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.edge,
    borderBottomWidth: 3,
    borderBottomColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    borderColor: colors.gold,
    borderBottomColor: colors.goldBottom,
    backgroundColor: '#22201A',
    transform: [{ translateY: -3 }],
    shadowColor: colors.gold,
    shadowOpacity: 0.7,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  text: { fontSize: 20, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
});
