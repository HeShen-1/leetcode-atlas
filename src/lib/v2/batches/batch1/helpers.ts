import type { DebuggerStep } from '../../../../components/debugger/types';
import type { V2TraceFrame } from '../../types';

export function parseIntList(
  raw: string,
  minLen: number,
  maxLen: number,
  minVal: number,
  maxVal: number
): number[] | null {
  const parts = raw
    .split(/[,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length < minLen || parts.length > maxLen) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^-?\d+$/.test(part)) return null;
    const v = Number(part);
    if (!Number.isSafeInteger(v) || v < minVal || v > maxVal) return null;
    nums.push(v);
  }
  return nums;
}

export function parseIntScalar(raw: string, minVal: number, maxVal: number): number | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const v = Number(trimmed);
  if (!Number.isSafeInteger(v) || v < minVal || v > maxVal) return null;
  return v;
}

export function parseLogPairs(
  raw: string,
  maxServerId: number,
  minLen: number,
  maxLen: number
): [number, number][] | null {
  const tokens = raw
    .split(/[,，;；\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (tokens.length < minLen || tokens.length > maxLen) return null;
  const res: [number, number][] = [];
  for (const token of tokens) {
    const m = /^(\d+)[:@](\d+)$/.exec(token);
    if (!m) return null;
    const sid = Number(m[1]);
    const t = Number(m[2]);
    if (sid < 1 || sid > maxServerId || t < 1 || t > 1000000) return null;
    res.push([sid, t]);
  }
  return res;
}

export function isValidBalancedParens(s: string): boolean {
  let bal = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') bal++;
    else if (s[i] === ')') {
      bal--;
      if (bal < 0) return false;
    } else {
      return false;
    }
  }
  return bal === 0 && s.length >= 2;
}

export function invalidFrame(caption: string): V2TraceFrame[] {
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

export function stackFrame(
  debug: DebuggerStep,
  props: {
    s: string;
    activeIdx: number;
    stack: number[];
    activeSpan?: [number, number] | null;
    boundaryIdx?: number;
    poppedIdx?: number | null;
    isReturn?: boolean;
  },
  extra?: Pick<V2TraceFrame, 'legend' | 'badges'>
): V2TraceFrame {
  return {
    debug,
    visual: {
      engine: 'stack',
      props: {
        s: props.s,
        activeIdx: props.activeIdx,
        stack: [...props.stack],
        activeSpan: props.activeSpan ? [props.activeSpan[0], props.activeSpan[1]] : null,
        boundaryIdx: props.boundaryIdx ?? -1,
        poppedIdx: props.poppedIdx ?? null,
        isReturn: props.isReturn ?? false,
      },
    },
    ...extra,
  };
}

export function slidingFrame(
  debug: DebuggerStep,
  props: {
    items: string[];
    left: number;
    right: number;
    collisionFrom?: number | null;
    outsideMode?: 'shrink-left' | 'outer-removed';
    windowTone?: 'sky' | 'pink' | 'emerald';
    getTileSubLabel?: (index: number, zone: 'window' | 'removed' | 'future') => string;
    showPointers?: boolean;
    isReturn?: boolean;
  },
  extra?: Pick<V2TraceFrame, 'legend' | 'badges'>
): V2TraceFrame {
  return {
    debug,
    visual: {
      engine: 'sliding-window',
      props: {
        items: props.items,
        left: props.left,
        right: props.right,
        collisionFrom: props.collisionFrom ?? null,
        outsideMode: props.outsideMode ?? 'shrink-left',
        windowTone: props.windowTone ?? 'sky',
        getTileSubLabel: props.getTileSubLabel,
        showPointers: props.showPointers ?? true,
        isReturn: props.isReturn ?? false,
      },
    },
    ...extra,
  };
}
