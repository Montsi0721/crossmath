import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme';
import { Icon, IconName } from './Icon';

interface Props {
  icon: IconName;
  label: string;
  onPress: () => void;
  size?: number;
  tint?: string;
}

export function IconButton({ icon, label, onPress, size = 46, tint = colors.gold }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [
        styles.btn,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.46)} color={tint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.edge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.surfaceRaised, transform: [{ scale: 0.95 }] },
});
