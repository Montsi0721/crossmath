import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, gradients } from '../theme';

interface Props {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  /** 'md' for cards, 'sm' for small controls. */
  lift?: 'sm' | 'md';
}

/** A raised dark surface: soft gradient, faint light rim, soft shadow beneath. */
export function Panel({ children, style, radius = 28, lift = 'md' }: Props) {
  const shadow =
    lift === 'md'
      ? { shadowOpacity: 0.6, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 10 }
      : { shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 5 };
  return (
    <View style={[{ borderRadius: radius, backgroundColor: colors.surface, shadowColor: '#000' }, shadow, style]}>
      <LinearGradient
        colors={gradients.panel}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 1, borderColor: colors.edge }]}
      />
      {children}
    </View>
  );
}
