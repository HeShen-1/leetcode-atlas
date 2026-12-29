import type { DebuggerLang, LanguageSourceSpec } from '../../../../components/debugger/types';
import type { TreeHeapNode } from '../../../../components/flagships/engines/TreeHeapStage';
import type { MathStateTone } from '../../../../components/flagships/engines/MathStateStage';

export type TaggedLine =
  | string
  | readonly [code: string, keys?: string | readonly string[], breakpoint?: boolean];

/**
 * Builds a LanguageSourceSpec with guaranteed 1-based lineMap and breakpoints
 * aligned to the exact code lines.
 */
export function makeCodeSpec(
  lang: DebuggerLang,
  filename: string,
  badge: string,
  lines: readonly TaggedLine[]
): LanguageSourceSpec {
  const codeLines: string[] = [];
  const lineMap: Record<string, number> = {};
  const breakpoints: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    const item = lines[i];
    const lineNo = i + 1;
    if (typeof item === 'string') {
      codeLines.push(item);
    } else {
      const [code, keys, bp] = item;
      codeLines.push(code);
      if (typeof keys === 'string') {
        lineMap[keys] = lineNo;
      } else if (Array.isArray(keys)) {
        for (const k of keys) {
          lineMap[k] = lineNo;
        }
      }
      if (bp) {
        breakpoints.push(lineNo);
      }
    }
  }

  return {
    lang,
    filename,
    badge,
    code: codeLines.join('\n'),
    breakpoints,
    lineMap,
  };
}

export function parseIntStrict(raw: string | undefined, minVal: number, maxVal: number): number | null {
  const s = (raw ?? '').trim();
  if (!/^-?\d+$/.test(s)) return null;
  const v = Number.parseInt(s, 10);
  if (!Number.isSafeInteger(v) || v < minVal || v > maxVal) return null;
  return v;
}

export function parseIntList(
  raw: string | undefined,
  minLen: number,
  maxLen: number,
  minVal = -1_000_000,
  maxVal = 1_000_000
): number[] | null {
  const cleaned = (raw ?? '').trim().replace(/^\[|\]$/g, '');
  if (!cleaned) return minLen === 0 ? [] : null;
  const tokens = cleaned.split(/[\s,，]+/).filter(Boolean);
  if (tokens.length < minLen || tokens.length > maxLen) return null;
  const res: number[] = [];
  for (const tok of tokens) {
    const v = parseIntStrict(tok, minVal, maxVal);
    if (v === null) return null;
    res.push(v);
  }
  return res;
}

export function parseTupleList(
  raw: string | undefined,
  tupleLen: number,
  minCount: number,
  maxCount: number
): number[][] | null {
  const s = (raw ?? '').trim();
  if (!s) return minCount === 0 ? [] : null;

  // Support both "[1,2],[3,4]" and "1-2, 3-4" formats
  const bracketMatches = Array.from(s.matchAll(/\[([^\]]+)\]/g));
  const groups: string[] =
    bracketMatches.length > 0
      ? bracketMatches.map((m) => m[1])
      : s.split(/[;,；，]+/).map((p) => p.trim()).filter(Boolean);

  if (groups.length < minCount || groups.length > maxCount) return null;
  const out: number[][] = [];
  for (const g of groups) {
    const nums = g
      .trim()
      .split(/[\s,:\-]+/)
      .filter(Boolean);
    // Re-parse allowing negative numbers if comma/space separated
    const parts = g.includes(',') || /\s/.test(g.trim())
      ? g.trim().split(/[\s,]+/).filter(Boolean)
      : nums;
    if (parts.length !== tupleLen) return null;
    const row: number[] = [];
    for (const p of parts) {
      const v = parseIntStrict(p, -1_000_000_000, 1_000_000_000);
      if (v === null) return null;
      row.push(v);
    }
    out.push(row);
  }
  return out;
}

export function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function lcmBig(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return (a / gcdBig(a, b)) * b;
}

export interface HeapVisualEntry {
  label: string;
  sub?: string;
  tone?: MathStateTone;
  pointer?: string;
}

/**
 * Converts a 0-indexed binary heap array into TreeHeapNode[] (capped to 15 nodes = depth <= 3
 * for crisp SVG layout). Always returns at least 1 placeholder node if empty.
 */
export function buildHeapNodes(
  entries: HeapVisualEntry[],
  emptyLabel = '∅',
  emptySub = '空堆'
): TreeHeapNode[] {
  if (entries.length === 0) {
    return [{ id: 'empty', label: emptyLabel, sub: emptySub, parentId: null, tone: 'neutral' }];
  }
  const capped = entries.slice(0, 15);
  return capped.map((item, idx) => ({
    id: `h-${idx}`,
    label: item.label,
    sub: item.sub,
    parentId: idx === 0 ? null : `h-${Math.floor((idx - 1) / 2)}`,
    side: idx === 0 ? undefined : idx % 2 === 1 ? 'left' : 'right',
    tone: item.tone ?? 'neutral',
    pointer: item.pointer,
  }));
}

export function formatIntArray(arr: readonly number[]): string {
  return `[${arr.join(', ')}]`;
}

export function formatBoolArray(arr: readonly boolean[]): string {
  return `[${arr.map((v) => (v ? 'true' : 'false')).join(', ')}]`;
}
