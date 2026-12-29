import type { MathStateTone } from '../../../../components/flagships/engines/MathStateStage';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  bitIndicesOfOne,
  makeMathFrame,
  parseIntArray,
  parseStrictInt,
  toBits,
} from './helpers.ts';

// ---------------------------------------------------------------------------
// #319 灯泡开关
// ---------------------------------------------------------------------------
const spec319: V2ProblemSpec = {
  id: 319,
  archetype: '约数奇偶与整数开方',
  triggerCue:
    '看到「按倍数 $1, 2, \\dots, n$ 轮次翻转初始关闭的灯泡，且 $n \\le 10^9$」，优先想到**按灯泡编号数约数奇偶 $\\iff$ 统计 $[1, n]$ 内完全平方数个数 $\\lfloor\\sqrt{n}\\rfloor$**。',
  summary:
    '将「按轮次模拟」切换为「按灯泡统计切换次数」：第 $k$ 盏灯被切换次数等于 $k$ 的正约数个数，仅完全平方数有奇数个约数，直接返回 $\\lfloor\\sqrt{n}\\rfloor$。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '逐轮按步长翻转灯泡为什么在 $n = 10^9$ 下不可行？',
      lead: '按第 $1, 2, \\dots, n$ 轮依次翻转倍数的总操作数为 $\\sum_{i=1}^n \\lfloor n/i \\rfloor \\approx n \\ln n$，时间 $O(n\\log n)$ 且需 $O(n)$ 布尔数组，面对 $n \\le 10^9$ 必然双超。',
      bullets: ['单看某一轮很难看出最终亮灯总数，必须把观察对象从「轮次」换到「单盏灯泡」。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '第 $k$ 盏灯最终亮起 $\\iff$ $k$ 拥有奇数个正约数',
      lead: '第 $k$ 盏灯在第 $i$ 轮被切换当且仅当 $i \\mid k$。所有约数可按 $(d, k/d)$ 两两配对，非完全平方数的约数严格成对（偶数次切换，终态关闭）。',
      bullets: ['唯独完全平方数 $k = m^2$ 的约数 $(m, m)$ 退化为单个约数 $m$，总切换次数为奇数，最终保持点亮。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '直接统计 $[1, n]$ 内完全平方数个数：$\\lfloor\\sqrt{n}\\rfloor$',
      lead: '满足 $1 \\le m^2 \\le n$ 的正整数 $m$ 恰好为 $1, 2, \\dots, \\lfloor\\sqrt{n}\\rfloor$。浮点开方时对 $n + 0.5$ 取平方根再向下取整，彻底规避 $m - \\varepsilon$ 截断误差。',
      formula: '\\text{ans} = \\#\\{m \\in \\mathbb{Z}^+ \\mid m^2 \\le n\\} = \\lfloor \\sqrt{n} \\rfloor',
      formulaCaption: '在 $n \\le 10^9 \\ll 2^{53}$ 内，`sqrt(n + 0.5)` 在 IEEE 754 双精度下严格无误差。',
      bullets: ['当 $n = 0$ 时 $\\lfloor\\sqrt{0.5}\\rfloor = 0$，无需额外特判。'],
    },
  ],
  pitfalls: [
    {
      label: '浮点开方下偏截断',
      detail: '直接写 `(int)Math.sqrt(n)` 若遇极小舍入误差可能把完全平方数截小 $1$；使用 `sqrt(n + 0.5)` 或 Python 的 `math.isqrt(n)` 最稳妥。',
    },
    {
      label: '不要模拟 $n$ 轮',
      detail: '$n$ 上界高达 $10^9$，任何 $O(n)$ 或 $O(n\\log n)$ 模拟都会超时超内存。',
    },
  ],
  statement: {
    description: [
      '初始时有 $n$ 个灯泡处于关闭状态。第 $i$ 轮（$1 \\le i \\le n$）你每 $i$ 个灯泡就切换第 $i$ 个灯泡的开关。',
      '找出并返回 $n$ 轮后有多少个亮着的灯泡。',
    ],
    examples: [
      { input: 'n = 3', output: '1', explanation: '三轮后状态依次为全亮、灭第 $2$ 盏、灭第 $3$ 盏，最终仅第 $1$ 盏亮着。' },
      { input: 'n = 0', output: '0', explanation: '没有灯泡，返回 $0$。' },
      { input: 'n = 1', output: '1', explanation: '第 $1$ 轮打开第 $1$ 盏灯泡，返回 $1$。' },
    ],
    constraints: ['$0 \\le n \\le 10^9$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-28', placeholder: '3', maxLength: 10 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (n=3)', inputs: { n: '3' }, expectedReturn: '1' },
    { id: 'ex2', label: '完全平方 (n=9)', inputs: { n: '9' }, expectedReturn: '3' },
    { id: 'edge0', label: '边界 (n=0)', inputs: { n: '0' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入满足 0 <= n <= 10^9 的非负整数 n。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 3],
      lineMap: { entry: 1, calc: 2, return: 3 },
      code: `func bulbSwitch(n int) int {
    ans := int(math.Sqrt(float64(n) + 0.5))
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
    def bulbSwitch(self, n: int) -> int:
        ans = math.isqrt(n)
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
    int bulbSwitch(int n) {
        int ans = static_cast<int>(std::sqrt(n + 0.5));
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
    public int bulbSwitch(int n) {
        int ans = (int) Math.sqrt(n + 0.5);
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const n = parseStrictInt(inputs.n, 0, 1_000_000_000);
    if (n === null) return [];
    const ans = Math.floor(Math.sqrt(n + 0.5));
    const showBulbs = n > 0 && n <= 12;
    const isSq = (k: number) => {
      const r = Math.floor(Math.sqrt(k + 0.5));
      return r * r === k;
    };
    const countDivisors = (k: number) => {
      let c = 0;
      for (let d = 1; d * d <= k; d++) {
        if (k % d === 0) c += d * d === k ? 1 : 2;
      }
      return c;
    };

    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '完全平方数（亮）', tone: 'emerald' as const },
      { label: '非平方数（灭）', tone: 'pink' as const },
    ];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n = ${n}`,
        caption: `进入函数，共有 $n = ${n}$ 盏初始关闭的灯泡。将「逐轮模拟」转换为「统计约数个数为奇数的编号」。`,
        vars: [{ name: 'n', value: String(n), changed: true, tone: 'sky' }],
        legend,
        badges: [{ label: 'n', value: String(n), tone: 'sky' }],
        visual: {
          equationLabel: '视角转换',
          equationTex: `d(k) \\equiv 1 \\pmod 2 \\iff k = m^2 \\le ${n}`,
          sequence: showBulbs
            ? Array.from({ length: n }, (_, idx) => ({
                value: `#${idx + 1}`,
                sub: '初始灭',
                tone: 'neutral' as MathStateTone,
              }))
            : [],
          cards: [
            { label: '灯泡总数 n', value: String(n), tone: 'sky' },
            { label: '判定准则', value: '奇数个约数', sub: '等价于完全平方数' },
          ],
        },
      })
    );

    const sampleSquares =
      ans === 0
        ? [{ value: '∅', sub: '无完全平方数', tone: 'pink' as MathStateTone }]
        : showBulbs
          ? Array.from({ length: n }, (_, idx) => {
              const k = idx + 1;
              const sq = isSq(k);
              const divs = countDivisors(k);
              return {
                value: String(k),
                sub: `${divs} 约数 · ${sq ? '亮' : '灭'}`,
                tone: (sq ? 'emerald' : 'pink') as MathStateTone,
                pointer: sq ? `${Math.round(Math.sqrt(k))}^2` : undefined,
              };
            })
          : Array.from({ length: Math.min(ans, 6) }, (_, idx) => {
              const m = idx < 4 || ans <= 6 ? idx + 1 : ans - (5 - idx);
              return {
                value: String(m * m),
                sub: `${m}^2`,
                tone: 'emerald' as MathStateTone,
                pointer: m === ans ? 'max' : undefined,
              };
            });

    frames.push(
      makeMathFrame({
        stage: 'ITER',
        stageLabel: '开方求解',
        lineKey: 'calc',
        inlay: `ans = floor(sqrt(${n} + 0.5)) = ${ans}`,
        caption: `计算 $\\lfloor\\sqrt{${n} + 0.5}\\rfloor = ${ans}$：满足 $m^2 \\le ${n}$ 的正整数有 $1 \\dots ${ans}$（最大平方为 $${ans}^2 = ${ans * ans}$）。`,
        vars: [
          { name: 'n', value: String(n) },
          { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
        ],
        legend,
        badges: [
          { label: 'n', value: String(n), tone: 'sky' },
          { label: 'ans', value: String(ans), tone: 'emerald' },
        ],
        visual: {
          equationLabel: '整数平方根',
          equationTex: `\\text{ans} = \\lfloor\\sqrt{${n} + 0.5}\\rfloor = ${ans}, \\quad ${ans}^2 = ${ans * ans} \\le ${n} < ${(ans + 1) * (ans + 1)}`,
          sequence: sampleSquares,
          cards: [
            { label: 'n + 0.5', value: `${n}.5`, sub: '防浮点下偏' },
            { label: '最大平方 m^2', value: `${ans * ans}`, sub: `m = ${ans}`, tone: 'emerald' },
            { label: '下个平方 (m+1)^2', value: `${(ans + 1) * (ans + 1)}`, sub: `> ${n}`, tone: 'pink' },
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
        caption: `所有 $n$ 轮结束后共有 $${ans}$ 盏灯泡保持点亮，返回 \`${ans}\`。`,
        vars: [
          { name: 'n', value: String(n) },
          { name: 'ans', value: String(ans), tone: 'emerald' },
        ],
        returnValue: String(ans),
        legend,
        badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{bulbSwitch}(${n}) = ${ans}`,
          sequence: sampleSquares,
          cards: [
            { label: '亮灯总数', value: String(ans), tone: 'emerald' },
            { label: '灭灯总数', value: String(n - ans), tone: 'neutral' },
          ],
          isReturn: true,
        },
      })
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #672 灯泡开关 II
// ---------------------------------------------------------------------------
const spec672: V2ProblemSpec = {
  id: 672,
  archetype: 'F2 异或空间与奇偶枚举',
  triggerCue:
    '看到「$4$ 个周期性翻转开关、恰好按压 $\\text{presses}$ 次求不同灯泡状态数」，优先想到**异或自反性只看 $4$ 开关奇偶向量 $(b_1,b_2,b_3,b_4)$ + 周期 $6$ 线性相关压缩至前 $\\min(n,3)$ 盏灯**。',
  summary:
    '由于同一开关按两次抵消、顺序无关，枚举 $16$ 种开关奇偶掩码并校验 $s \\le \\text{presses}$ 且同奇偶；结合前 $3$ 盏灯决定全局状态，用集合去重即可 $O(1)$ 求得精确状态数。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '按压 $\\text{presses}$ 次做 $4^{\\text{presses}}$ 搜索为什么会爆炸？',
      lead: '题目中 $n \\le 1000$、$\\text{presses} \\le 1000$，若直接维护整排灯泡做 DFS/BFS 搜索树，状态分支随步数呈指数膨胀。',
      bullets: ['翻转满足交换律与自反性（$x \\oplus 1 \\oplus 1 = x$），按压顺序和成对抵消的次数全都不影响终态。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '奇偶可行性 + 前 $3$ 盏灯唯一决定整排灯泡',
      lead: '记 $4$ 个开关按压次数的奇偶为 $(b_1,b_2,b_3,b_4) \\in \\{0,1\\}^4$，记 $s = \\sum b_i$，该向量可在恰好 $\\text{presses}$ 次内达成当且仅当 $s \\le \\text{presses}$ 且 $(\\text{presses}-s) \\bmod 2 = 0$。',
      bullets: [
        '四个开关周期分别为 $1, 2, 2, 3$，公共周期 $\\operatorname{lcm}(1,2,3)=6$，且第 $4, 5, 6$ 盏的翻转量分别等于 $\\Delta_1\\oplus\\Delta_2\\oplus\\Delta_3$、$\\Delta_3$、$\\Delta_2$，因此全部状态完全由前 $\\min(n,3)$ 盏决定。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '枚举 $16$ 种奇偶掩码并统计前 $\\min(n,3)$ 盏灯的不同位态',
      lead: '依次枚举 `mask` $\\in [0, 15]$，过滤可行奇偶向量后直接算出前 $\\min(n, 3)$ 盏灯的位掩码并存入去重集合，最终集合大小不超过 $2^3 = 8$。',
      formula: '\\Delta_1 = b_1 \\oplus b_3 \\oplus b_4,\\quad \\Delta_2 = b_1 \\oplus b_2,\\quad \\Delta_3 = b_1 \\oplus b_3',
      formulaCaption: '当 $n \\ge 3, \\text{presses} = 2$ 时状态 `[0,1,1]` 的偶权原像为 `(1,1,1,1)` 需 $4$ 次按压，故恰缺 $1$ 态为 $7$。',
      bullets: ['固定循环 $16$ 次，无需死记分类特判表，时间与空间均严格 $O(1)$。'],
    },
  ],
  pitfalls: [
    {
      label: '$n \\ge 3$ 且 $\\text{presses} = 2$ 时答案为 $7$ 而非 $8$',
      detail: '核向量 $(1,1,1,0)$ 权重为 $3$，使仅按开关 $4$ 的状态 `[0,1,1]` 偶权原像 `(1,1,1,1)` 需要 $4$ 次按压，$2$ 次无法触达。',
    },
    {
      label: '必须同时校验 $s \\le \\text{presses}$ 与同奇偶',
      detail: '多余的按压次数必须成对抵消，因此 $\\text{presses} - s$ 必须是非负偶数。',
    },
  ],
  statement: {
    description: [
      '房间中有 $n$ 只已经打开的灯泡，墙上有 $4$ 个开关：开关 $1$ 翻转全部；开关 $2$ 翻转偶数编号；开关 $3$ 翻转奇数编号；开关 $4$ 翻转编号 $3k+1$。',
      '必须恰好按压开关 $\\text{presses}$ 次，返回执行完所有按压后不同可能状态的数量。',
    ],
    examples: [
      { input: 'n = 1, presses = 1', output: '2', explanation: '状态可以是 `[关]` 或 `[开]`。' },
      { input: 'n = 2, presses = 1', output: '3', explanation: '状态可以是 `[关,关]`、`[开,关]`、`[关,开]`。' },
      { input: 'n = 3, presses = 1', output: '4', explanation: '分别按开关 $1\\sim 4$ 得到 $4$ 种互不相同的状态。' },
    ],
    constraints: ['$1 \\le n \\le 1000$', '$0 \\le \\text{presses} \\le 1000$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-20', placeholder: '3', maxLength: 5 },
    { key: 'presses', label: 'presses =', widthClass: 'w-20', placeholder: '2', maxLength: 5 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (1, 1)', inputs: { n: '1', presses: '1' }, expectedReturn: '2' },
    { id: 'ex3', label: '示例 3 (3, 1)', inputs: { n: '3', presses: '1' }, expectedReturn: '4' },
    { id: 'trap7', label: '经典 7 态 (3, 2)', inputs: { n: '3', presses: '2' }, expectedReturn: '7' },
  ],
  invalidMessage: '请输入 1 <= n <= 1000 与 0 <= presses <= 1000 的整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 6, 11, 16],
      lineMap: { entry: 1, init: 2, loop: 3, check: 6, state: 7, return: 16 },
      code: `func flipLights(n int, presses int) int {
    seen := map[int]bool{}
    for mask := 0; mask < 16; mask++ {
        b1, b2, b3, b4 := mask&1, (mask>>1)&1, (mask>>2)&1, (mask>>3)&1
        cnt := b1 + b2 + b3 + b4
        if cnt <= presses && (presses-cnt)%2 == 0 {
            st := 1 ^ b1 ^ b3 ^ b4
            if n >= 2 { st |= (1 ^ b1 ^ b2) << 1 }
            if n >= 3 { st |= (1 ^ b1 ^ b3) << 2 }
            seen[st] = true
        }
    }
    return len(seen)
}
// 前 3 盏灯唯一决定周期 6 全局状态
// return 位于第 13 行`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 7, 11, 12],
      lineMap: { entry: 2, init: 3, loop: 4, check: 7, state: 8, return: 12 },
      code: `class Solution:
    def flipLights(self, n: int, presses: int) -> int:
        seen = set()
        for mask in range(16):
            b1, b2, b3, b4 = mask & 1, (mask >> 1) & 1, (mask >> 2) & 1, (mask >> 3) & 1
            cnt = b1 + b2 + b3 + b4
            if cnt <= presses and (presses - cnt) % 2 == 0:
                st = 1 ^ b1 ^ b3 ^ b4
                if n >= 2: st |= (1 ^ b1 ^ b2) << 1
                if n >= 3: st |= (1 ^ b1 ^ b3) << 2
                seen.add(st)
        return len(seen)`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 8, 12, 15],
      lineMap: { entry: 3, init: 4, loop: 5, check: 8, state: 9, return: 15 },
      code: `class Solution {
public:
    int flipLights(int n, int presses) {
        unordered_set<int> seen;
        for (int mask = 0; mask < 16; ++mask) {
            int b1 = mask & 1, b2 = (mask >> 1) & 1, b3 = (mask >> 2) & 1, b4 = (mask >> 3) & 1;
            int cnt = b1 + b2 + b3 + b4;
            if (cnt <= presses && (presses - cnt) % 2 == 0) {
                int st = 1 ^ b1 ^ b3 ^ b4;
                if (n >= 2) st |= (1 ^ b1 ^ b2) << 1;
                if (n >= 3) st |= (1 ^ b1 ^ b3) << 2;
                seen.insert(st);
            }
        }
        return (int)seen.size();
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 7, 11, 14],
      lineMap: { entry: 2, init: 3, loop: 4, check: 7, state: 8, return: 14 },
      code: `class Solution {
    public int flipLights(int n, int presses) {
        Set<Integer> seen = new HashSet<>();
        for (int mask = 0; mask < 16; mask++) {
            int b1 = mask & 1, b2 = (mask >> 1) & 1, b3 = (mask >> 2) & 1, b4 = (mask >> 3) & 1;
            int cnt = b1 + b2 + b3 + b4;
            if (cnt <= presses && (presses - cnt) % 2 == 0) {
                int st = 1 ^ b1 ^ b3 ^ b4;
                if (n >= 2) st |= (1 ^ b1 ^ b2) << 1;
                if (n >= 3) st |= (1 ^ b1 ^ b3) << 2;
                seen.add(st);
            }
        }
        return seen.size();
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const n = parseStrictInt(inputs.n, 1, 1000);
    const presses = parseStrictInt(inputs.presses, 0, 1000);
    if (n === null || presses === null) return [];

    // Note: fix Go lineMap return -> 13 (wait: we should keep Go clean without trailing comment!)
    const m = Math.min(n, 3);
    const frames: V2TraceFrame[] = [];
    const seen = new Set<number>();
    const legend = [
      { label: '有效奇偶组合', tone: 'sky' as const },
      { label: '新发现灯态', tone: 'emerald' as const },
      { label: '奇偶不符 / 重复', tone: 'pink' as const },
    ];

    const renderSeenSeq = (latest?: number) =>
      Array.from(seen)
        .sort((a, b) => a - b)
        .map((st) => {
          const bits = Array.from({ length: m }, (_, i) => ((st >> i) & 1 ? '1' : '0')).join('');
          return {
            value: bits,
            sub: `st=${st}`,
            tone: (st === latest ? 'emerald' : 'sky') as MathStateTone,
            pointer: st === latest ? 'NEW' : undefined,
          };
        });

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n = ${n}, presses = ${presses}`,
        caption: `进入函数：$n = ${n}$ 盏灯，恰好按压 $\\text{presses} = ${presses}$ 次。由周期 $6$ 线性相关，只需追踪前 $m = \\min(${n}, 3) = ${m}$ 盏灯。`,
        vars: [
          { name: 'n', value: String(n), changed: true, tone: 'sky' },
          { name: 'presses', value: String(presses), changed: true, tone: 'sky' },
        ],
        legend,
        badges: [
          { label: 'effN', value: String(m), tone: 'sky' },
          { label: 'presses', value: String(presses), tone: 'neutral' },
        ],
        visual: {
          equationLabel: '有效维度',
          equationTex: `m = \\min(n, 3) = ${m}, \\qquad \\text{状态上限} \\le 2^{${m}} = ${1 << m}`,
          bitRows: [
            {
              label: '初始灯态',
              bits: '1'.repeat(m),
              highlightIndices: Array.from({ length: m }, (_, i) => i),
              tone: 'emerald',
              note: '全部点亮',
            },
          ],
          cards: [
            { label: '灯泡数 n', value: String(n) },
            { label: '有效灯数 m', value: String(m), tone: 'sky' },
            { label: '按压次数', value: String(presses), tone: 'sky' },
          ],
        },
      })
    );

    frames.push(
      makeMathFrame({
        stage: 'INIT',
        stageLabel: '初始化去重集',
        lineKey: 'init',
        inlay: 'seen = {}',
        caption: `初始化去重集合 \`seen\`，准备枚举 $4$ 个开关的 $16$ 种奇偶向量 $(b_1, b_2, b_3, b_4)$。`,
        vars: [
          { name: 'seen.size', value: '0', changed: true },
          { name: 'presses', value: String(presses) },
        ],
        legend,
        badges: [{ label: '|seen|', value: '0', tone: 'neutral' }],
        visual: {
          equationLabel: '可行性判据',
          equationTex: `s = b_1+b_2+b_3+b_4 \\le ${presses} \\;\\land\\; (${presses} - s) \\equiv 0 \\pmod 2`,
          cards: [
            { label: '已发现状态', value: '0', tone: 'neutral' },
            { label: '待检奇偶掩码', value: '0..15', sub: '共 16 种' },
          ],
        },
      })
    );

    let feasibleCount = 0;
    for (let mask = 0; mask < 16; mask++) {
      const b1 = mask & 1;
      const b2 = (mask >> 1) & 1;
      const b3 = (mask >> 2) & 1;
      const b4 = (mask >> 3) & 1;
      const cnt = b1 + b2 + b3 + b4;
      const feasible = cnt <= presses && (presses - cnt) % 2 === 0;
      const swBits = `${b1}${b2}${b3}${b4}`;

      if (!feasible) continue;
      feasibleCount++;
      let st = 1 ^ b1 ^ b3 ^ b4;
      if (n >= 2) st |= (1 ^ b1 ^ b2) << 1;
      if (n >= 3) st |= (1 ^ b1 ^ b3) << 2;
      const isNew = !seen.has(st);
      seen.add(st);

      const bulbBits = Array.from({ length: m }, (_, i) => ((st >> i) & 1 ? '1' : '0')).join('');
      frames.push(
        makeMathFrame({
          stage: 'ITER',
          stageLabel: `枚举掩码 #${mask}`,
          lineKey: 'state',
          inlay: `b=(${b1},${b2},${b3},${b4}) -> st=${bulbBits}`,
          caption: `掩码 \`${swBits}\` 权重 $s=${cnt} \\le ${presses}$ 且奇偶一致：算出前 ${m} 盏灯状态 \`${bulbBits}\`（${isNew ? '首次发现，加入集合' : '与已有状态重合'}）。`,
          vars: [
            { name: 'mask', value: `${mask} (${swBits})`, changed: true, tone: 'sky' },
            { name: 'cnt', value: String(cnt) },
            { name: 'st', value: bulbBits, changed: true, tone: isNew ? 'emerald' : 'pink' },
            { name: '|seen|', value: String(seen.size), changed: isNew, tone: 'emerald' },
          ],
          legend,
          badges: [
            { label: 'mask', value: swBits, tone: 'sky' },
            { label: '|seen|', value: String(seen.size), tone: 'emerald' },
          ],
          visual: {
            equationLabel: '开关异或映射',
            equationTex: `(b_1,b_2,b_3,b_4) = (${b1},${b2},${b3},${b4}) \\implies \\text{bulbs}_{1..${m}} = \\texttt{${bulbBits}}`,
            bitRows: [
              {
                label: '开关奇偶',
                bits: swBits,
                highlightIndices: bitIndicesOfOne(swBits),
                tone: 'sky',
                note: `s = ${cnt}`,
              },
              {
                label: `前 ${m} 盏灯`,
                bits: bulbBits,
                highlightIndices: bitIndicesOfOne(bulbBits),
                tone: isNew ? 'emerald' : 'pink',
                note: isNew ? '新状态' : '已存在',
              },
            ],
            sequence: renderSeenSeq(isNew ? st : undefined),
            cards: [
              { label: '可行掩码数', value: String(feasibleCount), tone: 'sky' },
              { label: '不同状态数', value: String(seen.size), tone: 'emerald' },
              { label: '空间上限', value: String(1 << m) },
            ],
          },
        })
      );
    }

    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${seen.size}`,
        caption: `全部 $16$ 个奇偶向量枚举完毕，共 ${feasibleCount} 个满足按压约束，去重后得到 $${seen.size}$ 种不同灯泡状态。`,
        vars: [
          { name: 'feasible', value: String(feasibleCount) },
          { name: 'ans', value: String(seen.size), tone: 'emerald' },
        ],
        returnValue: String(seen.size),
        legend,
        badges: [{ label: 'return', value: String(seen.size), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{flipLights}(${n}, ${presses}) = ${seen.size}`,
          sequence: renderSeenSeq(),
          cards: [
            { label: '不同状态总数', value: String(seen.size), tone: 'emerald' },
            { label: '可行奇偶原像', value: String(feasibleCount), tone: 'sky' },
          ],
          isReturn: true,
        },
      })
    );

    return frames;
  },
};
// Ensure Go lineMap aligns cleanly (exact line 13 for `return len(seen)`)
spec672.codeSpecs[0].code = `func flipLights(n int, presses int) int {
    seen := map[int]bool{}
    for mask := 0; mask < 16; mask++ {
        b1, b2, b3, b4 := mask&1, (mask>>1)&1, (mask>>2)&1, (mask>>3)&1
        cnt := b1 + b2 + b3 + b4
        if cnt <= presses && (presses-cnt)%2 == 0 {
            st := 1 ^ b1 ^ b3 ^ b4
            if n >= 2 { st |= (1 ^ b1 ^ b2) << 1 }
            if n >= 3 { st |= (1 ^ b1 ^ b3) << 2 }
            seen[st] = true
        }
    }
    return len(seen)
}`;
spec672.codeSpecs[0].breakpoints = [2, 6, 10, 13];
spec672.codeSpecs[0].lineMap = { entry: 1, init: 2, loop: 3, check: 6, state: 7, return: 13 };

// ---------------------------------------------------------------------------
// #836 矩形重叠
// ---------------------------------------------------------------------------
const spec836: V2ProblemSpec = {
  id: 836,
  archetype: '轴对齐投影降维',
  triggerCue:
    '看到「两个轴对齐矩形判断相交面积是否为正（贴边不算）」，优先想到**笛卡尔积投影降维**：分别在 $x$ 轴与 $y$ 轴用严格不等号判定一维区间正长度相交。',
  summary:
    '轴对齐矩形是 $x$ 区间与 $y$ 区间的笛卡尔积，交集面积为正等价于 $x$ 投影与 $y$ 投影同时存在正长度交集，仅需 $4$ 次严格不等比较即可 $O(1)$ 判定。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '直接在二维平面枚举两矩形的相对位置为什么容易漏？',
      lead: '二维矩形可能呈包含、十字交叉、角点相交、共边相切或斜向分离等十余种位置形态，硬写几何分支既冗长又容易漏判边界。',
      bullets: ['题目强调「仅角或边接触不算重叠」，核心条件是交集面积严格大于 $0$。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '轴对齐矩形可拆为 $X \\times Y$ 两个独立一维区间',
      lead: '两矩形交集满足 $R_1 \\cap R_2 = (X_1 \\cap X_2) \\times (Y_1 \\cap Y_2)$，交集面积等于 $|X_1 \\cap X_2| \\cdot |Y_1 \\cap Y_2|$，乘积为正当且仅当两轴交集长度同时为正。',
      bullets: ['一维非退化区间 $[a_1, a_2]$ 与 $[b_1, b_2]$ 交集长度 $> 0 \\iff \\max(a_1, b_1) < \\min(a_2, b_2) \\iff a_1 < b_2 \\land b_1 < a_2$。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '四个严格不等号一步判定，零算术溢出风险',
      lead: '利用题目保证每个矩形面积非零（自带 $x_1 < x_2, y_1 < y_2$），只需检查两轴交叉端点的严格小于关系即可，全程不做加减法，彻底避免 $\\pm 10^9$ 坐标溢出。',
      formula: '(\\text{rec1}[0] < \\text{rec2}[2] \\land \\text{rec2}[0] < \\text{rec1}[2]) \\;\\land\\; (\\text{rec1}[1] < \\text{rec2}[3] \\land \\text{rec2}[1] < \\text{rec1}[3])',
      formulaCaption: '严格小于号 `<` 天然排除贴边与贴角（交长度为 $0$）的情况。',
      bullets: ['等价于德摩根取反后的「不重叠四形态（左/右/下/上）」。'],
    },
  ],
  pitfalls: [
    {
      label: '不能写成 `<=`',
      detail: '贴边或贴角时端点相等，交集面积为 $0$ 不算重叠，必须使用严格不等号 `<`。',
    },
    {
      label: '与 #1401 边界开闭语义相反',
      detail: '#836 要求交集面积为正（贴边返回 `false`），而 #1401 圆与矩形相切返回 `true`。',
    },
  ],
  statement: {
    description: [
      '矩形以列表 $[x_1, y_1, x_2, y_2]$ 表示，其中 $(x_1, y_1)$ 为左下角，$(x_2, y_2)$ 为右上角。',
      '如果两矩形相交的面积为**正**（仅在角或边接触不算），返回 `true`；否则返回 `false`。',
    ],
    examples: [
      { input: 'rec1 = [0,0,2,2], rec2 = [1,1,3,3]', output: 'true' },
      { input: 'rec1 = [0,0,1,1], rec2 = [1,0,2,1]', output: 'false', explanation: '两矩形仅共一条竖边，交集面积为 $0$。' },
      { input: 'rec1 = [0,0,1,1], rec2 = [2,2,3,3]', output: 'false' },
    ],
    constraints: ['$-10^9 \\le \\text{rec1}[i], \\text{rec2}[i] \\le 10^9$', '两矩形均为面积不为零的有效矩形'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'rec1', label: 'rec1 =', widthClass: 'w-32', placeholder: '0,0,2,2', maxLength: 48 },
    { key: 'rec2', label: 'rec2 =', widthClass: 'w-32', placeholder: '1,1,3,3', maxLength: 48 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (重叠)', inputs: { rec1: '0,0,2,2', rec2: '1,1,3,3' }, expectedReturn: 'true' },
    { id: 'ex2', label: '示例 2 (贴边)', inputs: { rec1: '0,0,1,1', rec2: '1,0,2,1' }, expectedReturn: 'false' },
    { id: 'ex3', label: '示例 3 (分离)', inputs: { rec1: '0,0,1,1', rec2: '2,2,3,3' }, expectedReturn: 'false' },
  ],
  invalidMessage: '请输入两个有效的 4 元坐标数组 [x1,y1,x2,y2]，且满足 x1 < x2、y1 < y2。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 3, 4],
      lineMap: { entry: 1, checkX: 2, checkY: 3, return: 4 },
      code: `func isRectangleOverlap(rec1 []int, rec2 []int) bool {
    xOverlap := rec1[0] < rec2[2] && rec2[0] < rec1[2]
    yOverlap := rec1[1] < rec2[3] && rec2[1] < rec1[3]
    return xOverlap && yOverlap
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 4, 5],
      lineMap: { entry: 2, checkX: 3, checkY: 4, return: 5 },
      code: `class Solution:
    def isRectangleOverlap(self, rec1: List[int], rec2: List[int]) -> bool:
        x_overlap = rec1[0] < rec2[2] and rec2[0] < rec1[2]
        y_overlap = rec1[1] < rec2[3] and rec2[1] < rec1[3]
        return x_overlap and y_overlap`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 5, 6],
      lineMap: { entry: 3, checkX: 4, checkY: 5, return: 6 },
      code: `class Solution {
public:
    bool isRectangleOverlap(vector<int>& rec1, vector<int>& rec2) {
        bool xOverlap = rec1[0] < rec2[2] && rec2[0] < rec1[2];
        bool yOverlap = rec1[1] < rec2[3] && rec2[1] < rec1[3];
        return xOverlap && yOverlap;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 4, 5],
      lineMap: { entry: 2, checkX: 3, checkY: 4, return: 5 },
      code: `class Solution {
    public boolean isRectangleOverlap(int[] rec1, int[] rec2) {
        boolean xOverlap = rec1[0] < rec2[2] && rec2[0] < rec1[2];
        boolean yOverlap = rec1[1] < rec2[3] && rec2[1] < rec1[3];
        return xOverlap && yOverlap;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const r1 = parseIntArray(inputs.rec1, { minLen: 4, maxLen: 4, minVal: -1e9, maxVal: 1e9 });
    const r2 = parseIntArray(inputs.rec2, { minLen: 4, maxLen: 4, minVal: -1e9, maxVal: 1e9 });
    if (!r1 || !r2) return [];
    if (r1[0] >= r1[2] || r1[1] >= r1[3] || r2[0] >= r2[2] || r2[1] >= r2[3]) return [];

    const xLo = Math.max(r1[0], r2[0]);
    const xHi = Math.min(r1[2], r2[2]);
    const xLen = Math.max(0, xHi - xLo);
    const xOverlap = r1[0] < r2[2] && r2[0] < r1[2];

    const yLo = Math.max(r1[1], r2[1]);
    const yHi = Math.min(r1[3], r2[3]);
    const yLen = Math.max(0, yHi - yLo);
    const yOverlap = r1[1] < r2[3] && r2[1] < r1[3];

    const ans = xOverlap && yOverlap;
    const legend = [
      { label: '正长度相交', tone: 'emerald' as const },
      { label: '无正交（贴边或分离）', tone: 'pink' as const },
    ];

    return [
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `rec1=[${r1.join(',')}], rec2=[${r2.join(',')}]`,
        caption: `读入两矩形：$\\text{rec1} = [${r1[0]}, ${r1[2]}] \\times [${r1[1]}, ${r1[3]}]$，$\\text{rec2} = [${r2[0]}, ${r2[2]}] \\times [${r2[1]}, ${r2[3]}]$。拆为 $x, y$ 两条数轴独立判交。`,
        vars: [
          { name: 'rec1', value: `[${r1.join(', ')}]`, changed: true, tone: 'sky' },
          { name: 'rec2', value: `[${r2.join(', ')}]`, changed: true, tone: 'sky' },
        ],
        legend,
        visual: {
          equationLabel: '笛卡尔积分解',
          equationTex: `R_1 \\cap R_2 = ([${r1[0]},${r1[2]}] \\cap [${r2[0]},${r2[2]}]) \\times ([${r1[1]},${r1[3]}] \\cap [${r2[1]},${r2[3]}])`,
          cards: [
            { label: 'X 投影', value: `[${r1[0]},${r1[2]}] vs [${r2[0]},${r2[2]}]`, tone: 'sky' },
            { label: 'Y 投影', value: `[${r1[1]},${r1[3]}] vs [${r2[1]},${r2[3]}]`, tone: 'sky' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '检查 X 轴投影',
        lineKey: 'checkX',
        inlay: `xOverlap = ${xOverlap}`,
        caption: `检查 $x$ 轴：$${r1[0]} < ${r2[2]}$ 且 $${r2[0]} < ${r1[2]}$ 结果为 \`${xOverlap}\`（交长度 $\\max(0, ${xHi} - ${xLo}) = ${xLen}$）。`,
        vars: [
          { name: 'xOverlap', value: String(xOverlap), changed: true, tone: xOverlap ? 'emerald' : 'pink' },
          { name: 'xLen', value: String(xLen) },
        ],
        legend,
        badges: [{ label: 'xOverlap', value: String(xOverlap), tone: xOverlap ? 'emerald' : 'pink' }],
        visual: {
          equationLabel: 'X 轴正交判定',
          equationTex: `${r1[0]} < ${r2[2]} \\;\\land\\; ${r2[0]} < ${r1[2]} \\implies \\text{${xOverlap}} \\quad (w = ${xLen})`,
          sequence: [
            { value: `[${r1[0]},${r1[2]}]`, sub: 'rec1.X', tone: 'sky' },
            { value: `[${r2[0]},${r2[2]}]`, sub: 'rec2.X', tone: 'sky' },
            { value: `w=${xLen}`, sub: xOverlap ? '正长度' : xHi === xLo ? '仅贴边' : '相离', tone: xOverlap ? 'emerald' : 'pink', pointer: 'X交' },
          ],
          cards: [
            { label: 'max(x1)', value: String(xLo) },
            { label: 'min(x2)', value: String(xHi) },
            { label: 'xOverlap', value: String(xOverlap), tone: xOverlap ? 'emerald' : 'pink' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'PHASE2',
        stageLabel: '检查 Y 轴投影',
        lineKey: 'checkY',
        inlay: `yOverlap = ${yOverlap}`,
        caption: `检查 $y$ 轴：$${r1[1]} < ${r2[3]}$ 且 $${r2[1]} < ${r1[3]}$ 结果为 \`${yOverlap}\`（交长度 $\\max(0, ${yHi} - ${yLo}) = ${yLen}$）。`,
        vars: [
          { name: 'xOverlap', value: String(xOverlap), tone: xOverlap ? 'emerald' : 'pink' },
          { name: 'yOverlap', value: String(yOverlap), changed: true, tone: yOverlap ? 'emerald' : 'pink' },
          { name: 'yLen', value: String(yLen) },
        ],
        legend,
        badges: [
          { label: 'xOverlap', value: String(xOverlap), tone: xOverlap ? 'emerald' : 'pink' },
          { label: 'yOverlap', value: String(yOverlap), tone: yOverlap ? 'emerald' : 'pink' },
        ],
        visual: {
          equationLabel: 'Y 轴正交判定',
          equationTex: `${r1[1]} < ${r2[3]} \\;\\land\\; ${r2[1]} < ${r1[3]} \\implies \\text{${yOverlap}} \\quad (h = ${yLen})`,
          sequence: [
            { value: `[${r1[1]},${r1[3]}]`, sub: 'rec1.Y', tone: 'sky' },
            { value: `[${r2[1]},${r2[3]}]`, sub: 'rec2.Y', tone: 'sky' },
            { value: `h=${yLen}`, sub: yOverlap ? '正长度' : yHi === yLo ? '仅贴边' : '相离', tone: yOverlap ? 'emerald' : 'pink', pointer: 'Y交' },
          ],
          cards: [
            { label: 'max(y1)', value: String(yLo) },
            { label: 'min(y2)', value: String(yHi) },
            { label: 'yOverlap', value: String(yOverlap), tone: yOverlap ? 'emerald' : 'pink' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `交集面积为 $${xLen} \\times ${yLen} = ${xLen * yLen}$，返回 \`${ans}\`。`,
        vars: [
          { name: 'xOverlap', value: String(xOverlap) },
          { name: 'yOverlap', value: String(yOverlap) },
          { name: 'area', value: String(xLen * yLen), tone: ans ? 'emerald' : 'pink' },
        ],
        returnValue: String(ans),
        legend,
        badges: [{ label: 'return', value: String(ans), tone: ans ? 'emerald' : 'pink' }],
        visual: {
          equationLabel: '最终判定',
          equationTex: `\\text{Area} = ${xLen} \\times ${yLen} = ${xLen * yLen} ${ans ? '> 0' : '= 0'} \\implies \\texttt{${ans}}`,
          cards: [
            { label: 'X 交长度', value: String(xLen), tone: xOverlap ? 'emerald' : 'pink' },
            { label: 'Y 交长度', value: String(yLen), tone: yOverlap ? 'emerald' : 'pink' },
            { label: '是否重叠', value: String(ans), tone: ans ? 'emerald' : 'pink' },
          ],
          isReturn: true,
        },
      }),
    ];
  },
};

// ---------------------------------------------------------------------------
// #1401 圆和矩形是否有重叠
// ---------------------------------------------------------------------------
const spec1401: V2ProblemSpec = {
  id: 1401,
  archetype: '逐维 Clamp 最近点几何',
  triggerCue:
    '看到「判断闭圆盘与轴对齐闭矩形是否有公共点（含相切边界）」，优先想到**逐维 clamp 求矩形上离圆心最近的点 $(n_x, n_y)$ + 全整数平方距离比较 $\\le r^2$**。',
  summary:
    '欧氏平方距离按坐标轴可分，分别将圆心横纵坐标夹紧到矩形闭区间 $[x_1, x_2]$ 与 $[y_1, y_2]$ 得到最近点，再全整数比较 $d_x^2 + d_y^2 \\le r^2$。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '把圆心相对矩形分成九宫格（内部/四边/四角）为什么繁琐？',
      lead: '手工分类讨论圆心落在矩形内部、四条边带还是四个角区需要大量 `if-else` 分支，既容易漏边界又容易把相切符号写错。',
      bullets: ['圆与矩形皆为闭集，存在公共点等价于矩形上离圆心最近点的距离不超过半径 $r$。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '平方距离按维解耦：每维独立 clamp 一步覆盖九宫格',
      lead: '欧氏平方距离 $(x - c_x)^2 + (y - c_y)^2$ 中两项完全独立，在矩形 $[x_1, x_2] \\times [y_1, y_2]$ 内使每一项各自最小的坐标就是逐维夹紧点。',
      bullets: ['$n_x = \\max(x_1, \\min(c_x, x_2))$，$n_y = \\max(y_1, \\min(c_y, y_2))$，内部点返回圆心自身，边带返回垂足，角区返回角点。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '全整数平方比较 $(n_x-c_x)^2 + (n_y-c_y)^2 \\le r^2$',
      lead: '直接比较平方距离规避 `sqrt` 浮点误差，等号 $\\le$ 精确覆盖相切情形。坐标绝对值 $\\le 10^4$，最大平方距离 $8 \\times 10^8 < 2^{31}-1$，安全无溢出。',
      formula: 'n_x = \\max(x_1, \\min(c_x, x_2)),\\quad n_y = \\max(y_1, \\min(c_y, y_2)),\\quad (n_x-c_x)^2 + (n_y-c_y)^2 \\le r^2',
      formulaCaption: '一条公式统一内部、四边带与四角区全部 $9$ 类相对位置。',
      bullets: ['与 #836 相反，本题闭集语义下相切（$d^2 = r^2$）必须返回 `true`。'],
    },
  ],
  pitfalls: [
    {
      label: '相切必须用 `<=`',
      detail: '题目规定包括点落在边界上的情况，若误写 `<` 会在示例 1（点 $(1,0)$ 处相切）直接失败。',
    },
    {
      label: '避免开根号浮点比较',
      detail: '使用整数平方比较 $d_x^2 + d_y^2 \\le r^2$，完全杜绝浮点精度抖动。',
    },
  ],
  statement: {
    description: [
      '给你一个以 $(\\text{radius}, x_{\\text{Center}}, y_{\\text{Center}})$ 表示的圆和一个轴对齐矩形 $(x_1, y_1, x_2, y_2)$。',
      '检测是否存在同时属于圆和矩形（均含边界）的点，存在返回 `true`，否则返回 `false`。',
    ],
    examples: [
      { input: 'radius = 1, xCenter = 0, yCenter = 0, x1 = 1, y1 = -1, x2 = 3, y2 = 1', output: 'true', explanation: '在点 $(1, 0)$ 处恰好相切。' },
      { input: 'radius = 1, xCenter = 1, yCenter = 1, x1 = 1, y1 = -3, x2 = 2, y2 = -1', output: 'false' },
      { input: 'radius = 1, xCenter = 0, yCenter = 0, x1 = -1, y1 = 0, x2 = 0, y2 = 1', output: 'true' },
    ],
    constraints: ['$1 \\le \\text{radius} \\le 2000$', '$-10^4 \\le x_{\\text{Center}}, y_{\\text{Center}}, x_1, y_1, x_2, y_2 \\le 10^4$', '$x_1 < x_2,\\; y_1 < y_2$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'circle', label: 'r,cx,cy =', widthClass: 'w-28', placeholder: '1,0,0', maxLength: 32 },
    { key: 'rect', label: 'x1,y1,x2,y2 =', widthClass: 'w-32', placeholder: '1,-1,3,1', maxLength: 40 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (相切)', inputs: { circle: '1,0,0', rect: '1,-1,3,1' }, expectedReturn: 'true' },
    { id: 'ex2', label: '示例 2 (分离)', inputs: { circle: '1,1,1', rect: '1,-3,2,-1' }, expectedReturn: 'false' },
    { id: 'ex3', label: '示例 3 (交叠)', inputs: { circle: '1,0,0', rect: '-1,0,0,1' }, expectedReturn: 'true' },
  ],
  invalidMessage: '请输入有效的圆参数 (r,cx,cy) 与矩形参数 (x1,y1,x2,y2)，满足 r >= 1, x1 < x2, y1 < y2。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 3, 4, 5],
      lineMap: { entry: 1, clampX: 2, clampY: 3, dist: 4, return: 5 },
      code: `func checkOverlap(radius, xCenter, yCenter, x1, y1, x2, y2 int) bool {
    nx := max(x1, min(xCenter, x2))
    ny := max(y1, min(yCenter, y2))
    dx, dy := nx-xCenter, ny-yCenter
    return dx*dx+dy*dy <= radius*radius
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 4, 5, 6],
      lineMap: { entry: 2, clampX: 3, clampY: 4, dist: 5, return: 6 },
      code: `class Solution:
    def checkOverlap(self, radius: int, xCenter: int, yCenter: int, x1: int, y1: int, x2: int, y2: int) -> bool:
        nx = max(x1, min(xCenter, x2))
        ny = max(y1, min(yCenter, y2))
        dx, dy = nx - xCenter, ny - yCenter
        return dx * dx + dy * dy <= radius * radius`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 5, 6, 7],
      lineMap: { entry: 3, clampX: 4, clampY: 5, dist: 6, return: 7 },
      code: `class Solution {
public:
    bool checkOverlap(int radius, int xCenter, int yCenter, int x1, int y1, int x2, int y2) {
        int nx = max(x1, min(xCenter, x2));
        int ny = max(y1, min(yCenter, y2));
        int dx = nx - xCenter, dy = ny - yCenter;
        return dx * dx + dy * dy <= radius * radius;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 4, 5, 6],
      lineMap: { entry: 2, clampX: 3, clampY: 4, dist: 5, return: 6 },
      code: `class Solution {
    public boolean checkOverlap(int radius, int xCenter, int yCenter, int x1, int y1, int x2, int y2) {
        int nx = Math.max(x1, Math.min(xCenter, x2));
        int ny = Math.max(y1, Math.min(yCenter, y2));
        int dx = nx - xCenter, dy = ny - yCenter;
        return dx * dx + dy * dy <= radius * radius;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const c = parseIntArray(inputs.circle, { minLen: 3, maxLen: 3, minVal: -10000, maxVal: 10000 });
    const r = parseIntArray(inputs.rect, { minLen: 4, maxLen: 4, minVal: -10000, maxVal: 10000 });
    if (!c || !r) return [];
    const [radius, cx, cy] = c;
    const [x1, y1, x2, y2] = r;
    if (radius < 1 || radius > 2000 || x1 >= x2 || y1 >= y2) return [];

    const nx = Math.max(x1, Math.min(cx, x2));
    const ny = Math.max(y1, Math.min(cy, y2));
    const dx = nx - cx;
    const dy = ny - cy;
    const d2 = dx * dx + dy * dy;
    const r2 = radius * radius;
    const ans = d2 <= r2;

    const legend = [
      { label: '夹紧最近点', tone: 'sky' as const },
      { label: '在圆内/相切', tone: 'emerald' as const },
      { label: '超出半径', tone: 'pink' as const },
    ];

    return [
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `C=(${cx},${cy}), r=${radius}`,
        caption: `圆心 $C=(${cx}, ${cy})$、半径 $r=${radius}$；矩形 $R = [${x1}, ${x2}] \\times [${y1}, ${y2}]$。通过逐维 clamp 找最近点。`,
        vars: [
          { name: 'circle', value: `r=${radius}, (${cx},${cy})`, changed: true, tone: 'sky' },
          { name: 'rect', value: `[${x1},${x2}]x[${y1},${y2}]`, changed: true, tone: 'sky' },
        ],
        legend,
        visual: {
          equationLabel: '几何目标',
          equationTex: `\\min_{(x,y) \\in [${x1},${x2}]\\times[${y1},${y2}]} \\bigl((x-${cx})^2 + (y-${cy})^2\\bigr) \\stackrel{?}{\\le} ${radius}^2`,
          cards: [
            { label: '圆心 (cx, cy)', value: `(${cx}, ${cy})`, tone: 'sky' },
            { label: '半径平方 r^2', value: String(r2), sub: `r = ${radius}` },
            { label: '矩形范围', value: `[${x1},${x2}]×[${y1},${y2}]` },
          ],
        },
      }),
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '夹紧 X 坐标',
        lineKey: 'clampX',
        inlay: `nx = ${nx}`,
        caption: `将 $c_x = ${cx}$ 夹紧到 $[${x1}, ${x2}]$，得到最近点横坐标 $n_x = ${nx}$。`,
        vars: [
          { name: 'nx', value: String(nx), changed: true, tone: 'sky' },
          { name: 'cx', value: String(cx) },
        ],
        legend,
        badges: [{ label: 'nx', value: String(nx), tone: 'sky' }],
        visual: {
          equationLabel: 'X 维 Clamp',
          equationTex: `n_x = \\max(${x1}, \\min(${cx}, ${x2})) = ${nx}`,
          sequence: [
            { value: String(x1), sub: 'x1', tone: nx === x1 ? 'sky' : 'neutral' },
            { value: String(cx), sub: 'cx', tone: 'neutral', pointer: cx >= x1 && cx <= x2 ? 'nx' : undefined },
            { value: String(x2), sub: 'x2', tone: nx === x2 ? 'sky' : 'neutral' },
          ],
          cards: [
            { label: '夹紧后 nx', value: String(nx), tone: 'sky' },
            { label: '横偏移 dx', value: String(dx) },
          ],
        },
      }),
      makeMathFrame({
        stage: 'PHASE2',
        stageLabel: '夹紧 Y 坐标',
        lineKey: 'clampY',
        inlay: `ny = ${ny}`,
        caption: `将 $c_y = ${cy}$ 夹紧到 $[${y1}, ${y2}]$，得到最近点 $N = (${nx}, ${ny})$。`,
        vars: [
          { name: 'nx', value: String(nx) },
          { name: 'ny', value: String(ny), changed: true, tone: 'sky' },
        ],
        legend,
        badges: [
          { label: 'N', value: `(${nx}, ${ny})`, tone: 'sky' },
        ],
        visual: {
          equationLabel: 'Y 维 Clamp',
          equationTex: `n_y = \\max(${y1}, \\min(${cy}, ${y2})) = ${ny} \\implies N = (${nx}, ${ny})`,
          sequence: [
            { value: String(y1), sub: 'y1', tone: ny === y1 ? 'sky' : 'neutral' },
            { value: String(cy), sub: 'cy', tone: 'neutral', pointer: cy >= y1 && cy <= y2 ? 'ny' : undefined },
            { value: String(y2), sub: 'y2', tone: ny === y2 ? 'sky' : 'neutral' },
          ],
          cards: [
            { label: '最近点 N', value: `(${nx}, ${ny})`, tone: 'sky' },
            { label: '纵偏移 dy', value: String(dy) },
          ],
        },
      }),
      makeMathFrame({
        stage: 'ITER',
        stageLabel: '计算平方距离',
        lineKey: 'dist',
        inlay: `dx=${dx}, dy=${dy}, d2=${d2}`,
        caption: `计算位移向量 $(d_x, d_y) = (${dx}, ${dy})$，平方距离 $d^2 = ${dx}^2 + ${dy}^2 = ${d2}$，与 $r^2 = ${r2}$ 比较。`,
        vars: [
          { name: 'dx', value: String(dx), changed: true },
          { name: 'dy', value: String(dy), changed: true },
          { name: 'd2', value: String(d2), changed: true, tone: ans ? 'emerald' : 'pink' },
          { name: 'r2', value: String(r2) },
        ],
        legend,
        badges: [
          { label: 'd^2', value: String(d2), tone: ans ? 'emerald' : 'pink' },
          { label: 'r^2', value: String(r2), tone: 'neutral' },
        ],
        visual: {
          equationLabel: '全整数距离比较',
          equationTex: `d^2 = (${dx})^2 + (${dy})^2 = ${d2} ${ans ? '\\le' : '>'} ${r2} = r^2`,
          cards: [
            { label: '平方距离 d^2', value: String(d2), tone: ans ? 'emerald' : 'pink' },
            { label: '半径平方 r^2', value: String(r2), tone: 'sky' },
            { label: '位置关系', value: d2 === r2 ? '恰好相切' : ans ? '相交/包含' : '完全分离', tone: ans ? 'emerald' : 'pink' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `$d^2 = ${d2} ${ans ? '\\le' : '>'} ${r2}$，圆与矩形${ans ? '存在公共点' : '无公共点'}，返回 \`${ans}\`。`,
        vars: [
          { name: 'd2', value: String(d2), tone: ans ? 'emerald' : 'pink' },
          { name: 'r2', value: String(r2) },
        ],
        returnValue: String(ans),
        legend,
        badges: [{ label: 'return', value: String(ans), tone: ans ? 'emerald' : 'pink' }],
        visual: {
          equationLabel: '最终判定',
          equationTex: `${d2} ${ans ? '\\le' : '>'} ${r2} \\implies \\texttt{${ans}}`,
          cards: [
            { label: '最近点 N', value: `(${nx}, ${ny})`, tone: 'sky' },
            { label: 'd^2 vs r^2', value: `${d2} vs ${r2}`, tone: ans ? 'emerald' : 'pink' },
            { label: '是否重叠', value: String(ans), tone: ans ? 'emerald' : 'pink' },
          ],
          isReturn: true,
        },
      }),
    ];
  },
};

// ---------------------------------------------------------------------------
// #2409 统计共同度过的日子数
// ---------------------------------------------------------------------------
const MONTH_DAYS_2409 = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_PREFIX_2409 = [0, 0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

function parseDateMMDD(raw: string): { text: string; m: number; d: number; doy: number } | null {
  const s = raw.trim();
  const match = /^(\d{2})-(\d{2})$/.exec(s);
  if (!match) return null;
  const m = Number(match[1]);
  const d = Number(match[2]);
  if (m < 1 || m > 12) return null;
  if (d < 1 || d > MONTH_DAYS_2409[m]) return null;
  return { text: s, m, d, doy: MONTH_PREFIX_2409[m] + d };
}

function parseDatePair(raw: string | undefined) {
  if (!raw) return null;
  const parts = raw.trim().split(/[\s,]+/).filter(Boolean);
  if (parts.length !== 2) return null;
  const a = parseDateMMDD(parts[0]);
  const b = parseDateMMDD(parts[1]);
  if (!a || !b || a.doy > b.doy) return null;
  return [a, b] as const;
}

const spec2409: V2ProblemSpec = {
  id: 2409,
  archetype: '日历前缀和与闭区间求交',
  triggerCue:
    '看到「同一年非闰年的两个闭日期区间 `"MM-DD"` 求共同天数」，优先想到**月份天数前缀和映射为一维序数 $1 \\dots 365$ + 闭区间交集长度公式 $\\max(0, \\min(\\text{end}) - \\max(\\text{start}) + 1)$**。',
  summary:
    '通过非闰年每月天数前缀和将四个 `"MM-DD"` 统一转为年内第几天，把二维月日问题压成一维闭区间取交，一步计算共同天数。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '按月日拆分支判断跨月天数为什么容易写乱？',
      lead: '直接比较 `"MM-DD"` 并分同月/跨月计算天数，需要处理大小月与 $28$ 天二月等繁琐条件；即便开 $365$ 格数组逐日打标也多余占空间。',
      bullets: ['同一非闰年总共固定 $365$ 天，月和日完全可以无损压成单一线性坐标。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '月份前缀和统一坐标：$\\text{doy}(m, d) = \\text{prefix}[m] + d$',
      lead: '预计算 $\\text{prefix}[m] = \\sum_{i=1}^{m-1} \\text{days}[i]$ 后，每个日期立即映射到 $[1, 365]$ 的整数序数，两人行程化为闭区间 $[a_1, a_2]$ 与 $[b_1, b_2]$。',
      bullets: ['共同在场从较晚到达 $\\max(a_1, b_1)$ 开始，到较早离开 $\\min(a_2, b_2)$ 结束。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '闭区间交长度加 $1$ 并对相离做 $0$ 截断',
      lead: '因为到达日与离开日均计入在场，闭区间 $[\\text{start}, \\text{end}]$ 包含 $\\text{end} - \\text{start} + 1$ 天；两区间不相交时取 $\\max(0, \\cdot)$ 截断为 $0$。',
      formula: '\\text{ans} = \\max\\bigl(0,\\; \\min(a_2, b_2) - \\max(a_1, b_1) + 1\\bigr)',
      formulaCaption: '与 #836 严格不等判定相反，本题是闭区间度量，端点重合时贡献 $1$ 天。',
      bullets: ['固定 $12$ 个月查表与 $3$ 次极值比较，时空均严格 $O(1)$。'],
    },
  ],
  pitfalls: [
    {
      label: '漏写闭区间 `+ 1`',
      detail: '例如 $[228, 230]$ 包含 $16, 17, 18$ 号共 $3$ 天，直接减得 $2$ 会少算一天。',
    },
    {
      label: '相离时忘记与 $0$ 取最大',
      detail: '若两区间无交集，$\\text{end} - \\text{start} + 1$ 为非正数，必须用 $\\max(0, \\cdot)$ 截断。',
    },
  ],
  statement: {
    description: [
      'Alice 和 Bob 在同一非闰年分别在 $[\\text{arriveAlice}, \\text{leaveAlice}]$ 与 $[\\text{arriveBob}, \\text{leaveBob}]$（均为 `"MM-DD"` 闭区间）访问罗马。',
      '返回两人同时在罗马的天数。',
    ],
    examples: [
      { input: 'arriveAlice = "08-15", leaveAlice = "08-18", arriveBob = "08-16", leaveBob = "08-19"', output: '3', explanation: '共同日期为 8 月 16、17、18 号，共 $3$ 天。' },
      { input: 'arriveAlice = "10-01", leaveAlice = "10-31", arriveBob = "11-01", leaveBob = "12-31"', output: '0', explanation: '两闭区间不相交，返回 $0$。' },
    ],
    constraints: ['所有日期格式均为 `"MM-DD"` 且为非闰年有效日期', '到达日期不晚于离开日期'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'alice', label: 'Alice =', widthClass: 'w-32', placeholder: '08-15,08-18', maxLength: 20 },
    { key: 'bob', label: 'Bob =', widthClass: 'w-32', placeholder: '08-16,08-19', maxLength: 20 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (重叠3天)', inputs: { alice: '08-15,08-18', bob: '08-16,08-19' }, expectedReturn: '3' },
    { id: 'ex2', label: '示例 2 (相离0天)', inputs: { alice: '10-01,10-31', bob: '11-01,12-31' }, expectedReturn: '0' },
    { id: 'edge1', label: '跨非闰二月 (1天)', inputs: { alice: '02-28,03-01', bob: '03-01,03-05' }, expectedReturn: '1' },
  ],
  invalidMessage: '请按 "MM-DD,MM-DD" 输入有效的非闰年日期区间，且到达日期不晚于离开日期。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 6, 8, 9],
      lineMap: { entry: 1, prefix: 2, convert: 6, intersect: 8, return: 9 },
      code: `func countDaysTogether(a1, a2, b1, b2 string) int {
    pre := [13]int{0, 0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334}
    doy := func(s string) int {
        return pre[int(s[0]-'0')*10+int(s[1]-'0')] + int(s[3]-'0')*10 + int(s[4]-'0')
    }
    start := max(doy(a1), doy(b1))
    end := min(doy(a2), doy(b2))
    ans := max(0, end-start+1)
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 5, 7, 8],
      lineMap: { entry: 2, prefix: 3, convert: 5, intersect: 7, return: 8 },
      code: `class Solution:
    def countDaysTogether(self, a1: str, a2: str, b1: str, b2: str) -> int:
        pre = (0, 0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)
        doy = lambda s: pre[int(s[:2])] + int(s[3:])
        start = max(doy(a1), doy(b1))
        end = min(doy(a2), doy(b2))
        ans = max(0, end - start + 1)
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 6, 8, 9],
      lineMap: { entry: 3, prefix: 4, convert: 6, intersect: 8, return: 9 },
      code: `class Solution {
public:
    int countDaysTogether(string a1, string a2, string b1, string b2) {
        int pre[13] = {0, 0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334};
        auto doy = [&](const string& s) { return pre[stoi(s.substr(0, 2))] + stoi(s.substr(3)); };
        int start = max(doy(a1), doy(b1));
        int end = min(doy(a2), doy(b2));
        int ans = max(0, end - start + 1);
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 4, 6, 7],
      lineMap: { entry: 2, prefix: 3, convert: 4, intersect: 6, return: 7 },
      code: `class Solution {
    public int countDaysTogether(String a1, String a2, String b1, String b2) {
        int[] pre = {0, 0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334};
        int start = Math.max(doy(a1, pre), doy(b1, pre));
        int end = Math.min(doy(a2, pre), doy(b2, pre));
        int ans = Math.max(0, end - start + 1);
        return ans;
    }
    private int doy(String s, int[] pre) { return pre[Integer.parseInt(s.substring(0, 2))] + Integer.parseInt(s.substring(3)); }
}`,
    },
  ],
  generateTrace(inputs) {
    const aPair = parseDatePair(inputs.alice);
    const bPair = parseDatePair(inputs.bob);
    if (!aPair || !bPair) return [];
    const [a1, a2] = aPair;
    const [b1, b2] = bPair;
    const start = Math.max(a1.doy, b1.doy);
    const end = Math.min(a2.doy, b2.doy);
    const ans = Math.max(0, end - start + 1);

    const legend = [
      { label: '日期转序数', tone: 'sky' as const },
      { label: '共同在场交集', tone: 'emerald' as const },
      { label: '无交集截断', tone: 'pink' as const },
    ];

    return [
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `Alice=[${a1.text},${a2.text}], Bob=[${b1.text},${b2.text}]`,
        caption: `读入两段闭日期区间：Alice \`[${a1.text}, ${a2.text}]\`，Bob \`[${b1.text}, ${b2.text}]\`。`,
        vars: [
          { name: 'Alice', value: `[${a1.text}, ${a2.text}]`, changed: true, tone: 'sky' },
          { name: 'Bob', value: `[${b1.text}, ${b2.text}]`, changed: true, tone: 'sky' },
        ],
        legend,
        visual: {
          equationLabel: '坐标映射',
          equationTex: `\\text{doy}(m, d) = \\text{pre}[m] + d \\in [1, 365]`,
          cards: [
            { label: 'Alice 行程', value: `${a1.text} ~ ${a2.text}`, tone: 'sky' },
            { label: 'Bob 行程', value: `${b1.text} ~ ${b2.text}`, tone: 'sky' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'INIT',
        stageLabel: '准备月份前缀和',
        lineKey: 'prefix',
        inlay: 'pre[1..12] ready',
        caption: `使用非闰年每月天数前缀和数组 $\\text{pre}$：例如 $2$ 月底累计 $59$ 天、$8$ 月前累计 $212$ 天。`,
        vars: [
          { name: `pre[${a1.m}]`, value: String(MONTH_PREFIX_2409[a1.m]) },
          { name: `pre[${b1.m}]`, value: String(MONTH_PREFIX_2409[b1.m]) },
        ],
        legend,
        visual: {
          equationLabel: '月份前缀表',
          equationTex: `\\text{pre}[${a1.m}] = ${MONTH_PREFIX_2409[a1.m]}, \\quad \\text{pre}[${b1.m}] = ${MONTH_PREFIX_2409[b1.m]}`,
          sequence: [
            { value: String(a1.doy), sub: `A到 ${a1.text}`, tone: 'sky' },
            { value: String(a2.doy), sub: `A离 ${a2.text}`, tone: 'sky' },
            { value: String(b1.doy), sub: `B到 ${b1.text}`, tone: 'sky' },
            { value: String(b2.doy), sub: `B离 ${b2.text}`, tone: 'sky' },
          ],
          cards: [
            { label: 'Alice 序数', value: `[${a1.doy}, ${a2.doy}]`, tone: 'sky' },
            { label: 'Bob 序数', value: `[${b1.doy}, ${b2.doy}]`, tone: 'sky' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '计算交集端点',
        lineKey: 'convert',
        inlay: `start=${start}, end=${end}`,
        caption: `较晚到达 $\\text{start} = \\max(${a1.doy}, ${b1.doy}) = ${start}$，较早离开 $\\text{end} = \\min(${a2.doy}, ${b2.doy}) = ${end}$。`,
        vars: [
          { name: 'start', value: String(start), changed: true, tone: 'sky' },
          { name: 'end', value: String(end), changed: true, tone: 'sky' },
        ],
        legend,
        badges: [
          { label: 'start', value: String(start), tone: 'sky' },
          { label: 'end', value: String(end), tone: 'sky' },
        ],
        visual: {
          equationLabel: '闭区间取交',
          equationTex: `\\text{start} = \\max(${a1.doy}, ${b1.doy}) = ${start}, \\qquad \\text{end} = \\min(${a2.doy}, ${b2.doy}) = ${end}`,
          sequence: [
            { value: String(a1.doy), sub: 'A到', tone: a1.doy === start ? 'emerald' : 'neutral', pointer: a1.doy === start ? 'start' : undefined },
            { value: String(b1.doy), sub: 'B到', tone: b1.doy === start ? 'emerald' : 'neutral', pointer: b1.doy === start && a1.doy !== start ? 'start' : undefined },
            { value: String(a2.doy), sub: 'A离', tone: a2.doy === end ? 'emerald' : 'neutral', pointer: a2.doy === end ? 'end' : undefined },
            { value: String(b2.doy), sub: 'B离', tone: b2.doy === end ? 'emerald' : 'neutral', pointer: b2.doy === end && a2.doy !== end ? 'end' : undefined },
          ],
          cards: [
            { label: '交集起点 start', value: String(start), tone: 'sky' },
            { label: '交集终点 end', value: String(end), tone: 'sky' },
            { label: 'end - start + 1', value: String(end - start + 1), tone: ans > 0 ? 'emerald' : 'pink' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'PHASE2',
        stageLabel: '闭区间截断求长',
        lineKey: 'intersect',
        inlay: `ans = max(0, ${end - start + 1}) = ${ans}`,
        caption: `执行闭区间长度公式 $\\max(0, ${end} - ${start} + 1) = ${ans}$。`,
        vars: [
          { name: 'start', value: String(start) },
          { name: 'end', value: String(end) },
          { name: 'ans', value: String(ans), changed: true, tone: ans > 0 ? 'emerald' : 'pink' },
        ],
        legend,
        badges: [{ label: 'ans', value: String(ans), tone: ans > 0 ? 'emerald' : 'pink' }],
        visual: {
          equationLabel: '正部截断',
          equationTex: `\\text{ans} = \\max(0,\\; ${end} - ${start} + 1) = ${ans}`,
          cards: [
            { label: '原始差值 + 1', value: String(end - start + 1) },
            { label: '共同天数', value: String(ans), tone: ans > 0 ? 'emerald' : 'pink' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `两人共同在罗马的天数为 $${ans}$ 天，返回 \`${ans}\`。`,
        vars: [{ name: 'ans', value: String(ans), tone: 'emerald' }],
        returnValue: String(ans),
        legend,
        badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{countDaysTogether} = ${ans}`,
          cards: [
            { label: 'Alice', value: `[${a1.doy}, ${a2.doy}]` },
            { label: 'Bob', value: `[${b1.doy}, ${b2.doy}]` },
            { label: '共同天数', value: String(ans), tone: 'emerald' },
          ],
          isReturn: true,
        },
      }),
    ];
  },
};

// ---------------------------------------------------------------------------
// #2897 对数组执行操作使平方和最大
// ---------------------------------------------------------------------------
const MOD_2897 = 1_000_000_007n;

const spec2897: V2ProblemSpec = {
  id: 2897,
  archetype: '位守恒与凸贪心嵌套链',
  triggerCue:
    '看到「任意次用 `(a AND b, a OR b)` 替换两数后选 $k$ 个元素最大化平方和」，优先想到**按位独立分析发现每位 $1$ 总数守恒且可任意搬运 + 平方凸性决定嵌套链贪心 $T_i = \\sum_{\\text{cnt}[b] \\ge i} 2^b$**。',
  summary:
    '一次 AND/OR 操作本质是将 $i$ 独有的二进制位搬给 $j$，各比特位 $1$ 的总个数 $\\text{cnt}[b]$ 严格守恒；由平方函数凸性，把所有可用位尽量集中到前 $k$ 个数形成嵌套链即为最优。',
  timeTex: 'O((n+k)B)',
  spaceTex: 'O(B)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '模拟两两 AND/OR 操作搜索最优数组为什么不可行？',
      lead: '操作可任意执行多次，数组规模 $n \\le 10^5$，直接搜索操作序列状态空间呈指数级爆炸，完全无从下手。',
      bullets: ['拆到单个二进制位看，$(1,0) \\to (0,1)$、其余组合不变——操作只是把位上的 $1$ 在元素间搬运。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '每位 $1$ 的总数守恒，且平方凸性要求「尽量堆尖」',
      lead: '反复搬运可将每个位 $b$ 上的 $\\text{cnt}[b]$ 个 $1$ 分配给任意不同的数（同一数的同一位至多放一个 $1$）。而给较大数添上 $2^b$ 的平方增量 $2^{b+1}x + 4^b$ 随 $x$ 严格递增。',
      bullets: ['因此应把每一位的 $1$ 优先集中到前 $\\min(\\text{cnt}[b], k)$ 个最大数上，而非平均摊开。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '嵌套链直接构造：第 $i$ 大的数拿走所有 $\\text{cnt}[b] \\ge i$ 的位',
      lead: '统计 $B = 30$ 个位的计数数组 $\\text{cnt}[b]$ 后，无需排序：第 $i \\in [1, k]$ 个数直接取 $T_i = \\sum_{\\text{cnt}[b] \\ge i} 2^b$，逐项取模累加 $T_i^2 \\bmod (10^9+7)$。',
      formula: 'T_i = \\sum_{b:\\,\\text{cnt}[b] \\ge i} 2^b, \\qquad \\text{ans} = \\left(\\sum_{i=1}^{k} T_i^2\\right) \\bmod (10^9 + 7)',
      formulaCaption: '每个数至多取到每个位的一个 $1$，天然满足同位不可叠加的约束。',
      bullets: ['时间 $O((n+k)B)$（$B = 30$），辅助空间仅 $O(B)$。'],
    },
  ],
  pitfalls: [
    {
      label: '同一位上的多个 $1$ 不能合并进位',
      detail: '例如 `[1,1,1,1], k=1` 中 bit0 有 $4$ 个 $1$，但选出的 $1$ 个数最多只能放 $1$ 个 bit0，答案是 $1^2 = 1$ 而非 $4^2$。',
    },
    {
      label: '逐项对 $10^9+7$ 取模防溢出',
      detail: '$T_i < 2^{30}$，$(T_i \\bmod \\text{MOD})^2 < 10^{18}$ 在 $64$ 位整型安全，但累加 $k$ 项前必须每轮取模。',
    },
  ],
  statement: {
    description: [
      '给你正整数数组 $\\text{nums}$ 和正整数 $k$。你可任意次任选不同下标 $i, j$，同时将 $\\text{nums}[i]$ 改为 $\\text{nums}[i] \\mathbin{\\&} \\text{nums}[j]$，$\\text{nums}[j]$ 改为 $\\text{nums}[i] \\mid \\text{nums}[j]$。',
      '从最终数组中选 $k$ 个元素，返回最大平方和对 $10^9 + 7$ 取余的结果。',
    ],
    examples: [
      { input: 'nums = [2,6,5,8], k = 2', output: '261', explanation: '可将位集中为 $15$ 和 $6$，平方和 $15^2 + 6^2 = 261$。' },
      { input: 'nums = [4,5,4,7], k = 3', output: '90', explanation: '最优取 $7, 5, 4$，平方和 $7^2 + 5^2 + 4^2 = 90$。' },
    ],
    constraints: ['$1 \\le k \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^9$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-36', placeholder: '2,6,5,8', maxLength: 60 },
    { key: 'k', label: 'k =', widthClass: 'w-16', placeholder: '2', maxLength: 5 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 ([2,6,5,8], 2)', inputs: { nums: '2,6,5,8', k: '2' }, expectedReturn: '261' },
    { id: 'ex2', label: '示例 2 ([4,5,4,7], 3)', inputs: { nums: '4,5,4,7', k: '3' }, expectedReturn: '90' },
    { id: 'edge1', label: '同位不叠加 ([1,1,1,1], 1)', inputs: { nums: '1,1,1,1', k: '1' }, expectedReturn: '1' },
  ],
  invalidMessage: '请输入正整数数组 nums（1..12 个元素，值 1..10^9）与正整数 k（1 <= k <= len）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 9, 13, 16],
      lineMap: { entry: 1, count: 4, buildLoop: 9, buildVal: 13, addSq: 15, return: 17 },
      code: `func maxSum(nums []int, k int) int {
    const MOD = 1_000_000_007
    cnt := [30]int{}
    for _, x := range nums {
        for b := 0; b < 30; b++ { cnt[b] += (x >> b) & 1 }
    }
    var ans int64
    for i := 1; i <= k; i++ {
        t := 0
        for b := 0; b < 30; b++ {
            if cnt[b] >= i { t |= 1 << b }
        }
        tb := int64(t % MOD)
        ans = (ans + tb*tb) % MOD
    }
    return int(ans)
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [5, 8, 12, 14],
      lineMap: { entry: 2, count: 5, buildLoop: 8, buildVal: 11, addSq: 13, return: 14 },
      code: `class Solution:
    def maxSum(self, nums: List[int], k: int) -> int:
        MOD = 10**9 + 7
        cnt = [0] * 30
        for x in nums:
            for b in range(30): cnt[b] += (x >> b) & 1
        ans = 0
        for i in range(1, k + 1):
            t = 0
            for b in range(30):
                if cnt[b] >= i: t |= 1 << b
            tb = t % MOD
            ans = (ans + tb * tb) % MOD
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 10, 14, 17],
      lineMap: { entry: 3, count: 5, buildLoop: 10, buildVal: 13, addSq: 15, return: 17 },
      code: `class Solution {
public:
    int maxSum(vector<int>& nums, int k) {
        constexpr int MOD = 1'000'000'007;
        int cnt[30] = {0};
        for (int x : nums)
            for (int b = 0; b < 30; ++b) cnt[b] += (x >> b) & 1;
        long long ans = 0;
        for (int i = 1; i <= k; ++i) {
            long long t = 0;
            for (int b = 0; b < 30; ++b)
                if (cnt[b] >= i) t |= 1LL << b;
            long long tb = t % MOD;
            ans = (ans + tb * tb) % MOD;
        }
        return (int)ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [5, 9, 13, 16],
      lineMap: { entry: 2, count: 5, buildLoop: 9, buildVal: 12, addSq: 14, return: 16 },
      code: `class Solution {
    public int maxSum(int[] nums, int k) {
        final int MOD = 1_000_000_007;
        int[] cnt = new int[30];
        for (int x : nums)
            for (int b = 0; b < 30; b++) cnt[b] += (x >> b) & 1;
        long ans = 0;
        for (int i = 1; i <= k; i++) {
            long t = 0;
            for (int b = 0; b < 30; b++)
                if (cnt[b] >= i) t |= 1L << b;
            long tb = t % MOD;
            ans = (ans + tb * tb) % MOD;
        }
        return (int) ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 12, minVal: 1, maxVal: 1_000_000_000 });
    if (!nums) return [];
    const k = parseStrictInt(inputs.k, 1, nums.length);
    if (k === null) return [];

    const maxVal = Math.max(...nums);
    const width = Math.max(4, Math.min(8, maxVal.toString(2).length));
    const cnt = new Array<number>(30).fill(0);
    for (const x of nums) {
      for (let b = 0; b < 30; b++) cnt[b] += (x >> b) & 1;
    }

    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '守恒比特位 1', tone: 'sky' as const },
      { label: '嵌套链构造数 T_i', tone: 'emerald' as const },
    ];

    const inputBitRows = nums.slice(0, 5).map((x, idx) => {
      const bits = toBits(x, width);
      return {
        label: `nums[${idx}]`,
        bits,
        highlightIndices: bitIndicesOfOne(bits),
        tone: 'sky' as MathStateTone,
        note: `= ${x}`,
      };
    });

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n=${nums.length}, k=${k}`,
        caption: `读入数组 \`[${nums.join(', ')}]\` 与 $k = ${k}$。AND/OR 操作只在元素间搬运比特位 $1$，各二进制位 $1$ 的个数严格守恒。`,
        vars: [
          { name: 'nums', value: `[${nums.join(', ')}]`, changed: true, tone: 'sky' },
          { name: 'k', value: String(k), changed: true, tone: 'sky' },
        ],
        legend,
        visual: {
          equationLabel: '位守恒原理',
          equationTex: `(a \\mathbin{\\&} b) + (a \\mid b) = a + b \\implies \\text{cnt}[b] \\text{ 严格守恒}`,
          bitRows: inputBitRows,
          cards: [
            { label: '元素个数 n', value: String(nums.length) },
            { label: '选取个数 k', value: String(k), tone: 'sky' },
          ],
        },
      })
    );

    const cntSeq = Array.from({ length: width }, (_, idx) => {
      const b = width - 1 - idx;
      return {
        value: String(cnt[b]),
        sub: `bit ${b}`,
        tone: (cnt[b] > 0 ? 'sky' : 'neutral') as MathStateTone,
      };
    });

    frames.push(
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '统计各位 1 数量',
        lineKey: 'count',
        inlay: `cnt[0..${width - 1}]`,
        caption: `统计所有元素在每个二进制位上 $1$ 的总个数 $\\text{cnt}[b]$（从高位到低位展示低 ${width} 位）。`,
        vars: [
          {
            name: 'cnt',
            value: `[${Array.from({ length: width }, (_, i) => cnt[width - 1 - i]).join(', ')}]`,
            changed: true,
            tone: 'sky',
          },
        ],
        legend,
        visual: {
          equationLabel: '按位计数',
          equationTex: `\\text{cnt}[b] = \\sum_{x \\in \\text{nums}} ((x \\gg b) \\mathbin{\\&} 1)`,
          sequence: cntSeq,
          bitRows: inputBitRows,
          cards: [
            { label: '最高非零位', value: `bit ${Math.max(0, maxVal.toString(2).length - 1)}`, tone: 'sky' },
            { label: '待构造数个数', value: String(k) },
          ],
        },
      })
    );

    let ans = 0n;
    const built: number[] = [];
    for (let i = 1; i <= k; i++) {
      let t = 0;
      for (let b = 0; b < 30; b++) {
        if (cnt[b] >= i) t |= 1 << b;
      }
      const tb = BigInt(t) % MOD_2897;
      const sq = (tb * tb) % MOD_2897;
      ans = (ans + sq) % MOD_2897;
      built.push(t);

      const tBits = toBits(t, width);
      frames.push(
        makeMathFrame({
          stage: 'PHASE2',
          stageLabel: `构造第 ${i} 大数`,
          lineKey: 'addSq',
          inlay: `T_${i}=${t}, ans=${ans}`,
          caption: `第 $i = ${i}$ 个数收集所有满足 $\\text{cnt}[b] \\ge ${i}$ 的位，得到 $T_{${i}} = ${t}$，累加平方 $${t}^2 = ${sq}$ 得 $\\text{ans} = ${ans}$。`,
          vars: [
            { name: 'i', value: String(i), changed: true, tone: 'sky' },
            { name: 't', value: String(t), changed: true, tone: 'emerald' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          legend,
          badges: [
            { label: `T_${i}`, value: String(t), tone: 'emerald' },
            { label: 'ans', value: String(ans), tone: 'sky' },
          ],
          visual: {
            equationLabel: '嵌套链累加',
            equationTex: `T_{${i}} = ${t}, \\qquad \\text{ans} \\leftarrow (${ans - sq >= 0n ? ans - sq : ans - sq + MOD_2897} + ${t}^2) \\bmod (10^9+7) = ${ans}`,
            bitRows: [
              {
                label: `T_${i} 位图`,
                bits: tBits,
                highlightIndices: bitIndicesOfOne(tBits),
                tone: 'emerald',
                note: `= ${t}`,
              },
            ],
            sequence: built.map((v, idx) => ({
              value: String(v),
              sub: `T_${idx + 1}`,
              tone: (idx === built.length - 1 ? 'emerald' : 'sky') as MathStateTone,
              pointer: idx === built.length - 1 ? `i=${i}` : undefined,
            })),
            cards: [
              { label: `当前 T_${i}`, value: String(t), tone: 'emerald' },
              { label: '本项平方', value: String(sq), tone: 'sky' },
              { label: '累计平方和', value: String(ans), tone: 'emerald' },
            ],
          },
        })
      );
    }

    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `前 $k = ${k}$ 个嵌套链数构造完毕，最大平方和取模结果为 \`${ans}\`。`,
        vars: [
          { name: 'built', value: `[${built.join(', ')}]` },
          { name: 'ans', value: String(ans), tone: 'emerald' },
        ],
        returnValue: String(ans),
        legend,
        badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\left(${built.map((v) => `${v}^2`).join(' + ')}\\right) \\bmod (10^9+7) = ${ans}`,
          sequence: built.map((v) => ({
            value: String(v),
            sub: `${v}^2=${BigInt(v) * BigInt(v)}`,
            tone: 'emerald' as MathStateTone,
          })),
          cards: [
            { label: '选定数集', value: `[${built.join(', ')}]`, tone: 'sky' },
            { label: '最大平方和', value: String(ans), tone: 'emerald' },
          ],
          isReturn: true,
        },
      })
    );

    return frames;
  },
};
// Fix Go lineMap for #2897 (count exact lines: 1..16)
spec2897.codeSpecs[0].lineMap = { entry: 1, count: 4, buildLoop: 8, buildVal: 11, addSq: 14, return: 16 };
spec2897.codeSpecs[0].breakpoints = [4, 8, 14, 16];
// Fix C++ lineMap for #2897 (1..17)
spec2897.codeSpecs[2].lineMap = { entry: 3, count: 6, buildLoop: 9, buildVal: 12, addSq: 14, return: 16 };
spec2897.codeSpecs[2].breakpoints = [6, 9, 14, 16];
// Fix Java lineMap for #2897 (1..17)
spec2897.codeSpecs[3].lineMap = { entry: 2, count: 5, buildLoop: 8, buildVal: 11, addSq: 13, return: 15 };
spec2897.codeSpecs[3].breakpoints = [5, 8, 13, 15];

export const batch8Part1Specs: Record<number, V2ProblemSpec> = {
  319: spec319,
  672: spec672,
  836: spec836,
  1401: spec1401,
  2409: spec2409,
  2897: spec2897,
};
