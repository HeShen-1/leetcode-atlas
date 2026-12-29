import type { V2TraceFrame } from '../../types';
import type {
  LinearChipItem,
  StateMetricCard,
} from '../../../../components/flagships/engines/MathStateStage';

export function invalidFrame(message: string): V2TraceFrame[] {
  return [
    {
      debug: {
        stage: 'ENTRY',
        stageLabel: '输入校验',
        lineKey: 'entry',
        caption: message,
        vars: [],
      },
      visual: null,
    },
  ];
}

export function parseIntList(
  raw: string,
  opts: { minLen: number; maxLen: number; minVal: number; maxVal: number }
): number[] | null {
  const cleaned = raw.trim().replace(/^\[/, '').replace(/\]$/, '').trim();
  if (!cleaned) return null;
  const parts = cleaned.split(/\s*[,，]\s*|\s+/).filter(Boolean);
  if (parts.length < opts.minLen || parts.length > opts.maxLen) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^-?\d+$/.test(part)) return null;
    const val = Number(part);
    if (!Number.isSafeInteger(val) || val < opts.minVal || val > opts.maxVal) return null;
    nums.push(val);
  }
  return nums;
}

export function parseIntValue(raw: string, minVal: number, maxVal: number): number | null {
  const cleaned = raw.trim();
  if (!/^-?\d+$/.test(cleaned)) return null;
  const val = Number(cleaned);
  if (!Number.isSafeInteger(val) || val < minVal || val > maxVal) return null;
  return val;
}

export function parseIntPairs(
  raw: string,
  opts: { minLen: number; maxLen: number; minA: number; maxA: number; minB: number; maxB: number }
): [number, number][] | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const matches = [...cleaned.matchAll(/\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]/g)];
  let pairs: [number, number][] = [];
  if (matches.length > 0) {
    // Ensure input only contains valid bracket pairs and separators
    const remainder = cleaned.replace(/\[\s*-?\d+\s*,\s*-?\d+\s*\]/g, '').replace(/[\s,，[\]]/g, '');
    if (remainder.length > 0) return null;
    pairs = matches.map((m) => [Number(m[1]), Number(m[2])]);
  } else {
    const tokens = cleaned.split(/\s*[,，]\s*|\s+/).filter(Boolean);
    for (const tok of tokens) {
      const m = /^(-?\d+)\s*[:/]\s*(-?\d+)$/.exec(tok);
      if (!m) return null;
      pairs.push([Number(m[1]), Number(m[2])]);
    }
  }
  if (pairs.length < opts.minLen || pairs.length > opts.maxLen) return null;
  for (const [a, b] of pairs) {
    if (
      !Number.isSafeInteger(a) ||
      !Number.isSafeInteger(b) ||
      a < opts.minA ||
      a > opts.maxA ||
      b < opts.minB ||
      b > opts.maxB
    ) {
      return null;
    }
  }
  return pairs;
}

export function makeMathVisual(
  engine: 'interval-game' | 'math-state',
  props: {
    equationTex?: string | null;
    equationLabel?: string;
    sequence?: LinearChipItem[];
    cards?: StateMetricCard[];
    isReturn?: boolean;
  }
) {
  return {
    engine,
    props,
  } as const;
}

export function fmtArray(arr: number[]): string {
  return `[${arr.join(', ')}]`;
}
