import { applyOp, solveSlot } from './equations';
import { Pos, Puzzle } from './types';

/**
 * Count how many different ways the blank cells can be filled using exactly the
 * numbers in the tray so that every equation holds. Stops early once `limit`
 * solutions are found, so asking for 2 answers "is it unique?" cheaply.
 */
export function countSolutions(puzzle: Puzzle, limit = 2): number {
  const { grid, equations, maxNumber, cols } = puzzle;

  const vals: (number | null)[][] = grid.map((row) =>
    row.map((cell) => (cell && cell.kind === 'number' && cell.given ? (cell.value as number) : null)),
  );

  const pool: number[] = new Array(maxNumber + 1).fill(0);
  const blanks: Pos[] = [];
  grid.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell && cell.kind === 'number' && !cell.given) {
        blanks.push({ r, c });
        pool[cell.value as number]++;
      }
    }),
  );

  const eqsOfCell = new Map<number, number[]>();
  equations.forEach((eq, i) => {
    for (const k of [0, 2, 4]) {
      const key = eq.cells[k].r * cols + eq.cells[k].c;
      const list = eqsOfCell.get(key);
      if (list) list.push(i);
      else eqsOfCell.set(key, [i]);
    }
  });

  /** Can this equation still be satisfied, given what is filled and what is left in the pool? */
  const feasible = (i: number): boolean => {
    const eq = equations[i];
    const op = grid[eq.cells[1].r][eq.cells[1].c]!.op!;
    const n: [number | null, number | null, number | null] = [
      vals[eq.cells[0].r][eq.cells[0].c],
      vals[eq.cells[2].r][eq.cells[2].c],
      vals[eq.cells[4].r][eq.cells[4].c],
    ];
    const unknown = n.filter((x) => x === null).length;
    if (unknown === 0) return applyOp(n[0] as number, op, n[1] as number) === n[2];
    if (unknown === 1) {
      const slot = n.indexOf(null) as 0 | 1 | 2;
      const need = solveSlot(slot, op, n);
      return need !== null && need <= maxNumber && pool[need] > 0;
    }
    return true;
  };

  const candidates = (cell: Pos): number[] => {
    const out: number[] = [];
    const eqs = eqsOfCell.get(cell.r * cols + cell.c) ?? [];
    for (let v = 1; v <= maxNumber; v++) {
      if (pool[v] === 0) continue;
      vals[cell.r][cell.c] = v;
      pool[v]--;
      let ok = true;
      for (const i of eqs) {
        if (!feasible(i)) {
          ok = false;
          break;
        }
      }
      pool[v]++;
      vals[cell.r][cell.c] = null;
      if (ok) out.push(v);
    }
    return out;
  };

  let count = 0;
  const dfs = (): void => {
    if (count >= limit) return;

    // Fill the most constrained blank first.
    let best: Pos | null = null;
    let bestCands: number[] = [];
    for (const cell of blanks) {
      if (vals[cell.r][cell.c] !== null) continue;
      const cands = candidates(cell);
      if (cands.length === 0) return; // dead end
      if (best === null || cands.length < bestCands.length) {
        best = cell;
        bestCands = cands;
        if (cands.length === 1) break;
      }
    }
    if (best === null) {
      count++;
      return;
    }
    for (const v of bestCands) {
      vals[best.r][best.c] = v;
      pool[v]--;
      dfs();
      pool[v]++;
      vals[best.r][best.c] = null;
      if (count >= limit) return;
    }
  };

  dfs();
  return count;
}
