export type Op = '+' | '-' | '×' | '÷';

export type CellKind = 'number' | 'op' | 'equals';

export interface Pos {
  r: number;
  c: number;
}

export interface PuzzleCell {
  kind: CellKind;
  /** Only for kind === 'op' */
  op?: Op;
  /** Only for kind === 'number': the solution value. */
  value?: number;
  /** Only for kind === 'number': true if shown to the player from the start. */
  given?: boolean;
}

/** One equation of the form  a op b = c  laid out in a straight line of 5 cells. */
export interface Equation {
  dir: 'h' | 'v';
  /** Always 5 cells: [number, op, number, equals, number] */
  cells: Pos[];
}

export interface Puzzle {
  rows: number;
  cols: number;
  /** grid[r][c] is null for empty (unused) squares. */
  grid: (PuzzleCell | null)[][];
  equations: Equation[];
  /** Values the player must place (shuffled). One entry per blank cell. */
  tray: number[];
  maxNumber: number;
}

export interface LevelConfig {
  /** Max width/height of the working grid before cropping. */
  size: number;
  /** Target number of equations. */
  equations: number;
  ops: Op[];
  maxNumber: number;
  /** Fraction of number cells to hide (0..1). Uniqueness may force fewer. */
  blankRatio: number;
}
