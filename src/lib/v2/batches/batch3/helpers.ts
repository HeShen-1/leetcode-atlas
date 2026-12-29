import type { DebuggerStep } from '../../../../components/debugger/types';
import type { MathStateStageProps } from '../../../../components/flagships/engines/MathStateStage';
import type { V2TraceFrame } from '../../types';

export function parseIntArray(
  raw: string,
  opts: {
    minLen?: number;
    maxLen?: number;
    minVal?: number;
    maxVal?: number;
    distinct?: boolean;
    nonDecreasing?: boolean;
  } = {}
): number[] | null {
  const {
    minLen = 1,
    maxLen = 14,
    minVal = -100000,
    maxVal = 100000,
    distinct = false,
    nonDecreasing = false,
  } = opts;
  const trimmed = raw.trim();
  if (trimmed === '') {
    return minLen === 0 ? [] : null;
  }
  const tokens = trimmed.split(/[\s,，]+/).filter(Boolean);
  if (tokens.length < minLen || tokens.length > maxLen) return null;
  const out: number[] = [];
  const seen = new Set<number>();
  for (const tok of tokens) {
    if (!/^-?\d+$/.test(tok)) return null;
    const v = Number.parseInt(tok, 10);
    if (!Number.isSafeInteger(v) || v < minVal || v > maxVal) return null;
    if (distinct) {
      if (seen.has(v)) return null;
      seen.add(v);
    }
    if (nonDecreasing && out.length > 0 && v < out[out.length - 1]) {
      return null;
    }
    out.push(v);
  }
  return out;
}

export function parseSingleInt(
  raw: string,
  opts: { min?: number; max?: number } = {}
): number | null {
  const { min = -100000, max = 100000 } = opts;
  const s = raw.trim();
  if (!/^-?\d+$/.test(s)) return null;
  const v = Number.parseInt(s, 10);
  if (!Number.isSafeInteger(v) || v < min || v > max) return null;
  return v;
}

export function parseWordArray(
  raw: string,
  opts: { minLen?: number; maxLen?: number; maxWordLen?: number } = {}
): string[] | null {
  const { minLen = 1, maxLen = 10, maxWordLen = 20 } = opts;
  const tokens = raw
    .trim()
    .split(/[\s,，]+/)
    .filter(Boolean);
  if (tokens.length < minLen || tokens.length > maxLen) return null;
  for (const tok of tokens) {
    if (!/^[a-z]+$/.test(tok) || tok.length > maxWordLen) return null;
  }
  return tokens;
}

export function formatArray(arr: (number | string)[]): string {
  return `[${arr.join(', ')}]`;
}

export function makeLinearFrame(
  debug: DebuggerStep,
  props: MathStateStageProps,
  extra?: {
    legend?: V2TraceFrame['legend'];
    badges?: V2TraceFrame['badges'];
  }
): V2TraceFrame {
  return {
    debug,
    visual: {
      engine: 'array-linear',
      props,
    },
    ...(extra?.legend ? { legend: extra.legend } : {}),
    ...(extra?.badges ? { badges: extra.badges } : {}),
  };
}
