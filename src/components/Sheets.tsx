import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { difficultyOf } from '../engine';
import { colors, fonts } from '../theme';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

/* ---------- shared pieces ---------- */

export function PrimaryButton({
  label,
  onPress,
  tone = 'gold',
  icon,
}: {
  label: string;
  onPress: () => void;
  tone?: 'gold' | 'crimson';
  icon?: 'check';
}) {
  const gradient =
    tone === 'gold'
      ? ([colors.goldTop, colors.gold, colors.goldBottom] as const)
      : ([colors.crimsonTop, colors.crimson, colors.crimsonBottom] as const);
  const textColor = tone === 'gold' ? colors.onGold : colors.ink;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.primaryWrap, pressed && { transform: [{ scale: 0.98 }] }]}
    >
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.primary}>
        {icon && <Icon name={icon} size={22} color={textColor} strokeWidth={2.6} />}
        <Text style={[styles.primaryText, { color: textColor }]}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

function SheetFrame({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.sheetScrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <IconButton icon="close" label="Close" onPress={onClose} size={40} tint={colors.inkSoft} />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

/* ---------- level select ---------- */

export function LevelSheet({
  visible,
  current,
  cleared,
  onPick,
  onClose,
}: {
  visible: boolean;
  current: number;
  cleared: number;
  onPick: (level: number) => void;
  onClose: () => void;
}) {
  const unlocked = cleared + 1;
  const total = Math.max(20, Math.ceil((unlocked + 5) / 5) * 5);
  const levels = Array.from({ length: total }, (_, i) => i + 1);
  return (
    <SheetFrame visible={visible} title="Levels" onClose={onClose}>
      <ScrollView contentContainerStyle={styles.levelGrid} style={{ maxHeight: 420 }}>
        {levels.map((n) => {
          const open = n <= unlocked;
          const done = n <= cleared;
          const isCurrent = n === current;
          return (
            <Pressable
              key={n}
              disabled={!open}
              onPress={() => onPick(n)}
              accessibilityRole="button"
              accessibilityLabel={open ? `Level ${n}, ${difficultyOf(n)}${done ? ', cleared' : ''}` : `Level ${n}, locked`}
              style={[styles.levelTile, done && styles.levelDone, isCurrent && styles.levelCurrent]}
            >
              {open ? (
                <Text style={[styles.levelNum, done && { color: colors.gold }]}>{n}</Text>
              ) : (
                <Icon name="lock" size={16} color={colors.inkFaint} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </SheetFrame>
  );
}

/* ---------- settings ---------- */

export function SettingsSheet({
  visible,
  vibration,
  onVibration,
  onReset,
  onClose,
}: {
  visible: boolean;
  vibration: boolean;
  onVibration: (v: boolean) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!visible) setConfirm(false);
  }, [visible]);
  return (
    <SheetFrame visible={visible} title="Settings" onClose={onClose}>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Vibration</Text>
        <Switch
          value={vibration}
          onValueChange={onVibration}
          trackColor={{ false: colors.edge, true: colors.goldBottom }}
          thumbColor={vibration ? colors.goldTop : colors.inkSoft}
        />
      </View>
      <Pressable
        style={styles.row}
        onPress={() => {
          if (confirm) {
            onReset();
            setConfirm(false);
          } else setConfirm(true);
        }}
        accessibilityRole="button"
      >
        <Text style={[styles.rowLabel, confirm && { color: colors.crimsonTop }]}>
          {confirm ? 'Tap again to erase your progress' : 'Reset progress'}
        </Text>
      </Pressable>
    </SheetFrame>
  );
}

/* ---------- result overlay ---------- */

export function ResultOverlay({
  kind,
  level,
  time,
  mistakes,
  hints,
  stars,
  onNext,
  onRetry,
}: {
  kind: 'won' | 'lost';
  level: number;
  time: string;
  mistakes: number;
  hints: number;
  stars: number;
  onNext: () => void;
  onRetry: () => void;
}) {
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 8, tension: 90, useNativeDriver: true }).start();
  }, [enter]);
  return (
    <View style={styles.resultScrim}>
      <Animated.View
        style={[
          styles.resultCard,
          {
            opacity: enter,
            transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [32, 0] }) }],
          },
        ]}
      >
        {kind === 'won' ? (
          <>
            <Text style={styles.stars} accessibilityLabel={`${stars} of 3`}>
              <Text style={{ color: colors.gold }}>{'◆ '.repeat(stars).trim()}</Text>
              {stars < 3 && <Text style={{ color: colors.edge }}>{' ' + '◆ '.repeat(3 - stars).trim()}</Text>}
            </Text>
            <Text style={styles.resultTitle}>Level {level} cleared</Text>
            <Text style={styles.resultBody}>
              {time}
              {'   '}
              {mistakes === 0 ? 'No mistakes' : `${mistakes} ${mistakes === 1 ? 'mistake' : 'mistakes'}`}
              {hints > 0 ? `   ${hints} ${hints === 1 ? 'hint' : 'hints'}` : ''}
            </Text>
            <PrimaryButton label="Next level" onPress={onNext} />
          </>
        ) : (
          <>
            <Text style={styles.resultTitle}>Out of mistakes</Text>
            <Text style={styles.resultBody}>Three wrong submissions. The board starts fresh.</Text>
            <PrimaryButton label="Try again" onPress={onRetry} tone="crimson" />
          </>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  primaryWrap: { alignSelf: 'stretch' },
  primary: {
    height: 56,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryText: { fontSize: 18, fontWeight: '800', letterSpacing: 0.3 },

  sheetScrim: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: colors.edge,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 34,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sheetTitle: { fontSize: 26, color: colors.ink, fontFamily: fonts.display },

  levelGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingVertical: 4 },
  levelTile: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.edge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelDone: { borderColor: colors.goldEdge },
  levelCurrent: { borderColor: colors.gold, borderWidth: 2 },
  levelNum: { fontSize: 20, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    borderTopWidth: 1,
    borderTopColor: colors.edgeSoft,
  },
  rowLabel: { fontSize: 17, color: colors.ink },

  resultScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  resultCard: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: colors.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.edge,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  stars: { fontSize: 22, letterSpacing: 4, marginBottom: 14 },
  resultTitle: { fontSize: 30, color: colors.ink, fontFamily: fonts.display, textAlign: 'center' },
  resultBody: { fontSize: 15, color: colors.inkSoft, marginTop: 10, marginBottom: 26, textAlign: 'center', lineHeight: 22 },
});
