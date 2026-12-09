import { enumerateTriples, indexBySlot, Triple } from './equations';
import { mulberry32, pick, randInt, Rng, shuffle } from './rng';
import { countSolutions } from './solver';
import { Equation, LevelConfig, Op, Pos, Puzzle, PuzzleCell } from './types';

type WorkGrid = (PuzzleCell | null)[][];

interface Layout {
  grid: WorkGrid;
  equations: Equation[];
}

const SLOTS = [0, 2, 4] as const;

function cellAt(dir: 'h' | 'v', start: Pos, i: number): Pos {
  return dir === 'h' ? { r: start.r, c: start.c + i } : { r: start.r + i, c: start.c };
}

function inBounds(size: number, p: Pos): boolean {
  return p.r >= 0 && p.c >= 0 && p.r < size && p.c < size;
}

function isEmpty(grid: WorkGrid, size: number, p: Pos): boolean {
  return !inBounds(size, p) || grid[p.r][p.c] === null;
}

/**
 * Can a 5-cell equation start at `start` going `dir`? Cells may only overlap the
 * existing board at `crossIdx` (the crossing number cell). Everything else has to
 * be surrounded by empty squares so no accidental extra equations form.
 */
function canPlace(grid: WorkGrid, size: number, dir: 'h' | 'v', start: Pos, crossIdx: number | null): boolean {
  const before = cellAt(dir, start, -1);
  const after = cellAt(dir, start, 5);
  if (!isEmpty(grid, size, before) || !isEmpty(grid, size, after)) return false;

  for (let i = 0; i < 5; i++) {
    const p = cellAt(dir, start, i);
    if (!inBounds(size, p)) return false;
    if (i === crossIdx) continue; // existing cell; its neighbours belong to the other equation
    if (grid[p.r][p.c] !== null) return false;
    const n1 = dir === 'h' ? { r: p.r - 1, c: p.c } : { r: p.r, c: p.c - 1 };
    const n2 = dir === 'h' ? { r: p.r + 1, c: p.c } : { r: p.r, c: p.c + 1 };
    if (!isEmpty(grid, size, n1) || !isEmpty(grid, size, n2)) return false;
  }
  return true;
}

function placeEquation(layout: Layout, dir: 'h' | 'v', start: Pos, t: Triple): void {
  const cells: Pos[] = [];
  const kinds: PuzzleCell[] = [
    { kind: 'number', value: t.a },
    { kind: 'op', op: t.op },
    { kind: 'number', value: t.b },
    { kind: 'equals' },
    { kind: 'number', value: t.c },
  ];
  for (let i = 0; i < 5; i++) {
    const p = cellAt(dir, start, i);
    cells.push(p);
    if (layout.grid[p.r][p.c] === null) layout.grid[p.r][p.c] = kinds[i];
  }
  layout.equations.push({ dir, cells });
}

/** Choose an equation, giving each operator an equal chance regardless of how many equations it has. */
function pickTriple(rng: Rng, ops: readonly Op[], list: Triple[]): Triple | null {
  if (list.length === 0) return null;
  const op = pick(rng, ops);
  const filtered = list.filter((t) => t.op === op);
  return pick(rng, filtered.length > 0 ? filtered : list);
}

function buildLayout(cfg: LevelConfig, rng: Rng, all: Triple[], index: Map<number, Triple[]>[]): Layout {
  const size = cfg.size;
  const grid: WorkGrid = Array.from({ length: size }, () => new Array(size).fill(null));
  const layout: Layout = { grid, equations: [] };

  // First equation, horizontal, somewhere in the middle band.
  const first = pickTriple(rng, cfg.ops, all) as Triple;
  const startR = 2 + randInt(rng, Math.max(1, size - 4));
  const startC = randInt(rng, size - 4);
  placeEquation(layout, 'h', { r: startR, c: startC }, first);

  for (let attempt = 0; attempt < 600 && layout.equations.length < cfg.equations; attempt++) {
    // Number cells that sit in exactly one equation can host a crossing.
    const hosts: { p: Pos; dir: 'h' | 'v' }[] = [];
    for (const eq of layout.equations) {
      for (const k of SLOTS) {
        const p = eq.cells[k];
        const crossings = layout.equations.filter((e) => e.cells.some((q) => q.r === p.r && q.c === p.c)).length;
        if (crossings === 1) hosts.push({ p, dir: eq.dir === 'h' ? 'v' : 'h' });
      }
    }
    if (hosts.length === 0) break;
    const host = pick(rng, hosts);
    const value = (grid[host.p.r][host.p.c] as PuzzleCell).value as number;

    const k = pick(rng, SLOTS);
    const start: Pos = host.dir === 'h' ? { r: host.p.r, c: host.p.c - k } : { r: host.p.r - k, c: host.p.c };
    if (!canPlace(grid, size, host.dir, start, k)) continue;

    const t = pickTriple(rng, cfg.ops, index[k / 2].get(value) ?? []);
    if (!t) continue;
    placeEquation(layout, host.dir, start, t);
  }
  return layout;
}

function crop(layout: Layout): { grid: WorkGrid; equations: Equation[]; rows: number; cols: number } {
  let minR = Infinity,
    minC = Infinity,
    maxR = -1,
    maxC = -1;
  layout.grid.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell) {
        minR = Math.min(minR, r);
        minC = Math.min(minC, c);
        maxR = Math.max(maxR, r);
        maxC = Math.max(maxC, c);
      }
    }),
  );
  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;
  const grid: WorkGrid = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const cell = layout.grid[r + minR][c + minC];
      return cell ? { ...cell } : null;
    }),
  );
  const equations = layout.equations.map((eq) => ({
    dir: eq.dir,
    cells: eq.cells.map((p) => ({ r: p.r - minR, c: p.c - minC })),
  }));
  return { grid, equations, rows, cols };
}

/**
 * Generate a puzzle. The same (config, seed) always gives the same puzzle, and
 * every puzzle has exactly one solution when filled from its tray.
 */
export function generatePuzzle(cfg: LevelConfig, seed: number): Puzzle {
  const rng = mulberry32(seed);
  const all = enumerateTriples(cfg.ops, cfg.maxNumber);
  const index = indexBySlot(all);

  // Try a few layouts and keep the one that reached the most equations.
  let best: Layout | null = null;
  for (let i = 0; i < 25; i++) {
    const layout = buildLayout(cfg, rng, all, index);
    if (best === null || layout.equations.length > best.equations.length) best = layout;
    if (layout.equations.length >= cfg.equations) break;
  }
  const { grid, equations, rows, cols } = crop(best as Layout);

  // Number cells, and how many equations each one belongs to.
  const numberCells: Pos[] = [];
  grid.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell && cell.kind === 'number') numberCells.push({ r, c });
    }),
  );
  const key = (p: Pos) => p.r * cols + p.c;
  const eqsOf = new Map<number, number[]>();
  equations.forEach((eq, i) => {
    for (const k of SLOTS) {
      const list = eqsOf.get(key(eq.cells[k]));
      if (list) list.push(i);
      else eqsOf.set(key(eq.cells[k]), [i]);
    }
  });

  // Start with every number cell given, then hide cells.
  numberCells.forEach((p) => ((grid[p.r][p.c] as PuzzleCell).given = true));
  const hide = (p: Pos) => ((grid[p.r][p.c] as PuzzleCell).given = false);

  // One hidden cell per equation first, so no equation is left fully visible.
  for (const eq of equations) {
    const cands = SLOTS.map((k) => eq.cells[k]);
    const alreadyHidden = cands.some((p) => !(grid[p.r][p.c] as PuzzleCell).given);
    if (!alreadyHidden) hide(pick(rng, cands));
  }
  const target = Math.round(cfg.blankRatio * numberCells.length);
  for (const p of shuffle(rng, numberCells)) {
    const hidden = numberCells.filter((q) => !(grid[q.r][q.c] as PuzzleCell).given).length;
    if (hidden >= target) break;
    hide(p);
  }

  const puzzle: Puzzle = { rows, cols, grid, equations, tray: [], maxNumber: cfg.maxNumber };

  const blankCells = () => numberCells.filter((p) => !(grid[p.r][p.c] as PuzzleCell).given);
  const hiddenIn = (i: number) =>
    SLOTS.filter((k) => !(grid[equations[i].cells[k].r][equations[i].cells[k].c] as PuzzleCell).given).length;

  // Reveal cells until the puzzle has exactly one solution.
  for (let guard = 0; guard < numberCells.length + 1; guard++) {
    puzzle.tray = blankCells().map((p) => (grid[p.r][p.c] as PuzzleCell).value as number);
    if (countSolutions(puzzle, 2) <= 1) break;
    const blanks = blankCells();
    // Prefer revealing a cell whose equations keep at least one other hidden cell.
    const safe = blanks.filter((p) => (eqsOf.get(key(p)) ?? []).every((i) => hiddenIn(i) >= 2));
    const reveal = pick(rng, safe.length > 0 ? safe : blanks);
    (grid[reveal.r][reveal.c] as PuzzleCell).given = true;
  }

  puzzle.tray = shuffle(
    rng,
    blankCells().map((p) => (grid[p.r][p.c] as PuzzleCell).value as number),
  );
  return puzzle;
}
