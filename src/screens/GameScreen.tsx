import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  const [ready, setReady] = useState(false);
  const [level, setLevel] = useState(1);
  const [cleared, setCleared] = useState(0);
  const [vibration, setVibration] = useState(true);
  const [game, setGame] = useState<GameState | null>(null);
  const [selectedTile, setSelectedTile] = useState<number | null>(null);
  const [selectedCell, setSelectedCell] = useState<Pos | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showLevels, setShowLevels] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const flashCounter = useRef(0);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Save progress when a level is won.
  useEffect(() => {
    if (status === 'won') {
      const nextCleared = Math.max(cleared, level);
      setCleared(nextCleared);
      saveProgress({ level: level + 1, cleared: nextCleared });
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
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <IconButton icon="back" label="Choose level" onPress={() => setShowLevels(true)} size={44} />
        <IconButton icon="restart" label="Restart level" onPress={() => startLevel(level)} size={44} />
        <View style={styles.pill} accessibilityRole="header">
          <Text style={styles.pillText}>Level {level}</Text>
          <Text style={styles.pillSub}>{difficultyOf(level)}</Text>
        </View>
        <IconButton icon="hint" label="Hint" onPress={onHint} size={44} />
        <IconButton icon="sliders" label="Settings" onPress={() => setShowSettings(true)} size={44} />
      </View>

      <View style={styles.stats}>
        <View style={styles.statLeft} accessibilityLabel={`${game.mistakes} of ${game.maxMistakes} mistakes`}>
          <Text style={styles.statLabel}>Mistakes</Text>
          <View style={styles.pips}>
            {Array.from({ length: game.maxMistakes }, (_, i) => (
              <View key={i} style={[styles.pip, i < game.mistakes && styles.pipUsed]} />
            ))}
          </View>
        </View>
        <Pressable
          style={styles.timer}
          onPress={() => game.status === 'playing' && setPaused((p) => !p)}
          accessibilityRole="button"
          accessibilityLabel={paused ? 'Resume timer' : 'Pause timer'}
        >
          <Icon name="clock" size={18} color={colors.gold} />
          <Text style={styles.timerText}>{formatTime(seconds)}</Text>
          <Icon name={paused ? 'play' : 'pause'} size={14} color={colors.inkSoft} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} bounces={false} showsVerticalScrollIndicator={false}>
        <View>
          <Board game={game} selectedCell={selectedCell} flash={flash} onCellPress={onCellPress} />
          {paused && (
            <Pressable style={styles.pauseCover} onPress={() => setPaused(false)} accessibilityLabel="Resume">
              <Icon name="play" size={34} color={colors.gold} />
              <Text style={styles.pauseText}>Paused</Text>
            </Pressable>
          )}
        </View>

        <Text style={[styles.notice, notice && { color: colors.ink }]} accessibilityLiveRegion="polite">
          {notice ?? 'Tap a tile, then a square. Tap a placed tile to take it back.'}
        </Text>

        <Tray game={game} selectedId={selectedTile} onPress={onTilePress} />
      </ScrollView>

      <View style={styles.bottomBar}>
        <IconButton icon="trash" label="Clear board" onPress={onClear} size={58} tint={colors.inkSoft} />
        <View style={[styles.submitWrap, !full && styles.submitIdle]}>
          <PrimaryButton label="Submit" icon="check" tone="crimson" onPress={onSubmit} />
        </View>
      </View>

      {game.status !== 'playing' && (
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
        onReset={resetProgress}
        onClose={() => setShowSettings(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  loading: { margin: 32, fontSize: 18, color: colors.inkSoft },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  pill: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.edge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontSize: 18, color: colors.ink, fontFamily: fonts.display, lineHeight: 20 },
  pillSub: { fontSize: 10, color: colors.gold, fontWeight: '600', marginTop: 1 },

  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 14,
    marginTop: 12,
    marginBottom: 14,
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.edge,
  },
  statLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statLabel: { fontSize: 14, color: colors.inkSoft },
  pips: { flexDirection: 'row', gap: 6 },
  pip: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.well, borderWidth: 1, borderColor: colors.edge },
  pipUsed: { backgroundColor: colors.crimsonTop, borderColor: colors.crimsonTop },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  timerText: { fontSize: 15, color: colors.ink, fontWeight: '600', fontVariant: ['tabular-nums'] },

  content: { paddingBottom: 16 },
  pauseCover: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    bottom: 0,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.edge,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pauseText: { fontSize: 22, color: colors.ink, fontFamily: fonts.display },
  notice: {
    textAlign: 'center',
    color: colors.inkSoft,
    fontSize: 13,
    marginTop: 14,
    marginBottom: 12,
    paddingHorizontal: 24,
    minHeight: 18,
  },

  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: colors.edgeSoft,
    backgroundColor: colors.bg,
  },
  submitWrap: { flex: 1 },
  submitIdle: { opacity: 0.72 },
});
