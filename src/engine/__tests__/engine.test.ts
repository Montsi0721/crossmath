import {
  applyOp,
  checkEquations,
  clearBoard,
  countSolutions,
  emptyBlanks,
  generateLevel,
  isBlank,
  isFull,
  isUsed,
  newGame,
  placeTile,
  Pos,
  Puzzle,
  PuzzleCell,
  removeTile,
  revealHint,
  solveSlot,
  submit,
} from '../index';

const LEVELS = [1, 2, 3, 4, 7, 10, 15, 25, 40];

function numbersOf(p: Puzzle, eq: Puzzle['equations'][number]): [number, number, number] {
  const v = (k: number) => (p.grid[eq.cells[k].r][eq.cells[k].c] as PuzzleCell).value as number;
  return [v(0), v(2), v(4)];
}

describe('equation maths', () => {
  it('applies operators and rejects non-positive / non-integer results', () => {
    expect(applyOp(7, '-', 3)).toBe(4);
    expect(applyOp(3, '-', 7)).toBeNull();
    expect(applyOp(12, '÷', 4)).toBe(3);
    expect(applyOp(12, '÷', 5)).toBeNull();
    expect(applyOp(4, '×', 5)).toBe(20);
  });

  it('solves for a missing slot', () => {
    expect(solveSlot(0, '+', [null, 3, 15])).toBe(12);
    expect(solveSlot(1, '-', [20, null, 5])).toBe(15);
    expect(solveSlot(2, '×', [4, 5, null])).toBe(20);
    expect(solveSlot(0, '÷', [null, 3, 4])).toBe(12);
    expect(solveSlot(1, '×', [4, null, 10])).toBeNull();
  });
});

describe('level generation', () => {
  it.each(LEVELS)('level %i: every equation is true, layout is clean', (level) => {
    const p = generateLevel(level);
    expect(p.equations.length).toBeGreaterThanOrEqual(3);
    for (const eq of p.equations) {
      expect(eq.cells).toHaveLength(5);
      const [a, b, c] = numbersOf(p, eq);
      const op = p.grid[eq.cells[1].r][eq.cells[1].c]!.op!;
      expect(applyOp(a, op, b)).toBe(c);
      expect(p.grid[eq.cells[3].r][eq.cells[3].c]!.kind).toBe('equals');
      expect(c).toBeLessThanOrEqual(p.maxNumber);
    }
  });

  it.each(LEVELS)('level %i: exactly one solution using the tray', (level) => {
    const p = generateLevel(level);
    expect(countSolutions(p, 2)).toBe(1);
  });

  it.each(LEVELS)('level %i: tray matches the blank cells exactly', (level) => {
    const p = generateLevel(level);
    const blanks: number[] = [];
    p.grid.forEach((row) =>
      row.forEach((cell) => {
        if (cell && cell.kind === 'number' && !cell.given) blanks.push(cell.value as number);
      }),
    );
    expect([...p.tray].sort((x, y) => x - y)).toEqual(blanks.sort((x, y) => x - y));
    expect(p.tray.length).toBeGreaterThan(0);
  });

  it('is deterministic per level', () => {
    expect(generateLevel(12)).toEqual(generateLevel(12));
    expect(generateLevel(12)).not.toEqual(generateLevel(13));
  });

  it('every number cell belongs to a real equation, and no stray cells exist', () => {
    const p = generateLevel(20);
    const inEq = new Set<string>();
    p.equations.forEach((eq) => eq.cells.forEach((q) => inEq.add(`${q.r},${q.c}`)));
    p.grid.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (cell) expect(inEq.has(`${r},${c}`)).toBe(true);
      }),
    );
  });
});

describe('gameplay', () => {
  const sol = (p: Puzzle, r: number, c: number) => (p.grid[r][c] as PuzzleCell).value as number;

  /** Place every correct tile on a fresh game. */
  function solved(level: number) {
    let s = newGame(generateLevel(level));
    const p = s.puzzle;
    p.grid.forEach((row, r) =>
      row.forEach((_, c) => {
        if (!isBlank(p, r, c)) return;
        const tile = s.tray.find((t) => !isUsed(s, t.id) && t.value === sol(p, r, c))!;
        s = placeTile(s, tile.id, r, c);
      }),
    );
    return s;
  }

  it('placing is free and removing returns the tile', () => {
    let s = newGame(generateLevel(3));
    const p = s.puzzle;
    const blank = emptyBlanks(s)[0];
    const wrongTile = s.tray.find((t) => t.value !== sol(p, blank.r, blank.c))!;
    s = placeTile(s, wrongTile.id, blank.r, blank.c);
    expect(s.values[blank.r][blank.c]).toBe(wrongTile.value);
    expect(s.mistakes).toBe(0);
    expect(isUsed(s, wrongTile.id)).toBe(true);
    s = removeTile(s, blank.r, blank.c);
    expect(s.values[blank.r][blank.c]).toBeNull();
    expect(isUsed(s, wrongTile.id)).toBe(false);
  });

  it('a tile cannot be on the board twice, and given cells are untouchable', () => {
    let s = newGame(generateLevel(3));
    const [a, b] = emptyBlanks(s);
    s = placeTile(s, 0, a.r, a.c);
    expect(placeTile(s, 0, b.r, b.c)).toBe(s);
    let given: Pos | null = null;
    s.puzzle.grid.forEach((row, r) =>
      row.forEach((cell, c) => !given && cell && cell.kind === 'number' && cell.given && (given = { r, c })),
    );
    expect(placeTile(s, 1, given!.r, given!.c)).toBe(s);
  });

  it('submit on an unfinished board does nothing', () => {
    const s = newGame(generateLevel(3));
    const out = submit(s);
    expect(out.result).toBe('incomplete');
    expect(out.state.mistakes).toBe(0);
  });

  it('submitting the full correct board wins', () => {
    const s = solved(3);
    expect(isFull(s)).toBe(true);
    const out = submit(s);
    expect(out.result).toBe('correct');
    expect(out.state.status).toBe('won');
    expect(checkEquations(s.puzzle, s.values).every((x) => x === 'correct')).toBe(true);
  });

  it('a full but wrong board costs a mistake; three lose', () => {
    // Swap two different tiles so the board is full but wrong.
    let s = solved(10);
    const blanks: Pos[] = [];
    s.puzzle.grid.forEach((row, r) => row.forEach((_, c) => isBlank(s.puzzle, r, c) && blanks.push({ r, c })));
    const a = blanks.find((x) => blanks.some((y) => s.values[y.r][y.c] !== s.values[x.r][x.c]))!;
    const b = blanks.find((y) => s.values[y.r][y.c] !== s.values[a.r][a.c])!;
    const ta = s.tileAt[a.r][a.c]!;
    const tb = s.tileAt[b.r][b.c]!;
    s = removeTile(removeTile(s, a.r, a.c), b.r, b.c);
    s = placeTile(placeTile(s, tb, a.r, a.c), ta, b.r, b.c);

    for (let i = 1; i <= 3; i++) {
      const out = submit(s);
      expect(out.result).toBe('wrong');
      expect(out.wrongCells.length).toBeGreaterThan(0);
      expect(out.state.mistakes).toBe(i);
      s = out.state;
    }
    expect(s.status).toBe('lost');
    expect(placeTile(s, 0, a.r, a.c)).toBe(s);
  });

  it('clearBoard empties placed tiles but keeps given numbers', () => {
    let s = solved(5);
    s = clearBoard(s);
    expect(emptyBlanks(s).length).toBe(s.tray.length);
    expect(s.tray.every((t) => !isUsed(s, t.id))).toBe(true);
  });

  it('hints fill a correct cell, lock it, and never cost a mistake', () => {
    const s = newGame(generateLevel(5));
    const { state, cell } = revealHint(s, () => 0);
    expect(cell).not.toBeNull();
    expect(state.values[cell!.r][cell!.c]).toBe(sol(state.puzzle, cell!.r, cell!.c));
    expect(state.locked[cell!.r][cell!.c]).toBe(true);
    expect(state.mistakes).toBe(0);
    expect(state.hintsUsed).toBe(1);
    expect(removeTile(state, cell!.r, cell!.c)).toBe(state);
  });

  it('a hint replaces a wrong tile, even when the right tile is on the board elsewhere', () => {
    // Fill the board with every blank wrong-by-rotation, then hint repeatedly: the board must reach the solution.
    let s = solved(10);
    const blanks: Pos[] = [];
    s.puzzle.grid.forEach((row, r) => row.forEach((_, c) => isBlank(s.puzzle, r, c) && blanks.push({ r, c })));
    const ids = blanks.map((p) => s.tileAt[p.r][p.c]!);
    s = clearBoard(s);
    blanks.forEach((p, i) => (s = placeTile(s, ids[(i + 1) % ids.length], p.r, p.c)));
    for (let i = 0; i < blanks.length && s.status === 'playing'; i++) {
      const res = revealHint(s, () => 0);
      if (!res.cell) break;
      s = res.state;
    }
    blanks.forEach((p) => expect(s.values[p.r][p.c]).toBe(sol(s.puzzle, p.r, p.c)));
    expect(submit(s).result).toBe('correct');
  });
});
