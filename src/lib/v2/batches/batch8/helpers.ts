import type { DebugStage, DebuggerStep, WatchVar } from '../../../../components/debugger/types';
import type { MathStateStageProps } from '../../../../components/flagships/engines/MathStateStage';
import type { V2TraceFrame } from '../../types';

export interface FrameInput {
  stage: DebugStage;
  stageLabel: string;
  lineKey: string;
  inlay?: string;
  caption: string;
  vars: WatchVar[];
  returnValue?: string;
  visual: MathStateStageProps;
  legend?: { label: string; tone: 'sky' | 'pink' | 'emerald' }[];
  badges?: { label: string; value: string; tone?: 'sky' | 'pink' | 'emerald' | 'neutral' }[];
}

export function makeMathFrame(input: FrameInput): V2TraceFrame {
  const debug: DebuggerStep = {
    stage: input.stage,
    stageLabel: input.stageLabel,
    lineKey: input.lineKey,
    inlay: input.inlay,
    caption: input.caption,
    vars: input.vars,
    returnValue: input.returnValue,
  };
  return {
    debug,
    visual: {
      engine: 'math-state',
      props: input.visual,
    },
    legend: input.legend,
    badges: input.badges,
  };
}

export function parseStrictInt(raw: string | undefined, min: number, max: number): number | null {
  if (raw === undefined) return null;
  const s = raw.trim();
  if (!/^-?\d+$/.test(s)) return null;
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n < min || n > max) return null;
  return n;
}

export function parseIntArray(
  raw: string | undefined,
  opts: { minLen?: number; maxLen?: number; minVal?: number; maxVal?: number } = {}
): number[] | null {
  if (raw === undefined) return null;
  const trimmed = raw.trim().replace(/^\[/, '').replace(/\]$/, '').trim();
  if (!trimmed) {
    return (opts.minLen ?? 1) === 0 ? [] : null;
  }
  const parts = trimmed.split(/[\s,]+/).filter(Boolean);
  if (opts.minLen !== undefined && parts.length < opts.minLen) return null;
  if (opts.maxLen !== undefined && parts.length > opts.maxLen) return null;
  const out: number[] = [];
  for (const p of parts) {
    if (!/^-?\d+$/.test(p)) return null;
    const v = Number(p);
    if (!Number.isSafeInteger(v)) return null;
    if (opts.minVal !== undefined && v < opts.minVal) return null;
    if (opts.maxVal !== undefined && v > opts.maxVal) return null;
    out.push(v);
  }
  return out;
}

export function toBits(value: number, width: number): string {
  const nonNeg = value < 0 ? 0 : value;
  return nonNeg.toString(2).padStart(width, '0').slice(-width);
}

export function bitIndicesOfOne(bits: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') out.push(i);
  }
  return out;
}

export function isDistinct(arr: number[]): boolean {
  return new Set(arr).size === arr.length;
}

export function isPermutationRange(arr: number[], start: number): boolean {
  const n = arr.length;
  const seen = new Set<number>();
  for (const v of arr) {
    if (v < start || v >= start + n || seen.has(v)) return false;
    seen.add(v);
  }
  return seen.size === n;
}

export function formatQuote(s: string): string {
  return JSON.stringify(s);
}
