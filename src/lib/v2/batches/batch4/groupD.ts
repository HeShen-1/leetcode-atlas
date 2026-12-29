import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  buildLangSpec,
  fmtArr,
  fmtStr,
  makeLinearFrame,
  metricCard,
  parseIntArray,
  parseIntScalar,
  parseLowerString,
  seqFromNums,
  seqFromStr,
} from './shared.ts';

// Shared trace/code generator for #3903 (n <= 100) and #3904 (n <= 10^5)
function buildStableIndexCodeSpecs() {
  return [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func firstStableIndex(nums []int, k int) int {', 'entry'],
        ['    n := len(nums); sufMin := make([]int, n)', 'init'],
        ['    sufMin[n-1] = nums[n-1]', 'sufBase'],
        ['    for i := n - 2; i >= 0; i-- { sufMin[i] = min(sufMin[i+1], nums[i]) }', 'sufLoop'],
        ['    preMax := nums[0]', 'preInit'],
        ['    for i := 0; i < n; i++ {', 'loop'],
        ['        preMax = max(preMax, nums[i])', 'updMax'],
        ['        if preMax-sufMin[i] <= k { return i }', 'check'],
        ['    }', 'endLoop'],
        ['    return -1', 'retNone'],
        ['}', 'close'],
      ],
      ['sufLoop', 'updMax', 'check', 'retNone']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def firstStableIndex(self, nums: list[int], k: int) -> int:', 'entry'],
        ['        n = len(nums); suf_min = [0] * n', 'init'],
        ['        suf_min[-1] = nums[-1]', 'sufBase'],
        ['        for i in range(n - 2, -1, -1): suf_min[i] = min(suf_min[i + 1], nums[i])', 'sufLoop'],
        ['        pre_max = nums[0]', 'preInit'],
        ['        for i in range(n):', 'loop'],
        ['            pre_max = max(pre_max, nums[i])', 'updMax'],
        ['            if pre_max - suf_min[i] <= k: return i', 'check'],
        ['        return -1', 'retNone'],
      ],
      ['sufLoop', 'updMax', 'check', 'retNone']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int firstStableIndex(vector<int>& nums, int k) {', 'entry'],
        ['        int n = nums.size(); vector<int> sufMin(n);', 'init'],
        ['        sufMin[n - 1] = nums[n - 1];', 'sufBase'],
        ['        for (int i = n - 2; i >= 0; --i) sufMin[i] = min(sufMin[i + 1], nums[i]);', 'sufLoop'],
        ['        int preMax = nums[0];', 'preInit'],
        ['        for (int i = 0; i < n; ++i) {', 'loop'],
        ['            preMax = max(preMax, nums[i]);', 'updMax'],
        ['            if (preMax - sufMin[i] <= k) return i;', 'check'],
        ['        }', 'endLoop'],
        ['        return -1;', 'retNone'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['sufLoop', 'updMax', 'check', 'retNone']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int firstStableIndex(int[] nums, int k) {', 'entry'],
        ['        int n = nums.length; int[] sufMin = new int[n];', 'init'],
        ['        sufMin[n - 1] = nums[n - 1];', 'sufBase'],
        ['        for (int i = n - 2; i >= 0; i--) sufMin[i] = Math.min(sufMin[i + 1], nums[i]);', 'sufLoop'],
        ['        int preMax = nums[0];', 'preInit'],
        ['        for (int i = 0; i < n; i++) {', 'loop'],
        ['            preMax = Math.max(preMax, nums[i]);', 'updMax'],
        ['            if (preMax - sufMin[i] <= k) return i;', 'check'],
        ['        }', 'endLoop'],
        ['        return -1;', 'retNone'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['sufLoop', 'updMax', 'check', 'retNone']
    ),
  ];
}

function generateStableIndexTrace(inputs: Record<string, string>): V2TraceFrame[] {
  const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 14, minVal: 0, maxVal: 1_000_000_000 });
  const k = parseIntScalar(inputs.k, { min: 0, max: 1_000_000_000 });
  if (!nums || k === null) return [];

  const n = nums.length;
  const frames: V2TraceFrame[] = [];
  const legend: V2TraceFrame['legend'] = [
    { label: '当前扫描位 i', tone: 'sky' },
    { label: '不稳定值 > k', tone: 'pink' },
    { label: '首个稳定下标', tone: 'emerald' },
  ];

  frames.push(
    makeLinearFrame(
      {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `n=${n}, k=${k}`,
        caption: `传入数组 ${fmtArr(nums)} 与阈值 $k = ${k}$，寻找首个满足 $\\max(\\text{nums}[0..i]) - \\min(\\text{nums}[i..n-1]) \\le ${k}$ 的下标。`,
        vars: [
          { name: 'nums', value: fmtArr(nums), changed: true },
          { name: 'k', value: String(k), changed: true },
        ],
      },
      {
        equationLabel: '函数入口',
        equationTex: `\\text{preMax}[i] - \\text{sufMin}[i] \\le ${k}`,
        sequence: seqFromNums(nums),
        cards: [
          metricCard('数组长度 n', String(n), 'sky'),
          metricCard('稳定阈值 k', String(k), 'emerald'),
        ],
      },
      { legend, badges: [{ label: 'k', value: String(k), tone: 'neutral' }] }
    )
  );

  const sufMin = new Array<number>(n);
  sufMin[n - 1] = nums[n - 1];
  for (let i = n - 2; i >= 0; i--) {
    sufMin[i] = Math.min(sufMin[i + 1], nums[i]);
  }

  frames.push(
    makeLinearFrame(
      {
        stage: 'PHASE1',
        stageLabel: '预计算 sufMin',
        lineKey: 'sufLoop',
        inlay: `sufMin = ${fmtArr(sufMin)}`,
        caption: `从右向左扫描一次得到后缀最小值数组 $\\text{sufMin} = ${fmtArr(sufMin)}$。`,
        vars: [{ name: 'sufMin', value: fmtArr(sufMin), changed: true, tone: 'sky' }],
      },
      {
        equationLabel: '后缀最小值 sufMin',
        equationTex: `\\text{sufMin} = ${fmtArr(sufMin)}`,
        sequence: seqFromNums(nums, (_, idx) => ({ sub: `min=${sufMin[idx]}`, tone: 'sky' })),
        cards: [metricCard('sufMin', fmtArr(sufMin), 'sky')],
      },
      { legend }
    )
  );

  let preMax = nums[0];
  for (let i = 0; i < n; i++) {
    preMax = Math.max(preMax, nums[i]);
    const diff = preMax - sufMin[i];
    const ok = diff <= k;

    frames.push(
      makeLinearFrame(
        {
          stage: ok ? 'RETURN' : 'ITER',
          stageLabel: ok ? '返回' : `i = ${i}`,
          lineKey: 'check',
          inlay: `${preMax} - ${sufMin[i]} = ${diff} ${ok ? '<=' : '>'} ${k}`,
          caption: ok
            ? `下标 $i = ${i}$：前缀最大 $${preMax}$、后缀最小 $${sufMin[i]}$，不稳定值 $${diff} \\le ${k}$，首个稳定下标为 $${i}$！`
            : `下标 $i = ${i}$：前缀最大 $${preMax}$、后缀最小 $${sufMin[i]}$，不稳定值 $${diff} > ${k}$，继续向右检查。`,
          vars: [
            { name: 'i', value: String(i), changed: true },
            { name: 'preMax', value: String(preMax), changed: true, tone: 'sky' },
            { name: `sufMin[${i}]`, value: String(sufMin[i]) },
            { name: 'diff', value: String(diff), changed: true, tone: ok ? 'emerald' : 'pink' },
          ],
          ...(ok ? { returnValue: String(i) } : {}),
        },
        {
          equationLabel: ok ? `命中最小稳定下标 ${i}` : `检验下标 ${i}`,
          equationTex: `${preMax} - ${sufMin[i]} = ${diff} ${ok ? '\\le' : '>'} ${k}${ok ? ` \\implies \\text{return } ${i}` : ''}`,
          sequence: seqFromNums(nums, (_, idx) => {
            if (idx === i) return { sub: `差=${diff}`, tone: ok ? 'emerald' : 'pink', pointer: 'i' };
            return { sub: `min=${sufMin[idx]}`, tone: idx < i ? 'sky' : 'neutral' };
          }),
          cards: [
            metricCard('滚动 preMax', String(preMax), 'sky'),
            metricCard(`sufMin[${i}]`, String(sufMin[i]), 'neutral'),
            metricCard('不稳定值', String(diff), ok ? 'emerald' : 'pink', `阈值 <= ${k}`),
          ],
          isReturn: ok,
        },
        { legend, badges: [{ label: ok ? 'return' : 'diff', value: ok ? String(i) : String(diff), tone: ok ? 'emerald' : 'pink' }] }
      )
    );
    if (ok) return frames;
  }

  frames.push(
    makeLinearFrame(
      {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'retNone',
        inlay: 'return -1',
        caption: `所有下标的不稳定值均大于 $${k}$，返回 \`-1\`。`,
        vars: [{ name: 'return', value: '-1', changed: true, tone: 'pink' }],
        returnValue: '-1',
      },
      {
        equationLabel: '不存在稳定下标',
        equationTex: '\\text{return } -1',
        sequence: seqFromNums(nums, (_, idx) => ({ sub: `min=${sufMin[idx]}` })),
        cards: [metricCard('最终结果', '-1', 'pink', `均大于 k=${k}`)],
        isReturn: true,
      },
      { legend, badges: [{ label: 'return', value: '-1', tone: 'pink' }] }
    )
  );

  return frames;
}

// ---------------------------------------------------------------------------
// #3903 最小稳定下标 I
// ---------------------------------------------------------------------------
const spec3903: V2ProblemSpec = {
  id: 3903,
  archetype: '前后缀极值分解',
  triggerCue:
    '看到「找最小下标 $i$ 使 $\\max(\\text{nums}[0..i]) - \\min(\\text{nums}[i..n-1]) \\le k$」，优先想到**后缀最小数组 + 滚动前缀最大**两趟线性扫描，避免每下标重复扫两侧。',
  summary:
    '反向预计算后缀最小值数组 `sufMin`，再正向滚动维护前缀最大值 `preMax`，遇首个满足 `preMax - sufMin[i] <= k` 的下标立即返回。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '逐个下标向左右分别扫最大和最小，为什么有大量重复？',
      lead: '对每个 $i$ 重算 $\\max(\\text{nums}[0..i])$ 与 $\\min(\\text{nums}[i..n-1])$ 需要 $O(n^2)$ 比较；虽然本题 $n \\le 100$ 能过，但相邻下标的区间聚合高度重叠。',
      bullets: [
        '注意下标 $i$ 本身同时属于前缀 `[0..i]` 与后缀 `[i..n-1]`。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '差值没有单调性不能二分，但前后缀聚合可各自 $O(1)$ 递推',
      lead: '`preMax[i]` 与 `sufMin[i]` 虽都随 $i$ 单调不减，两者之差却可先升后降或先降后升，因此必须逐下标判定；将后缀最小提前算成数组后，每个位置的判定立即降为 $O(1)$。',
      bullets: [
        '反例 `[1, 5, 2]` 差值递增 `[0, 3, 3]`，`[5, 1, 6]` 差值递减 `[4, 4, 0]`，证明不可二分。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一趟反扫填 `sufMin` + 一趟正扫滚动 `preMax`，$O(n)$ 直达答案',
      lead: '从右向左填出 `sufMin[i] = min(sufMin[i+1], nums[i])`，再从左向右滚动更新 `preMax = max(preMax, nums[i])`，返回第一个满足 `preMax - sufMin[i] <= k` 的下标。',
      formula:
        '\\text{sufMin}[i] = \\min(\\text{sufMin}[i+1],\\, a_i), \\qquad \\text{preMax} - \\text{sufMin}[i] \\le k \\implies \\text{return } i',
      formulaCaption: '两趟线性扫描同样直接通吃放大版 3904（$n \\le 10^5$）。',
      bullets: [
        '仅做非负整数相减，差值 $\\le 10^9$，$32$ 位整型无溢出风险。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '不能对下标做二分查找',
      detail: '前缀最大与后缀最小同向不减，两者之差毫无单调性，二分会跳过真实最小稳定下标。',
    },
    {
      label: '两区间都在下标 $i$ 处闭区间重叠',
      detail: '`nums[i]` 同时参与 `preMax` 与 `sufMin[i]`，因此必须先用 `nums[i]` 更新 `preMax` 再判差值。',
    },
    {
      label: '单元素数组不稳定值恒为 $0$',
      detail: '$n = 1$ 时 `nums[0] - nums[0] = 0 <= k` 恒成立，必返回下标 `0`。',
    },
  ],
  statement: {
    description: [
      '给你长度不超过 $100$ 的非负整数数组 `nums` 和非负整数 `k`。定义下标 `i` 的不稳定值为 `max(nums[0..i]) - min(nums[i..n-1])`。',
      '返回最小的满足不稳定值 $\\le k$ 的下标；若不存在返回 `-1`。',
    ],
    examples: [
      { input: 'nums = [5, 0, 1, 4], k = 3', output: '3', explanation: '各下标不稳定值依次为 $5, 5, 4, 1$，首个 $\\le 3$ 的是下标 $3$。' },
      { input: 'nums = [3, 2, 1], k = 1', output: '-1', explanation: '三个位置不稳定值均为 $2 > 1$，返回 `-1`。' },
      { input: 'nums = [0], k = 0', output: '0', explanation: '下标 $0$ 不稳定值为 $0 \\le 0$，返回 $0$。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 100$', '$0 \\le \\text{nums}[i], k \\le 10^9$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-40', placeholder: '5,0,1,4' },
    { key: 'k', label: 'k =', widthClass: 'w-20', placeholder: '3' },
  ],
  presets: [
    { id: 'ex1', label: '例1 [5,0,1,4], k=3', inputs: { nums: '5,0,1,4', k: '3' }, expectedReturn: '3' },
    { id: 'ex2', label: '无解 [3,2,1], k=1', inputs: { nums: '3,2,1', k: '1' }, expectedReturn: '-1' },
    { id: 'ex3', label: '单元素 [0], k=0', inputs: { nums: '0', k: '0' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1 到 14 个非负整数作为 nums，以及非负整数 k。',
  codeSpecs: buildStableIndexCodeSpecs(),
  generateTrace: generateStableIndexTrace,
};

// ---------------------------------------------------------------------------
// #3904 最小稳定下标 II
// ---------------------------------------------------------------------------
const spec3904: V2ProblemSpec = {
  id: 3904,
  archetype: '前后缀极值分解',
  triggerCue:
    '看到「$n \\le 10^5$ 下求最小稳定下标 $\\max(\\text{nums}[0..i]) - \\min(\\text{nums}[i..n-1]) \\le k$」，暴力 $O(n^2)$ 已被封死，必须用**反向后缀最小数组 + 正向滚动前缀最大**压至 $O(n)$。',
  summary:
    '作为 3903 的大规模进阶版（$n \\le 10^5$），用一趟倒序预处理 `sufMin` 消除后缀重复扫描，再正序滚动 `preMax` 遇首个满足阈值的位置立即返回。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '为什么 3903 能过的 $O(n^2)$ 逐下标扫描在 II 版必然超时？',
      lead: '本题将数据规模从 $100$ 放大到 $10^5$，逐位置重扫前缀最大与后缀最小会做约 $5 \\times 10^9$ 次比较，必然超时。',
      bullets: [
        '每个下标只需一个左侧最大值和一个右侧最小值，无需反复重新遍历整段数组。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '左右聚合方向相反，留一个后缀数组即可做到 $O(1)$ 滚动判定',
      lead: '前缀最大值从左往右滚动一个标量 `preMax` 就能实时维护；后缀最小值依赖右侧元素，只需提前倒序扫一遍存入 `sufMin[0..n-1]`。',
      bullets: [
        '由于 `preMax - sufMin[i]` 同样无单调性，遍历每个下标不可省略，$O(n)$ 已是理论下界。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '两趟严格线性扫描，$O(n)$ 时间与 $O(n)$ 空间稳定过 $10^5$',
      lead: '第一趟倒序递推 `sufMin[i] = min(nums[i], sufMin[i+1])`；第二趟正序滚动 `preMax = max(preMax, nums[i])`，首次满足 `preMax - sufMin[i] <= k` 立刻返回。',
      formula:
        '\\text{sufMin}[i] = \\min(a_i,\\, \\text{sufMin}[i+1]), \\qquad \\min\\bigl\\{i \\mid \\max_{0\\le j\\le i} a_j - \\text{sufMin}[i] \\le k\\bigr\\}',
      formulaCaption: '空间只需一个长度为 $n$ 的 `sufMin` 数组，`preMax` 零额外数组开销。',
      bullets: [
        '所有输入非负且 $\\le 10^9$，差值不会超过 $10^9$，无整数溢出。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '不能只用 $O(1)$ 空间单趟扫描',
      detail: '前缀最大依赖左端、后缀最小依赖右端，方向相反必须至少保留一侧的 $O(n)$ 预处理数组。',
    },
    {
      label: '`k = 0` 时需前后缀极值严格相等',
      detail: '如 `[4, 3, 4]` 在 $k = 0$ 时不稳定值为 `[1, 1, 0]`，只有下标 `2` 满足 `4 - 4 == 0`。',
    },
    {
      label: '切忌在循环内调用切片求最值',
      detail: '若在 Python/Go 中对 `nums[i:]` 反复取 `min`，会隐式退化回 $O(n^2)$ 导致超时。',
    },
  ],
  statement: {
    description: [
      '与 3903 题面一致但规模放大到 $n \\le 10^5$：给你非负整数数组 `nums` 和整数 `k`，返回最小的下标 `i` 使 `max(nums[0..i]) - min(nums[i..n-1]) <= k`，不存在返回 `-1`。',
    ],
    examples: [
      { input: 'nums = [5, 0, 1, 4], k = 3', output: '3', explanation: '首个不稳定值 $\\le 3$ 的下标是 $3$（$5 - 4 = 1$）。' },
      { input: 'nums = [3, 2, 1], k = 1', output: '-1', explanation: '所有下标不稳定值均为 $2 > 1$。' },
      { input: 'nums = [4, 3, 4], k = 0', output: '2', explanation: '不稳定值依次为 $1, 1, 0$，首个 $\\le 0$ 的下标为 $2$。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$0 \\le \\text{nums}[i], k \\le 10^9$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-40', placeholder: '5,0,1,4' },
    { key: 'k', label: 'k =', widthClass: 'w-20', placeholder: '3' },
  ],
  presets: [
    { id: 'ex1', label: '例1 [5,0,1,4], k=3', inputs: { nums: '5,0,1,4', k: '3' }, expectedReturn: '3' },
    { id: 'ex2', label: '无解 [3,2,1], k=1', inputs: { nums: '3,2,1', k: '1' }, expectedReturn: '-1' },
    { id: 'k0', label: 'k=0 [4,3,4]', inputs: { nums: '4,3,4', k: '0' }, expectedReturn: '2' },
  ],
  invalidMessage: '请输入 1 到 14 个非负整数作为 nums，以及非负整数 k。',
  codeSpecs: buildStableIndexCodeSpecs(),
  generateTrace: generateStableIndexTrace,
};

// ---------------------------------------------------------------------------
// #3942 排序排列的最少操作数
// ---------------------------------------------------------------------------
const spec3942: V2ProblemSpec = {
  id: 3942,
  archetype: '二面体群环序分类',
  triggerCue:
    '看到「仅允许整数组反转 $R$ 与左旋一位 $L$，求排好 $0..n-1$ 排列的最少步数」，立刻识别**操作生成二面体群 $D_n$**：仅当原排列是循环升序或循环降序时有解，并按 $0$ 的下标套闭式最短词公式。',
  summary:
    '一次扫描判断排列是否为模 $n$ 意义下的循环升序或循环降序；若两者皆否返回 `-1`，否则根据元素 `0` 的下标分别比较正向与借反转反向的最短操作词取最小值。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '对排列状态做普通 BFS 为什么不可行？',
      lead: '长度为 $n \\le 10^5$ 的排列共有 $n!$ 种，直接以整个数组为节点建图搜索必然爆内存与超时。',
      bullets: [
        '关键结构：反转 $R$ 与左旋 $L$ 只能改变循环起点与方向，在任意输入上总共只能产生至多 $2n$ 种状态。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '可排序 $\\iff$ 排列是循环升序或循环降序，且最短词只有两种范式',
      lead: '因为 $R^2 = \\text{id}$ 且 $R L^b R = L^{-b}$（用两次反转把左旋变成右旋），所有有效最短词只需考察：升序环（$0$ 在下标 $i$）比「直接左旋 $i$ 次」vs「$R L^{(n-i)\\bmod n} R$」；降序环（$0$ 在下标 $i = \\text{nums}[0]$）比「先反转再左旋 $n-1-i$ 次」vs「先左旋 $(i+1)\\bmod n$ 次再反转」。',
      bullets: [
        '当 $n = 2$ 时 `[1, 0]` 同时满足循环升序与循环降序，两侧公式都要计算再取最小值。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一趟模 $n$ 判环序 + 两条闭式公式，$O(n)$ 时间 $O(1)$ 空间出解',
      lead: '单趟检查 `nums[j] == (nums[0] + j) % n` 与 `nums[j] == (nums[0] - j + n) % n`，按成立情况代入对应闭式公式取 `min`，全不成立返回 `-1`。',
      formula:
        '\\text{ans}_{\\text{asc}} = \\min\\bigl(i,\\, (n - i) \\bmod n + 2\\bigr), \\qquad \\text{ans}_{\\text{desc}} = \\min\\bigl(n - i,\\, (i + 1) \\bmod n + 1\\bigr)',
      formulaCaption: '升序环中 $0$ 位于 $i = (n - \\text{nums}[0]) \\bmod n$；降序环中 $0$ 位于 $i = \\text{nums}[0]$。',
      bullets: [
        '无需建图或队列，一次线性遍历即可兼顾全部边界。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '降序环「先左旋再反转」加的是 $1$ 不是 $2$',
      detail: '先左旋 $(i+1) \\bmod n$ 次变成 `[n-1, ..., 0]` 再做 $1$ 次反转即完成，总代价 $(i+1) \\bmod n + 1$。',
    },
    {
      label: 'C++/Go 负数取模必须补 `+ n`',
      detail: '检查降序环时 `nums[0] - j` 可能为负，必须写 `((nums[0] - j) % n + n) % n` 以避免负余数误判。',
    },
    {
      label: '`n <= 2` 时升序与降序可同时成立',
      detail: '如 `[1, 0]` 既是升序环又是降序环，不能用 `else if` 互斥，必须两侧都算取最小值。',
    },
  ],
  statement: {
    description: [
      '给你一个由 $0$ 到 $n - 1$ 组成的排列 `nums`。每次只能执行以下两种操作之一：反转整个数组，或将数组整体左旋一位。',
      '返回将 `nums` 排为升序 `[0, 1, ..., n-1]` 的最少操作次数；若无法排序返回 `-1`。',
    ],
    examples: [
      { input: 'nums = [0, 2, 1]', output: '2', explanation: '先左旋得 `[2, 1, 0]`，再反转得 `[0, 1, 2]`，共 $2$ 步。' },
      { input: 'nums = [1, 0, 2]', output: '2', explanation: '先反转得 `[2, 0, 1]`，再左旋得 `[0, 1, 2]`，共 $2$ 步。' },
      { input: 'nums = [2, 0, 1, 3]', output: '-1', explanation: '既非循环升序也非循环降序，无法排好。' },
    ],
    constraints: ['$1 \\le n = \\text{nums.length} \\le 10^5$', '`nums` 是 $0$ 到 $n - 1$ 的一个排列'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '0,2,1' }],
  presets: [
    { id: 'ex1', label: '例1 [0,2,1]', inputs: { nums: '0,2,1' }, expectedReturn: '2' },
    { id: 'ex2', label: '例2 [1,0,2]', inputs: { nums: '1,0,2' }, expectedReturn: '2' },
    { id: 'ex3', label: '无解 [2,0,1,3]', inputs: { nums: '2,0,1,3' }, expectedReturn: '-1' },
  ],
  invalidMessage: '请输入 0..n-1 的合法排列（长度 1..12），例如 0,2,1。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func minOperations(nums []int) int {', 'entry'],
        ['    n := len(nums); if n == 1 { return 0 }', 'base'],
        ['    asc, desc := true, true', 'init'],
        ['    for j := 0; j < n; j++ {', 'loop'],
        ['        if nums[j] != (nums[0]+j)%n { asc = false }', 'checkAsc'],
        ['        if nums[j] != ((nums[0]-j)%n+n)%n { desc = false }', 'checkDesc'],
        ['    }', 'endLoop'],
        ['    ans := -1', 'initAns'],
        ['    if asc { i := (n - nums[0]) % n; ans = min(i, (n-i)%n+2) }', 'calcAsc'],
        ['    if desc { i := nums[0]; cand := min(n-i, (i+1)%n+1); if ans == -1 || cand < ans { ans = cand } }', 'calcDesc'],
        ['    return ans', 'return'],
        ['}', 'close'],
      ],
      ['init', 'checkAsc', 'calcAsc', 'calcDesc', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def minOperations(self, nums: List[int]) -> int:', 'entry'],
        ['        n = len(nums)', 'base'],
        ['        if n == 1: return 0', 'baseRet'],
        ['        asc = desc = True', 'init'],
        ['        for j in range(n):', 'loop'],
        ['            if nums[j] != (nums[0] + j) % n: asc = False', 'checkAsc'],
        ['            if nums[j] != (nums[0] - j) % n: desc = False', 'checkDesc'],
        ['        ans = -1', 'initAns'],
        ['        if asc: i = (n - nums[0]) % n; ans = min(i, (n - i) % n + 2)', 'calcAsc'],
        ['        if desc: i = nums[0]; cand = min(n - i, (i + 1) % n + 1); ans = cand if ans == -1 else min(ans, cand)', 'calcDesc'],
        ['        return ans', 'return'],
      ],
      ['init', 'checkAsc', 'calcAsc', 'calcDesc', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int minOperations(vector<int>& nums) {', 'entry'],
        ['        int n = nums.size(); if (n == 1) return 0;', 'base'],
        ['        bool asc = true, desc = true;', 'init'],
        ['        for (int j = 0; j < n; j++) {', 'loop'],
        ['            if (nums[j] != (nums[0] + j) % n) asc = false;', 'checkAsc'],
        ['            if (nums[j] != ((nums[0] - j) % n + n) % n) desc = false;', 'checkDesc'],
        ['        }', 'endLoop'],
        ['        int ans = -1;', 'initAns'],
        ['        if (asc) { int i = (n - nums[0]) % n; ans = min(i, (n - i) % n + 2); }', 'calcAsc'],
        ['        if (desc) { int i = nums[0]; int cand = min(n - i, (i + 1) % n + 1); ans = ans == -1 ? cand : min(ans, cand); }', 'calcDesc'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['init', 'checkAsc', 'calcAsc', 'calcDesc', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int minOperations(int[] nums) {', 'entry'],
        ['        int n = nums.length; if (n == 1) return 0;', 'base'],
        ['        boolean asc = true, desc = true;', 'init'],
        ['        for (int j = 0; j < n; j++) {', 'loop'],
        ['            if (nums[j] != (nums[0] + j) % n) asc = false;', 'checkAsc'],
        ['            if (nums[j] != (nums[0] - j + n) % n) desc = false;', 'checkDesc'],
        ['        }', 'endLoop'],
        ['        int ans = -1;', 'initAns'],
        ['        if (asc) { int i = (n - nums[0]) % n; ans = Math.min(i, (n - i) % n + 2); }', 'calcAsc'],
        ['        if (desc) { int i = nums[0]; int cand = Math.min(n - i, (i + 1) % n + 1); ans = ans == -1 ? cand : Math.min(ans, cand); }', 'calcDesc'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['init', 'checkAsc', 'calcAsc', 'calcDesc', 'return']
    ),
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 12, minVal: 0, maxVal: 11 });
    if (!nums) return [];
    const n = nums.length;
    const seen = new Set(nums);
    if (seen.size !== n || Math.max(...nums) !== n - 1 || Math.min(...nums) !== 0) return [];

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '零元素位置 / 环序吻合', tone: 'emerald' },
      { label: '环序破坏位', tone: 'pink' },
      { label: '当前扫描位', tone: 'sky' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入 $0..${n - 1}$ 排列 ${fmtArr(nums)}，检验其是否落入循环升序或循环降序轨道。`,
          vars: [{ name: 'nums', value: fmtArr(nums), changed: true }],
        },
        {
          equationLabel: '函数入口',
          equationTex: `n = ${n},\\quad D_${n}\\ \\text{轨道检验}`,
          sequence: seqFromNums(nums, (v) => (v === 0 ? { sub: '零点', tone: 'emerald' } : {})),
          cards: [metricCard('排列长度 n', String(n), 'sky')],
        },
        { legend }
      )
    );

    if (n === 1) {
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'base',
            inlay: 'return 0',
            caption: '单元素 `[0]` 已有序，直接返回 $0$。',
            vars: [{ name: 'return', value: '0', changed: true, tone: 'emerald' }],
            returnValue: '0',
          },
          {
            equationLabel: '单元素已有序',
            equationTex: '\\text{return } 0',
            sequence: seqFromNums(nums, () => ({ tone: 'emerald' })),
            cards: [metricCard('最少操作数', '0', 'emerald')],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: '0', tone: 'emerald' }] }
        )
      );
      return frames;
    }

    let asc = true;
    let desc = true;
    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'asc = true, desc = true',
          caption: '初始化两个环序标记 `asc = true`、`desc = true`，准备逐位检验模 $n$ 相邻关系。',
          vars: [
            { name: 'asc', value: 'true', changed: true },
            { name: 'desc', value: 'true', changed: true },
          ],
        },
        {
          equationLabel: '初始化环序标记',
          equationTex: `a_j \\equiv (a_0 \\pm j) \\pmod{${n}}`,
          sequence: seqFromNums(nums),
          cards: [
            metricCard('升序环 asc', 'true', 'sky'),
            metricCard('降序环 desc', 'true', 'sky'),
          ],
        },
        { legend }
      )
    );

    for (let j = 0; j < n; j++) {
      const expAsc = (nums[0] + j) % n;
      const expDesc = (((nums[0] - j) % n) + n) % n;
      const ascOk = nums[j] === expAsc;
      const descOk = nums[j] === expDesc;
      if (!ascOk) asc = false;
      if (!descOk) desc = false;

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `j = ${j}`,
            lineKey: !ascOk ? 'checkAsc' : 'checkDesc',
            inlay: `nums[${j}]=${nums[j]}, asc=${asc}, desc=${desc}`,
            caption: `下标 $j = ${j}$：值为 $${nums[j]}$，期望升序环 $${expAsc}$、降序环 $${expDesc}$，更新 \`asc = ${asc}, desc = ${desc}\`。`,
            vars: [
              { name: 'j', value: String(j), changed: true },
              { name: `nums[${j}]`, value: String(nums[j]) },
              { name: 'asc', value: String(asc), tone: asc ? 'emerald' : 'pink' },
              { name: 'desc', value: String(desc), tone: desc ? 'emerald' : 'pink' },
            ],
          },
          {
            equationLabel: `检验模 ${n} 环序 j = ${j}`,
            equationTex: `a_${j} = ${nums[j]}\\quad (\\text{asc期望 } ${expAsc},\\ \\text{desc期望 } ${expDesc})`,
            sequence: seqFromNums(nums, (v, idx) => ({
              sub: v === 0 ? '零点' : `[${idx}]`,
              tone: idx === j ? (asc || desc ? 'sky' : 'pink') : v === 0 ? 'emerald' : 'neutral',
              pointer: idx === j ? 'j' : undefined,
            })),
            cards: [
              metricCard('升序环 asc', String(asc), asc ? 'emerald' : 'pink'),
              metricCard('降序环 desc', String(desc), desc ? 'emerald' : 'pink'),
            ],
          },
          { legend }
        )
      );
    }

    let ans = -1;
    if (asc) {
      const i = (n - nums[0]) % n;
      const direct = i;
      const revWay = ((n - i) % n) + 2;
      ans = Math.min(direct, revWay);
      frames.push(
        makeLinearFrame(
          {
            stage: 'PHASE2',
            stageLabel: '升序环代价',
            lineKey: 'calcAsc',
            inlay: `i=${i}, min(${direct}, ${revWay})=${ans}`,
            caption: `排列是升序环且 \`0\` 在下标 $${i}$：直接左旋需 $${direct}$ 步，\`R + L^${(n - i) % n} + R\` 需 $${revWay}$ 步，取最小 $${ans}$。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: '升序环最短操作词',
            equationTex: `\\text{ans}_{\\text{asc}} = \\min(${direct},\\ ${revWay}) = ${ans}`,
            sequence: seqFromNums(nums, (v, idx) => ({
              sub: v === 0 ? `i=${i}` : `[${idx}]`,
              tone: v === 0 ? 'emerald' : 'sky',
            })),
            cards: [
              metricCard('直接左旋', `${direct} 步`, 'sky'),
              metricCard('反转夹左旋', `${revWay} 步`, 'sky'),
              metricCard('当前最优', String(ans), 'emerald'),
            ],
          },
          { legend }
        )
      );
    }

    if (desc) {
      const i = nums[0];
      const revFirst = n - i;
      const rotFirst = ((i + 1) % n) + 1;
      const cand = Math.min(revFirst, rotFirst);
      ans = ans === -1 ? cand : Math.min(ans, cand);
      frames.push(
        makeLinearFrame(
          {
            stage: 'PHASE2',
            stageLabel: '降序环代价',
            lineKey: 'calcDesc',
            inlay: `i=${i}, min(${revFirst}, ${rotFirst})=${cand}`,
            caption: `排列是降序环且 \`0\` 在下标 $${i}$：先反转再左旋需 $${revFirst}$ 步，先左旋再反转需 $${rotFirst}$ 步，最优为 $${ans}$。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'cand', value: String(cand), changed: true, tone: 'sky' },
              { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: '降序环最短操作词',
            equationTex: `\\text{ans}_{\\text{desc}} = \\min(${revFirst},\\ ${rotFirst}) = ${cand}`,
            sequence: seqFromNums(nums, (v, idx) => ({
              sub: v === 0 ? `i=${i}` : `[${idx}]`,
              tone: v === 0 ? 'emerald' : 'sky',
            })),
            cards: [
              metricCard('先反转再左旋', `${revFirst} 步`, 'sky'),
              metricCard('先左旋再反转', `${rotFirst} 步`, 'sky'),
              metricCard('当前最优', String(ans), 'emerald'),
            ],
          },
          { legend }
        )
      );
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: ans >= 0 ? `最少经过 $${ans}$ 次操作可将排列排为升序。` : '既非循环升序也非循环降序，返回 `-1`。',
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: ans >= 0 ? 'emerald' : 'pink' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '返回最少操作数',
          equationTex: `\\text{return } ${ans}`,
          sequence: seqFromNums(nums, (v) => ({ tone: ans >= 0 ? (v === 0 ? 'emerald' : 'sky') : 'pink' })),
          cards: [metricCard('最少操作数', String(ans), ans >= 0 ? 'emerald' : 'pink')],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: ans >= 0 ? 'emerald' : 'pink' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3964 照亮道路的最少灯泡数
// ---------------------------------------------------------------------------
const spec3964: V2ProblemSpec = {
  id: 3964,
  archetype: '差分覆盖贪心',
  triggerCue:
    '看到「原有灯泡各照亮 $[i-v, i+v]$，补装半径 $1$ 的额外灯泡照亮整条路」，优先想到**差分数组 $O(n)$ 标记原有照亮区间 + 遇暗点贪心向右放到 $i + 1$（覆盖至 $i + 2$）**。',
  summary:
    '先用长度为 $n + 1$ 的差分数组累加所有原有灯泡的钳制覆盖区间，再从左向右逐格还原前缀和 `cur`，遇未照亮位置即补装一盏覆盖到 `i + 2` 的额外灯泡。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '逐盏原有灯泡遍历 $[i-v, i+v]$ 标记可见格为什么超时？',
      lead: '当 $n \\le 10^5$ 且每个 `lights[i]` 可高达 $n$ 时，直接枚举区间逐格标记需要 $O(n^2)$ 时间，必然超时。',
      bullets: [
        '静静态区间批量 $+1$ 再做单次前缀查询，正是差分数组的标准主场。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '遇到最左侧暗点 `i`，额外灯泡尽量往右装到 `i + 1` 最优',
      lead: '下标 $< i$ 的格子均已照亮；为了覆盖暗点 `i`，新灯泡必须装在 $[i-1, i+1]$ 内。把它尽量向右装在 $\\min(n-1, i+1)$，既能照亮 `i`，又能把覆盖推进到最远的 `i + 2`，由交换论证严格不劣。',
      bullets: [
        '题目允许在任意位置加装额外灯泡，即便 `i + 1` 已有光也不妨碍安装。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '差分还原 + 逐格贪心维护 `coveredUntil`，$O(n)$ 一次走完',
      lead: '对每个 $v = \\text{lights}[i] > 0$，令 $L = \\max(0, i-v), R = \\min(n-1, i+v)$ 执行 `diff[L]++`, `diff[R+1]--`。随后逐格累加 `cur += diff[i]`，若 `cur == 0 && i > coveredUntil` 则 `ans++` 且 `coveredUntil = i + 2`。',
      formula:
        '\\text{diff}[L] \\mathrel{+}= 1,\\ \\text{diff}[R+1] \\mathrel{-}= 1; \\qquad (\\text{cur}=0 \\land i > \\text{coveredUntil}) \\implies \\text{ans}++,\\ \\text{coveredUntil}=i+2',
      formulaCaption: '必须逐格推进下标 `i` 维护前缀和 `cur`，用 `coveredUntil` 跳过已补亮位置。',
      bullets: [
        '两次线性扫描总时间 $O(n)$、空间 $O(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '补灯时切忌直接写 `i += 3` 跳步',
      detail: '边算前缀和边贪心时若跳过 `i + 1`、`i + 2`，会漏累加 `diff[i+1]` 与 `diff[i+2]`，导致后续原灯覆盖计数全错。',
    },
    {
      label: '区间端点必须钳制到 `[0, n - 1]`',
      detail: '因为 `lights[i]` 可达 $n$，未对 `i - v` 和 `i + v` 做边界钳制会导致 `diff` 数组越界。',
    },
    {
      label: '全亮道路返回 $0$、单暗格 `[0]` 返回 $1$',
      detail: '原灯已完全照亮时不会触发补灯分支；`[0]` 在 $i = 0$ 处触发一次补灯返回 $1$。',
    },
  ],
  statement: {
    description: [
      '给你长度为 `n` 的数组 `lights`，若 `lights[i] = v > 0`，则位置 `i` 的原有灯泡照亮 `[max(0, i-v), min(n-1, i+v)]`。',
      '你可以在任意位置安装额外灯泡（每盏照亮 `[j-1, j+1]`），返回使全部 $n$ 个位置都可见所需的最少额外灯泡数。',
    ],
    examples: [
      { input: 'lights = [0, 0, 0, 0]', output: '2', explanation: '在下标 $1$ 和 $3$ 各装一盏额外灯泡，分别照亮 `[0..2]` 和 `[2..3]`，共 $2$ 盏。' },
      { input: 'lights = [0, 0, 0, 2, 0]', output: '1', explanation: '原灯泡照亮 `[1..4]`，只需补装 $1$ 盏覆盖位置 $0$。' },
    ],
    constraints: ['$1 \\le n = \\text{lights.length} \\le 10^5$', '$0 \\le \\text{lights}[i] \\le n$'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 'lights', label: 'lights =', widthClass: 'w-48', placeholder: '0,0,0,2,0' }],
  presets: [
    { id: 'ex1', label: '例1 [0,0,0,0]', inputs: { lights: '0,0,0,0' }, expectedReturn: '2' },
    { id: 'ex2', label: '例2 [0,0,0,2,0]', inputs: { lights: '0,0,0,2,0' }, expectedReturn: '1' },
    { id: 'allLit', label: '全亮 [1,0,1]', inputs: { lights: '1,0,1' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1 到 14 个非负整数，用逗号分隔，例如 0,0,0,2,0。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func minLights(lights []int) int {', 'entry'],
        ['    n := len(lights); diff := make([]int, n+1)', 'initDiff'],
        ['    for i, v := range lights {', 'diffLoop'],
        ['        if v > 0 { diff[max(0, i-v)]++; diff[min(n-1, i+v)+1]-- }', 'diffMark'],
        ['    }', 'endDiff'],
        ['    ans, cur, coveredUntil := 0, 0, -1', 'initGreedy'],
        ['    for i := 0; i < n; i++ {', 'scanLoop'],
        ['        cur += diff[i]', 'accCur'],
        ['        if cur == 0 && i > coveredUntil {', 'needLight'],
        ['            ans++; coveredUntil = i + 2', 'placeLight'],
        ['        }', 'endNeed'],
        ['    }', 'endScan'],
        ['    return ans', 'return'],
        ['}', 'close'],
      ],
      ['diffMark', 'accCur', 'placeLight', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def minLights(self, lights: list[int]) -> int:', 'entry'],
        ['        n = len(lights); diff = [0] * (n + 1)', 'initDiff'],
        ['        for i, v in enumerate(lights):', 'diffLoop'],
        ['            if v > 0: diff[max(0, i - v)] += 1; diff[min(n - 1, i + v) + 1] -= 1', 'diffMark'],
        ['        ans = cur = 0; covered_until = -1', 'initGreedy'],
        ['        for i in range(n):', 'scanLoop'],
        ['            cur += diff[i]', 'accCur'],
        ['            if cur == 0 and i > covered_until:', 'needLight'],
        ['                ans += 1; covered_until = i + 2', 'placeLight'],
        ['        return ans', 'return'],
      ],
      ['diffMark', 'accCur', 'placeLight', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int minLights(vector<int>& lights) {', 'entry'],
        ['        int n = lights.size(); vector<int> diff(n + 1, 0);', 'initDiff'],
        ['        for (int i = 0; i < n; ++i) if (lights[i] > 0) {', 'diffLoop'],
        ['            diff[max(0, i - lights[i])]++; diff[min(n - 1, i + lights[i]) + 1]--;', 'diffMark'],
        ['        }', 'endDiff'],
        ['        int ans = 0, cur = 0, coveredUntil = -1;', 'initGreedy'],
        ['        for (int i = 0; i < n; ++i) {', 'scanLoop'],
        ['            cur += diff[i];', 'accCur'],
        ['            if (cur == 0 && i > coveredUntil) { ans++; coveredUntil = i + 2; }', 'placeLight'],
        ['        }', 'endScan'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['diffMark', 'accCur', 'placeLight', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int minLights(int[] lights) {', 'entry'],
        ['        int n = lights.length; int[] diff = new int[n + 1];', 'initDiff'],
        ['        for (int i = 0; i < n; i++) if (lights[i] > 0) {', 'diffLoop'],
        ['            diff[Math.max(0, i - lights[i])]++; diff[Math.min(n - 1, i + lights[i]) + 1]--;', 'diffMark'],
        ['        }', 'endDiff'],
        ['        int ans = 0, cur = 0, coveredUntil = -1;', 'initGreedy'],
        ['        for (int i = 0; i < n; i++) {', 'scanLoop'],
        ['            cur += diff[i];', 'accCur'],
        ['            if (cur == 0 && i > coveredUntil) { ans++; coveredUntil = i + 2; }', 'placeLight'],
        ['        }', 'endScan'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['diffMark', 'accCur', 'placeLight', 'return']
    ),
  ],
  generateTrace(inputs) {
    const lights = parseIntArray(inputs.lights, { minLen: 1, maxLen: 14, minVal: 0, maxVal: 20 });
    if (!lights) return [];

    const n = lights.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '已被原灯或新灯照亮', tone: 'emerald' },
      { label: '遇暗点补装额外灯泡', tone: 'pink' },
      { label: '当前扫描格', tone: 'sky' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入道路灯泡数组 ${fmtArr(lights)}，先用差分标记原有覆盖，再贪心补齐剩余暗区。`,
          vars: [{ name: 'lights', value: fmtArr(lights), changed: true }],
        },
        {
          equationLabel: '函数入口',
          equationTex: `n = ${n},\\quad \\text{原灯覆盖 } [\\max(0,i-v),\\ \\min(n-1,i+v)]`,
          sequence: seqFromNums(lights, (v) => ({ sub: v > 0 ? `r=${v}` : '暗', tone: v > 0 ? 'sky' : 'neutral' })),
          cards: [metricCard('道路长度 n', String(n), 'sky')],
        },
        { legend }
      )
    );

    const diff = new Array<number>(n + 1).fill(0);
    for (let i = 0; i < n; i++) {
      const v = lights[i];
      if (v > 0) {
        diff[Math.max(0, i - v)]++;
        diff[Math.min(n - 1, i + v) + 1]--;
      }
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '差分标记',
          lineKey: 'diffMark',
          inlay: `diff = ${fmtArr(diff)}`,
          caption: `所有原有灯泡区间写入差分数组 $\\text{diff} = ${fmtArr(diff)}$，准备逐格累加还原覆盖次数。`,
          vars: [{ name: 'diff', value: fmtArr(diff), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '阶段一：差分数组构建完成',
          equationTex: `\\text{diff}[0..${n}] = ${fmtArr(diff)}`,
          sequence: seqFromNums(lights, (_, idx) => ({ sub: `d=${diff[idx] >= 0 ? '+' : ''}${diff[idx]}`, tone: 'sky' })),
          cards: [metricCard('差分数组 diff', fmtArr(diff), 'sky')],
        },
        { legend }
      )
    );

    let ans = 0;
    let cur = 0;
    let coveredUntil = -1;
    const extraCenters = new Set<number>();
    const litByOrig = new Array<boolean>(n).fill(false);

    for (let i = 0; i < n; i++) {
      cur += diff[i];
      litByOrig[i] = cur > 0;
      const need = cur === 0 && i > coveredUntil;
      let center = -1;
      if (need) {
        ans++;
        center = Math.min(n - 1, i + 1);
        extraCenters.add(center);
        coveredUntil = i + 2;
      }

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `位置 i = ${i}`,
            lineKey: need ? 'placeLight' : 'accCur',
            inlay: need
              ? `cur=0 暗点 -> 装于 ${center}, 盖至 ${Math.min(n - 1, coveredUntil)}`
              : cur > 0
                ? `cur=${cur} 原灯已亮`
                : `cur=0 但 i<=${coveredUntil} 新灯已盖`,
            caption: need
              ? `位置 $${i}$ 无原灯照亮（\`cur = 0\`）且超出新灯覆盖，在 $${center}$ 处补装第 $${ans}$ 盏灯泡，向右覆盖至 $${Math.min(n - 1, coveredUntil)}$。`
              : cur > 0
                ? `位置 $${i}$ 累加差分后 \`cur = ${cur} > 0\`，已被原有灯泡照亮，无需补灯。`
                : `位置 $${i}$ 虽无原灯，但仍在已装额外灯泡的覆盖范围（$\\le ${Math.min(n - 1, coveredUntil)}$）内。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'cur', value: String(cur), changed: true, tone: cur > 0 ? 'emerald' : 'neutral' },
              { name: 'coveredUntil', value: String(coveredUntil), changed: need, tone: need ? 'pink' : 'neutral' },
              { name: 'ans', value: String(ans), changed: need, tone: 'emerald' },
            ],
          },
          {
            equationLabel: need ? `暗点 ${i} 贪心补灯` : `扫描位置 ${i}`,
            equationTex: need
              ? `\\text{cur} = 0,\\ i > \\text{coveredUntil} \\implies \\text{装于 } ${center},\\ \\text{ans} = ${ans}`
              : `\\text{cur} = ${cur},\\ \\text{coveredUntil} = ${coveredUntil}`,
            sequence: seqFromNums(lights, (_, idx) => {
              const isExtra = extraCenters.has(idx);
              const lit = (idx <= i && litByOrig[idx]) || idx <= coveredUntil;
              if (idx === i && need) return { sub: '补灯', tone: 'pink', pointer: 'i' };
              if (isExtra) return { sub: '新灯', tone: 'pink', pointer: idx === i ? 'i' : '灯' };
              if (lit) return { sub: '亮', tone: 'emerald', pointer: idx === i ? 'i' : undefined };
              return { sub: '暗', tone: idx === i ? 'sky' : 'neutral', pointer: idx === i ? 'i' : undefined };
            }),
            cards: [
              metricCard('原灯覆盖 cur', String(cur), cur > 0 ? 'emerald' : 'neutral'),
              metricCard('新灯最远覆盖', String(coveredUntil), coveredUntil >= 0 ? 'pink' : 'neutral'),
              metricCard('已补灯泡 ans', String(ans), 'emerald'),
            ],
          },
          {
            legend,
            badges: [
              { label: 'cur', value: String(cur), tone: cur > 0 ? 'emerald' : 'neutral' },
              { label: 'ans', value: String(ans), tone: 'emerald' },
            ],
          }
        )
      );
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `整条道路全部照亮，最少需要安装 $${ans}$ 盏额外灯泡。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '返回最少额外灯泡数',
          equationTex: `\\text{return } ${ans}`,
          sequence: seqFromNums(lights, (_, idx) =>
            extraCenters.has(idx) ? { sub: '新灯', tone: 'pink', pointer: '灯' } : { sub: '亮', tone: 'emerald' }
          ),
          cards: [metricCard('最少额外灯泡数', String(ans), 'emerald')],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3983 一次替换后的子序列
// ---------------------------------------------------------------------------
const spec3983: V2ProblemSpec = {
  id: 3983,
  archetype: '双向子序列贪心',
  triggerCue:
    '看到「最多替换 `s` 中一个字符使 `s` 成为 `t` 的子序列」，优先想到**把替换位看作通配符 `?` 并做前后缀子序列贪心夹逼**：存在 `i` 使 `pre[i] < suf[i+1]` 即有解。',
  summary:
    '先从右向左贪心求后缀最晚起点 `suf[i]`，再从左向右流式维护前缀最早结束位 `pre`；若某处存在空位 `pre < suf[i+1]` 容纳替换字符则立返 `true`。',
  timeTex: 'O(n + m)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举替换位置和 $26$ 种目标字母再判子序列为何超时？',
      lead: '暴力尝试 $n$ 个位置 $\\times 26$ 种字母，每次 $O(n + m)$ 判子序列，总耗时 $O(26n(n+m))$，在 $n, m \\le 10^5$ 下彻底超时。',
      bullets: [
        '替换不改变串长，所以 `len(s) > len(t)` 直接返回 `false`；且「至多替换一次」等价于把某一位看作匹配任意字符的通配符 `?`。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '前后缀必须各自做子序列贪心，留出最大中间缝隙',
      lead: '固定通配符位置 $i$：左段 `s[0..i-1]` 从左贪心得到最早结束位置 `pre[i]`，右段 `s[i+1..n-1]` 从右贪心得到最晚起始位置 `suf[i+1]`。只要 `pre[i] < suf[i+1]`，中间就至少留出 $1$ 个 `t` 的字符位给通配符匹配。',
      bullets: [
        '切忌只比较公共前后缀（不允许跳过 `t` 的字符），那会在 `s = "axqb", t = "axbyb"` 上漏解。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '倒序填 `suf` + 正序流式推 `pre`，$O(n + m)$ 充要判定',
      lead: '先倒序双指针算 `suf[0..n]`（哨兵 `suf[n] = m`，失败记 `-1`）；再正序枚举替换位 $i$，先检 `pre < suf[i+1]` 成立即返 `true`，否则为 `s[i]` 向右推进 `pre`（推到 `m` 即前缀失败返 `false`）。',
      formula:
        '\\exists\\, i \\in [0, n):\\quad \\text{pre}[i] < \\text{suf}[i + 1]',
      formulaCaption: '左端最早结束与右端最晚开始夹出理论最大空隙，存在空位当且仅当存在可行替换。',
      bullets: [
        '左右两个指针在 `t` 上各自单调移动一次，总时间 $O(n + m)$、空间 $O(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须先检查 `pre < suf[i+1]` 再推进 `pre`',
      detail: '循环到 `i` 时，`pre` 表示的是不含 `s[i]` 的前缀 `s[0..i-1]` 的最早结束位置；先推进会把 `s[i]` 算进前缀。',
    },
    {
      label: '后缀失败哨兵 `-1` 要向左侧传播',
      detail: '一旦某后缀在 `t` 中匹配失败记 `suf[i+1] = -1`，其更长的后缀 `suf[i]` 也必然失败，不可继续使用旧指针。',
    },
    {
      label: '先判 `len(s) > len(t)`',
      detail: '替换不能删字符，若 `s` 比 `t` 长直接返回 `false`。',
    },
  ],
  statement: {
    description: [
      '给你两个小写字母字符串 `s` 和 `t`。最多可以将 `s` 中的一个字符替换为任意小写字母，判断操作后能否使 `s` 成为 `t` 的子序列。',
    ],
    examples: [
      { input: 's = "cat", t = "chat"', output: 'true', explanation: '将 `s[1]` 的 `a` 替换为 `h` 得 `"cht"`，是 `"chat"` 的子序列（原串本身亦已是子序列）。' },
      { input: 's = "plane", t = "apple"', output: 'false', explanation: '替换任意一个字符都无法使 `"plane"` 成为 `"apple"` 的子序列。' },
    ],
    constraints: ['$1 \\le s.\\text{length}, t.\\text{length} \\le 10^5$', '`s` 和 `t` 仅包含小写英文字母'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-28', placeholder: 'cat' },
    { key: 't', label: 't =', widthClass: 'w-32', placeholder: 'chat' },
  ],
  presets: [
    { id: 'ex1', label: '例1 cat / chat', inputs: { s: 'cat', t: 'chat' }, expectedReturn: 'true' },
    { id: 'ex2', label: '例2 plane / apple', inputs: { s: 'plane', t: 'apple' }, expectedReturn: 'false' },
    { id: 'gap', label: '跳字 axqb / axbyb', inputs: { s: 'axqb', t: 'axbyb' }, expectedReturn: 'true' },
  ],
  invalidMessage: '请输入两个长度 1..14 的小写字母串 s 与 t。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func canMakeSubsequence(s string, t string) bool {', 'entry'],
        ['    n, m := len(s), len(t); if n > m { return false }', 'lenCheck'],
        ['    suf := make([]int, n+1); suf[n] = m', 'initSuf'],
        ['    for i, j := n-1, m-1; i >= 0; i-- {', 'sufLoop'],
        ['        if suf[i+1] == -1 { suf[i] = -1; continue }', 'sufProp'],
        ['        for j >= 0 && t[j] != s[i] { j-- }', 'sufScan'],
        ['        if j < 0 { suf[i] = -1 } else { suf[i] = j; j-- }', 'sufSet'],
        ['    }', 'endSuf'],
        ['    pre := 0', 'initPre'],
        ['    for i := 0; i < n; i++ {', 'preLoop'],
        ['        if pre < suf[i+1] { return true }', 'gapHit'],
        ['        for pre < m && t[pre] != s[i] { pre++ }', 'preScan'],
        ['        if pre == m { return false }', 'preFail'],
        ['        pre++', 'preAdv'],
        ['    }', 'endPre'],
        ['    return false', 'retFalse'],
        ['}', 'close'],
      ],
      ['lenCheck', 'sufSet', 'gapHit', 'preFail', 'retFalse']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def canMakeSubsequence(self, s: str, t: str) -> bool:', 'entry'],
        ['        n, m = len(s), len(t)', 'lenInit'],
        ['        if n > m: return False', 'lenCheck'],
        ['        suf = [-1] * (n + 1); suf[n] = m; j = m - 1', 'initSuf'],
        ['        for i in range(n - 1, -1, -1):', 'sufLoop'],
        ['            if suf[i + 1] == -1: continue', 'sufProp'],
        ['            while j >= 0 and t[j] != s[i]: j -= 1', 'sufScan'],
        ['            if j >= 0: suf[i] = j; j -= 1', 'sufSet'],
        ['        pre = 0', 'initPre'],
        ['        for i in range(n):', 'preLoop'],
        ['            if pre < suf[i + 1]: return True', 'gapHit'],
        ['            while pre < m and t[pre] != s[i]: pre += 1', 'preScan'],
        ['            if pre == m: return False', 'preFail'],
        ['            pre += 1', 'preAdv'],
        ['        return False', 'retFalse'],
      ],
      ['lenCheck', 'sufSet', 'gapHit', 'preFail', 'retFalse']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    bool canMakeSubsequence(string s, string t) {', 'entry'],
        ['        int n = s.size(), m = t.size(); if (n > m) return false;', 'lenCheck'],
        ['        vector<int> suf(n + 1, -1); suf[n] = m;', 'initSuf'],
        ['        for (int i = n - 1, j = m - 1; i >= 0; i--) {', 'sufLoop'],
        ['            if (suf[i + 1] == -1) continue;', 'sufProp'],
        ['            while (j >= 0 && t[j] != s[i]) j--;', 'sufScan'],
        ['            if (j >= 0) suf[i] = j--;', 'sufSet'],
        ['        }', 'endSuf'],
        ['        int pre = 0;', 'initPre'],
        ['        for (int i = 0; i < n; i++) {', 'preLoop'],
        ['            if (pre < suf[i + 1]) return true;', 'gapHit'],
        ['            while (pre < m && t[pre] != s[i]) pre++;', 'preScan'],
        ['            if (pre == m) return false;', 'preFail'],
        ['            pre++;', 'preAdv'],
        ['        }', 'endPre'],
        ['        return false;', 'retFalse'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['lenCheck', 'sufSet', 'gapHit', 'preFail', 'retFalse']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public boolean canMakeSubsequence(String s, String t) {', 'entry'],
        ['        int n = s.length(), m = t.length(); if (n > m) return false;', 'lenCheck'],
        ['        int[] suf = new int[n + 1]; Arrays.fill(suf, -1); suf[n] = m;', 'initSuf'],
        ['        for (int i = n - 1, j = m - 1; i >= 0; i--) {', 'sufLoop'],
        ['            if (suf[i + 1] == -1) continue;', 'sufProp'],
        ['            while (j >= 0 && t.charAt(j) != s.charAt(i)) j--;', 'sufScan'],
        ['            if (j >= 0) suf[i] = j--;', 'sufSet'],
        ['        }', 'endSuf'],
        ['        int pre = 0;', 'initPre'],
        ['        for (int i = 0; i < n; i++) {', 'preLoop'],
        ['            if (pre < suf[i + 1]) return true;', 'gapHit'],
        ['            while (pre < m && t.charAt(pre) != s.charAt(i)) pre++;', 'preScan'],
        ['            if (pre == m) return false;', 'preFail'],
        ['            pre++;', 'preAdv'],
        ['        }', 'endPre'],
        ['        return false;', 'retFalse'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['lenCheck', 'sufSet', 'gapHit', 'preFail', 'retFalse']
    ),
  ],
  generateTrace(inputs) {
    const s = parseLowerString(inputs.s, { minLen: 1, maxLen: 14 });
    const t = parseLowerString(inputs.t, { minLen: 1, maxLen: 14 });
    if (!s || !t) return [];

    const n = s.length;
    const m = t.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '前缀已占范围 / 扫描位', tone: 'sky' },
      { label: '匹配失败 / 无空位', tone: 'pink' },
      { label: '命中合法空位 (pre < suf[i+1])', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s="${s}", t="${t}"`,
          caption: `传入 \`s = "${s}"\` 与 \`t = "${t}"\`，判断是否最多替换 \`s\` 中 $1$ 个字符即可成为 \`t\` 的子序列。`,
          vars: [
            { name: 's', value: fmtStr(s), changed: true },
            { name: 't', value: fmtStr(t), changed: true },
          ],
        },
        {
          equationLabel: '函数入口',
          equationTex: `\\exists\\ i:\\ \\text{pre}[i] < \\text{suf}[i+1]`,
          sequence: seqFromStr(t, (_, idx) => ({ sub: `t[${idx}]` })),
          cards: [
            metricCard('目标子序列 s', s, 'sky'),
            metricCard('母串 t', t, 'emerald'),
          ],
        },
        { legend }
      )
    );

    if (n > m) {
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'lenCheck',
            inlay: `n=${n} > m=${m} -> false`,
            caption: `\`|s| = ${n} > |t| = ${m}\`，替换不缩短串长，直接返回 \`false\`。`,
            vars: [{ name: 'return', value: 'false', changed: true, tone: 'pink' }],
            returnValue: 'false',
          },
          {
            equationLabel: '长度不足直接判负',
            equationTex: `${n} > ${m} \\implies \\text{return } \\text{false}`,
            sequence: seqFromStr(t, () => ({ tone: 'pink' })),
            cards: [metricCard('判定结果', 'false', 'pink', '|s| > |t|')],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: 'false', tone: 'pink' }] }
        )
      );
      return frames;
    }

    const suf = new Array<number>(n + 1).fill(-1);
    suf[n] = m;
    let j = m - 1;
    for (let i = n - 1; i >= 0; i--) {
      if (suf[i + 1] === -1) {
        suf[i] = -1;
        continue;
      }
      while (j >= 0 && t[j] !== s[i]) j--;
      if (j < 0) suf[i] = -1;
      else {
        suf[i] = j;
        j--;
      }
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '预处理 suf',
          lineKey: 'sufSet',
          inlay: `suf = ${fmtArr(suf)}`,
          caption: `从右向左贪心匹配后缀，得最晚起始下标 $\\text{suf} = ${fmtArr(suf)}$（\`-1\` 表示后缀无法匹配，\`suf[${n}] = ${m}\` 为哨兵）。`,
          vars: [{ name: 'suf', value: fmtArr(suf), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '阶段一：后缀最晚起始位 suf',
          equationTex: `\\text{suf} = ${fmtArr(suf)}`,
          sequence: seqFromStr(t, (_, idx) => ({ sub: `[${idx}]`, tone: 'neutral' })),
          cards: [
            metricCard('s', s, 'sky'),
            metricCard('suf[0..n]', fmtArr(suf), 'sky'),
          ],
        },
        { legend }
      )
    );

    let pre = 0;
    for (let i = 0; i < n; i++) {
      const sNext = suf[i + 1];
      if (pre < sNext) {
        frames.push(
          makeLinearFrame(
            {
              stage: 'RETURN',
              stageLabel: '返回',
              lineKey: 'gapHit',
              inlay: `pre=${pre} < suf[${i + 1}]=${sNext} -> true`,
              caption: `将 \`s[${i}] = '${s[i]}'\` 视作通配符：前缀止于 $${pre}$、后缀始于 $${sNext}$，中间存在空位 \`t[${pre}] = '${t[pre]}'\`，返回 \`true\`！`,
              vars: [
                { name: 'i', value: String(i), changed: true },
                { name: 'pre', value: String(pre), tone: 'sky' },
                { name: `suf[${i + 1}]`, value: String(sNext), tone: 'emerald' },
                { name: 'return', value: 'true', changed: true, tone: 'emerald' },
              ],
              returnValue: 'true',
            },
            {
              equationLabel: `通配符落位 s[${i}] -> t[${pre}]`,
              equationTex: `\\text{pre} = ${pre} < \\text{suf}[${i + 1}] = ${sNext} \\implies \\text{return } \\text{true}`,
              sequence: seqFromStr(t, (_, idx) => {
                if (idx < pre) return { sub: '前缀', tone: 'sky' };
                if (idx === pre) return { sub: '通配位', tone: 'emerald', pointer: '?' };
                if (idx >= sNext) return { sub: '后缀', tone: 'sky' };
                return { sub: '余量', tone: 'emerald' };
              }),
              cards: [
                metricCard('替换位置', `s[${i}] -> '${t[pre]}'`, 'emerald'),
                metricCard('空位区间', `[${pre}, ${sNext})`, 'emerald'),
              ],
              isReturn: true,
            },
            { legend, badges: [{ label: 'return', value: 'true', tone: 'emerald' }] }
          )
        );
        return frames;
      }

      const startPre = pre;
      while (pre < m && t[pre] !== s[i]) pre++;
      if (pre === m) {
        frames.push(
          makeLinearFrame(
            {
              stage: 'RETURN',
              stageLabel: '返回',
              lineKey: 'preFail',
              inlay: `找不到 s[${i}]='${s[i]}' -> false`,
              caption: `\`pre = ${startPre} >= suf[${i + 1}] = ${sNext}\` 未命中空位，且在 \`t[${startPre}..]\` 中找不到 \`s[${i}] = '${s[i]}'\`，前缀失败返回 \`false\`。`,
              vars: [
                { name: 'i', value: String(i), changed: true },
                { name: 'pre', value: String(m), changed: true, tone: 'pink' },
                { name: 'return', value: 'false', changed: true, tone: 'pink' },
              ],
              returnValue: 'false',
            },
            {
              equationLabel: `前缀推进失败 (缺 '${s[i]}')`,
              equationTex: `\\text{pre} = ${m} \\implies \\text{return } \\text{false}`,
              sequence: seqFromStr(t, (_, idx) => ({
                sub: idx < startPre ? '前缀' : `[${idx}]`,
                tone: idx < startPre ? 'sky' : 'pink',
              })),
              cards: [metricCard('失败原因', `t[${startPre}..] 无 '${s[i]}'`, 'pink')],
              isReturn: true,
            },
            { legend, badges: [{ label: 'return', value: 'false', tone: 'pink' }] }
          )
        );
        return frames;
      }

      const matchedAt = pre;
      pre++;
      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `推进 i = ${i}`,
            lineKey: 'preAdv',
            inlay: `s[${i}]='${s[i]}' 匹配 t[${matchedAt}], pre=${pre}`,
            caption: `下标 $i = ${i}$ 不满足空位（$${startPre} \\ge ${sNext}$），在 \`t[${matchedAt}]\` 处匹配 \`'${s[i]}'\` 后将 \`pre\` 推至 $${pre}$。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: `suf[${i + 1}]`, value: String(sNext), tone: 'pink' },
              { name: 'pre', value: String(pre), changed: true, tone: 'sky' },
            ],
          },
          {
            equationLabel: `匹配 s[${i}] = '${s[i]}'`,
            equationTex: `\\text{pre}: ${startPre} \\to ${pre}\\ (\\text{匹配 } t[${matchedAt}])`,
            sequence: seqFromStr(t, (_, idx) => {
              if (idx === matchedAt) return { sub: `s[${i}]`, tone: 'sky', pointer: 'pre' };
              if (idx < matchedAt) return { sub: '已过', tone: 'neutral' };
              return { sub: `[${idx}]` };
            }),
            cards: [
              metricCard('当前 pre', String(pre), 'sky'),
              metricCard(`suf[${i + 1}]`, String(sNext), 'pink', '需 pre < suf[i+1]'),
            ],
          },
          { legend }
        )
      );
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'retFalse',
          inlay: 'return false',
          caption: '枚举完所有替换位置均无合法空位，返回 `false`。',
          vars: [{ name: 'return', value: 'false', changed: true, tone: 'pink' }],
          returnValue: 'false',
        },
        {
          equationLabel: '无合法替换方案',
          equationTex: '\\text{return } \\text{false}',
          sequence: seqFromStr(t, () => ({ tone: 'pink' })),
          cards: [metricCard('最终结果', 'false', 'pink')],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: 'false', tone: 'pink' }] }
      )
    );

    return frames;
  },
};

export const groupDSpecs: Record<number, V2ProblemSpec> = {
  3903: spec3903,
  3904: spec3904,
  3942: spec3942,
  3964: spec3964,
  3983: spec3983,
};
