import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { LinearChipItem } from '../../../../components/flagships/engines/MathStateStage';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  formatArray,
  makeLinearFrame,
  parseIntArray,
  parseSingleInt,
  parseWordArray,
} from './helpers.ts';

// ---------------------------------------------------------------------------
// #1352 最后 K 个数的乘积
// ---------------------------------------------------------------------------
const CODE_1352: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [10, 12, 18, 20],
    lineMap: {
      entry: 5,
      init: 6,
      resetZero: 10,
      pushProd: 12,
      checkZero: 17,
      returnZero: 18,
      returnDiv: 20,
    },
    code: `type ProductOfNumbers struct {
    pre []int64
}

func Constructor() ProductOfNumbers {
    return ProductOfNumbers{pre: []int64{1}}
}

func (p *ProductOfNumbers) Add(num int) {
    if num == 0 {
        p.pre = p.pre[:1]
    } else {
        p.pre = append(p.pre, p.pre[len(p.pre)-1]*int64(num))
    }
}

func (p *ProductOfNumbers) GetProduct(k int) int {
    n := len(p.pre) - 1
    if k > n {
        return 0
    }
    return int(p.pre[n] / p.pre[n-k])
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [7, 9, 13, 14],
    lineMap: {
      entry: 2,
      init: 3,
      resetZero: 7,
      pushProd: 9,
      checkZero: 12,
      returnZero: 13,
      returnDiv: 14,
    },
    code: `class ProductOfNumbers:
    def __init__(self):
        self.pre = [1]

    def add(self, num: int) -> None:
        if num == 0:
            self.pre = [1]
        else:
            self.pre.append(self.pre[-1] * num)

    def getProduct(self, k: int) -> int:
        n = len(self.pre) - 1
        if k > n:
            return 0
        return self.pre[n] // self.pre[n - k]`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 9, 14, 16],
    lineMap: {
      entry: 3,
      init: 4,
      resetZero: 7,
      pushProd: 9,
      checkZero: 13,
      returnZero: 14,
      returnDiv: 16,
    },
    code: `class ProductOfNumbers {
    vector<long long> pre;
public:
    ProductOfNumbers() : pre{1} {}

    void add(int num) {
        if (num == 0) {
            pre = {1};
        } else {
            pre.push_back(pre.back() * num);
        }
    }

    int getProduct(int k) {
        int n = (int)pre.size() - 1;
        if (k > n) return 0;
        return (int)(pre[n] / pre[n - k]);
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [7, 9, 15, 17],
    lineMap: {
      entry: 3,
      init: 4,
      resetZero: 8,
      pushProd: 10,
      checkZero: 14,
      returnZero: 15,
      returnDiv: 17,
    },
    code: `class ProductOfNumbers {
    private List<Long> pre = new ArrayList<>();
    public ProductOfNumbers() {
        pre.add(1L);
    }

    public void add(int num) {
        if (num == 0) {
            pre.clear(); pre.add(1L);
        } else {
            pre.add(pre.get(pre.size() - 1) * num);
        }
    }

    public int getProduct(int k) {
        int n = pre.size() - 1;
        if (k > n) return 0;
        return (int)(pre.get(n) / pre.get(n - k));
    }
}`,
  },
];

// Align lineMap precisely with actual code lines for CODE_1352
CODE_1352[0].lineMap = {
  entry: 5,
  init: 6,
  resetZero: 11,
  pushProd: 13,
  checkZero: 19,
  returnZero: 20,
  returnDiv: 22,
};
CODE_1352[0].breakpoints = [11, 13, 20, 22];

CODE_1352[1].lineMap = {
  entry: 2,
  init: 3,
  resetZero: 7,
  pushProd: 9,
  checkZero: 13,
  returnZero: 14,
  returnDiv: 15,
};
CODE_1352[1].breakpoints = [7, 9, 14, 15];

CODE_1352[2].lineMap = {
  entry: 4,
  init: 4,
  resetZero: 8,
  pushProd: 10,
  checkZero: 16,
  returnZero: 16,
  returnDiv: 17,
};
CODE_1352[2].breakpoints = [8, 10, 16, 17];

CODE_1352[3].lineMap = {
  entry: 3,
  init: 4,
  resetZero: 9,
  pushProd: 11,
  checkZero: 17,
  returnZero: 17,
  returnDiv: 18,
};
CODE_1352[3].breakpoints = [9, 11, 17, 18];

const SPEC_1352: V2ProblemSpec = {
  id: 1352,
  archetype: '前缀积与遇零重置',
  triggerCue: '看到「数据流动态追加非负整数并 $O(1)$ 查询最后 $k$ 个数的乘积」，优先想到**前缀积数组 + 遇 $0$ 重置哨兵 `[1]`**，用长度比较 $k > n$ 一击判定窗口是否跨零。',
  summary: '维护自最近一次 $0$ 以来的前缀积数组 `pre`（哨兵 `pre[0]=1`）：追加 $0$ 则清空重置，否则尾乘追加；查询最后 $k$ 个时若 $k > n$ 必含 $0$ 返回 $0$，否则整除 `pre[n] / pre[n-k]`。',
  timeTex: 'O(1)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '直接保存全部历史元素并在查询时倒乘 $k$ 项为什么超时？',
      lead: '`add` 与 `getProduct` 最多各调用 $4 \\times 10^4$ 次，每次查询从尾部连乘 $k$ 个数最坏需 $O(k)$，总运算量可达 $1.6 \\times 10^9$ 级别。',
      bullets: [
        '相邻两次查询重复乘算了几乎同一段后缀，没有复用前缀聚合结果。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '把前缀和的减法平移为前缀积除法，唯独 $0$ 会破坏可逆性',
      lead: '无零时最后 $k$ 个数的乘积等于 $\\frac{\\text{pre}[n]}{\\text{pre}[n-k]}$。但一旦流中出现 $0$，后续前缀积全部归零导致分母除零且历史信息彻底抹除。',
      bullets: [
        '反过来利用 $0$ 的吸收律：任何覆盖到最近一次 $0$ 的后缀窗口乘积必然为 $0$，无需保留该 $0$ 之前的任何前缀积。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '遇 $0$ 重置为哨兵 `[1]`，查 $k$ 只看有效长度 $n$',
      lead: '`add(0)` 时直接把 `pre` 重置为 `[1]`；非零时追加 `pre[-1] * num`。`getProduct(k)` 记有效元素数 $n = |\\text{pre}| - 1$：若 $k > n$ 说明窗口跨过了最近一次 $0$，返回 $0$；否则安全返回 `pre[n] / pre[n-k]`。',
      formula: '\\text{getProduct}(k) = \\begin{cases} 0, & k > n \\\\[4pt] \\dfrac{\\text{pre}[n]}{\\text{pre}[n-k]}, & k \\le n \\end{cases}',
      formulaCaption: '重置点右侧全为正整数，分母恒非零且整除无余；双操作均严格 $O(1)$。',
      bullets: [
        '题目保证任意连续子序列乘积都在 $32$ 位整型范围内，因此每次重置后的所有前缀积均不会溢出。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '判零条件是严格大于 $k > n$',
      detail: '当 $k = n$ 时窗口恰好覆盖最近一次 $0$ 之后的全部非零元素，分母为哨兵 $\\text{pre}[0] = 1$，完全合法，不能误写为 $k \\ge n$。',
    },
    {
      label: '遇 $0$ 重置必须保留哨兵 `1`',
      detail: '清空后若把 `pre` 置成空数组 `[]`，下次追加非零数会越界或错位，必须复位为 `[1]`。',
    },
    {
      label: '切忌用对数前缀和替代整除',
      detail: '浮点数存在精度舍入误差且 $0$ 无对数，在大整数乘积下可能差 $1$，必须用精确整数除法。',
    },
  ],
  statement: {
    description: [
      '设计一个算法，接受一个整数流并检索该流中**最后 $k$ 个整数的乘积**。',
      '实现 `ProductOfNumbers` 类：`add(num)` 向流末尾追加整数，`getProduct(k)` 返回当前流中最后 $k$ 个数的乘积（保证流长度 $\\ge k$ 且乘积不超 $32$ 位整数）。',
    ],
    examples: [
      { input: 'add [3, 0, 2, 5, 4], getProduct(2)', output: '20', explanation: '遇 $0$ 重置后有效前缀积为 $[1, 2, 10, 40]$，$40 / 2 = 20$。' },
      { input: 'add [3, 0, 2, 5, 4], getProduct(4)', output: '0', explanation: '有效长度 $n = 3 < k = 4$，窗口覆盖了 $0$，返回 $0$。' },
    ],
    constraints: ['$0 \\le \\text{num} \\le 100$', '$1 \\le k \\le 4 \\times 10^4$', '总调用次数不超过 $4 \\times 10^4$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'stream', label: 'add =', widthClass: 'w-44', placeholder: '3, 0, 2, 5, 4', maxLength: 50 },
    { key: 'k', label: 'k =', widthClass: 'w-16', placeholder: '2', maxLength: 4 },
  ],
  presets: [
    { id: 'ex1-k2', label: '[3,0,2,5,4], k=2', inputs: { stream: '3, 0, 2, 5, 4', k: '2' }, expectedReturn: '20' },
    { id: 'ex1-k4', label: '[3,0,2,5,4], k=4', inputs: { stream: '3, 0, 2, 5, 4', k: '4' }, expectedReturn: '0' },
    { id: 'ex1-k2b', label: '[3,0,2,5,4,8], k=2', inputs: { stream: '3, 0, 2, 5, 4, 8', k: '2' }, expectedReturn: '32' },
  ],
  invalidMessage: '请输入 1~10 个 0~100 的整数流，以及 1 <= k <= 流长度。',
  codeSpecs: CODE_1352,
  generateTrace(inputs) {
    const stream = parseIntArray(inputs.stream ?? '', { minLen: 1, maxLen: 10, minVal: 0, maxVal: 100 });
    if (!stream) return [];
    const k = parseSingleInt(inputs.k ?? '', { min: 1, max: stream.length });
    if (k === null) return [];

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '有效前缀积 pre', tone: 'sky' },
      { label: '遇 0 重置', tone: 'pink' },
      { label: '查询窗口 / 结果', tone: 'emerald' },
    ];

    let pre: number[] = [1];

    const buildPreSeq = (highlightIdx = -1, divPair?: [number, number], isZeroReset = false): LinearChipItem[] =>
      pre.map((v, idx) => {
        let tone: LinearChipItem['tone'] = 'neutral';
        let pointer: string | undefined;
        if (isZeroReset && idx === 0) {
          tone = 'pink';
          pointer = 'reset';
        } else if (divPair && (idx === divPair[0] || idx === divPair[1])) {
          tone = 'emerald';
          pointer = idx === divPair[0] ? 'n' : 'n-k';
        } else if (idx === highlightIdx) {
          tone = 'sky';
          pointer = 'new';
        }
        return { value: String(v), sub: `pre[${idx}]`, tone, pointer };
      });

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `stream = ${formatArray(stream)}, k = ${k}`,
          caption: `创建数据流对象，依次追加 $${formatArray(stream)}$，随后查询最后 $k = ${k}$ 个数的乘积。`,
          vars: [
            { name: 'stream', value: formatArray(stream) },
            { name: 'k', value: String(k), tone: 'sky' },
          ],
        },
        {
          equationLabel: '核心结构',
          equationTex: 'pre[0] = 1,\\quad getProduct(k) = pre[n] / pre[n-k]',
          sequence: stream.map((v, idx) => ({ value: String(v), sub: `add #${idx + 1}`, tone: v === 0 ? 'pink' : 'neutral' })),
          cards: [
            { label: '待追加流', value: formatArray(stream) },
            { label: '查询 k', value: String(k), tone: 'sky' },
          ],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'pre = [1]',
          caption: '初始化前缀积数组 $\\text{pre} = [1]$，下标 $0$ 作为空前缀乘法单位元哨兵。',
          vars: [
            { name: 'pre', value: '[1]', changed: true, tone: 'sky' },
            { name: 'n', value: '0' },
          ],
        },
        {
          equationLabel: '哨兵初始化',
          equationTex: 'pre = [1],\\quad n = 0',
          sequence: buildPreSeq(0),
          cards: [
            { label: 'pre', value: '[1]', tone: 'sky' },
            { label: '有效长度 n', value: '0' },
          ],
        },
        { legend, badges: [{ label: 'n', value: '0' }] }
      )
    );

    for (let i = 0; i < stream.length; i++) {
      const num = stream[i];
      if (num === 0) {
        pre = [1];
        frames.push(
          makeLinearFrame(
            {
              stage: 'PHASE1',
              stageLabel: `add(0)`,
              lineKey: 'resetZero',
              inlay: 'num == 0 => pre = [1]',
              caption: `追加第 $${i + 1}$ 个数 $0$：历史前缀积全部作废，重置 $\\text{pre} = [1]$，有效长度归 $0$。`,
              vars: [
                { name: 'num', value: '0', changed: true, tone: 'pink' },
                { name: 'pre', value: '[1]', changed: true, tone: 'pink' },
                { name: 'n', value: '0', changed: true, tone: 'pink' },
              ],
            },
            {
              equationLabel: '遇零重置',
              equationTex: 'num = 0 \\implies pre \\leftarrow [1],\\; n = 0',
              sequence: buildPreSeq(-1, undefined, true),
              cards: [
                { label: '刚追加', value: '0', sub: '触发重置', tone: 'pink' },
                { label: '有效长度 n', value: '0', tone: 'pink' },
                { label: 'pre', value: '[1]', tone: 'pink' },
              ],
            },
            { legend, badges: [{ label: 'n', value: '0', tone: 'pink' }] }
          )
        );
      } else {
        const nextVal = pre[pre.length - 1] * num;
        pre.push(nextVal);
        const effN = pre.length - 1;
        frames.push(
          makeLinearFrame(
            {
              stage: 'PHASE1',
              stageLabel: `add(${num})`,
              lineKey: 'pushProd',
              inlay: `pre[${effN}] = ${pre[effN - 1]} * ${num} = ${nextVal}`,
              caption: `追加非零数 $${num}$：尾乘写入 $\\text{pre}[${effN}] = ${pre[effN - 1]} \\times ${num} = ${nextVal}$，有效长度 $n = ${effN}$。`,
              vars: [
                { name: 'num', value: String(num), changed: true, tone: 'sky' },
                { name: 'pre', value: formatArray(pre), changed: true, tone: 'sky' },
                { name: 'n', value: String(effN), changed: true },
              ],
            },
            {
              equationLabel: '尾乘追加',
              equationTex: `pre[${effN}] = ${pre[effN - 1]} \\times ${num} = ${nextVal}`,
              sequence: buildPreSeq(effN),
              cards: [
                { label: '刚追加', value: String(num), tone: 'sky' },
                { label: '有效长度 n', value: String(effN) },
                { label: '最新前缀积', value: String(nextVal), tone: 'sky' },
              ],
            },
            { legend, badges: [{ label: 'n', value: String(effN), tone: 'sky' }] }
          )
        );
      }
    }

    const effN = pre.length - 1;
    if (k > effN) {
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回 0',
            lineKey: 'returnZero',
            inlay: `k=${k} > n=${effN} => return 0`,
            caption: `查询 $k = ${k}$ 大于最近一次 $0$ 后的有效长度 $n = ${effN}$，窗口必含 $0$，直接返回 $0$。`,
            vars: [
              { name: 'k', value: String(k), tone: 'pink' },
              { name: 'n', value: String(effN), tone: 'pink' },
              { name: 'ans', value: '0', changed: true, tone: 'emerald' },
            ],
            returnValue: '0',
          },
          {
            equationLabel: '跨零返回',
            equationTex: `k = ${k} > n = ${effN} \\implies \\text{return } 0`,
            sequence: buildPreSeq(-1, undefined, true),
            cards: [
              { label: 'k vs n', value: `${k} > ${effN}`, sub: '窗口含 0', tone: 'pink' },
              { label: '返回乘积', value: '0', tone: 'emerald' },
            ],
            isReturn: true,
          },
          { legend, badges: [{ label: 'ans', value: '0', tone: 'emerald' }] }
        )
      );
    } else {
      const ans = Math.trunc(pre[effN] / pre[effN - k]);
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '整除返回',
            lineKey: 'returnDiv',
            inlay: `${pre[effN]} / ${pre[effN - k]} = ${ans}`,
            caption: `$k = ${k} \\le n = ${effN}$，窗口完全不含 $0$，计算 $\\text{pre}[${effN}] / \\text{pre}[${effN - k}] = ${pre[effN]} / ${pre[effN - k]} = ${ans}$。`,
            vars: [
              { name: 'n', value: String(effN) },
              { name: 'k', value: String(k) },
              { name: 'pre[n]', value: String(pre[effN]), tone: 'emerald' },
              { name: 'pre[n-k]', value: String(pre[effN - k]), tone: 'emerald' },
              { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            ],
            returnValue: String(ans),
          },
          {
            equationLabel: 'O(1) 前缀商',
            equationTex: `\\frac{pre[${effN}]}{pre[${effN - k}]} = \\frac{${pre[effN]}}{${pre[effN - k]}} = ${ans}`,
            sequence: buildPreSeq(-1, [effN, effN - k]),
            cards: [
              { label: `pre[${effN}]`, value: String(pre[effN]), tone: 'emerald' },
              { label: `pre[${effN - k}]`, value: String(pre[effN - k]), tone: 'emerald' },
              { label: '最后 k 项积', value: String(ans), tone: 'emerald' },
            ],
            isReturn: true,
          },
          { legend, badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }] }
        )
      );
    }

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #1464 数组中两元素的最大乘积
// ---------------------------------------------------------------------------
const CODE_1464: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 8, 11],
    lineMap: {
      entry: 1,
      init: 2,
      loop: 3,
      updateA: 5,
      updateB: 8,
      return: 11,
    },
    code: `func maxProduct(nums []int) int {
    a, b := 0, 0
    for _, x := range nums {
        if x > a {
            b, a = a, x
        } else if x > b {
            b = x
        }
    }
    return (a - 1) * (b - 1)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [6, 8, 9],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      updateA: 6,
      updateB: 8,
      return: 9,
    },
    code: `class Solution:
    def maxProduct(self, nums: List[int]) -> int:
        a, b = 0, 0
        for x in nums:
            if x > a:
                b, a = a, x
            elif x > b:
                b = x
        return (a - 1) * (b - 1)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 10, 13],
    lineMap: {
      entry: 3,
      init: 4,
      loop: 5,
      updateA: 7,
      updateB: 10,
      return: 13,
    },
    code: `class Solution {
public:
    int maxProduct(vector<int>& nums) {
        int a = 0, b = 0;
        for (int x : nums) {
            if (x > a) {
                b = a;
                a = x;
            } else if (x > b) {
                b = x;
            }
        }
        return (a - 1) * (b - 1);
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [6, 9, 12],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      updateA: 6,
      updateB: 9,
      return: 12,
    },
    code: `class Solution {
    public int maxProduct(int[] nums) {
        int a = 0, b = 0;
        for (int x : nums) {
            if (x > a) {
                b = a;
                a = x;
            } else if (x > b) {
                b = x;
            }
        }
        return (a - 1) * (b - 1);
    }
}`,
  },
];

// Fix Go line numbers precisely: line 7 is b=x, line 10 is return
CODE_1464[0].lineMap = {
  entry: 1,
  init: 2,
  loop: 3,
  updateA: 5,
  updateB: 7,
  return: 10,
};
CODE_1464[0].breakpoints = [5, 7, 10];

const SPEC_1464: V2ProblemSpec = {
  id: 1464,
  archetype: '单趟双极值维护',
  triggerCue: '看到「正整数数组中任选两不同下标求 $(\\text{nums}[i]-1)(\\text{nums}[j]-1)$ 的最大值」，优先想到**单趟维护最大 `a` 与次大 `b`**，无需排序即 $O(n)$ 出解。',
  summary: '因为所有元素 $\\ge 1$，因子 $x - 1$ 非负且单调递增，最大乘积必然取自数组最大的两个数；一趟遍历滚动维护最大 `a` 与次大 `b` 即可返回 $(a-1)(b-1)$。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '双重循环枚举下标对或整体排序为什么都多做了功？',
      lead: '双重循环检查所有下标对 $(i, j)$ 需 $O(n^2)$；先排序再取末尾两个元素需 $O(n \\log n)$，都把大量精力花在了无关的较小元素排位上。',
      bullets: [
        '我们并不需要整个数组有序，只需要找出最大的两个数。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '正数单调性把问题化简为维护 Top-2',
      lead: '约束给出 $\\text{nums}[i] \\ge 1$，故 $\\text{nums}[i] - 1 \\ge 0$ 恒非负。两个非负因子的乘积关于两因子同时单调递增，因此只需挑出最大的两个元素 $a \\ge b$。',
      bullets: [
        '允许两个最大元素值相等（来自不同下标），次大值 `b` 应能承接与 `a` 相等的新元素。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '单趟阶梯更新：超越 `a` 时先降级旧 `a` 到 `b`',
      lead: '初始化 $a = 0, b = 0$。遍历每个 $x$：若 $x > a$，则先把旧冠军降级为 $b = a$ 再更新 $a = x$；否则若 $x > b$，更新 $b = x$。扫完直接返回 $(a-1)(b-1)$。',
      formula: '\\text{ans} = (a - 1)(b - 1), \\qquad a \\ge b \\ge \\text{其余元素}',
      formulaCaption: '当最大值重复出现（如 $[1, 5, 4, 5]$），第二个 $5$ 会落入 `else if (x > b)` 分支并正确更新 $b = 5$。',
      bullets: [
        '单趟扫描时间 $O(n)$，仅用两个整型变量，空间严格 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '更新 `a` 前必须先把旧 `a` 赋给 `b`',
      detail: '若先写 `a = x` 再写 `b = a`，会把 `b` 错盖成同一个元素，导致同一元素被复用两次。',
    },
    {
      label: '重复最大值不可跳过 `b` 更新',
      detail: '当 $x = a$ 时虽不满足 `x > a`，但会进入 `else if (x > b)`，保证像 $[1, 5, 4, 5]$ 能得到 $a = 5, b = 5$。',
    },
    {
      label: '不要漏掉两个因子各自的减 $1$',
      detail: '题目求的是 $(a - 1)(b - 1)$ 而非 $a \\times b$。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 $\\text{nums}$，请你选择数组的两个不同下标 $i$ 和 $j$，使 $(\\text{nums}[i] - 1) \\times (\\text{nums}[j] - 1)$ 取得最大值并返回该最大值。',
    ],
    examples: [
      { input: 'nums = [3, 4, 5, 2]', output: '12', explanation: '最大两元素为 $5$ 与 $4$，$(5-1)(4-1) = 12$。' },
      { input: 'nums = [1, 5, 4, 5]', output: '16', explanation: '选择下标 $1$ 和 $3$ 的两个 $5$，$(5-1)(5-1) = 16$。' },
    ],
    constraints: ['$2 \\le \\text{nums.length} \\le 500$', '$1 \\le \\text{nums}[i] \\le 10^3$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '3, 4, 5, 2', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '[3,4,5,2]', inputs: { nums: '3, 4, 5, 2' }, expectedReturn: '12' },
    { id: 'ex2', label: '[1,5,4,5]', inputs: { nums: '1, 5, 4, 5' }, expectedReturn: '16' },
    { id: 'ex3', label: '[3,7]', inputs: { nums: '3, 7' }, expectedReturn: '12' },
  ],
  invalidMessage: '请输入 2~12 个正整数（1~1000，逗号分隔）。',
  codeSpecs: CODE_1464,
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums ?? '', { minLen: 2, maxLen: 12, minVal: 1, maxVal: 1000 });
    if (!nums) return [];

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '最大 a', tone: 'emerald' },
      { label: '次大 b', tone: 'sky' },
      { label: '未进入前二', tone: 'pink' },
    ];

    let a = 0;
    let b = 0;
    let idxA = -1;
    let idxB = -1;

    const buildSeq = (cur: number, skipped = false): LinearChipItem[] =>
      nums.map((v, idx) => {
        let tone: LinearChipItem['tone'] = 'neutral';
        let pointer: string | undefined;
        if (idx === idxA) {
          tone = 'emerald';
          pointer = 'a';
        } else if (idx === idxB) {
          tone = 'sky';
          pointer = 'b';
        }
        if (idx === cur && skipped) {
          tone = 'pink';
          pointer = 'skip';
        }
        return { value: String(v), sub: `[${idx}]`, tone, pointer };
      });

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${nums.length}`,
          caption: `传入正整数数组 $${formatArray(nums)}$，单趟找出最大 $a$ 与次大 $b$。`,
          vars: [{ name: 'n', value: String(nums.length) }],
        },
        {
          equationLabel: '目标式',
          equationTex: '\\max (a - 1)(b - 1)',
          sequence: buildSeq(-1),
          cards: [{ label: '元素数 n', value: String(nums.length) }],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'a = 0, b = 0',
          caption: '初始化冠军 $a = 0$ 与亚军 $b = 0$（数组元素均 $\\ge 1$，可安全被刷新）。',
          vars: [
            { name: 'a', value: '0', changed: true, tone: 'emerald' },
            { name: 'b', value: '0', changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '双极值槽',
          equationTex: 'a = 0,\\quad b = 0',
          sequence: buildSeq(-1),
          cards: [
            { label: '最大 a', value: '0', tone: 'emerald' },
            { label: '次大 b', value: '0', tone: 'sky' },
          ],
        },
        { legend, badges: [{ label: 'a', value: '0', tone: 'emerald' }, { label: 'b', value: '0', tone: 'sky' }] }
      )
    );

    for (let i = 0; i < nums.length; i++) {
      const x = nums[i];
      if (x > a) {
        const oldA = a;
        b = a;
        idxB = idxA;
        a = x;
        idxA = i;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `新最大 [${i}]`,
              lineKey: 'updateA',
              inlay: `x=${x} > a=${oldA} => b=${b}, a=${a}`,
              caption: `扫描 $i = ${i}$，$x = ${x} > a = ${oldA}$：旧最大降级为 $b = ${b}$，更新最大 $a = ${a}$。`,
              vars: [
                { name: 'i', value: String(i) },
                { name: 'x', value: String(x), tone: 'emerald' },
                { name: 'a', value: String(a), changed: true, tone: 'emerald' },
                { name: 'b', value: String(b), changed: true, tone: 'sky' },
              ],
            },
            {
              equationLabel: '阶梯降级更新',
              equationTex: `${x} > ${oldA} \\implies b \\leftarrow ${b},\\; a \\leftarrow ${a}`,
              sequence: buildSeq(i),
              cards: [
                { label: '最大 a', value: String(a), tone: 'emerald' },
                { label: '次大 b', value: String(b), tone: 'sky' },
              ],
            },
            { legend, badges: [{ label: 'a', value: String(a), tone: 'emerald' }, { label: 'b', value: String(b), tone: 'sky' }] }
          )
        );
      } else if (x > b) {
        const oldB = b;
        b = x;
        idxB = i;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `新次大 [${i}]`,
              lineKey: 'updateB',
              inlay: `x=${x} > b=${oldB} => b=${b}`,
              caption: `扫描 $i = ${i}$，$x = ${x} \\le a = ${a}$ 但大于 $b = ${oldB}$，刷新次大 $b = ${b}$。`,
              vars: [
                { name: 'i', value: String(i) },
                { name: 'x', value: String(x), tone: 'sky' },
                { name: 'a', value: String(a), tone: 'emerald' },
                { name: 'b', value: String(b), changed: true, tone: 'sky' },
              ],
            },
            {
              equationLabel: '刷新次大',
              equationTex: `${x} > ${oldB} \\implies b \\leftarrow ${b}`,
              sequence: buildSeq(i),
              cards: [
                { label: '最大 a', value: String(a), tone: 'emerald' },
                { label: '次大 b', value: String(b), tone: 'sky' },
              ],
            },
            { legend, badges: [{ label: 'a', value: String(a), tone: 'emerald' }, { label: 'b', value: String(b), tone: 'sky' }] }
          )
        );
      } else {
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `跳过 [${i}]`,
              lineKey: 'loop',
              inlay: `x=${x} <= b=${b}`,
              caption: `扫描 $i = ${i}$，$x = ${x} \\le b = ${b}$，不足以进入前二，保持 $(a, b) = (${a}, ${b})$。`,
              vars: [
                { name: 'i', value: String(i) },
                { name: 'x', value: String(x), tone: 'pink' },
                { name: 'a', value: String(a) },
                { name: 'b', value: String(b) },
              ],
            },
            {
              equationLabel: '保持 Top-2',
              equationTex: `${x} \\le b = ${b} \\implies \\text{不变}`,
              sequence: buildSeq(i, true),
              cards: [
                { label: '最大 a', value: String(a), tone: 'emerald' },
                { label: '次大 b', value: String(b), tone: 'sky' },
              ],
            },
            { legend, badges: [{ label: 'a', value: String(a), tone: 'emerald' }, { label: 'b', value: String(b), tone: 'sky' }] }
          )
        );
      }
    }

    const ans = (a - 1) * (b - 1);
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `(${a}-1)*(${b}-1) = ${ans}`,
          caption: `最大两元素为 $a = ${a}, b = ${b}$，返回 $(${a} - 1) \\times (${b} - 1) = ${ans}$。`,
          vars: [
            { name: 'a', value: String(a), tone: 'emerald' },
            { name: 'b', value: String(b), tone: 'sky' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终结果',
          equationTex: `(${a} - 1) \\times (${b} - 1) = ${ans}`,
          sequence: buildSeq(-1),
          cards: [
            { label: 'a - 1', value: String(a - 1), tone: 'emerald' },
            { label: 'b - 1', value: String(b - 1), tone: 'sky' },
            { label: '最大乘积', value: String(ans), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #1524 和为奇数的子数组数目
// ---------------------------------------------------------------------------
const CODE_1524: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 7, 10, 15],
    lineMap: {
      entry: 1,
      init: 3,
      loop: 4,
      parity: 5,
      oddBranch: 7,
      evenBranch: 10,
      modAns: 13,
      return: 15,
    },
    code: `func numOfSubarrays(arr []int) int {
    const MOD = 1_000_000_007
    ans, cntEven, cntOdd, cur := 0, 1, 0, 0
    for _, x := range arr {
        cur = (cur + x) & 1
        if cur == 1 {
            ans += cntEven
            cntOdd++
        } else {
            ans += cntOdd
            cntEven++
        }
        ans %= MOD
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [6, 8, 11, 14],
    lineMap: {
      entry: 2,
      init: 4,
      loop: 5,
      parity: 6,
      oddBranch: 8,
      evenBranch: 11,
      modAns: 13,
      return: 14,
    },
    code: `class Solution:
    def numOfSubarrays(self, arr: List[int]) -> int:
        MOD = 10**9 + 7
        ans, cnt_even, cnt_odd, cur = 0, 1, 0, 0
        for x in arr:
            cur = (cur + x) & 1
            if cur == 1:
                ans += cnt_even
                cnt_odd += 1
            else:
                ans += cnt_odd
                cnt_even += 1
            ans %= MOD
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 9, 12, 17],
    lineMap: {
      entry: 3,
      init: 5,
      loop: 6,
      parity: 7,
      oddBranch: 9,
      evenBranch: 12,
      modAns: 15,
      return: 17,
    },
    code: `class Solution {
public:
    int numOfSubarrays(vector<int>& arr) {
        constexpr int MOD = 1'000'000'007;
        int ans = 0, cntEven = 1, cntOdd = 0, cur = 0;
        for (int x : arr) {
            cur = (cur + x) & 1;
            if (cur == 1) {
                ans += cntEven;
                ++cntOdd;
            } else {
                ans += cntOdd;
                ++cntEven;
            }
            ans %= MOD;
        }
        return ans;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [6, 8, 11, 16],
    lineMap: {
      entry: 2,
      init: 4,
      loop: 5,
      parity: 6,
      oddBranch: 8,
      evenBranch: 11,
      modAns: 14,
      return: 16,
    },
    code: `class Solution {
    public int numOfSubarrays(int[] arr) {
        final int MOD = 1_000_000_007;
        int ans = 0, cntEven = 1, cntOdd = 0, cur = 0;
        for (int x : arr) {
            cur = (cur + x) & 1;
            if (cur == 1) {
                ans += cntEven;
                cntOdd++;
            } else {
                ans += cntOdd;
                cntEven++;
            }
            ans %= MOD;
        }
        return ans;
    }
}`,
  },
];

const SPEC_1524: V2ProblemSpec = {
  id: 1524,
  archetype: '前缀和奇偶分桶',
  triggerCue: '看到「统计连续子数组之和为奇数的个数」，优先想到**前缀和奇偶分桶配对**：区间和为奇当且仅当两端前缀和一奇一偶，只需维护历史偶/奇前缀计数器。',
  summary: '维护空前缀哨兵 $S_0 = 0$（初始 `cntEven = 1`），一趟扫描仅跟踪当前前缀和的奇偶位：为奇配对历史偶前缀数，为偶配对历史奇前缀数，累加取模即得全部奇和子数组。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举起止点计算所有子数组和为什么超时？',
      lead: '数组长度可达 $n \\le 10^5$，两层循环枚举起点与终点滚动求和的时间复杂度为 $O(n^2)$，约 $5 \\times 10^9$ 次加法必然超时。',
      bullets: [
        '每个子数组只关心「总和是奇还是偶」，并不需要知道具体数值大小。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '子数组和的奇偶性等价于两端前缀和异号（一奇一偶）',
      lead: '记前缀和 $S_k = \\sum_{t=0}^{k-1} \\text{arr}[t]$（$S_0 = 0$）。子数组 $[i, j]$ 的和为 $S_{j+1} - S_i$，其为奇数当且仅当 $S_{j+1}$ 与 $S_i$ 奇偶性不同。',
      bullets: [
        '固定右端点 $j$ 时，不需要逐个枚举左端点 $i$，直接统计此前与 $S_{j+1}$ 奇偶相反的前缀有多少个即可。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '空前缀 $S_0 = 0$ 先入偶桶，双计数器 $O(1)$ 滚动配对',
      lead: '初始置 `cntEven = 1, cntOdd = 0, cur = 0`。每扫描一个元素更新奇偶位 `cur = (cur + x) & 1`：若 `cur == 1` 则累加 `cntEven` 并递增 `cntOdd`；否则累加 `cntOdd` 并递增 `cntEven`，每步对 $10^9 + 7$ 取模。',
      formula: '\\text{ans} = \\sum_{r} \\text{cnt}_{1 - \\text{parity}(S_{r+1})} = E \\times O \\pmod{10^9 + 7}',
      formulaCaption: '每个偶前缀与每个奇前缀恰好唯一确定一段奇和子数组，总数为两桶计数之积。',
      bullets: [
        '仅维护三个整数变量，时间严格 $O(n)$、空间严格 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '漏计空前缀 $S_0 = 0$（`cntEven = 1`）',
      detail: '若把 `cntEven` 误初始化为 $0$，所有从下标 $0$ 出发的奇和子数组都会丢失（如 `[7]` 会错答为 $0$）。',
    },
    {
      label: '结果取模与 $32$ 位溢出',
      detail: '答案最大约 $n^2 / 4 \\approx 2.5 \\times 10^9$ 超过 $32$ 位整型上限，需每步 `% MOD` 或用 $64$ 位整型算 $E \\times O \\bmod (10^9 + 7)$。',
    },
    {
      label: '区分「前缀奇偶」与「元素奇偶」',
      detail: '配对对象是前缀和桶而非原数组元素的奇偶个数，例如 `[100, 100, 99, 99]` 有 $4$ 个偶前缀、$1$ 个奇前缀，答案为 $4 \\times 1 = 4$。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 $\\text{arr}$，请你返回和为**奇数**的连续子数组数目。',
      '由于答案可能会很大，请将结果对 $10^9 + 7$ 取余后返回。',
    ],
    examples: [
      { input: 'arr = [1, 3, 5]', output: '4', explanation: '奇和子数组为 $[1], [3], [5], [1,3,5]$，共 $4$ 个。' },
      { input: 'arr = [2, 4, 6]', output: '0', explanation: '前缀和全为偶数，不存在一奇一偶配对，返回 $0$。' },
    ],
    constraints: ['$1 \\le \\text{arr.length} \\le 10^5$', '$1 \\le \\text{arr}[i] \\le 100$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'arr', label: 'arr =', widthClass: 'w-48', placeholder: '1, 3, 5', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '[1,3,5]', inputs: { arr: '1, 3, 5' }, expectedReturn: '4' },
    { id: 'ex2', label: '[2,4,6]', inputs: { arr: '2, 4, 6' }, expectedReturn: '0' },
    { id: 'single', label: '[7]', inputs: { arr: '7' }, expectedReturn: '1' },
  ],
  invalidMessage: '请输入 1~10 个正整数（1~100，逗号分隔）。',
  codeSpecs: CODE_1524,
  generateTrace(inputs) {
    const arr = parseIntArray(inputs.arr ?? '', { minLen: 1, maxLen: 10, minVal: 1, maxVal: 100 });
    if (!arr) return [];

    const MOD = 1_000_000_007;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '偶前缀 (E)', tone: 'sky' },
      { label: '奇前缀 (O)', tone: 'pink' },
      { label: '累计答案', tone: 'emerald' },
    ];

    const prefixes: { sum: number; parity: number }[] = [{ sum: 0, parity: 0 }];

    const buildPrefixSeq = (activeIdx: number): LinearChipItem[] =>
      prefixes.map((p, idx) => ({
        value: `S${idx}=${p.sum}`,
        sub: p.parity === 1 ? '奇 (O)' : '偶 (E)',
        tone: idx === activeIdx ? 'emerald' : p.parity === 1 ? 'pink' : 'sky',
        pointer: idx === activeIdx ? 'cur' : idx === 0 ? 'S0' : undefined,
      }));

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${arr.length}`,
          caption: `传入数组 $${formatArray(arr)}$，用前缀和奇偶双桶统计所有和为奇数的连续子数组。`,
          vars: [{ name: 'n', value: String(arr.length) }],
        },
        {
          equationLabel: '配对判定',
          equationTex: 'S_{r+1} - S_l \\text{ 为奇} \\iff parity(S_{r+1}) \\ne parity(S_l)',
          sequence: arr.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: v % 2 === 1 ? 'pink' : 'sky' })),
          cards: [{ label: '数组长度 n', value: String(arr.length) }],
        },
        { legend }
      )
    );

    let ans = 0;
    let cntEven = 1;
    let cntOdd = 0;
    let cur = 0;
    let runSum = 0;

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'cntEven = 1 (S0=0), cntOdd = 0',
          caption: '空前缀 $S_0 = 0$ 为偶数，先计入偶桶：$\\text{cntEven} = 1, \\text{cntOdd} = 0, \\text{ans} = 0$。',
          vars: [
            { name: 'cntEven', value: '1', changed: true, tone: 'sky' },
            { name: 'cntOdd', value: '0', changed: true, tone: 'pink' },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        {
          equationLabel: '哨兵入偶桶',
          equationTex: 'S_0 = 0 \\implies cntEven = 1,\\; cntOdd = 0',
          sequence: buildPrefixSeq(0),
          cards: [
            { label: '偶前缀数 E', value: '1', tone: 'sky' },
            { label: '奇前缀数 O', value: '0', tone: 'pink' },
            { label: 'ans', value: '0' },
          ],
        },
        { legend, badges: [{ label: 'E', value: '1', tone: 'sky' }, { label: 'O', value: '0', tone: 'pink' }, { label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    for (let i = 0; i < arr.length; i++) {
      const x = arr[i];
      runSum += x;
      cur = (cur + x) & 1;
      prefixes.push({ sum: runSum, parity: cur });

      if (cur === 1) {
        const gain = cntEven;
        ans = (ans + gain) % MOD;
        cntOdd++;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `i=${i} 奇前缀`,
              lineKey: 'oddBranch',
              inlay: `S${i + 1}=${runSum}(奇) => ans += ${gain}`,
              caption: `并入 $\\text{arr}[${i}] = ${x}$，新前缀 $S_{${i + 1}} = ${runSum}$ 为奇数，与此前 $${gain}$ 个偶前缀配对：$\\text{ans} = ${ans}$，$\\text{cntOdd} = ${cntOdd}$。`,
              vars: [
                { name: 'x', value: String(x) },
                { name: 'cur', value: '1 (奇)', changed: true, tone: 'pink' },
                { name: 'cntEven', value: String(cntEven), tone: 'sky' },
                { name: 'cntOdd', value: String(cntOdd), changed: true, tone: 'pink' },
                { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: '奇前缀配偶桶',
              equationTex: `ans \\leftarrow ${ans - gain} + E(${gain}) = ${ans},\\quad O \\leftarrow ${cntOdd}`,
              sequence: buildPrefixSeq(i + 1),
              cards: [
                { label: '偶前缀数 E', value: String(cntEven), tone: 'sky' },
                { label: '奇前缀数 O', value: String(cntOdd), tone: 'pink' },
                { label: 'ans', value: String(ans), sub: `+${gain}`, tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'E', value: String(cntEven), tone: 'sky' }, { label: 'O', value: String(cntOdd), tone: 'pink' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      } else {
        const gain = cntOdd;
        ans = (ans + gain) % MOD;
        cntEven++;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `i=${i} 偶前缀`,
              lineKey: 'evenBranch',
              inlay: `S${i + 1}=${runSum}(偶) => ans += ${gain}`,
              caption: `并入 $\\text{arr}[${i}] = ${x}$，新前缀 $S_{${i + 1}} = ${runSum}$ 为偶数，与此前 $${gain}$ 个奇前缀配对：$\\text{ans} = ${ans}$，$\\text{cntEven} = ${cntEven}$。`,
              vars: [
                { name: 'x', value: String(x) },
                { name: 'cur', value: '0 (偶)', changed: true, tone: 'sky' },
                { name: 'cntEven', value: String(cntEven), changed: true, tone: 'sky' },
                { name: 'cntOdd', value: String(cntOdd), tone: 'pink' },
                { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: '偶前缀配奇桶',
              equationTex: `ans \\leftarrow ${ans - gain} + O(${gain}) = ${ans},\\quad E \\leftarrow ${cntEven}`,
              sequence: buildPrefixSeq(i + 1),
              cards: [
                { label: '偶前缀数 E', value: String(cntEven), tone: 'sky' },
                { label: '奇前缀数 O', value: String(cntOdd), tone: 'pink' },
                { label: 'ans', value: String(ans), sub: `+${gain}`, tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'E', value: String(cntEven), tone: 'sky' }, { label: 'O', value: String(cntOdd), tone: 'pink' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      }
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `扫描完成，共有 $E = ${cntEven}$ 个偶前缀与 $O = ${cntOdd}$ 个奇前缀，奇和子数组总数为 $E \\times O = ${ans}$。`,
          vars: [
            { name: 'cntEven', value: String(cntEven), tone: 'sky' },
            { name: 'cntOdd', value: String(cntOdd), tone: 'pink' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          returnValue: String(ans),
        },
        {
          equationLabel: '闭式校验',
          equationTex: `ans = E \\times O = ${cntEven} \\times ${cntOdd} = ${ans}`,
          sequence: buildPrefixSeq(-1),
          cards: [
            { label: '偶前缀 E', value: String(cntEven), tone: 'sky' },
            { label: '奇前缀 O', value: String(cntOdd), tone: 'pink' },
            { label: '奇和子数组数', value: String(ans), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #1844 将所有数字用字符替换
// ---------------------------------------------------------------------------
const CODE_1844: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 6],
    lineMap: {
      entry: 1,
      init: 2,
      loop: 3,
      shift: 4,
      return: 6,
    },
    code: `func replaceDigits(s string) string {
    t := []byte(s)
    for i := 1; i < len(t); i += 2 {
        t[i] = t[i-1] + (t[i] - '0')
    }
    return string(t)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 6],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      shift: 5,
      return: 6,
    },
    code: `class Solution:
    def replaceDigits(self, s: str) -> str:
        t = list(s)
        for i in range(1, len(t), 2):
            t[i] = chr(ord(t[i - 1]) + ord(t[i]) - ord('0'))
        return "".join(t)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 7],
    lineMap: {
      entry: 3,
      init: 3,
      loop: 4,
      shift: 5,
      return: 7,
    },
    code: `class Solution {
public:
    string replaceDigits(string s) {
        for (int i = 1; i < (int)s.size(); i += 2) {
            s[i] = s[i - 1] + (s[i] - '0');
        }
        return s;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 7],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      shift: 5,
      return: 7,
    },
    code: `class Solution {
    public String replaceDigits(String s) {
        char[] t = s.toCharArray();
        for (int i = 1; i < t.length; i += 2) {
            t[i] = (char)(t[i - 1] + (t[i] - '0'));
        }
        return new String(t);
    }
}`,
  },
];

const SPEC_1844: V2ProblemSpec = {
  id: 1844,
  archetype: '偶读奇写 ASCII 移位',
  triggerCue: '看到「偶数位为小写字母、奇数位为偏移数字的字符串替换」，优先想到**偶读奇写步长 $2$ 原地替换**：每个奇数位仅依赖左侧原始偶数位，无链式传播。',
  summary: '步长为 $2$ 遍历所有奇数下标 $i$，将数字字符转为偏移量 $x = t[i] - \\text{\'0\'}$，直接通过连续 ASCII 编码加法写回 $t[i] = t[i-1] + x$。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '按位查字母表或逐次字符串拼接为什么多余？',
      lead: '在不可变字符串语言中，每替换一个数字就做一次 `res += ch` 拼接会产生 $O(n^2)$ 拷贝开销；手写 $26$ 字母查表也不必要。',
      bullets: [
        '小写字母 `' + "'a'" + '` 到 `' + "'z'" + '` 的 ASCII 码严格连续，直接做整型偏移即可。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '读写天然分离：偶数位只读、奇数位只写，彼此独立',
      lead: '任意奇数下标 $i$ 仅读取 $s[i-1]$（偶数位原字母）并写回 $s[i]$，不会影响任何后续奇数位 $i + 2$ 的计算，因此可直接按步长 $2$ 原地改写字符数组。',
      bullets: [
        '若字符串长度为奇数，末尾落单的偶数位字母不会被 `i += 2` 越界触碰。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '字符减 `' + "'0'" + '` 转数值，一次 ASCII 加法写回',
      lead: '将字符串转为可变字节/字符数组 `t`，令 $i = 1, 3, 5, \\dots < n$，逐个执行 $t[i] = t[i-1] + (t[i] - \\text{\'0\'})$ 后一次性转回字符串。',
      formula: 't[i] = \\mathrm{chr}\\Bigl(\\mathrm{ord}(t[i-1]) + \\bigl(\\mathrm{ord}(t[i]) - \\mathrm{ord}(\\text{\'0\'})\\bigr)\\Bigr)',
      formulaCaption: '题目保证移位后不超过 `' + "'z'" + '`，无需额外对 $26$ 取模回绕。',
      bullets: [
        '每个位置至多访问一次，时间 $O(n)$；C++ 可原地改写做到 $O(1)$ 额外空间。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '忘记将数字字符减去 `' + "'0'" + '`',
      detail: '字符 `' + "'1'" + '` 的 ASCII 码是 $49$ 而非 $1$，直接相加会跳出字母区变成乱码。',
    },
    {
      label: '奇数长度末尾字符越界',
      detail: '如 `"a1b2c"` 的末尾 `' + "'c'" + '` 没有配对数字；按 `for i = 1; i < n; i += 2` 扫描天然安全，无需单独特判。',
    },
    {
      label: 'Java/Go 类型转换细节',
      detail: 'Java 中 `char + int` 会提升为 `int`，赋回 `char[]` 必须显式强转 `(char)`；Go 中小写字母与数字均为单字节可直接用 `[]byte`。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $0$ 开始的字符串 $s$，它的偶数下标处为小写英文字母，奇数下标处为数字。',
      '对每个奇数下标 $i$，将数字 $s[i]$ 替换为字母表中 $s[i-1]$ 后面第 $s[i]$ 个字符，返回替换后的字符串（保证不超 `' + "'z'" + '`）。',
    ],
    examples: [
      { input: 's = "a1c1e1"', output: '"abcdef"', explanation: '`a`+1=`b`，`c`+1=`d`，`e`+1=`f`。' },
      { input: 's = "a1b2c3d4e"', output: '"abbdcfdhe"', explanation: '逐个替换四个奇数位，末尾偶数位 `e` 原样保留。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 100$', '$s$ 偶数位为小写字母、奇数位为数字', '$\\text{shift}(s[i-1], s[i]) \\le \\text{\'z\'}$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-44', placeholder: 'a1c1e1', maxLength: 14 },
  ],
  presets: [
    { id: 'ex1', label: 'a1c1e1', inputs: { s: 'a1c1e1' }, expectedReturn: '"abcdef"' },
    { id: 'ex2', label: 'a1b2c3d4e', inputs: { s: 'a1b2c3d4e' }, expectedReturn: '"abbdcfdhe"' },
    { id: 'edge', label: 'a0y1', inputs: { s: 'a0y1' }, expectedReturn: '"aayz"' },
  ],
  invalidMessage: '请输入合法串（长度 1~12，偶数位小写字母、奇数位数字且移位不超过 z）。',
  codeSpecs: CODE_1844,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 1 || s.length > 12) return [];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (i % 2 === 0) {
        if (ch < 'a' || ch > 'z') return [];
      } else {
        if (ch < '0' || ch > '9') return [];
        const shifted = s.charCodeAt(i - 1) + (ch.charCodeAt(0) - 48);
        if (shifted > 122) return [];
      }
    }

    const chars = s.split('');
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '源字母 s[i-1]', tone: 'sky' },
      { label: '待替换数字', tone: 'pink' },
      { label: '已替换字符', tone: 'emerald' },
    ];

    const buildSeq = (activeOdd: number, replacedUntil: number): LinearChipItem[] =>
      chars.map((ch, idx) => {
        let tone: LinearChipItem['tone'] = 'neutral';
        let pointer: string | undefined;
        if (idx === activeOdd - 1 && activeOdd >= 1) {
          tone = 'sky';
          pointer = 'src';
        } else if (idx === activeOdd) {
          tone = 'emerald';
          pointer = 'i';
        } else if (idx % 2 === 1 && idx <= replacedUntil) {
          tone = 'emerald';
        } else if (idx % 2 === 1) {
          tone = 'pink';
        }
        return { value: ch, sub: `[${idx}]`, tone, pointer };
      });

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入字符串 "${s}"（长度 $${s.length}$），偶数位为只读源字母，奇数位为待替换偏移量。`,
          vars: [{ name: 's', value: `"${s}"` }],
        },
        {
          equationLabel: '位移公式',
          equationTex: 't[i] = t[i-1] + (t[i] - 0)',
          sequence: buildSeq(-1, -1),
          cards: [{ label: '原始串 s', value: `"${s}"` }],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: `t = [${chars.join('')}]`,
          caption: '转为可变字符数组 $t$，准备以步长 $2$ 扫描所有奇数下标 $i = 1, 3, 5, \\dots$。',
          vars: [{ name: 't', value: `"${chars.join('')}"`, changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '步长 2 扫描',
          equationTex: 'i \\in \\{1, 3, 5, \\dots\\}',
          sequence: buildSeq(-1, -1),
          cards: [{ label: '当前数组 t', value: `"${chars.join('')}"`, tone: 'sky' }],
        },
        { legend }
      )
    );

    for (let i = 1; i < chars.length; i += 2) {
      const base = chars[i - 1];
      const delta = chars[i].charCodeAt(0) - 48;
      const nextCh = String.fromCharCode(base.charCodeAt(0) + delta);
      chars[i] = nextCh;

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `移位 [${i}]`,
            lineKey: 'shift',
            inlay: `'${base}' + ${delta} = '${nextCh}'`,
            caption: `奇数位 $i = ${i}$：读取左侧源字母 '${base}'，向后移 $${delta}$ 位得到 '${nextCh}' 并原地写回 $t[${i}]$。`,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: 'emerald' },
              { name: 't[i-1]', value: `'${base}'`, tone: 'sky' },
              { name: 'delta', value: String(delta), tone: 'pink' },
              { name: 't[i]', value: `'${nextCh}'`, changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: 'ASCII 移位',
            equationTex: `shift(${base}, ${delta}) = ${nextCh}`,
            sequence: buildSeq(i, i),
            cards: [
              { label: '源字母', value: `'${base}'`, tone: 'sky' },
              { label: '位移量', value: `+${delta}`, tone: 'pink' },
              { label: '当前串 t', value: `"${chars.join('')}"`, tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'i', value: String(i), tone: 'emerald' }] }
        )
      );
    }

    const res = chars.join('');
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return "${res}"`,
          caption: `所有奇数位数字均已替换完毕，返回最终字符串 "${res}"。`,
          vars: [{ name: 'result', value: `"${res}"`, changed: true, tone: 'emerald' }],
          returnValue: `"${res}"`,
        },
        {
          equationLabel: '最终结果',
          equationTex: `result = "${res}"`,
          sequence: chars.map((ch, idx) => ({ value: ch, sub: `[${idx}]`, tone: 'emerald' })),
          cards: [{ label: '输出字符串', value: `"${res}"`, tone: 'emerald' }],
          isReturn: true,
        },
        { legend, badges: [{ label: 'len', value: String(res.length), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #1961 检查字符串是否为数组前缀
// ---------------------------------------------------------------------------
const CODE_1961: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 7, 9, 12],
    lineMap: {
      entry: 1,
      init: 2,
      loop: 3,
      mismatch: 5,
      advance: 7,
      hitEnd: 9,
      exhausted: 12,
    },
    code: `func isPrefixString(s string, words []string) bool {
    pos := 0
    for _, word := range words {
        if !strings.HasPrefix(s[pos:], word) {
            return false
        }
        pos += len(word)
        if pos == len(s) {
            return true
        }
    }
    return false
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 7, 9, 10],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      mismatch: 6,
      advance: 7,
      hitEnd: 9,
      exhausted: 10,
    },
    code: `class Solution:
    def isPrefixString(self, s: str, words: List[str]) -> bool:
        pos = 0
        for word in words:
            if not s.startswith(word, pos):
                return False
            pos += len(word)
            if pos == len(s):
                return True
        return False`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 9, 11, 14],
    lineMap: {
      entry: 3,
      init: 4,
      loop: 5,
      mismatch: 7,
      advance: 9,
      hitEnd: 11,
      exhausted: 14,
    },
    code: `class Solution {
public:
    bool isPrefixString(string s, vector<string>& words) {
        size_t pos = 0;
        for (const auto& word : words) {
            if (s.compare(pos, word.size(), word) != 0) {
                return false;
            }
            pos += word.size();
            if (pos == s.size()) {
                return true;
            }
        }
        return false;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 8, 10, 13],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      mismatch: 6,
      advance: 8,
      hitEnd: 10,
      exhausted: 13,
    },
    code: `class Solution {
    public boolean isPrefixString(String s, String[] words) {
        int pos = 0;
        for (String word : words) {
            if (!s.startsWith(word, pos)) {
                return false;
            }
            pos += word.length();
            if (pos == s.length()) {
                return true;
            }
        }
        return false;
    }
}`,
  },
];

const SPEC_1961: V2ProblemSpec = {
  id: 1961,
  archetype: '偏移量整词边界匹配',
  triggerCue: '看到「判断字符串 $s$ 是否恰好等于单词数组前 $k$ 个完整单词的顺序拼接」，优先想到**偏移量指针 `pos` 逐词校验**：只能落在整词边界，失配或超长立即短路返回 `false`。',
  summary: '维护已匹配长度偏移 `pos`，逐词校验 `s[pos:]` 是否以当前完整单词为前缀；若失配立刻失败，推进后一旦 `pos == len(s)` 即命中边界返回 `true`。',
  timeTex: 'O(|s|)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每遍历一个单词就拼接前缀串再整体比对为什么浪费？',
      lead: '每次迭代都做字符串累加 `prefix += word` 再与 `s` 比较，不仅在不可变字符串语言中产生大量拷贝，还会把整个数组拼完才知道中途早已不匹配。',
      bullets: [
        '每个单词非空，前缀长度严格递增，最多只有一个 $k$ 可能恰好等于 $|s|$。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '用偏移量 `pos` 直接在原串 `s` 上零拷贝逐词对位',
      lead: '处理当前单词 `word` 前，`s[0..pos)` 已与前面所有整词完全一致。只需检查 `s` 从 `pos` 起是否直接以完整 `word` 开头：一旦不匹配（包括剩余长度短于 `word`），任何更长前缀都不可能成功。',
      bullets: [
        '目标串不能截断在单词内部——例如 `s = "ab"` 与 `words = ["abc"]` 必须判定为 `false`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '整词对齐推进 `pos`，恰好抵尾即返 `true`',
      lead: '匹配成功则令 `pos += len(word)`；若此时恰好 `pos == len(s)` 则立刻返回 `true`（不必看后续单词）；若单词遍历耗尽仍 `pos < len(s)` 则返回 `false`。',
      formula: 's[\\text{pos} : \\text{pos} + |w|] = w \\implies \\text{pos} \\leftarrow \\text{pos} + |w|',
      formulaCaption: '成功匹配的单词覆盖 $s$ 中互不重叠的区间，失配即刻停机，总时间 $O(|s|)$、额外空间 $O(1)$。',
      bullets: [
        '在 `s` 已被完整覆盖后立即停止，避免了无意义地扫描数组中剩余多余单词。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '不能允许 `s` 结束在单词半中间',
      detail: '例如 `s = "ab"`, `words = ["abc", "z"]`：虽然 `"ab"` 是 `"abc"` 的前缀，但前 $1$ 个整词拼接结果是 `"abc" != "ab"`，必须返回 `false`。',
    },
    {
      label: '不要忽略「数组用尽但 `s` 尚未匹配完」',
      detail: '例如 `s = "abc"`, `words = ["a", "b"]`：前两个单词都匹配成功，但循环结束后 `pos = 2 < 3`，必须返回 `false`。',
    },
    {
      label: '命中 `pos == len(s)` 后必须立即返回 `true`',
      detail: '后面还可以有未使用的多余单词（如示例 1 中的 `"apples"`），绝不能继续循环导致误判。',
    },
  ],
  statement: {
    description: [
      '给你一个字符串 $s$ 和一个字符串数组 $\\text{words}$，判断是否存在正整数 $k$（$1 \\le k \\le \\text{words.length}$），使 $\\text{words}$ 前 $k$ 个完整单词按顺序拼接后恰好等于 $s$。',
    ],
    examples: [
      { input: 's = "iloveleetcode", words = ["i","love","leetcode","apples"]', output: 'true', explanation: '前 $3$ 个完整单词依次拼接恰为 `"iloveleetcode"`。' },
      { input: 's = "iloveleetcode", words = ["apples","i","love","leetcode"]', output: 'false', explanation: '首个单词 `"apples"` 就与 `s` 开头失配，立即返回 `false`。' },
    ],
    constraints: ['$1 \\le \\text{words.length} \\le 100$', '$1 \\le \\text{words}[i].\\text{length} \\le 20$', '$1 \\le s.\\text{length} \\le 1000$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: 'iloveleetcode', maxLength: 30 },
    { key: 'words', label: 'words =', widthClass: 'w-48', placeholder: 'i, love, leetcode, apples', maxLength: 80 },
  ],
  presets: [
    { id: 'ex1', label: 'iloveleetcode (true)', inputs: { s: 'iloveleetcode', words: 'i, love, leetcode, apples' }, expectedReturn: 'true' },
    { id: 'ex2', label: '首词失配 (false)', inputs: { s: 'iloveleetcode', words: 'apples, i, love, leetcode' }, expectedReturn: 'false' },
    { id: 'mid', label: '单词内截断 (false)', inputs: { s: 'ab', words: 'abc, z' }, expectedReturn: 'false' },
  ],
  invalidMessage: '请输入小写字母串 s 以及 1~10 个逗号分隔的小写单词。',
  codeSpecs: CODE_1961,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (!/^[a-z]{1,30}$/.test(s)) return [];
    const words = parseWordArray(inputs.words ?? '', { minLen: 1, maxLen: 10, maxWordLen: 20 });
    if (!words) return [];

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '已匹配整词', tone: 'emerald' },
      { label: '当前比对词', tone: 'sky' },
      { label: '失配 / 越界', tone: 'pink' },
    ];

    const buildWordSeq = (activeIdx: number, matchedCount: number, failedIdx = -1): LinearChipItem[] =>
      words.map((w, idx) => {
        let tone: LinearChipItem['tone'] = 'neutral';
        let pointer: string | undefined;
        if (idx === failedIdx) {
          tone = 'pink';
          pointer = 'fail';
        } else if (idx < matchedCount) {
          tone = 'emerald';
        } else if (idx === activeIdx) {
          tone = 'sky';
          pointer = 'w';
        }
        return { value: w, sub: `len=${w.length}`, tone, pointer };
      });

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}", m = ${words.length}`,
          caption: `目标串 $s = \\text{"${s}"}$（长 $${s.length}$），准备按偏移量逐词校验前缀匹配。`,
          vars: [
            { name: 's', value: `"${s}"` },
            { name: 'len(s)', value: String(s.length) },
          ],
        },
        {
          equationLabel: '整词前缀条件',
          equationTex: 's = w_0 + w_1 + \\dots + w_{k-1}',
          sequence: buildWordSeq(-1, 0),
          cards: [
            { label: '目标 s', value: `"${s}"` },
            { label: '单词数', value: String(words.length) },
          ],
        },
        { legend }
      )
    );

    let pos = 0;
    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'pos = 0',
          caption: '初始化已消费字符偏移量 $\\text{pos} = 0$，准备从首个单词开始对位检查。',
          vars: [{ name: 'pos', value: '0', changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '初始化偏移',
          equationTex: `pos = 0,\\quad \\text{剩余 } "${s}"`,
          sequence: buildWordSeq(0, 0),
          cards: [
            { label: 'pos', value: '0', tone: 'sky' },
            { label: '待匹配后缀', value: `"${s}"` },
          ],
        },
        { legend, badges: [{ label: 'pos', value: `0/${s.length}`, tone: 'sky' }] }
      )
    );

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (!s.startsWith(w, pos)) {
        const rem = s.slice(pos);
        frames.push(
          makeLinearFrame(
            {
              stage: 'RETURN',
              stageLabel: '失配返回',
              lineKey: 'mismatch',
              inlay: `"${rem}" 不以 "${w}" 开头 => false`,
              caption: `剩余串 "${rem}" 无法以完整单词 "${w}" 开头，所有更长前缀必失败，立即返回 \`false\`。`,
              vars: [
                { name: 'pos', value: String(pos) },
                { name: 'word', value: `"${w}"`, tone: 'pink' },
                { name: 's[pos:]', value: `"${rem}"`, tone: 'pink' },
              ],
              returnValue: 'false',
            },
            {
              equationLabel: '整词失配',
              equationTex: `s[${pos}:] = "${rem}" \\not\\ni "${w}" \\implies false`,
              sequence: buildWordSeq(-1, i, i),
              cards: [
                { label: '当前词', value: `"${w}"`, tone: 'pink' },
                { label: 's[pos:]', value: `"${rem}"`, tone: 'pink' },
                { label: '返回值', value: 'false', tone: 'pink' },
              ],
              isReturn: true,
            },
            { legend, badges: [{ label: 'pos', value: `${pos}/${s.length}`, tone: 'pink' }] }
          )
        );
        return frames;
      }

      pos += w.length;
      if (pos === s.length) {
        frames.push(
          makeLinearFrame(
            {
              stage: 'RETURN',
              stageLabel: '命中返回',
              lineKey: 'hitEnd',
              inlay: `pos == ${s.length} => return true`,
              caption: `整词 "${w}" 匹配成功，偏移推进至 $\\text{pos} = ${pos} = |s|$，前 $${i + 1}$ 个完整单词恰好拼成 $s$，返回 \`true\`！`,
              vars: [
                { name: 'word', value: `"${w}"`, tone: 'emerald' },
                { name: 'pos', value: String(pos), changed: true, tone: 'emerald' },
                { name: 'k', value: String(i + 1), tone: 'emerald' },
              ],
              returnValue: 'true',
            },
            {
              equationLabel: '恰好抵尾',
              equationTex: `pos = ${pos} = |s| \\implies true\\; (k = ${i + 1})`,
              sequence: buildWordSeq(-1, i + 1),
              cards: [
                { label: '匹配词数 k', value: String(i + 1), tone: 'emerald' },
                { label: 'pos', value: `${pos}/${s.length}`, tone: 'emerald' },
                { label: '返回值', value: 'true', tone: 'emerald' },
              ],
              isReturn: true,
            },
            { legend, badges: [{ label: 'pos', value: `${pos}/${s.length}`, tone: 'emerald' }] }
          )
        );
        return frames;
      }

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `匹配词 #${i + 1}`,
            lineKey: 'advance',
            inlay: `匹配 "${w}" => pos = ${pos}`,
            caption: `从 $\\text{pos} = ${pos - w.length}$ 完整匹配单词 "${w}"，偏移推进至 $\\text{pos} = ${pos}$，剩余 "${s.slice(pos)}"。`,
            vars: [
              { name: 'word', value: `"${w}"`, tone: 'emerald' },
              { name: 'pos', value: String(pos), changed: true, tone: 'sky' },
              { name: 'remain', value: `"${s.slice(pos)}"` },
            ],
          },
          {
            equationLabel: '推进偏移',
            equationTex: `pos \\leftarrow ${pos - w.length} + ${w.length} = ${pos}`,
            sequence: buildWordSeq(i + 1, i + 1),
            cards: [
              { label: '已匹配前缀', value: `"${s.slice(0, pos)}"`, tone: 'emerald' },
              { label: '待匹配后缀', value: `"${s.slice(pos)}"`, tone: 'sky' },
            ],
          },
          { legend, badges: [{ label: 'pos', value: `${pos}/${s.length}`, tone: 'sky' }] }
        )
      );
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '词尽返回',
          lineKey: 'exhausted',
          inlay: `pos=${pos} < ${s.length} => return false`,
          caption: `所有单词已遍历完毕，但仅覆盖到 $\\text{pos} = ${pos} < |s| = ${s.length}$，返回 \`false\`。`,
          vars: [
            { name: 'pos', value: String(pos), tone: 'pink' },
            { name: 'len(s)', value: String(s.length) },
          ],
          returnValue: 'false',
        },
        {
          equationLabel: '长度不足',
          equationTex: `pos = ${pos} < |s| = ${s.length} \\implies false`,
          sequence: buildWordSeq(-1, words.length),
          cards: [
            { label: '已覆盖', value: `${pos}/${s.length}`, tone: 'pink' },
            { label: '返回值', value: 'false', tone: 'pink' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'pos', value: `${pos}/${s.length}`, tone: 'pink' }] }
      )
    );

    return frames;
  },
};

export const PART2_SPECS: V2ProblemSpec[] = [SPEC_1352, SPEC_1464, SPEC_1524, SPEC_1844, SPEC_1961];
