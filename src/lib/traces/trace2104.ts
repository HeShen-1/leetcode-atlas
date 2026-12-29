import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export interface SubarrayRanges2104Visual {
  nums: number[];
  pass: 'init' | 'max' | 'min' | 'return';
  scanIndex: number;
  stack: number[];
  poppedIdx: number | null;
  leftBound: number | null;
  rightBound: number | null;
  spanCount: number | null;
  delta: number | null;
  maxSum: number;
  minSum: number;
  answer: number | null;
  isReturn: boolean;
}

export interface Trace2104Step {
  debug: DebuggerStep;
  visual: SubarrayRanges2104Visual | null;
}

export interface Preset2104 {
  id: string;
  label: string;
  numsText: string;
}

export const PRESETS_2104: Preset2104[] = [
  { id: 'ex1', label: '[1, 2, 3]', numsText: '1, 2, 3' },
  { id: 'ex2', label: '[1, 3, 3]', numsText: '1, 3, 3' },
  { id: 'ex3', label: '[4, -2, -3, 4, 1]', numsText: '4, -2, -3, 4, 1' },
];

export const CODE_SPECS_2104: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [6, 13, 19],
    lineMap: {
      entry: 1,
      initPass: 3,
      pop: 13,
      push: 15,
      return: 19,
    },
    code: `func subArrayRanges(nums []int) int64 {
    calc := func(isMax bool) int64 {
        var res int64
        st := []int{}
        for i := 0; i <= len(nums); i++ {
            for len(st) > 0 && (i == len(nums) ||
                (isMax && nums[st[len(st)-1]] <= nums[i]) ||
                (!isMax && nums[st[len(st)-1]] >= nums[i])) {
                k := st[len(st)-1]
                st = st[:len(st)-1]
                left := -1
                if len(st) > 0 { left = st[len(st)-1] }
                res += int64(nums[k]) * int64(k-left) * int64(i-k)
            }
            st = append(st, i)
        }
        return res
    }
    return calc(true) - calc(false)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 9, 13],
    lineMap: {
      entry: 1,
      initPass: 3,
      pop: 9,
      push: 10,
      return: 13,
    },
    code: `def subArrayRanges(nums: list[int]) -> int:
    def calc(is_max: bool) -> int:
        res, st = 0, []
        for i in range(len(nums) + 1):
            while st and (i == len(nums) or
                (nums[st[-1]] <= nums[i] if is_max else nums[st[-1]] >= nums[i])):
                k = st.pop()
                left = st[-1] if st else -1
                res += nums[k] * (k - left) * (i - k)
            st.append(i)
        return res

    return calc(True) - calc(False)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 10, 16],
    lineMap: {
      entry: 1,
      initPass: 3,
      pop: 10,
      push: 12,
      return: 16,
    },
    code: `long long subArrayRanges(vector<int>& nums) {
    auto calc = [&](bool isMax) -> long long {
        long long res = 0;
        vector<int> st;
        for (int i = 0; i <= (int)nums.size(); ++i) {
            while (!st.empty() && (i == (int)nums.size() ||
                (isMax ? nums[st.back()] <= nums[i] : nums[st.back()] >= nums[i]))) {
                int k = st.back(); st.pop_back();
                int left = st.empty() ? -1 : st.back();
                res += 1LL * nums[k] * (k - left) * (i - k);
            }
            st.push_back(i);
        }
        return res;
    };
    return calc(true) - calc(false);
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [8, 12, 2],
    lineMap: {
      entry: 1,
      initPass: 5,
      pop: 12,
      push: 14,
      return: 2,
    },
    code: `public long subArrayRanges(int[] nums) {
    return calc(nums, true) - calc(nums, false);
}
private long calc(int[] nums, boolean isMax) {
    long res = 0;
    Deque<Integer> st = new ArrayDeque<>();
    for (int i = 0; i <= nums.length; i++) {
        while (!st.isEmpty() && (i == nums.length ||
            (isMax ? nums[st.peek()] <= nums[i] : nums[st.peek()] >= nums[i]))) {
            int k = st.pop();
            int left = st.isEmpty() ? -1 : st.peek();
            res += (long) nums[k] * (k - left) * (i - k);
        }
        st.push(i);
    }
    return res;
}`,
  },
];

export function parseNums2104(raw: string): number[] | null {
  const parts = raw
    .split(/[,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > 7) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^-?\d+$/.test(part)) return null;
    const v = Number(part);
    if (!Number.isSafeInteger(v) || Math.abs(v) > 999) return null;
    nums.push(v);
  }
  return nums;
}

export function generateTrace2104(numsRaw: string): Trace2104Step[] {
  const nums = parseNums2104(numsRaw);
  if (!nums) {
    return [
      {
        debug: {
          stage: 'ENTRY',
          stageLabel: '输入校验',
          lineKey: 'entry',
          caption: '请输入 $1 \\sim 7$ 个整数（$-999 \\le x \\le 999$）。',
          vars: [],
        },
        visual: null,
      },
    ];
  }

  const n = nums.length;
  const steps: Trace2104Step[] = [];
  let maxSum = 0;
  let minSum = 0;

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `nums = [${nums.join(', ')}]`,
      caption: `将每个子数组范围差拆分为「所有子数组最大值之和」减去「所有子数组最小值之和」，两次单调栈 $O(n)$ 求解。`,
      vars: [
        { name: 'n', value: String(n) },
        { name: 'maxSum', value: '0' },
        { name: 'minSum', value: '0' },
      ],
    },
    visual: {
      nums,
      pass: 'init',
      scanIndex: -1,
      stack: [],
      poppedIdx: null,
      leftBound: null,
      rightBound: null,
      spanCount: null,
      delta: null,
      maxSum: 0,
      minSum: 0,
      answer: null,
      isReturn: false,
    },
  });

  const runPass = (isMax: boolean) => {
    const st: number[] = [];
    let res = 0;
    const passName = isMax ? 'max' : 'min';
    const label = isMax ? '最大值贡献（单调递减栈）' : '最小值贡献（单调递增栈）';

    steps.push({
      debug: {
        stage: isMax ? 'PHASE1' : 'PHASE2',
        stageLabel: isMax ? '阶段 1 · 最大值栈' : '阶段 2 · 最小值栈',
        lineKey: 'initPass',
        inlay: isMax ? 'calc(true): maxSum' : 'calc(false): minSum',
        caption: `开始第 ${isMax ? 1 : 2} 遍扫描：计算**${label}**，并在末尾 $i = ${n}$ 处触发哨兵清空残栈。`,
        vars: [
          { name: 'pass', value: isMax ? 'max' : 'min', changed: true, tone: 'sky' },
          { name: 'res', value: '0', changed: true },
          { name: 'stack', value: '[]' },
        ],
      },
      visual: {
        nums,
        pass: passName,
        scanIndex: -1,
        stack: [],
        poppedIdx: null,
        leftBound: null,
        rightBound: null,
        spanCount: null,
        delta: null,
        maxSum,
        minSum,
        answer: null,
        isReturn: false,
      },
    });

    for (let i = 0; i <= n; i++) {
      while (
        st.length > 0 &&
        (i === n ||
          (isMax ? nums[st[st.length - 1]] <= nums[i] : nums[st[st.length - 1]] >= nums[i]))
      ) {
        const k = st.pop()!;
        const left = st.length > 0 ? st[st.length - 1] : -1;
        const count = (k - left) * (i - k);
        const delta = nums[k] * count;
        res += delta;
        if (isMax) maxSum = res;
        else minSum = res;

        steps.push({
          debug: {
            stage: isMax ? 'PHASE1' : 'PHASE2',
            stageLabel: '弹栈结算',
            lineKey: 'pop',
            inlay: `k=${k}: ${nums[k]} × (${k - left})×(${i - k}) = ${delta >= 0 ? `+${delta}` : delta}`,
            caption: `弹出下标 $k = ${k}$（值 $${nums[k]}$）：${
              i === n ? `末尾哨兵 $R = ${n}$` : `右侧阻挡 $R = ${i}$（值 $${nums[i]}$）`
            }，左侧阻挡 $L = ${left}$，管辖 $(${k}-${left})\\times(${i}-${k}) = ${count}$ 段区间，贡献 $${delta}$。`,
            vars: [
              { name: 'i', value: String(i) },
              { name: 'k', value: String(k), changed: true, tone: 'emerald' },
              { name: 'L..R', value: `(${left}, ${i})`, changed: true, tone: 'sky' },
              { name: isMax ? 'maxSum' : 'minSum', value: String(res), changed: true, tone: 'emerald' },
            ],
          },
          visual: {
            nums,
            pass: passName,
            scanIndex: i,
            stack: [...st],
            poppedIdx: k,
            leftBound: left,
            rightBound: i,
            spanCount: count,
            delta,
            maxSum,
            minSum,
            answer: null,
            isReturn: false,
          },
        });
      }

      if (i < n) {
        st.push(i);
        steps.push({
          debug: {
            stage: isMax ? 'PHASE1' : 'PHASE2',
            stageLabel: '下标入栈',
            lineKey: 'push',
            inlay: `push(${i}) → nums[${i}]=${nums[i]}`,
            caption: `将下标 $i = ${i}$（值 $${nums[i]}$）压入${isMax ? '递减' : '递增'}单调栈，等待后续更${isMax ? '大' : '小'}元素触发结算。`,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: 'sky' },
              { name: 'nums[i]', value: String(nums[i]) },
              { name: 'stack', value: `[${st.join(',')}]`, changed: true, tone: 'sky' },
              { name: isMax ? 'maxSum' : 'minSum', value: String(res) },
            ],
          },
          visual: {
            nums,
            pass: passName,
            scanIndex: i,
            stack: [...st],
            poppedIdx: null,
            leftBound: null,
            rightBound: null,
            spanCount: null,
            delta: null,
            maxSum,
            minSum,
            answer: null,
            isReturn: false,
          },
        });
      }
    }
  };

  runPass(true);
  runPass(false);

  const ans = maxSum - minSum;
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${maxSum} - (${minSum}) = ${ans}`,
      caption: `两遍单调栈结算完毕：$\\text{maxSum} - \\text{minSum} = ${maxSum} - (${minSum}) = ${ans}$。`,
      returnValue: String(ans),
      vars: [
        { name: 'maxSum', value: String(maxSum) },
        { name: 'minSum', value: String(minSum) },
      ],
    },
    visual: {
      nums,
      pass: 'return',
      scanIndex: n,
      stack: [],
      poppedIdx: null,
      leftBound: null,
      rightBound: null,
      spanCount: null,
      delta: null,
      maxSum,
      minSum,
      answer: ans,
      isReturn: true,
    },
  });

  return steps;
}
