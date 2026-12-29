import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import type { LinearChipItem, StateMetricCard } from '../../../../components/flagships/engines/MathStateStage';
import {
  fmtArray,
  invalidFrame,
  makeMathVisual,
  parseIntList,
  parseIntPairs,
  parseIntValue,
} from './helpers.ts';

/* ============================================================================
 * 3041. 修改数组后最大化数组中的连续元素数目 — Sort + Value-Domain DP
 * ============================================================================ */

const CODE_3041: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [2, 6, 8, 12],
    lineMap: { entry: 1, sort: 2, iter: 6, write: 8, return: 12 },
    code: `func maxSelectedElements(nums []int) int {
    sort.Ints(nums)
    best := make([]int, nums[len(nums)-1]+2)
    ans := 0
    for _, x := range nums {
        a := best[x-1] + 1
        b := best[x] + 1
        if a > best[x] { best[x] = a }
        if b > best[x+1] { best[x+1] = b }
        ans = max(ans, a, b)
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [2, 6, 8, 11],
    lineMap: { entry: 1, sort: 2, iter: 6, write: 8, return: 11 },
    code: `def maxSelectedElements(nums: list[int]) -> int:
    nums.sort()
    best: dict[int, int] = {}
    ans = 0
    for x in nums:
        a = best.get(x - 1, 0) + 1
        b = best.get(x, 0) + 1
        best[x] = max(best.get(x, 0), a)
        best[x + 1] = max(best.get(x + 1, 0), b)
        ans = max(ans, a, b)
    return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [2, 6, 8, 12],
    lineMap: { entry: 1, sort: 2, iter: 6, write: 8, return: 12 },
    code: `int maxSelectedElements(vector<int>& nums) {
    sort(nums.begin(), nums.end());
    vector<int> best(nums.back() + 2, 0);
    int ans = 0;
    for (int x : nums) {
        int a = best[x - 1] + 1;
        int b = best[x] + 1;
        best[x] = max(best[x], a);
        best[x + 1] = max(best[x + 1], b);
        ans = max(ans, max(a, b));
    }
    return ans;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [2, 6, 8, 12],
    lineMap: { entry: 1, sort: 2, iter: 6, write: 8, return: 12 },
    code: `public int maxSelectedElements(int[] nums) {
    Arrays.sort(nums);
    int[] best = new int[nums[nums.length - 1] + 2];
    int ans = 0;
    for (int x : nums) {
        int a = best[x - 1] + 1;
        int b = best[x] + 1;
        best[x] = Math.max(best[x], a);
        best[x + 1] = Math.max(best[x + 1], b);
        ans = Math.max(ans, Math.max(a, b));
    }
    return ans;
}`,
  },
];

function generateTrace3041(inputs: Record<string, string>): V2TraceFrame[] {
  const raw = parseIntList(inputs.nums ?? '', { minLen: 1, maxLen: 10, minVal: 1, maxVal: 1_000_000 });
  if (!raw) {
    return invalidFrame('请输入 $1 \\le n \\le 10$ 个正整数，例如 `2, 1, 5, 1, 1`。');
  }

  const sorted = [...raw].sort((a, b) => a - b);
  const best = new Map<number, number>();
  let ans = 0;
  const steps: V2TraceFrame[] = [];

  const summaryBest = () =>
    [...best.entries()]
      .sort((a, b) => a[0] - b[0])
      .slice(-4)
      .map(([v, len]) => `best[${v}]=${len}`)
      .join(', ');

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `nums = ${fmtArray(raw)}`,
      caption: `读入数组 $\\text{nums} = ${fmtArray(raw)}$，每个元素可保持 $x$ 或加 $1$ 变为 $x+1$，求排序后连续整数段的最大长度。`,
      vars: [{ name: 'nums', value: fmtArray(raw), changed: true }],
    },
    legend: [
      { label: '当前处理元素 x', tone: 'sky' },
      { label: '已处理元素', tone: 'emerald' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '值域双腿转移（先读旧值再写回）',
      equationTex: 'a = \\text{best}[x-1] + 1, \\quad b = \\text{best}[x] + 1',
      sequence: raw.map((v, i) => ({ value: String(v), sub: `i=${i}` })),
      cards: [{ label: 'ans', value: '0' }],
    }),
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '排序数组',
      lineKey: 'sort',
      inlay: `sorted = ${fmtArray(sorted)}`,
      caption: `连续段只与数值有关而与原下标无关；先升序排序得 ${fmtArray(sorted)}，相同值相邻便于按值域递推。`,
      vars: [{ name: 'nums (sorted)', value: fmtArray(sorted), changed: true, tone: 'sky' }],
    },
    visual: makeMathVisual('math-state', {
      equationLabel: '升序排序',
      equationTex: `\\text{sorted} = ${fmtArray(sorted)}`,
      sequence: sorted.map((v, i) => ({ value: String(v), sub: `i=${i}`, tone: 'sky' })),
      cards: [{ label: 'ans', value: '0', tone: 'sky' }],
    }),
  });

  for (let idx = 0; idx < sorted.length; idx++) {
    const x = sorted[idx];
    const oldPrev = best.get(x - 1) ?? 0;
    const oldCur = best.get(x) ?? 0;
    const a = oldPrev + 1;
    const b = oldCur + 1;
    const nextX = Math.max(oldCur, a);
    const nextX1 = Math.max(best.get(x + 1) ?? 0, b);
    best.set(x, nextX);
    best.set(x + 1, nextX1);
    const improved = Math.max(a, b) > ans;
    ans = Math.max(ans, a, b);

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `处理 x = ${x}`,
        lineKey: 'write',
        inlay: `a=${a} (->${x}), b=${b} (->${x + 1}), ans=${ans}`,
        caption: `扫描 $x = ${x}$：先读旧表算得保持腿 $a = \\text{best}[${x - 1}] + 1 = ${a}$、加一腿 $b = \\text{best}[${x}] + 1 = ${b}$；随后写回 $\\text{best}[${x}] = ${nextX}$、$\\text{best}[${x + 1}] = ${nextX1}$，全局最优 $\\text{ans} = ${ans}$。`,
        vars: [
          { name: 'x', value: String(x), changed: true, tone: 'sky' },
          { name: `a (保 ${x})`, value: String(a), tone: 'sky' },
          { name: `b (变 ${x + 1})`, value: String(b), tone: 'emerald' },
          { name: 'ans', value: String(ans), changed: improved, tone: 'emerald' },
        ],
      },
      badges: [
        { label: 'x', value: String(x), tone: 'sky' },
        { label: 'ans', value: String(ans), tone: 'emerald' },
      ],
      visual: makeMathVisual('math-state', {
        equationLabel: `x = ${x} 先算后写`,
        equationTex: `a = ${oldPrev} + 1 = ${a} \\;(\\to ${x}), \\qquad b = ${oldCur} + 1 = ${b} \\;(\\to ${x + 1})`,
        sequence: sorted.map((v, i) => ({
          value: String(v),
          sub: `i=${i}`,
          tone: i === idx ? 'sky' : i < idx ? 'emerald' : 'neutral',
          pointer: i === idx ? 'x' : undefined,
        })),
        cards: [
          { label: `保持 -> best[${x}]`, value: String(nextX), sub: `a = ${oldPrev} + 1`, tone: 'sky' },
          { label: `加一 -> best[${x + 1}]`, value: String(nextX1), sub: `b = ${oldCur} + 1`, tone: 'emerald' },
          { label: 'ans (局部表)', value: String(ans), sub: summaryBest(), tone: 'emerald' },
        ],
      }),
    });
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `全部元素处理完毕，最多可选出 $${ans}$ 个连续整数元素。`,
      returnValue: String(ans),
      vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
    visual: makeMathVisual('math-state', {
      equationLabel: '最终结果',
      equationTex: `\\text{Answer} = \\max_v \\text{best}[v] = ${ans}`,
      sequence: sorted.map((v, i) => ({ value: String(v), sub: `i=${i}`, tone: 'emerald' })),
      cards: [
        { label: '最大连续元素数目', value: String(ans), tone: 'emerald' },
        { label: '末端值域表', value: summaryBest() },
      ],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_3041: V2ProblemSpec = {
  id: 3041,
  archetype: '排序 + 值域 DP',
  triggerCue: '看到「每个元素可选择 $+0$ 或 $+1$、求排序后能选出的最长连续整数段」，优先想到**排序后按数值建状态 $\\text{best}[v]$**，先读旧值算双腿再写回。',
  summary: '排序后依次处理每个 $x$，先用旧表同时算出保持 $x$（$a = \\text{best}[x-1] + 1$）与加一变 $x+1$（$b = \\text{best}[x] + 1$）两条候选，再分别写回刷新全局最大值。',
  timeTex: 'O(n \\log n)',
  spaceTex: 'O(V)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举每个元素「不选 / $+0$ / $+1$」为何是指数级？',
      lead: '数组长度达 $n \\le 10^5$，三叉选择共有 $3^n$ 种组合；且题目只关心选出值的连续性，与元素原始下标无关。',
      bullets: [
        '先升序排序不损失任何最优解，并把相同元素聚在一起按值从小到大推进。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '按下标做 DP 会漏掉非相邻前驱，必须改按「值」建状态',
      lead: '在 `[1, 2, 2]` 中第二个 `2` 保持为 `2` 时前驱是更早的 `1` 而非相邻的第一个 `2`。改定义 $\\text{best}[v]$ 为以值 $v$ 结尾的最长连续段长度，即可 $O(1)$ 直查前驱 $x-1$ 与 $x$。',
      bullets: [
        '重复值反而提供把两个 `x` 拆成 `x` 与 `x+1` 的机会；第 $3$ 个及以上重复值取 $\\max$ 自动无害。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '先算两条腿再写回，避免单个元素给自己当两次前驱',
      lead: '处理 $x$ 时必须先读取旧表算出 $a = \\text{best}[x-1] + 1$ 与 $b = \\text{best}[x] + 1$，再统一写回 $\\text{best}[x]$ 和 $\\text{best}[x+1]$。',
      formula: 'a = \\text{best}[x-1] + 1, \\quad b = \\text{best}[x] + 1 \\implies \\text{best}[x] \\leftarrow \\max(\\text{best}[x], a),\\; \\text{best}[x+1] \\leftarrow \\max(\\text{best}[x+1], b)',
      formulaCaption: '排序耗时 $O(n \\log n)$，值域 DP 每元素均摊 $O(1)$。',
      bullets: [
        '若先写回 $\\text{best}[x]$ 再算 $b$，相当于同一个元素既贡献 $x$ 又贡献 $x+1$，单个元素 `[1]` 都会错算成 $2$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须先读旧值再写回（或先更新 $x+1$ 再更新 $x$）',
      detail: '若先覆写 `best[x] = a` 再计算 `b = best[x] + 1`，同一元素会给自己续段导致结果偏大。',
    },
    {
      label: '值域数组大小须为 $\\max(\\text{nums}) + 2$',
      detail: '最大元素加 $1$ 后会访问 `best[maxV + 1]`，数组长度只开到 `maxV + 1` 会越界。',
    },
  ],
  statement: {
    description: [
      '给你一个只包含正整数的数组 $\\text{nums}$。你可以将任意数量的元素增加至多 $1$，再从中选出尽可能多的元素使其升序排序后成为连续整数序列，返回最大数目。',
    ],
    examples: [
      { input: 'nums = [2, 1, 5, 1, 1]', output: '3', explanation: '把下标 $0, 3$ 加 $1$ 得 `[3, 1, 5, 2, 1]`，可选连续序列 `[1, 2, 3]`。' },
      { input: 'nums = [1, 4, 7, 10]', output: '1', explanation: '相邻元素间隔均 $\\ge 3$，最多选 $1$ 个。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^6$'],
  },
  engine: 'dp-2d',
  inputFields: [
    { key: 'nums', label: 'nums', widthClass: 'w-44', placeholder: '2, 1, 5, 1, 1', maxLength: 48 },
  ],
  presets: [
    { id: 'ex1', label: '[2, 1, 5, 1, 1]', inputs: { nums: '2, 1, 5, 1, 1' }, expectedReturn: '3' },
    { id: 'ex2', label: '[1, 4, 7, 10]', inputs: { nums: '1, 4, 7, 10' }, expectedReturn: '1' },
    { id: 'edge', label: '[2, 2, 2] 重复值', inputs: { nums: '2, 2, 2' }, expectedReturn: '2' },
  ],
  invalidMessage: '请输入 1 到 10 个正整数（用逗号分隔）。',
  codeSpecs: CODE_3041,
  generateTrace: generateTrace3041,
};

/* ============================================================================
 * 3500. 将数组分割为子数组的最小代价 — Cost Redistribution Suffix DP (O(n^2))
 * ============================================================================ */

const CODE_3500: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 10, 15, 19],
    lineMap: { entry: 1, prefix: 5, iter: 10, commit: 17, return: 19 },
    code: `func minimumCost(nums []int, cost []int, k int) int64 {
    n := len(nums)
    preN, preC := make([]int64, n+1), make([]int64, n+1)
    for i := 0; i < n; i++ {
        preN[i+1] = preN[i] + int64(nums[i])
        preC[i+1] = preC[i] + int64(cost[i])
    }
    g := make([]int64, n+1)
    for i := n - 1; i >= 0; i-- {
        T := preC[n] - preC[i]
        best := int64(1) << 62
        for j := i + 1; j <= n; j++ {
            S := preN[j] - preN[i]
            if v := (S+int64(k))*T + g[j]; v < best { best = v }
        }
        g[i] = best
    }
    return g[0]
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [4, 9, 14, 15],
    lineMap: { entry: 1, prefix: 4, iter: 9, commit: 14, return: 15 },
    code: `def minimumCost(nums: list[int], cost: list[int], k: int) -> int:
    n = len(nums)
    preN, preC = [0] * (n + 1), [0] * (n + 1)
    for i in range(n):
        preN[i + 1] = preN[i] + nums[i]
        preC[i + 1] = preC[i] + cost[i]
    g = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        T = preC[n] - preC[i]
        best = 10**30
        for j in range(i + 1, n + 1):
            S = preN[j] - preN[i]
            best = min(best, (S + k) * T + g[j])
        g[i] = best
    return g[0]`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 10, 16, 18],
    lineMap: { entry: 1, prefix: 5, iter: 10, commit: 16, return: 18 },
    code: `long long minimumCost(vector<int>& nums, vector<int>& cost, int k) {
    int n = nums.size();
    vector<long long> preN(n + 1), preC(n + 1), g(n + 1);
    for (int i = 0; i < n; ++i) {
        preN[i + 1] = preN[i] + nums[i];
        preC[i + 1] = preC[i] + cost[i];
    }
    for (int i = n - 1; i >= 0; --i) {
        long long T = preC[n] - preC[i];
        long long best = LLONG_MAX;
        for (int j = i + 1; j <= n; ++j) {
            long long S = preN[j] - preN[i];
            best = min(best, (S + k) * T + g[j]);
        }
        g[i] = best;
    }
    return g[0];
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 10, 16, 18],
    lineMap: { entry: 1, prefix: 5, iter: 10, commit: 16, return: 18 },
    code: `public long minimumCost(int[] nums, int[] cost, int k) {
    int n = nums.length;
    long[] preN = new long[n + 1], preC = new long[n + 1], g = new long[n + 1];
    for (int i = 0; i < n; i++) {
        preN[i + 1] = preN[i] + nums[i];
        preC[i + 1] = preC[i] + cost[i];
    }
    for (int i = n - 1; i >= 0; i--) {
        long T = preC[n] - preC[i];
        long best = Long.MAX_VALUE;
        for (int j = i + 1; j <= n; j++) {
            long S = preN[j] - preN[i];
            best = Math.min(best, (S + k) * T + g[j]);
        }
        g[i] = best;
    }
    return g[0];
}`,
  },
];

// Verify exact lines for CODE_3500:
// Go: 1:func, 5:preN[i+1], 10:T:=preC[n], 16:g[i]=best, 18:return g[0]
CODE_3500[0].breakpoints = [5, 10, 16, 18];
CODE_3500[0].lineMap = { entry: 1, prefix: 5, iter: 10, commit: 16, return: 18 };
// C++: 1:long, 5:preN[i+1], 9:long long T, 15:g[i]=best, 17:return g[0]
CODE_3500[2].breakpoints = [5, 9, 15, 17];
CODE_3500[2].lineMap = { entry: 1, prefix: 5, iter: 9, commit: 15, return: 17 };
// Java: 1:pub, 5:preN[i+1], 9:long T, 15:g[i]=best, 17:return g[0]
CODE_3500[3].breakpoints = [5, 9, 15, 17];
CODE_3500[3].lineMap = { entry: 1, prefix: 5, iter: 9, commit: 15, return: 17 };

function generateTrace3500(inputs: Record<string, string>): V2TraceFrame[] {
  const nums = parseIntList(inputs.nums ?? '', { minLen: 1, maxLen: 12, minVal: 1, maxVal: 1000 });
  const cost = parseIntList(inputs.cost ?? '', { minLen: 1, maxLen: 12, minVal: 1, maxVal: 1000 });
  const k = parseIntValue(inputs.k ?? '', 0, 1000);
  if (!nums || !cost || k === null || nums.length !== cost.length) {
    return invalidFrame('请输入等长正整数数组 `nums`、`cost`（$1 \\le n \\le 12$）与非负整数 $k$。');
  }

  const n = nums.length;
  const preN = Array<number>(n + 1).fill(0);
  const preC = Array<number>(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    preN[i + 1] = preN[i] + nums[i];
    preC[i + 1] = preC[i] + cost[i];
  }
  const g = Array<number>(n + 1).fill(0);
  const steps: V2TraceFrame[] = [];

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `n=${n}, k=${k}`,
      caption: `读入长度为 $n = ${n}$ 的 $\\text{nums}$ 与 $\\text{cost}$，$k = ${k}$；通过交换求和次序消去段序号维度，倒序求最小划分总代价 $g[0]$。`,
      vars: [
        { name: 'nums', value: fmtArray(nums), changed: true },
        { name: 'cost', value: fmtArray(cost), changed: true },
        { name: 'k', value: String(k) },
      ],
    },
    legend: [
      { label: '最左新段 [i, j)', tone: 'sky' },
      { label: '右侧最优后缀 g[j]', tone: 'emerald' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '贡献分摊重排公式',
      equationTex: 'g[i] = \\min_{j > i}\\Bigl\\{(\\text{preN}[j] - \\text{preN}[i] + k)\\cdot(\\text{preC}[n] - \\text{preC}[i]) + g[j]\\Bigr\\}',
      sequence: nums.map((v, i) => ({ value: String(v), sub: `c=${cost[i]}` })),
      cards: [{ label: '总 cost 和', value: String(preC[n]) }],
    }),
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '双前缀和预处理',
      lineKey: 'prefix',
      inlay: `preN[${n}]=${preN[n]}, preC[${n}]=${preC[n]}`,
      caption: `预处理双前缀和：$\\text{preN}[${n}] = ${preN[n]}$，$\\text{preC}[${n}] = ${preC[n]}$；后缀 $g[${n}] = 0$。`,
      vars: [
        { name: `preN[${n}]`, value: String(preN[n]), changed: true, tone: 'sky' },
        { name: `preC[${n}]`, value: String(preC[n]), changed: true, tone: 'sky' },
      ],
    },
    visual: makeMathVisual('math-state', {
      equationLabel: '双前缀和就绪',
      equationTex: `\\text{preN}[${n}] = ${preN[n]}, \\qquad \\text{preC}[${n}] = ${preC[n]}`,
      sequence: nums.map((v, i) => ({ value: String(v), sub: `c=${cost[i]}`, tone: 'sky' })),
      cards: [
        { label: 'sum(nums)', value: String(preN[n]), tone: 'sky' },
        { label: 'sum(cost)', value: String(preC[n]), tone: 'sky' },
      ],
    }),
  });

  for (let i = n - 1; i >= 0; i--) {
    const T = preC[n] - preC[i];
    let best = Infinity;
    let bestJ = i + 1;
    let bestS = 0;
    for (let j = i + 1; j <= n; j++) {
      const S = preN[j] - preN[i];
      const v = (S + k) * T + g[j];
      if (v < best) {
        best = v;
        bestJ = j;
        bestS = S;
      }
    }
    g[i] = best;

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `倒推 g[${i}]`,
        lineKey: 'commit',
        inlay: `[${i}..${bestJ - 1}]: (${bestS}+${k})*${T}+${g[bestJ]}=${best}`,
        caption: `位置 $i = ${i}$ 后缀总权重 $T = ${T}$：最优最左段取 $[${i}..${bestJ - 1}]$（段内和 $S = ${bestS}$），新段摊销代价 $(${bestS} + ${k}) \\times ${T} = ${(bestS + k) * T}$，加右侧最优 $g[${bestJ}] = ${g[bestJ]}$ 得 $g[${i}] = ${best}$。`,
        vars: [
          { name: 'i', value: String(i), changed: true, tone: 'sky' },
          { name: 'T (sufCost)', value: String(T) },
          { name: 'bestSeg', value: `[${i}..${bestJ - 1}] (S=${bestS})`, tone: 'sky' },
          { name: `g[${i}]`, value: String(best), changed: true, tone: 'emerald' },
        ],
      },
      badges: [
        { label: 'i', value: String(i), tone: 'sky' },
        { label: `g[${i}]`, value: String(best), tone: 'emerald' },
      ],
      visual: makeMathVisual('math-state', {
        equationLabel: `后缀 [${i}..${n - 1}] 最优首段`,
        equationTex: `g[${i}] = (${bestS} + ${k}) \\times ${T} + g[${bestJ}] = ${(bestS + k) * T} + ${g[bestJ]} = ${best}`,
        sequence: nums.map((v, idx) => ({
          value: String(v),
          sub: `c=${cost[idx]}`,
          tone: idx >= i && idx < bestJ ? 'sky' : idx >= bestJ ? 'emerald' : 'neutral',
          pointer: idx === i ? 'i' : idx === bestJ ? 'j' : undefined,
        })),
        cards: [
          { label: `最左段 [${i}..${bestJ - 1}]`, value: `S = ${bestS}`, sub: `(S+k)*T = ${(bestS + k) * T}`, tone: 'sky' },
          { label: `右侧 g[${bestJ}]`, value: String(g[bestJ]), tone: 'emerald' },
          { label: `g[${i}]`, value: String(best), tone: 'emerald' },
        ],
      }),
    });
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${g[0]}`,
      caption: `倒序分段 DP 结束，全局最小总代价为 $g[0] = ${g[0]}$。`,
      returnValue: String(g[0]),
      vars: [{ name: 'g[0]', value: String(g[0]), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: String(g[0]), tone: 'emerald' }],
    visual: makeMathVisual('math-state', {
      equationLabel: '最终结果',
      equationTex: `\\text{Answer} = g[0] = ${g[0]}`,
      sequence: nums.map((v, idx) => ({ value: String(v), sub: `c=${cost[idx]}`, tone: 'emerald' })),
      cards: [{ label: '最小划分总代价', value: String(g[0]), tone: 'emerald' }],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_3500: V2ProblemSpec = {
  id: 3500,
  archetype: '贡献分摊 + 倒序分段 DP',
  triggerCue: '看到「子数组代价含全局前缀和加 $k \\cdot i$（段序号耦合）乘以本段权重和」，优先想到**交换求和次序做费用提前计算**，彻底消去段数维度降为 $O(n^2)$ 倒序一维 DP。',
  summary: '把第 $t$ 段代价中的 $(\\text{preN}[r_t] + kt)$ 拆成前面每段各自贡献 $(S_u + k)$ 给右侧全部段，交换求和后每段费用只依赖左端点后缀权和 $T_u$，倒序 $O(n^2)$ 即可求解。',
  timeTex: 'O(n^2)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '带段序号维度的正向划分 DP 为什么会 $O(n^3)$ 超时？',
      lead: '第 $i$ 段代价含因子 $\\text{preN}[r] + k \\cdot i$，若正向定义 $f(r, i)$ 为前 $r$ 个元素分 $i$ 段的最小代价，状态数 $O(n^2)$ 且转移需枚举切点 $O(n)$，在 $n = 1000$ 下达 $10^9$ 超时。',
      bullets: [
        '症结在于段序号 $i$ 迫使状态多背了一维。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '交换求和次序：把「每段向前累计」改为「每段向后分摊」',
      lead: '将第 $t$ 段的前缀系数展开为 $\\text{preN}[b_t] + kt = \\sum_{u=1}^{t} (S_u + k)$，代入总代价交换求和次序，可得 $\\sum_u (S_u + k) \\cdot T_u$，其中 $T_u = \\sum_{t \\ge u} C_t$ 是从第 $u$ 段左端点到数组末尾的全部 $\\text{cost}$ 之和。',
      bullets: [
        '$T_u$ 仅仅是左端点下标 $i$ 的函数，与右侧切分成了几段毫无关系，段序号维度彻底消失。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '倒序一维后缀 DP：$g[i]$ 枚举最左段右端点 $j$',
      lead: '定义 $g[i]$ 为后缀 $\\text{nums}[i..n-1]$ 的最小分摊总代价（$g[n] = 0$），从 $i = n-1$ 倒推到 $0$，枚举最左段 $[i, j)$ 即可在 $O(n^2)$ 时间内求出 $g[0]$。',
      formula: 'g[i] = \\min_{i < j \\le n} \\Bigl\\{(\\text{preN}[j] - \\text{preN}[i] + k) \\cdot (\\text{preC}[n] - \\text{preC}[i]) + g[j]\\Bigr\\}',
      formulaCaption: '预处理 `preN`、`preC` 后内层仅做 $O(1)$ 算术，总空间 $O(n)$；答案可达 $2 \\times 10^{12}$ 须用 64 位整数。',
      bullets: [
        '当 $j = n$ 时自然涵盖「后缀整体作为最后一段不再切分」的情形。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须使用 64 位整数防溢出',
      detail: '总代价最大可达 $2 \\times 10^{12}$，远超 32 位整型上限，Go / C++ / Java 必须使用 `int64` / `long long` / `long`。',
    },
    {
      label: '不要混淆原题全局前缀和与分摊后的段内和',
      detail: '原题定义用全局前缀和 $\\text{preN}[r]$，但交换求和后最左段贡献的是段内和 $S = \\text{preN}[j] - \\text{preN}[i]$ 乘以后缀权和 $T = \\text{preC}[n] - \\text{preC}[i]$。',
    },
  ],
  statement: {
    description: [
      '给你等长正整数数组 $\\text{nums}$、$\\text{cost}$ 和非负整数 $k$。将数组划分为若干连续非空子数组，第 $i$ 个子数组 $[l..r]$（$1$-indexed）的代价为 $(\\sum_{t=0}^{r}\\text{nums}[t] + k \\cdot i) \\times (\\sum_{t=l}^{r}\\text{cost}[t])$，求最小总代价。',
    ],
    examples: [
      { input: 'nums = [3, 1, 4], cost = [4, 6, 6], k = 1', output: '110', explanation: '划分为 $[3,1]$（代价 $50$）和 $[4]$（代价 $60$），总代价 $110$。' },
      { input: 'nums = [4, 8, 5, 1, 14, 2, 2, 12, 1], cost = [7, 2, 8, 4, 2, 2, 1, 1, 2], k = 7', output: '985', explanation: '分为 $[4,8,5,1]$、$[14,2,2]$、$[12,1]$，总代价 $525 + 250 + 210 = 985$。' },
    ],
    constraints: ['$1 \\le n \\le 1000$', '$1 \\le \\text{nums}[i], \\text{cost}[i] \\le 1000$', '$0 \\le k \\le 1000$'],
  },
  engine: 'dp-2d',
  inputFields: [
    { key: 'nums', label: 'nums', widthClass: 'w-44', placeholder: '3, 1, 4', maxLength: 48 },
    { key: 'cost', label: 'cost', widthClass: 'w-44', placeholder: '4, 6, 6', maxLength: 48 },
    { key: 'k', label: 'k', widthClass: 'w-16', placeholder: '1', maxLength: 5 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (110)', inputs: { nums: '3, 1, 4', cost: '4, 6, 6', k: '1' }, expectedReturn: '110' },
    { id: 'ex2', label: '示例 2 (985)', inputs: { nums: '4, 8, 5, 1, 14, 2, 2, 12, 1', cost: '7, 2, 8, 4, 2, 2, 1, 1, 2', k: '7' }, expectedReturn: '985' },
    { id: 'edge', label: '单元素 k=0', inputs: { nums: '5', cost: '3', k: '0' }, expectedReturn: '15' },
  ],
  invalidMessage: '请输入等长正整数数组 nums、cost（1 到 12 个元素）及非负整数 k。',
  codeSpecs: CODE_3500,
  generateTrace: generateTrace3500,
};

/* ============================================================================
 * 3524. 求出数组的 X 值 I — Remainder Count Vector DP (O(nk))
 * ============================================================================ */

const CODE_3524: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [3, 8, 12, 16],
    lineMap: { entry: 1, init: 3, iter: 8, commit: 12, return: 16 },
    code: `func resultArray(nums []int, k int) []int64 {
    result := make([]int64, k)
    dp := make([]int64, k)
    for _, x := range nums {
        v := x % k
        ndp := make([]int64, k)
        for r := 0; r < k; r++ {
            if dp[r] > 0 { ndp[(r*v)%k] += dp[r] }
        }
        ndp[v]++
        dp = ndp
        for r := 0; r < k; r++ { result[r] += dp[r] }
    }
    return result
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 8, 11, 12],
    lineMap: { entry: 1, init: 3, iter: 8, commit: 11, return: 12 },
    code: `def resultArray(nums: list[int], k: int) -> list[int]:
    result = [0] * k
    dp = [0] * k
    for x in nums:
        v = x % k
        ndp = [0] * k
        for r in range(k):
            if dp[r]: ndp[(r * v) % k] += dp[r]
        ndp[v] += 1
        dp = ndp
        for r in range(k): result[r] += dp[r]
    return result`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [3, 8, 12, 14],
    lineMap: { entry: 1, init: 3, iter: 8, commit: 12, return: 14 },
    code: `vector<long long> resultArray(vector<int>& nums, int k) {
    vector<long long> result(k, 0), dp(k, 0);
    for (int x : nums) {
        int v = x % k;
        vector<long long> ndp(k, 0);
        for (int r = 0; r < k; ++r) {
            if (dp[r]) ndp[(r * v) % k] += dp[r];
        }
        ndp[v] += 1;
        dp = move(ndp);
        for (int r = 0; r < k; ++r) result[r] += dp[r];
    }
    return result;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 8, 12, 14],
    lineMap: { entry: 1, init: 3, iter: 8, commit: 12, return: 14 },
    code: `public long[] resultArray(int[] nums, int k) {
    long[] result = new long[k], dp = new long[k];
    for (int x : nums) {
        int v = x % k;
        long[] ndp = new long[k];
        for (int r = 0; r < k; r++) {
            if (dp[r] > 0) ndp[(r * v) % k] += dp[r];
        }
        ndp[v]++;
        dp = ndp;
        for (int r = 0; r < k; r++) result[r] += dp[r];
    }
    return result;
}`,
  },
];

// Verify exact lines for CODE_3524:
// Go: 1:func, 3:dp:=, 8:if dp[r]>0, 12:for r:=0...result[r]+=dp[r], 14:return result
CODE_3524[0].breakpoints = [3, 8, 12, 14];
CODE_3524[0].lineMap = { entry: 1, init: 3, iter: 8, commit: 12, return: 14 };
// C++: 1:vec, 2:vec result, 7:if(dp[r]), 11:for(int r...result[r]+=dp[r], 13:return result
CODE_3524[2].breakpoints = [2, 7, 11, 13];
CODE_3524[2].lineMap = { entry: 1, init: 2, iter: 7, commit: 11, return: 13 };
// Java: 1:pub, 2:long[] result, 7:if(dp[r]>0), 11:for(int r...result[r]+=dp[r], 13:return result
CODE_3524[3].breakpoints = [2, 7, 11, 13];
CODE_3524[3].lineMap = { entry: 1, init: 2, iter: 7, commit: 11, return: 13 };

function generateTrace3524(inputs: Record<string, string>): V2TraceFrame[] {
  const nums = parseIntList(inputs.nums ?? '', { minLen: 1, maxLen: 10, minVal: 1, maxVal: 1_000_000_000 });
  const k = parseIntValue(inputs.k ?? '', 1, 5);
  if (!nums || k === null) {
    return invalidFrame('请输入 $1 \\le n \\le 10$ 个正整数与 $1 \\le k \\le 5$，例如 `nums = 1, 2, 3, 4, 5, k = 3`。');
  }

  let dp = Array<number>(k).fill(0);
  const result = Array<number>(k).fill(0);
  const steps: V2TraceFrame[] = [];

  const bucketCards = (curDp: number[], curRes: number[], hlRem: number | null): StateMetricCard[] =>
    curRes.map((tot, r) => ({
      label: `余数 r = ${r}`,
      value: `res=${tot}`,
      sub: `当前结尾 dp[${r}]=${curDp[r]}`,
      tone: hlRem === r ? 'emerald' : curDp[r] > 0 ? 'sky' : 'neutral',
    }));

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `nums=${fmtArray(nums)}, k=${k}`,
      caption: `移除不重叠前后缀等价于保留任意非空连续子数组；统计所有子数组乘积 $\\bmod ${k}$ 为 $0..${k - 1}$ 的个数。`,
      vars: [
        { name: 'nums', value: fmtArray(nums), changed: true },
        { name: 'k', value: String(k), changed: true },
      ],
    },
    legend: [
      { label: '当前右端点元素', tone: 'sky' },
      { label: '已汇总子数组', tone: 'emerald' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '余数计数向量转移',
      equationTex: '\\text{ndp}[(r \\cdot v) \\bmod k] \\mathrel{+}= \\text{dp}[r], \\qquad \\text{ndp}[v] \\mathrel{+}= 1',
      sequence: nums.map((x) => ({ value: String(x), sub: `%${k}=${x % k}` })),
      cards: bucketCards(dp, result, null),
    }),
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化余数桶',
      lineKey: 'init',
      inlay: `dp=${fmtArray(dp)}, res=${fmtArray(result)}`,
      caption: `分配长度为 $k = ${k}$ 的滚动计数向量 $\\text{dp}$ 与累计答案数组 $\\text{result}$，全部清零。`,
      vars: [
        { name: 'dp', value: fmtArray(dp), changed: true, tone: 'sky' },
        { name: 'result', value: fmtArray(result), changed: true },
      ],
    },
    visual: makeMathVisual('math-state', {
      equationLabel: '初始计数向量',
      equationTex: `\\text{dp} = ${fmtArray(dp)}, \\qquad \\text{result} = ${fmtArray(result)}`,
      sequence: nums.map((x) => ({ value: String(x), sub: `%${k}=${x % k}` })),
      cards: bucketCards(dp, result, null),
    }),
  });

  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    const v = x % k;
    const ndp = Array<number>(k).fill(0);
    for (let r = 0; r < k; r++) {
      if (dp[r] > 0) ndp[(r * v) % k] += dp[r];
    }
    ndp[v]++;
    dp = ndp;
    for (let r = 0; r < k; r++) result[r] += dp[r];

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `右端点 i = ${i}`,
        lineKey: 'commit',
        inlay: `x=${x} (v=${v}) -> dp=${fmtArray(dp)}`,
        caption: `纳入 $\\text{nums}[${i}] = ${x}$（$v = ${x} \\bmod ${k} = ${v}$）：所有旧子数组乘以 $v$ 后累加进新余数桶，再加入单元素子数组 $[${i}..${i}]$ 得 $\\text{dp} = ${fmtArray(dp)}$，累计 $\\text{result} = ${fmtArray(result)}$。`,
        vars: [
          { name: 'i, x', value: `${i}, ${x} (mod ${k} = ${v})`, changed: true, tone: 'sky' },
          { name: 'dp', value: fmtArray(dp), changed: true, tone: 'sky' },
          { name: 'result', value: fmtArray(result), changed: true, tone: 'emerald' },
        ],
      },
      badges: [
        { label: 'v = x%k', value: String(v), tone: 'sky' },
        { label: 'result', value: fmtArray(result), tone: 'emerald' },
      ],
      visual: makeMathVisual('math-state', {
        equationLabel: `右端点 i = ${i} (v = ${v}) 转移`,
        equationTex: `\\text{dp} = ${fmtArray(dp)}, \\qquad \\text{result} = ${fmtArray(result)}`,
        sequence: nums.map((val, idx) => ({
          value: String(val),
          sub: `%${k}=${val % k}`,
          tone: idx === i ? 'sky' : idx < i ? 'emerald' : 'neutral',
          pointer: idx === i ? 'i' : undefined,
        })),
        cards: bucketCards(dp, result, v),
      }),
    });
  }

  const ret = fmtArray(result);
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ret}`,
      caption: `扫描完所有右端点，各余数对应子数组个数为 \`${ret}\`（总和 $${(nums.length * (nums.length + 1)) / 2}$）。`,
      returnValue: ret,
      vars: [{ name: 'result', value: ret, changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: ret, tone: 'emerald' }],
    visual: makeMathVisual('math-state', {
      equationLabel: '最终余数分桶',
      equationTex: `\\text{result} = ${ret}`,
      sequence: nums.map((val) => ({ value: String(val), sub: `%${k}=${val % k}`, tone: 'emerald' })),
      cards: bucketCards(dp, result, null),
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_3524: V2ProblemSpec = {
  id: 3524,
  archetype: '余数状态向量 DP',
  triggerCue: '看到「移除不重叠前后缀使剩余非空、按乘积 $\\bmod k$（$k \\le 5$）统计方案数」，优先想到**等价为非空连续子数组 + 按右端点维护长度为 $k$ 的余数计数向量 DP**。',
  summary: '维护 $\\text{dp}[r]$ 表示以当前右端点结尾且乘积 $\\bmod k = r$ 的子数组个数，每步将旧计数按 $(r \\cdot (x \\bmod k)) \\bmod k$ 累加迁移并加入单元素本身，实时汇总入 $\\text{result}$。',
  timeTex: 'O(nk)',
  spaceTex: 'O(k)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举所有非空连续子数组为什么既超时又溢出？',
      lead: '移除一段前缀和一段后缀留下的必然是一个非空连续子数组 $[i..j]$；但 $n \\le 10^5$ 时 $O(n^2)$ 枚举约 $5 \\times 10^9$ 个子数组必然超时，直接累乘更会瞬间天文溢出。',
      bullets: [
        '乘法取模满足 $(a \\cdot b) \\bmod k = ((a \\bmod k)(b \\bmod k)) \\bmod k$，且 $k \\le 5$ 余数状态极少。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '按右端点将所有子数组压缩为 $k$ 维余数计数向量',
      lead: '以位置 $i$ 结尾的子数组只来自两种构造：以 $i-1$ 结尾的子数组接上 $\\text{nums}[i]$，或单元素 $[i..i]$ 自身。因此无需关心左端点，只需记录每个余数 $r \\in [0, k-1]$ 有多少个以 $i-1$ 结尾的子数组。',
      bullets: [
        '当 $\\gcd(v, k) > 1$ 时映射 $r \\mapsto (r \\cdot v) \\bmod k$ 是多对一（如 $k=4, v=2$ 时 $0, 2$ 都落到 $0$），转移必须使用 `+=` 累加。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '滚动 $O(k)$ 向量单遍扫描，同步累加每个右端点贡献',
      lead: '先取 $v = x \\bmod k$ 避免大数乘法溢出，构建新向量 $\\text{ndp}$ 完成多对一累加并执行 $\\text{ndp}[v]{+}{+}$，随后把 $\\text{ndp}$ 逐项加进全局 $\\text{result}$。',
      formula: '\\text{ndp}[(r \\cdot (x \\bmod k)) \\bmod k] \\mathrel{+}= \\text{dp}[r], \\qquad \\text{ndp}[x \\bmod k] \\mathrel{+}= 1',
      formulaCaption: '时间复杂度 $O(nk)$，在 $n = 10^5, k \\le 5$ 下仅约 $5 \\times 10^5$ 次操作；计数总量可达 $5 \\times 10^9$ 须用 64 位整数。',
      bullets: [
        '所有桶之和恒等于 $\\frac{n(n+1)}{2}$，可作为快速自检不变量。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '多对一映射必须用 += 而不能用 =',
      detail: '如 $k = 4, v = 2$ 时余数 $0$ 与 $2$ 乘以 $2$ 后均变为 $0$，用赋值会覆盖掉先写入的计数。',
    },
    {
      label: '先降域取模再用 64 位存计数',
      detail: '先算 $v = x \\bmod k$ 保证 $r \\cdot v \\le 16$；子数组总数最多 $5 \\times 10^9$ 超过 32 位上限，结果数组须用 64 位整型。',
    },
  ],
  statement: {
    description: [
      '给你正整数数组 $\\text{nums}$ 和正整数 $k$。每次操作移除任意不重叠的前缀和后缀使剩余非空，返回长度为 $k$ 的数组 $\\text{result}$，其中 $\\text{result}[x]$ 为剩余元素乘积 $\\bmod k = x$ 的操作数。',
    ],
    examples: [
      { input: 'nums = [1, 2, 3, 4, 5], k = 3', output: '[9, 2, 4]', explanation: '共 $15$ 个非空子数组，乘积模 $3$ 余 $0, 1, 2$ 分别有 $9, 2, 4$ 个。' },
      { input: 'nums = [1, 2, 4, 8, 16, 32], k = 4', output: '[18, 1, 2, 0]', explanation: '除 $[1],[2],[1,2]$ 外其余 $18$ 个子数组乘积均被 $4$ 整除。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^9$', '$1 \\le k \\le 5$'],
  },
  engine: 'dp-2d',
  inputFields: [
    { key: 'nums', label: 'nums', widthClass: 'w-44', placeholder: '1, 2, 3, 4, 5', maxLength: 56 },
    { key: 'k', label: 'k', widthClass: 'w-16', placeholder: '3', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: '[1..5], k=3', inputs: { nums: '1, 2, 3, 4, 5', k: '3' }, expectedReturn: '[9, 2, 4]' },
    { id: 'ex2', label: '[1,2,4,8,16,32], k=4', inputs: { nums: '1, 2, 4, 8, 16, 32', k: '4' }, expectedReturn: '[18, 1, 2, 0]' },
    { id: 'ex3', label: '[1,1,2,1,1], k=2', inputs: { nums: '1, 1, 2, 1, 1', k: '2' }, expectedReturn: '[9, 6]' },
  ],
  invalidMessage: '请输入 1 到 10 个正整数及 1 <= k <= 5。',
  codeSpecs: CODE_3524,
  generateTrace: generateTrace3524,
};

/* ============================================================================
 * 3693. 爬楼梯 II (Climbing Stairs II) — 3-Step Rolling Linear DP
 * ============================================================================ */

const CODE_3693: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [3, 6, 10, 12],
    lineMap: { entry: 1, init: 3, iter: 6, shift: 10, return: 12 },
    code: `func minCost(n int, costs []int) int64 {
    const INF = math.MaxInt64 / 4
    a, b, c := INF, INF, int64(0)
    for j := 1; j <= n; j++ {
        best := min(a+9, b+4, c+1)
        cur := best + int64(costs[j-1])
        a, b, c = b, c, cur
    }
    return c
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 5, 6, 7],
    lineMap: { entry: 1, init: 3, iter: 5, shift: 6, return: 7 },
    code: `def minCost(n: int, costs: list[int]) -> int:
    INF = 10**18
    a, b, c = INF, INF, 0
    for j in range(1, n + 1):
        cur = min(a + 9, b + 4, c + 1) + costs[j - 1]
        a, b, c = b, c, cur
    return c`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [3, 5, 6, 8],
    lineMap: { entry: 1, init: 3, iter: 5, shift: 6, return: 8 },
    code: `long long minCost(int n, vector<int>& costs) {
    const long long INF = LLONG_MAX / 4;
    long long a = INF, b = INF, c = 0;
    for (int j = 1; j <= n; ++j) {
        long long cur = min({a + 9, b + 4, c + 1}) + costs[j - 1];
        a = b; b = c; c = cur;
    }
    return c;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 5, 6, 8],
    lineMap: { entry: 1, init: 3, iter: 5, shift: 6, return: 8 },
    code: `public long minCost(int n, int[] costs) {
    final long INF = Long.MAX_VALUE / 4;
    long a = INF, b = INF, c = 0;
    for (int j = 1; j <= n; j++) {
        long cur = Math.min(a + 9, Math.min(b + 4, c + 1)) + costs[j - 1];
        a = b; b = c; c = cur;
    }
    return c;
}`,
  },
];

// Verify Go lines for CODE_3693: 1:func, 3:a,b,c, 6:cur:=, 7:a,b,c=b,c,cur, 9:return c
CODE_3693[0].breakpoints = [3, 6, 7, 9];
CODE_3693[0].lineMap = { entry: 1, init: 3, iter: 6, shift: 7, return: 9 };

function generateTrace3693(inputs: Record<string, string>): V2TraceFrame[] {
  const costs = parseIntList(inputs.costs ?? '', { minLen: 1, maxLen: 10, minVal: 1, maxVal: 10000 });
  if (!costs) {
    return invalidFrame('请输入 $1 \\le n \\le 10$ 个正整数作为每级台阶成本，例如 `1, 2, 3, 4`。');
  }

  const n = costs.length;
  const dp: (number | null)[] = Array<number | null>(n + 1).fill(null);
  dp[0] = 0;
  const steps: V2TraceFrame[] = [];

  const renderStairs = (activeJ: number | null, fromIdx: number | null): LinearChipItem[] =>
    dp.map((val, idx) => ({
      value: val !== null ? String(val) : '?',
      sub: idx === 0 ? '起点(0)' : `c[${idx}]=${costs[idx - 1]}`,
      tone: idx === activeJ ? 'sky' : idx === fromIdx ? 'emerald' : val !== null ? 'neutral' : 'neutral',
      pointer: idx === activeJ ? 'j' : idx === fromIdx ? 'from' : undefined,
    }));

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `n=${n}, costs=${fmtArray(costs)}`,
      caption: `从第 $0$ 级跳至第 $n = ${n}$ 级，每步跨 $1, 2, 3$ 级并支付落点 $\\text{costs}[j] + (j - i)^2$，求最小总成本。`,
      vars: [
        { name: 'n', value: String(n), changed: true },
        { name: 'costs', value: fmtArray(costs), changed: true },
      ],
    },
    legend: [
      { label: '当前计算台阶 j', tone: 'sky' },
      { label: '最优前驱台阶 from', tone: 'emerald' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '分层 DAG 最短路转移',
      equationTex: '\\text{dp}[j] = \\text{costs}[j] + \\min\\bigl(\\text{dp}[j-1]+1,\\; \\text{dp}[j-2]+4,\\; \\text{dp}[j-3]+9\\bigr)',
      sequence: renderStairs(null, null),
      cards: [{ label: '起点 dp[0]', value: '0', sub: '第 0 级不付成本' }],
    }),
  });

  const INF = 1e15;
  let a = INF;
  let b = INF;
  let c = 0;

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化滚动三变量',
      lineKey: 'init',
      inlay: 'a=INF, b=INF, c=0',
      caption: `用滚动窗口 $(a, b, c) = (\\text{dp}[j-3], \\text{dp}[j-2], \\text{dp}[j-1])$，初始置 $a = b = +\\infty, c = 0$ 以哨兵自动屏蔽越界来源。`,
      vars: [
        { name: 'a, b', value: 'INF, INF' },
        { name: 'c (dp[0])', value: '0', changed: true, tone: 'sky' },
      ],
    },
    visual: makeMathVisual('math-state', {
      equationLabel: '滚动窗口初态',
      equationTex: '(a, b, c) = (+\\infty,\\; +\\infty,\\; 0)',
      sequence: renderStairs(0, null),
      cards: [{ label: 'c = dp[0]', value: '0', tone: 'sky' }],
    }),
  });

  for (let j = 1; j <= n; j++) {
    const c1 = c + 1;
    const c2 = b + 4;
    const c3 = a + 9;
    let bestJump = c1;
    let bestStep = 1;
    if (c2 < bestJump) {
      bestJump = c2;
      bestStep = 2;
    }
    if (c3 < bestJump) {
      bestJump = c3;
      bestStep = 3;
    }
    const cur = bestJump + costs[j - 1];
    dp[j] = cur;
    const fromIdx = j - bestStep;

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `到达第 ${j} 级`,
        lineKey: 'shift',
        inlay: `from ${fromIdx} (+${bestStep}^2) + ${costs[j - 1]} = ${cur}`,
        caption: `第 $j = ${j}$ 级（落点成本 $${costs[j - 1]}$）：最优来自第 $${fromIdx}$ 级跨 $${bestStep}$ 步（惩罚 $${bestStep * bestStep}$），得 $\\text{dp}[${j}] = ${dp[fromIdx]} + ${bestStep * bestStep} + ${costs[j - 1]} = ${cur}$。`,
        vars: [
          { name: 'j', value: String(j), changed: true, tone: 'sky' },
          { name: 'from', value: `${fromIdx} (step=${bestStep})`, tone: 'emerald' },
          { name: `costs[${j}]`, value: String(costs[j - 1]) },
          { name: `dp[${j}]`, value: String(cur), changed: true, tone: 'emerald' },
        ],
      },
      badges: [
        { label: 'j', value: String(j), tone: 'sky' },
        { label: `dp[${j}]`, value: String(cur), tone: 'emerald' },
      ],
      visual: makeMathVisual('math-state', {
        equationLabel: `台阶 ${j} 三来源比选`,
        equationTex: `\\text{dp}[${j}] = ${costs[j - 1]} + \\min\\{${c1},\\; ${c2 >= INF / 2 ? '\\infty' : c2},\\; ${c3 >= INF / 2 ? '\\infty' : c3}\\} = ${cur}`,
        sequence: renderStairs(j, fromIdx),
        cards: [
          { label: `跨 1 步 (c+1)`, value: String(c1), tone: bestStep === 1 ? 'emerald' : 'neutral' },
          { label: `跨 2 步 (b+4)`, value: c2 >= INF / 2 ? '∞' : String(c2), tone: bestStep === 2 ? 'emerald' : 'neutral' },
          { label: `跨 3 步 (a+9)`, value: c3 >= INF / 2 ? '∞' : String(c3), tone: bestStep === 3 ? 'emerald' : 'neutral' },
        ],
      }),
    });

    a = b;
    b = c;
    c = cur;
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${c}`,
      caption: `递推抵达第 $n = ${n}$ 级台阶，最小总成本为 $\\text{dp}[${n}] = ${c}$。`,
      returnValue: String(c),
      vars: [{ name: `c (dp[${n}])`, value: String(c), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: String(c), tone: 'emerald' }],
    visual: makeMathVisual('math-state', {
      equationLabel: '最终结果',
      equationTex: `\\text{Answer} = \\text{dp}[${n}] = ${c}`,
      sequence: renderStairs(n, null),
      cards: [{ label: '最小总成本', value: String(c), tone: 'emerald' }],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_3693: V2ProblemSpec = {
  id: 3693,
  archetype: '定宽窗口滚动 DP',
  triggerCue: '看到「从 $0$ 跳到 $n$、每步跨 $1\\sim 3$ 级且带平方跨步惩罚 $(j-i)^2$ 求最小总成本」，优先想到**拓扑序线性 DP + 滚动三变量**，$O(n)$ 时间 $O(1)$ 空间。',
  summary: '把楼梯视作分层有向无环图，用滚动三变量 $a, b, c$ 保存 $\\text{dp}[j-3], \\text{dp}[j-2], \\text{dp}[j-1]$，每步取 $\\min(a+9, b+4, c+1) + \\text{costs}[j-1]$ 向前推进。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '为何贪心选眼前最便宜的一跳会出错，搜索又会爆炸？',
      lead: '在 `[5, 1, 100, 100]` 中贪心走 `0 -> 2 -> 3 -> 4` 花费 $207$，而直接 `0 -> 2 -> 4` 只需 $109$；暴力枚举每步三叉分支又是 $O(3^n)$ 指数级。',
      bullets: [
        '到达同一级台阶后的未来决策空间完全一致，具备严格的无后效性与最优子结构。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '分离落点成本与平方惩罚，状态仅依赖前 3 格',
      lead: '定义 $\\text{dp}[j]$ 为到达第 $j$ 级的最小总成本（$\\text{dp}[0] = 0$）。落点成本 $\\text{costs}[j]$ 与起跳点无关，只需从 $j-1, j-2, j-3$ 中挑选 $\\text{dp}[i] + (j-i)^2$ 最小者。',
      bullets: [
        '跨步惩罚固定为常数 $1, 4, 9$，每个状态的转移只需 $3$ 次比较。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '哨兵无穷大 + 滚动三变量实现 $O(1)$ 空间递推',
      lead: '令 $(a, b, c) = (+\\infty, +\\infty, 0)$ 分别表示前 $3$ 级状态，每步算出 $\\text{cur} = \\min(a+9, b+4, c+1) + \\text{costs}[j-1]$ 并右移窗口，无需特判 $j = 1, 2$ 的越界来源。',
      formula: '\\text{cur} = \\min(a + 9,\\; b + 4,\\; c + 1) + \\text{costs}[j - 1], \\qquad (a, b, c) \\leftarrow (b, c, \\text{cur})',
      formulaCaption: '注意题面 $\\text{costs}$ 为 $1$-indexed，代码中对应 `costs[j - 1]`；答案上界约 $10^9$，使用 64 位整数更安全。',
      bullets: [
        '循环结束时 $c$ 即为到达第 $n$ 级台阶的最小总成本。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '题面 1-based 下标对齐',
      detail: '第 $j$ 级台阶（$1 \\le j \\le n$）的落点成本存放在 0-based 数组的 `costs[j - 1]` 中，第 $0$ 级免费。',
    },
    {
      label: '哨兵 INF 不可设为最大值本身',
      detail: '计算 `a + 9` 时若 `INF = INT_MAX` 或 `LLONG_MAX` 会直接溢出翻成负数，应取 `LLONG_MAX / 4`。',
    },
  ],
  statement: {
    description: [
      '楼梯有 $n + 1$ 级（编号 $0$ 到 $n$），给定长度为 $n$ 的数组 $\\text{costs}$（$1$-indexed），从第 $i$ 级只能跳到 $i+1, i+2$ 或 $i+3$，代价为 $\\text{costs}[j] + (j - i)^2$。',
      '从第 $0$ 级（初始成本 $0$）出发，返回到达第 $n$ 级的最小总成本。',
    ],
    examples: [
      { input: 'n = 4, costs = [1, 2, 3, 4]', output: '13', explanation: '路径 $0 \\to 1 \\to 2 \\to 4$，成本 $(1+1) + (2+1) + (4+4) = 13$。' },
      { input: 'n = 4, costs = [5, 1, 6, 2]', output: '11', explanation: '路径 $0 \\to 2 \\to 4$，成本 $(1+4) + (2+4) = 11$。' },
      { input: 'n = 3, costs = [9, 8, 3]', output: '12', explanation: '直接 $0 \\to 3$，成本 $3 + 3^2 = 12$。' },
    ],
    constraints: ['$1 \\le n = \\text{costs.length} \\le 10^5$', '$1 \\le \\text{costs}[i] \\le 10^4$'],
  },
  engine: 'dp-2d',
  inputFields: [
    { key: 'costs', label: 'costs', widthClass: 'w-44', placeholder: '1, 2, 3, 4', maxLength: 48 },
  ],
  presets: [
    { id: 'ex1', label: '[1, 2, 3, 4]', inputs: { costs: '1, 2, 3, 4' }, expectedReturn: '13' },
    { id: 'ex2', label: '[5, 1, 6, 2]', inputs: { costs: '5, 1, 6, 2' }, expectedReturn: '11' },
    { id: 'ex3', label: '[9, 8, 3]', inputs: { costs: '9, 8, 3' }, expectedReturn: '12' },
  ],
  invalidMessage: '请输入 1 到 10 个正整数作为每级台阶成本。',
  codeSpecs: CODE_3693,
  generateTrace: generateTrace3693,
};

/* ============================================================================
 * 3946. 购买最多物品数目 I — Multiple Sieve + 0/1 Knapsack + Min-Price Top-up
 * ============================================================================ */

const CODE_3946: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [7, 13, 19, 24],
    lineMap: { entry: 1, sieve: 7, knapsack: 13, topup: 19, return: 24 },
    code: `func maximumSaleItems(items [][]int, budget int) int {
    maxF := 0
    for _, it := range items { if it[0] > maxF { maxF = it[0] } }
    exact, cnt := make([]int, maxF+1), make([]int, maxF+1)
    for _, it := range items { exact[it[0]]++ }
    for f := 1; f <= maxF; f++ {
        for m := f; m <= maxF; m += f { cnt[f] += exact[m] }
    }
    dp := make([]int, budget+1)
    pMin := items[0][1]
    for _, it := range items {
        f, price := it[0], it[1]
        if price < pMin { pMin = price }
        for b := budget; b >= price; b-- {
            if dp[b-price]+cnt[f] > dp[b] { dp[b] = dp[b-price] + cnt[f] }
        }
    }
    ans := 0
    for b := 0; b <= budget; b++ {
        if v := dp[b] + (budget-b)/pMin; v > ans { ans = v }
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [6, 10, 14, 15],
    lineMap: { entry: 1, sieve: 6, knapsack: 10, topup: 14, return: 15 },
    code: `def maximumSaleItems(items: list[list[int]], budget: int) -> int:
    max_f = max(f for f, _ in items)
    exact = [0] * (max_f + 1)
    for f, _ in items: exact[f] += 1
    cnt = [0] * (max_f + 1)
    for f in range(1, max_f + 1):
        cnt[f] = sum(exact[m] for m in range(f, max_f + 1, f))
    dp = [0] * (budget + 1)
    for f, price in items:
        for b in range(budget, price - 1, -1):
            dp[b] = max(dp[b], dp[b - price] + cnt[f])
    p_min = min(p for _, p in items)
    ans = 0
    for b in range(budget + 1): ans = max(ans, dp[b] + (budget - b) // p_min)
    return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 13, 19, 21],
    lineMap: { entry: 1, sieve: 7, knapsack: 13, topup: 19, return: 21 },
    code: `int maximumSaleItems(vector<vector<int>>& items, int budget) {
    int maxF = 0, pMin = INT_MAX;
    for (auto& it : items) { maxF = max(maxF, it[0]); pMin = min(pMin, it[1]); }
    vector<int> exact(maxF + 1, 0), cnt(maxF + 1, 0);
    for (auto& it : items) exact[it[0]]++;
    for (int f = 1; f <= maxF; ++f)
        for (int m = f; m <= maxF; m += f) cnt[f] += exact[m];
    vector<int> dp(budget + 1, 0);
    for (auto& it : items) {
        int f = it[0], price = it[1];
        for (int b = budget; b >= price; --b)
            dp[b] = max(dp[b], dp[b - price] + cnt[f]);
    }
    int ans = 0;
    for (int b = 0; b <= budget; ++b)
        ans = max(ans, dp[b] + (budget - b) / pMin);
    return ans;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [7, 13, 16, 17],
    lineMap: { entry: 1, sieve: 7, knapsack: 13, topup: 16, return: 17 },
    code: `public int maximumSaleItems(int[][] items, int budget) {
    int maxF = 0, pMin = Integer.MAX_VALUE;
    for (int[] it : items) { maxF = Math.max(maxF, it[0]); pMin = Math.min(pMin, it[1]); }
    int[] exact = new int[maxF + 1], cnt = new int[maxF + 1];
    for (int[] it : items) exact[it[0]]++;
    for (int f = 1; f <= maxF; f++)
        for (int m = f; m <= maxF; m += f) cnt[f] += exact[m];
    int[] dp = new int[budget + 1];
    for (int[] it : items) {
        int f = it[0], price = it[1];
        for (int b = budget; b >= price; b--)
            dp[b] = Math.max(dp[b], dp[b - price] + cnt[f]);
    }
    int ans = 0;
    for (int b = 0; b <= budget; b++)
        ans = Math.max(ans, dp[b] + (budget - b) / pMin);
    return ans;
}`,
  },
];

// Verify exact lines for CODE_3946:
// Go: 1:func, 7:for m:=f, 15:if dp[b-price], 20:if v:=dp[b], 22:return ans
CODE_3946[0].breakpoints = [7, 15, 20, 22];
CODE_3946[0].lineMap = { entry: 1, sieve: 7, knapsack: 15, topup: 20, return: 22 };
// C++: 1:int, 7:for(int m, 12:dp[b]=max, 16:ans=max, 17:return ans
CODE_3946[2].breakpoints = [7, 12, 16, 17];
CODE_3946[2].lineMap = { entry: 1, sieve: 7, knapsack: 12, topup: 16, return: 17 };
// Java: 1:pub, 7:for(int m, 12:dp[b]=Math.max, 16:ans=Math.max, 17:return ans
CODE_3946[3].breakpoints = [7, 12, 16, 17];
CODE_3946[3].lineMap = { entry: 1, sieve: 7, knapsack: 12, topup: 16, return: 17 };

function generateTrace3946(inputs: Record<string, string>): V2TraceFrame[] {
  const items = parseIntPairs(inputs.items ?? '', {
    minLen: 1,
    maxLen: 8,
    minA: 1,
    maxA: 1500,
    minB: 1,
    maxB: 1500,
  });
  const budget = parseIntValue(inputs.budget ?? '', 1, 30);
  if (!items || budget === null) {
    return invalidFrame('请输入 1 到 8 个物品 `[factor,price]` 与 $1 \\le \\text{budget} \\le 30$，例如 `[6,2],[2,6],[3,4]` 与 `9`。');
  }

  let maxF = 0;
  let pMin = Infinity;
  for (const [f, p] of items) {
    if (f > maxF) maxF = f;
    if (p < pMin) pMin = p;
  }
  const exact = Array<number>(maxF + 1).fill(0);
  for (const [f] of items) exact[f]++;
  const cnt = Array<number>(maxF + 1).fill(0);
  for (let f = 1; f <= maxF; f++) {
    for (let m = f; m <= maxF; m += f) cnt[f] += exact[m];
  }

  const steps: V2TraceFrame[] = [];
  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `n=${items.length}, budget=${budget}`,
      caption: `读入 $${items.length}$ 类物品与总预算 $\\text{budget} = ${budget}$；先筛出每类首购总价值 $\\text{cnt}[f]$，再做 0/1 背包与最低价 $p_{\\min}$ 补货。`,
      vars: [
        { name: 'items', value: items.map(([f, p]) => `[${f},${p}]`).join(','), changed: true },
        { name: 'budget', value: String(budget), changed: true },
      ],
    },
    legend: [
      { label: '当前背包物品', tone: 'sky' },
      { label: '最优组合 / 补货', tone: 'emerald' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '0/1 背包 + 最低价补货',
      equationTex: '\\text{ans} = \\max_{0 \\le b \\le B}\\Bigl(\\text{dp}[b] + \\Bigl\\lfloor \\frac{B - b}{p_{\\min}} \\Bigr\\rfloor\\Bigr)',
      sequence: items.map(([f, p], i) => ({ value: `f=${f}`, sub: `$${p} [#${i}]` })),
      cards: [
        { label: 'budget', value: String(budget) },
        { label: '全场最低价 pMin', value: String(pMin), tone: 'sky' },
      ],
    }),
  });

  steps.push({
    debug: {
      stage: 'PHASE1',
      stageLabel: '倍数筛算首购价值',
      lineKey: 'sieve',
      inlay: `cnt = [${items.map(([f]) => cnt[f]).join(', ')}]`,
      caption: `通过调和级数倍数筛统计每类首购价值 $\\text{cnt}[f]$（含自身 $1$ 件 + 免费送出 $\\text{cnt}[f] - 1$ 件），全场最低价 $p_{\\min} = ${pMin}$。`,
      vars: [
        { name: '首购价值 cnt', value: items.map(([f], i) => `#${i}:${cnt[f]}`).join(', '), changed: true, tone: 'sky' },
        { name: 'pMin', value: String(pMin), tone: 'emerald' },
      ],
    },
    visual: makeMathVisual('math-state', {
      equationLabel: '首购价值 = 1 + 免费送出数',
      equationTex: `\\text{cnt}[f] = \\#\\{j : f \\mid \\text{factor}_j\\}, \\qquad p_{\\min} = ${pMin}`,
      sequence: items.map(([f, p]) => ({
        value: `val=${cnt[f]}`,
        sub: `f=${f}, p=${p}`,
        tone: 'sky',
      })),
      cards: items.slice(0, 6).map(([f, p], i) => ({
        label: `物品 #${i} (f=${f}, p=${p})`,
        value: `首购得 ${cnt[f]} 件`,
        sub: `自身 1 + 免费 ${cnt[f] - 1}`,
        tone: cnt[f] > 1 ? 'emerald' : 'neutral',
      })),
    }),
  });

  const dp = Array<number>(budget + 1).fill(0);
  for (let idx = 0; idx < items.length; idx++) {
    const [f, price] = items[idx];
    const val = cnt[f];
    let updated = 0;
    for (let b = budget; b >= price; b--) {
      if (dp[b - price] + val > dp[b]) {
        dp[b] = dp[b - price] + val;
        updated++;
      }
    }

    steps.push({
      debug: {
        stage: 'PHASE2',
        stageLabel: `0/1 背包物品 #${idx}`,
        lineKey: 'knapsack',
        inlay: `p=${price}, v=${val} -> dp[${budget}]=${dp[budget]}`,
        caption: `倒序遍历预算 $[${budget}..${price}]$ 决策物品 #${idx}（花费 $${price}$，首购价值 $${val}$）：刷新了 $${updated}$ 个预算槽，当前 $\\text{dp}[${budget}] = ${dp[budget]}$。`,
        vars: [
          { name: 'item', value: `#${idx} (f=${f}, p=${price}, v=${val})`, changed: true, tone: 'sky' },
          { name: `dp[${budget}]`, value: String(dp[budget]), changed: updated > 0, tone: 'emerald' },
        ],
      },
      badges: [
        { label: '物品', value: `#${idx}`, tone: 'sky' },
        { label: `dp[${budget}]`, value: String(dp[budget]), tone: 'emerald' },
      ],
      visual: makeMathVisual('math-state', {
        equationLabel: `0/1 背包倒序转移 (price=${price}, val=${val})`,
        equationTex: `\\text{dp}[b] \\leftarrow \\max\\bigl(\\text{dp}[b],\\; \\text{dp}[b - ${price}] + ${val}\\bigr)`,
        sequence: dp.slice(0, Math.min(dp.length, 12)).map((v, b) => ({
          value: String(v),
          sub: `b=${b}`,
          tone: b === budget ? 'emerald' : v > 0 ? 'sky' : 'neutral',
        })),
        cards: [
          { label: `物品 #${idx}`, value: `价 ${price} / 值 ${val}`, tone: 'sky' },
          { label: `dp[${budget}]`, value: String(dp[budget]), tone: 'emerald' },
        ],
      }),
    });
  }

  let ans = 0;
  let bestB = 0;
  let bestExtra = 0;
  for (let b = 0; b <= budget; b++) {
    const extra = Math.floor((budget - b) / pMin);
    const total = dp[b] + extra;
    if (total > ans) {
      ans = total;
      bestB = b;
      bestExtra = extra;
    }
  }

  steps.push({
    debug: {
      stage: 'ITER',
      stageLabel: '最低价补货枚举',
      lineKey: 'topup',
      inlay: `b=${bestB}: dp[${bestB}]=${dp[bestB]} + extra=${bestExtra} = ${ans}`,
      caption: `枚举首购预算 $b \\in [0, ${budget}]$：最优在 $b = ${bestB}$ 处，首购得 $\\text{dp}[${bestB}] = ${dp[bestB]}$ 件，剩余 $${budget - bestB}$ 元按最低价 $p_{\\min} = ${pMin}$ 补购 $${bestExtra}$ 件，共 $${ans}$ 件。`,
      vars: [
        { name: 'bestB', value: String(bestB), changed: true, tone: 'sky' },
        { name: `dp[${bestB}]`, value: String(dp[bestB]), tone: 'sky' },
        { name: 'extra', value: String(bestExtra), tone: 'emerald' },
        { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
      ],
    },
    badges: [
      { label: 'bestB', value: String(bestB), tone: 'sky' },
      { label: 'ans', value: String(ans), tone: 'emerald' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '首购 + 最低价追加最优分配',
      equationTex: `\\text{ans} = \\text{dp}[${bestB}] + \\Bigl\\lfloor \\frac{${budget} - ${bestB}}{${pMin}} \\Bigr\\rfloor = ${dp[bestB]} + ${bestExtra} = ${ans}`,
      sequence: dp.slice(0, Math.min(dp.length, 12)).map((v, b) => ({
        value: String(v),
        sub: `b=${b}`,
        tone: b === bestB ? 'emerald' : 'neutral',
        pointer: b === bestB ? 'b*' : undefined,
      })),
      cards: [
        { label: `首购花费 b* = ${bestB}`, value: `${dp[bestB]} 件`, tone: 'sky' },
        { label: `剩余 ${budget - bestB} 补货`, value: `+${bestExtra} 件 (单价 ${pMin})`, tone: 'emerald' },
        { label: '最大总件数', value: String(ans), tone: 'emerald' },
      ],
    }),
  });

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `在总预算 $${budget}$ 内最多可获得 $${ans}$ 件物品（含免费赠送）。`,
      returnValue: String(ans),
      vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
    visual: makeMathVisual('math-state', {
      equationLabel: '最终结果',
      equationTex: `\\text{Answer} = ${ans}`,
      sequence: items.map(([f, p]) => ({ value: `v=${cnt[f]}`, sub: `f=${f}, p=${p}`, tone: 'emerald' })),
      cards: [{ label: '最多物品总数', value: String(ans), tone: 'emerald' }],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_3946: V2ProblemSpec = {
  id: 3946,
  archetype: '倍数筛 + 0/1 背包 + 最低价补货',
  triggerCue: '看到「首购某类物品触发一次整除赠送、重复购只得 $1$ 件、预算 $B \\le 1500$ 求最大总件数」，优先想到**把每类拆成首购（0/1 背包）与追加（全买全场最低价）**。',
  summary: '用调和级数倍数筛算出每类首购总件数 $\\text{cnt}[f]$，在预算内做 0/1 背包求首购集合最大收益 $\\text{dp}[b]$，再将剩余预算全按最低价 $p_{\\min}$ 折算追加件。',
  timeTex: 'O(F \\log F + nB)',
  spaceTex: 'O(F + B)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '把整除赠送当成图传播，对每类枚举购买件数为什么太慢？',
      lead: '若直接对每类物品枚举购买件数 $k = 0, 1, 2, \\dots$ 做多重背包，复杂度为 $O(n B^2)$；且容易误把免费赠送当成需要去重模拟的传播过程。',
      bullets: [
        '题目明确不同来源送出的同一物品可重复计入，因此各类的免费赠品天然线性可加。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '拆账与交换论证：首购收益 $\\text{cnt}[f]$，追加件全认最低价 $p_{\\min}$',
      lead: '购买种类 $i$ 的第 $1$ 件可带来 $\\text{cnt}[f_i] = \\#\\{j : f_i \\mid f_j\\}$ 件收益（自身 $1$ 件加送出 $\\text{cnt}[f_i] - 1$ 件），第 $2$ 件起收益恒为 $1$。任何追加件若不是全场最便宜的物品，换成 $p_{\\min}$ 必然省钱且收益不减。',
      bullets: [
        '调和级数枚举倍数可在 $O(F \\log F)$ 内预处理所有 $\\text{cnt}[f]$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '0/1 背包决出首购集合，余款按 $p_{\\min}$ 批量折算',
      lead: '对每类物品以 $(price_i, \\text{cnt}[f_i])$ 倒序做标准 0/1 背包得 $\\text{dp}[b]$，最后枚举首购花费 $b \\in [0, B]$ 取 $\\text{dp}[b] + \\lfloor (B - b) / p_{\\min} \\rfloor$ 的最大值。',
      formula: '\\text{ans} = \\max_{0 \\le b \\le B}\\Bigl(\\text{dp}[b] + \\Bigl\\lfloor \\frac{B - b}{p_{\\min}} \\Bigr\\rfloor\\Bigr)',
      formulaCaption: '若最低价物品未被选入首购集合，用余款买它的第 $1$ 件收益 $\\text{cnt} \\ge 1$ 只多不少，上下界严格吻合。',
      bullets: [
        '0/1 背包必须倒序遍历预算，确保每类物品的首购免费触发至多计入一次。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '0/1 背包严禁正序遍历预算',
      detail: '正序会退化为完全背包，等价于允许同一类物品反复触发免费赠送，违背「重复购买不送额外免费件」的规则。',
    },
    {
      label: '整除方向是 $f_i \\mid f_j$（倍数方向）',
      detail: '购买因子为 $f_i$ 的物品赠送的是因子能被 $f_i$ 整除的倍数物品，倍数筛应从 $m = f$ 每次加 $f$ 累加 `exact[m]`。',
    },
  ],
  statement: {
    description: [
      '给你二维数组 $\\text{items}$（$\\text{items}[i] = [\\text{factor}_i, \\text{price}_i]$）与总预算 $\\text{budget}$。首次购买种类 $i$ 时，所有满足 $j \\neq i$ 且 $\\text{factor}_i \\mid \\text{factor}_j$ 的物品 $j$ 均免费得 $1$ 份（重复购 $i$ 不再触发，不同来源赠送可叠加）。',
      '返回花费不超过 $\\text{budget}$ 时最多可获得的总物品数（含免费件）。',
    ],
    examples: [
      { input: 'items = [[6,2],[2,6],[3,4]], budget = 9', output: '4', explanation: '买 $2$ 件物品 $0$ 与 $1$ 件物品 $2$（花 $8$），物品 $2$ 赠 $1$ 件物品 $0$，共 $4$ 件。' },
      { input: 'items = [[2,4],[3,2],[4,1],[6,4],[12,4]], budget = 8', output: '10', explanation: '买物品 $0, 1$ 各 $1$ 件、物品 $2$ 共 $2$ 件（花 $8$），共获赠 $6$ 件，合计 $10$ 件。' },
    ],
    constraints: ['$1 \\le \\text{items.length} \\le 1000$', '$1 \\le \\text{factor}_i, \\text{price}_i, \\text{budget} \\le 1500$'],
  },
  engine: 'dp-2d',
  inputFields: [
    { key: 'items', label: 'items', widthClass: 'w-52', placeholder: '[6,2],[2,6],[3,4]', maxLength: 64 },
    { key: 'budget', label: 'budget', widthClass: 'w-20', placeholder: '9', maxLength: 4 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (4)', inputs: { items: '[6,2],[2,6],[3,4]', budget: '9' }, expectedReturn: '4' },
    { id: 'ex2', label: '示例 2 (10)', inputs: { items: '[2,4],[3,2],[4,1],[6,4],[12,4]', budget: '8' }, expectedReturn: '10' },
    { id: 'edge', label: '预算不足 (0)', inputs: { items: '[6,5],[3,6]', budget: '3' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1 到 8 个 [factor,price] 物品对及 1 <= budget <= 30。',
  codeSpecs: CODE_3946,
  generateTrace: generateTrace3946,
};

export const DP_PART2_SPECS: V2ProblemSpec[] = [
  SPEC_3041,
  SPEC_3500,
  SPEC_3524,
  SPEC_3693,
  SPEC_3946,
];
