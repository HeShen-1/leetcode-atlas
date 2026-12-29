import type { MathStateTone } from '../../../../components/flagships/engines/MathStateStage';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  formatQuote,
  isDistinct,
  makeMathFrame,
  parseIntArray,
  parseStrictInt,
} from './helpers.ts';

// ---------------------------------------------------------------------------
// #3870 统计范围内的逗号
// ---------------------------------------------------------------------------
const spec3870: V2ProblemSpec = {
  id: 3870,
  archetype: '位数分段与正部截断',
  triggerCue:
    '看到「统计 $[1, n]$（$n \\le 10^5$）按千位分隔书写时的逗号总数」，优先想到**$n \\le 10^5$ 内最多只有 $1$ 个逗号且起始于 $1000$ $\\implies$ 一行正部截断公式 $\\max(0, n - 999)$**。',
  summary:
    '一个 $L$ 位整数含 $\\lfloor(L-1)/3\\rfloor$ 个逗号；在 $n \\le 10^5$ 约束下，第 $2$ 个逗号需 $10^6$ 才会出现，故 $[1, 999]$ 为 $0$ 个逗号，$[1000, n]$ 每数恰含 $1$ 个逗号，直接返回 $\\max(0, n - 999)$。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '逐个把 $1 \\dots n$ 转成字符串数逗号为什么冗余？',
      lead: '逐个检查 $[1, n]$ 的位数并累加 $\\lfloor(L-1)/3\\rfloor$ 需要 $O(n)$ 时间；同位数的整数逗号数完全相同，可以整段批量统计。',
      bullets: ['先盯紧约束上界：$n \\le 10^5$，最高只有 $6$ 位数（`100,000`）。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '逗号槽位阈值：$10^3$ 开启第 $1$ 个逗号，$10^6$ 才开启第 $2$ 个',
      lead: '范围 $[1, 999]$ 全部不足 $4$ 位，贡献 $0$ 个逗号；范围 $[1000, 10^5]$ 的每个数均为 $4 \\sim 6$ 位，恰好贡献 $1$ 个逗号。',
      bullets: ['因此整个区间中不存在含 $2$ 个及以上逗号的数。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '正部截断一行公式：$\\max(0, n - 999)$',
      lead: '闭区间 $[1000, n]$ 的整数个数为 $n - 1000 + 1 = n - 999$；当 $n < 1000$ 时区间为空，与 $0$ 取最大即得精确答案。',
      formula: '\\text{ans} = \\max(0,\\; n - 999)',
      formulaCaption: '若将上界放大到 $10^{15}$（见 #3871），将此项推广为 $5$ 个槽位求和即可。',
      bullets: ['时间与空间均严格 $O(1)$。'],
    },
  ],
  pitfalls: [
    {
      label: '闭区间计数写成 `n - 1000` 漏算 `1,000` 本身',
      detail: '从 $1000$ 到 $n$ 包含两端共有 $n - 1000 + 1 = n - 999$ 个数，例如 $n = 1002$ 对应 $1000, 1001, 1002$ 共 $3$ 个逗号。',
    },
    {
      label: '$n < 1000$ 时忘记截断负数',
      detail: '当 $n = 998$ 时 $n - 999 = -1$，必须与 $0$ 取最大值返回 `0`。',
    },
  ],
  statement: {
    description: [
      '给你一个整数 $n$（$1 \\le n \\le 10^5$），返回将 $[1, n]$ 内所有整数按标准千位分隔格式书写时用到的逗号总数。',
    ],
    examples: [
      { input: 'n = 1002', output: '3', explanation: '`"1,000"`、`"1,001"`、`"1,002"` 各含 $1$ 个逗号，共 $3$ 个。' },
      { input: 'n = 998', output: '0', explanation: '所有数少于 $4$ 位，无逗号。' },
    ],
    constraints: ['$1 \\le n \\le 10^5$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-28', placeholder: '1002', maxLength: 7 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (1002)', inputs: { n: '1002' }, expectedReturn: '3' },
    { id: 'ex2', label: '示例 2 (998)', inputs: { n: '998' }, expectedReturn: '0' },
    { id: 'max', label: '上界 (100000)', inputs: { n: '100000' }, expectedReturn: '99001' },
  ],
  invalidMessage: '请输入满足 1 <= n <= 100000 的正整数 n。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 3, 4],
      lineMap: { entry: 1, calc: 2, return: 3 },
      code: `func countCommas(n int) int {
    ans := max(0, n-999)
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 4],
      lineMap: { entry: 2, calc: 3, return: 4 },
      code: `class Solution:
    def countCommas(self, n: int) -> int:
        ans = max(0, n - 999)
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 5],
      lineMap: { entry: 3, calc: 4, return: 5 },
      code: `class Solution {
public:
    int countCommas(int n) {
        int ans = max(0, n - 999);
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 4],
      lineMap: { entry: 2, calc: 3, return: 4 },
      code: `class Solution {
    public int countCommas(int n) {
        int ans = Math.max(0, n - 999);
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const n = parseStrictInt(inputs.n, 1, 100_000);
    if (n === null) return [];
    const ans = Math.max(0, n - 999);
    const digits = String(n).length;
    const segs = [
      { value: `[1, ${Math.min(n, 999)}]`, sub: '0 逗号/数', tone: 'neutral' as MathStateTone },
      {
        value: n >= 1000 ? `[1000, ${n}]` : '空区间',
        sub: n >= 1000 ? `${ans} 数 × 1` : '0 贡献',
        tone: (n >= 1000 ? 'emerald' : 'pink') as MathStateTone,
        pointer: '槽位1',
      },
    ];

    return [
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n = ${n}`,
        caption: `读入 $n = ${n}$（$${digits}$ 位数）。在 $n \\le 10^5$ 内只有第 $1$ 个千位逗号槽位（阈值 $1000$）可能激活。`,
        vars: [{ name: 'n', value: String(n), changed: true, tone: 'sky' }],
        legend: [
          { label: '阈值 1000 激活段', tone: 'emerald' },
          { label: '未达阈值', tone: 'pink' },
        ],
        visual: {
          equationLabel: '位数与阈值',
          equationTex: `n = ${n} \\le 10^5 < 10^6 \\implies \\text{每数至多 } 1 \\text{ 个逗号}`,
          sequence: segs,
          cards: [
            { label: '输入 n', value: String(n), tone: 'sky' },
            { label: '位数 L', value: String(digits) },
          ],
        },
      }),
      makeMathFrame({
        stage: 'ITER',
        stageLabel: '正部截断计数',
        lineKey: 'calc',
        inlay: `ans = max(0, ${n} - 999) = ${ans}`,
        caption: `计算 $\\max(0, ${n} - 999) = ${ans}$，统计区间 $[1000, ${n}]$ 的整数个数。`,
        vars: [
          { name: 'n - 999', value: String(n - 999) },
          { name: 'ans', value: String(ans), changed: true, tone: ans > 0 ? 'emerald' : 'pink' },
        ],
        legend: [
          { label: '激活槽位', tone: 'emerald' },
          { label: '截断为 0', tone: 'pink' },
        ],
        badges: [{ label: 'ans', value: String(ans), tone: ans > 0 ? 'emerald' : 'pink' }],
        visual: {
          equationLabel: '正部截断公式',
          equationTex: `\\text{ans} = \\max(0,\\; ${n} - 1000 + 1) = ${ans}`,
          sequence: segs,
          cards: [
            { label: '原始差 n - 999', value: String(n - 999) },
            { label: '逗号总数 ans', value: String(ans), tone: ans > 0 ? 'emerald' : 'pink' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `区间 $[1, ${n}]$ 内共有 $${ans}$ 个千位逗号，返回 \`${ans}\`。`,
        vars: [{ name: 'ans', value: String(ans), tone: 'emerald' }],
        returnValue: String(ans),
        badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{countCommas}(${n}) = ${ans}`,
          cards: [{ label: '逗号总数', value: String(ans), tone: 'emerald' }],
          isReturn: true,
        },
      }),
    ];
  },
};
spec3870.codeSpecs[0].breakpoints = [2, 3];

// ---------------------------------------------------------------------------
// #3871 统计范围内的逗号 II
// ---------------------------------------------------------------------------
const THRESHOLDS_3871: readonly { g: number; label: string; t: bigint }[] = [
  { g: 1, label: '10^3', t: 1_000n },
  { g: 2, label: '10^6', t: 1_000_000n },
  { g: 3, label: '10^9', t: 1_000_000_000n },
  { g: 4, label: '10^12', t: 1_000_000_000_000n },
  { g: 5, label: '10^15', t: 1_000_000_000_000_000n },
];

const spec3871: V2ProblemSpec = {
  id: 3871,
  archetype: '交换求和与逗号槽位覆盖',
  triggerCue:
    '看到「统计 $[1, n]$（$n \\le 10^{15}$）千位分隔逗号总数」，优先想到**交换求和顺序（按逗号槽位列求和）**：第 $g \\in [1, 5]$ 个逗号槽位出现在所有 $\\ge 10^{3g}$ 的数中，累加 $\\max(0, n - 10^{3g} + 1)$。',
  summary:
    '将「按每个数数逗号」切换为「按每个逗号槽位数覆盖了多少个数」：从右数第 $g$ 个逗号恰好由所有 $x \\in [10^{3g}, n]$ 拥有，仅需累加 $5$ 个阈值槽位即可 $O(1)$ 得出 $64$ 位精确结果。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '上界放大到 $10^{15}$ 后，为什么 #3870 的一行公式失效？',
      lead: '$10^{15}$ 是 $16$ 位数，最多含 $5$ 个逗号（如 `1,000,000,000,000,000`），五个逗号级别都可能非空，仅减 $999$ 会漏算高阶逗号。',
      bullets: ['逐数枚举显然超时，必须整段或按槽位批量统计。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '交换求和视角：从「按数统计」转为「按逗号槽位覆盖统计」',
      lead: '把一个数的逗号看作从右往左的第 $1, 2, 3, 4, 5$ 个槽位：整数 $x$ 拥有第 $g$ 个逗号槽位，当且仅当 $x \\ge 10^{3g}$。',
      bullets: ['因此第 $g$ 个槽位在 $[1, n]$ 中总共出现 $\\max(0, n - 10^{3g} + 1)$ 次，完美避免了按位数逐段乘系数的繁琐。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '五项阈值求和 + 64 位整数防溢出',
      lead: '依次遍历阈值 $t \\in \\{10^3, 10^6, 10^9, 10^{12}, 10^{15}\\}$，只要 $n \\ge t$ 就令 $\\text{ans} \\mathrel{+}= n - t + 1$。最大答案约 $4 \\times 10^{15}$，在 $64$ 位整型内安全无溢。',
      formula: '\\text{ans} = \\sum_{g=1}^{5} \\max\\bigl(0,\\; n - 10^{3g} + 1\\bigr)',
      formulaCaption: '当 $n \\le 10^5$ 时只有 $g = 1$ 非零，自动退化回 #3870 的 $\\max(0, n - 999)$。',
      bullets: ['固定 $5$ 次比较与加法，时间与空间严格 $O(1)$。'],
    },
  ],
  pitfalls: [
    {
      label: '忘记使用 64 位整型',
      detail: '输入 $n \\le 10^{15}$、答案最高约 $4 \\times 10^{15}$，必须使用 `int64` / `long long` / `long`（及阈值字面量后缀 `LL` / `L`）。',
    },
    {
      label: '漏掉第 5 个槽位 $10^{15}$',
      detail: '当 $n = 10^{15}$ 时本身为 $16$ 位数，第 $5$ 个槽位恰好贡献 $1$ 个逗号，不可只枚举到 $10^{12}$。',
    },
  ],
  statement: {
    description: [
      '给你一个整数 $n$（$1 \\le n \\le 10^{15}$），返回将 $[1, n]$ 内所有整数按标准千位分隔格式书写时用到的逗号总数。',
    ],
    examples: [
      { input: 'n = 1002', output: '3', explanation: '仅槽位 $10^3$ 贡献 $1002 - 1000 + 1 = 3$。' },
      { input: 'n = 998', output: '0', explanation: '所有槽位阈值均大于 $998$，返回 $0$。' },
    ],
    constraints: ['$1 \\le n \\le 10^{15}$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-40', placeholder: '1000000', maxLength: 17 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (1002)', inputs: { n: '1002' }, expectedReturn: '3' },
    { id: 'ex2', label: '示例 2 (998)', inputs: { n: '998' }, expectedReturn: '0' },
    { id: 'slot2', label: '双槽位 (1000000)', inputs: { n: '1000000' }, expectedReturn: '999002' },
  ],
  invalidMessage: '请输入满足 1 <= n <= 10^15 的正整数 n。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 5, 6, 8],
      lineMap: { entry: 1, init: 2, loop: 4, add: 6, return: 9 },
      code: `func countCommas(n int64) int64 {
    th := [5]int64{1000, 1e6, 1e9, 1e12, 1e15}
    var ans int64
    for _, t := range th {
        if n >= t {
            ans += n - t + 1
        }
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 5, 6, 7],
      lineMap: { entry: 2, init: 3, loop: 4, add: 6, return: 7 },
      code: `class Solution:
    def countCommas(self, n: int) -> int:
        ans = 0
        for t in (10**3, 10**6, 10**9, 10**12, 10**15):
            if n >= t:
                ans += n - t + 1
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 6, 7, 9],
      lineMap: { entry: 3, init: 4, loop: 5, add: 7, return: 9 },
      code: `class Solution {
public:
    long long countCommas(long long n) {
        long long ans = 0;
        for (long long t : {1000LL, 1000000LL, 1000000000LL, 1000000000000LL, 1000000000000000LL}) {
            if (n >= t)
                ans += n - t + 1;
        }
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 5, 6, 8],
      lineMap: { entry: 2, init: 3, loop: 4, add: 6, return: 8 },
      code: `class Solution {
    public long countCommas(long n) {
        long ans = 0;
        for (long t : new long[]{1000L, 1_000_000L, 1_000_000_000L, 1_000_000_000_000L, 1_000_000_000_000_000L}) {
            if (n >= t)
                ans += n - t + 1;
        }
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const raw = (inputs.n ?? '').trim();
    if (!/^\d{1,16}$/.test(raw)) return [];
    const n = BigInt(raw);
    if (n < 1n || n > 1_000_000_000_000_000n) return [];

    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '已激活槽位 (n >= t)', tone: 'emerald' as const },
      { label: '未激活槽位 (n < t)', tone: 'pink' as const },
    ];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n = ${n}`,
        caption: `读入 $n = ${n}$，依次检验 $5$ 个逗号槽位阈值 $10^3, 10^6, 10^9, 10^{12}, 10^{15}$ 并累加覆盖长度。`,
        vars: [{ name: 'n', value: String(n), changed: true, tone: 'sky' }],
        legend,
        visual: {
          equationLabel: '槽位覆盖求和',
          equationTex: `\\text{ans} = \\sum_{g=1}^{5} \\max(0,\\; ${n} - 10^{3g} + 1)`,
          cards: [{ label: '输入 n', value: String(n), tone: 'sky' }],
        },
      })
    );

    let ans = 0n;
    const contribs: (bigint | null)[] = new Array(5).fill(null);

    for (let idx = 0; idx < THRESHOLDS_3871.length; idx++) {
      const { g, label, t } = THRESHOLDS_3871[idx];
      const active = n >= t;
      const delta = active ? n - t + 1n : 0n;
      ans += delta;
      contribs[idx] = delta;

      frames.push(
        makeMathFrame({
          stage: 'ITER',
          stageLabel: `槽位 g = ${g} (${label})`,
          lineKey: active ? 'add' : 'loop',
          inlay: active ? `+${delta} -> ans=${ans}` : `n < ${label}, +0`,
          caption: active
            ? `第 $${g}$ 槽位阈值 $t = 10^{${3 * g}}$ 满足 $n \\ge t$，覆盖 $[10^{${3 * g}}, ${n}]$ 贡献 $${delta}$ 个逗号，累计 $\\text{ans} = ${ans}$。`
            : `第 $${g}$ 槽位阈值 $t = 10^{${3 * g}} > n$，该槽位未激活（贡献 $0$）。`,
          vars: [
            { name: 't', value: label, changed: true, tone: 'sky' },
            { name: 'delta', value: String(delta), changed: true, tone: active ? 'emerald' : 'pink' },
            { name: 'ans', value: String(ans), changed: active, tone: 'emerald' },
          ],
          legend,
          badges: [
            { label: `槽位${g}`, value: active ? `+${delta}` : '0', tone: active ? 'emerald' : 'pink' },
            { label: 'ans', value: String(ans), tone: 'sky' },
          ],
          visual: {
            equationLabel: `槽位 ${g} 覆盖计数`,
            equationTex: active
              ? `\\text{slot}_{${g}} = ${n} - 10^{${3 * g}} + 1 = ${delta}, \\qquad \\text{ans} = ${ans}`
              : `${n} < 10^{${3 * g}} \\implies \\text{slot}_{${g}} = 0`,
            sequence: THRESHOLDS_3871.map((th, i) => ({
              value: th.label,
              sub: contribs[i] === null ? '待检' : `+${contribs[i]}`,
              tone: (contribs[i] === null ? 'neutral' : contribs[i]! > 0n ? 'emerald' : 'pink') as MathStateTone,
              pointer: i === idx ? `g=${g}` : undefined,
            })),
            cards: [
              { label: '当前阈值 t', value: label, tone: 'sky' },
              { label: '本槽位贡献', value: String(delta), tone: active ? 'emerald' : 'pink' },
              { label: '累计逗号数', value: String(ans), tone: 'emerald' },
            ],
          },
        })
      );
    }

    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回总逗号数',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `全部 $5$ 个槽位统计完毕，返回逗号总数 \`${ans}\`。`,
        vars: [{ name: 'ans', value: String(ans), tone: 'emerald' }],
        returnValue: String(ans),
        legend,
        badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{countCommas}(${n}) = ${ans}`,
          sequence: THRESHOLDS_3871.map((th, i) => ({
            value: th.label,
            sub: `+${contribs[i]}`,
            tone: (contribs[i]! > 0n ? 'emerald' : 'pink') as MathStateTone,
          })),
          cards: [{ label: '逗号总数', value: String(ans), tone: 'emerald' }],
          isReturn: true,
        },
      })
    );
    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3875 构造奇偶一致的数组 I
// ---------------------------------------------------------------------------
const spec3875: V2ProblemSpec = {
  id: 3875,
  archetype: '奇偶异或与恒真构造证明',
  triggerCue:
    '看到「每个位置可保留 `nums1[i]` 或改为 `nums1[i] - nums1[j]`（允许负差），问能否构造全奇或全偶数组」，优先想到**减法奇偶等于奇偶异或 $\\implies$ 全偶/全奇原样保留，混合时用任一奇数作锚点让所有偶数减去它即可全奇，答案恒为 `true`**。',
  summary:
    '两整数之差的奇偶性等于两者奇偶的异或（偶减奇得奇，不受正负限制）：全偶或全奇直接原样保留，混合情形只需挑任一奇数作锚点，所有偶数位减去它全部变为奇数，故一切输入恒可构造。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '给每个位置分别枚举减哪个元素 $j$ 为什么完全没必要？',
      lead: '每个位置都能在保留自身与减去其他 $n-1$ 个元素间任选，若逐位模拟尝试显得无从下手，其实只需要盯住奇偶性。',
      bullets: ['本题允许 `nums2[i]` 为负数，也允许元素重复（例如 `-1` 仍是合法奇数）。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '按原数组奇偶分布分三类：全偶、全奇、奇偶混合',
      lead: '全偶或全奇时直接全部保留自身即满足条件；当同时存在奇数和偶数时，任取一个奇数锚点 $a_{\\text{odd}}$：每个奇数位保留自身，每个偶数位改为 $x - a_{\\text{odd}}$。',
      bullets: ['因为偶数与奇数必处在不同下标（$j \\neq i$）且偶 $-$ 奇 $=$ 奇，构造出的 `nums2` 必然全为奇数！'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '三类情形完全覆盖所有输入：直接返回 `true`',
      lead: '无论输入长度或数值分布如何，显式构造始终存在，故函数主体直接 `return true`；若收紧约束要求差值 $\\ge 1$（见 #3876），恒真结论才被打破。',
      formula: '\\text{parity}(a - b) = \\text{parity}(a) \\oplus \\text{parity}(b) \\implies \\forall \\text{nums}_1,\\; \\text{ans} \\equiv \\texttt{true}',
      formulaCaption: '混合情形选「全奇」目标而非「全偶」，是因为只有一个奇数时无法凑出「奇 $-$ 奇」。',
      bullets: ['时间与空间均严格 $O(1)$。'],
    },
  ],
  pitfalls: [
    {
      label: '误以为混合情形可以总是构造「全偶」',
      detail: '当数组恰好只有 $1$ 个奇数（如 `[2, 3]`）时无法造全偶，但把偶数减掉该奇数可轻松造出全奇 `[-1, 3]`。',
    },
    {
      label: '误以为 `nums2` 不能出现负数',
      detail: 'I 版没有任何非负限制，负奇数与负偶数均合法；II 版（#3876）才新增 `nums1[i] - nums1[j] >= 1` 限制。',
    },
  ],
  statement: {
    description: [
      '给你包含互不相同整数的数组 $\\text{nums}_1$。对每个下标 $i$，可令 $\\text{nums}_2[i] = \\text{nums}_1[i]$ 或 $\\text{nums}_1[i] - \\text{nums}_1[j]$（$j \\neq i$）。',
      '返回是否能构造出所有元素奇偶性相同的数组 $\\text{nums}_2$。',
    ],
    examples: [
      { input: 'nums1 = [2, 3]', output: 'true', explanation: '构造 `nums2 = [2 - 3, 3] = [-1, 3]`，全部为奇数。' },
      { input: 'nums1 = [4, 6]', output: 'true', explanation: '全部保留自身得 `[4, 6]`，全部为偶数。' },
    ],
    constraints: ['$1 \\le \\text{nums}_1.\\text{length} \\le 100$', '$1 \\le \\text{nums}_1[i] \\le 100$', '所有整数互不相同'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'nums1', label: 'nums1 =', widthClass: 'w-40', placeholder: '2,3', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 ([2,3])', inputs: { nums1: '2,3' }, expectedReturn: 'true' },
    { id: 'ex2', label: '示例 2 ([4,6])', inputs: { nums1: '4,6' }, expectedReturn: 'true' },
    { id: 'mix', label: '混合 ([2,5,8,3])', inputs: { nums1: '2,5,8,3' }, expectedReturn: 'true' },
  ],
  invalidMessage: '请输入 1..12 个互不相同的正整数（1..100）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2],
      lineMap: { entry: 1, prove: 1, return: 2 },
      code: `func uniformArray(nums1 []int) bool {
    return true
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3],
      lineMap: { entry: 2, prove: 2, return: 3 },
      code: `class Solution:
    def uniformArray(self, nums1: List[int]) -> bool:
        return True`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4],
      lineMap: { entry: 3, prove: 3, return: 4 },
      code: `class Solution {
public:
    bool uniformArray(vector<int>& nums1) {
        return true;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3],
      lineMap: { entry: 2, prove: 2, return: 3 },
      code: `class Solution {
    public boolean uniformArray(int[] nums1) {
        return true;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums1 = parseIntArray(inputs.nums1, { minLen: 1, maxLen: 12, minVal: 1, maxVal: 100 });
    if (!nums1 || !isDistinct(nums1)) return [];

    const firstOddIdx = nums1.findIndex((v) => v % 2 === 1);
    const allEven = firstOddIdx === -1;
    const oddAnchor = allEven ? null : nums1[firstOddIdx];
    const witness = allEven
      ? nums1.slice()
      : nums1.map((v) => (v % 2 === 1 ? v : v - oddAnchor!));
    const oddCnt = nums1.filter((v) => v % 2 === 1).length;
    const evenCnt = nums1.length - oddCnt;

    const legend = [
      { label: '奇数锚点 / 构造合法', tone: 'emerald' as const },
      { label: '偶数位（减锚点变奇）', tone: 'sky' as const },
    ];

    return [
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `odd=${oddCnt}, even=${evenCnt}`,
        caption: `读入数组 \`[${nums1.join(', ')}]\`（奇数 $${oddCnt}$ 个、偶数 $${evenCnt}$ 个）。由减法奇偶异或性质验证显式构造。`,
        vars: [
          { name: 'nums1', value: `[${nums1.join(', ')}]`, changed: true, tone: 'sky' },
          { name: 'odd / even', value: `${oddCnt} / ${evenCnt}` },
        ],
        legend,
        visual: {
          equationLabel: '奇偶分布统计',
          equationTex: `O = ${oddCnt},\\; E = ${evenCnt}, \\qquad \\text{parity}(a-b) = \\text{parity}(a) \\oplus \\text{parity}(b)`,
          sequence: nums1.map((v, idx) => ({
            value: String(v),
            sub: v % 2 === 1 ? '奇' : '偶',
            tone: (idx === firstOddIdx ? 'emerald' : 'sky') as MathStateTone,
            pointer: idx === firstOddIdx ? '锚点' : undefined,
          })),
          cards: [
            { label: '奇数个数 O', value: String(oddCnt), tone: oddCnt > 0 ? 'emerald' : 'neutral' },
            { label: '偶数个数 E', value: String(evenCnt), tone: evenCnt > 0 ? 'sky' : 'neutral' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '显式构造可行 witness',
        lineKey: 'prove',
        inlay: `nums2=[${witness.join(',')}]`,
        caption: allEven
          ? `数组全为偶数，全部保留自身即得全偶解 \`[${witness.join(', ')}]\`。`
          : `取奇数锚点 $${oddAnchor}$：奇数位保留自身，偶数位减 $${oddAnchor}$（偶 $-$ 奇 $=$ 奇），构造出全奇数组 \`[${witness.join(', ')}]\`。`,
        vars: [
          { name: 'target', value: allEven ? '全偶' : '全奇', changed: true, tone: 'emerald' },
          { name: 'nums2', value: `[${witness.join(', ')}]`, changed: true, tone: 'emerald' },
        ],
        legend,
        badges: [{ label: '目标', value: allEven ? '全偶' : '全奇', tone: 'emerald' }],
        visual: {
          equationLabel: '显式构造验证',
          equationTex: allEven
            ? `\\text{nums}_2[i] = \\text{nums}_1[i] \\;(\\text{全偶})`
            : `\\text{nums}_2[i] = \\begin{cases} x, & x \\text{ 奇} \\\\ x - ${oddAnchor}, & x \\text{ 偶} \\end{cases} \\;(\\text{全奇})`,
          sequence: witness.map((v, idx) => ({
            value: String(v),
            sub: Math.abs(v) % 2 === 1 ? '奇 ✓' : '偶 ✓',
            tone: 'emerald' as MathStateTone,
            pointer: nums1[idx] !== v ? `-${oddAnchor}` : undefined,
          })),
          cards: [
            { label: '构造结果 nums2', value: `[${witness.join(', ')}]`, tone: 'emerald' },
            { label: '奇偶一致性', value: allEven ? '全部为偶' : '全部为奇', tone: 'emerald' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回恒真结论',
        lineKey: 'return',
        inlay: 'return true',
        caption: `所有输入均存在显式奇偶一致构造，直接返回 \`true\`。`,
        vars: [{ name: 'return', value: 'true', tone: 'emerald' }],
        returnValue: 'true',
        legend,
        badges: [{ label: 'return', value: 'true', tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{uniformArray} \\equiv \\texttt{true}`,
          cards: [{ label: '是否可构造', value: 'true', tone: 'emerald' }],
          isReturn: true,
        },
      }),
    ];
  },
};

// ---------------------------------------------------------------------------
// #3876 构造奇偶一致的数组 II
// ---------------------------------------------------------------------------
const spec3876: V2ProblemSpec = {
  id: 3876,
  archetype: '最小值奇偶卡死判据',
  triggerCue:
    '看到「带方向限制 `nums1[i] - nums1[j] >= 1` 的奇偶一致数组构造判定」，优先想到**全局最小值找不到更小减数、奇偶永久卡死 $\\implies$ 可行当且仅当全局最小值为奇数，或数组全为偶数**。',
  summary:
    '由于只能减去严格更小的数，全局最小值 $mn$ 没有任何合法减数（奇偶卡死）；若 $mn$ 为奇则所有更大偶数减去 $mn$ 均得正奇数（全奇可行）；若 $mn$ 为偶则其卡死在偶，若数组还含奇数（最小奇数同样卡死在奇）则无解。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '加上 `nums1[i] - nums1[j] >= 1` 后，为什么 #3875 的恒真结论立刻失效？',
      lead: '例如 `[2, 3]`：元素 `2` 找不到比自己小的元素可减，只能保持偶数 `2`；而 `3` 减去 `2` 得 `1` 仍是奇数，永远无法同奇同偶。',
      bullets: ['每个位置能否翻转奇偶，完全取决于数组中是否存在**严格小于自己**的奇数。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '两个关键位置永久卡死：全局最小值 $mn$ 与最小奇数 $m$',
      lead: '因为元素互异，全局最小值 $mn$ 没有任何更小元素可减，奇偶永久锁死在 $mn \\bmod 2$；同时，最小奇数 $m$ 下方全为偶数，减偶不翻转奇偶，故 $m$ 永久锁死在奇数。',
      bullets: ['若 $mn$ 为偶数且数组中存在奇数，则 $mn$（偶）与最小奇数 $m$（奇）永不同奇偶，必然无解！'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一行判据：$mn$ 为奇数，或全数组为偶数',
      lead: '先扫一遍求最小值 $mn$：若 $mn \\bmod 2 = 1$，所有偶数 $x > mn$ 减去 $mn$ 得正奇数，直接返回 `true`；否则检查数组是否全为偶数（遇奇数返回 `false`，全偶返回 `true`）。',
      formula: '\\text{ans} \\iff \\bigl(\\min(\\text{nums}_1) \\bmod 2 = 1\\bigr) \\;\\lor\\; \\bigl(\\forall x \\in \\text{nums}_1,\\; x \\bmod 2 = 0\\bigr)',
      formulaCaption: '混合情形下等价于「最小奇数严格小于最小偶数」。',
      bullets: ['只需线性扫描，时间 $O(n)$、额外空间 $O(1)$。'],
    },
  ],
  pitfalls: [
    {
      label: '把「存在奇数」错当成「最小值为奇」',
      detail: '如 `[2, 3, 5]` 虽有多个奇数，但最小值 `2` 是偶数且被卡死，答案必须为 `false`。',
    },
    {
      label: '漏判单元素数组',
      detail: '单奇数命中 `mn % 2 == 1` 返回 `true`，单偶数命中全偶返回 `true`，两支天然覆盖。',
    },
  ],
  statement: {
    description: [
      '给你包含互不相同正整数的数组 $\\text{nums}_1$。对每个下标 $i$，可令 $\\text{nums}_2[i] = \\text{nums}_1[i]$ 或 $\\text{nums}_1[i] - \\text{nums}_1[j]$（$j \\neq i$ 且差值 $\\ge 1$）。',
      '返回是否能构造出所有元素奇偶性相同的数组 $\\text{nums}_2$。',
    ],
    examples: [
      { input: 'nums1 = [1, 4, 7]', output: 'true', explanation: '最小值 $1$ 为奇数，令 $4 - 1 = 3$ 得全奇 `[1, 3, 7]`。' },
      { input: 'nums1 = [2, 3]', output: 'false', explanation: '$2$ 卡死在偶，$3$ 卡死在奇，无解。' },
      { input: 'nums1 = [4, 6]', output: 'true', explanation: '全为偶数，保留自身即可。' },
    ],
    constraints: ['$1 \\le \\text{nums}_1.\\text{length} \\le 10^5$', '$1 \\le \\text{nums}_1[i] \\le 10^9$', '所有整数互不相同'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'nums1', label: 'nums1 =', widthClass: 'w-40', placeholder: '1,4,7', maxLength: 60 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 ([1,4,7])', inputs: { nums1: '1,4,7' }, expectedReturn: 'true' },
    { id: 'ex2', label: '示例 2 ([2,3])', inputs: { nums1: '2,3' }, expectedReturn: 'false' },
    { id: 'ex3', label: '示例 3 ([4,6])', inputs: { nums1: '4,6' }, expectedReturn: 'true' },
  ],
  invalidMessage: '请输入 1..12 个互不相同的正整数（1..10^9）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 6, 8, 10],
      lineMap: { entry: 1, findMin: 2, checkMinOdd: 6, scanOdd: 8, returnTrue: 11, returnFalse: 9 },
      code: `func uniformArray(nums1 []int) bool {
    mn := nums1[0]
    for _, x := range nums1 {
        if x < mn { mn = x }
    }
    if mn%2 == 1 { return true }
    for _, x := range nums1 {
        if x%2 == 1 {
            return false
        }
    }
    return true
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 4, 6, 8],
      lineMap: { entry: 2, findMin: 3, checkMinOdd: 4, scanOdd: 6, returnFalse: 7, returnTrue: 8 },
      code: `class Solution:
    def uniformArray(self, nums1: List[int]) -> bool:
        mn = min(nums1)
        if mn % 2 == 1: return True
        for x in nums1:
            if x % 2 == 1:
                return False
        return True`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 6, 8, 10],
      lineMap: { entry: 3, findMin: 4, checkMinOdd: 6, scanOdd: 8, returnFalse: 9, returnTrue: 10 },
      code: `class Solution {
public:
    bool uniformArray(vector<int>& nums1) {
        int mn = *min_element(nums1.begin(), nums1.end());
        if (mn % 2 == 1) return true;
        for (int x : nums1)
            if (x % 2 == 1)
                return false;
        return true;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 5, 7, 9],
      lineMap: { entry: 2, findMin: 3, checkMinOdd: 5, scanOdd: 7, returnFalse: 8, returnTrue: 9 },
      code: `class Solution {
    public boolean uniformArray(int[] nums1) {
        int mn = Integer.MAX_VALUE;
        for (int x : nums1) mn = Math.min(mn, x);
        if (mn % 2 == 1) return true;
        for (int x : nums1)
            if (x % 2 == 1)
                return false;
        return true;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums1 = parseIntArray(inputs.nums1, { minLen: 1, maxLen: 12, minVal: 1, maxVal: 1_000_000_000 });
    if (!nums1 || !isDistinct(nums1)) return [];

    let mnIdx = 0;
    for (let i = 1; i < nums1.length; i++) {
      if (nums1[i] < nums1[mnIdx]) mnIdx = i;
    }
    const mn = nums1[mnIdx];
    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '全局最小值 mn（奇偶卡死）', tone: 'sky' as const },
      { label: '可构造 / 合法', tone: 'emerald' as const },
      { label: '奇偶冲突', tone: 'pink' as const },
    ];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `nums1=[${nums1.join(',')}]`,
        caption: `读入数组 \`[${nums1.join(', ')}]\`。带 $\\text{nums}_1[i] - \\text{nums}_1[j] \\ge 1$ 约束时，先找全局最小值 $mn$。`,
        vars: [{ name: 'nums1', value: `[${nums1.join(', ')}]`, changed: true, tone: 'sky' }],
        legend,
        visual: {
          equationLabel: '核心判据',
          equationTex: `\\text{feasible} \\iff (mn \\bmod 2 = 1) \\lor (\\text{all even})`,
          sequence: nums1.map((v) => ({ value: String(v), sub: v % 2 === 1 ? '奇' : '偶', tone: 'neutral' as MathStateTone })),
          cards: [{ label: '数组长度 n', value: String(nums1.length) }],
        },
      })
    );

    frames.push(
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '锁定全局最小值 mn',
        lineKey: 'findMin',
        inlay: `mn = ${mn} (${mn % 2 === 1 ? '奇' : '偶'})`,
        caption: `找到全局最小值 $mn = ${mn}$（位于下标 $${mnIdx}$），它是${mn % 2 === 1 ? '奇数' : '偶数'}且没有任何更小元素可减，奇偶永久卡死。`,
        vars: [
          { name: 'mn', value: String(mn), changed: true, tone: 'sky' },
          { name: 'mn % 2', value: String(mn % 2), changed: true, tone: mn % 2 === 1 ? 'emerald' : 'sky' },
        ],
        legend,
        badges: [{ label: 'mn', value: `${mn} (${mn % 2 === 1 ? '奇' : '偶'})`, tone: 'sky' }],
        visual: {
          equationLabel: '最小值卡死分析',
          equationTex: `mn = \\min(\\text{nums}_1) = ${mn} \\equiv ${mn % 2} \\pmod 2`,
          sequence: nums1.map((v, i) => ({
            value: String(v),
            sub: v % 2 === 1 ? '奇' : '偶',
            tone: (i === mnIdx ? 'sky' : 'neutral') as MathStateTone,
            pointer: i === mnIdx ? 'mn' : undefined,
          })),
          cards: [
            { label: '全局最小值 mn', value: String(mn), tone: 'sky' },
            { label: 'mn 奇偶性', value: mn % 2 === 1 ? '奇数（可作全奇锚点）' : '偶数（只能走全偶）', tone: mn % 2 === 1 ? 'emerald' : 'sky' },
          ],
        },
      })
    );

    if (mn % 2 === 1) {
      const witness = nums1.map((v) => (v % 2 === 1 ? v : v - mn));
      frames.push(
        makeMathFrame({
          stage: 'RETURN',
          stageLabel: '最小值为奇：构造全奇',
          lineKey: 'checkMinOdd',
          inlay: 'return true',
          caption: `$mn = ${mn}$ 为奇数，所有偶数 $x > ${mn}$ 减去 ${mn} 均为正奇数（构造 \`[${witness.join(', ')}]\`），直接返回 \`true\`。`,
          vars: [
            { name: 'mn', value: String(mn), tone: 'emerald' },
            { name: 'witness', value: `[${witness.join(', ')}]`, tone: 'emerald' },
          ],
          returnValue: 'true',
          legend,
          badges: [{ label: 'return', value: 'true', tone: 'emerald' }],
          visual: {
            equationLabel: '全奇构造可行',
            equationTex: `mn = ${mn} \\text{ 为奇} \\implies \\text{nums}_2 = [${witness.join(', ')}] \\implies \\texttt{true}`,
            sequence: witness.map((v, idx) => ({
              value: String(v),
              sub: nums1[idx] === v ? '保留奇' : `-${mn}→奇`,
              tone: 'emerald' as MathStateTone,
            })),
            cards: [{ label: '结果', value: 'true', tone: 'emerald' }],
            isReturn: true,
          },
        })
      );
      return frames;
    }

    const conflictIdx = nums1.findIndex((v) => v % 2 === 1);
    if (conflictIdx !== -1) {
      const oddVal = nums1[conflictIdx];
      frames.push(
        makeMathFrame({
          stage: 'PHASE2',
          stageLabel: '检测到冲突奇数',
          lineKey: 'scanOdd',
          inlay: `found odd ${oddVal}`,
          caption: `$mn = ${mn}$ 卡死在偶数，但下标 $${conflictIdx}$ 存在奇数 $${oddVal}$（最小奇数同样卡死在奇数），无法使全体奇偶一致！`,
          vars: [
            { name: 'mn', value: `${mn} (偶)`, tone: 'sky' },
            { name: 'oddVal', value: `${oddVal} (奇)`, changed: true, tone: 'pink' },
          ],
          legend,
          badges: [{ label: '冲突', value: `${mn}(偶) vs ${oddVal}(奇)`, tone: 'pink' }],
          visual: {
            equationLabel: '双位置卡死矛盾',
            equationTex: `mn = ${mn} \\text{ (卡死在偶)} \\;\\land\\; x = ${oddVal} \\text{ (卡死在奇)} \\implies \\text{矛盾}`,
            sequence: nums1.map((v, i) => ({
              value: String(v),
              sub: v % 2 === 1 ? '奇 ✗' : '偶',
              tone: (i === conflictIdx ? 'pink' : i === mnIdx ? 'sky' : 'neutral') as MathStateTone,
              pointer: i === conflictIdx ? '冲突' : i === mnIdx ? 'mn' : undefined,
            })),
            cards: [
              { label: '偶卡死位', value: String(mn), tone: 'sky' },
              { label: '奇冲突位', value: String(oddVal), tone: 'pink' },
            ],
          },
        })
      );
      frames.push(
        makeMathFrame({
          stage: 'RETURN',
          stageLabel: '返回不可行',
          lineKey: 'returnFalse',
          inlay: 'return false',
          caption: `存在无法消除的奇偶冲突，返回 \`false\`。`,
          vars: [{ name: 'return', value: 'false', tone: 'pink' }],
          returnValue: 'false',
          legend,
          badges: [{ label: 'return', value: 'false', tone: 'pink' }],
          visual: {
            equationLabel: '最终输出',
            equationTex: `\\text{uniformArray} = \\texttt{false}`,
            cards: [{ label: '是否可构造', value: 'false', tone: 'pink' }],
            isReturn: true,
          },
        })
      );
      return frames;
    }

    frames.push(
      makeMathFrame({
        stage: 'PHASE2',
        stageLabel: '校验全部为偶数',
        lineKey: 'scanOdd',
        inlay: 'all even = true',
        caption: `遍历全部元素未发现奇数，整个数组天然全偶，全部保留自身即得合法解。`,
        vars: [{ name: 'allEven', value: 'true', changed: true, tone: 'emerald' }],
        legend,
        visual: {
          equationLabel: '全偶校验通过',
          equationTex: `\\forall x \\in \\text{nums}_1,\\; x \\equiv 0 \\pmod 2`,
          sequence: nums1.map((v) => ({ value: String(v), sub: '偶 ✓', tone: 'emerald' as MathStateTone })),
          cards: [{ label: '奇偶状态', value: '全偶通过', tone: 'emerald' }],
        },
      })
    );
    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回可行',
        lineKey: 'returnTrue',
        inlay: 'return true',
        caption: `全偶数组原样保留即为合法构造，返回 \`true\`。`,
        vars: [{ name: 'return', value: 'true', tone: 'emerald' }],
        returnValue: 'true',
        legend,
        badges: [{ label: 'return', value: 'true', tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{uniformArray} = \\texttt{true}`,
          cards: [{ label: '是否可构造', value: 'true', tone: 'emerald' }],
          isReturn: true,
        },
      })
    );
    return frames;
  },
};
// Verify Go/C++/Java exact lineMaps for #3876:
// Go: 1:func, 2:mn, 6:if mn%2, 8:if x%2, 9:return false, 12:return true
spec3876.codeSpecs[0].lineMap = { entry: 1, findMin: 2, checkMinOdd: 6, scanOdd: 8, returnFalse: 9, returnTrue: 12 };
spec3876.codeSpecs[0].breakpoints = [2, 6, 8, 12];
// C++: 3:bool, 4:int mn, 5:if mn%2, 7:if x%2, 8:return false, 9:return true
spec3876.codeSpecs[2].lineMap = { entry: 3, findMin: 4, checkMinOdd: 5, scanOdd: 7, returnFalse: 8, returnTrue: 9 };
spec3876.codeSpecs[2].breakpoints = [4, 5, 7, 9];
// Java: 2:public, 3:int mn, 5:if mn%2, 7:if x%2, 8:return false, 9:return true
spec3876.codeSpecs[3].lineMap = { entry: 2, findMin: 3, checkMinOdd: 5, scanOdd: 7, returnFalse: 8, returnTrue: 9 };
spec3876.codeSpecs[3].breakpoints = [3, 5, 7, 9];

// ---------------------------------------------------------------------------
// #3894 交通信号灯的颜色
// ---------------------------------------------------------------------------
const spec3894: V2ProblemSpec = {
  id: 3894,
  archetype: '互斥数轴分段判定',
  triggerCue:
    '看到「单整数 `timer` 按单点与左开右闭区间映射为信号灯状态字符串」，优先想到**将约束域 $[0, 1000]$ 严格划分为 $5$ 个互斥整数区间，按条件分支 $O(1)$ 精确判定**。',
  summary:
    '有效规则 $\\{0\\} \\to \\text{"Green"}$、$\\{30\\} \\to \\text{"Orange"}$、$[31, 90] \\to \\text{"Red"}$ 两两互斥，其余空隙 $[1, 29]$ 与 $[91, 1000]$ 统一归入 `"Invalid"`，至多 $3$ 次整数比较即得答案。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '凭生活直觉把 $[0, 29]$ 写成绿灯为什么会踩坑？',
      lead: '现实中绿灯会持续倒计时，但本题严格限定仅单点 `timer == 0` 才是 `"Green"`，区间 $[1, 29]$ 全为 `"Invalid"`。',
      bullets: ['先在数轴上列出全部闭区间切分，再写条件分支可以彻底消除开闭端点错误。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '在 $[0, 1000]$ 上精确划出 $5$ 个两两不相交整数段',
      lead: '将左开右闭 `30 < timer <= 90` 翻译成整数闭区间 $[31, 90]$，与单点 $[0, 0]$、$[30, 30]$ 以及两个无效空隙 $[1, 29]$、$[91, 1000]$ 完美拼满整个定义域。',
      bullets: ['尤其留意端点 `30` 属于 `"Orange"`、`31` 才进入 `"Red"`、`90` 仍属 `"Red"`、`91` 变为 `"Invalid"`。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '按互斥条件分支一次命中，拼写严格对齐首字母大写',
      lead: '依次判定 `timer == 0`、`timer == 30`、`timer > 30 && timer <= 90`，否则返回 `"Invalid"`，全程最多 $3$ 次比较。',
      formula: 'f(t) = \\begin{cases} \\texttt{"Green"}, & t = 0 \\\\ \\texttt{"Orange"}, & t = 30 \\\\ \\texttt{"Red"}, & 30 < t \\le 90 \\\\ \\texttt{"Invalid"}, & \\text{otherwise} \\end{cases}',
      formulaCaption: '三条有效规则彼此不相交，分支顺序任意但不重不漏。',
      bullets: ['注意橙灯拼写为 `"Orange"` 而非 `"Yellow"`。'],
    },
  ],
  pitfalls: [
    {
      label: '把 `[1, 29]` 误判为 `"Green"`',
      detail: '只有 `timer == 0` 返回 `"Green"`，$1 \\le \\text{timer} \\le 29$ 必须返回 `"Invalid"`。',
    },
    {
      label: '把 `"Orange"` 误拼为 `"Yellow"` 或漏判 `30` 开闭',
      detail: '红灯条件为严格 `timer > 30 && timer <= 90`，`30` 必须落入 `"Orange"`。',
    },
  ],
  statement: {
    description: [
      '给你交通信号灯剩余时间整数 $\\text{timer}$：`timer == 0` 为 `"Green"`，`timer == 30` 为 `"Orange"`，`30 < timer <= 90` 为 `"Red"`，其余返回 `"Invalid"`。',
    ],
    examples: [
      { input: 'timer = 60', output: '"Red"', explanation: '满足 $30 < 60 \\le 90$，返回 `"Red"`。' },
      { input: 'timer = 5', output: '"Invalid"', explanation: '落在空隙 $[1, 29]$，返回 `"Invalid"`。' },
    ],
    constraints: ['$0 \\le \\text{timer} \\le 1000$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'timer', label: 'timer =', widthClass: 'w-24', placeholder: '60', maxLength: 5 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (60 -> Red)', inputs: { timer: '60' }, expectedReturn: '"Red"' },
    { id: 'ex2', label: '示例 2 (5 -> Invalid)', inputs: { timer: '5' }, expectedReturn: '"Invalid"' },
    { id: 'edge30', label: '端点 (30 -> Orange)', inputs: { timer: '30' }, expectedReturn: '"Orange"' },
  ],
  invalidMessage: '请输入满足 0 <= timer <= 1000 的整数 timer。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 4, 6, 9],
      lineMap: { entry: 1, checkGreen: 2, checkOrange: 4, checkRed: 6, fallback: 9 },
      code: `func trafficSignal(timer int) string {
    if timer == 0 {
        return "Green"
    } else if timer == 30 {
        return "Orange"
    } else if timer > 30 && timer <= 90 {
        return "Red"
    }
    return "Invalid"
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 5, 7, 9],
      lineMap: { entry: 2, checkGreen: 3, checkOrange: 5, checkRed: 7, fallback: 9 },
      code: `class Solution:
    def trafficSignal(self, timer: int) -> str:
        if timer == 0:
            return "Green"
        if timer == 30:
            return "Orange"
        if 30 < timer <= 90:
            return "Red"
        return "Invalid"`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 6, 8, 10],
      lineMap: { entry: 3, checkGreen: 4, checkOrange: 6, checkRed: 8, fallback: 10 },
      code: `class Solution {
public:
    string trafficSignal(int timer) {
        if (timer == 0)
            return "Green";
        if (timer == 30)
            return "Orange";
        if (timer > 30 && timer <= 90)
            return "Red";
        return "Invalid";
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 5, 7, 9],
      lineMap: { entry: 2, checkGreen: 3, checkOrange: 5, checkRed: 7, fallback: 9 },
      code: `class Solution {
    public String trafficSignal(int timer) {
        if (timer == 0)
            return "Green";
        if (timer == 30)
            return "Orange";
        if (timer > 30 && timer <= 90)
            return "Red";
        return "Invalid";
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const timer = parseStrictInt(inputs.timer, 0, 1000);
    if (timer === null) return [];

    const segDefs = [
      { label: '[0]', color: 'Green', hit: timer === 0 },
      { label: '[1,29]', color: 'Invalid', hit: timer >= 1 && timer <= 29 },
      { label: '[30]', color: 'Orange', hit: timer === 30 },
      { label: '[31,90]', color: 'Red', hit: timer > 30 && timer <= 90 },
      { label: '[91,1000]', color: 'Invalid', hit: timer > 90 },
    ];

    const ans =
      timer === 0
        ? 'Green'
        : timer === 30
          ? 'Orange'
          : timer > 30 && timer <= 90
            ? 'Red'
            : 'Invalid';
    const isValid = ans !== 'Invalid';

    const buildSegs = (revealHit: boolean) =>
      segDefs.map((s) => ({
        value: s.label,
        sub: s.color,
        tone: (revealHit && s.hit ? (s.color === 'Invalid' ? 'pink' : 'emerald') : 'neutral') as MathStateTone,
        pointer: revealHit && s.hit ? `t=${timer}` : undefined,
      }));

    const legend = [
      { label: '命中有效信号灯', tone: 'emerald' as const },
      { label: '落入无效空隙', tone: 'pink' as const },
    ];

    const frames: V2TraceFrame[] = [
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `timer = ${timer}`,
        caption: `读入剩余秒数 $\\text{timer} = ${timer}$，在 $[0, 1000]$ 的 $5$ 个互斥整数段上顺序判定。`,
        vars: [{ name: 'timer', value: String(timer), changed: true, tone: 'sky' }],
        legend,
        visual: {
          equationLabel: '数轴五段划分',
          equationTex: `\\{0\\} \\cup [1,29] \\cup \\{30\\} \\cup [31,90] \\cup [91,1000] = [0, 1000]`,
          sequence: buildSegs(false),
          cards: [{ label: '输入 timer', value: String(timer), tone: 'sky' }],
        },
      }),
    ];

    if (timer === 0) {
      frames.push(
        makeMathFrame({
          stage: 'RETURN',
          stageLabel: '命中 Green',
          lineKey: 'checkGreen',
          inlay: 'timer == 0 -> "Green"',
          caption: `$\\text{timer} = 0$ 精确命中单点绿灯规则，返回 \`"Green"\`。`,
          vars: [{ name: 'ans', value: '"Green"', tone: 'emerald' }],
          returnValue: '"Green"',
          legend,
          badges: [{ label: 'return', value: '"Green"', tone: 'emerald' }],
          visual: {
            equationLabel: '最终判定',
            equationTex: `\\text{timer} = 0 \\implies \\texttt{"Green"}`,
            sequence: buildSegs(true),
            cards: [{ label: '信号灯状态', value: 'Green', tone: 'emerald' }],
            isReturn: true,
          },
        })
      );
      return frames;
    }

    frames.push(
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '检查 timer == 0',
        lineKey: 'checkGreen',
        inlay: `${timer} != 0`,
        caption: `$\\text{timer} = ${timer} \\neq 0$，不是绿灯，继续检验橙灯单点 $30$。`,
        vars: [{ name: 'timer', value: String(timer), tone: 'sky' }],
        legend,
        visual: {
          equationLabel: '分支 1 未命中',
          equationTex: `${timer} \\neq 0 \\quad (\\text{非 Green})`,
          sequence: buildSegs(false),
          cards: [{ label: '检查 timer == 0', value: 'false', tone: 'pink' }],
        },
      })
    );

    if (timer === 30) {
      frames.push(
        makeMathFrame({
          stage: 'RETURN',
          stageLabel: '命中 Orange',
          lineKey: 'checkOrange',
          inlay: 'timer == 30 -> "Orange"',
          caption: `$\\text{timer} = 30$ 精确命中单点橙灯规则，返回 \`"Orange"\`。`,
          vars: [{ name: 'ans', value: '"Orange"', tone: 'emerald' }],
          returnValue: '"Orange"',
          legend,
          badges: [{ label: 'return', value: '"Orange"', tone: 'emerald' }],
          visual: {
            equationLabel: '最终判定',
            equationTex: `\\text{timer} = 30 \\implies \\texttt{"Orange"}`,
            sequence: buildSegs(true),
            cards: [{ label: '信号灯状态', value: 'Orange', tone: 'emerald' }],
            isReturn: true,
          },
        })
      );
      return frames;
    }

    frames.push(
      makeMathFrame({
        stage: 'PHASE2',
        stageLabel: '检查 timer == 30',
        lineKey: 'checkOrange',
        inlay: `${timer} != 30`,
        caption: `$\\text{timer} = ${timer} \\neq 30$，不是橙灯，继续检验红灯区间 $(30, 90]$。`,
        vars: [{ name: 'timer', value: String(timer), tone: 'sky' }],
        legend,
        visual: {
          equationLabel: '分支 2 未命中',
          equationTex: `${timer} \\neq 30 \\quad (\\text{非 Orange})`,
          sequence: buildSegs(false),
          cards: [{ label: '检查 timer == 30', value: 'false', tone: 'pink' }],
        },
      })
    );

    if (timer > 30 && timer <= 90) {
      frames.push(
        makeMathFrame({
          stage: 'RETURN',
          stageLabel: '命中 Red',
          lineKey: 'checkRed',
          inlay: '30 < timer <= 90 -> "Red"',
          caption: `$30 < ${timer} \\le 90$ 命中红灯闭区间 $[31, 90]$，返回 \`"Red"\`。`,
          vars: [{ name: 'ans', value: '"Red"', tone: 'emerald' }],
          returnValue: '"Red"',
          legend,
          badges: [{ label: 'return', value: '"Red"', tone: 'emerald' }],
          visual: {
            equationLabel: '最终判定',
            equationTex: `30 < ${timer} \\le 90 \\implies \\texttt{"Red"}`,
            sequence: buildSegs(true),
            cards: [{ label: '信号灯状态', value: 'Red', tone: 'emerald' }],
            isReturn: true,
          },
        })
      );
      return frames;
    }

    frames.push(
      makeMathFrame({
        stage: 'ITER',
        stageLabel: '检查红灯区间失败',
        lineKey: 'checkRed',
        inlay: `${timer} not in (30, 90]`,
        caption: `$\\text{timer} = ${timer}$ 不在区间 $(30, 90]$ 内，落入无效空隙 ${timer < 30 ? '$[1, 29]$' : '$[91, 1000]$'}。`,
        vars: [{ name: 'inRed', value: 'false', changed: true, tone: 'pink' }],
        legend,
        visual: {
          equationLabel: '分支 3 未命中',
          equationTex: `${timer} \\notin (30, 90]`,
          sequence: buildSegs(true),
          cards: [{ label: '红灯区间判定', value: 'false', tone: 'pink' }],
        },
      })
    );

    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '兜底返回 Invalid',
        lineKey: 'fallback',
        inlay: 'return "Invalid"',
        caption: `三条有效规则均未命中，返回 \`"Invalid"\`。`,
        vars: [{ name: 'ans', value: '"Invalid"', tone: isValid ? 'emerald' : 'pink' }],
        returnValue: formatQuote(ans),
        legend,
        badges: [{ label: 'return', value: formatQuote(ans), tone: 'pink' }],
        visual: {
          equationLabel: '最终判定',
          equationTex: `\\text{trafficSignal}(${timer}) = \\texttt{"Invalid"}`,
          sequence: buildSegs(true),
          cards: [{ label: '信号灯状态', value: 'Invalid', tone: 'pink' }],
          isReturn: true,
        },
      })
    );
    return frames;
  },
};

export const batch8Part4Specs: Record<number, V2ProblemSpec> = {
  3870: spec3870,
  3871: spec3871,
  3875: spec3875,
  3876: spec3876,
  3894: spec3894,
};
