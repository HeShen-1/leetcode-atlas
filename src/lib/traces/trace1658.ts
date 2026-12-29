import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export const CODE_SPECS_1658: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 10, 14, 18],
    lineMap: {
      entry: 1,
      init: 4,
      earlyFail: 5,
      expand: 8,
      shrink: 10,
      hit: 14,
      return: 18,
    },
    code: `func minOperations(nums []int, x int) int {
    total := 0
    for _, v := range nums { total += v }
    target := total - x
    if target < 0 { return -1 }
    left, sum, maxLen := 0, 0, -1
    for right, v := range nums {
        sum += v
        for sum > target {
            sum -= nums[left]
            left++
        }
        if sum == target {
            maxLen = max(maxLen, right-left+1)
        }
    }
    if maxLen < 0 { return -1 }
    return len(nums) - maxLen
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 9, 12, 14],
    lineMap: {
      entry: 2,
      init: 3,
      earlyFail: 4,
      expand: 7,
      shrink: 9,
      hit: 12,
      return: 14,
    },
    code: `class Solution:
    def minOperations(self, nums: List[int], x: int) -> int:
        target = sum(nums) - x
        if target < 0: return -1
        left = cur = 0; max_len = -1
        for right, v in enumerate(nums):
            cur += v
            while cur > target:
                cur -= nums[left]
                left += 1
            if cur == target:
                max_len = max(max_len, right - left + 1)
        if max_len < 0: return -1
        return len(nums) - max_len`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 11, 14, 17],
    lineMap: {
      entry: 3,
      init: 5,
      earlyFail: 6,
      expand: 9,
      shrink: 11,
      hit: 14,
      return: 17,
    },
    code: `class Solution {
public:
    int minOperations(vector<int>& nums, int x) {
        int total = accumulate(nums.begin(), nums.end(), 0);
        int target = total - x;
        if (target < 0) return -1;
        int left = 0, sum = 0, maxLen = -1;
        for (int right = 0; right < (int)nums.size(); ++right) {
            sum += nums[right];
            while (sum > target) {
                sum -= nums[left++];
            }
            if (sum == target) {
                maxLen = max(maxLen, right - left + 1);
            }
        }
        return maxLen < 0 ? -1 : (int)nums.size() - maxLen;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 11, 14, 17],
    lineMap: {
      entry: 2,
      init: 5,
      earlyFail: 6,
      expand: 9,
      shrink: 11,
      hit: 14,
      return: 17,
    },
    code: `class Solution {
    public int minOperations(int[] nums, int x) {
        int total = 0;
        for (int v : nums) total += v;
        int target = total - x;
        if (target < 0) return -1;
        int left = 0, sum = 0, maxLen = -1;
        for (int right = 0; right < nums.length; right++) {
            sum += nums[right];
            while (sum > target) {
                sum -= nums[left++];
            }
            if (sum == target) {
                maxLen = Math.max(maxLen, right - left + 1);
            }
        }
        return maxLen < 0 ? -1 : nums.length - maxLen;
    }
}`,
  },
];

export interface MinOpsPreset1658 {
  id: string;
  label: string;
  numsText: string;
  xText: string;
}

export const PRESETS_1658: MinOpsPreset1658[] = [
  { id: 'ex1', label: '[1,1,4,2,3], x=5', numsText: '1, 1, 4, 2, 3', xText: '5' },
  { id: 'ex2', label: '[3,2,20,1,1,3], x=10', numsText: '3, 2, 20, 1, 1, 3', xText: '10' },
  { id: 'ex3', label: '[5,6,7,8,9], x=4', numsText: '5, 6, 7, 8, 9', xText: '4' },
];

export interface Trace1658Visual {
  nums: number[];
  x: number;
  total: number;
  target: number;
  left: number;
  right: number;
  windowSum: number;
  maxLen: number;
  bestRange: [number, number] | null;
  hitNow: boolean;
  shrinking: boolean;
  isReturn: boolean;
  answer: number | null;
}

export interface Trace1658Step {
  debug: DebuggerStep;
  visual: Trace1658Visual;
}

export function parseInput1658(
  numsRaw: string,
  xRaw: string
): { nums: number[]; x: number } | null {
  const tokens = numsRaw
    .trim()
    .split(/[\s,，]+/)
    .filter(Boolean);
  if (tokens.length < 1 || tokens.length > 9) return null;
  const nums: number[] = [];
  for (const tok of tokens) {
    if (!/^\d+$/.test(tok)) return null;
    const v = Number.parseInt(tok, 10);
    if (!Number.isSafeInteger(v) || v < 1 || v > 999) return null;
    nums.push(v);
  }
  const xStr = xRaw.trim();
  if (!/^\d+$/.test(xStr)) return null;
  const x = Number.parseInt(xStr, 10);
  if (!Number.isSafeInteger(x) || x < 1 || x > 9999) return null;
  return { nums, x };
}

export function generateTrace1658(numsRaw: string, xRaw: string): Trace1658Step[] {
  const parsed = parseInput1658(numsRaw, xRaw);
  if (!parsed) return [];
  const { nums, x } = parsed;
  const n = nums.length;
  const total = nums.reduce((a, b) => a + b, 0);
  const target = total - x;
  const steps: Trace1658Step[] = [];

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '入口',
      lineKey: 'entry',
      inlay: `n = ${n}, x = ${x}`,
      caption: `传入数组 $[${nums.join(', ')}]$ 与 $x = ${x}$，准备将「两端移除和为 $x$」转化为中间最长窗口。`,
      vars: [
        { name: 'n', value: String(n) },
        { name: 'x', value: String(x), changed: true, tone: 'pink' },
      ],
    },
    visual: {
      nums,
      x,
      total,
      target,
      left: 0,
      right: -1,
      windowSum: 0,
      maxLen: -1,
      bestRange: null,
      hitNow: false,
      shrinking: false,
      isReturn: false,
      answer: null,
    },
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '逆向转化',
      lineKey: 'init',
      inlay: `target = ${total} - ${x} = ${target}`,
      caption: `全数组和 $\\text{total} = ${total}$，等价于在中间找和恰为 $\\text{target} = ${total} - ${x} = ${target}$ 的最长连续子数组。`,
      vars: [
        { name: 'total', value: String(total), changed: true },
        { name: 'target', value: String(target), changed: true, tone: target < 0 ? 'pink' : 'sky' },
      ],
    },
    visual: {
      nums,
      x,
      total,
      target,
      left: 0,
      right: -1,
      windowSum: 0,
      maxLen: -1,
      bestRange: null,
      hitNow: false,
      shrinking: false,
      isReturn: false,
      answer: null,
    },
  });

  if (target < 0) {
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'earlyFail',
        inlay: 'target < 0 → return -1',
        caption: `所有元素之和 $${total} < x = ${x}$，即便全部移除也无法凑够，直接返回 $-1$。`,
        vars: [
          { name: 'target', value: String(target), tone: 'pink' },
        ],
        returnValue: '-1',
      },
      visual: {
        nums,
        x,
        total,
        target,
        left: 0,
        right: -1,
        windowSum: 0,
        maxLen: -1,
        bestRange: null,
        hitNow: false,
        shrinking: false,
        isReturn: true,
        answer: -1,
      },
    });
    return steps;
  }

  let left = 0;
  let sum = 0;
  let maxLen = -1;
  let bestRange: [number, number] | null = null;

  for (let right = 0; right < n; right++) {
    sum += nums[right];
    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `r = ${right}`,
        lineKey: 'expand',
        inlay: `sum += ${nums[right]} → ${sum}`,
        caption: `右指针纳入 $\\text{nums}[${right}] = ${nums[right]}$，中间保留窗口 $[${left}, ${right}]$ 的和变为 $${sum}$。`,
        vars: [
          { name: 'left', value: String(left) },
          { name: 'right', value: String(right), changed: true, tone: 'sky' },
          { name: 'sum', value: String(sum), changed: true, tone: sum > target ? 'pink' : 'sky' },
          { name: 'target', value: String(target) },
        ],
      },
      visual: {
        nums,
        x,
        total,
        target,
        left,
        right,
        windowSum: sum,
        maxLen,
        bestRange: bestRange ? [...bestRange] : null,
        hitNow: false,
        shrinking: false,
        isReturn: false,
        answer: null,
      },
    });

    while (sum > target && left <= right) {
      const removed = nums[left];
      sum -= removed;
      left++;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: '收缩',
          lineKey: 'shrink',
          inlay: `sum -= ${removed} → ${sum}, left = ${left}`,
          caption: `窗口和超过目标 $${target}$，将左端元素 $${removed}$ 划归外侧移除区，$\\text{left}$ 右移至 $${left}$，$\\text{sum} = ${sum}$。`,
          vars: [
            { name: 'left', value: String(left), changed: true, tone: 'pink' },
            { name: 'right', value: String(right) },
            { name: 'sum', value: String(sum), changed: true, tone: sum > target ? 'pink' : 'sky' },
            { name: 'target', value: String(target) },
          ],
        },
        visual: {
          nums,
          x,
          total,
          target,
          left,
          right,
          windowSum: sum,
          maxLen,
          bestRange: bestRange ? [...bestRange] : null,
          hitNow: false,
          shrinking: true,
          isReturn: false,
          answer: null,
        },
      });
    }

    if (sum === target) {
      const len = right - left + 1;
      const improved = len > maxLen;
      if (improved) {
        maxLen = len;
        bestRange = len > 0 ? [left, right] : null;
      }
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: '命中',
          lineKey: 'hit',
          inlay: `sum == ${target}, len = ${len} → 操作数 ${n - maxLen}`,
          caption: improved
            ? `窗口和恰等于 $${target}$！保留中间 $${len}$ 个元素，对应两端仅需移除 $${n - len}$ 个元素，刷新最优！`
            : `窗口和恰等于 $${target}$（长度 $${len} \\le ${maxLen}$），保持已有更长保留区间。`,
          vars: [
            { name: 'left', value: String(left) },
            { name: 'right', value: String(right) },
            { name: 'maxLen', value: String(maxLen), changed: improved, tone: 'emerald' },
            { name: 'n - maxLen', value: String(n - maxLen), changed: improved, tone: 'emerald' },
          ],
        },
        visual: {
          nums,
          x,
          total,
          target,
          left,
          right,
          windowSum: sum,
          maxLen,
          bestRange: bestRange ? [...bestRange] : null,
          hitNow: true,
          shrinking: false,
          isReturn: false,
          answer: null,
        },
      });
    }
  }

  const answer = maxLen < 0 ? -1 : n - maxLen;
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回',
      lineKey: 'return',
      inlay: `return ${answer}`,
      caption:
        answer === -1
          ? `未找到任何和为 $${target}$ 的中间子数组，无法将 $x = ${x}$ 减到 $0$，返回 $-1$。`
          : `最长保留中间子数组长度为 $${maxLen}$，故两端最少需移除 $${n} - ${maxLen} = ${answer}$ 个元素。`,
      vars: [
        { name: 'maxLen', value: String(maxLen) },
        { name: 'ans', value: String(answer), changed: true, tone: answer >= 0 ? 'emerald' : 'pink' },
      ],
      returnValue: String(answer),
    },
    visual: {
      nums,
      x,
      total,
      target,
      left: bestRange ? bestRange[0] : n,
      right: bestRange ? bestRange[1] : -1,
      windowSum: maxLen >= 0 ? target : 0,
      maxLen,
      bestRange: bestRange ? [...bestRange] : null,
      hitNow: maxLen >= 0,
      shrinking: false,
      isReturn: true,
      answer,
    },
  });

  return steps;
}
