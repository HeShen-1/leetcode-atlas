import type { V2TraceFrame } from '../../types';
import type { MathStateStageProps } from '../../../../components/flagships/engines/MathStateStage';

export function makeInvalidFrame(caption: string): V2TraceFrame[] {
  return [
    {
      debug: {
        stage: 'ENTRY',
        stageLabel: '输入校验',
        lineKey: 'entry',
        caption,
        vars: [],
      },
      visual: null,
    },
  ];
}

export function gridVisual(props: MathStateStageProps): {
  engine: 'grid-2d';
  props: MathStateStageProps;
} {
  return { engine: 'grid-2d', props };
}

export function mathVisual(props: MathStateStageProps): {
  engine: 'math-state';
  props: MathStateStageProps;
} {
  return { engine: 'math-state', props };
}

/**
 * Parse semicolon-separated integer matrix, e.g. "1,0; 1,1" or "1 0; 1 1".
 */
export function parseIntGrid(
  raw: string,
  opts: {
    minRows?: number;
    maxRows?: number;
    minCols?: number;
    maxCols?: number;
    minVal?: number;
    maxVal?: number;
  } = {}
): number[][] | null {
  const {
    minRows = 1,
    maxRows = 6,
    minCols = 1,
    maxCols = 6,
    minVal = 0,
    maxVal = 1023,
  } = opts;
  const rowsRaw = raw
    .trim()
    .split(/[;；\n]+/)
    .map((r) => r.trim())
    .filter(Boolean);
  if (rowsRaw.length < minRows || rowsRaw.length > maxRows) return null;

  const grid: number[][] = [];
  let cols = -1;
  for (const rStr of rowsRaw) {
    const toks = rStr
      .split(/[,，\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (toks.length < minCols || toks.length > maxCols) return null;
    if (cols === -1) cols = toks.length;
    else if (toks.length !== cols) return null;

    const row: number[] = [];
    for (const t of toks) {
      if (!/^-?\d+$/.test(t)) return null;
      const v = Number(t);
      if (!Number.isSafeInteger(v) || v < minVal || v > maxVal) return null;
      row.push(v);
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Parse semicolon-separated string rows with restricted alphabet, e.g. "(((; )(); ((); (()".
 */
export function parseCharGrid(
  raw: string,
  allowedRe: RegExp,
  opts: { minRows?: number; maxRows?: number; minCols?: number; maxCols?: number } = {}
): string[] | null {
  const { minRows = 1, maxRows = 6, minCols = 1, maxCols = 6 } = opts;
  const rows = raw
    .trim()
    .split(/[;；,\n]+/)
    .map((r) => r.trim())
    .filter(Boolean);
  if (rows.length < minRows || rows.length > maxRows) return null;
  const cols = rows[0].length;
  if (cols < minCols || cols > maxCols) return null;
  for (const r of rows) {
    if (r.length !== cols || !allowedRe.test(r)) return null;
  }
  return rows;
}

/**
 * Parse pairs like "0-1, 1-2" or "[0,1],[1,2]" or "0:1; 1:2".
 */
export function parsePairs(
  raw: string,
  opts: {
    allowEmpty?: boolean;
    maxPairs?: number;
    minVal?: number;
    maxVal?: number;
    forbidSelfLoop?: boolean;
  } = {}
): [number, number][] | null {
  const {
    allowEmpty = true,
    maxPairs = 12,
    minVal = 0,
    maxVal = 1_000_000_000,
    forbidSelfLoop = true,
  } = opts;
  const trimmed = raw.trim();
  if (!trimmed) return allowEmpty ? [] : null;

  const pairMatches = trimmed.match(/\[?\s*-?\d+\s*[-:,]\s*-?\d+\s*\]?/g);
  // Check whether cleaned tokens match cleanly by splitting on ; or ),( or ],[ or ,
  const pairs: [number, number][] = [];

  if (trimmed.includes('[')) {
    const cleaned = trimmed.replace(/\s+/g, '');
    if (!/^(\[-?\d+,-?\d+\])(,\[-?\d+,-?\d+\])*$/.test(cleaned)) return null;
    for (const m of cleaned.matchAll(/\[(-?\d+),(-?\d+)\]/g)) {
      const u = Number(m[1]);
      const v = Number(m[2]);
      if (u < minVal || u > maxVal || v < minVal || v > maxVal) return null;
      if (forbidSelfLoop && u === v) return null;
      pairs.push([u, v]);
    }
  } else {
    const tokens = trimmed
      .split(/[,，;；]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (!pairMatches || tokens.length === 0) return null;
    for (const tok of tokens) {
      const m = tok.match(/^(-?\d+)\s*(?:->|[-:\s])\s*(-?\d+)$/);
      if (!m) return null;
      const u = Number(m[1]);
      const v = Number(m[2]);
      if (u < minVal || u > maxVal || v < minVal || v > maxVal) return null;
      if (forbidSelfLoop && u === v) return null;
      pairs.push([u, v]);
    }
  }

  if (pairs.length > maxPairs) return null;
  if (!allowEmpty && pairs.length === 0) return null;
  return pairs;
}

export function fmtMatrix(mat: number[][]): string {
  return `[${mat.map((row) => `[${row.join(',')}]`).join(',')}]`;
}

export function fmtStrArray(arr: string[]): string {
  return `[${arr.map((s) => `"${s}"`).join(',')}]`;
}

export function fmtBoolArray(arr: boolean[]): string {
  return `[${arr.map((b) => (b ? 'true' : 'false')).join(',')}]`;
}

export function fmtIntArray(arr: number[]): string {
  return `[${arr.join(',')}]`;
}
