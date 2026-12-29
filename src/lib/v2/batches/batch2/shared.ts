import type { DebuggerStep } from '../../../../components/debugger/types';
import type { MathStateStageProps } from '../../../../components/flagships/engines/MathStateStage';
import type { V2TraceFrame } from '../../types';

export interface IntListOptions {
  minLen?: number;
  maxLen?: number;
  minVal?: number;
  maxVal?: number;
  unique?: boolean;
}

export function parseIntStrict(raw: string, minVal = -1_000_000_000, maxVal = 1_000_000_000): number | null {
  const s = raw.trim();
  if (!/^-?\d+$/.test(s)) return null;
  const v = Number.parseInt(s, 10);
  if (!Number.isSafeInteger(v) || v < minVal || v > maxVal) return null;
  return v;
}

export function parseIntList(raw: string, opts: IntListOptions = {}): number[] | null {
  const {
    minLen = 1,
    maxLen = 20,
    minVal = -100_000,
    maxVal = 100_000,
    unique = false,
  } = opts;
  const cleaned = raw.trim().replace(/^\[/, '').replace(/\]$/, '').trim();
  if (!cleaned) return minLen === 0 ? [] : null;
  const tokens = cleaned.split(/[\s,，]+/).filter(Boolean);
  if (tokens.length < minLen || tokens.length > maxLen) return null;
  const out: number[] = [];
  const seen = new Set<number>();
  for (const tok of tokens) {
    if (!/^-?\d+$/.test(tok)) return null;
    const v = Number.parseInt(tok, 10);
    if (!Number.isSafeInteger(v) || v < minVal || v > maxVal) return null;
    if (unique) {
      if (seen.has(v)) return null;
      seen.add(v);
    }
    out.push(v);
  }
  return out;
}

export function parseIntPairs(
  raw: string,
  opts: {
    minPairs?: number;
    maxPairs?: number;
    minA?: number;
    maxA?: number;
    minB?: number;
    maxB?: number;
  } = {}
): [number, number][] | null {
  const {
    minPairs = 1,
    maxPairs = 20,
    minA = -1_000_000,
    maxA = 1_000_000,
    minB = -1_000_000,
    maxB = 1_000_000,
  } = opts;
  const trimmed = raw.trim();
  if (!trimmed) return minPairs === 0 ? [] : null;

  // Accept formats like "1:3, 4:7, 6:1" or "1,3; 4,7; 6,1" or "1->3, 4->7"
  const parts = trimmed.includes(';')
    ? trimmed.split(';').map((s) => s.trim()).filter(Boolean)
    : trimmed.split(/[,，]+/).map((s) => s.trim()).filter(Boolean);

  if (parts.length < minPairs || parts.length > maxPairs) return null;
  const out: [number, number][] = [];
  for (const part of parts) {
    const cleaned = part.replace(/^[\[(]/, '').replace(/[\])]$/, '').trim();
    const pair = cleaned.split(/\s*(?:->|:|,|\s+)\s*/).filter(Boolean);
    if (pair.length !== 2) return null;
    const a = parseIntStrict(pair[0], minA, maxA);
    const b = parseIntStrict(pair[1], minB, maxB);
    if (a === null || b === null) return null;
    out.push([a, b]);
  }
  return out;
}

export function fmtIntArr(arr: number[]): string {
  return `[${arr.join(', ')}]`;
}

export function fmtStrArr(arr: string[]): string {
  return `[${arr.map((s) => `"${s}"`).join(', ')}]`;
}

export function fmtFloat(v: number): string {
  return Number.isInteger(v) ? `${v}.0` : String(Number(v.toFixed(5)));
}

export function fmtFloatArr(arr: number[]): string {
  return `[${arr.map(fmtFloat).join(', ')}]`;
}

export function mathFrame(
  debug: DebuggerStep,
  props: MathStateStageProps,
  extra?: {
    legend?: V2TraceFrame['legend'];
    badges?: V2TraceFrame['badges'];
  }
): V2TraceFrame {
  return {
    debug,
    visual: { engine: 'math-state', props },
    legend: extra?.legend,
    badges: extra?.badges,
  };
}
