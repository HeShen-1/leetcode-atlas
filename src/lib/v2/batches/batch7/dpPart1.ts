import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import type { LinearChipItem, StateMetricCard } from '../../../../components/flagships/engines/MathStateStage';
import { invalidFrame, makeMathVisual, parseIntValue } from './helpers.ts';

const MOD = 1_000_000_007;

/* ============================================================================
 * 940. 不同的子序列 II (Distinct Subsequences II) — End-Char Counting DP
 * ============================================================================ */

const CODE_940: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [3, 7, 9, 11],
    lineMap: { entry: 1, init: 3, iter: 7, update: 9, return: 11 },
    code: `func distinctSubseqII(s string) int {
    const MOD = 1_000_000_007
    dp := [26]int{}
    total := 0
    for i := 0; i < len(s); i++ {
        c := s[i] - 'a'
        cur := (total + 1) % MOD
        total = ((total-dp[c]+cur)%MOD + MOD) % MOD
        dp[c] = cur
    }
    return total
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 7, 9, 10],
    lineMap: { entry: 1, init: 3, iter: 7, update: 9, return: 10 },
    code: `def distinctSubseqII(s: str) -> int:
    MOD = 10**9 + 7
    dp = [0] * 26
    total = 0
    for ch in s:
        c = ord(ch) - 97
        cur = (total + 1) % MOD
        total = (total - dp[c] + cur) % MOD
        dp[c] = cur
    return total`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [3, 7, 9, 11],
    lineMap: { entry: 1, init: 3, iter: 7, update: 9, return: 11 },
    code: `int distinctSubseqII(string s) {
    const long long MOD = 1000000007LL;
    array<long long, 26> dp{};
    long long total = 0;
    for (char ch : s) {
        int c = ch - 'a';
        long long cur = (total + 1) % MOD;
        total = ((total - dp[c] + cur) % MOD + MOD) % MOD;
        dp[c] = cur;
    }
    return (int)total;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 7, 9, 11],
    lineMap: { entry: 1, init: 3, iter: 7, update: 9, return: 11 },
    code: `public int distinctSubseqII(String s) {
    final long MOD = 1_000_000_007L;
    long[] dp = new long[26];
    long total = 0;
    for (int i = 0; i < s.length(); i++) {
        int c = s.charAt(i) - 'a';
        long cur = (total + 1) % MOD;
        total = ((total - dp[c] + cur) % MOD + MOD) % MOD;
        dp[c] = cur;
    }
    return (int) total;
}`,
  },
];

function generateTrace940(inputs: Record<string, string>): V2TraceFrame[] {
  const s = (inputs.s ?? '').trim();
  if (!/^[a-z]{1,12}$/.test(s)) {
    return invalidFrame('请输入 $1 \\le |s| \\le 12$ 的小写英文字母串，例如 `aba`。');
  }

  const dp = Array<number>(26).fill(0);
  let total = 0;
  const steps: V2TraceFrame[] = [];

  const nonZeroCards = (highlightChar?: string): StateMetricCard[] => {
    const out: StateMetricCard[] = [
      { label: 'total', value: String(total), sub: '全部不同非空子序列', tone: 'emerald' },
    ];
    for (let c = 0; c < 26; c++) {
      if (dp[c] > 0) {
        const ch = String.fromCharCode(97 + c);
        out.push({
          label: `dp['${ch}']`,
          value: String(dp[c]),
          sub: `以 '${ch}' 结尾`,
          tone: ch === highlightChar ? 'sky' : 'neutral',
        });
      }
    }
    return out.slice(0, 6);
  };

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `s = "${s}"`,
      caption: `统计字符串 $s = \\text{"${s}"}$ 的不同非空子序列总数（对 $10^9 + 7$ 取模）。`,
      vars: [
        { name: 's', value: `"${s}"`, changed: true },
        { name: 'n', value: String(s.length) },
      ],
    },
    legend: [
      { label: '当前扫描字符', tone: 'sky' },
      { label: '已纳入统计', tone: 'emerald' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '按结尾字符去重转移',
      equationTex: '\\text{cur} = \\text{total} + 1, \\qquad \\text{total} \\leftarrow \\text{total} - \\text{dp}[c] + \\text{cur}, \\qquad \\text{dp}[c] \\leftarrow \\text{cur}',
      sequence: s.split('').map((ch, i) => ({ value: ch, sub: `i=${i}` })),
      cards: [{ label: 'total', value: '0', sub: '初始为空' }],
    }),
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化计数表',
      lineKey: 'init',
      inlay: 'dp[26]=0, total=0',
      caption: `初始化 $26$ 个字母结尾计数器 $\\text{dp}[0..25] = 0$ 与总和 $\\text{total} = 0$。`,
      vars: [{ name: 'total', value: '0', changed: true, tone: 'sky' }],
    },
    visual: makeMathVisual('math-state', {
      equationLabel: '初始状态',
      equationTex: '\\text{dp}[\\text{a}..\\text{z}] = 0, \\quad \\text{total} = 0',
      sequence: s.split('').map((ch, i) => ({ value: ch, sub: `i=${i}` })),
      cards: [{ label: 'total', value: '0', tone: 'sky' }],
    }),
  });

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const c = ch.charCodeAt(0) - 97;
    const oldVal = dp[c];
    const prevTotal = total;
    const cur = (prevTotal + 1) % MOD;
    total = (((prevTotal - oldVal + cur) % MOD) + MOD) % MOD;
    dp[c] = cur;

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `扫描 s[${i}] = '${ch}'`,
        lineKey: 'update',
        inlay: `dp['${ch}']: ${oldVal} -> ${cur}, total=${total}`,
        caption: `读入 '${ch}'：旧全集（含空串）尾部拼上 '${ch}' 共得 $\\text{cur} = ${prevTotal} + 1 = ${cur}$ 个以 '${ch}' 结尾的子序列；${oldVal > 0 ? `覆盖旧值 $${oldVal}$ 自动去重` : '首次出现无重复'}，更新 $\\text{total} = ${total}$。`,
        vars: [
          { name: 'i, ch', value: `${i}, '${ch}'`, changed: true, tone: 'sky' },
          { name: `old dp['${ch}']`, value: String(oldVal), tone: oldVal > 0 ? 'pink' : 'neutral' },
          { name: `cur`, value: String(cur), changed: true, tone: 'sky' },
          { name: 'total', value: String(total), changed: true, tone: 'emerald' },
        ],
      },
      badges: [
        { label: 'ch', value: `'${ch}'`, tone: 'sky' },
        { label: 'total', value: String(total), tone: 'emerald' },
      ],
      visual: makeMathVisual('math-state', {
        equationLabel: `字符 '${ch}' 覆盖去重`,
        equationTex: `\\text{dp}[\\text{'${ch}'}] \\leftarrow ${prevTotal} + 1 = ${cur}, \\quad \\text{total} = ${prevTotal} - ${oldVal} + ${cur} = ${total}`,
        sequence: s.split('').map((x, idx) => ({
          value: x,
          sub: `i=${idx}`,
          tone: idx === i ? 'sky' : idx < i ? 'emerald' : 'neutral',
          pointer: idx === i ? 'i' : undefined,
        })),
        cards: nonZeroCards(ch),
      }),
    });
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${total}`,
      caption: `扫描完毕，不同非空子序列总数为 $\\text{total} = ${total}$。`,
      returnValue: String(total),
      vars: [{ name: 'total', value: String(total), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: String(total), tone: 'emerald' }],
    visual: makeMathVisual('math-state', {
      equationLabel: '最终结果',
      equationTex: `\\text{Answer} = \\sum_{c} \\text{dp}[c] = ${total}`,
      sequence: s.split('').map((x, idx) => ({ value: x, sub: `i=${idx}`, tone: 'emerald' })),
      cards: nonZeroCards(),
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_940: V2ProblemSpec = {
  id: 940,
  archetype: '结尾字符分类去重 DP',
  triggerCue: '看到「统计字符串中所有不同非空子序列个数并取模」，优先想到**按结尾字符分 $26$ 类覆盖更新 DP**，天然消除相同子序列的重复计数。',
  summary: '维护 $\\text{dp}[c]$ 表示以字符 $c$ 结尾的不同子序列个数及总和 $\\text{total}$，遇到字符 $c$ 时令新值 $\\text{cur} = \\text{total} + 1$ 直接覆盖旧 $\\text{dp}[c]$，线性时间去重计数。',
  timeTex: 'O(n)',
  spaceTex: 'O(|\\Sigma|)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举 $2^n - 1$ 种下标组合再哈希去重为什么行不通？',
      lead: '字符串长度可达 $n \\le 2000$，子序列选法总数达 $2^{2000}$，且如 `"aba"` 中选第 $1$ 位与选第 $3$ 位都得到 `"a"`，朴素位置递推会反复重复计数。',
      bullets: [
        '核心矛盾不是如何枚举选法，而是如何找到一种互不相交的状态划分，使每个不同的字符串恰好只被计入一次。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '按「最后一个字符」分成 26 个互不相交的桶',
      lead: '不同结尾字符的子序列必然不同。扫描到新字符 $c$ 时，把此前所有不同子序列（含空串，共 $\\text{total} + 1$ 个）尾部都接上 $c$，得到的新集合恰好包含了所有能以当前位置或更早位置 $c$ 结尾的不同子序列。',
      bullets: [
        '由于集合是旧集合的严格超集，直接用新值 $\\text{total} + 1$ 覆盖旧 $\\text{dp}[c]$ 就自动完成了容斥去重。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '增量维护总和 $\\text{total}$，单遍 $O(n)$ 完成计数',
      lead: '更新 $\\text{dp}[c]$ 前先算出 $\\text{cur} = (\\text{total} + 1) \\bmod M$，用 $\\text{total} \\leftarrow (\\text{total} - \\text{dp}[c] + \\text{cur}) \\bmod M$ 同步差值，避免每步遍历 $26$ 个桶。',
      formula: '\\text{cur} = (\\text{total} + 1) \\bmod M, \\qquad \\text{total} \\leftarrow (\\text{total} - \\text{dp}[c] + \\text{cur}) \\bmod M, \\qquad \\text{dp}[c] \\leftarrow \\text{cur}',
      formulaCaption: '取模减法前需加 $M$ 防负（$M = 10^9 + 7$），空间仅需 $26$ 个整数。',
      bullets: [
        '全相同字符串（如 `"aaa"`）每次覆盖增量为 $1$，结果为 $n$；$26$ 个互异字符结果为 $2^{26} - 1$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '取模减法防负数',
      detail: '在 Go / C++ / Java 中 `total - dp[c]` 经取模后可能为负，必须写成 `((total - dp[c] + cur) % MOD + MOD) % MOD`。',
    },
    {
      label: '先更新 total 再覆盖 dp[c]',
      detail: '若先执行 `dp[c] = cur` 再计算 `total - dp[c] + cur`，会丢失旧贡献，导致重复子序列无法扣除。',
    },
  ],
  statement: {
    description: [
      '给定一个仅由小写英文字母组成的字符串 $s$，计算 $s$ 的**不同非空子序列**的个数，结果对 $10^9 + 7$ 取余。',
    ],
    examples: [
      { input: 's = "abc"', output: '7', explanation: '`"a"`, `"b"`, `"c"`, `"ab"`, `"ac"`, `"bc"`, `"abc"` 共 $7$ 个。' },
      { input: 's = "aba"', output: '6', explanation: '`"a"` 虽可由下标 $0$ 或 $2$ 得到，但只计一次，共 $6$ 个。' },
      { input: 's = "aaa"', output: '3', explanation: '仅有 `"a"`, `"aa"`, `"aaa"` 共 $3$ 个。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 2000$', '$s$ 仅由小写英文字母组成'],
  },
  engine: 'dp-2d',
  inputFields: [
    { key: 's', label: 's', widthClass: 'w-36', placeholder: 'aba', maxLength: 12 },
  ],
  presets: [
    { id: 'ex1', label: '"abc"', inputs: { s: 'abc' }, expectedReturn: '7' },
    { id: 'ex2', label: '"aba"', inputs: { s: 'aba' }, expectedReturn: '6' },
    { id: 'ex3', label: '"aaa"', inputs: { s: 'aaa' }, expectedReturn: '3' },
  ],
  invalidMessage: '请输入 1 到 12 位小写英文字母字符串。',
  codeSpecs: CODE_940,
  generateTrace: generateTrace940,
};

/* ============================================================================
 * 1621. 大小为 K 的不重叠线段的数目 — State-Machine Counting DP (O(nk))
 * ============================================================================ */

const CODE_1621: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 10, 13, 17],
    lineMap: { entry: 1, init: 4, iter: 10, swap: 15, return: 17 },
    code: `func numberOfSets(n int, k int) int {
    const MOD = 1_000_000_007
    f0, f1 := make([]int, k+1), make([]int, k+1)
    f0[0], f1[0] = 1, 1
    for i := 1; i < n; i++ {
        g0, g1 := make([]int, k+1), make([]int, k+1)
        for j := 0; j <= k; j++ {
            prev1 := 0
            if j > 0 { prev1 = f1[j-1] }
            g0[j] = (f0[j] + prev1) % MOD
            g1[j] = (f0[j] + f1[j] + prev1) % MOD
        }
        f0, f1 = g0, g1
    }
    return f0[k]
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [4, 9, 11, 12],
    lineMap: { entry: 1, init: 4, iter: 9, swap: 11, return: 12 },
    code: `def numberOfSets(n: int, k: int) -> int:
    MOD = 10**9 + 7
    f0, f1 = [0] * (k + 1), [0] * (k + 1)
    f0[0] = f1[0] = 1
    for _ in range(1, n):
        g0, g1 = [0] * (k + 1), [0] * (k + 1)
        for j in range(k + 1):
            prev1 = f1[j - 1] if j > 0 else 0
            g0[j] = (f0[j] + prev1) % MOD
            g1[j] = (f0[j] + f1[j] + prev1) % MOD
        f0, f1 = g0, g1
    return f0[k]`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 9, 12, 14],
    lineMap: { entry: 1, init: 4, iter: 9, swap: 12, return: 14 },
    code: `int numberOfSets(int n, int k) {
    constexpr long long MOD = 1'000'000'007;
    vector<long long> f0(k + 1, 0), f1(k + 1, 0);
    f0[0] = f1[0] = 1;
    for (int i = 1; i < n; ++i) {
        vector<long long> g0(k + 1, 0), g1(k + 1, 0);
        for (int j = 0; j <= k; ++j) {
            long long prev1 = j > 0 ? f1[j - 1] : 0;
            g0[j] = (f0[j] + prev1) % MOD;
            g1[j] = (f0[j] + f1[j] + prev1) % MOD;
        }
        f0 = move(g0); f1 = move(g1);
    }
    return (int)f0[k];
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [4, 9, 12, 14],
    lineMap: { entry: 1, init: 4, iter: 9, swap: 12, return: 14 },
    code: `public int numberOfSets(int n, int k) {
    final long MOD = 1_000_000_007L;
    long[] f0 = new long[k + 1], f1 = new long[k + 1];
    f0[0] = 1; f1[0] = 1;
    for (int i = 1; i < n; i++) {
        long[] g0 = new long[k + 1], g1 = new long[k + 1];
        for (int j = 0; j <= k; j++) {
            long prev1 = j > 0 ? f1[j - 1] : 0;
            g0[j] = (f0[j] + prev1) % MOD;
            g1[j] = (f0[j] + f1[j] + prev1) % MOD;
        }
        f0 = g0; f1 = g1;
    }
    return (int) f0[k];
}`,
  },
];

// Fix Go lineMap to match exact lines of CODE_1621[0]:
// 1: func, 2: MOD, 3: f0/f1, 4: f0[0]=1, 5: for i, 6: g0/g1, 7: for j, 8: prev1, 9: if j>0, 10: g0[j], 11: g1[j], 12: }, 13: f0,f1=g0,g1, 14: }, 15: return f0[k]
CODE_1621[0].breakpoints = [4, 10, 13, 15];
CODE_1621[0].lineMap = { entry: 1, init: 4, iter: 10, swap: 13, return: 15 };

function generateTrace1621(inputs: Record<string, string>): V2TraceFrame[] {
  const n = parseIntValue(inputs.n ?? '', 2, 40);
  const k = parseIntValue(inputs.k ?? '', 1, 39);
  if (n === null || k === null || k >= n) {
    return invalidFrame('请输入满足 $2 \\le n \\le 40$ 且 $1 \\le k \\le n - 1$ 的整数，例如 `n = 4, k = 2`。');
  }

  let f0 = Array<number>(k + 1).fill(0);
  let f1 = Array<number>(k + 1).fill(0);
  f0[0] = 1;
  f1[0] = 1;
  const steps: V2TraceFrame[] = [];

  const renderStateChips = (arr0: number[], arr1: number[], highlightK = false): LinearChipItem[] =>
    arr0.map((v, j) => ({
      value: String(v),
      sub: `j=${j} | f1=${arr1[j]}`,
      tone: highlightK && j === k ? 'emerald' : v > 0 ? 'sky' : 'neutral',
      pointer: j === k ? 'k' : undefined,
    }));

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `n=${n}, k=${k}`,
      caption: `在 $n = ${n}$ 个整数点 $0..${n - 1}$ 上选恰好 $k = ${k}$ 条不重叠（可共端点）线段，求方案数（模 $10^9 + 7$）。`,
      vars: [
        { name: 'n', value: String(n), changed: true },
        { name: 'k', value: String(k), changed: true },
      ],
    },
    legend: [
      { label: '已闭合 j 段 f0[j]', tone: 'sky' },
      { label: '目标 f0[k]', tone: 'emerald' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '0/1 状态机转移',
      equationTex: 'g_0[j] = f_0[j] + f_1[j-1], \\qquad g_1[j] = f_0[j] + f_1[j] + f_1[j-1]',
      sequence: renderStateChips(f0, f1),
      cards: [
        { label: '闭式等价公式', value: `C(${n + k - 1}, ${2 * k})`, sub: '隔板法组合恒等式' },
      ],
    }),
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化点 0',
      lineKey: 'init',
      inlay: 'f0[0]=1, f1[0]=1',
      caption: `在点 $0$ 处：不选起点对应 $f_0[0] = 1$，以点 $0$ 开头但尚未闭合对应 $f_1[0] = 1$。`,
      vars: [
        { name: 'f0[0]', value: '1', changed: true, tone: 'sky' },
        { name: 'f1[0]', value: '1', changed: true, tone: 'sky' },
      ],
    },
    visual: makeMathVisual('math-state', {
      equationLabel: '点 0 初始态',
      equationTex: 'f_0[0] = 1, \\quad f_1[0] = 1',
      sequence: renderStateChips(f0, f1),
      cards: [
        { label: '当前点 i', value: '0', tone: 'sky' },
        { label: 'f0[k]', value: String(f0[k]) },
      ],
    }),
  });

  for (let i = 1; i < n; i++) {
    const g0 = Array<number>(k + 1).fill(0);
    const g1 = Array<number>(k + 1).fill(0);
    for (let j = 0; j <= k; j++) {
      const prev1 = j > 0 ? f1[j - 1] : 0;
      g0[j] = (f0[j] + prev1) % MOD;
      g1[j] = (f0[j] + f1[j] + prev1) % MOD;
    }
    f0 = g0;
    f1 = g1;

    const shouldEmit = n <= 8 || i <= 3 || i >= n - 3 || i % 5 === 0;
    if (shouldEmit) {
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `扫描点 i = ${i}`,
          lineKey: 'swap',
          inlay: `i=${i}: f0[${k}]=${f0[k]}`,
          caption: `处理点 $i = ${i}$：更新所有 $j \\in [0, ${k}]$ 的闭合数 $f_0[j]$（空过/收尾）与未闭合数 $f_1[j]$（开新/延续/共端点收尾再开新），当前 $f_0[${k}] = ${f0[k]}$。`,
          vars: [
            { name: 'i', value: String(i), changed: true, tone: 'sky' },
            { name: `f0[${k}]`, value: String(f0[k]), changed: true, tone: f0[k] > 0 ? 'emerald' : 'neutral' },
            { name: `f1[${k}]`, value: String(f1[k]) },
          ],
        },
        badges: [
          { label: '点 i', value: String(i), tone: 'sky' },
          { label: `f0[${k}]`, value: String(f0[k]), tone: 'emerald' },
        ],
        visual: makeMathVisual('math-state', {
          equationLabel: `点 i = ${i} 状态推进`,
          equationTex: `i = ${i}:\\; f_0[${k}] = ${f0[k]}, \\quad f_1[${k}] = ${f1[k]}`,
          sequence: renderStateChips(f0, f1, true),
          cards: [
            { label: `f0[${k}] (已完成 ${k} 段)`, value: String(f0[k]), tone: 'emerald' },
            { label: `f1[${Math.max(0, k - 1)}] (待闭合)`, value: String(f1[Math.max(0, k - 1)]), tone: 'sky' },
          ],
        }),
      });
    }
  }

  const ans = f0[k];
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `扫描完所有 $n = ${n}$ 个点，共得 $f_0[${k}] = ${ans}$ 种方案（等价于 $\\binom{${n + k - 1}}{${2 * k}} \\bmod (10^9 + 7)$）。`,
      returnValue: String(ans),
      vars: [{ name: `f0[${k}]`, value: String(ans), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
    visual: makeMathVisual('math-state', {
      equationLabel: '最终计数',
      equationTex: `f_0[${k}] = \\binom{${n + k - 1}}{${2 * k}} \\bmod (10^9 + 7) = ${ans}`,
      sequence: renderStateChips(f0, f1, true),
      cards: [
        { label: '方案数 f0[k]', value: String(ans), tone: 'emerald' },
        { label: '组合恒等式', value: `C(${n + k - 1}, ${2 * k})`, tone: 'sky' },
      ],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_1621: V2ProblemSpec = {
  id: 1621,
  archetype: '状态机计数 DP',
  triggerCue: '看到「在 $n$ 个点上画恰好 $k$ 条不重叠且可共端点的线段、求方案数取模」，优先想到**带未闭合标志的状态机 DP**（可进一步化为组合数 $\\binom{n+k-1}{2k}$）。',
  summary: '维护 $f_0[j]$（已闭合 $j$ 段、手中无未闭合线段）与 $f_1[j]$（已闭合 $j$ 段、手中正有一条未闭合线段），逐点 $O(1)$ 转移，总复杂度 $O(nk)$、空间 $O(k)$。',
  timeTex: 'O(nk)',
  spaceTex: 'O(k)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举最后一条线段的起点为什么是 $O(n^2 k)$？',
      lead: '若直接定义 $\\text{dp}[i][j]$ 为前 $i$ 个点选 $j$ 条线段的方案数，计算以 $i$ 结尾的新线段需要枚举所有起点 $p < i$ 并求和，导致总时间 $O(n^2 k)$ 在 $n = 1000$ 时超时。',
      bullets: [
        '瓶颈在于每次都要对所有可能起点 $p < i$ 重新求和。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '引入 0/1 标志把「枚举起点求和」压缩为 $O(1)$ 转移',
      lead: '将状态拆为「当前无未闭合线段」$f_0[j]$ 与「当前有一条已开头未闭合线段」$f_1[j]$。延续一条未闭合线段等价于把此前所有合法起点自然累加在一起。',
      bullets: [
        '在点 $i$ 处允许「刚收尾第 $j$ 条线段的同时立刻开启下一条」，恰好刻画相邻线段可以共享端点。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '逐点双数组滚动更新，亦可隔板法一步写为 $\\binom{n+k-1}{2k}$',
      lead: '初始 $f_0[0] = f_1[0] = 1$（点 $0$ 可空过也可作起点），从点 $1$ 到 $n-1$ 按状态机递推，最终取 $f_0[k]$。',
      formula: 'g_0[j] = f_0[j] + f_1[j-1], \\qquad g_1[j] = f_0[j] + f_1[j] + f_1[j-1]',
      formulaCaption: '从组合视角看，将 $k$ 条线段跨度与 $k+1$ 个空隙分配给 $n-1$ 个间隔，答案严格等于 $\\binom{n+k-1}{2k} \\bmod (10^9 + 7)$。',
      bullets: [
        '使用两行滚动数组仅需 $O(k)$ 额外空间，清晰对应「空过 / 收尾 / 开新 / 延续 / 共端点衔接」五种动作。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '漏掉点 0 作起点的初始化',
      detail: '点 $0$ 可以直接作为第一条线段的左端点，因此除了 `f0[0] = 1`，还必须初始化 `f1[0] = 1`。',
    },
    {
      label: '共端点转移来自 $f_1[j-1]$',
      detail: '在点 $i$ 同时完成第 $j$ 条线段并开启第 $j+1$ 条线段时，已完成段数恰好增加 $1$，必须从 `f1[j - 1]` 转移到 `g1[j]`。',
    },
  ],
  statement: {
    description: [
      '给你一维数轴上坐标为 $0, 1, \\dots, n-1$ 的 $n$ 个点，请你找出恰好画 $k$ 条**不重叠**且每条至少覆盖两个整数点的线段的方案数（相邻线段端点可以重合），对 $10^9 + 7$ 取模。',
    ],
    examples: [
      { input: 'n = 4, k = 2', output: '5', explanation: '共 $5$ 种方案：$(0,2)(2,3)$、$(0,1)(1,3)$、$(0,1)(2,3)$、$(1,2)(2,3)$、$(0,1)(1,2)$。' },
      { input: 'n = 3, k = 1', output: '3', explanation: '$(0,1)$、$(0,2)$、$(1,2)$ 共 $3$ 种。' },
      { input: 'n = 30, k = 7', output: '796297179', explanation: '总方案数 $3796297200 \\bmod (10^9 + 7) = 796297179$。' },
    ],
    constraints: ['$2 \\le n \\le 1000$', '$1 \\le k \\le n - 1$'],
  },
  engine: 'dp-2d',
  inputFields: [
    { key: 'n', label: 'n', widthClass: 'w-20', placeholder: '4', maxLength: 3 },
    { key: 'k', label: 'k', widthClass: 'w-20', placeholder: '2', maxLength: 3 },
  ],
  presets: [
    { id: 'ex1', label: 'n=4, k=2', inputs: { n: '4', k: '2' }, expectedReturn: '5' },
    { id: 'ex2', label: 'n=3, k=1', inputs: { n: '3', k: '1' }, expectedReturn: '3' },
    { id: 'ex3', label: 'n=30, k=7', inputs: { n: '30', k: '7' }, expectedReturn: '796297179' },
  ],
  invalidMessage: '请输入 2 <= n <= 40 且 1 <= k <= n - 1 的整数。',
  codeSpecs: CODE_1621,
  generateTrace: generateTrace1621,
};

/* ============================================================================
 * 2060. 同源字符串检测 — Length-Delta Memoized DFS
 * ============================================================================ */

const CODE_2060: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 11, 18, 26],
    lineMap: { entry: 1, base: 5, num1: 11, num2: 18, charStep: 26, fail: 30, return: 33 },
    code: `func possiblyEquals(s1 string, s2 string) bool {
    type state struct{ i, j, delta int }
    failed := map[state]bool{}
    isDig := func(c byte) bool { return c >= '1' && c <= '9' }
    var dfs func(i, j, delta int) bool
    dfs = func(i, j, delta int) bool {
        if i == len(s1) && j == len(s2) { return delta == 0 }
        key := state{i, j, delta}
        if failed[key] { return false }
        if delta <= 0 && i < len(s1) && isDig(s1[i]) {
            cnt := 0
            for e := i; e < len(s1) && isDig(s1[e]); e++ {
                cnt = cnt*10 + int(s1[e]-'0')
                if dfs(e+1, j, delta+cnt) { return true }
            }
        }
        if delta >= 0 && j < len(s2) && isDig(s2[j]) {
            cnt := 0
            for e := j; e < len(s2) && isDig(s2[e]); e++ {
                cnt = cnt*10 + int(s2[e]-'0')
                if dfs(i, e+1, delta-cnt) { return true }
            }
        }
        if delta < 0 && i < len(s1) && !isDig(s1[i]) {
            if dfs(i+1, j, delta+1) { return true }
        } else if delta > 0 && j < len(s2) && !isDig(s2[j]) {
            if dfs(i, j+1, delta-1) { return true }
        } else if delta == 0 && i < len(s1) && j < len(s2) && s1[i] == s2[j] && !isDig(s1[i]) {
            if dfs(i+1, j+1, 0) { return true }
        }
        failed[key] = true
        return false
    }
    return dfs(0, 0, 0)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 11, 17, 23],
    lineMap: { entry: 1, base: 5, num1: 11, num2: 17, charStep: 23, fail: 27, return: 28 },
    code: `def possiblyEquals(s1: str, s2: str) -> bool:
    n, m = len(s1), len(s2)
    failed = set()
    def dfs(i: int, j: int, delta: int) -> bool:
        if i == n and j == m: return delta == 0
        if (i, j, delta) in failed: return False
        a = s1[i] if i < n else ""
        b = s2[j] if j < m else ""
        if delta <= 0 and a.isdigit():
            cnt = 0
            for e in range(i, n):
                if not s1[e].isdigit(): break
                cnt = cnt * 10 + int(s1[e])
                if dfs(e + 1, j, delta + cnt): return True
        if delta >= 0 and b.isdigit():
            cnt = 0
            for e in range(j, m):
                if not s2[e].isdigit(): break
                cnt = cnt * 10 + int(s2[e])
                if dfs(i, e + 1, delta - cnt): return True
        if delta < 0 and a and not a.isdigit():
            if dfs(i + 1, j, delta + 1): return True
        elif delta > 0 and b and not b.isdigit():
            if dfs(i, j + 1, delta - 1): return True
        elif delta == 0 and a and a == b and not a.isdigit():
            if dfs(i + 1, j + 1, 0): return True
        failed.add((i, j, delta)); return False
    return dfs(0, 0, 0)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 12, 18, 24],
    lineMap: { entry: 1, base: 6, num1: 12, num2: 18, charStep: 24, fail: 28, return: 30 },
    code: `bool possiblyEquals(string s1, string s2) {
    int n = s1.size(), m = s2.size();
    unordered_set<int> failed;
    auto isDig = [](char c) { return c >= '1' && c <= '9'; };
    function<bool(int, int, int)> dfs = [&](int i, int j, int delta) -> bool {
        if (i == n && j == m) return delta == 0;
        int key = (i * 41 + j) * 1999 + delta + 999;
        if (failed.count(key)) return false;
        if (delta <= 0 && i < n && isDig(s1[i])) {
            int cnt = 0;
            for (int e = i; e < n && isDig(s1[e]); ++e) {
                cnt = cnt * 10 + (s1[e] - '0');
                if (dfs(e + 1, j, delta + cnt)) return true;
            }
        }
        if (delta >= 0 && j < m && isDig(s2[j])) {
            int cnt = 0;
            for (int e = j; e < m && isDig(s2[e]); ++e) {
                cnt = cnt * 10 + (s2[e] - '0');
                if (dfs(i, e + 1, delta - cnt)) return true;
            }
        }
        if (delta < 0 && i < n && !isDig(s1[i])) {
            if (dfs(i + 1, j, delta + 1)) return true;
        } else if (delta > 0 && j < m && !isDig(s2[j])) {
            if (dfs(i, j + 1, delta - 1)) return true;
        } else if (delta == 0 && i < n && j < m && s1[i] == s2[j] && !isDig(s1[i])) {
            if (dfs(i + 1, j + 1, 0)) return true;
        }
        failed.insert(key); return false;
    };
    return dfs(0, 0, 0);
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [6, 12, 18, 24],
    lineMap: { entry: 1, base: 6, num1: 12, num2: 18, charStep: 24, fail: 28, return: 2 },
    code: `public boolean possiblyEquals(String s1, String s2) {
    return dfs(s1, s2, 0, 0, 0, new HashSet<>());
}
private boolean dfs(String s1, String s2, int i, int j, int delta, Set<Integer> failed) {
    int n = s1.length(), m = s2.length();
    if (i == n && j == m) return delta == 0;
    int key = (i * 41 + j) * 1999 + delta + 999;
    if (failed.contains(key)) return false;
    if (delta <= 0 && i < n && Character.isDigit(s1.charAt(i))) {
        int cnt = 0;
        for (int e = i; e < n && Character.isDigit(s1.charAt(e)); e++) {
            cnt = cnt * 10 + (s1.charAt(e) - '0');
            if (dfs(s1, s2, e + 1, j, delta + cnt, failed)) return true;
        }
    }
    if (delta >= 0 && j < m && Character.isDigit(s2.charAt(j))) {
        int cnt = 0;
        for (int e = j; e < m && Character.isDigit(s2.charAt(e)); e++) {
            cnt = cnt * 10 + (s2.charAt(e) - '0');
            if (dfs(s1, s2, i, e + 1, delta - cnt, failed)) return true;
        }
    }
    if (delta < 0 && i < n && !Character.isDigit(s1.charAt(i))) {
        if (dfs(s1, s2, i + 1, j, delta + 1, failed)) return true;
    } else if (delta > 0 && j < m && !Character.isDigit(s2.charAt(j))) {
        if (dfs(s1, s2, i, j + 1, delta - 1, failed)) return true;
    } else if (delta == 0 && i < n && j < m && s1.charAt(i) == s2.charAt(j) && !Character.isDigit(s1.charAt(i))) {
        if (dfs(s1, s2, i + 1, j + 1, 0, failed)) return true;
    }
    failed.add(key); return false;
}`,
  },
];

// Verify exact line numbers for CODE_2060:
// Go: 1:func, 7:if i==len, 11:cnt:=0, 18:cnt:=0, 25:if dfs(i+1, 31:failed[key]=true, 34:return dfs(0,0,0)
CODE_2060[0].breakpoints = [7, 11, 18, 25, 34];
CODE_2060[0].lineMap = { entry: 1, base: 7, num1: 11, num2: 18, charStep: 25, fail: 31, return: 34 };
// C++: 1:bool, 6:if(i==n, 10:int cnt=0, 17:int cnt=0, 24:if(dfs(i+1, 30:failed.insert, 32:return dfs(0,0,0)
CODE_2060[2].breakpoints = [6, 10, 17, 24, 32];
CODE_2060[2].lineMap = { entry: 1, base: 6, num1: 10, num2: 17, charStep: 24, fail: 30, return: 32 };
// Java: 1:pub, 2:return dfs, 6:if(i==n, 10:int cnt=0, 17:int cnt=0, 24:if(dfs, 30:failed.add
CODE_2060[3].breakpoints = [6, 10, 17, 24, 2];
CODE_2060[3].lineMap = { entry: 1, base: 6, num1: 10, num2: 17, charStep: 24, fail: 30, return: 2 };

function generateTrace2060(inputs: Record<string, string>): V2TraceFrame[] {
  const s1 = (inputs.s1 ?? '').trim();
  const s2 = (inputs.s2 ?? '').trim();
  const validEnc = (s: string) => /^[a-z1-9]{1,25}$/.test(s) && !/[1-9]{4}/.test(s);
  if (!validEnc(s1) || !validEnc(s2)) {
    return invalidFrame('请输入合法编码串（仅含小写字母与 `1-9`，长度 $1..25$，连续数字至多 $3$ 位）。');
  }

  const n = s1.length;
  const m = s2.length;
  const isDig = (c: string) => c >= '1' && c <= '9';
  const failed = new Set<string>();
  const steps: V2TraceFrame[] = [];
  const MAX_RECORDED = 26;

  const makeSeq = (i: number, j: number): LinearChipItem[] => {
    const w1Start = Math.max(0, Math.min(i - 2, n - 6));
    const w1End = Math.min(n, w1Start + 6);
    const w2Start = Math.max(0, Math.min(j - 2, m - 6));
    const w2End = Math.min(m, w2Start + 6);
    const items: LinearChipItem[] = [];
    for (let p = w1Start; p < w1End; p++) {
      items.push({
        value: s1[p],
        sub: `s1[${p}]`,
        tone: p === i ? 'sky' : p < i ? 'emerald' : 'neutral',
        pointer: p === i ? 'i' : undefined,
      });
    }
    items.push({ value: '|', sub: 'sep', tone: 'neutral' });
    for (let q = w2Start; q < w2End; q++) {
      items.push({
        value: s2[q],
        sub: `s2[${q}]`,
        tone: q === j ? 'pink' : q < j ? 'emerald' : 'neutral',
        pointer: q === j ? 'j' : undefined,
      });
    }
    return items;
  };

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `s1="${s1}", s2="${s2}"`,
      caption: `检测编码串 $s_1 = \\text{"${s1}"}$ 与 $s_2 = \\text{"${s2}"}$ 能否由同一原串编码得到；状态为 $(i, j, \\delta)$，其中 $\\delta = L_1 - L_2$。`,
      vars: [
        { name: 's1', value: `"${s1}"`, changed: true },
        { name: 's2', value: `"${s2}"`, changed: true },
      ],
    },
    legend: [
      { label: 's1 当前位置 i', tone: 'sky' },
      { label: 's2 当前位置 j', tone: 'pink' },
      { label: '已对齐消耗', tone: 'emerald' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '长度差记忆化搜索',
      equationTex: '\\delta = L_1 - L_2, \\qquad \\text{接受条件：} i = n,\\; j = m,\\; \\delta = 0',
      sequence: makeSeq(0, 0),
      cards: [
        { label: '起始状态', value: '(0, 0, δ=0)', tone: 'sky' },
        { label: '策略', value: '只推进落后侧', sub: '避免展开原串' },
      ],
    }),
  });

  const record = (
    lineKey: string,
    stageLabel: string,
    i: number,
    j: number,
    delta: number,
    caption: string,
    inlay: string,
    tone: 'sky' | 'pink' | 'emerald' = 'sky'
  ) => {
    if (steps.length >= MAX_RECORDED) return;
    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel,
        lineKey,
        inlay,
        caption,
        vars: [
          { name: 'i, j', value: `(${i}, ${j})`, changed: true, tone: 'sky' },
          { name: 'delta', value: String(delta), changed: true, tone: delta === 0 ? 'emerald' : 'sky' },
          { name: 'failed.size', value: String(failed.size) },
        ],
      },
      badges: [
        { label: 'i, j', value: `${i}, ${j}`, tone: 'sky' },
        { label: 'δ', value: String(delta), tone: delta === 0 ? 'emerald' : 'pink' },
      ],
      visual: makeMathVisual('math-state', {
        equationLabel: stageLabel,
        equationTex: `\\text{dfs}(${i},\\; ${j},\\; \\delta = ${delta})`,
        sequence: makeSeq(i, j),
        cards: [
          { label: '长度差 δ = L1 − L2', value: String(delta), sub: delta > 0 ? 's1 领先 (s2 追赶)' : delta < 0 ? 's2 领先 (s1 追赶)' : '两侧对齐', tone },
          { label: '已剪枝失败态', value: String(failed.size) },
        ],
      }),
    });
  };

  const dfs = (i: number, j: number, delta: number): boolean => {
    if (i === n && j === m) {
      if (delta === 0) {
        record('base', '对齐终点', i, j, delta, `两侧均读完且 $\\delta = 0$，成功匹配到同源原串！`, 'i==n && j==m && δ==0', 'emerald');
      }
      return delta === 0;
    }
    const key = `${i},${j},${delta}`;
    if (failed.has(key)) return false;

    if (delta <= 0 && i < n && isDig(s1[i])) {
      let cnt = 0;
      for (let e = i; e < n && isDig(s1[e]); e++) {
        cnt = cnt * 10 + Number(s1[e]);
        record('num1', 's1 解析数字', i, j, delta, `落后侧 $s_1[${i}..${e}]$ 读作长度 $${cnt}$，转移至 $(${e + 1}, ${j}, \\delta = ${delta + cnt})$。`, `s1[${i}..${e}]=${cnt} -> δ=${delta + cnt}`);
        if (dfs(e + 1, j, delta + cnt)) return true;
      }
    }
    if (delta >= 0 && j < m && isDig(s2[j])) {
      let cnt = 0;
      for (let e = j; e < m && isDig(s2[e]); e++) {
        cnt = cnt * 10 + Number(s2[e]);
        record('num2', 's2 解析数字', i, j, delta, `落后侧 $s_2[${j}..${e}]$ 读作长度 $${cnt}$，转移至 $(${i}, ${e + 1}, \\delta = ${delta - cnt})$。`, `s2[${j}..${e}]=${cnt} -> δ=${delta - cnt}`);
        if (dfs(i, e + 1, delta - cnt)) return true;
      }
    }

    if (delta < 0 && i < n && !isDig(s1[i])) {
      record('charStep', 's1 字母填通配', i, j, delta, `$s_2$ 领先 $${-delta}$ 位，$s_1[${i}] = \\text{'${s1[i]}'}$ 消耗 $1$ 个通配位，$\\delta \\to ${delta + 1}$。`, `consume '${s1[i]}' -> δ=${delta + 1}`);
      if (dfs(i + 1, j, delta + 1)) return true;
    } else if (delta > 0 && j < m && !isDig(s2[j])) {
      record('charStep', 's2 字母填通配', i, j, delta, `$s_1$ 领先 $${delta}$ 位，$s_2[${j}] = \\text{'${s2[j]}'}$ 消耗 $1$ 个通配位，$\\delta \\to ${delta - 1}$。`, `consume '${s2[j]}' -> δ=${delta - 1}`);
      if (dfs(i, j + 1, delta - 1)) return true;
    } else if (delta === 0 && i < n && j < m && s1[i] === s2[j] && !isDig(s1[i])) {
      record('charStep', '对齐字符匹配', i, j, delta, `两侧对齐且 $s_1[${i}] = s_2[${j}] = \\text{'${s1[i]}'}$，同步前进至 $(${i + 1}, ${j + 1}, 0)$。`, `'${s1[i]}' == '${s2[j]}'`, 'emerald');
      if (dfs(i + 1, j + 1, 0)) return true;
    }

    failed.add(key);
    record('fail', '剪枝失败状态', i, j, delta, `状态 $(${i}, ${j}, \\delta = ${delta})$ 所有分支均不可行，记入 $\\text{failed}$ 避免重复搜索。`, `failed.add(${i},${j},${delta})`, 'pink');
    return false;
  };

  const ans = dfs(0, 0, 0);
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `记忆化搜索结束：${ans ? '存在' : '不存在'}能同时编码为 $s_1$ 与 $s_2$ 的原字符串，返回 \`${ans}\`。`,
      returnValue: String(ans),
      vars: [
        { name: 'failed.size', value: String(failed.size) },
        { name: 'return', value: String(ans), changed: true, tone: ans ? 'emerald' : 'pink' },
      ],
    },
    badges: [{ label: 'return', value: String(ans), tone: ans ? 'emerald' : 'pink' }],
    visual: makeMathVisual('math-state', {
      equationLabel: '最终结论',
      equationTex: `\\text{possiblyEquals}(\\text{"${s1}"},\\; \\text{"${s2}"}) = \\text{${ans}}`,
      sequence: makeSeq(ans ? n : 0, ans ? m : 0),
      cards: [
        { label: '判定结果', value: String(ans), tone: ans ? 'emerald' : 'pink' },
        { label: '失败态缓存数', value: String(failed.size) },
      ],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_2060: V2ProblemSpec = {
  id: 2060,
  archetype: '长度差记忆化 DP',
  triggerCue: '看到「两个含连续数字长度编码的字符串判断是否可能来自同一原串」，优先想到**三元组 $(i, j, \\delta)$ 记忆化搜索**，用已解释长度差 $\\delta = L_1 - L_2$ 抵消通配位。',
  summary: '不展开原串，只记录两个下标 $(i, j)$ 及两侧已解释长度差 $\\delta = L_1 - L_2$；始终优先推进落后侧的数字前缀或字母，以记忆化剪枝避免重复状态。',
  timeTex: 'O(nmD)',
  spaceTex: 'O(nmD)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '把连续数字全部展开成通配符再比对为什么会爆炸？',
      lead: '每段 $3$ 位数字（如 `123`）有 $4$ 种切分方式且展开长度可达 $999$，两串各自展开后逐位比对会引发组合与长度双重爆炸。',
      bullets: [
        '其实已重叠的部分根本不需要保存具体字符，只需知道谁领先了多少个通配位。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '用长度差 $\\delta = L_1 - L_2$ 精准概括全部未对齐通配位',
      lead: '因为只有读取数字才会产生长度差，领先侧多出来的 $|\\delta|$ 个位置必定全是任意通配符。只要一直推进落后侧去消耗或反超 $\\delta$，任何合法对齐方案都能被唯一归约。',
      bullets: [
        '单个数字至多 $3$ 位（$\\le 999$），每次只给非正差值加正数或给非负差值减正数，因此 $|\\delta| \\le 999$ 有严格上界。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '三元组 $(i, j, \\delta)$ 记忆化搜索，终点要求 $i=n, j=m, \\delta=0$',
      lead: '对齐（$\\delta = 0$）时若两侧均为字母必须相等并同步前进；落后侧遇数字枚举 $1\\sim 3$ 位前缀，遇字母消耗 $1$ 个通配位；失败状态记入哈希表剪枝。',
      formula: '\\text{state} = (i,\\; j,\\; \\delta), \\quad |\\delta| \\le 999, \\quad \\text{accept} \\iff i = n \\land j = m \\land \\delta = 0',
      formulaCaption: '状态空间严格受限于 $(n+1)(m+1) \\times 1999$，命中任一可行分支立即短路返回 `true`。',
      bullets: [
        '允许落后侧读入更长数字直接跨越 $\\delta = 0$ 成为新领先侧，完整覆盖错位交错的编码切分。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '不能只按整段或逐位读取数字',
      detail: '例如 `"l123e"` 与 `"44"` 需要将 `123` 切分为 `1+2+3=6` 且将 `44` 切分为 `4+4=8`，而 `"i18n"` 需要整体读作 `18`，必须枚举所有数字前缀。',
    },
    {
      label: '一侧读完时另一侧仍可继续消耗通配位',
      detail: '如 `"1"` 与 `"z"`，$s_1$ 读完 `1` 后到达末尾且 $\\delta = 1$，此时还需让 $s_2$ 消耗 `z` 将 $\\delta$ 归零，切勿在单侧越界时直接判 `false`。',
    },
  ],
  statement: {
    description: [
      '原字符串可被切分为若干非空子串，部分子串替换为其十进制长度后拼接成编码串（不含分隔符）。',
      '给定两个编码串 $s_1, s_2$，判断是否存在同一个仅含小写字母的原串能分别编码成 $s_1$ 与 $s_2$。',
    ],
    examples: [
      { input: 's1 = "internationalization", s2 = "i18n"', output: 'true', explanation: '中间 $18$ 个字符折叠为数字 `18`。' },
      { input: 's1 = "l123e", s2 = "44"', output: 'true', explanation: '原串 `"leetcode"` 可编码为 `l`+`1`+`2`+`3`+`e` 或 `4`+`4`。' },
      { input: 's1 = "a5b", s2 = "c5b"', output: 'false', explanation: '首字符同时要求为 `a` 与 `c`，矛盾。' },
    ],
    constraints: ['$1 \\le s_1.\\text{length}, s_2.\\text{length} \\le 40$', '仅含小写字母与数字 `1`–`9`', '连续数字至多 $3$ 位'],
  },
  engine: 'dp-2d',
  inputFields: [
    { key: 's1', label: 's1', widthClass: 'w-40', placeholder: 'l123e', maxLength: 25 },
    { key: 's2', label: 's2', widthClass: 'w-32', placeholder: '44', maxLength: 25 },
  ],
  presets: [
    { id: 'ex1', label: 'internationalization / i18n', inputs: { s1: 'internationalization', s2: 'i18n' }, expectedReturn: 'true' },
    { id: 'ex2', label: 'l123e / 44', inputs: { s1: 'l123e', s2: '44' }, expectedReturn: 'true' },
    { id: 'ex3', label: 'a5b / c5b', inputs: { s1: 'a5b', s2: 'c5b' }, expectedReturn: 'false' },
  ],
  invalidMessage: '请输入仅含小写字母和数字 1-9 的编码串（长度 1..25，连续数字至多 3 位）。',
  codeSpecs: CODE_2060,
  generateTrace: generateTrace2060,
};

/* ============================================================================
 * 2472. 不重叠回文子字符串的最大数目 — Shrink Lemma + Activity Selection
 * ============================================================================ */

const CODE_2472: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [9, 12, 15, 21],
    lineMap: { entry: 1, init: 9, pickK: 12, pickK1: 15, skip: 18, return: 21 },
    code: `func maxPalindromes(s string, k int) int {
    isPal := func(l, r int) bool {
        for l < r {
            if s[l] != s[r] { return false }
            l, r = l+1, r-1
        }
        return true
    }
    n, ans, i := len(s), 0, 0
    for i+k <= n {
        if isPal(i, i+k-1) {
            ans++; i += k
        } else if i+k+1 <= n && isPal(i, i+k) {
            ans++; i += k + 1
        } else {
            i++
        }
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [7, 10, 12, 15],
    lineMap: { entry: 1, init: 7, pickK: 10, pickK1: 12, skip: 14, return: 15 },
    code: `def maxPalindromes(s: str, k: int) -> int:
    def is_pal(l: int, r: int) -> bool:
        while l < r:
            if s[l] != s[r]: return False
            l, r = l + 1, r - 1
        return True
    n, ans, i = len(s), 0, 0
    while i + k <= n:
        if is_pal(i, i + k - 1):
            ans += 1; i += k
        elif i + k + 1 <= n and is_pal(i, i + k):
            ans += 1; i += k + 1
        else:
            i += 1
    return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 9, 11, 15],
    lineMap: { entry: 1, init: 6, pickK: 9, pickK1: 11, skip: 13, return: 15 },
    code: `int maxPalindromes(string s, int k) {
    auto isPal = [&](int l, int r) {
        while (l < r) if (s[l++] != s[r--]) return false;
        return true;
    };
    int n = s.size(), ans = 0, i = 0;
    while (i + k <= n) {
        if (isPal(i, i + k - 1)) {
            ++ans; i += k;
        } else if (i + k + 1 <= n && isPal(i, i + k)) {
            ++ans; i += k + 1;
        } else {
            ++i;
        }
    }
    return ans;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [2, 5, 7, 11],
    lineMap: { entry: 1, init: 2, pickK: 5, pickK1: 7, skip: 9, return: 11 },
    code: `public int maxPalindromes(String s, int k) {
    int n = s.length(), ans = 0, i = 0;
    while (i + k <= n) {
        if (isPal(s, i, i + k - 1)) {
            ans++; i += k;
        } else if (i + k + 1 <= n && isPal(s, i, i + k)) {
            ans++; i += k + 1;
        } else {
            i++;
        }
    }
    return ans;
}
private boolean isPal(String s, int l, int r) {
    while (l < r) if (s.charAt(l++) != s.charAt(r--)) return false;
    return true;
}`,
  },
];

// Fix Go exact lines: 9:n,ans,i, 12:ans++; i+=k, 14:ans++; i+=k+1, 16:i++, 19:return ans
CODE_2472[0].breakpoints = [9, 12, 14, 19];
CODE_2472[0].lineMap = { entry: 1, init: 9, pickK: 12, pickK1: 14, skip: 16, return: 19 };
// Fix C++ exact lines: 6:int n, 9:++ans; i+=k, 11:++ans; i+=k+1, 13:++i, 16:return ans
CODE_2472[2].breakpoints = [6, 9, 11, 16];
CODE_2472[2].lineMap = { entry: 1, init: 6, pickK: 9, pickK1: 11, skip: 13, return: 16 };
// Fix Java exact lines: 2:int n, 5:ans++; i+=k, 7:ans++; i+=k+1, 9:i++, 12:return ans
CODE_2472[3].breakpoints = [2, 5, 7, 12];
CODE_2472[3].lineMap = { entry: 1, init: 2, pickK: 5, pickK1: 7, skip: 9, return: 12 };

function generateTrace2472(inputs: Record<string, string>): V2TraceFrame[] {
  const s = (inputs.s ?? '').trim();
  const k = parseIntValue(inputs.k ?? '', 1, 16);
  if (!/^[a-z]{1,16}$/.test(s) || k === null || k > s.length) {
    return invalidFrame('请输入 $1 \\le k \\le |s| \\le 16$ 的小写字母串与整数 $k$，例如 `s = abaccdbbd, k = 3`。');
  }

  const isPal = (l: number, r: number): boolean => {
    while (l < r) {
      if (s[l] !== s[r]) return false;
      l++;
      r--;
    }
    return true;
  };

  const n = s.length;
  const picked: [number, number][] = [];
  const steps: V2TraceFrame[] = [];

  const inPicked = (idx: number) => picked.some(([l, r]) => idx >= l && idx <= r);
  const renderSeq = (activeL: number | null, activeR: number | null, hit: boolean): LinearChipItem[] =>
    s.split('').map((ch, idx) => {
      let tone: LinearChipItem['tone'] = inPicked(idx) ? 'emerald' : 'neutral';
      if (activeL !== null && activeR !== null && idx >= activeL && idx <= activeR) {
        tone = hit ? 'emerald' : 'pink';
      }
      return {
        value: ch,
        sub: String(idx),
        tone,
        pointer: idx === activeL ? 'i' : undefined,
      };
    });

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `s="${s}", k=${k}`,
      caption: `从 $s = \\text{"${s}"}$ 中选最多不重叠且长度 $\\ge ${k}$ 的回文子串；由收缩引理只需检验长度 $${k}$ 与 $${k + 1}$。`,
      vars: [
        { name: 's', value: `"${s}"`, changed: true },
        { name: 'k', value: String(k), changed: true },
      ],
    },
    legend: [
      { label: '已选不重叠回文', tone: 'emerald' },
      { label: '候选非回文', tone: 'pink' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '收缩引理 + 活动选择',
      equationTex: '\\text{长度 } \\ge k \\text{ 的回文必含同中心长度 } k \\text{ 或 } k+1 \\text{ 的子回文}',
      sequence: renderSeq(null, null, false),
      cards: [
        { label: '候选长度', value: `${k} 或 ${k + 1}`, tone: 'sky' },
        { label: 'ans', value: '0' },
      ],
    }),
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化指针',
      lineKey: 'init',
      inlay: 'i=0, ans=0',
      caption: `从左端点 $i = 0$ 开始扫描，优先检查右端点更早的长度 $${k}$ 子串。`,
      vars: [
        { name: 'i', value: '0', changed: true, tone: 'sky' },
        { name: 'ans', value: '0', changed: true },
      ],
    },
    visual: makeMathVisual('math-state', {
      equationLabel: '开始扫描',
      equationTex: `i = 0,\\; \\text{ans} = 0`,
      sequence: renderSeq(0, k - 1, false),
      cards: [{ label: 'ans', value: '0', tone: 'sky' }],
    }),
  });

  let ans = 0;
  let i = 0;
  while (i + k <= n) {
    if (isPal(i, i + k - 1)) {
      const sub = s.slice(i, i + k);
      picked.push([i, i + k - 1]);
      ans++;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `命中长度 ${k} 回文`,
          lineKey: 'pickK',
          inlay: `"${sub}" -> ans=${ans}, i=${i + k}`,
          caption: `子串 $s[${i}..${i + k - 1}] = \\text{"${sub}"}$ 是长度为 $${k}$ 的回文（右端点最早），立即选中并令 $i \\leftarrow ${i + k}$。`,
          vars: [
            { name: 'match', value: `"${sub}" [${i}..${i + k - 1}]`, changed: true, tone: 'emerald' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            { name: 'next i', value: String(i + k), tone: 'sky' },
          ],
        },
        badges: [
          { label: 'i', value: String(i), tone: 'sky' },
          { label: 'ans', value: String(ans), tone: 'emerald' },
        ],
        visual: makeMathVisual('math-state', {
          equationLabel: `选中长度 ${k} 回文`,
          equationTex: `s[${i}..${i + k - 1}] = \\text{"${sub}"} \\implies \\text{ans} = ${ans},\\; i \\leftarrow ${i + k}`,
          sequence: renderSeq(i, i + k - 1, true),
          cards: [
            { label: '已选子串', value: picked.map(([l, r]) => s.slice(l, r + 1)).join(', '), tone: 'emerald' },
            { label: 'ans', value: String(ans), tone: 'emerald' },
          ],
        }),
      });
      i += k;
    } else if (i + k + 1 <= n && isPal(i, i + k)) {
      const sub = s.slice(i, i + k + 1);
      picked.push([i, i + k]);
      ans++;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `命中长度 ${k + 1} 回文`,
          lineKey: 'pickK1',
          inlay: `"${sub}" -> ans=${ans}, i=${i + k + 1}`,
          caption: `长度 $${k}$ 非回文，但 $s[${i}..${i + k}] = \\text{"${sub}"}$ 是长度为 $${k + 1}$ 的回文，立即选中并跳至 $i \\leftarrow ${i + k + 1}$。`,
          vars: [
            { name: 'match', value: `"${sub}" [${i}..${i + k}]`, changed: true, tone: 'emerald' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            { name: 'next i', value: String(i + k + 1), tone: 'sky' },
          ],
        },
        badges: [
          { label: 'i', value: String(i), tone: 'sky' },
          { label: 'ans', value: String(ans), tone: 'emerald' },
        ],
        visual: makeMathVisual('math-state', {
          equationLabel: `选中长度 ${k + 1} 回文`,
          equationTex: `s[${i}..${i + k}] = \\text{"${sub}"} \\implies \\text{ans} = ${ans},\\; i \\leftarrow ${i + k + 1}`,
          sequence: renderSeq(i, i + k, true),
          cards: [
            { label: '已选子串', value: picked.map(([l, r]) => s.slice(l, r + 1)).join(', '), tone: 'emerald' },
            { label: 'ans', value: String(ans), tone: 'emerald' },
          ],
        }),
      });
      i += k + 1;
    } else {
      const sub = s.slice(i, i + k);
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `起点 i = ${i} 无命中`,
          lineKey: 'skip',
          inlay: `i=${i} skip -> ${i + 1}`,
          caption: `以 $i = ${i}$ 开头的长度 $${k}$（\`"${sub}"\`）与长度 $${k + 1}$ 子串均非回文，起点右移至 $i = ${i + 1}$。`,
          vars: [
            { name: 'i', value: String(i), changed: true, tone: 'pink' },
            { name: 'ans', value: String(ans) },
          ],
        },
        badges: [
          { label: 'i', value: String(i), tone: 'pink' },
          { label: 'ans', value: String(ans), tone: 'emerald' },
        ],
        visual: makeMathVisual('math-state', {
          equationLabel: `起点 i = ${i} 失配`,
          equationTex: `s[${i}..${i + k - 1}] = \\text{"${sub}"} \\text{ 非回文} \\implies i \\leftarrow ${i + 1}`,
          sequence: renderSeq(i, i + k - 1, false),
          cards: [
            { label: '已选数目 ans', value: String(ans), tone: 'emerald' },
          ],
        }),
      });
      i++;
    }
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `剩余字符不足 $k = ${k}$，扫描结束，最多可选出 $${ans}$ 个不重叠回文子串。`,
      returnValue: String(ans),
      vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
    visual: makeMathVisual('math-state', {
      equationLabel: '最终结果',
      equationTex: `\\text{Answer} = ${ans}`,
      sequence: renderSeq(null, null, false),
      cards: [
        { label: '最多回文子串数', value: String(ans), tone: 'emerald' },
        { label: '选中方案', value: picked.length ? picked.map(([l, r]) => s.slice(l, r + 1)).join(' | ') : '无' },
      ],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_2472: V2ProblemSpec = {
  id: 2472,
  archetype: '收缩引理 + 区间选择',
  triggerCue: '看到「选最多不重叠且长度至少为 $k$ 的回文子串」，优先想到**回文收缩引理**：任何合法回文都可缩为长度 $k$ 或 $k+1$，随即退化为按右端点最早的贪心跳跃。',
  summary: '剥去回文两端字符仍为回文且保持奇偶性，故只需考察长度 $k$ 与 $k+1$ 的候选回文；从左到右扫描，先试 $k$ 再试 $k+1$，命中即计入并跳过该区间。',
  timeTex: 'O(nk)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '先建 $O(n^2)$ 回文表再做前缀 DP 还能如何化简？',
      lead: '直接做区间回文表 $\\text{isPal}[i][j]$ 再按结尾做前缀 DP $\\text{dp}[i] = \\max(\\text{dp}[i-1], \\text{dp}[j]+1)$ 需 $O(n^2)$ 时间和空间。',
      bullets: [
        '选更长的回文不会增加个数，反而挤占后续空间；最短的合法回文才是关键。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '收缩引理：合法回文总包含长度 $k$ 或 $k+1$ 的同心子回文',
      lead: '每次同时剥去回文首尾各 $1$ 个字符，长度减 $2$ 且仍是回文；任意长度 $\\ge k$ 的回文最终必收缩至长度 $k$（同奇偶）或 $k+1$（异奇偶）。',
      bullets: [
        '把最优解中每个长回文替换为其收缩后的子回文，不重叠性与数目完全不变。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '按右端点最早的活动选择贪心，空间降至 $O(1)$',
      lead: '从 $i = 0$ 向右扫，优先双指针判定 $s[i..i+k-1]$，失败再判 $s[i..i+k]$；首次命中即是剩余候选中右端点最早者，立即计数并直接把 $i$ 跳到右端点之后。',
      formula: '\\text{len} \\in \\{k,\\; k+1\\}, \\qquad \\text{isPal}(i, i+L-1) \\implies \\text{ans}{+}{+},\\; i \\leftarrow i + L',
      formulaCaption: '每个起点至多做两次 $O(k)$ 对折比较，总时间 $O(nk)$，无需任何额外 DP 表。',
      bullets: [
        '注意必须同时检查 $k$ 和 $k+1$（如 `"aba", k=2` 仅存在长度为 $3$ 的回文）。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '只查长度 $k$ 会漏掉异奇偶回文',
      detail: '如 `s = "aba", k = 2` 不存在长度为 $2$ 的回文，但长度为 $k + 1 = 3$ 的 `"aba"` 合法，必须补检 `k + 1`。',
    },
    {
      label: '选中后跳跃步长必须是 $k$ 或 $k+1$',
      detail: '不重叠意味着不能共享任何下标，选中 $[i, i+L-1]$ 后下一起点必须是 $i + L$ 而非 $i + L - 1$。',
    },
  ],
  statement: {
    description: [
      '给你字符串 $s$ 和正整数 $k$，从中选出最多组**互不重叠**、长度**至少为 $k$** 的回文子字符串，返回最大数目。',
    ],
    examples: [
      { input: 's = "abaccdbbd", k = 3', output: '2', explanation: '可选 `"aba"` 与 `"dbbd"` 两个不重叠回文子串。' },
      { input: 's = "adbcda", k = 2', output: '0', explanation: '不存在长度 $\\ge 2$ 的回文子串。' },
    ],
    constraints: ['$1 \\le k \\le s.\\text{length} \\le 2000$', '$s$ 仅由小写英文字母组成'],
  },
  engine: 'dp-2d',
  inputFields: [
    { key: 's', label: 's', widthClass: 'w-40', placeholder: 'abaccdbbd', maxLength: 16 },
    { key: 'k', label: 'k', widthClass: 'w-20', placeholder: '3', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: 'abaccdbbd, k=3', inputs: { s: 'abaccdbbd', k: '3' }, expectedReturn: '2' },
    { id: 'ex2', label: 'adbcda, k=2', inputs: { s: 'adbcda', k: '2' }, expectedReturn: '0' },
    { id: 'edge', label: 'aaaa, k=2', inputs: { s: 'aaaa', k: '2' }, expectedReturn: '2' },
  ],
  invalidMessage: '请输入 1 到 16 位小写字母串及 1 <= k <= |s| 的整数。',
  codeSpecs: CODE_2472,
  generateTrace: generateTrace2472,
};

/* ============================================================================
 * 2911. 得到 K 个半回文串的最少修改次数 — Semi-Palindrome Cost + Partition DP
 * ============================================================================ */

const CODE_2911: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [6, 15, 29, 36],
    lineMap: { entry: 1, divs: 6, cost: 15, dpInit: 25, dpIter: 29, return: 36 },
    code: `func minimumChanges(s string, k int) int {
    n := len(s)
    const INF = 0x3f3f3f3f
    divs := make([][]int, n+1)
    for L := 2; L <= n; L++ {
        for d := 1; d*d <= L; d++ {
            if L%d == 0 {
                divs[L] = append(divs[L], d)
                if q := L / d; q != d && q != L { divs[L] = append(divs[L], q) }
            }
        }
    }
    cost := make([][]int, n)
    for a := range cost { cost[a] = make([]int, n) }
    for a := 0; a < n; a++ {
        for b := a + 1; b < n; b++ {
            L, best := b-a+1, INF
            for _, d := range divs[L] {
                m, c := L/d, 0
                for r := 0; r < d; r++ {
                    for j := 0; j < m/2; j++ {
                        if s[a+r+j*d] != s[a+r+(m-1-j)*d] { c++ }
                    }
                }
                if c < best { best = c }
            }
            cost[a][b] = best
        }
    }
    dp := make([][]int, n+1)
    for i := range dp { dp[i] = make([]int, k+1); for j := range dp[i] { dp[i][j] = INF } }
    dp[0][0] = 0
    for i := 2; i <= n; i++ {
        for j := 1; j <= k && j <= i/2; j++ {
            for x := j - 1; x <= i-2; x++ {
                if v := dp[x][j-1] + cost[x][i-1]; v < dp[i][j] { dp[i][j] = v }
            }
        }
    }
    return dp[n][k]
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 13, 25, 29],
    lineMap: { entry: 1, divs: 5, cost: 13, dpInit: 24, dpIter: 28, return: 29 },
    code: `def minimumChanges(s: str, k: int) -> int:
    n, INF = len(s), 10**9
    divs = [[] for _ in range(n + 1)]
    for L in range(2, n + 1):
        for d in range(1, int(L**0.5) + 1):
            if L % d == 0:
                divs[L].append(d)
                if L // d not in (d, L): divs[L].append(L // d)
    cost = [[INF] * n for _ in range(n)]
    for a in range(n):
        for b in range(a + 1, n):
            L, best = b - a + 1, INF
            for d in divs[L]:
                c = 0
                for r in range(d):
                    g = s[a + r : b + 1 : d]
                    for j in range(len(g) // 2):
                        if g[j] != g[-1 - j]: c += 1
                best = min(best, c)
            cost[a][b] = best
    dp = [[INF] * (k + 1) for _ in range(n + 1)]
    dp[0][0] = 0
    for i in range(2, n + 1):
        for j in range(1, min(k, i // 2) + 1):
            for x in range(j - 1, i - 1):
                dp[i][j] = min(dp[i][j], dp[x][j - 1] + cost[x][i - 1])
    return dp[n][k]`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 13, 26, 30],
    lineMap: { entry: 1, divs: 5, cost: 13, dpInit: 25, dpIter: 29, return: 30 },
    code: `int minimumChanges(string s, int k) {
    int n = s.size(), INF = 0x3f3f3f3f;
    vector<vector<int>> divs(n + 1);
    for (int L = 2; L <= n; ++L)
        for (int d = 1; d * d <= L; ++d)
            if (L % d == 0) {
                divs[L].push_back(d);
                if (L / d != d && L / d != L) divs[L].push_back(L / d);
            }
    vector<vector<int>> cost(n, vector<int>(n, INF));
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b) {
            int L = b - a + 1, best = INF;
            for (int d : divs[L]) {
                int m = L / d, c = 0;
                for (int r = 0; r < d; ++r)
                    for (int j = 0; j < m / 2; ++j)
                        if (s[a + r + j * d] != s[a + r + (m - 1 - j) * d]) ++c;
                best = min(best, c);
            }
            cost[a][b] = best;
        }
    vector<vector<int>> dp(n + 1, vector<int>(k + 1, INF));
    dp[0][0] = 0;
    for (int i = 2; i <= n; ++i)
        for (int j = 1; j <= min(k, i / 2); ++j)
            for (int x = j - 1; x <= i - 2; ++x)
                dp[i][j] = min(dp[i][j], dp[x][j - 1] + cost[x][i - 1]);
    return dp[n][k];
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [6, 15, 29, 34],
    lineMap: { entry: 1, divs: 6, cost: 15, dpInit: 28, dpIter: 32, return: 34 },
    code: `public int minimumChanges(String s, int k) {
    int n = s.length(), INF = 0x3f3f3f3f;
    char[] cs = s.toCharArray();
    List<List<Integer>> divs = new ArrayList<>();
    for (int i = 0; i <= n; i++) divs.add(new ArrayList<>());
    for (int L = 2; L <= n; L++)
        for (int d = 1; d * d <= L; d++)
            if (L % d == 0) {
                divs.get(L).add(d);
                if (L / d != d && L / d != L) divs.get(L).add(L / d);
            }
    int[][] cost = new int[n][n];
    for (int a = 0; a < n; a++)
        for (int b = a + 1; b < n; b++) {
            int L = b - a + 1, best = INF;
            for (int d : divs.get(L)) {
                int m = L / d, c = 0;
                for (int r = 0; r < d; r++)
                    for (int j = 0; j < m / 2; j++)
                        if (cs[a + r + j * d] != cs[a + r + (m - 1 - j) * d]) c++;
                best = Math.min(best, c);
            }
            cost[a][b] = best;
        }
    int[][] dp = new int[n + 1][k + 1];
    for (int[] row : dp) Arrays.fill(row, INF);
    dp[0][0] = 0;
    for (int i = 2; i <= n; i++)
        for (int j = 1; j <= Math.min(k, i / 2); j++)
            for (int x = j - 1; x <= i - 2; x++)
                dp[i][j] = Math.min(dp[i][j], dp[x][j - 1] + cost[x][i - 1]);
    return dp[n][k];
}`,
  },
];

// Verify exact lines for CODE_2911:
// Go: 1:func, 6:for d, 15:for a, 32:dp[0][0]=0, 36:if v:=dp[x][j-1], 40:return dp[n][k]
CODE_2911[0].breakpoints = [6, 15, 32, 36, 40];
CODE_2911[0].lineMap = { entry: 1, divs: 6, cost: 15, dpInit: 32, dpIter: 36, return: 40 };
// Python: 1:def, 5:for d, 13:for d in divs, 22:dp[0][0]=0, 26:dp[i][j]=min, 27:return dp[n][k]
CODE_2911[1].breakpoints = [5, 13, 22, 26, 27];
CODE_2911[1].lineMap = { entry: 1, divs: 5, cost: 13, dpInit: 22, dpIter: 26, return: 27 };
// C++: 1:int, 5:for(int d, 13:int L, 24:dp[0][0]=0, 28:dp[i][j]=min, 29:return dp[n][k]
CODE_2911[2].breakpoints = [5, 13, 24, 28, 29];
CODE_2911[2].lineMap = { entry: 1, divs: 5, cost: 13, dpInit: 24, dpIter: 28, return: 29 };
// Java: 1:pub, 7:for(int d, 15:int L, 27:dp[0][0]=0, 31:dp[i][j]=Math.min, 32:return dp[n][k]
CODE_2911[3].breakpoints = [7, 15, 27, 31, 32];
CODE_2911[3].lineMap = { entry: 1, divs: 7, cost: 15, dpInit: 27, dpIter: 31, return: 32 };

function generateTrace2911(inputs: Record<string, string>): V2TraceFrame[] {
  const s = (inputs.s ?? '').trim();
  const k = parseIntValue(inputs.k ?? '', 1, 6);
  if (!/^[a-z]{2,12}$/.test(s) || k === null || k > Math.floor(s.length / 2)) {
    return invalidFrame('请输入 $2 \\le |s| \\le 12$ 的小写字母串与 $1 \\le k \\le \\lfloor |s|/2 \\rfloor$，例如 `s = abcac, k = 2`。');
  }

  const n = s.length;
  const INF = 1e9;
  const divs: number[][] = Array.from({ length: n + 1 }, () => []);
  for (let L = 2; L <= n; L++) {
    for (let d = 1; d * d <= L; d++) {
      if (L % d === 0) {
        divs[L].push(d);
        if (L / d !== d && L / d !== L) divs[L].push(L / d);
      }
    }
    divs[L].sort((a, b) => a - b);
  }

  const cost: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(INF));
  const bestDiv: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(1));
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const L = b - a + 1;
      let best = INF;
      let bd = 1;
      for (const d of divs[L]) {
        const m = L / d;
        let c = 0;
        for (let r = 0; r < d; r++) {
          for (let j = 0; j < Math.floor(m / 2); j++) {
            if (s[a + r + j * d] !== s[a + r + (m - 1 - j) * d]) c++;
          }
        }
        if (c < best) {
          best = c;
          bd = d;
        }
      }
      cost[a][b] = best;
      bestDiv[a][b] = bd;
    }
  }

  const steps: V2TraceFrame[] = [];
  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `s="${s}", k=${k}`,
      caption: `将 $s = \\text{"${s}"}$（长度 $n = ${n}$）划分为 $k = ${k}$ 个半回文子串（每段长度 $\\ge 2$），求最少修改次数。`,
      vars: [
        { name: 's', value: `"${s}"`, changed: true },
        { name: 'k', value: String(k), changed: true },
      ],
    },
    legend: [
      { label: '前 j-1 段前缀', tone: 'sky' },
      { label: '当前第 j 段 s[x..i-1]', tone: 'emerald' },
    ],
    visual: makeMathVisual('math-state', {
      equationLabel: '两阶段划分 DP',
      equationTex: '\\text{dp}[i][j] = \\min_{x \\le i - 2} \\bigl(\\text{dp}[x][j-1] + \\text{cost}(x,\\; i-1)\\bigr)',
      sequence: s.split('').map((ch, idx) => ({ value: ch, sub: String(idx) })),
      cards: [
        { label: '每段最小长度', value: '>= 2', sub: '长度 1 无真因数' },
        { label: '真因数表 L=n', value: divs[n].join(', ') || '无' },
      ],
    }),
  });

  steps.push({
    debug: {
      stage: 'PHASE1',
      stageLabel: '预处理 cost 表',
      lineKey: 'cost',
      inlay: `cost[0][${n - 1}] = ${cost[0][n - 1]} (d=${bestDiv[0][n - 1]})`,
      caption: `枚举每个长度 $L \\in [2, ${n}]$ 的真因数 $d < L$ 并按 $\\bmod d$ 分组配对，算完所有子串的半回文最小修改代价 $\\text{cost}[a][b]$。`,
      vars: [
        { name: `cost("${s}")`, value: `${cost[0][n - 1]} (d=${bestDiv[0][n - 1]})`, changed: true, tone: 'sky' },
        { name: `cost("${s.slice(0, 2)}")`, value: String(cost[0][1]) },
      ],
    },
    visual: makeMathVisual('math-state', {
      equationLabel: '半回文代价预处理',
      equationTex: `\\text{cost}[0][${n - 1}] = ${cost[0][n - 1]} \\; (d = ${bestDiv[0][n - 1]})`,
      sequence: s.split('').map((ch, idx) => ({ value: ch, sub: String(idx), tone: 'sky' })),
      cards: [
        { label: `整串 "${s}"`, value: String(cost[0][n - 1]), sub: `最优真因数 d=${bestDiv[0][n - 1]}`, tone: 'sky' },
        { label: `前 2 位 "${s.slice(0, 2)}"`, value: String(cost[0][1]), sub: 'd=1' },
        { label: `后 2 位 "${s.slice(n - 2)}"`, value: String(cost[n - 2][n - 1]), sub: 'd=1' },
      ],
    }),
  });

  const dp: number[][] = Array.from({ length: n + 1 }, () => Array<number>(k + 1).fill(INF));
  dp[0][0] = 0;

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化划分 DP',
      lineKey: 'dpInit',
      inlay: 'dp[0][0] = 0',
      caption: `初始化 $\\text{dp}[0][0] = 0$，其余置为 $+\\infty$，准备按前缀长度 $i$ 与段数 $j$ 填表。`,
      vars: [{ name: 'dp[0][0]', value: '0', changed: true, tone: 'sky' }],
    },
    visual: makeMathVisual('math-state', {
      equationLabel: 'DP 边界',
      equationTex: '\\text{dp}[0][0] = 0, \\qquad \\text{其余 } +\\infty',
      sequence: s.split('').map((ch, idx) => ({ value: ch, sub: String(idx) })),
      cards: [{ label: 'dp[0][0]', value: '0', tone: 'sky' }],
    }),
  });

  for (let i = 2; i <= n; i++) {
    for (let j = 1; j <= Math.min(k, Math.floor(i / 2)); j++) {
      let bestX = -1;
      for (let x = j - 1; x <= i - 2; x++) {
        const cand = dp[x][j - 1] + cost[x][i - 1];
        if (cand < dp[i][j]) {
          dp[i][j] = cand;
          bestX = x;
        }
      }
      const shouldEmit =
        bestX >= 0 &&
        (i === n || (j === k && i >= n - 2) || (n <= 6 && j === 1 && i <= 3) || (i === 2 && j === 1));
      if (shouldEmit) {
        const seg = s.slice(bestX, i);
        const segCost = cost[bestX][i - 1];
        const prevCost = dp[bestX][j - 1];
        steps.push({
          debug: {
            stage: 'PHASE2',
            stageLabel: `dp[${i}][${j}] 转移`,
            lineKey: 'dpIter',
            inlay: `seg="${seg}" (cost=${segCost}) -> dp[${i}][${j}]=${dp[i][j]}`,
            caption: `前 $${i}$ 位分 $${j}$ 段：最优切点 $x = ${bestX}$，最后一段 $\\text{"${seg}"}$（真因数 $d=${bestDiv[bestX][i - 1]}$，代价 $${segCost}$）接在 $\\text{dp}[${bestX}][${j - 1}] = ${prevCost}$ 后，得 $\\text{dp}[${i}][${j}] = ${dp[i][j]}$。`,
            vars: [
              { name: 'i, j', value: `(${i}, ${j})`, changed: true, tone: 'sky' },
              { name: 'lastSeg', value: `"${seg}" [${bestX}..${i - 1}]`, tone: 'emerald' },
              { name: `cost("${seg}")`, value: `${segCost} (d=${bestDiv[bestX][i - 1]})` },
              { name: `dp[${i}][${j}]`, value: String(dp[i][j]), changed: true, tone: 'emerald' },
            ],
          },
          badges: [
            { label: 'i, j', value: `${i}, ${j}`, tone: 'sky' },
            { label: `dp[${i}][${j}]`, value: String(dp[i][j]), tone: 'emerald' },
          ],
          visual: makeMathVisual('math-state', {
            equationLabel: `前 ${i} 位分 ${j} 段最优转移`,
            equationTex: `\\text{dp}[${i}][${j}] = \\text{dp}[${bestX}][${j - 1}] + \\text{cost}(\\text{"${seg}"}) = ${prevCost} + ${segCost} = ${dp[i][j]}`,
            sequence: s.split('').map((ch, idx) => ({
              value: ch,
              sub: String(idx),
              tone: idx >= bestX && idx < i ? 'emerald' : idx < bestX ? 'sky' : 'neutral',
              pointer: idx === bestX ? 'x' : idx === i - 1 ? 'i-1' : undefined,
            })),
            cards: [
              { label: `前缀 dp[${bestX}][${j - 1}]`, value: String(prevCost), tone: 'sky' },
              { label: `本段 "${seg}"`, value: String(segCost), sub: `真因数 d=${bestDiv[bestX][i - 1]}`, tone: 'emerald' },
              { label: `dp[${i}][${j}]`, value: String(dp[i][j]), tone: 'emerald' },
            ],
          }),
        });
      }
    }
  }

  const ans = dp[n][k];
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `划分 DP 完成：将 $s$ 分成 $k = ${k}$ 个半回文串至少需要修改 $${ans}$ 次。`,
      returnValue: String(ans),
      vars: [{ name: `dp[${n}][${k}]`, value: String(ans), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
    visual: makeMathVisual('math-state', {
      equationLabel: '最终答案',
      equationTex: `\\text{Answer} = \\text{dp}[${n}][${k}] = ${ans}`,
      sequence: s.split('').map((ch, idx) => ({ value: ch, sub: String(idx), tone: 'emerald' })),
      cards: [{ label: '最少修改次数', value: String(ans), tone: 'emerald' }],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_2911: V2ProblemSpec = {
  id: 2911,
  archetype: '代价表预处理 + 划分 DP',
  triggerCue: '看到「将长度 $n \\le 200$ 的字符串划分为恰好 $k$ 段、最小化每段改成半回文的修改次数之和」，优先想到**真因数分组预处理 $\\text{cost}[a][b]$ + 二维划分 DP**。',
  summary: '先为每个长度 $L \\in [2, n]$ 建真因数表并按 $\\bmod d$ 首尾配对算完 $\\text{cost}[a][b]$，再用划分 DP $\\text{dp}[i][j] = \\min_x(\\text{dp}[x][j-1] + \\text{cost}[x][i-1])$ 求解。',
  timeTex: 'O(kn^2 + n^2 \\cdot \\text{avgCost})',
  spaceTex: 'O(n^2 + nk)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举 $k-1$ 个切割点再逐段算代价为什么会指数爆炸？',
      lead: '从 $n-1$ 个间隙中选 $k-1$ 个切点共有 $\\binom{n-1}{k-1}$ 种划分，当 $n = 200, k = 100$ 时远超天文数字；但各段的半回文代价彼此完全独立且可加。',
      bullets: [
        '同一子串 $s[a..b]$ 会在无数种划分中被重复查询，必须与划分过程彻底解耦。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '按真因数 $d < L$ 分组配对，一次性填完子串代价表 $\\text{cost}[a][b]$',
      lead: '固定长度 $L$ 的真因数 $d$（$1 \\le d < L$ 且 $d \\mid L$）后，下标同余 $\\bmod d$ 的字符组成 $d$ 组，每组 $m = L/d$ 个字符首尾配对，一对不等字符只需修改 $1$ 次。',
      bullets: [
        '长度为 $1$ 的串没有真因数，代价视为 $+\\infty$，天然排除单字符非法段。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '在 $\\text{cost}$ 表上跑 $O(kn^2)$ 划分型 DP',
      lead: '设 $\\text{dp}[i][j]$ 为前 $i$ 个字符划分成 $j$ 个半回文串的最小总修改次数，枚举第 $j$ 段起点 $x \\in [j-1, i-2]$，取最小转移即得 $\\text{dp}[n][k]$。',
      formula: '\\text{dp}[i][j] = \\min_{j-1 \\le x \\le i-2} \\bigl(\\text{dp}[x][j-1] + \\text{cost}[x][i-1]\\bigr)',
      formulaCaption: '在 $n \\le 200$ 下预处理约 $10^6$ 次比较，划分 DP 至多约 $10^6$ 次转移，均轻松通过。',
      bullets: [
        '真因数 $d$ 严格小于 $L$（不含 $L$ 本身），素数长度的子串只有 $d = 1$（即普通回文）。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '真因数必须排除 $d = L$',
      detail: '若把 $d = L$ 算作合法因数，每组仅剩 $1$ 个字符将令任意子串代价恒为 $0$；同理长度 $1$ 的子串无合法真因数。',
    },
    {
      label: '按「配对」计数而非逐位计数',
      detail: '每组内首尾不相等的一对字符只需改其中一个（$+1$），若与反转串逐位比对会导致代价翻倍。',
    },
  ],
  statement: {
    description: [
      '给你字符串 $s$ 和整数 $k$，将 $s$ 划分为 $k$ 个非空子串，使每个子串变为**半回文串**的总修改次数最少。',
      '半回文串指存在长度的真因数 $d$（$1 \\le d < L, d \\mid L$），使得按 $\\bmod d$ 分出的每一组字符均构成回文串。',
    ],
    examples: [
      { input: 's = "abcac", k = 2', output: '1', explanation: '划分为 `"ab"`（改 $1$ 次成 `"aa"`）与 `"cac"`（$0$ 次），共 $1$ 次。' },
      { input: 's = "abcdef", k = 2', output: '2', explanation: '划分为 `"abc"` 与 `"def"`，各改 $1$ 次共 $2$ 次。' },
      { input: 's = "aabbaa", k = 3', output: '0', explanation: '划分为 `"aa"`、`"bb"`、`"aa"`，全部已是半回文串。' },
    ],
    constraints: ['$2 \\le s.\\text{length} \\le 200$', '$1 \\le k \\le \\lfloor s.\\text{length} / 2 \\rfloor$', '$s$ 仅由小写英文字母组成'],
  },
  engine: 'dp-2d',
  inputFields: [
    { key: 's', label: 's', widthClass: 'w-36', placeholder: 'abcac', maxLength: 12 },
    { key: 'k', label: 'k', widthClass: 'w-20', placeholder: '2', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: 'abcac, k=2', inputs: { s: 'abcac', k: '2' }, expectedReturn: '1' },
    { id: 'ex2', label: 'abcdef, k=2', inputs: { s: 'abcdef', k: '2' }, expectedReturn: '2' },
    { id: 'ex3', label: 'aabbaa, k=3', inputs: { s: 'aabbaa', k: '3' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 2 到 12 位小写字母串及 1 <= k <= floor(|s|/2)。',
  codeSpecs: CODE_2911,
  generateTrace: generateTrace2911,
};

export const DP_PART1_SPECS: V2ProblemSpec[] = [
  SPEC_940,
  SPEC_1621,
  SPEC_2060,
  SPEC_2472,
  SPEC_2911,
];
