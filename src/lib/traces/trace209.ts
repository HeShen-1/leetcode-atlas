import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export interface MinSubarray209Visual {
  nums: number[];
  target: number;
  left: number;
  right: number;
  windowSum: number;
  bestLen: number | null;
  bestRange: [number, number] | null;
  validNow: boolean;
  answer: number | null;
  isReturn: boolean;
}

export interface Trace209Step {
  debug: DebuggerStep;
  visual: MinSubarray209Visual | null;
}

export interface Preset209 {
  id: string;
  label: string;
  numsText: string;
  targetText: string;
}

export const PRESETS_209: Preset209[] = [
  { id: 'ex1', label: '[2,3,1,2,4,3], s=7', numsText: '2, 3, 1, 2, 4, 3', targetText: '7' },
  { id: 'ex2', label: '[1,4,4], s=4', numsText: '1, 4, 4', targetText: '4' },
  { id: 'ex3', label: '[1,1,1,1,1], s=11', numsText: '1, 1, 1, 1, 1', targetText: '11' },
];

export const CODE_SPECS_209: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 8, 12],
    lineMap: {
      entry: 1,
      init: 2,
      expand: 4,
      record: 6,
      shrink: 8,
      returnZero: 11,
      return: 12,
    },
    code: `func minSubArrayLen(target int, nums []int) int {
    left, sum, ans := 0, 0, len(nums)+1
    for right, v := range nums {
        sum += v
        for sum >= target {
            ans = min(ans, right-left+1)
            sum -= nums[left]
            left++
        }
    }
    if ans > len(nums) { return 0 }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 8, 9],
    lineMap: {
      entry: 1,
      init: 2,
      expand: 4,
      record: 6,
      shrink: 8,
      returnZero: 9,
      return: 9,
    },
    code: `def minSubArrayLen(target: int, nums: list[int]) -> int:
    left, cur_sum, ans = 0, 0, len(nums) + 1
    for right, v in enumerate(nums):
        cur_sum += v
        while cur_sum >= target:
            ans = min(ans, right - left + 1)
            cur_sum -= nums[left]
            left += 1
    return 0 if ans > len(nums) else ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 7, 10],
    lineMap: {
      entry: 1,
      init: 2,
      expand: 4,
      record: 6,
      shrink: 7,
      returnZero: 10,
      return: 10,
    },
    code: `int minSubArrayLen(int target, vector<int>& nums) {
    int left = 0, sum = 0, ans = nums.size() + 1;
    for (int right = 0; right < (int)nums.size(); ++right) {
        sum += nums[right];
        while (sum >= target) {
            ans = min(ans, right - left + 1);
            sum -= nums[left++];
        }
    }
    return ans > (int)nums.size() ? 0 : ans;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 7, 10],
    lineMap: {
      entry: 1,
      init: 2,
      expand: 4,
      record: 6,
      shrink: 7,
      returnZero: 10,
      return: 10,
    },
    code: `public int minSubArrayLen(int target, int[] nums) {
    int left = 0, sum = 0, ans = nums.length + 1;
    for (int right = 0; right < nums.length; right++) {
        sum += nums[right];
        while (sum >= target) {
            ans = Math.min(ans, right - left + 1);
            sum -= nums[left++];
        }
    }
    return ans > nums.length ? 0 : ans;
}`,
  },
];

export function parseInput209(
  numsRaw: string,
  targetRaw: string
): { nums: number[]; target: number } | null {
  const parts = numsRaw
    .split(/[,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > 9) return null;
  const nums: number[] = [];
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    const v = Number(p);
    if (v < 1 || v > 999) return null;
    nums.push(v);
  }
  const tTrim = targetRaw.trim();
  if (!/^\d+$/.test(tTrim)) return null;
  const target = Number(tTrim);
  if (target < 1 || target > 9999) return null;
  return { nums, target };
}

export function generateTrace209(numsRaw: string, targetRaw: string): Trace209Step[] {
  const parsed = parseInput209(numsRaw, targetRaw);
  if (!parsed) {
    return [
      {
        debug: {
          stage: 'ENTRY',
          stageLabel: '输入校验',
          lineKey: 'entry',
          caption: '请输入 $1 \\sim 9$ 个正整数与正整数 $\\text{target}$。',
          vars: [],
        },
        visual: null,
      },
    ];
  }

  const { nums, target } = parsed;
  const n = nums.length;
  const steps: Trace209Step[] = [];

  let left = 0;
  let sum = 0;
  let bestLen: number | null = null;
  let bestRange: [number, number] | null = null;

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化指针',
      lineKey: 'init',
      inlay: `left = 0, sum = 0, ans = ∞`,
      caption: `初始化空窗口：因为数组全为正整数，右扩必增和、左缩必减和，可用滑动窗口 $O(n)$ 寻找最短达标区间。`,
      vars: [
        { name: 'target', value: String(target) },
        { name: 'left', value: '0', changed: true, tone: 'sky' },
        { name: 'sum', value: '0', changed: true },
        { name: 'ans', value: '∞' },
      ],
    },
    visual: {
      nums,
      target,
      left: 0,
      right: -1,
      windowSum: 0,
      bestLen: null,
      bestRange: null,
      validNow: false,
      answer: null,
      isReturn: false,
    },
  });

  for (let right = 0; right < n; right++) {
    sum += nums[right];
    const valid = sum >= target;

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: '右扩窗口',
        lineKey: 'expand',
        inlay: `sum += ${nums[right]} → ${sum}`,
        caption: valid
          ? `右指针纳入 $\\text{nums}[${right}] = ${nums[right]}$，窗口 $[${left}, ${right}]$ 的和达到 $${sum} \\ge ${target}$，进入收缩阶段！`
          : `右指针纳入 $\\text{nums}[${right}] = ${nums[right]}$，窗口 $[${left}, ${right}]$ 的和为 $${sum} < ${target}$，继续右扩。`,
        vars: [
          { name: 'left', value: String(left) },
          { name: 'right', value: String(right), changed: true, tone: 'sky' },
          { name: 'sum', value: String(sum), changed: true, tone: valid ? 'emerald' : 'sky' },
          { name: 'ans', value: bestLen === null ? '∞' : String(bestLen) },
        ],
      },
      visual: {
        nums,
        target,
        left,
        right,
        windowSum: sum,
        bestLen,
        bestRange,
        validNow: valid,
        answer: null,
        isReturn: false,
      },
    });

    while (sum >= target) {
      const len = right - left + 1;
      const improved = bestLen === null || len < bestLen;
      if (improved) {
        bestLen = len;
        bestRange = [left, right];
      }

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: '刷新最短长度',
          lineKey: 'record',
          inlay: `len = ${len}${improved ? ' (新最短!)' : ''}`,
          caption: `窗口 $[${left}, ${right}]$ 达标（和 $${sum} \\ge ${target}$），长度 $${len}$${improved ? '刷新最短答案' : `不短于当前最优 $${bestLen}$`}；接着弹出左端尝试更短。`,
          vars: [
            { name: 'left', value: String(left) },
            { name: 'right', value: String(right) },
            { name: 'sum', value: String(sum), tone: 'emerald' },
            { name: 'ans', value: String(bestLen), changed: improved, tone: improved ? 'emerald' : 'neutral' },
          ],
        },
        visual: {
          nums,
          target,
          left,
          right,
          windowSum: sum,
          bestLen,
          bestRange,
          validNow: true,
          answer: null,
          isReturn: false,
        },
      });

      const removed = nums[left];
      sum -= removed;
      left++;

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: '收缩左界',
          lineKey: 'shrink',
          inlay: `移出 ${removed}, left → ${left}, sum = ${sum}`,
          caption: `收缩左边界移出 $\\text{nums}[${left - 1}] = ${removed}$，$\\text{left} \\to ${left}$，剩余窗口和 $${sum}$${sum >= target ? ` 仍 $\\ge ${target}$ 继续收缩` : ` 低于 $${target}$ 停止收缩`}。`,
          vars: [
            { name: 'left', value: String(left), changed: true, tone: 'pink' },
            { name: 'right', value: String(right) },
            { name: 'sum', value: String(sum), changed: true, tone: sum >= target ? 'emerald' : 'neutral' },
            { name: 'ans', value: String(bestLen) },
          ],
        },
        visual: {
          nums,
          target,
          left,
          right,
          windowSum: sum,
          bestLen,
          bestRange,
          validNow: sum >= target,
          answer: null,
          isReturn: false,
        },
      });
    }
  }

  const finalAns = bestLen ?? 0;
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: finalAns === 0 ? 'returnZero' : 'return',
      inlay: `return ${finalAns}`,
      caption:
        finalAns > 0 && bestRange
          ? `扫描结束：最短达标子数组为 $[${bestRange[0]}, ${bestRange[1]}]$，返回最小长度 $${finalAns}$。`
          : `全数组之和不足 $\\text{target} = ${target}$，无满足条件的子数组，返回 $0$。`,
      returnValue: String(finalAns),
      vars: [
        { name: 'target', value: String(target) },
        { name: 'ans', value: String(finalAns), changed: true, tone: 'emerald' },
      ],
    },
    visual: {
      nums,
      target,
      left: bestRange ? bestRange[0] : left,
      right: bestRange ? bestRange[1] : n - 1,
      windowSum: bestRange
        ? nums.slice(bestRange[0], bestRange[1] + 1).reduce((a, b) => a + b, 0)
        : sum,
      bestLen,
      bestRange,
      validNow: finalAns > 0,
      answer: finalAns,
      isReturn: true,
    },
  });

  return steps;
}
