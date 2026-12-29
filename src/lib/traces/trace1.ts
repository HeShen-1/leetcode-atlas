import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export const CODE_SPECS_1: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 7, 10],
    lineMap: {
      entry: 1,
      init: 2,
      need: 4,
      check: 5,
      hit: 6,
      insert: 8,
      notFound: 10,
    },
    code: `func twoSum(nums []int, target int) []int {
    seen := make(map[int]int)
    for i, x := range nums {
        need := target - x
        if j, ok := seen[need]; ok {
            return []int{j, i}
        }
        seen[x] = i
    }
    return nil
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [6, 7, 9],
    lineMap: {
      entry: 2,
      init: 3,
      need: 5,
      check: 6,
      hit: 7,
      insert: 8,
      notFound: 9,
    },
    code: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, x in enumerate(nums):
            need = target - x
            if need in seen:
                return [seen[need], i]
            seen[x] = i
        return []`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 9, 12],
    lineMap: {
      entry: 3,
      init: 4,
      need: 6,
      check: 7,
      hit: 9,
      insert: 11,
      notFound: 13,
    },
    code: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> seen;
        for (int i = 0; i < (int)nums.size(); ++i) {
            int need = target - nums[i];
            auto it = seen.find(need);
            if (it != seen.end()) {
                return {it->second, i};
            }
            seen[nums[i]] = i;
        }
        return {};
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [6, 7, 11],
    lineMap: {
      entry: 2,
      init: 3,
      need: 5,
      check: 6,
      hit: 7,
      insert: 9,
      notFound: 11,
    },
    code: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int need = target - nums[i];
            if (seen.containsKey(need)) {
                return new int[]{seen.get(need), i};
            }
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}`,
  },
];

export interface TwoSumPreset {
  id: string;
  label: string;
  numsText: string;
  targetText: string;
}

export const PRESETS_1: TwoSumPreset[] = [
  { id: 'ex1', label: '[2,7,11,15], 9', numsText: '2, 7, 11, 15', targetText: '9' },
  { id: 'ex2', label: '[3,2,4], 6', numsText: '3, 2, 4', targetText: '6' },
  { id: 'ex3', label: '[3,3], 6', numsText: '3, 3', targetText: '6' },
  { id: 'ex4', label: '[-3,4,3,90], 0', numsText: '-3, 4, 3, 90', targetText: '0' },
];

export interface Trace1Visual {
  nums: number[];
  target: number;
  i: number;
  need: number | null;
  seen: { val: number; idx: number }[];
  matchedPair: [number, number] | null;
  lookupVal: number | null;
  insertedVal: number | null;
  isReturn: boolean;
}

export interface Trace1Step {
  debug: DebuggerStep;
  visual: Trace1Visual;
}

export function parseTwoSumInput(
  numsRaw: string,
  targetRaw: string
): { nums: number[]; target: number } | null {
  const tokens = numsRaw
    .trim()
    .split(/[\s,，]+/)
    .filter(Boolean);
  if (tokens.length < 2 || tokens.length > 9) return null;
  const nums: number[] = [];
  for (const tok of tokens) {
    if (!/^-?\d+$/.test(tok)) return null;
    const v = Number.parseInt(tok, 10);
    if (!Number.isSafeInteger(v) || Math.abs(v) > 9999) return null;
    nums.push(v);
  }
  const tStr = targetRaw.trim();
  if (!/^-?\d+$/.test(tStr)) return null;
  const target = Number.parseInt(tStr, 10);
  if (!Number.isSafeInteger(target) || Math.abs(target) > 19998) return null;
  return { nums, target };
}

export function generateTrace1(numsRaw: string, targetRaw: string): Trace1Step[] {
  const parsed = parseTwoSumInput(numsRaw, targetRaw);
  if (!parsed) return [];
  const { nums, target } = parsed;
  const steps: Trace1Step[] = [];
  const seenMap = new Map<number, number>();

  const snapSeen = () =>
    Array.from(seenMap.entries()).map(([val, idx]) => ({ val, idx }));

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '入口',
      lineKey: 'entry',
      inlay: `n = ${nums.length}, target = ${target}`,
      caption: `传入数组 $[${nums.join(', ')}]$ 与目标值 $${target}$，准备单趟哈希查补数。`,
      vars: [
        { name: 'target', value: String(target), changed: true, tone: 'sky' },
        { name: 'n', value: String(nums.length) },
      ],
    },
    visual: {
      nums,
      target,
      i: -1,
      need: null,
      seen: [],
      matchedPair: null,
      lookupVal: null,
      insertedVal: null,
      isReturn: false,
    },
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化',
      lineKey: 'init',
      inlay: 'seen = {}',
      caption: '初始化空哈希表 $\\text{seen}$（值 $\\to$ 下标），仅存当前下标之前的已扫元素。',
      vars: [
        { name: 'target', value: String(target) },
        { name: 'seen', value: '{}', changed: true },
      ],
    },
    visual: {
      nums,
      target,
      i: -1,
      need: null,
      seen: [],
      matchedPair: null,
      lookupVal: null,
      insertedVal: null,
      isReturn: false,
    },
  });

  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    const need = target - x;

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `i = ${i}`,
        lineKey: 'need',
        inlay: `need = ${target} - (${x}) = ${need}`,
        caption: `扫描 $i = ${i}$，$\\text{nums}[${i}] = ${x}$，所需补数为 $\\text{need} = ${target} - (${x}) = ${need}$。`,
        vars: [
          { name: 'i', value: String(i), changed: true, tone: 'sky' },
          { name: 'x', value: String(x), changed: true, tone: 'sky' },
          { name: 'need', value: String(need), changed: true, tone: 'sky' },
        ],
      },
      visual: {
        nums,
        target,
        i,
        need,
        seen: snapSeen(),
        matchedPair: null,
        lookupVal: need,
        insertedVal: null,
        isReturn: false,
      },
    });

    if (seenMap.has(need)) {
      const j = seenMap.get(need)!;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: '命中',
          lineKey: 'check',
          inlay: `seen[${need}] = ${j} 命中`,
          caption: `查表命中！补数 $${need}$ 此前已在下标 $j = ${j}$ 出现，$\\text{nums}[${j}] + \\text{nums}[${i}] = ${target}$。`,
          vars: [
            { name: 'i', value: String(i) },
            { name: 'need', value: String(need), tone: 'emerald' },
            { name: 'j', value: String(j), changed: true, tone: 'emerald' },
          ],
        },
        visual: {
          nums,
          target,
          i,
          need,
          seen: snapSeen(),
          matchedPair: [j, i],
          lookupVal: need,
          insertedVal: null,
          isReturn: false,
        },
      });

      steps.push({
        debug: {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'hit',
          inlay: `return [${j}, ${i}]`,
          caption: `直接返回配对下标 $[${j}, ${i}]$，无需继续扫描。`,
          vars: [
            { name: 'j', value: String(j), tone: 'emerald' },
            { name: 'i', value: String(i), tone: 'emerald' },
          ],
          returnValue: `[${j}, ${i}]`,
        },
        visual: {
          nums,
          target,
          i,
          need,
          seen: snapSeen(),
          matchedPair: [j, i],
          lookupVal: need,
          insertedVal: null,
          isReturn: true,
        },
      });
      return steps;
    }

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: '未命中',
        lineKey: 'check',
        inlay: `seen[${need}] 不存在`,
        caption: `哈希表中尚无补数 $${need}$，查完再写天然避免元素与自身配对。`,
        vars: [
          { name: 'i', value: String(i) },
          { name: 'need', value: String(need), tone: 'pink' },
          { name: 'hit', value: 'false', changed: true, tone: 'pink' },
        ],
      },
      visual: {
        nums,
        target,
        i,
        need,
        seen: snapSeen(),
        matchedPair: null,
        lookupVal: need,
        insertedVal: null,
        isReturn: false,
      },
    });

    seenMap.set(x, i);
    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: '写入',
        lineKey: 'insert',
        inlay: `seen[${x}] = ${i}`,
        caption: `将当前值 $${x} \\to ${i}$ 写入哈希表 $\\text{seen}$，供后续元素 $O(1)$ 查询。`,
        vars: [
          { name: 'i', value: String(i) },
          { name: `seen[${x}]`, value: String(i), changed: true, tone: 'sky' },
        ],
      },
      visual: {
        nums,
        target,
        i,
        need,
        seen: snapSeen(),
        matchedPair: null,
        lookupVal: null,
        insertedVal: x,
        isReturn: false,
      },
    });
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回',
      lineKey: 'notFound',
      inlay: 'return nil',
      caption: `扫描完全部元素未找到和为 $${target}$ 的数对，返回空结果。`,
      vars: [{ name: 'target', value: String(target) }],
      returnValue: '[]',
    },
    visual: {
      nums,
      target,
      i: nums.length,
      need: null,
      seen: snapSeen(),
      matchedPair: null,
      lookupVal: null,
      insertedVal: null,
      isReturn: true,
    },
  });

  return steps;
}
