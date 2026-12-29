import type { DebuggerLang, DebuggerStep, LanguageSourceSpec } from '../../../../components/debugger/types';
import type {
  LinearChipItem,
  MathStateStageProps,
  StateMetricCard,
} from '../../../../components/flagships/engines/MathStateStage';
import type { V2TraceFrame } from '../../types';

export type AnnotatedLine = string | readonly [string, ...string[]];

/**
 * Compile annotated source lines into a clean LanguageSourceSpec with guaranteed
 * 1-based lineMap alignment and breakpoints.
 */
export function buildLangSpec(
  lang: DebuggerLang,
  filename: string,
  badge: string,
  lines: readonly AnnotatedLine[],
  breakpointKeys: readonly string[]
): LanguageSourceSpec {
  const rawLines: string[] = [];
  const lineMap: Record<string, number> = {};

  lines.forEach((entry, idx) => {
    const lineNo = idx + 1;
    if (typeof entry === 'string') {
      rawLines.push(entry);
    } else {
      const [text, ...keys] = entry;
      rawLines.push(text);
      for (const k of keys) {
        lineMap[k] = lineNo;
      }
    }
  });

  const breakpoints = breakpointKeys
    .map((k) => lineMap[k])
    .filter((n): n is number => typeof n === 'number');

  return {
    lang,
    filename,
    badge,
    code: rawLines.join('\n'),
    breakpoints,
    lineMap,
  };
}

export function parseIntArray(
  raw: string | undefined,
  opts: { minLen?: number; maxLen?: number; minVal?: number; maxVal?: number } = {}
): number[] | null {
  const { minLen = 1, maxLen = 16, minVal = -1_000_000_000, maxVal = 1_000_000_000 } = opts;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/^\[/, '').replace(/\]$/, '').trim();
  if (!trimmed) return null;
  const parts = trimmed.split(/[\s,]+/).filter(Boolean);
  if (parts.length < minLen || parts.length > maxLen) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^-?\d+$/.test(part)) return null;
    const n = Number(part);
    if (!Number.isSafeInteger(n) || n < minVal || n > maxVal) return null;
    nums.push(n);
  }
  return nums;
}

export function parseIntScalar(
  raw: string | undefined,
  opts: { min?: number; max?: number } = {}
): number | null {
  const { min = -1_000_000_000, max = 1_000_000_000 } = opts;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  if (!Number.isSafeInteger(n) || n < min || n > max) return null;
  return n;
}

export function parseLowerString(
  raw: string | undefined,
  opts: { minLen?: number; maxLen?: number } = {}
): string | null {
  const { minLen = 1, maxLen = 16 } = opts;
  if (typeof raw !== 'string') return null;
  const s = raw.trim().replace(/^["']|["']$/g, '');
  if (s.length < minLen || s.length > maxLen) return null;
  if (!/^[a-z]+$/.test(s)) return null;
  return s;
}

export function parseBinaryString(
  raw: string | undefined,
  opts: { minLen?: number; maxLen?: number } = {}
): string | null {
  const { minLen = 1, maxLen = 16 } = opts;
  if (typeof raw !== 'string') return null;
  const s = raw.trim().replace(/^["']|["']$/g, '');
  if (s.length < minLen || s.length > maxLen) return null;
  if (!/^[01]+$/.test(s)) return null;
  return s;
}

export function fmtArr(arr: readonly number[]): string {
  return `[${arr.join(', ')}]`;
}

export function fmtStr(s: string): string {
  return `"${s}"`;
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

export function seqFromNums(
  nums: readonly number[],
  decorate?: (val: number, idx: number) => Partial<LinearChipItem>
): LinearChipItem[] {
  return nums.map((val, idx) => ({
    value: String(val),
    sub: `[${idx}]`,
    tone: 'neutral',
    ...(decorate ? decorate(val, idx) : {}),
  }));
}

export function seqFromStr(
  s: string,
  decorate?: (ch: string, idx: number) => Partial<LinearChipItem>
): LinearChipItem[] {
  return Array.from(s).map((ch, idx) => ({
    value: ch,
    sub: `[${idx}]`,
    tone: 'neutral',
    ...(decorate ? decorate(ch, idx) : {}),
  }));
}

export function metricCard(
  label: string,
  value: string,
  tone: StateMetricCard['tone'] = 'neutral',
  sub?: string
): StateMetricCard {
  return sub !== undefined ? { label, value, tone, sub } : { label, value, tone };
}
