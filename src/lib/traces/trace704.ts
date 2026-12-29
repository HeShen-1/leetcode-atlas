import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export const CODE_SPECS_704: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 6, 9, 13],
    lineMap: {
      entry: 1,
      init: 2,
      mid: 4,
      found: 6,
      goRight: 8,
      goLeft: 10,
      notFound: 13,
    },
    code: `func search(nums []int, target int) int {
    left, right := 0, len(nums)-1
    for left <= right {
        mid := left + (right-left)/2
        if nums[mid] == target {
            return mid
        } else if nums[mid] < target {
            left = mid + 1
        } else {
            right = mid - 1
        }
    }
    return -1
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 7, 9, 12],
    lineMap: {
      entry: 2,
      init: 3,
      mid: 5,
      found: 7,
      goRight: 9,
      goLeft: 11,
      notFound: 12,
    },
    code: `class Solution:
    def search(self, nums: List[int], target: int) -> int:
        left, right = 0, len(nums) - 1
        while left <= right:
            mid = left + (right - left) // 2
            if nums[mid] == target:
                return mid
            elif nums[mid] < target:
                left = mid + 1
            else:
                right = mid - 1
        return -1`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 8, 10, 14],
    lineMap: {
      entry: 3,
      init: 4,
      mid: 6,
      found: 8,
      goRight: 10,
      goLeft: 12,
      notFound: 15,
    },
    code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int left = 0, right = (int)nums.size() - 1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) {
                return mid;
            } else if (nums[mid] < target) {
                left = mid + 1;
            } else {
                right = mid - 1;
            }
        }
        return -1;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 7, 9, 14],
    lineMap: {
      entry: 2,
      init: 3,
      mid: 5,
      found: 7,
      goRight: 9,
      goLeft: 11,
      notFound: 14,
    },
    code: `class Solution {
    public int search(int[] nums, int target) {
        int left = 0, right = nums.length - 1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) {
                return mid;
            } else if (nums[mid] < target) {
                left = mid + 1;
            } else {
                right = mid - 1;
            }
        }
        return -1;
    }
}`,
  },
];

export interface BinarySearchPreset704 {
  id: string;
  label: string;
  numsText: string;
  targetText: string;
}

export const PRESETS_704: BinarySearchPreset704[] = [
  { id: 'ex1', label: '[-1,0,3,5,9,12], 9', numsText: '-1, 0, 3, 5, 9, 12', targetText: '9' },
  { id: 'ex2', label: '[-1,0,3,5,9,12], 2', numsText: '-1, 0, 3, 5, 9, 12', targetText: '2' },
  { id: 'ex3', label: '[1,3,5,7,9,11,13,15], 13', numsText: '1, 3, 5, 7, 9, 11, 13, 15', targetText: '13' },
];

export interface Trace704Visual {
  nums: number[];
  target: number;
  left: number;
  right: number;
  mid: number | null;
  comparison: 'lt' | 'gt' | 'eq' | null;
  foundIdx: number | null;
  discardedSide: 'left' | 'right' | null;
  stepCount: number;
  isReturn: boolean;
}

export interface Trace704Step {
  debug: DebuggerStep;
  visual: Trace704Visual;
}

export function parseInput704(
  numsRaw: string,
  targetRaw: string
): { nums: number[]; target: number } | null {
  const tokens = numsRaw
    .trim()
    .split(/[\s,，]+/)
    .filter(Boolean);
  if (tokens.length < 1 || tokens.length > 10) return null;
  const nums: number[] = [];
  for (const tok of tokens) {
    if (!/^-?\d+$/.test(tok)) return null;
    const v = Number.parseInt(tok, 10);
    if (!Number.isSafeInteger(v) || Math.abs(v) > 9999) return null;
    nums.push(v);
  }
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] <= nums[i - 1]) return null; // strictly ascending
  }
  const tStr = targetRaw.trim();
  if (!/^-?\d+$/.test(tStr)) return null;
  const target = Number.parseInt(tStr, 10);
  if (!Number.isSafeInteger(target) || Math.abs(target) > 9999) return null;
  return { nums, target };
}

export function generateTrace704(numsRaw: string, targetRaw: string): Trace704Step[] {
  const parsed = parseInput704(numsRaw, targetRaw);
  if (!parsed) return [];
  const { nums, target } = parsed;
  const n = nums.length;
  const steps: Trace704Step[] = [];

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '入口',
      lineKey: 'entry',
      inlay: `n = ${n}, target = ${target}`,
      caption: `传入升序数组 $[${nums.join(', ')}]$ 与目标值 $${target}$，准备在闭区间 $[\\text{left}, \\text{right}]$ 内二分查找。`,
      vars: [
        { name: 'n', value: String(n) },
        { name: 'target', value: String(target), changed: true, tone: 'sky' },
      ],
    },
    visual: {
      nums,
      target,
      left: 0,
      right: n - 1,
      mid: null,
      comparison: null,
      foundIdx: null,
      discardedSide: null,
      stepCount: 0,
      isReturn: false,
    },
  });

  let left = 0;
  let right = n - 1;
  let probes = 0;

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化',
      lineKey: 'init',
      inlay: `left = 0, right = ${right}`,
      caption: `设定初始搜索闭区间 $[0, ${right}]$，包含全部 $${n}$ 个候选下标。`,
      vars: [
        { name: 'left', value: '0', changed: true, tone: 'sky' },
        { name: 'right', value: String(right), changed: true, tone: 'sky' },
        { name: 'target', value: String(target) },
      ],
    },
    visual: {
      nums,
      target,
      left,
      right,
      mid: null,
      comparison: null,
      foundIdx: null,
      discardedSide: null,
      stepCount: 0,
      isReturn: false,
    },
  });

  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    probes++;
    const midVal = nums[mid];
    const cmp: 'lt' | 'gt' | 'eq' =
      midVal === target ? 'eq' : midVal < target ? 'lt' : 'gt';

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `第 ${probes} 次探测`,
        lineKey: 'mid',
        inlay: `mid = ${mid}, nums[${mid}] = ${midVal} ${
          cmp === 'eq' ? '==' : cmp === 'lt' ? '<' : '>'
        } ${target}`,
        caption:
          cmp === 'eq'
            ? `取中点 $\\text{mid} = ${mid}$，探测到 $\\text{nums}[${mid}] = ${midVal} = \\text{target}$，精准命中！`
            : cmp === 'lt'
              ? `取中点 $\\text{mid} = ${mid}$，$\\text{nums}[${mid}] = ${midVal} < ${target}$，左半区间 $[${left}, ${mid}]$ 全部偏小可整段排除。`
              : `取中点 $\\text{mid} = ${mid}$，$\\text{nums}[${mid}] = ${midVal} > ${target}$，右半区间 $[${mid}, ${right}]$ 全部偏大可整段排除。`,
        vars: [
          { name: 'left', value: String(left) },
          { name: 'right', value: String(right) },
          { name: 'mid', value: String(mid), changed: true, tone: cmp === 'eq' ? 'emerald' : 'sky' },
          { name: `nums[${mid}]`, value: String(midVal), changed: true, tone: cmp === 'eq' ? 'emerald' : 'sky' },
        ],
      },
      visual: {
        nums,
        target,
        left,
        right,
        mid,
        comparison: cmp,
        foundIdx: cmp === 'eq' ? mid : null,
        discardedSide: null,
        stepCount: probes,
        isReturn: false,
      },
    });

    if (cmp === 'eq') {
      steps.push({
        debug: {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'found',
          inlay: `return ${mid}`,
          caption: `仅用 $${probes}$ 次折半探测即命中目标值 $${target}$，返回下标 $${mid}$。`,
          vars: [
            { name: 'mid', value: String(mid), changed: true, tone: 'emerald' },
            { name: 'probes', value: String(probes) },
          ],
          returnValue: String(mid),
        },
        visual: {
          nums,
          target,
          left,
          right,
          mid,
          comparison: 'eq',
          foundIdx: mid,
          discardedSide: null,
          stepCount: probes,
          isReturn: true,
        },
      });
      return steps;
    }

    if (cmp === 'lt') {
      left = mid + 1;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: '砍左半',
          lineKey: 'goRight',
          inlay: `left = ${mid} + 1 = ${left}`,
          caption: `左边界收缩为 $\\text{left} = ${left}$，搜索区间减半为 ${
            left <= right ? `$[${left}, ${right}]$` : '空区间'
          }。`,
          vars: [
            { name: 'left', value: String(left), changed: true, tone: 'pink' },
            { name: 'right', value: String(right) },
            { name: 'target', value: String(target) },
          ],
        },
        visual: {
          nums,
          target,
          left,
          right,
          mid: null,
          comparison: null,
          foundIdx: null,
          discardedSide: 'left',
          stepCount: probes,
          isReturn: false,
        },
      });
    } else {
      right = mid - 1;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: '砍右半',
          lineKey: 'goLeft',
          inlay: `right = ${mid} - 1 = ${right}`,
          caption: `右边界收缩为 $\\text{right} = ${right}$，搜索区间减半为 ${
            left <= right ? `$[${left}, ${right}]$` : '空区间'
          }。`,
          vars: [
            { name: 'left', value: String(left) },
            { name: 'right', value: String(right), changed: true, tone: 'pink' },
            { name: 'target', value: String(target) },
          ],
        },
        visual: {
          nums,
          target,
          left,
          right,
          mid: null,
          comparison: null,
          foundIdx: null,
          discardedSide: 'right',
          stepCount: probes,
          isReturn: false,
        },
      });
    }
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回',
      lineKey: 'notFound',
      inlay: 'left > right → return -1',
      caption: `区间收缩为空（$\\text{left} = ${left} > \\text{right} = ${right}$），目标值 $${target}$ 不在数组中，返回 $-1$。`,
      vars: [
        { name: 'left', value: String(left), tone: 'pink' },
        { name: 'right', value: String(right), tone: 'pink' },
      ],
      returnValue: '-1',
    },
    visual: {
      nums,
      target,
      left,
      right,
      mid: null,
      comparison: null,
      foundIdx: null,
      discardedSide: null,
      stepCount: probes,
      isReturn: true,
    },
  });

  return steps;
}
