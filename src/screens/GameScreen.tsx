import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Board, Flash } from '../components/Board';
import { Icon } from '../components/Icon';
import { IconButton } from '../components/IconButton';
import { LevelSheet, PrimaryButton, ResultOverlay, SettingsSheet } from '../components/Sheets';
import { Tray } from '../components/Tray';
import {
  clearBoard,
  difficultyOf,
  emptyBlanks,
  GameState,
  generateLevel,
  newGame,
  placeTile,
  Pos,
  removeTile,
  revealHint,
  submit,
} from '../engine';
import { loadProgress, loadSettings, saveProgress, saveSettings } from '../storage';
import { colors, fonts } from '../theme';

function formatTime(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function GameScreen() {
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [level, setLevel] = useState(1);
  const [cleared, setCleared] = useState(0);
  const [vibration, setVibration] = useState(true);
  const [game, setGame] = useState<GameState | null>(null);
  const [selectedTile, setSelectedTile] = useState<number | null>(null);
  const [selectedCell, setSelectedCell] = useState<Pos | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [celebrate, setCelebrate] = useState(0);
  const [resultReady, setResultReady] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showLevels, setShowLevels] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const flashCounter = useRef(0);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boardShake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Promise.all([loadProgress(), loadSettings()]).then(([p, s]) => {
      setLevel(p.level);
      setCleared(p.cleared);
      setVibration(s.vibration);
      setReady(true);
    });
  }, []);

  const buzz = useCallback(
    (ms: number) => {
      if (vibration) Vibration.vibrate(ms);
    },
    [vibration],
  );

  const say = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 2200);
  }, []);

  const startLevel = useCallback((n: number) => {
    setGame(newGame(generateLevel(n)));
    setSelectedTile(null);
    setSelectedCell(null);
    setFlash(null);
    setCelebrate(0);
    setResultReady(false);
    setSeconds(0);
    setPaused(false);
    setNotice(null);
  }, []);

  useEffect(() => {
    if (ready) startLevel(level);
  }, [ready, level, startLevel]);

  // Timer: runs while a level is being played and not paused.
  const status = game?.status;
  useEffect(() => {
    if (status !== 'playing' || paused) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [status, paused]);

  // A finished level: let the board ripple (win) or shake (loss) before the result card appears.
  useEffect(() => {
    if (status === 'won') {
      const nextCleared = Math.max(cleared, level);
      setCleared(nextCleared);
      saveProgress({ level: level + 1, cleared: nextCleared });
      setCelebrate((k) => k + 1);
      const id = setTimeout(() => setResultReady(true), 950);
      return () => clearTimeout(id);
    }
    if (status === 'lost') {
      const id = setTimeout(() => setResultReady(true), 700);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const place = useCallback(
    (tileId: number, r: number, c: number) => {
      if (!game) return;
      setGame(placeTile(game, tileId, r, c));
      setSelectedTile(null);
      setSelectedCell(null);
    },
    [game],
  );

  const onCellPress = useCallback(
    (r: number, c: number) => {
      if (!game || paused) return;
      const filled = game.values[r][c] !== null;
      if (selectedTile !== null) place(selectedTile, r, c);
      else if (filled) {
        setGame(removeTile(game, r, c));
        setSelectedCell(null);
      } else setSelectedCell((cur) => (cur && cur.r === r && cur.c === c ? null : { r, c }));
    },
    [game, paused, selectedTile, place],
  );

  const onTilePress = useCallback(
    (id: number) => {
      if (paused) return;
      if (selectedCell) place(id, selectedCell.r, selectedCell.c);
      else setSelectedTile((cur) => (cur === id ? null : id));
    },
    [paused, selectedCell, place],
  );

  const shakeBoard = () => {
    boardShake.setValue(0);
    Animated.sequence([
      Animated.timing(boardShake, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(boardShake, { toValue: -1, duration: 110, useNativeDriver: true }),
      Animated.timing(boardShake, { toValue: 1, duration: 110, useNativeDriver: true }),
      Animated.timing(boardShake, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const onSubmit = () => {
    if (!game || paused) return;
    const out = submit(game);
    setSelectedTile(null);
    setSelectedCell(null);
    if (out.result === 'incomplete') {
      const left = emptyBlanks(game).length;
      say(`${left} ${left === 1 ? 'square is' : 'squares are'} still empty`);
      return;
    }
    setGame(out.state);
    setNotice(null);
    if (out.result === 'wrong') {
      flashCounter.current += 1;
      setFlash({ cells: new Set(out.wrongCells.map((p) => `${p.r},${p.c}`)), key: flashCounter.current });
      shakeBoard();
      buzz(120);
      const left = out.state.maxMistakes - out.state.mistakes;
      if (out.state.status === 'playing') say(`Not quite. ${left} ${left === 1 ? 'try' : 'tries'} left`);
    } else buzz(40);
  };

  const onHint = () => {
    if (!game || paused) return;
    const { state, cell } = revealHint(game);
    if (!cell) {
      say('No hint available');
      return;
    }
    setGame(state);
    setNotice(null);
    setSelectedTile(null);
    setSelectedCell(null);
  };

  const onClear = () => {
    if (!game || paused) return;
    setGame(clearBoard(game));
    setSelectedTile(null);
    setSelectedCell(null);
  };

  const updateVibration = (v: boolean) => {
    setVibration(v);
    saveSettings({ vibration: v });
  };

  const resetProgress = () => {
    setCleared(0);
    saveProgress({ level: 1, cleared: 0 });
    setShowSettings(false);
    if (level === 1) startLevel(1);
    else setLevel(1);
  };

  if (!game) {
    return (
      <SafeAreaView style={styles.screen}>
        <Text style={styles.loading}>Loading</Text>
      </SafeAreaView>
    );
  }

  const stars = Math.max(1, 3 - (game.mistakes > 0 ? 1 : 0) - (game.hintsUsed > 0 ? 1 : 0));
  const full = emptyBlanks(game).length === 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <IconButton icon="grid" label="Choose level" onPress={() => setShowLevels(true)} />
        <View style={styles.title} accessibilityRole="header">
          <Text style={styles.titleText}>Level {level}</Text>
          <Text style={styles.titleSub}>{difficultyOf(level)}</Text>
        </View>
        <IconButton icon="hint" label="Hint" onPress={onHint} />
        <IconButton icon="sliders" label="Settings" onPress={() => setShowSettings(true)} />
      </View>

      <View style={styles.stats}>
        <View style={styles.statGroup} accessibilityLabel={`${game.mistakes} of ${game.maxMistakes} mistakes`}>
          <Text style={styles.statLabel}>Mistakes</Text>
          <View style={styles.pips}>
            {Array.from({ length: game.maxMistakes }, (_, i) => (
              <View key={i} style={[styles.pip, i < game.mistakes && styles.pipUsed]} />
            ))}
          </View>
        </View>
        <Pressable
          style={styles.statGroup}
          onPress={() => game.status === 'playing' && setPaused((p) => !p)}
          accessibilityRole="button"
          accessibilityLabel={paused ? 'Resume timer' : 'Pause timer'}
          hitSlop={8}
        >
          <Text style={styles.timerText}>{formatTime(seconds)}</Text>
          <Icon name={paused ? 'play' : 'pause'} size={13} color={colors.ivorySoft} strokeWidth={2} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.puzzleArea}
        contentContainerStyle={styles.puzzleContent}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{ transform: [{ translateX: Animated.multiply(boardShake, 6) }] }}
        >
          <Board
            game={game}
            selectedCell={selectedCell}
            flash={flash}
            celebrateKey={celebrate}
            onCellPress={onCellPress}
          />
          {paused && (
            <Pressable style={styles.pauseCover} onPress={() => setPaused(false)} accessibilityLabel="Resume">
              <Icon name="play" size={30} color={colors.champagne} />
              <Text style={styles.pauseText}>Paused</Text>
            </Pressable>
          )}
        </Animated.View>
        <Text style={[styles.notice, notice && { color: colors.ivory }]} accessibilityLiveRegion="polite">
          {notice ?? ' '}
        </Text>
      </ScrollView>

      <View style={[styles.dock, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
        <Tray game={game} selectedId={selectedTile} onPress={onTilePress} />
        <View style={styles.actions}>
          <Pressable
            onPress={onClear}
            accessibilityRole="button"
            accessibilityLabel="Clear board"
            style={({ pressed }) => [styles.clear, pressed && { backgroundColor: colors.champagneWash }]}
          >
            <Icon name="trash" size={19} color={colors.ivorySoft} strokeWidth={1.8} />
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
          <View style={styles.submit}>
            <PrimaryButton label="Submit" icon="check" quiet={!full} onPress={onSubmit} />
          </View>
        </View>
      </View>

      {game.status !== 'playing' && resultReady && (
        <ResultOverlay
          kind={game.status}
          level={level}
          time={formatTime(seconds)}
          mistakes={game.mistakes}
          hints={game.hintsUsed}
          stars={stars}
          onNext={() => setLevel(level + 1)}
          onRetry={() => startLevel(level)}
        />
      )}

      <LevelSheet
        visible={showLevels}
        current={level}
        cleared={cleared}
        onClose={() => setShowLevels(false)}
        onPick={(n) => {
          setShowLevels(false);
          if (n === level) startLevel(n);
          else setLevel(n);
        }}
      />
      <SettingsSheet
        visible={showSettings}
        vibration={vibration}
        onVibration={updateVibration}
        onRestart={() => {
          setShowSettings(false);
          startLevel(level);
        }}
        onReset={resetProgress}
        onClose={() => setShowSettings(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  loading: { margin: 32, fontSize: 18, color: colors.ivorySoft },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingTop: 6,
  },
  title: { flex: 1, marginLeft: 6 },
  titleText: { fontSize: 22, color: colors.ivory, fontFamily: fonts.display, lineHeight: 26 },
  titleSub: { fontSize: 12, color: colors.champagne, fontWeight: '600', marginTop: 1 },

  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 18,
    marginTop: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.edgeSoft,
  },
  statGroup: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statLabel: { fontSize: 13, color: colors.ivorySoft },
  pips: { flexDirection: 'row', gap: 6 },
  pip: { width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: colors.ivoryFaint },
  pipUsed: { backgroundColor: colors.rose, borderColor: colors.rose },
  timerText: { fontSize: 14, color: colors.ivory, fontWeight: '600', fontVariant: ['tabular-nums'] },

  puzzleArea: { flex: 1 },
  puzzleContent: { flexGrow: 1, justifyContent: 'center', paddingVertical: 14 },
  pauseCover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignSelf: 'center',
    borderRadius: 26,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.edge,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pauseText: { fontSize: 20, color: colors.ivory, fontFamily: fonts.display },
  notice: {
    textAlign: 'center',
    color: colors.ivorySoft,
    fontSize: 13,
    marginTop: 14,
    paddingHorizontal: 24,
    minHeight: 18,
  },

  dock: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.edge,
    paddingTop: 18,
    paddingHorizontal: 16,
    gap: 16,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  clear: {
    height: 54,
    paddingHorizontal: 18,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearText: { fontSize: 16, color: colors.ivorySoft, fontWeight: '600' },
  submit: { flex: 1 },
});
