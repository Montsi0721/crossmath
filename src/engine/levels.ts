import { generatePuzzle } from './generator';
import { LevelConfig, Op, Puzzle } from './types';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export function difficultyOf(level: number): Difficulty {
  if (level < 4) return 'Easy';
  if (level < 10) return 'Medium';
  return 'Hard';
}

/** Difficulty ramps with the level number: more equations, more operators, bigger numbers, fewer clues. */
export function levelConfig(level: number): LevelConfig {
  const ops: Op[] = level < 4 ? ['+', '-'] : level < 10 ? ['+', '-', '×'] : ['+', '-', '×', '÷'];
  // 3 equations on level 1, growing to a full 11x11 board (about 14 equations) by level ~17.
  const equations = Math.min(14, 3 + Math.floor((level - 1) * 0.7));
  const size = equations <= 4 ? 9 : equations <= 7 ? 10 : equations <= 11 ? 11 : 12;
  return {
    size,
    equations,
    ops,
    maxNumber: Math.min(50, 15 + level * 2),
    blankRatio: Math.min(0.7, 0.45 + level * 0.015),
  };
}

/** Same level number => same puzzle on every device, so progress only needs to store the level number. */
export function levelSeed(level: number): number {
  return level * 7919 + 1013;
}

export function generateLevel(level: number): Puzzle {
  return generatePuzzle(levelConfig(level), levelSeed(level));
}
