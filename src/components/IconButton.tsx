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

/** Quiet round button: no fill at rest, a soft wash when pressed. */
export function IconButton({ icon, label, onPress, size = 42, tint = colors.ivorySoft }: Props) {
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
      <Icon name={icon} size={Math.round(size * 0.5)} color={tint} strokeWidth={1.8} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.champagneWash, transform: [{ scale: 0.94 }] },
});
