import { applyOp } from './equations';
import { Pos, Puzzle, PuzzleCell } from './types';

export interface TrayTile {
  id: number;
  value: number;
}

export type GameStatus = 'playing' | 'won' | 'lost';

export interface GameState {
  puzzle: Puzzle;
  /** Number shown in each cell (given or placed), null when empty. */
  values: (number | null)[][];
  /** Which tray tile sits in each cell, null for given/empty cells. */
  tileAt: (number | null)[][];
  /** Cells revealed by a hint. They stay put. */
  locked: boolean[][];
  tray: TrayTile[];
  mistakes: number;
  maxMistakes: number;
  hintsUsed: number;
  status: GameStatus;
}

export function newGame(puzzle: Puzzle, maxMistakes = 3): GameState {
  const blankGrid = <T,>(v: T) => puzzle.grid.map((row) => row.map(() => v));
  return {
    puzzle,
    values: puzzle.grid.map((row) =>
      row.map((cell) => (cell && cell.kind === 'number' && cell.given ? (cell.value as number) : null)),
    ),
    tileAt: blankGrid<number | null>(null),
    locked: blankGrid(false),
    tray: puzzle.tray.map((value, id) => ({ id, value })),
    mistakes: 0,
    maxMistakes,
    hintsUsed: 0,
    status: 'playing',
  };
}

/** A cell the player is supposed to fill in. */
export function isBlank(puzzle: Puzzle, r: number, c: number): boolean {
  const cell = puzzle.grid[r][c];
  return !!cell && cell.kind === 'number' && !cell.given;
}

export function solutionAt(puzzle: Puzzle, r: number, c: number): number {
  return (puzzle.grid[r][c] as PuzzleCell).value as number;
}

/** Is this tray tile currently on the board? */
export function isUsed(state: GameState, tileId: number): boolean {
  return state.tileAt.some((row) => row.some((t) => t === tileId));
}

export function emptyBlanks(state: GameState): Pos[] {
  const out: Pos[] = [];
  state.puzzle.grid.forEach((row, r) =>
    row.forEach((_, c) => {
      if (isBlank(state.puzzle, r, c) && state.values[r][c] === null) out.push({ r, c });
    }),
  );
  return out;
}

export function isFull(state: GameState): boolean {
  return emptyBlanks(state).length === 0;
}

function copy<T>(grid: T[][]): T[][] {
  return grid.map((row) => row.slice());
}

/**
 * Put a tray tile on a blank cell. Placing is free: nothing is checked until Submit.
 * If the cell already holds a tile, that tile goes back to the tray.
 */
export function placeTile(state: GameState, trayId: number, r: number, c: number): GameState {
  if (state.status !== 'playing') return state;
  const tile = state.tray[trayId];
  if (!tile || !isBlank(state.puzzle, r, c) || state.locked[r][c] || isUsed(state, trayId)) return state;
  const values = copy(state.values);
  const tileAt = copy(state.tileAt);
  values[r][c] = tile.value;
  tileAt[r][c] = trayId;
  return { ...state, values, tileAt };
}

/** Take a placed tile back off the board. */
export function removeTile(state: GameState, r: number, c: number): GameState {
  if (state.status !== 'playing') return state;
  if (!isBlank(state.puzzle, r, c) || state.locked[r][c] || state.tileAt[r][c] === null) return state;
  const values = copy(state.values);
  const tileAt = copy(state.tileAt);
  values[r][c] = null;
  tileAt[r][c] = null;
  return { ...state, values, tileAt };
}

/** Take every placed tile back (hinted cells stay). */
export function clearBoard(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  const values = copy(state.values);
  const tileAt = copy(state.tileAt);
  state.puzzle.grid.forEach((row, r) =>
    row.forEach((_, c) => {
      if (isBlank(state.puzzle, r, c) && !state.locked[r][c]) {
        values[r][c] = null;
        tileAt[r][c] = null;
      }
    }),
  );
  return { ...state, values, tileAt };
}

export type EquationStatus = 'incomplete' | 'correct' | 'wrong';

/** Check every equation against what is currently on the board. */
export function checkEquations(puzzle: Puzzle, values: (number | null)[][]): EquationStatus[] {
  return puzzle.equations.map((eq) => {
    const [a, b, c] = [0, 2, 4].map((k) => values[eq.cells[k].r][eq.cells[k].c]);
    if (a === null || b === null || c === null) return 'incomplete';
    const op = puzzle.grid[eq.cells[1].r][eq.cells[1].c]?.op;
    return op && applyOp(a, op, b) === c ? 'correct' : 'wrong';
  });
}

export type SubmitResult = 'incomplete' | 'correct' | 'wrong';

export interface SubmitOutcome {
  state: GameState;
  result: SubmitResult;
  /** Cells that belong to a wrong equation (only for result === 'wrong'). */
  wrongCells: Pos[];
}

/**
 * Check the whole board. A full board where every equation holds is the solution,
 * because every puzzle has exactly one. A wrong board costs one mistake.
 */
export function submit(state: GameState): SubmitOutcome {
  if (state.status !== 'playing') return { state, result: 'incomplete', wrongCells: [] };
  if (!isFull(state)) return { state, result: 'incomplete', wrongCells: [] };

  const status = checkEquations(state.puzzle, state.values);
  if (status.every((s) => s === 'correct')) {
    return { state: { ...state, status: 'won' }, result: 'correct', wrongCells: [] };
  }

  const seen = new Set<string>();
  const wrongCells: Pos[] = [];
  state.puzzle.equations.forEach((eq, i) => {
    if (status[i] !== 'wrong') return;
    [0, 2, 4].forEach((k) => {
      const p = eq.cells[k];
      const key = `${p.r},${p.c}`;
      if (!seen.has(key) && isBlank(state.puzzle, p.r, p.c) && !state.locked[p.r][p.c]) {
        seen.add(key);
        wrongCells.push(p);
      }
    });
  });

  const mistakes = state.mistakes + 1;
  return {
    state: { ...state, mistakes, status: mistakes >= state.maxMistakes ? 'lost' : 'playing' },
    result: 'wrong',
    wrongCells,
  };
}

/**
 * Reveal one cell and lock it. Prefers a cell that holds a wrong tile, then an empty one.
 * Hints never cost a mistake.
 */
export function revealHint(
  state: GameState,
  rng: () => number = Math.random,
): { state: GameState; cell: Pos | null } {
  if (state.status !== 'playing') return { state, cell: null };

  const wrong: Pos[] = [];
  const empty: Pos[] = [];
  state.puzzle.grid.forEach((row, r) =>
    row.forEach((_, c) => {
      if (!isBlank(state.puzzle, r, c) || state.locked[r][c]) return;
      const v = state.values[r][c];
      if (v === null) empty.push({ r, c });
      else if (v !== solutionAt(state.puzzle, r, c)) wrong.push({ r, c });
    }),
  );
  const pool = wrong.length > 0 ? wrong : empty;
  if (pool.length === 0) return { state, cell: null };
  const cell = pool[Math.floor(rng() * pool.length)];
  const want = solutionAt(state.puzzle, cell.r, cell.c);

  // Find a tile with the right value that isn't locked in place: free one first, else one already on the board.
  const candidates = state.tray.filter((t) => t.value === want);
  const free = candidates.find((t) => !isUsed(state, t.id));
  let next = state;
  let tileId = free?.id;
  if (tileId === undefined) {
    const placed = candidates.find((t) => {
      for (let r = 0; r < state.tileAt.length; r++)
        for (let c = 0; c < state.tileAt[r].length; c++)
          if (state.tileAt[r][c] === t.id && !state.locked[r][c]) return true;
      return false;
    });
    if (!placed) return { state, cell: null };
    tileId = placed.id;
    const values = copy(next.values);
    const tileAt = copy(next.tileAt);
    for (let r = 0; r < tileAt.length; r++)
      for (let c = 0; c < tileAt[r].length; c++)
        if (tileAt[r][c] === tileId) {
          tileAt[r][c] = null;
          values[r][c] = null;
        }
    next = { ...next, values, tileAt };
  }

  // Clear whatever wrong tile was in the target cell, then drop the right one in.
  next = removeTile(next, cell.r, cell.c);
  next = placeTile(next, tileId, cell.r, cell.c);
  const locked = copy(next.locked);
  locked[cell.r][cell.c] = true;
  return { state: { ...next, locked, hintsUsed: next.hintsUsed + 1 }, cell };
}
