import { Op } from './types';

/**
 * Apply an operator. Returns null when the result isn't a positive whole number,
 * so every number in a puzzle stays a friendly positive integer.
 */
export function applyOp(a: number, op: Op, b: number): number | null {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b >= 1 ? a - b : null;
    case '×':
      return a * b;
    case '÷':
      return b >= 1 && a % b === 0 ? a / b : null;
  }
}

/** Is  a op b = c  true? */
export function holds(a: number, op: Op, b: number, c: number): boolean {
  return applyOp(a, op, b) === c;
}

/**
 * Given two known numbers of an equation and which slot (0 = a, 1 = b, 2 = c)
 * is unknown, return the single value that would make it true (or null if none).
 */
export function solveSlot(
  slot: 0 | 1 | 2,
  op: Op,
  known: [number | null, number | null, number | null],
): number | null {
  const [a, b, c] = known;
  let v: number | null = null;
  if (slot === 2) {
    if (a === null || b === null) return null;
    return applyOp(a, op, b);
  }
  if (slot === 0) {
    if (b === null || c === null) return null;
    switch (op) {
      case '+':
        v = c - b;
        break;
      case '-':
        v = c + b;
        break;
      case '×':
        v = c % b === 0 ? c / b : null;
        break;
      case '÷':
        v = c * b;
        break;
    }
  } else {
    if (a === null || c === null) return null;
    switch (op) {
      case '+':
        v = c - a;
        break;
      case '-':
        v = a - c;
        break;
      case '×':
        v = c % a === 0 ? c / a : null;
        break;
      case '÷':
        v = c >= 1 && a % c === 0 ? a / c : null;
        break;
    }
  }
  return v !== null && v >= 1 && Number.isInteger(v) ? v : null;
}

export interface Triple {
  a: number;
  op: Op;
  b: number;
  c: number;
}

/**
 * Every valid equation a op b = c for the given operators and number limit.
 * × and ÷ avoid the number 1 so they stay interesting.
 */
export function enumerateTriples(ops: readonly Op[], maxNumber: number): Triple[] {
  const out: Triple[] = [];
  for (const op of ops) {
    if (op === '+') {
      for (let a = 1; a <= maxNumber; a++)
        for (let b = 1; a + b <= maxNumber; b++) out.push({ a, op, b, c: a + b });
    } else if (op === '-') {
      for (let a = 2; a <= maxNumber; a++)
        for (let b = 1; b < a; b++) out.push({ a, op, b, c: a - b });
    } else if (op === '×') {
      for (let a = 2; a <= maxNumber; a++)
        for (let b = 2; a * b <= maxNumber; b++) out.push({ a, op, b, c: a * b });
    } else {
      for (let b = 2; b <= maxNumber; b++)
        for (let c = 2; b * c <= maxNumber; c++) out.push({ a: b * c, op, b, c });
    }
  }
  return out;
}

/** Index triples by "slot value" so a crossing cell can quickly find compatible equations. */
export function indexBySlot(triples: Triple[]): Map<number, Triple[]>[] {
  const idx: Map<number, Triple[]>[] = [new Map(), new Map(), new Map()];
  for (const t of triples) {
    const vals = [t.a, t.b, t.c];
    for (let s = 0; s < 3; s++) {
      const list = idx[s].get(vals[s]);
      if (list) list.push(t);
      else idx[s].set(vals[s], [t]);
    }
  }
  return idx;
}
