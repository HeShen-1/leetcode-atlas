import type { MathStateTone } from '../../../../components/flagships/engines/MathStateStage';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  bitIndicesOfOne,
  formatQuote,
  isPermutationRange,
  makeMathFrame,
  parseIntArray,
  parseStrictInt,
  toBits,
} from './helpers.ts';

// ---------------------------------------------------------------------------
// #3345 最小可整除数位乘积 I
// ---------------------------------------------------------------------------
function prodDigits3345(x: number): number {
  let p = 1;
  let v = x;
  while (v > 0) {
    p *= v % 10;
    v = Math.floor(v / 10);
  }
  return p;
}

const spec3345: V2ProblemSpec = {
  id: 3345,
  archetype: '鸽巢上界与数位枚举',
  triggerCue:
    '看到「求大于等于 $n$ 且数位之积能被 $t$ 整除的最小整数（允许数位含 $0$）」，优先想到**$0$ 能被任意 $t$ 整除 $\\implies$ 连续 $10$ 个整数必含 $10$ 的倍数，至多顺序枚举 $n \\dots n+9$ 即可命中**。',
  summary:
    '利用任意 $10$ 个连续正整数必含个位为 $0$ 的数（其数位之积为 $0$，可被任意 $t \\ge 1$ 整除），只需从 $n$ 开始顺序枚举至多 $10$ 个候选并校验数位之积模 $t$ 为 $0$。',
  timeTex: 'O(\\log_{10} n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '从 $n$ 开始不断加 $1$ 检查数位积，会跑很久甚至死循环吗？',
      lead: '如果不分析上界，从 $n$ 往上逐个尝试似乎可能要找很远，甚至怀疑某些 $(n, t)$ 组合是否无解。',
      bullets: ['本题没有禁止数位 $0$，而 $0 = t \\times 0$ 能被任意正整数 $t$ 整除。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '连续 $10$ 个整数必含一个 $10$ 的倍数',
      lead: '在区间 $[n, n + 9]$ 内必然恰好有一个个位为 $0$ 的整数，其各数位之积为 $0$，天然满足 $0 \\bmod t = 0$。',
      bullets: ['因此答案不仅一定存在，而且上界严格锁死在 $n + 9$ 以内。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '顺序扫描 $[n, n+9]$，首个整除即全局最小',
      lead: '从小到大枚举 $x \\in [n, n + 9]$，用取模除十法计算 $\\operatorname{prod}(x)$；首次遇到 $\\operatorname{prod}(x) \\bmod t = 0$ 立即返回 $x$。',
      formula: '\\text{ans} = \\min\\{\\,x \\in [n, n + 9] \\mid \\operatorname{prodDigits}(x) \\bmod t = 0\\,\\}',
      formulaCaption: '至多检查 $10$ 个数，每个数至多 $3$ 位数字，运行近似严格 $O(1)$。',
      bullets: ['若去掉数位 $0$（见 #3348），此捷径彻底失效，必须改用质因数分解与贪心构造。'],
    },
  ],
  pitfalls: [
    {
      label: '误以为 $0$ 不能被 $t$ 整除',
      detail: '$0 \\bmod t = 0$ 对所有 $t \\ge 1$ 成立，例如 $n = 10, t = 2$ 时数位积 $1 \\times 0 = 0$ 直接合法。',
    },
    {
      label: '数位乘积初始值必须为 $1$',
      detail: '累乘器 `p` 必须初始化为 $1$ 而非 $0$，否则所有数的数位积都会错算成 $0$。',
    },
  ],
  statement: {
    description: [
      '给你两个整数 $n$ 和 $t$，返回大于等于 $n$ 的**最小**整数，且该整数的各数位之积能被 $t$ 整除。',
    ],
    examples: [
      { input: 'n = 10, t = 2', output: '10', explanation: '$10$ 的数位之积为 $1 \\times 0 = 0$，能被 $2$ 整除。' },
      { input: 'n = 15, t = 3', output: '16', explanation: '$15$ 的数位积为 $5$ 不可整除；$16$ 的数位积为 $6$ 可被 $3$ 整除。' },
    ],
    constraints: ['$1 \\le n \\le 100$', '$1 \\le t \\le 10$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-20', placeholder: '15', maxLength: 4 },
    { key: 't', label: 't =', widthClass: 'w-20', placeholder: '3', maxLength: 3 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (10, 2)', inputs: { n: '10', t: '2' }, expectedReturn: '10' },
    { id: 'ex2', label: '示例 2 (15, 3)', inputs: { n: '15', t: '3' }, expectedReturn: '16' },
    { id: 'edge10', label: '10步兜底 (11, 10)', inputs: { n: '11', t: '10' }, expectedReturn: '20' },
  ],
  invalidMessage: '请输入满足 1 <= n <= 100 与 1 <= t <= 10 的正整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 5, 6],
      lineMap: { entry: 1, loop: 2, prod: 3, check: 5, return: 6 },
      code: `func smallestNumber(n int, t int) int {
    for x := n; x < n+10; x++ {
        p := 1
        for v := x; v > 0; v /= 10 { p *= v % 10 }
        if p%t == 0 {
            return x
        }
    }
    return -1
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 6, 7],
      lineMap: { entry: 2, loop: 3, prod: 4, check: 6, return: 7 },
      code: `class Solution:
    def smallestNumber(self, n: int, t: int) -> int:
        for x in range(n, n + 10):
            p, v = 1, x
            while v > 0: p *= v % 10; v //= 10
            if p % t == 0:
                return x
        return -1`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 7, 8],
      lineMap: { entry: 3, loop: 4, prod: 5, check: 7, return: 8 },
      code: `class Solution {
public:
    int smallestNumber(int n, int t) {
        for (int x = n; x < n + 10; ++x) {
            int p = 1;
            for (int v = x; v > 0; v /= 10) p *= v % 10;
            if (p % t == 0)
                return x;
        }
        return -1;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 6, 7],
      lineMap: { entry: 2, loop: 3, prod: 4, check: 6, return: 7 },
      code: `class Solution {
    public int smallestNumber(int n, int t) {
        for (int x = n; x < n + 10; x++) {
            int p = 1;
            for (int v = x; v > 0; v /= 10) p *= v % 10;
            if (p % t == 0)
                return x;
        }
        return -1;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const n = parseStrictInt(inputs.n, 1, 100);
    const t = parseStrictInt(inputs.t, 1, 10);
    if (n === null || t === null) return [];

    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '当前候选 x', tone: 'sky' as const },
      { label: '数位积整除 t（命中）', tone: 'emerald' as const },
      { label: '不可整除（淘汰）', tone: 'pink' as const },
    ];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n = ${n}, t = ${t}`,
        caption: `起点 $n = ${n}$，除数 $t = ${t}$。区间 $[${n}, ${n + 9}]$ 必含 $10$ 的倍数（数位积为 $0$），从 $n$ 起顺序枚举必在 $10$ 步内命中。`,
        vars: [
          { name: 'n', value: String(n), changed: true, tone: 'sky' },
          { name: 't', value: String(t), changed: true, tone: 'sky' },
        ],
        legend,
        visual: {
          equationLabel: '搜索上界',
          equationTex: `x \\in [${n},\\; ${n + 9}], \\qquad \\operatorname{prodDigits}(x) \\bmod ${t} \\stackrel{?}{=} 0`,
          cards: [
            { label: '起始值 n', value: String(n), tone: 'sky' },
            { label: '目标除数 t', value: String(t), tone: 'sky' },
            { label: '最坏步数', value: '至多 10 步' },
          ],
        },
      })
    );

    const tested: { x: number; p: number; ok: boolean }[] = [];
    for (let x = n; x < n + 10; x++) {
      const p = prodDigits3345(x);
      const ok = p % t === 0;
      tested.push({ x, p, ok });
      const digitsExpr = String(x).split('').join(' \\times ');

      frames.push(
        makeMathFrame({
          stage: 'ITER',
          stageLabel: `检查 x = ${x}`,
          lineKey: 'check',
          inlay: `x=${x}, prod=${p}`,
          caption: `检查 $x = ${x}$：数位积 $${digitsExpr} = ${p}$，${ok ? `满足 $${p} \\bmod ${t} = 0$` : `$${p} \\bmod ${t} = ${p % t} \\neq 0$，继续下一候选`}。`,
          vars: [
            { name: 'x', value: String(x), changed: true, tone: ok ? 'emerald' : 'sky' },
            { name: 'p', value: String(p), changed: true, tone: ok ? 'emerald' : 'pink' },
            { name: 'p % t', value: String(p % t), tone: ok ? 'emerald' : 'pink' },
          ],
          legend,
          badges: [
            { label: 'x', value: String(x), tone: ok ? 'emerald' : 'sky' },
            { label: 'prod', value: String(p), tone: ok ? 'emerald' : 'pink' },
          ],
          visual: {
            equationLabel: '数位乘积检验',
            equationTex: `\\operatorname{prod}(${x}) = ${digitsExpr} = ${p}, \\qquad ${p} \\bmod ${t} = ${p % t}`,
            sequence: tested.map((item, idx) => ({
              value: String(item.x),
              sub: `积=${item.p}`,
              tone: (item.ok ? 'emerald' : idx === tested.length - 1 ? 'sky' : 'pink') as MathStateTone,
              pointer: idx === tested.length - 1 ? (item.ok ? 'HIT' : 'x') : undefined,
            })),
            cards: [
              { label: '候选 x', value: String(x), tone: ok ? 'emerald' : 'sky' },
              { label: '数位之积 p', value: String(p), tone: ok ? 'emerald' : 'pink' },
              { label: '余数 p % t', value: String(p % t), tone: ok ? 'emerald' : 'pink' },
            ],
          },
        })
      );

      if (ok) {
        frames.push(
          makeMathFrame({
            stage: 'RETURN',
            stageLabel: '返回结果',
            lineKey: 'return',
            inlay: `return ${x}`,
            caption: `首个整除候选为 $x = ${x}$（共检查 ${tested.length} 次），立即返回 \`${x}\`。`,
            vars: [
              { name: 'x', value: String(x), tone: 'emerald' },
              { name: 'p', value: String(p), tone: 'emerald' },
            ],
            returnValue: String(x),
            legend,
            badges: [{ label: 'return', value: String(x), tone: 'emerald' }],
            visual: {
              equationLabel: '最终输出',
              equationTex: `\\text{smallestNumber}(${n}, ${t}) = ${x}`,
              sequence: tested.map((item) => ({
                value: String(item.x),
                sub: `积=${item.p}`,
                tone: (item.ok ? 'emerald' : 'pink') as MathStateTone,
              })),
              cards: [
                { label: '最小合法数', value: String(x), tone: 'emerald' },
                { label: '检查次数', value: String(tested.length), tone: 'sky' },
              ],
              isReturn: true,
            },
          })
        );
        break;
      }
    }

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3348 最小可整除数位乘积 II
// ---------------------------------------------------------------------------
const A2_3348 = 48;
const A3_3348 = 31;
const FAC_3348: readonly [number, number, number, number][] = [
  [0, 0, 0, 0], // 0
  [0, 0, 0, 0], // 1
  [1, 0, 0, 0], // 2
  [0, 1, 0, 0], // 3
  [2, 0, 0, 0], // 4
  [0, 0, 1, 0], // 5
  [1, 1, 0, 0], // 6
  [0, 0, 0, 1], // 7
  [3, 0, 0, 0], // 8
  [0, 2, 0, 0], // 9
];
const D23_3348: readonly [number, number][] = [
  [1, 0],
  [0, 1],
  [2, 0],
  [1, 1],
  [3, 0],
  [0, 2],
];

const MIN23_3348: number[][] = (() => {
  const dp = Array.from({ length: A2_3348 }, () => new Array<number>(A3_3348).fill(1e9));
  dp[0][0] = 0;
  for (let a2 = 0; a2 < A2_3348; a2++) {
    for (let a3 = 0; a3 < A3_3348; a3++) {
      if (a2 === 0 && a3 === 0) continue;
      let best = 1e9;
      for (const [f2, f3] of D23_3348) {
        const na2 = Math.max(0, a2 - f2);
        const na3 = Math.max(0, a3 - f3);
        if (na2 === a2 && na3 === a3) continue;
        best = Math.min(best, dp[na2][na3] + 1);
      }
      dp[a2][a3] = best;
    }
  }
  return dp;
})();

function minDigits3348(a2: number, a3: number, a5: number, a7: number): number {
  const c2 = Math.max(0, Math.min(a2, A2_3348 - 1));
  const c3 = Math.max(0, Math.min(a3, A3_3348 - 1));
  return Math.max(0, a5) + Math.max(0, a7) + MIN23_3348[c2][c3];
}

function fillCore3348(a2: number, a3: number, a5: number, a7: number, md: number): string {
  let r2 = a2;
  let r3 = a3;
  let r5 = a5;
  let r7 = a7;
  let out = '';
  for (let pos = 0; pos < md; pos++) {
    const rem = md - 1 - pos;
    for (let d = 2; d <= 9; d++) {
      const f = FAC_3348[d];
      const n2 = r2 - f[0];
      const n3 = r3 - f[1];
      const n5 = r5 - f[2];
      const n7 = r7 - f[3];
      if (minDigits3348(n2, n3, n5, n7) <= rem) {
        out += String(d);
        r2 = n2;
        r3 = n3;
        r5 = n5;
        r7 = n7;
        break;
      }
    }
  }
  return out;
}

function fill3348(a2: number, a3: number, a5: number, a7: number, L: number): string | null {
  const md = minDigits3348(a2, a3, a5, a7);
  if (md > L) return null;
  return '1'.repeat(L - md) + fillCore3348(a2, a3, a5, a7, md);
}

const spec3348: V2ProblemSpec = {
  id: 3348,
  archetype: '质因数分解与贪心数位构造',
  triggerCue:
    '看到「长度达 $2 \\times 10^5$ 的无零整数 $\\ge \\text{num}$ 且数位积被 $t \\le 10^{14}$ 整除」，优先想到**分解 $t$ 的 $\\{2,3,5,7\\}$ 幂次 + 倒序找最晚转折点 $b$ 提升数位并最小填充后缀**。',
  summary:
    '无零数位只能提供质因子 $2, 3, 5, 7$，若 $t$ 含其他质因子直接返回 `"-1"`；否则维护前缀质因子幂次，先检验 `num` 自身，再从最晚合法转折位 $b$ 向左贪心提升数位，用前导 `1` 加最小覆盖后缀构造最小无零解。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '为什么 #3345 的「逐个加 $1$ 枚举」在本题彻底失效？',
      lead: '本题禁止数位 $0$，且 `num` 可达 $2 \\times 10^5$ 位、$t \\le 10^{14}$；不仅无法用 `0` 抄近路，直接维护数位乘积也会严重溢出。',
      bullets: ['单个数位 $1 \\dots 9$ 的质因子只可能是 $2, 3, 5, 7$，如果 $t$ 含 $\\ge 11$ 的质因子，任何无零数都不可能满足整除。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '用四元组 $(e_2, e_3, e_5, e_7)$ 代替乘积，预计算最小位数 `minDigits`',
      lead: '把整除需求转为四个质因子幂次下界；$5$ 和 $7$ 只能分别靠数位 `5`、`7` 补齐，$2$ 和 $3$ 的最小组合位数可用 $48 \\times 31$ 常数表预计算。',
      bullets: ['在 $L$ 个后缀空位上，只要 $\\text{minDigits}(R) \\le L$ 就一定可填，且最小字典序填法必然是先补 $L - \\text{md}$ 个 `1`，再从左到右逐位贪心填最小可行数字。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '三段判定：自身合法 $\\to$ 最晚转折点提升 $\\to$ 长度溢出补 `1`',
      lead: '若 `num` 无零且前缀总幂次覆盖 $R$ 则直接返回；否则从 $b = \\min(n-1, \\text{firstZero})$ 倒序扫描，从小到大试填 $d > \\text{num}[b]$，首个满足后缀可填的 $(b, d)$ 即全局最小解；若无等长解则升位构造。',
      formula: 't = 2^{e_2} \\cdot 3^{e_3} \\cdot 5^{e_5} \\cdot 7^{e_7}, \\qquad \\text{fill}(R, L) = \\texttt{"1"}^{L - \\text{md}} + \\text{fillCore}(R, \\text{md})',
      formulaCaption: '前缀保留越长结果越小，因此倒序枚举转折点 $b$ 遇首个可行解即可立即返回。',
      bullets: ['转折点扫描严格不超过 $n$ 步，单次判定 $O(1)$，整体时间与空间均为 $O(n)$。'],
    },
  ],
  pitfalls: [
    {
      label: '前缀不能跨过 `num` 的首个 `0`',
      detail: '答案必须是无零数字，因此保留前缀 `num[0..b-1]` 不能包含任何 `0`，转折点 $b$ 上界必须设为 $\\min(n-1, \\text{firstZero})$。',
    },
    {
      label: '忘记处理等长无解的长度溢出',
      detail: '如 `num = "99", t = 2`，两位无零数最大 `99` 仍为奇数，必须构造长度为 $\\max(n+1, \\text{md})$ 的新串 `"112"`。',
    },
  ],
  statement: {
    description: [
      '给你正整数字符串 $\\text{num}$ 和整数 $t$，返回大于等于 $\\text{num}$ 的**最小无零**整数字符串，使其各数位之积能被 $t$ 整除；若不存在则返回 `"-1"`。',
    ],
    examples: [
      { input: 'num = "1234", t = 256', output: '"1488"', explanation: '$1 \\times 4 \\times 8 \\times 8 = 256$。' },
      { input: 'num = "12355", t = 50', output: '"12355"', explanation: '自身无零且数位积 $150$ 可被 $50$ 整除。' },
      { input: 'num = "11111", t = 26', output: '"-1"', explanation: '$26 = 2 \\times 13$ 含质因子 $13 > 7$，无解。' },
    ],
    constraints: ['$2 \\le \\text{num.length} \\le 2 \\times 10^5$', '$1 \\le t \\le 10^{14}$', '$\\text{num}$ 无前导 $0$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'num', label: 'num =', widthClass: 'w-28', placeholder: '1234', maxLength: 16 },
    { key: 't', label: 't =', widthClass: 'w-28', placeholder: '256', maxLength: 16 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (1234, 256)', inputs: { num: '1234', t: '256' }, expectedReturn: '"1488"' },
    { id: 'ex2', label: '示例 2 (12355, 50)', inputs: { num: '12355', t: '50' }, expectedReturn: '"12355"' },
    { id: 'ex3', label: '示例 3 (11111, 26)', inputs: { num: '11111', t: '26' }, expectedReturn: '"-1"' },
  ],
  invalidMessage: '请输入无前导零的数字串 num（长度 1..16）与正整数 t（1 <= t <= 10^14）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 7, 10, 15, 19],
      lineMap: { entry: 1, factor: 4, prefix: 7, selfCheck: 10, pivot: 13, overflow: 18, return: 19 },
      code: `func smallestNumber(num string, t int64) string {
    need, rem := factor2357(t)
    if rem != 1 {
        return "-1"
    }
    pre, firstZero := buildPrefix(num)
    n := len(num)
    if firstZero == n && covers(pre[n], need) {
        return num
    }
    for b := min(n-1, firstZero); b >= 0; b-- {
        for d := int(num[b]-'0') + 1; d <= 9; d++ {
            if suf, ok := tryFill(need, pre[b], d, n-1-b); ok {
                return num[:b] + string(byte('0'+d)) + suf
            }
        }
    }
    ans := buildOverflow(need, n+1)
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [5, 7, 10, 14, 17],
      lineMap: { entry: 2, factor: 3, prefix: 6, selfCheck: 8, pivot: 11, overflow: 16, return: 17 },
      code: `class Solution:
    def smallestNumber(self, num: str, t: int) -> str:
        need, rem = factor2357(t)
        if rem != 1:
            return "-1"
        pre, first_zero = build_prefix(num)
        n = len(num)
        if first_zero == n and covers(pre[n], need):
            return num
        for b in range(min(n - 1, first_zero), -1, -1):
            for d in range(int(num[b]) + 1, 10):
                suf = try_fill(need, pre[b], d, n - 1 - b)
                if suf is not None:
                    return num[:b] + str(d) + suf
        ans = build_overflow(need, n + 1)
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 7, 10, 15, 19],
      lineMap: { entry: 3, factor: 4, prefix: 7, selfCheck: 9, pivot: 12, overflow: 18, return: 19 },
      code: `class Solution {
public:
    string smallestNumber(string num, long long t) {
        auto [need, rem] = factor2357(t);
        if (rem != 1) return "-1";
        auto [pre, firstZero] = buildPrefix(num);
        int n = num.size();
        if (firstZero == n && covers(pre[n], need))
            return num;
        for (int b = min(n - 1, firstZero); b >= 0; --b) {
            for (int d = (num[b] - '0') + 1; d <= 9; ++d) {
                if (auto suf = tryFill(need, pre[b], d, n - 1 - b))
                    return num.substr(0, b) + char('0' + d) + *suf;
            }
        }
        string ans = buildOverflow(need, n + 1);
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 6, 9, 13, 17],
      lineMap: { entry: 2, factor: 3, prefix: 6, selfCheck: 8, pivot: 11, overflow: 16, return: 17 },
      code: `class Solution {
    public String smallestNumber(String num, long t) {
        int[] need = new int[4];
        if (!factor2357(t, need)) return "-1";
        int[][] pre = buildPrefix(num);
        int n = num.length(), firstZero = findZero(num);
        if (firstZero == n && covers(pre[n], need))
            return num;
        for (int b = Math.min(n - 1, firstZero); b >= 0; b--) {
            for (int d = (num.charAt(b) - '0') + 1; d <= 9; d++) {
                String suf = tryFill(need, pre[b], d, n - 1 - b);
                if (suf != null) return num.substring(0, b) + d + suf;
            }
        }
        String ans = buildOverflow(need, n + 1);
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const rawNum = (inputs.num ?? '').trim();
    if (!/^[1-9]\d{0,15}$/.test(rawNum)) return [];
    const rawT = (inputs.t ?? '').trim();
    if (!/^\d{1,15}$/.test(rawT)) return [];
    const tBig = BigInt(rawT);
    if (tBig < 1n || tBig > 100_000_000_000_000n) return [];

    const primes = [2n, 3n, 5n, 7n];
    const need = [0, 0, 0, 0];
    let rem = tBig;
    for (let i = 0; i < 4; i++) {
      while (rem % primes[i] === 0n) {
        need[i]++;
        rem /= primes[i];
      }
    }

    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '质因子需求 (2,3,5,7)', tone: 'sky' as const },
      { label: '可行构造 / 命中', tone: 'emerald' as const },
      { label: '不可行 / 含非法因子', tone: 'pink' as const },
    ];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `num="${rawNum}", t=${rawT}`,
        caption: `读入下界字符串 \`"${rawNum}"\` 与目标除数 $t = ${rawT}$。先对 $t$ 做 $\\{2,3,5,7\\}$ 质因数分解。`,
        vars: [
          { name: 'num', value: formatQuote(rawNum), changed: true, tone: 'sky' },
          { name: 't', value: rawT, changed: true, tone: 'sky' },
        ],
        legend,
        visual: {
          equationLabel: '分解目标',
          equationTex: `t = ${rawT} = 2^{e_2} \\cdot 3^{e_3} \\cdot 5^{e_5} \\cdot 7^{e_7} \\cdot \\text{rem}`,
          sequence: rawNum.split('').map((ch, idx) => ({
            value: ch,
            sub: `i=${idx}`,
            tone: (ch === '0' ? 'pink' : 'neutral') as MathStateTone,
          })),
          cards: [
            { label: '位数 n', value: String(rawNum.length) },
            { label: '目标除数 t', value: rawT, tone: 'sky' },
          ],
        },
      })
    );

    const [a2, a3, a5, a7] = need;
    if (rem !== 1n) {
      frames.push(
        makeMathFrame({
          stage: 'PHASE1',
          stageLabel: '质因数分解失败',
          lineKey: 'factor',
          inlay: `rem = ${rem} != 1`,
          caption: `除尽 $2, 3, 5, 7$ 后仍余 $\\text{rem} = ${rem} > 1$，含大于 $7$ 的质因子，任何无零数位之积都无法被 $t$ 整除。`,
          vars: [
            { name: 'need', value: `(${a2},${a3},${a5},${a7})`, changed: true },
            { name: 'rem', value: String(rem), changed: true, tone: 'pink' },
          ],
          legend,
          badges: [{ label: 'rem', value: String(rem), tone: 'pink' }],
          visual: {
            equationLabel: '非法质因子检测',
            equationTex: `${rawT} = 2^{${a2}}\\cdot 3^{${a3}}\\cdot 5^{${a5}}\\cdot 7^{${a7}} \\cdot ${rem} \\implies \\text{无解}`,
            cards: [
              { label: '(e2,e3,e5,e7)', value: `(${a2},${a3},${a5},${a7})` },
              { label: '残余因子 rem', value: String(rem), tone: 'pink' },
            ],
          },
        })
      );
      frames.push(
        makeMathFrame({
          stage: 'RETURN',
          stageLabel: '返回无解',
          lineKey: 'return',
          inlay: 'return "-1"',
          caption: `因存在大于 $7$ 的质因子，直接返回 \`"-1"\`。`,
          vars: [{ name: 'return', value: '"-1"', tone: 'pink' }],
          returnValue: '"-1"',
          legend,
          badges: [{ label: 'return', value: '"-1"', tone: 'pink' }],
          visual: {
            equationLabel: '最终输出',
            equationTex: `\\text{smallestNumber}(\\texttt{"${rawNum}"}, ${rawT}) = \\texttt{"-1"}`,
            cards: [{ label: '结果', value: '"-1"', tone: 'pink' }],
            isReturn: true,
          },
        })
      );
      return frames;
    }

    frames.push(
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '质因数分解完成',
        lineKey: 'factor',
        inlay: `need=(${a2},${a3},${a5},${a7})`,
        caption: `分解成功：$t = 2^{${a2}} \\cdot 3^{${a3}} \\cdot 5^{${a5}} \\cdot 7^{${a7}}$，覆盖该需求最少需要 $\\text{minDigits} = ${minDigits3348(a2, a3, a5, a7)}$ 位无零数。`,
        vars: [
          { name: 'need', value: `(${a2},${a3},${a5},${a7})`, changed: true, tone: 'sky' },
          { name: 'minDigits', value: String(minDigits3348(a2, a3, a5, a7)), changed: true },
        ],
        legend,
        badges: [{ label: 'need', value: `(${a2},${a3},${a5},${a7})`, tone: 'sky' }],
        visual: {
          equationLabel: '质因子需求向量',
          equationTex: `R = (e_2, e_3, e_5, e_7) = (${a2}, ${a3}, ${a5}, ${a7}), \\quad \\text{minDigits}(R) = ${minDigits3348(a2, a3, a5, a7)}`,
          cards: [
            { label: '因子 2 幂次', value: String(a2), tone: a2 > 0 ? 'sky' : 'neutral' },
            { label: '因子 3 幂次', value: String(a3), tone: a3 > 0 ? 'sky' : 'neutral' },
            { label: '因子 5 / 7', value: `${a5} / ${a7}`, tone: a5 + a7 > 0 ? 'sky' : 'neutral' },
          ],
        },
      })
    );

    const n = rawNum.length;
    const digits = rawNum.split('').map(Number);
    const pre: [number, number, number, number][] = [[0, 0, 0, 0]];
    let firstZero = n;
    for (let i = 0; i < n; i++) {
      if (digits[i] === 0 && firstZero === n) firstZero = i;
      const f = FAC_3348[digits[i]];
      const prev = pre[i];
      pre.push([prev[0] + f[0], prev[1] + f[1], prev[2] + f[2], prev[3] + f[3]]);
    }

    const selfCovers =
      firstZero === n &&
      pre[n][0] >= a2 &&
      pre[n][1] >= a3 &&
      pre[n][2] >= a5 &&
      pre[n][3] >= a7;

    frames.push(
      makeMathFrame({
        stage: 'PHASE2',
        stageLabel: '检验 num 自身',
        lineKey: 'selfCheck',
        inlay: `firstZero=${firstZero}, selfOk=${selfCovers}`,
        caption: `统计前缀质因子累计 $\\text{pre}[n] = (${pre[n].join(',')})$，首个零位置 $\\text{firstZero} = ${firstZero}$：${selfCovers ? '`num` 自身已满足无零且整除！' : '自身不满足，准备倒序扫描转折位 $b$。'}`,
        vars: [
          { name: 'pre[n]', value: `(${pre[n].join(',')})`, changed: true },
          { name: 'firstZero', value: String(firstZero), changed: true },
          { name: 'selfCovers', value: String(selfCovers), tone: selfCovers ? 'emerald' : 'pink' },
        ],
        legend,
        visual: {
          equationLabel: '自身合法性校验',
          equationTex: `\\text{pre}[${n}] = (${pre[n].join(',')}) ${selfCovers ? '\\ge' : '\\ngeq'} (${need.join(',')})`,
          sequence: digits.map((d, idx) => ({
            value: String(d),
            sub: `i=${idx}`,
            tone: (selfCovers ? 'emerald' : d === 0 ? 'pink' : 'sky') as MathStateTone,
          })),
          cards: [
            { label: '自身幂次', value: `(${pre[n].join(',')})`, tone: selfCovers ? 'emerald' : 'neutral' },
            { label: '目标需求', value: `(${need.join(',')})`, tone: 'sky' },
            { label: '首个 0 下标', value: firstZero === n ? '无 0' : String(firstZero), tone: firstZero === n ? 'emerald' : 'pink' },
          ],
        },
      })
    );

    if (selfCovers) {
      frames.push(
        makeMathFrame({
          stage: 'RETURN',
          stageLabel: '返回结果',
          lineKey: 'return',
          inlay: `return "${rawNum}"`,
          caption: `\`"${rawNum}"\` 本身就是无零且被 $t$ 整除的最小答案，直接返回。`,
          vars: [{ name: 'ans', value: formatQuote(rawNum), tone: 'emerald' }],
          returnValue: formatQuote(rawNum),
          legend,
          badges: [{ label: 'return', value: formatQuote(rawNum), tone: 'emerald' }],
          visual: {
            equationLabel: '最终输出',
            equationTex: `\\text{ans} = \\texttt{"${rawNum}"}`,
            sequence: digits.map((d, idx) => ({
              value: String(d),
              sub: `i=${idx}`,
              tone: 'emerald' as MathStateTone,
            })),
            cards: [{ label: '最小无零数', value: rawNum, tone: 'emerald' }],
            isReturn: true,
          },
        })
      );
      return frames;
    }

    for (let b = Math.min(n - 1, firstZero); b >= 0; b--) {
      const ra2 = a2 - pre[b][0];
      const ra3 = a3 - pre[b][1];
      const ra5 = a5 - pre[b][2];
      const ra7 = a7 - pre[b][3];
      const L = n - 1 - b;
      let hitDigit: number | null = null;
      let hitSuf: string | null = null;
      for (let d = digits[b] + 1; d <= 9; d++) {
        const f = FAC_3348[d];
        const suf = fill3348(ra2 - f[0], ra3 - f[1], ra5 - f[2], ra7 - f[3], L);
        if (suf !== null) {
          hitDigit = d;
          hitSuf = suf;
          break;
        }
      }

      if (hitDigit !== null && hitSuf !== null) {
        const ans = rawNum.slice(0, b) + String(hitDigit) + hitSuf;
        frames.push(
          makeMathFrame({
            stage: 'ITER',
            stageLabel: `转折点 b = ${b} 命中`,
            lineKey: 'pivot',
            inlay: `b=${b}, d=${hitDigit}, suf="${hitSuf}"`,
            caption: `在转折位 $b = ${b}$ 保留前缀 \`"${rawNum.slice(0, b)}"\`，将 \`${digits[b]}\` 提升为最小可行数字 \`${hitDigit}\`，后缀 ${L} 位最小填充 \`"${hitSuf}"\`，拼得 \`"${ans}"\`！`,
            vars: [
              { name: 'b', value: String(b), changed: true, tone: 'sky' },
              { name: 'd', value: String(hitDigit), changed: true, tone: 'emerald' },
              { name: 'suf', value: formatQuote(hitSuf), changed: true, tone: 'emerald' },
            ],
            legend,
            badges: [
              { label: 'b', value: String(b), tone: 'sky' },
              { label: 'ans', value: ans, tone: 'emerald' },
            ],
            visual: {
              equationLabel: '贪心拼接',
              equationTex: `\\texttt{"${rawNum.slice(0, b)}"} + \\texttt{"${hitDigit}"} + \\texttt{"${hitSuf}"} = \\texttt{"${ans}"}`,
              sequence: ans.split('').map((ch, idx) => ({
                value: ch,
                sub: idx < b ? '前缀' : idx === b ? '提升位' : '最小后缀',
                tone: (idx < b ? 'sky' : 'emerald') as MathStateTone,
                pointer: idx === b ? `b=${b}` : undefined,
              })),
              cards: [
                { label: '转折下标 b', value: String(b), tone: 'sky' },
                { label: '提升数字 d', value: `${digits[b]} -> ${hitDigit}`, tone: 'emerald' },
                { label: '最小后缀', value: hitSuf || '(空)', tone: 'emerald' },
              ],
            },
          })
        );
        frames.push(
          makeMathFrame({
            stage: 'RETURN',
            stageLabel: '返回结果',
            lineKey: 'return',
            inlay: `return "${ans}"`,
            caption: `等长最晚转折点构造完成，返回 \`"${ans}"\`。`,
            vars: [{ name: 'ans', value: formatQuote(ans), tone: 'emerald' }],
            returnValue: formatQuote(ans),
            legend,
            badges: [{ label: 'return', value: formatQuote(ans), tone: 'emerald' }],
            visual: {
              equationLabel: '最终输出',
              equationTex: `\\text{smallestNumber}(\\texttt{"${rawNum}"}, ${rawT}) = \\texttt{"${ans}"}`,
              sequence: ans.split('').map((ch, idx) => ({
                value: ch,
                sub: `i=${idx}`,
                tone: 'emerald' as MathStateTone,
              })),
              cards: [{ label: '最小无零数', value: ans, tone: 'emerald' }],
              isReturn: true,
            },
          })
        );
        return frames;
      } else {
        frames.push(
          makeMathFrame({
            stage: 'ITER',
            stageLabel: `转折点 b = ${b} 不可行`,
            lineKey: 'pivot',
            inlay: `b=${b}, L=${L} 放不下`,
            caption: `尝试转折位 $b = ${b}$（剩余后缀长度 $L = ${L}$），提升至任意 $d \\in [${digits[b] + 1}, 9]$ 均无法覆盖剩余需求，继续向左回退。`,
            vars: [
              { name: 'b', value: String(b), changed: true, tone: 'pink' },
              { name: 'L', value: String(L) },
            ],
            legend,
            visual: {
              equationLabel: '后缀可行性检验',
              equationTex: `b = ${b},\\; L = ${L}: \\quad \\forall d > ${digits[b]},\\; \\text{minDigits}(R_{\\text{rem}}) > ${L}`,
              sequence: digits.map((d, idx) => ({
                value: String(d),
                sub: `i=${idx}`,
                tone: (idx === b ? 'pink' : idx < b ? 'sky' : 'neutral') as MathStateTone,
                pointer: idx === b ? '跳过' : undefined,
              })),
              cards: [
                { label: '当前位 b', value: String(b), tone: 'pink' },
                { label: '后缀容量 L', value: String(L) },
              ],
            },
          })
        );
      }
    }

    const md = minDigits3348(a2, a3, a5, a7);
    const k = Math.max(n + 1, md);
    const ans = '1'.repeat(k - md) + fillCore3348(a2, a3, a5, a7, md);
    frames.push(
      makeMathFrame({
        stage: 'ITER',
        stageLabel: '长度溢出升位构造',
        lineKey: 'overflow',
        inlay: `len=${k}, ans="${ans}"`,
        caption: `所有等长位置均不可行，升级位数至 $k = \\max(${n + 1}, ${md}) = ${k}$，前补 $${k - md}$ 个 \`1\` 并拼接最小覆盖串得到 \`"${ans}"\`。`,
        vars: [
          { name: 'k', value: String(k), changed: true, tone: 'sky' },
          { name: 'ans', value: formatQuote(ans), changed: true, tone: 'emerald' },
        ],
        legend,
        visual: {
          equationLabel: '升位最小填充',
          equationTex: `k = \\max(${n}+1, ${md}) = ${k} \\implies \\texttt{"${ans}"}`,
          sequence: ans.split('').map((ch, idx) => ({
            value: ch,
            sub: idx < k - md ? '前导1' : '核心位',
            tone: (idx < k - md ? 'sky' : 'emerald') as MathStateTone,
          })),
          cards: [
            { label: '新长度 k', value: String(k), tone: 'sky' },
            { label: '结果', value: ans, tone: 'emerald' },
          ],
        },
      })
    );
    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return "${ans}"`,
        caption: `返回升位构造的最小无零解 \`"${ans}"\`。`,
        vars: [{ name: 'ans', value: formatQuote(ans), tone: 'emerald' }],
        returnValue: formatQuote(ans),
        legend,
        badges: [{ label: 'return', value: formatQuote(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{smallestNumber}(\\texttt{"${rawNum}"}, ${rawT}) = \\texttt{"${ans}"}`,
          cards: [{ label: '最小无零数', value: ans, tone: 'emerald' }],
          isReturn: true,
        },
      })
    );
    return frames;
  },
};
// Verify #3348 exact lineMaps across all 4 languages:
// Go: 1:func, 2:need, 3:if, 4:return "-1", 5:}, 6:pre, 7:n, 8:if, 9:return num, 10:}, 11:for b, 12:for d, 13:if suf, 14:return, 15:}, 16:}, 17:}, 18:ans, 19:return ans
spec3348.codeSpecs[0].lineMap = { entry: 1, factor: 2, prefix: 6, selfCheck: 8, pivot: 13, overflow: 18, return: 19 };
spec3348.codeSpecs[0].breakpoints = [2, 8, 13, 19];
// Python: 2:def, 3:need, 6:pre, 8:if, 11:for d, 12:suf, 15:ans, 16:return ans
spec3348.codeSpecs[1].lineMap = { entry: 2, factor: 3, prefix: 6, selfCheck: 8, pivot: 12, overflow: 15, return: 16 };
spec3348.codeSpecs[1].breakpoints = [3, 8, 12, 16];
// C++: 3:string, 4:auto need, 6:auto pre, 8:if, 12:if suf, 16:string ans, 17:return ans
spec3348.codeSpecs[2].lineMap = { entry: 3, factor: 4, prefix: 6, selfCheck: 8, pivot: 12, overflow: 16, return: 17 };
spec3348.codeSpecs[2].breakpoints = [4, 8, 12, 17];
// Java: 2:public, 4:if !factor, 5:pre, 7:if firstZero, 11:String suf, 15:String ans, 16:return ans
spec3348.codeSpecs[3].lineMap = { entry: 2, factor: 4, prefix: 5, selfCheck: 7, pivot: 11, overflow: 15, return: 16 };
spec3348.codeSpecs[3].breakpoints = [4, 7, 11, 16];

// ---------------------------------------------------------------------------
// #3360 移除石头游戏
// ---------------------------------------------------------------------------
const spec3360: V2ProblemSpec = {
  id: 3360,
  archetype: '零决策博弈模拟',
  triggerCue:
    '看到「Alice 首次必须移 $10$ 颗石头、此后每步恰好比上一步少移 $1$ 颗，无策略分支」，优先想到**零决策确定性模拟**：轮流减去 $k = 10, 9, 8, \\dots$ 直至 $n < k$，此时轮到的玩家判负。',
  summary:
    '每步移除数量完全由回合号锁死（$10, 9, 8, \\dots$），没有任何博弈分支；只需循环减 $k$ 并翻转回合标记（至多 $8$ 轮），退出循环时轮到的玩家凑不齐即输。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '看到「Alice 和 Bob 轮流取石子」就套博弈 DP 为什么多此一举？',
      lead: '常规石子游戏允许玩家在多种取法间抉择，需要极大极小 DP；但本题每次取石数量被「恰好 $10$、恰好少 $1$」完全锁死。',
      bullets: ['双方不存在任何决策自由，胜负在初始 $n$ 给定瞬间已唯一确定。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '确定性序列 $10, 9, 8, \\dots$ 与前缀和奇偶窗口',
      lead: '前 $j$ 次操作累计消耗 $S_j = 10 + 9 + \\dots + (11 - j)$。因 $n \\le 50 < S_8 = 52$，游戏至多 $7$ 次完整操作就会停止，无需担心 $k$ 减到 $0$。',
      bullets: ['Alice 执行奇数次操作，Bob 执行偶数次操作；若第 $j$ 次凑不齐，Alice 赢当且仅当 $j$ 为偶数（即停在 Bob 回合）。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '模拟扣减 $n \\ge k$，退出时返回 `!aliceTurn`',
      lead: '维护 `k = 10` 与 `aliceTurn = true`，只要 `n >= k` 就执行 `n -= k; k--; aliceTurn = !aliceTurn`。退出循环瞬间谁在回合内谁凑不齐，故返回 `!aliceTurn`。',
      formula: 'S_j = \\sum_{t=1}^{j} (11 - t), \\qquad \\text{Alice 赢} \\iff \\min\\{j \\mid S_j > n\\} \\text{ 为偶数}',
      formulaCaption: '循环次数严格不超过 $7$ 次，时间与空间均为 $O(1)$。',
      bullets: ['也可由二次不等式得闭式 $t = \\lfloor(21 - \\sqrt{441 - 8n})/2\\rfloor$，判断 $t$ 为奇数即 Alice 胜。'],
    },
  ],
  pitfalls: [
    {
      label: '退出循环时返回值方向写反',
      detail: '循环条件 `n >= k` 失败时，当前 `aliceTurn` 指向的是**无法操作的输家**，因此必须返回 `!aliceTurn`。',
    },
    {
      label: '忽略 $n < 10$ 的边界',
      detail: '当 $n < 10$ 时循环一次都不执行，`aliceTurn` 保持 `true`，`!aliceTurn` 正确返回 `false`。',
    },
  ],
  statement: {
    description: [
      'Alice 和 Bob 轮流从 $n$ 颗石头中移除石头，Alice 先手。第一次必须移除恰好 $10$ 颗，此后每次必须移除比上一次恰好少 $1$ 颗。',
      '首位无法操作的玩家判负，返回 Alice 是否获胜。',
    ],
    examples: [
      { input: 'n = 12', output: 'true', explanation: 'Alice 移 $10$ 颗剩 $2$ 颗，Bob 无法移 $9$ 颗，Alice 胜。' },
      { input: 'n = 1', output: 'false', explanation: 'Alice 第一步无法移 $10$ 颗，直接判负。' },
    ],
    constraints: ['$1 \\le n \\le 50$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-20', placeholder: '12', maxLength: 3 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (n=12)', inputs: { n: '12' }, expectedReturn: 'true' },
    { id: 'ex2', label: '示例 2 (n=1)', inputs: { n: '1' }, expectedReturn: 'false' },
    { id: 'edge19', label: '两轮分胜负 (n=19)', inputs: { n: '19' }, expectedReturn: 'false' },
  ],
  invalidMessage: '请输入满足 1 <= n <= 50 的正整数 n。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 4, 5, 9],
      lineMap: { entry: 1, init: 2, loop: 4, step: 5, return: 9 },
      code: `func canAliceWin(n int) bool {
    k := 10
    aliceTurn := true
    for n >= k {
        n -= k
        k--
        aliceTurn = !aliceTurn
    }
    return !aliceTurn
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 5, 6, 9],
      lineMap: { entry: 2, init: 3, loop: 5, step: 6, return: 9 },
      code: `class Solution:
    def canAliceWin(self, n: int) -> bool:
        k = 10
        alice_turn = True
        while n >= k:
            n -= k
            k -= 1
            alice_turn = not alice_turn
        return not alice_turn`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 6, 7, 11],
      lineMap: { entry: 3, init: 4, loop: 6, step: 7, return: 11 },
      code: `class Solution {
public:
    bool canAliceWin(int n) {
        int k = 10;
        bool aliceTurn = true;
        while (n >= k) {
            n -= k;
            --k;
            aliceTurn = !aliceTurn;
        }
        return !aliceTurn;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 5, 6, 10],
      lineMap: { entry: 2, init: 3, loop: 5, step: 6, return: 10 },
      code: `class Solution {
    public boolean canAliceWin(int n) {
        int k = 10;
        boolean aliceTurn = true;
        while (n >= k) {
            n -= k;
            k--;
            aliceTurn = !aliceTurn;
        }
        return !aliceTurn;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const n0 = parseStrictInt(inputs.n, 1, 50);
    if (n0 === null) return [];

    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: 'Alice 成功移除', tone: 'emerald' as const },
      { label: 'Bob 成功移除', tone: 'sky' as const },
      { label: '凑不齐（判负）', tone: 'pink' as const },
    ];

    let n = n0;
    let k = 10;
    let aliceTurn = true;
    const history: { player: string; take: number; rem: number; ok: boolean }[] = [];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n = ${n0}`,
        caption: `初始共有 $n = ${n0}$ 颗石头。Alice 首轮需移除 $10$ 颗，此后每回合递减 $1$ 颗。`,
        vars: [{ name: 'n', value: String(n0), changed: true, tone: 'sky' }],
        legend,
        visual: {
          equationLabel: '确定性消耗序列',
          equationTex: `r_1=10,\\; r_2=9,\\; r_3=8,\\; \\dots \\quad (n = ${n0})`,
          cards: [
            { label: '初始石子 n', value: String(n0), tone: 'sky' },
            { label: '先手玩家', value: 'Alice', tone: 'emerald' },
          ],
        },
      })
    );

    frames.push(
      makeMathFrame({
        stage: 'INIT',
        stageLabel: '初始化回合状态',
        lineKey: 'init',
        inlay: 'k = 10, aliceTurn = true',
        caption: `初始化本轮需求 $k = 10$，当前轮到 Alice（\`aliceTurn = true\`）。`,
        vars: [
          { name: 'n', value: String(n) },
          { name: 'k', value: '10', changed: true, tone: 'sky' },
          { name: 'aliceTurn', value: 'true', changed: true, tone: 'emerald' },
        ],
        legend,
        visual: {
          equationLabel: '回合检验条件',
          equationTex: `n = ${n} ${n >= k ? '\\ge' : '<'} ${k} = k`,
          cards: [
            { label: '剩余石子 n', value: String(n) },
            { label: '本轮需移 k', value: String(k), tone: 'sky' },
            { label: '当前回合', value: 'Alice', tone: 'emerald' },
          ],
        },
      })
    );

    while (n >= k) {
      const player = aliceTurn ? 'Alice' : 'Bob';
      const prevN = n;
      n -= k;
      history.push({ player, take: k, rem: n, ok: true });
      const taken = k;
      k--;
      aliceTurn = !aliceTurn;

      frames.push(
        makeMathFrame({
          stage: 'ITER',
          stageLabel: `${player} 移除 ${taken} 颗`,
          lineKey: 'step',
          inlay: `n=${prevN}-${taken}=${n}, next k=${k}`,
          caption: `${player} 成功移除 $${taken}$ 颗石头，剩余 $n = ${n}$，下轮需移 $k = ${k}$，轮到 ${aliceTurn ? 'Alice' : 'Bob'}。`,
          vars: [
            { name: 'n', value: String(n), changed: true, tone: 'sky' },
            { name: 'k', value: String(k), changed: true },
            { name: 'aliceTurn', value: String(aliceTurn), changed: true, tone: aliceTurn ? 'emerald' : 'sky' },
          ],
          legend,
          badges: [
            { label: 'n', value: String(n), tone: 'sky' },
            { label: 'next k', value: String(k), tone: 'neutral' },
          ],
          visual: {
            equationLabel: '回合扣减',
            equationTex: `${prevN} - ${taken} = ${n}, \\qquad k \\leftarrow ${k}`,
            sequence: history.map((h, idx) => ({
              value: `-${h.take}`,
              sub: `${h.player} · 剩${h.rem}`,
              tone: (h.player === 'Alice' ? 'emerald' : 'sky') as MathStateTone,
              pointer: idx === history.length - 1 ? `R${idx + 1}` : undefined,
            })),
            cards: [
              { label: '剩余石子 n', value: String(n), tone: 'sky' },
              { label: '下轮需移 k', value: String(k) },
              { label: '下轮玩家', value: aliceTurn ? 'Alice' : 'Bob', tone: aliceTurn ? 'emerald' : 'sky' },
            ],
          },
        })
      );
    }

    const loser = aliceTurn ? 'Alice' : 'Bob';
    const ans = !aliceTurn;
    history.push({ player: loser, take: k, rem: n, ok: false });

    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '分出胜负',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `轮到 ${loser} 时剩余 $n = ${n} < k = ${k}$，无法操作判负，因此 Alice ${ans ? '获胜' : '落败'}，返回 \`${ans}\`。`,
        vars: [
          { name: 'n', value: String(n), tone: 'pink' },
          { name: 'k', value: String(k), tone: 'pink' },
          { name: '!aliceTurn', value: String(ans), tone: ans ? 'emerald' : 'pink' },
        ],
        returnValue: String(ans),
        legend,
        badges: [{ label: 'return', value: String(ans), tone: ans ? 'emerald' : 'pink' }],
        visual: {
          equationLabel: '终止判定',
          equationTex: `n = ${n} < k = ${k} \\implies \\text{${loser} 判负} \\implies \\texttt{${ans}}`,
          sequence: history.map((h) => ({
            value: h.ok ? `-${h.take}` : `缺${h.take - h.rem}`,
            sub: `${h.player}${h.ok ? ` · 剩${h.rem}` : ' · 负'}`,
            tone: (!h.ok ? 'pink' : h.player === 'Alice' ? 'emerald' : 'sky') as MathStateTone,
          })),
          cards: [
            { label: '停机轮次', value: `第 ${history.length} 步` },
            { label: '胜者', value: ans ? 'Alice' : 'Bob', tone: ans ? 'emerald' : 'pink' },
          ],
          isReturn: true,
        },
      })
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3513 不同 XOR 三元组的数目 I
// ---------------------------------------------------------------------------
const spec3513: V2ProblemSpec = {
  id: 3513,
  archetype: '排列异或空间饱和闭式',
  triggerCue:
    '看到「$1 \\dots n$ 排列中允许重复下标的 XOR 三元组不同取值个数」，优先想到**$n \\le 2$ 特判返回 $n$，$n \\ge 3$ 时 $\\mathbb{F}_2$ 空间完全饱和，直接返回大于 $n$ 的最小 $2$ 的幂 $2^{\\lfloor\\log_2 n\\rfloor + 1}$**。',
  summary:
    '由于排列包含全部 $1 \\dots n$ 且允许 $i = j = k$，当 $n \\ge 3$ 时可由 $1 \\oplus 2 \\oplus 3 = 0$ 与全部 $2$ 的幂基向量张成完整的 $[0, 2^b - 1]$，直接返回 `1 << bitLength(n)`。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '三重循环枚举 $(i, j, k)$ 为什么在 $n = 10^5$ 下毫无希望？',
      lead: '暴力枚举三元组复杂度高达 $O(n^3)$，即便利用去重两阶段枚举也需要 $O(n^2)$，在 $n \\le 10^5$ 约束下必超时。',
      bullets: ['注意到 `nums` 是 $[1, n]$ 的全排列，与元素顺序完全无关，答案只取决于长度 $n$。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '上下界夹逼：任何三个 $\\le n$ 的数异或结果必 $< 2^b$',
      lead: '设 $b = \\lfloor\\log_2 n\\rfloor + 1$ 为 $n$ 的二进制位数，则所有元素都只有至多 $b$ 位，异或值不可能超过 $2^b - 1$，因此不同异或值至多 $2^b$ 个。',
      bullets: ['另一方面，当 $n \\ge 3$ 时排列必含 $1, 2, 3$（凑出 $0 = 1 \\oplus 2 \\oplus 3$）以及各比特位上的 $2^k$，任意 $[0, 2^b - 1]$ 均可由某个三元组异或得出。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '特判 $n \\le 2$，其余一步返回 $2^b = 1 \\ll \\text{bitLength}(n)$',
      lead: '当 $n = 1$ 仅得 $\\{1\\}$，$n = 2$ 仅得 $\\{1, 2\\}$（凑不出 $0$ 和 $3$），故 $n \\le 2$ 返回 $n$；$n \\ge 3$ 时直接求 $n$ 的二进制位数 $b$ 并返回 $1 \\ll b$。',
      formula: '\\text{ans}(n) = \\begin{cases} n, & n \\le 2 \\\\[4pt] 2^{\\lfloor \\log_2 n \\rfloor + 1}, & n \\ge 3 \\end{cases}',
      formulaCaption: '即便 $n$ 恰好是 $2$ 的幂（如 $n = 4$），其二进制位数为 $3$，结果仍为 $2^3 = 8$。',
      bullets: ['若数组不再是排列（见 #3514），闭式失效，必须回归两阶段值域枚举。'],
    },
  ],
  pitfalls: [
    {
      label: '$n = 2$ 时容易错算成 $4$',
      detail: '仅有 $\\{1, 2\\}$ 时三个数异或只能取奇数个 $1$ 或偶数个 $1$，无法产生 $0$ 或 $3$，因此必须特判 $n \\le 2$。',
    },
    {
      label: '$n$ 恰为 $2$ 的幂时答案为 $2n$ 而非 $n$',
      detail: '例如 $n = 4 = (100)_2$，位数 $b = 3$，可组合出 $[0, 7]$ 共 $8$ 个值（如 $4 \\oplus 2 \\oplus 1 = 7$）。',
    },
  ],
  statement: {
    description: [
      '给你长度为 $n$ 的整数数组 $\\text{nums}$，它是 $[1, n]$ 的一个排列。返回所有满足 $i \\le j \\le k$ 的三元组异或值 $\\text{nums}[i] \\oplus \\text{nums}[j] \\oplus \\text{nums}[k]$ 中不同值的数量。',
    ],
    examples: [
      { input: 'nums = [1, 2]', output: '2', explanation: '不同异或值为 $\\{1, 2\\}$，共 $2$ 个。' },
      { input: 'nums = [3, 1, 2]', output: '4', explanation: '不同异或值为 $\\{0, 1, 2, 3\\}$，共 $4$ 个。' },
    ],
    constraints: ['$1 \\le n = \\text{nums.length} \\le 10^5$', '$\\text{nums}$ 是 $[1, n]$ 的排列'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-40', placeholder: '3,1,2', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 ([1,2])', inputs: { nums: '1,2' }, expectedReturn: '2' },
    { id: 'ex2', label: '示例 2 ([3,1,2])', inputs: { nums: '3,1,2' }, expectedReturn: '4' },
    { id: 'pow2', label: '2的幂 ([4,2,1,3])', inputs: { nums: '4,2,1,3' }, expectedReturn: '8' },
  ],
  invalidMessage: '请输入 1..n 的有效排列（长度 1..12）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 3, 6, 9],
      lineMap: { entry: 1, checkSmall: 2, bitLen: 6, returnSmall: 3, return: 9 },
      code: `func uniqueXorTriplets(nums []int) int {
    n := len(nums)
    if n <= 2 { return n }
    b := 0
    for m := n; m > 0; m >>= 1 {
        b++
    }
    ans := 1 << b
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 4, 5, 7],
      lineMap: { entry: 2, checkSmall: 3, returnSmall: 4, bitLen: 5, return: 7 },
      code: `class Solution:
    def uniqueXorTriplets(self, nums: List[int]) -> int:
        n = len(nums)
        if n <= 2: return n
        b = n.bit_length()
        ans = 1 << b
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 5, 6, 8],
      lineMap: { entry: 3, checkSmall: 4, returnSmall: 5, bitLen: 6, return: 8 },
      code: `class Solution {
public:
    int uniqueXorTriplets(vector<int>& nums) {
        int n = nums.size();
        if (n <= 2) return n;
        int b = 32 - __builtin_clz((unsigned)n);
        int ans = 1 << b;
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 4, 5, 7],
      lineMap: { entry: 2, checkSmall: 3, returnSmall: 4, bitLen: 5, return: 7 },
      code: `class Solution {
    public int uniqueXorTriplets(int[] nums) {
        int n = nums.length;
        if (n <= 2) return n;
        int b = 32 - Integer.numberOfLeadingZeros(n);
        int ans = 1 << b;
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 12, minVal: 1, maxVal: 12 });
    if (!nums || !isPermutationRange(nums, 1)) return [];

    const n = nums.length;
    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '排列长度与二进制位', tone: 'sky' as const },
      { label: '饱和异或空间大小', tone: 'emerald' as const },
    ];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n = ${n}`,
        caption: `读入 $[1, ${n}]$ 的排列 \`[${nums.join(', ')}]\`。因为排列顺序不影响异或值集合，只看长度 $n = ${n}$。`,
        vars: [
          { name: 'n', value: String(n), changed: true, tone: 'sky' },
          { name: 'nums', value: `[${nums.join(', ')}]` },
        ],
        legend,
        visual: {
          equationLabel: '排列不变性',
          equationTex: `\\text{nums} \\text{ 为 } [1..${n}] \\text{ 排列} \\implies \\text{答案仅依赖 } n = ${n}`,
          sequence: nums.map((v, idx) => ({
            value: String(v),
            sub: `i=${idx}`,
            tone: 'sky' as MathStateTone,
          })),
          cards: [
            { label: '排列长度 n', value: String(n), tone: 'sky' },
            { label: '二进制表示', value: n.toString(2), sub: `${n.toString(2).length} 位` },
          ],
        },
      })
    );

    if (n <= 2) {
      frames.push(
        makeMathFrame({
          stage: 'PHASE1',
          stageLabel: '命中 n <= 2 特判',
          lineKey: 'checkSmall',
          inlay: `n = ${n} <= 2`,
          caption: `$n = ${n} \\le 2$ 时无法通过 $1 \\oplus 2 \\oplus 3$ 凑出 $0$，可达异或值恰为 $\\{${Array.from({ length: n }, (_, i) => i + 1).join(', ')}\\}$。`,
          vars: [{ name: 'n', value: String(n), tone: 'emerald' }],
          legend,
          visual: {
            equationLabel: '小规模特判',
            equationTex: `n = ${n} \\le 2 \\implies \\text{可达集} = \\{${Array.from({ length: n }, (_, i) => i + 1).join(', ')}\\}`,
            cards: [{ label: '不同异或值数', value: String(n), tone: 'emerald' }],
          },
        })
      );
      frames.push(
        makeMathFrame({
          stage: 'RETURN',
          stageLabel: '返回结果',
          lineKey: 'returnSmall',
          inlay: `return ${n}`,
          caption: `直接返回 \`${n}\`。`,
          vars: [{ name: 'return', value: String(n), tone: 'emerald' }],
          returnValue: String(n),
          legend,
          badges: [{ label: 'return', value: String(n), tone: 'emerald' }],
          visual: {
            equationLabel: '最终输出',
            equationTex: `\\text{uniqueXorTriplets} = ${n}`,
            cards: [{ label: '不同 XOR 值数', value: String(n), tone: 'emerald' }],
            isReturn: true,
          },
        })
      );
      return frames;
    }

    const b = n.toString(2).length;
    const ans = 1 << b;
    const nBits = toBits(n, b + 1);
    const ansBits = toBits(ans, b + 1);

    frames.push(
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '计算二进制位数 b',
        lineKey: 'bitLen',
        inlay: `b = ${b}, 1 << b = ${ans}`,
        caption: `$n = ${n} \\ge 3$，二进制 \`${n.toString(2)}\` 共有 $b = ${b}$ 位；由于 $1 \\oplus 2 \\oplus 3 = 0$ 且所有基向量都在 $[1, ${n}]$ 中，可达异或值填满 $[0, ${ans - 1}]$ 共 $2^{${b}} = ${ans}$ 个。`,
        vars: [
          { name: 'n', value: String(n) },
          { name: 'b', value: String(b), changed: true, tone: 'sky' },
          { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
        ],
        legend,
        badges: [
          { label: 'b', value: String(b), tone: 'sky' },
          { label: '2^b', value: String(ans), tone: 'emerald' },
        ],
        visual: {
          equationLabel: 'F2 空间饱和',
          equationTex: `b = \\lfloor\\log_2 ${n}\\rfloor + 1 = ${b} \\implies \\text{可达值域} = [0,\\; 2^{${b}} - 1] = [0,\\; ${ans - 1}]`,
          bitRows: [
            {
              label: `n = ${n}`,
              bits: nBits,
              highlightIndices: bitIndicesOfOne(nBits),
              tone: 'sky',
              note: `${b} 位有效`,
            },
            {
              label: `1 << ${b}`,
              bits: ansBits,
              highlightIndices: bitIndicesOfOne(ansBits),
              tone: 'emerald',
              note: `= ${ans}`,
            },
          ],
          cards: [
            { label: '二进制位数 b', value: String(b), tone: 'sky' },
            { label: '饱和值域', value: `[0, ${ans - 1}]` },
            { label: '不同值总数', value: String(ans), tone: 'emerald' },
          ],
        },
      })
    );

    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `返回大于 $n = ${n}$ 的最小 $2$ 的幂 \`${ans}\`。`,
        vars: [{ name: 'ans', value: String(ans), tone: 'emerald' }],
        returnValue: String(ans),
        legend,
        badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `2^{${b}} = ${ans}`,
          bitRows: [
            {
              label: `ans = ${ans}`,
              bits: ansBits,
              highlightIndices: bitIndicesOfOne(ansBits),
              tone: 'emerald',
            },
          ],
          cards: [{ label: '不同 XOR 值数', value: String(ans), tone: 'emerald' }],
          isReturn: true,
        },
      })
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3514 不同 XOR 三元组的数目 II
// ---------------------------------------------------------------------------
const spec3514: V2ProblemSpec = {
  id: 3514,
  archetype: '两阶段值域布尔枚举',
  triggerCue:
    '看到「任意数组（值域 $\\le 1500 < 2048$）求不同 XOR 三元组值的数目」，优先想到**先去重得集合 $S$，再拆分为两阶段布尔数组打标：两两异或集 $P = S \\oplus S$ 与三元异或集 $R = P \\oplus S$**。',
  summary:
    '利用下标可重复且异或可交换的性质先将数组去重为集合 $S$；由于值域严格小于 $2048 = 2^{11}$，用长度为 $2048$ 的定长布尔数组分两步求 $a \\oplus b$ 与 $p \\oplus c$，将 $O(n^3)$ 降至 $O(|S|^2 + 2048|S|)$。',
  timeTex: 'O(|S|^2 + M|S|)',
  spaceTex: 'O(M)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '三重循环枚举 $(i, j, k)$ 在 $n \\le 1500$ 下为什么超时？',
      lead: '$n = 1500$ 时三重循环高达 $1500^3 / 6 \\approx 5.6 \\times 10^8$ 次运算，且不再具备 #3513 的连续排列性质，无法套用 $O(1)$ 闭式。',
      bullets: ['允许 $i = j = k$ 意味着元素重复出现次数完全不影响可达异或值集合，第一步即可直接去重得 $S$。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '结合律拆两步：$(a \\oplus b) \\oplus c$ + 值域上界 $2048$',
      lead: '因为 $\\text{nums}[i] \\le 1500 < 2^{11} = 2048$，任意两数或三数异或结果仍严格落在 $[0, 2047]$ 之内。',
      bullets: ['先算出所有两两异或可达值 $P$（至多 $2048$ 个），再拿每个可达的 $p \\in P$ 与 $c \\in S$ 异或得到 $R$，直接斩断第三层循环。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '定长布尔数组 $O(1)$ 去重打标，统计 `res` 中 `true` 的个数',
      lead: '用 `pair[2048]` 标记所有 $a \\oplus b$，再用 `res[2048]` 标记所有 $p \\oplus c$（其中 `pair[p] == true`），最后统计 `res` 中为真的槽位数即为答案。',
      formula: 'P = \\{a \\oplus b \\mid a, b \\in S\\}, \\qquad R = \\{p \\oplus c \\mid p \\in P,\\, c \\in S\\}, \\qquad \\text{ans} = |R|',
      formulaCaption: '异或值域封闭于 $[0, 2^{11})$，布尔数组天然实现无哈希开销去重。',
      bullets: ['最坏时间约 $1500^2 + 2048 \\times 1500 \\approx 5 \\times 10^6$ 次轻量位操作，毫秒级通过。'],
    },
  ],
  pitfalls: [
    {
      label: '两两异或必须包含 $a = b$（即 $0 \\in P$）',
      detail: '因为允许 $i = j$，形如 $a \\oplus a \\oplus c = c$ 的单元素本身也是合法三元组，所以 $P$ 必须包含 $0$。',
    },
    {
      label: '布尔数组长度必须是 $2048$ 而非 $1501$',
      detail: '虽然元素 $\\le 1500$，但如 $1024 \\oplus 512 \\oplus 256 = 1792 > 1500$，数组必须开满至下一个 $2$ 的幂 $2048$。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 $\\text{nums}$，返回所有满足 $i \\le j \\le k$ 的三元组异或值 $\\text{nums}[i] \\oplus \\text{nums}[j] \\oplus \\text{nums}[k]$ 中不同值的数量。',
    ],
    examples: [
      { input: 'nums = [1, 3]', output: '2', explanation: '不同异或值为 $\\{1, 3\\}$，输出 $2$。' },
      { input: 'nums = [6, 7, 8, 9]', output: '4', explanation: '不同异或值为 $\\{6, 7, 8, 9\\}$，输出 $4$。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 1500$', '$1 \\le \\text{nums}[i] \\le 1500$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-40', placeholder: '6,7,8,9', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 ([1,3])', inputs: { nums: '1,3' }, expectedReturn: '2' },
    { id: 'ex2', label: '示例 2 ([6,7,8,9])', inputs: { nums: '6,7,8,9' }, expectedReturn: '4' },
    { id: 'dup', label: '全同去重 ([5,5,5])', inputs: { nums: '5,5,5' }, expectedReturn: '1' },
  ],
  invalidMessage: '请输入 1..10 个满足 1 <= nums[i] <= 1500 的正整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 8, 12, 17],
      lineMap: { entry: 1, dedup: 3, phase1: 8, phase2: 12, return: 17 },
      code: `func uniqueXorTriplets(nums []int) int {
    var seen [2048]bool
    for _, x := range nums { seen[x] = true }
    var s []int
    for v := 0; v < 2048; v++ {
        if seen[v] { s = append(s, v) }
    }
    var pair, res [2048]bool
    for _, a := range s {
        for _, b := range s { pair[a^b] = true }
    }
    for p := 0; p < 2048; p++ {
        if pair[p] {
            for _, c := range s { res[p^c] = true }
        }
    }
    ans := 0; for _, f := range res { if f { ans++ } }; return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 5, 9, 13],
      lineMap: { entry: 2, dedup: 3, phase1: 5, phase2: 9, return: 13 },
      code: `class Solution:
    def uniqueXorTriplets(self, nums: List[int]) -> int:
        s = list(set(nums))
        pair = [False] * 2048
        for a in s:
            for b in s:
                pair[a ^ b] = True
        res = [False] * 2048
        for p in range(2048):
            if pair[p]:
                for c in s:
                    res[p ^ c] = True
        return sum(res)`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 9, 12, 15],
      lineMap: { entry: 3, dedup: 5, phase1: 9, phase2: 12, return: 15 },
      code: `class Solution {
public:
    int uniqueXorTriplets(vector<int>& nums) {
        bitset<2048> seen, pair, res;
        for (int x : nums) seen.set(x);
        vector<int> s;
        for (int v = 0; v < 2048; ++v)
            if (seen[v]) s.push_back(v);
        for (int a : s)
            for (int b : s) pair.set(a ^ b);
        for (int p = 0; p < 2048; ++p)
            if (pair[p]) for (int c : s) res.set(p ^ c);
        return (int)res.count();
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 9, 12, 16],
      lineMap: { entry: 2, dedup: 4, phase1: 9, phase2: 12, return: 16 },
      code: `class Solution {
    public int uniqueXorTriplets(int[] nums) {
        boolean[] seen = new boolean[2048];
        for (int x : nums) seen[x] = true;
        int[] s = new int[2048]; int m = 0;
        for (int v = 0; v < 2048; v++) if (seen[v]) s[m++] = v;
        boolean[] pair = new boolean[2048], res = new boolean[2048];
        for (int i = 0; i < m; i++)
            for (int j = 0; j < m; j++) pair[s[i] ^ s[j]] = true;
        for (int p = 0; p < 2048; p++)
            if (pair[p]) for (int i = 0; i < m; i++) res[p ^ s[i]] = true;
        int ans = 0;
        for (boolean f : res) if (f) ans++;
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 10, minVal: 1, maxVal: 1500 });
    if (!nums) return [];

    const s = Array.from(new Set(nums)).sort((a, b) => a - b);
    const pairSet = new Set<number>();
    for (const a of s) {
      for (const b of s) pairSet.add(a ^ b);
    }
    const pairList = Array.from(pairSet).sort((a, b) => a - b);
    const resSet = new Set<number>();
    for (const p of pairList) {
      for (const c of s) resSet.add(p ^ c);
    }
    const resList = Array.from(resSet).sort((a, b) => a - b);

    const maxV = Math.max(...resList, ...s);
    const bitW = Math.max(4, Math.min(8, maxV.toString(2).length));
    const legend = [
      { label: '去重集合 S / 两两异或 P', tone: 'sky' as const },
      { label: '三元可达异或集 R', tone: 'emerald' as const },
    ];

    const frames: V2TraceFrame[] = [
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `nums=[${nums.join(',')}]`,
        caption: `读入数组 \`[${nums.join(', ')}]\`。因为三元组允许重复选同一下标，先去重得集合 $S$ 再分两步异或。`,
        vars: [{ name: 'nums', value: `[${nums.join(', ')}]`, changed: true, tone: 'sky' }],
        legend,
        visual: {
          equationLabel: '两阶段分解',
          equationTex: `a \\oplus b \\oplus c = (a \\oplus b) \\oplus c \\in [0, 2048)`,
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `i=${idx}`, tone: 'neutral' as MathStateTone })),
          cards: [
            { label: '原始长度', value: String(nums.length) },
            { label: '值域上限', value: '< 2048', sub: '11 位布尔数组' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'INIT',
        stageLabel: '去重得到集合 S',
        lineKey: 'dedup',
        inlay: `S = {${s.join(', ')}}`,
        caption: `去重后得到 $|S| = ${s.length}$ 个不同值 $\\{${s.join(', ')}\\}$。`,
        vars: [
          { name: 'S', value: `{${s.join(', ')}}`, changed: true, tone: 'sky' },
          { name: '|S|', value: String(s.length), changed: true },
        ],
        legend,
        badges: [{ label: '|S|', value: String(s.length), tone: 'sky' }],
        visual: {
          equationLabel: '去重集合 S',
          equationTex: `S = \\{${s.join(', ')}\\}, \\qquad |S| = ${s.length}`,
          bitRows: s.slice(0, 4).map((v) => {
            const b = toBits(v, bitW);
            return { label: `val ${v}`, bits: b, highlightIndices: bitIndicesOfOne(b), tone: 'sky' as MathStateTone };
          }),
          cards: [{ label: '不同元素数 |S|', value: String(s.length), tone: 'sky' }],
        },
      }),
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '阶段一：计算两两异或集 P',
        lineKey: 'phase1',
        inlay: `|P| = ${pairList.length}`,
        caption: `枚举 $a, b \\in S$ 打标 \`pair[a ^ b] = true\`，得到 $|P| = ${pairList.length}$ 个两两异或值（必含 $0 = a \\oplus a$）。`,
        vars: [
          { name: '|P|', value: String(pairList.length), changed: true, tone: 'sky' },
          { name: 'P', value: `{${pairList.slice(0, 8).join(', ')}${pairList.length > 8 ? ', ...' : ''}}` },
        ],
        legend,
        badges: [{ label: '|P|', value: String(pairList.length), tone: 'sky' }],
        visual: {
          equationLabel: '两两异或集 P',
          equationTex: `P = \\{a \\oplus b \\mid a, b \\in S\\}, \\qquad |P| = ${pairList.length}`,
          sequence: pairList.slice(0, 8).map((v) => ({
            value: String(v),
            sub: toBits(v, bitW),
            tone: 'sky' as MathStateTone,
          })),
          cards: [
            { label: '两两异或数 |P|', value: String(pairList.length), tone: 'sky' },
            { label: '含 0 核', value: '0 ∈ P', sub: '来自 a ^ a = 0' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'PHASE2',
        stageLabel: '阶段二：异或第三个数得 R',
        lineKey: 'phase2',
        inlay: `|R| = ${resList.length}`,
        caption: `对每个 $p \\in P$ 与 $c \\in S$ 打标 \`res[p ^ c] = true\`，共得到 $|R| = ${resList.length}$ 个不同三元组异或值。`,
        vars: [
          { name: '|R|', value: String(resList.length), changed: true, tone: 'emerald' },
          { name: 'R', value: `{${resList.slice(0, 8).join(', ')}${resList.length > 8 ? ', ...' : ''}}` },
        ],
        legend,
        badges: [{ label: '|R|', value: String(resList.length), tone: 'emerald' }],
        visual: {
          equationLabel: '三元异或集 R',
          equationTex: `R = \\{p \\oplus c \\mid p \\in P,\\, c \\in S\\}, \\qquad |R| = ${resList.length}`,
          sequence: resList.slice(0, 8).map((v) => ({
            value: String(v),
            sub: toBits(v, bitW),
            tone: 'emerald' as MathStateTone,
          })),
          cards: [
            { label: '去重集 |S|', value: String(s.length) },
            { label: '二元集 |P|', value: String(pairList.length), tone: 'sky' },
            { label: '三元集 |R|', value: String(resList.length), tone: 'emerald' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${resList.length}`,
        caption: `统计布尔数组 \`res\` 中为 \`true\` 的总数，返回 \`${resList.length}\`。`,
        vars: [{ name: 'ans', value: String(resList.length), tone: 'emerald' }],
        returnValue: String(resList.length),
        legend,
        badges: [{ label: 'return', value: String(resList.length), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `|R| = ${resList.length}`,
          sequence: resList.slice(0, 8).map((v) => ({
            value: String(v),
            sub: '可达',
            tone: 'emerald' as MathStateTone,
          })),
          cards: [{ label: '不同 XOR 三元组值数', value: String(resList.length), tone: 'emerald' }],
          isReturn: true,
        },
      }),
    ];
    return frames;
  },
};
// Fix C++ & Java lineMaps for #3514 (check exact lines):
// C++: 3:int, 5:for x, 9:for a, 11:for p, 13:return
spec3514.codeSpecs[2].lineMap = { entry: 3, dedup: 5, phase1: 9, phase2: 11, return: 13 };
spec3514.codeSpecs[2].breakpoints = [5, 9, 11, 13];
// Java: 2:public, 4:for x, 8:for i, 10:for p, 14:return ans
spec3514.codeSpecs[3].lineMap = { entry: 2, dedup: 4, phase1: 8, phase2: 10, return: 14 };
spec3514.codeSpecs[3].breakpoints = [4, 8, 10, 14];

// ---------------------------------------------------------------------------
// #3518 最小回文排列 II
// ---------------------------------------------------------------------------
function combCapped3518(n: number, r: number, cap: number): number {
  if (r < 0 || r > n) return 0;
  const k = Math.min(r, n - r);
  let res = 1;
  for (let i = 0; i < k; i++) {
    if (res >= cap) return cap;
    res = Math.floor((res * (n - i)) / (i + 1));
  }
  return Math.min(res, cap);
}

function waysCapped3518(half: number[], total: number, cap: number): number {
  let res = 1;
  let rem = total;
  for (let c = 0; c < 26; c++) {
    if (half[c] > 0) {
      res *= combCapped3518(rem, half[c], cap);
      if (res >= cap) return cap;
      rem -= half[c];
    }
  }
  return res;
}

const spec3518: V2ProblemSpec = {
  id: 3518,
  archetype: '封顶多重集组合试填',
  triggerCue:
    '看到「求回文串按字典序第 $k$ 小的不同回文排列（$n \\le 10^4, k \\le 10^6$）」，优先想到**折半转化为左半多重集第 $k$ 小排列 + 封顶组合数逐位试填**。',
  summary:
    '回文串由左半与唯一奇数频次中点完全决定；用封顶在 $k$ 的多重集排列数计算每个候选字母分支规模，按 `' +
    'a' +
    '` 到 `' +
    'z' +
    '` 试填：分支数 $\\ge k$ 则落子，否则 $k$ 减去分支数跳过，最后镜像拼出答案。',
  timeTex: 'O(m |\\Sigma|^2)',
  spaceTex: 'O(|\\Sigma|)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举全排列再排序去重为什么不可行？',
      lead: '字符串长度可达 $n = 10^4$，不同回文排列数可达天文数字，不可能生成全部排列再取第 $k$ 个。',
      bullets: ['回文具有严格镜像对称性，中点字符（若长度为奇数）唯一固定，只需决定左半 $m = \\lfloor n/2 \\rfloor$ 个字符的排列。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '逐位试填需计算剩余多重集排列数，但阶乘会瞬间溢出',
      lead: '在第 $i$ 位试填字符 $c$ 后，剩余 $m - i - 1$ 位的不同排列数为 $W = \\frac{(m-i-1)!}{\\prod \\text{half}[x]!}$。直接算阶乘在 $m = 5000$ 时会严重溢出。',
      bullets: ['因为题目仅需判断 $W \\ge k$（$k \\le 10^6$），用组合数连乘 $\\prod \\binom{\\text{rem}}{\\text{half}[x]}$ 并在每一步**封顶在 $k$**，全程 $64$ 位整数无溢出。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '封顶多重集试填：$\\ge k$ 锁定字符，$< k$ 整体跳过分支',
      lead: '先检验总排列数 `ways(m) < k` 时返回 `""`；否则逐位从 `' +
        'a' +
        '` 到 `' +
        'z' +
        '` 扣减 `half[c]` 计算 `w = ways(m - i - 1)`，若 $w \\ge k$ 则选定 $c$，否则 $k \\mathrel{-}= w$ 并恢复 `half[c]`，最后返回 `left + mid + reverse(left)`。',
      formula: 'W = \\min\\!\\left(K,\\; \\frac{(m - i - 1)!}{\\prod_{c} \\text{half}[c]!}\\right), \\qquad \\text{ans} = \\text{left} + \\text{mid} + \\text{rev}(\\text{left})',
      formulaCaption: '每个组合数因子 $\\ge 1$，因此真实排列数 $< K$ 时绝不会被误封顶，判定完全精确。',
      bullets: ['封顶后绝大多数组合数计算只需极少数乘除，整体时间快速通过 $n = 10^4$。'],
    },
  ],
  pitfalls: [
    {
      label: '忘记先判断总排列数 $< k$',
      detail: '若 `ways(m) < k`（如 `s = "aa", k = 2`），必须直接返回空串 `""`。',
    },
    {
      label: '跳过分支时忘记恢复 `half[c]`',
      detail: '当 $w < k$ 决定跳过字符 $c$ 时，不仅要 `k -= w`，还必须 `half[c]++` 还原计数。',
    },
  ],
  statement: {
    description: [
      '给你一个回文字符串 $s$ 和一个正整数 $k$，返回 $s$ 按字典序排列的**第 $k$ 小**不同回文排列；若不足 $k$ 个则返回空字符串 `""`。',
    ],
    examples: [
      { input: 's = "abba", k = 2', output: '"baab"', explanation: '所有不同回文排列依次为 `"abba"`、`"baab"`，第 $2$ 小为 `"baab"`。' },
      { input: 's = "aa", k = 2', output: '""', explanation: '仅有 $1$ 个回文排列 `"aa"`，不足 $2$ 个。' },
      { input: 's = "bacab", k = 1', output: '"abcba"', explanation: '第 $1$ 小为 `"abcba"`。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 10^4$', '$1 \\le k \\le 10^6$', '$s$ 仅含小写英文字母且本身为回文'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-28', placeholder: 'abba', maxLength: 16 },
    { key: 'k', label: 'k =', widthClass: 'w-20', placeholder: '2', maxLength: 8 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 ("abba", 2)', inputs: { s: 'abba', k: '2' }, expectedReturn: '"baab"' },
    { id: 'ex2', label: '示例 2 ("aa", 2)', inputs: { s: 'aa', k: '2' }, expectedReturn: '""' },
    { id: 'ex3', label: '示例 3 ("bacab", 1)', inputs: { s: 'bacab', k: '1' }, expectedReturn: '"abcba"' },
  ],
  invalidMessage: '请输入小写英文字母回文串 s（长度 1..16）与正整数 k（1 <= k <= 10^6）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 7, 13, 18],
      lineMap: { entry: 1, count: 4, checkTotal: 7, pickLoop: 11, tryChar: 13, mirror: 17, return: 18 },
      code: `func smallestPalindrome(s string, k int) string {
    cnt, half := [26]int{}, [26]int{}
    for i := 0; i < len(s); i++ { cnt[s[i]-'a']++ }
    m := len(s) / 2
    for c := 0; c < 26; c++ { half[c] = cnt[c] / 2 }
    K := k
    if ways(half, m, K) < K { return "" }
    left := make([]byte, 0, m)
    for i := 0; i < m; i++ {
        for c := 0; c < 26; c++ {
            if half[c] == 0 { continue }
            half[c]--
            if w := ways(half, m-i-1, K); w >= k {
                left = append(left, byte('a'+c)); break
            } else { k -= w; half[c]++ }
        }
    }
    ans := buildMirror(left, cnt)
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [5, 7, 12, 17],
      lineMap: { entry: 2, count: 4, checkTotal: 6, pickLoop: 8, tryChar: 12, mirror: 16, return: 17 },
      code: `class Solution:
    def smallestPalindrome(self, s: str, k: int) -> str:
        cnt = [0] * 26
        for ch in s: cnt[ord(ch) - 97] += 1
        half, m, K = [c // 2 for c in cnt], len(s) // 2, k
        if ways(half, m, K) < K: return ""
        left = []
        for i in range(m):
            for c in range(26):
                if half[c] == 0: continue
                half[c] -= 1
                w = ways(half, m - i - 1, K)
                if w >= k: left.append(chr(c + 97)); break
                k -= w
                half[c] += 1
        ans = build_mirror(left, cnt)
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [6, 8, 14, 19],
      lineMap: { entry: 3, count: 5, checkTotal: 7, pickLoop: 9, tryChar: 13, mirror: 18, return: 19 },
      code: `class Solution {
public:
    string smallestPalindrome(string s, int k) {
        int cnt[26] = {0}, half[26] = {0}, m = s.size() / 2, K = k;
        for (char ch : s) cnt[ch - 'a']++;
        for (int c = 0; c < 26; ++c) half[c] = cnt[c] / 2;
        if (ways(half, m, K) < K) return "";
        string left;
        for (int i = 0; i < m; ++i) {
            for (int c = 0; c < 26; ++c) {
                if (half[c] == 0) continue;
                half[c]--;
                long long w = ways(half, m - i - 1, K);
                if (w >= k) { left.push_back('a' + c); break; }
                k -= (int)w;
                half[c]++;
            }
        }
        string ans = buildMirror(left, cnt);
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [5, 7, 13, 18],
      lineMap: { entry: 2, count: 4, checkTotal: 6, pickLoop: 8, tryChar: 12, mirror: 17, return: 18 },
      code: `class Solution {
    public String smallestPalindrome(String s, int k) {
        int[] cnt = new int[26], half = new int[26];
        for (char ch : s.toCharArray()) cnt[ch - 'a']++;
        int m = s.length() / 2, K = k;
        for (int c = 0; c < 26; c++) half[c] = cnt[c] / 2;
        if (ways(half, m, K) < K) return "";
        StringBuilder left = new StringBuilder();
        for (int i = 0; i < m; i++) {
            for (int c = 0; c < 26; c++) {
                if (half[c] == 0) continue;
                half[c]--;
                long w = ways(half, m - i - 1, K);
                if (w >= k) { left.append((char) ('a' + c)); break; }
                k -= (int) w;
                half[c]++;
            }
        }
        String ans = buildMirror(left, cnt);
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (!/^[a-z]{1,16}$/.test(s)) return [];
    const k0 = parseStrictInt(inputs.k, 1, 1_000_000);
    if (k0 === null) return [];
    // Verify input is a palindrome (as guaranteed by problem statement)
    if (s !== s.split('').reverse().join('')) return [];

    const cnt = new Array<number>(26).fill(0);
    for (const ch of s) cnt[ch.charCodeAt(0) - 97]++;
    const half = cnt.map((c) => Math.floor(c / 2));
    const m = Math.floor(s.length / 2);
    let mid = '';
    for (let c = 0; c < 26; c++) {
      if (cnt[c] % 2 === 1) mid = String.fromCharCode(97 + c);
    }

    const K = k0;
    let k = k0;
    const totalWays = waysCapped3518(half, m, K);
    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '试填命中分支', tone: 'emerald' as const },
      { label: '左半多重集 / 候选', tone: 'sky' as const },
      { label: '分支不足跳过', tone: 'pink' as const },
    ];

    const halfSummary = () =>
      half
        .map((v, c) => (v > 0 ? `${String.fromCharCode(97 + c)}:${v}` : ''))
        .filter(Boolean)
        .join(', ');

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `s="${s}", k=${k0}`,
        caption: `读入回文串 \`"${s}"\`（左半长 $m = ${m}$，中点 \`"${mid}"\`）与目标序号 $k = ${k0}$。`,
        vars: [
          { name: 's', value: formatQuote(s), changed: true, tone: 'sky' },
          { name: 'k', value: String(k0), changed: true, tone: 'sky' },
        ],
        legend,
        visual: {
          equationLabel: '回文折半分解',
          equationTex: `n = ${s.length} \\implies m = \\lfloor n/2 \\rfloor = ${m}, \\quad \\text{mid} = \\texttt{"${mid}"}`,
          cards: [
            { label: '左半多重集', value: halfSummary() || '(空)', tone: 'sky' },
            { label: '中点字符', value: mid || '(无)' },
            { label: '目标序号 k', value: String(k0), tone: 'sky' },
          ],
        },
      })
    );

    frames.push(
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '校验总排列数',
        lineKey: 'checkTotal',
        inlay: `ways(${m})=${totalWays} vs K=${K}`,
        caption: `计算左半封顶多重集排列数 $\\text{ways}(${m}) = ${totalWays}${totalWays < K ? ` < ${K}，不存在第 ${K} 小回文排列` : ` \\ge ${K}，开始逐位试填`}。`,
        vars: [
          { name: 'ways(m)', value: String(totalWays), changed: true, tone: totalWays < K ? 'pink' : 'emerald' },
          { name: 'K', value: String(K) },
        ],
        legend,
        badges: [{ label: 'ways(m)', value: String(totalWays), tone: totalWays < K ? 'pink' : 'emerald' }],
        visual: {
          equationLabel: '可行性校验',
          equationTex: `\\text{ways}(${m}) = ${totalWays} ${totalWays < K ? '<' : '\\ge'} ${K}`,
          cards: [
            { label: '封顶总排列数', value: String(totalWays), tone: totalWays < K ? 'pink' : 'emerald' },
            { label: '目标 k', value: String(K) },
          ],
        },
      })
    );

    if (totalWays < K) {
      frames.push(
        makeMathFrame({
          stage: 'RETURN',
          stageLabel: '返回空串',
          lineKey: 'return',
          inlay: 'return ""',
          caption: `不同回文排列总数不足 $k = ${K}$，返回空字符串 \`""\`。`,
          vars: [{ name: 'ans', value: '""', tone: 'pink' }],
          returnValue: '""',
          legend,
          badges: [{ label: 'return', value: '""', tone: 'pink' }],
          visual: {
            equationLabel: '最终输出',
            equationTex: `\\text{smallestPalindrome}(\\texttt{"${s}"}, ${k0}) = \\texttt{""}`,
            cards: [{ label: '结果', value: '""', tone: 'pink' }],
            isReturn: true,
          },
        })
      );
      return frames;
    }

    const left: string[] = [];
    for (let i = 0; i < m; i++) {
      for (let c = 0; c < 26; c++) {
        if (half[c] === 0) continue;
        const ch = String.fromCharCode(97 + c);
        half[c]--;
        const w = waysCapped3518(half, m - i - 1, K);
        if (w >= k) {
          left.push(ch);
          frames.push(
            makeMathFrame({
              stage: 'ITER',
              stageLabel: `第 ${i} 位锁定 '${ch}'`,
              lineKey: 'tryChar',
              inlay: `pos=${i}, '${ch}': w=${w} >= k=${k}`,
              caption: `位置 $i = ${i}$ 试填 \`'${ch}'\`，剩余分支数 $w = ${w} \\ge k = ${k}$，锁定 \`'${ch}'\`，当前左半 \`"${left.join('')}"\`。`,
              vars: [
                { name: 'i', value: String(i), tone: 'sky' },
                { name: 'ch', value: `'${ch}'`, changed: true, tone: 'emerald' },
                { name: 'w', value: String(w), changed: true, tone: 'emerald' },
                { name: 'k', value: String(k) },
              ],
              legend,
              badges: [
                { label: 'left', value: left.join(''), tone: 'emerald' },
                { label: 'k', value: String(k), tone: 'sky' },
              ],
              visual: {
                equationLabel: '分支命中',
                equationTex: `\\text{pos } ${i} \\leftarrow \\texttt{'${ch}'}: \\quad w = ${w} \\ge k = ${k}`,
                sequence: Array.from({ length: m }, (_, idx) => ({
                  value: idx < left.length ? left[idx] : '?',
                  sub: `i=${idx}`,
                  tone: (idx === i ? 'emerald' : idx < i ? 'sky' : 'neutral') as MathStateTone,
                  pointer: idx === i ? '锁定' : undefined,
                })),
                cards: [
                  { label: '试填字符', value: `'${ch}'`, tone: 'emerald' },
                  { label: '剩余分支 w', value: String(w), tone: 'emerald' },
                  { label: '剩余多重集', value: halfSummary() || '(空)' },
                ],
              },
            })
          );
          break;
        } else {
          const prevK = k;
          k -= w;
          half[c]++;
          frames.push(
            makeMathFrame({
              stage: 'ITER',
              stageLabel: `第 ${i} 位跳过 '${ch}'`,
              lineKey: 'tryChar',
              inlay: `'${ch}': w=${w} < k=${prevK} -> k=${k}`,
              caption: `位置 $i = ${i}$ 试填 \`'${ch}'\` 分支仅 $w = ${w} < k = ${prevK}$，整支跳过令 $k \\leftarrow ${prevK} - ${w} = ${k}$ 并恢复 \`half['${ch}']\`。`,
              vars: [
                { name: 'i', value: String(i), tone: 'sky' },
                { name: 'ch', value: `'${ch}'`, changed: true, tone: 'pink' },
                { name: 'w', value: String(w), tone: 'pink' },
                { name: 'k', value: String(k), changed: true, tone: 'sky' },
              ],
              legend,
              badges: [
                { label: 'skip', value: `'${ch}'`, tone: 'pink' },
                { label: 'k', value: String(k), tone: 'sky' },
              ],
              visual: {
                equationLabel: '分支跳过',
                equationTex: `w = ${w} < ${prevK} \\implies k \\leftarrow ${prevK} - ${w} = ${k}`,
                sequence: Array.from({ length: m }, (_, idx) => ({
                  value: idx < left.length ? left[idx] : idx === i ? ch : '?',
                  sub: idx === i ? `w=${w}` : `i=${idx}`,
                  tone: (idx === i ? 'pink' : idx < i ? 'sky' : 'neutral') as MathStateTone,
                  pointer: idx === i ? '跳过' : undefined,
                })),
                cards: [
                  { label: '跳过字符', value: `'${ch}'`, tone: 'pink' },
                  { label: '扣除分支 w', value: String(w), tone: 'pink' },
                  { label: '剩余序号 k', value: String(k), tone: 'sky' },
                ],
              },
            })
          );
        }
      }
    }

    const leftStr = left.join('');
    const rightStr = left.slice().reverse().join('');
    const ans = leftStr + mid + rightStr;

    frames.push(
      makeMathFrame({
        stage: 'PHASE2',
        stageLabel: '镜像拼接完整回文',
        lineKey: 'mirror',
        inlay: `"${leftStr}" + "${mid}" + "${rightStr}"`,
        caption: `左半 \`"${leftStr}"\`、中点 \`"${mid}"\` 与右半镜像 \`"${rightStr}"\` 拼接得到 \`"${ans}"\`。`,
        vars: [
          { name: 'left', value: formatQuote(leftStr), tone: 'sky' },
          { name: 'mid', value: formatQuote(mid) },
          { name: 'ans', value: formatQuote(ans), changed: true, tone: 'emerald' },
        ],
        legend,
        visual: {
          equationLabel: '镜像重构',
          equationTex: `\\texttt{"${leftStr}"} + \\texttt{"${mid}"} + \\texttt{"${rightStr}"} = \\texttt{"${ans}"}`,
          sequence: ans.split('').map((ch, idx) => ({
            value: ch,
            sub: idx < m ? '左半' : mid && idx === m ? '中点' : '镜像',
            tone: (idx < m ? 'sky' : mid && idx === m ? 'neutral' : 'emerald') as MathStateTone,
          })),
          cards: [{ label: '完整回文串', value: ans, tone: 'emerald' }],
        },
      })
    );

    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return "${ans}"`,
        caption: `返回按字典序第 $${k0}$ 小的回文排列 \`"${ans}"\`。`,
        vars: [{ name: 'ans', value: formatQuote(ans), tone: 'emerald' }],
        returnValue: formatQuote(ans),
        legend,
        badges: [{ label: 'return', value: formatQuote(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{smallestPalindrome}(\\texttt{"${s}"}, ${k0}) = \\texttt{"${ans}"}`,
          cards: [{ label: `第 ${k0} 小回文`, value: ans, tone: 'emerald' }],
          isReturn: true,
        },
      })
    );
    return frames;
  },
};
// Verify exact lineMaps for #3518:
// Go: 1:func, 5:for c, 7:if ways, 9:for i, 13:if w, 18:ans, 19:return ans
spec3518.codeSpecs[0].lineMap = { entry: 1, count: 5, checkTotal: 7, pickLoop: 9, tryChar: 13, mirror: 18, return: 19 };
spec3518.codeSpecs[0].breakpoints = [5, 7, 13, 19];
// Python: 2:def, 4:for ch, 6:if ways, 8:for i, 12:w = ways, 16:ans, 17:return ans -> matches!
// C++: 3:string, 6:for c, 7:if ways, 9:for i, 13:long long w, 19:string ans, 20:return ans
spec3518.codeSpecs[2].lineMap = { entry: 3, count: 6, checkTotal: 7, pickLoop: 9, tryChar: 13, mirror: 19, return: 20 };
spec3518.codeSpecs[2].breakpoints = [6, 7, 13, 20];
// Java: 2:public, 6:for c, 7:if ways, 9:for i, 13:long w, 19:String ans, 20:return ans
spec3518.codeSpecs[3].lineMap = { entry: 2, count: 6, checkTotal: 7, pickLoop: 9, tryChar: 13, mirror: 19, return: 20 };
spec3518.codeSpecs[3].breakpoints = [6, 7, 13, 20];

export const batch8Part2Specs: Record<number, V2ProblemSpec> = {
  3345: spec3345,
  3348: spec3348,
  3360: spec3360,
  3513: spec3513,
  3514: spec3514,
  3518: spec3518,
};
