import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { difficultyOf } from '../engine';
import { colors, fonts, gradients } from '../theme';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

/* ---------- shared pieces ---------- */

/**
 * The one primary action. Outlined champagne while it isn't ready,
 * solid champagne once it is.
 */
export function PrimaryButton({
  label,
  onPress,
  icon,
  quiet = false,
}: {
  label: string;
  onPress: () => void;
  icon?: 'check';
  /** Outline style, for when the action isn't ready yet. */
  quiet?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const press = (to: number) => Animated.spring(scale, { toValue: to, friction: 7, tension: 260, useNativeDriver: true }).start();
  const ink = quiet ? colors.champagne : colors.onChampagne;
  return (
    <Animated.View style={[styles.primaryWrap, { transform: [{ scale }] }]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => press(0.97)}
        onPressOut={() => press(1)}
        accessibilityRole="button"
        style={[styles.primary, quiet ? styles.primaryQuiet : styles.primaryFilled]}
      >
        {!quiet && (
          <LinearGradient
            colors={gradients.champagne}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 26 }]}
          />
        )}
        {icon && <Icon name={icon} size={21} color={ink} strokeWidth={2.4} />}
        <Text style={[styles.primaryText, { color: ink }]}>{label}</Text>
      </Pressable>
    </Animated.View>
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
            <IconButton icon="close" label="Close" onPress={onClose} size={40} />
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
                <Text style={[styles.levelNum, done && { color: colors.champagne }]}>{n}</Text>
              ) : (
                <Icon name="lock" size={15} color={colors.ivoryFaint} strokeWidth={1.8} />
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
  onRestart,
  onReset,
  onClose,
}: {
  visible: boolean;
  vibration: boolean;
  onVibration: (v: boolean) => void;
  onRestart: () => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!visible) setConfirm(false);
  }, [visible]);
  return (
    <SheetFrame visible={visible} title="Settings" onClose={onClose}>
      <Pressable style={styles.row} onPress={onRestart} accessibilityRole="button">
        <Text style={styles.rowLabel}>Restart level</Text>
        <Icon name="restart" size={18} color={colors.ivorySoft} strokeWidth={1.8} />
      </Pressable>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Vibration</Text>
        <Switch
          value={vibration}
          onValueChange={onVibration}
          trackColor={{ false: colors.edge, true: colors.champagneBottom }}
          thumbColor={vibration ? colors.champagneTop : colors.ivorySoft}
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
        <Text style={[styles.rowLabel, confirm && { color: colors.rose }]}>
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
    Animated.spring(enter, { toValue: 1, friction: 9, tension: 80, useNativeDriver: true }).start();
  }, [enter]);
  return (
    <Animated.View style={[styles.resultScrim, { opacity: enter }]}>
      <Animated.View
        style={[
          styles.resultCard,
          { transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] },
        ]}
      >
        {kind === 'won' ? (
          <>
            <View style={styles.stars} accessibilityLabel={`${stars} of 3`}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={[styles.star, i < stars ? styles.starOn : styles.starOff]} />
              ))}
            </View>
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
            <PrimaryButton label="Try again" onPress={onRetry} />
          </>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  primaryWrap: { alignSelf: 'stretch' },
  primary: {
    height: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryFilled: {
    backgroundColor: colors.champagne,
    shadowColor: colors.champagne,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  primaryQuiet: {
    borderWidth: 1.5,
    borderColor: colors.champagneDim,
    backgroundColor: 'rgba(216,191,138,0.04)',
  },
  primaryText: { fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },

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
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sheetTitle: { fontSize: 26, color: colors.ivory, fontFamily: fonts.display },

  levelGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingVertical: 4 },
  levelTile: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: colors.tile,
    borderWidth: 1,
    borderColor: colors.tileEdge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelDone: { borderColor: colors.champagneDim },
  levelCurrent: { borderColor: colors.champagne, borderWidth: 2 },
  levelNum: { fontSize: 19, fontWeight: '700', color: colors.ivory, fontVariant: ['tabular-nums'] },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    borderTopWidth: 1,
    borderTopColor: colors.edgeSoft,
  },
  rowLabel: { fontSize: 17, color: colors.ivory },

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
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.edge,
    paddingVertical: 30,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  stars: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  star: { width: 12, height: 12, borderRadius: 3, transform: [{ rotate: '45deg' }] },
  starOn: { backgroundColor: colors.champagne },
  starOff: { backgroundColor: colors.edge },
  resultTitle: { fontSize: 29, color: colors.ivory, fontFamily: fonts.display, textAlign: 'center' },
  resultBody: { fontSize: 14, color: colors.ivorySoft, marginTop: 10, marginBottom: 24, textAlign: 'center', lineHeight: 22 },
});
