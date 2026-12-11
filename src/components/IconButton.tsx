import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Icon, IconName } from './Icon';
import { Panel } from './Panel';

interface Props {
  icon: IconName;
  label: string;
  onPress: () => void;
  size?: number;
  tint?: string;
}

/** Round raised button, like the ones in the header. */
export function IconButton({ icon, label, onPress, size = 48, tint = colors.champagne }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Panel radius={size / 2} lift="sm" style={[styles.btn, { width: size, height: size }]}>
        <View pointerEvents="none" style={styles.iconWrap}>
          <Icon name={icon} size={Math.round(size * 0.46)} color={tint} strokeWidth={1.8} />
        </View>
      </Panel>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center' },
  // A positioned wrapper keeps the icon above the panel's gradient on every platform.
  iconWrap: { position: 'relative', zIndex: 2 },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.9 },
});
