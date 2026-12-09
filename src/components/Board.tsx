import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GameState, isBlank, Pos } from '../engine';
import { colors } from '../theme';
import { Cell, CellVisual } from './Cell';

export interface Flash {
  /** "r,c" keys of cells flagged wrong. */
  cells: Set<string>;
  key: number;
}

interface Props {
  game: GameState;
  selectedCell: Pos | null;
  flash: Flash | null;
  /** Bumps when the board is solved; 0 means no celebration. */
  celebrateKey: number;
  onCellPress: (r: number, c: number) => void;
}

const MAX_CELL = 52;
const SCREEN_MARGIN = 10;
const PANEL_PADDING = 8;

export function Board({ game, selectedCell, flash, celebrateKey, onCellPress }: Props) {
  const { width } = useWindowDimensions();
  const { puzzle, values, locked } = game;
  const usable = width - SCREEN_MARGIN * 2 - PANEL_PADDING * 2 - 2;
  const size = Math.min(MAX_CELL, Math.floor(usable / puzzle.cols) - 2);

  return (
    <View style={styles.panel}>
      {puzzle.grid.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((cell, c) => {
            let visual: CellVisual = { kind: 'empty' };
            let press: (() => void) | undefined;
            if (cell) {
              if (cell.kind === 'op') visual = { kind: 'op', text: cell.op as string };
              else if (cell.kind === 'equals') visual = { kind: 'op', text: '=' };
              else if (cell.given) visual = { kind: 'given', text: String(cell.value) };
              else {
                const v = values[r][c];
                visual = {
                  kind: 'blank',
                  text: v === null ? null : String(v),
                  selected: !!selectedCell && selectedCell.r === r && selectedCell.c === c,
                  locked: locked[r][c],
                };
                if (isBlank(puzzle, r, c) && !locked[r][c]) press = () => onCellPress(r, c);
              }
            }
            const flashKey = flash && flash.cells.has(`${r},${c}`) ? flash.key : 0;
            return (
              <Cell
                key={c}
                size={size}
                visual={visual}
                flashKey={flashKey}
                celebrateKey={celebrateKey}
                celebrateDelay={(r + c) * 38}
                onPress={press}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignSelf: 'center',
    padding: PANEL_PADDING,
    borderRadius: 26,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.edge,
  },
  row: { flexDirection: 'row' },
});
