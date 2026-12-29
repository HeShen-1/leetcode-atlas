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
// #3536 两个数字的最大乘积
// ---------------------------------------------------------------------------
const spec3536: V2ProblemSpec = {
  id: 3536,
  archetype: '单遍拆位维护双极值',
  triggerCue:
    '看到「正整数 $n$ 中任选两个数位求最大乘积（允许重复数字取不同位）」，优先想到**非负数乘积随双因子单调递增 $\\implies$ 取模除十单遍扫描维护最大数字 $a$ 与次大数字 $b$**。',
  summary:
    '各位数字均为 $0 \\dots 9$ 的非负整数，最大乘积必然取自最大的两位数字之积；只需在取模拆位过程中维护最大数位 `a` 与次大数位 `b`，最终返回 `a * b`。',
  timeTex: 'O(\\log_{10} n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '把整数拆成数组再双重循环或排序为什么多此一举？',
      lead: '将各位数字存入数组再排序或两两相乘虽然能做，但额外分配数组与排序逻辑完全没必要。',
      bullets: ['每个数位都在 $[0, 9]$ 非负区间内，两个因子越大，乘积严格不减。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '最大乘积仅取决于最大的两个数位（允许相等）',
      lead: '设各位数字降序为 $d_1 \\ge d_2 \\ge \\dots \\ge d_k$，任意两不同位置数位乘积均不超过 $d_1 \\cdot d_2$。当最大数字出现至少两次时（如 `22`），$d_1 = d_2$ 正好合法。',
      bullets: ['只需两个整型寄存器 `a, b` 即可动态跟踪前两大数位。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '取模除十单遍更新 `(a, b)`，循环结束返回 `a * b`',
      lead: '每次取最低位 $d = n \\bmod 10$：若 $d > a$ 则旧的 $a$ 退位给 $b$ 并令 $a = d$；否则若 $d > b$ 则令 $b = d$。$n \\ge 10$ 保证至少有两位数。',
      formula: 'd = n \\bmod 10, \\qquad (a, b) \\leftarrow \\begin{cases} (d, a), & d > a \\\\ (a, d), & b < d \\le a \\\\ (a, b), & d \\le b \\end{cases}, \\qquad \\text{ans} = a \\cdot b',
      formulaCaption: '$n \\le 10^9$ 至多迭代 $10$ 步，零堆分配。',
      bullets: ['注意更新 `a` 之前必须先把旧 `a` 赋给 `b`，防止最大数字出现多次时丢失次大值。'],
    },
  ],
  pitfalls: [
    {
      label: '去重数位导致重复最大数被误删',
      detail: '例如 `n = 22` 有两个数位 `2`，最大乘积是 $2 \\times 2 = 4$；更新条件写 `if d > a { b = a; a = d } else if d > b { b = d }` 可自然保留两个 `2`。',
    },
    {
      label: '先改 `a` 再赋 `b` 会丢失旧最大值',
      detail: '当 $d > a$ 时必须先执行 `b = a` 再执行 `a = d`。',
    },
  ],
  statement: {
    description: [
      '给定一个正整数 $n$（$n \\ge 10$），返回任意两位数字相乘所得的**最大**乘积（同一数字出现多次可按不同数位多次使用）。',
    ],
    examples: [
      { input: 'n = 31', output: '3', explanation: '数位 $[3, 1]$，最大乘积 $3 \\times 1 = 3$。' },
      { input: 'n = 22', output: '4', explanation: '数位 $[2, 2]$，最大乘积 $2 \\times 2 = 4$。' },
      { input: 'n = 124', output: '8', explanation: '最大两位数字为 $4$ 与 $2$，乘积为 $8$。' },
    ],
    constraints: ['$10 \\le n \\le 10^9$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-28', placeholder: '124', maxLength: 10 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (31)', inputs: { n: '31' }, expectedReturn: '3' },
    { id: 'ex2', label: '示例 2 (22)', inputs: { n: '22' }, expectedReturn: '4' },
    { id: 'ex3', label: '示例 3 (124)', inputs: { n: '124' }, expectedReturn: '8' },
  ],
  invalidMessage: '请输入满足 10 <= n <= 10^9 的正整数 n。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 4, 5, 11],
      lineMap: { entry: 1, init: 2, loop: 3, update: 5, return: 11 },
      code: `func maxProduct(n int) int {
    a, b := 0, 0
    for n > 0 {
        d := n % 10
        if d > a {
            b, a = a, d
        } else if d > b { b = d }
        n /= 10
    }
    ans := a * b
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 5, 6, 11],
      lineMap: { entry: 2, init: 3, loop: 4, update: 6, return: 11 },
      code: `class Solution:
    def maxProduct(self, n: int) -> int:
        a = b = 0
        while n > 0:
            d = n % 10
            if d > a:
                b, a = a, d
            elif d > b: b = d
            n //= 10
        ans = a * b
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 6, 7, 13],
      lineMap: { entry: 3, init: 4, loop: 5, update: 7, return: 13 },
      code: `class Solution {
public:
    int maxProduct(int n) {
        int a = 0, b = 0;
        while (n > 0) {
            int d = n % 10;
            if (d > a) {
                b = a; a = d;
            } else if (d > b) b = d;
            n /= 10;
        }
        int ans = a * b;
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 5, 6, 12],
      lineMap: { entry: 2, init: 3, loop: 4, update: 6, return: 12 },
      code: `class Solution {
    public int maxProduct(int n) {
        int a = 0, b = 0;
        while (n > 0) {
            int d = n % 10;
            if (d > a) {
                b = a; a = d;
            } else if (d > b) b = d;
            n /= 10;
        }
        int ans = a * b;
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const n0 = parseStrictInt(inputs.n, 10, 1_000_000_000);
    if (n0 === null) return [];

    const origDigits = String(n0).split('').map(Number);
    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '当前拆出数位 d', tone: 'sky' as const },
      { label: '最大 / 次大数位', tone: 'emerald' as const },
    ];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n = ${n0}`,
        caption: `读入正整数 $n = ${n0}$，从右向左逐位拆取，动态维护最大数位 $a$ 与次大数位 $b$。`,
        vars: [{ name: 'n', value: String(n0), changed: true, tone: 'sky' }],
        legend,
        visual: {
          equationLabel: '极值目标',
          equationTex: `\\text{ans} = d_{\\max 1} \\times d_{\\max 2}`,
          sequence: origDigits.map((d, i) => ({ value: String(d), sub: `位${i}`, tone: 'neutral' as MathStateTone })),
          cards: [{ label: '输入 n', value: String(n0), tone: 'sky' }],
        },
      })
    );

    let n = n0;
    let a = 0;
    let b = 0;
    let aIdx = -1;
    let bIdx = -1;
    let step = 0;

    frames.push(
      makeMathFrame({
        stage: 'INIT',
        stageLabel: '初始化双极值',
        lineKey: 'init',
        inlay: 'a = 0, b = 0',
        caption: `初始化最大数位 $a = 0$、次大数位 $b = 0$。`,
        vars: [
          { name: 'a', value: '0', changed: true },
          { name: 'b', value: '0', changed: true },
          { name: 'n', value: String(n) },
        ],
        legend,
        visual: {
          equationLabel: '寄存器初始化',
          equationTex: `a = 0,\\quad b = 0,\\quad n = ${n}`,
          cards: [
            { label: '最大 a', value: '0' },
            { label: '次大 b', value: '0' },
            { label: '剩余 n', value: String(n), tone: 'sky' },
          ],
        },
      })
    );

    while (n > 0) {
      const d = n % 10;
      const curIdx = origDigits.length - 1 - step;
      let action = '均未更新';
      if (d > a) {
        b = a;
        bIdx = aIdx;
        a = d;
        aIdx = curIdx;
        action = `刷新最大 a=${a}，旧最大退位为 b=${b}`;
      } else if (d > b) {
        b = d;
        bIdx = curIdx;
        action = `刷新次大 b=${b}`;
      }
      n = Math.floor(n / 10);
      step++;

      frames.push(
        makeMathFrame({
          stage: 'ITER',
          stageLabel: `拆出数位 d = ${d}`,
          lineKey: 'update',
          inlay: `d=${d} -> (a=${a}, b=${b})`,
          caption: `取最低位 $d = ${d}$，${action}；剩余 $n = ${n}$。`,
          vars: [
            { name: 'd', value: String(d), changed: true, tone: 'sky' },
            { name: 'a', value: String(a), changed: aIdx === curIdx, tone: 'emerald' },
            { name: 'b', value: String(b), changed: bIdx === curIdx || aIdx === curIdx, tone: 'emerald' },
            { name: 'n', value: String(n), changed: true },
          ],
          legend,
          badges: [
            { label: 'a', value: String(a), tone: 'emerald' },
            { label: 'b', value: String(b), tone: 'sky' },
          ],
          visual: {
            equationLabel: '双极值更新',
            equationTex: `d = ${d} \\implies (a, b) = (${a}, ${b}), \\qquad n \\leftarrow ${n}`,
            sequence: origDigits.map((v, idx) => ({
              value: String(v),
              sub: idx === aIdx ? 'max a' : idx === bIdx ? '2nd b' : idx > curIdx ? '已扫' : '待扫',
              tone: (idx === curIdx ? 'sky' : idx === aIdx || idx === bIdx ? 'emerald' : 'neutral') as MathStateTone,
              pointer: idx === curIdx ? 'd' : undefined,
            })),
            cards: [
              { label: '最大 a', value: String(a), tone: 'emerald' },
              { label: '次大 b', value: String(b), tone: 'emerald' },
              { label: '当前积 a*b', value: String(a * b), tone: 'sky' },
            ],
          },
        })
      );
    }

    const ans = a * b;
    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回最大乘积',
        lineKey: 'return',
        inlay: `return ${a} * ${b} = ${ans}`,
        caption: `所有数位扫描完毕，返回最大乘积 $${a} \\times ${b} = ${ans}$。`,
        vars: [
          { name: 'a', value: String(a), tone: 'emerald' },
          { name: 'b', value: String(b), tone: 'emerald' },
          { name: 'ans', value: String(ans), tone: 'emerald' },
        ],
        returnValue: String(ans),
        legend,
        badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{maxProduct}(${n0}) = ${a} \\times ${b} = ${ans}`,
          sequence: origDigits.map((v, idx) => ({
            value: String(v),
            sub: idx === aIdx ? 'a' : idx === bIdx ? 'b' : '',
            tone: (idx === aIdx || idx === bIdx ? 'emerald' : 'neutral') as MathStateTone,
          })),
          cards: [{ label: '最大两位乘积', value: String(ans), tone: 'emerald' }],
          isReturn: true,
        },
      })
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3550 数位和等于下标的最小下标
// ---------------------------------------------------------------------------
function digitSum3550(v: number): number {
  let s = 0;
  let x = v;
  while (x > 0) {
    s += x % 10;
    x = Math.floor(x / 10);
  }
  return s;
}

const spec3550: V2ProblemSpec = {
  id: 3550,
  archetype: '升序单遍扫描早停',
  triggerCue:
    '看到「返回满足 $\\operatorname{digitSum}(\\text{nums}[i]) = i$ 的最小下标」，优先想到**按下标升序线性扫描 + 首个命中即刻返回**，无需额外维护最小值。',
  summary:
    '从 $i = 0$ 起按升序遍历数组，对每个元素用取模除十法计算数位和 $s$，首次出现 $s = i$ 立即返回 $i$，扫描结束无命中则返回 $-1$。',
  timeTex: 'O(n \\log_{10} V)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '先算完整数组所有数位和再找最小匹配下标有什么冗余？',
      lead: '若先把每个元素的数位和存入辅助数组再遍历筛选最小下标，不仅多耗 $O(n)$ 空间，还会白算首次命中之后的全部元素。',
      bullets: ['数组下标天然从小到大递增，顺序扫描遇到的第一个匹配必然是最小下标。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '原地取模除十求数位和，顺便看清值域上界',
      lead: '用 `while v > 0 { s += v % 10; v /= 10 }` 无需转字符串分配内存，且 $v = 0$ 时循环不执行自动得出数位和 $0$。',
      bullets: ['由于 $\\text{nums}[i] \\le 1000$，最大数位和为 $9+9+9=27$，$i > 27$ 后不可能再匹配。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '单趟扫描遇 `s == i` 立即返回，否则末尾返回 `-1`',
      lead: '按 $i = 0, 1, \\dots, n-1$ 逐一验证 $\\operatorname{digitSum}(\\text{nums}[i]) = i$，命中即停，空间严格 $O(1)$。',
      formula: '\\text{ans} = \\min\\{\\,i \\in [0, n-1] \\mid \\operatorname{digitSum}(\\text{nums}[i]) = i\\,\\} \\quad (\\text{无解返回 } -1)',
      formulaCaption: '升序扫描保证第一个命中的 $i$ 即最小答案。',
      bullets: ['特别注意 $\\text{nums}[0] = 0$ 时数位和 $0 = 0$ 合法，答案可以是 $0$。'],
    },
  ],
  pitfalls: [
    {
      label: '忽略 `nums[0] == 0` 返回 `0`',
      detail: '$0$ 的数位和是 $0$，与下标 $0$ 相等，切勿把结果 `0` 当作未找到。',
    },
    {
      label: '误把整个数组扫完导致返回最大下标',
      detail: '题目要求最小下标，首次命中 `s == i` 必须立即 `return i` 而非继续覆盖。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 $\\text{nums}$，返回满足 $\\text{nums}[i]$ 的数位和等于下标 $i$ 的**最小**下标 $i$；若不存在返回 $-1$。',
    ],
    examples: [
      { input: 'nums = [1, 3, 2]', output: '2', explanation: '$\\text{nums}[2] = 2$，数位和等于下标 $2$。' },
      { input: 'nums = [1, 10, 11]', output: '1', explanation: '下标 $1$（$1+0=1$）和下标 $2$（$1+1=2$）均满足，取最小下标 $1$。' },
      { input: 'nums = [1, 2, 3]', output: '-1', explanation: '无任何下标满足条件。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 100$', '$0 \\le \\text{nums}[i] \\le 1000$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-40', placeholder: '1,10,11', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 ([1,3,2])', inputs: { nums: '1,3,2' }, expectedReturn: '2' },
    { id: 'ex2', label: '示例 2 ([1,10,11])', inputs: { nums: '1,10,11' }, expectedReturn: '1' },
    { id: 'ex3', label: '示例 3 ([1,2,3])', inputs: { nums: '1,2,3' }, expectedReturn: '-1' },
  ],
  invalidMessage: '请输入 1..12 个满足 0 <= nums[i] <= 1000 的非负整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 6, 7, 10],
      lineMap: { entry: 1, loop: 2, check: 6, hit: 7, miss: 10 },
      code: `func smallestIndex(nums []int) int {
    for i, v := range nums {
        s := 0
        for ; v > 0; v /= 10 { s += v % 10 }
        if s == i {
            return i
        }
    }
    return -1
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 6, 7, 8],
      lineMap: { entry: 2, loop: 3, check: 6, hit: 7, miss: 8 },
      code: `class Solution:
    def smallestIndex(self, nums: List[int]) -> int:
        for i, v in enumerate(nums):
            s = 0
            while v > 0: s += v % 10; v //= 10
            if s == i:
                return i
        return -1`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 7, 8, 10],
      lineMap: { entry: 3, loop: 4, check: 7, hit: 8, miss: 10 },
      code: `class Solution {
public:
    int smallestIndex(vector<int>& nums) {
        for (int i = 0; i < (int)nums.size(); ++i) {
            int s = 0;
            for (int v = nums[i]; v > 0; v /= 10) s += v % 10;
            if (s == i)
                return i;
        }
        return -1;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 6, 7, 9],
      lineMap: { entry: 2, loop: 3, check: 6, hit: 7, miss: 9 },
      code: `class Solution {
    public int smallestIndex(int[] nums) {
        for (int i = 0; i < nums.length; i++) {
            int s = 0;
            for (int v = nums[i]; v > 0; v /= 10) s += v % 10;
            if (s == i)
                return i;
        }
        return -1;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 12, minVal: 0, maxVal: 1000 });
    if (!nums) return [];

    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '当前检查位置', tone: 'sky' as const },
      { label: '数位和 == 下标（命中）', tone: 'emerald' as const },
      { label: '不匹配', tone: 'pink' as const },
    ];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `nums=[${nums.join(',')}]`,
        caption: `读入数组 \`[${nums.join(', ')}]\`，从下标 $i = 0$ 升序扫描寻找首个满足 $\\operatorname{digitSum}(\\text{nums}[i]) = i$ 的位置。`,
        vars: [{ name: 'nums', value: `[${nums.join(', ')}]`, changed: true, tone: 'sky' }],
        legend,
        visual: {
          equationLabel: '匹配判据',
          equationTex: `\\operatorname{digitSum}(\\text{nums}[i]) \\stackrel{?}{=} i`,
          sequence: nums.map((v, i) => ({ value: String(v), sub: `i=${i}`, tone: 'neutral' as MathStateTone })),
          cards: [{ label: '数组长度 n', value: String(nums.length) }],
        },
      })
    );

    const sums: (number | null)[] = new Array(nums.length).fill(null);
    for (let i = 0; i < nums.length; i++) {
      const v = nums[i];
      const s = digitSum3550(v);
      sums[i] = s;
      const hit = s === i;
      const expr = v === 0 ? '0' : String(v).split('').join('+');

      frames.push(
        makeMathFrame({
          stage: 'ITER',
          stageLabel: `检查下标 i = ${i}`,
          lineKey: 'check',
          inlay: `digitSum(${v})=${s} vs i=${i}`,
          caption: `下标 $i = ${i}$：$\\text{nums}[${i}] = ${v}$ 的数位和为 $${expr} = ${s}$，${hit ? `等于下标 $${i}$，立即命中！` : `不等于 $${i}$，继续向右。`}`,
          vars: [
            { name: 'i', value: String(i), changed: true, tone: 'sky' },
            { name: 'nums[i]', value: String(v) },
            { name: 's', value: String(s), changed: true, tone: hit ? 'emerald' : 'pink' },
          ],
          legend,
          badges: [
            { label: 'i', value: String(i), tone: 'sky' },
            { label: 's', value: String(s), tone: hit ? 'emerald' : 'pink' },
          ],
          visual: {
            equationLabel: '数位和比对',
            equationTex: `\\operatorname{digitSum}(${v}) = ${expr} = ${s} ${hit ? '=' : '\\neq'} ${i}`,
            sequence: nums.map((val, idx) => ({
              value: String(val),
              sub: sums[idx] !== null ? `和=${sums[idx]}` : `i=${idx}`,
              tone: (idx === i ? (hit ? 'emerald' : 'sky') : idx < i ? 'pink' : 'neutral') as MathStateTone,
              pointer: idx === i ? (hit ? 'HIT' : `i=${i}`) : undefined,
            })),
            cards: [
              { label: '当前下标 i', value: String(i), tone: 'sky' },
              { label: '元素值 nums[i]', value: String(v) },
              { label: '数位和 s', value: String(s), tone: hit ? 'emerald' : 'pink' },
            ],
          },
        })
      );

      if (hit) {
        frames.push(
          makeMathFrame({
            stage: 'RETURN',
            stageLabel: '早停返回下标',
            lineKey: 'hit',
            inlay: `return ${i}`,
            caption: `首个匹配下标为 $i = ${i}$，直接返回 \`${i}\`。`,
            vars: [{ name: 'return', value: String(i), tone: 'emerald' }],
            returnValue: String(i),
            legend,
            badges: [{ label: 'return', value: String(i), tone: 'emerald' }],
            visual: {
              equationLabel: '最终输出',
              equationTex: `\\text{smallestIndex} = ${i}`,
              sequence: nums.map((val, idx) => ({
                value: String(val),
                sub: idx === i ? `和=${s}=i` : `i=${idx}`,
                tone: (idx === i ? 'emerald' : idx < i ? 'pink' : 'neutral') as MathStateTone,
              })),
              cards: [{ label: '最小匹配下标', value: String(i), tone: 'emerald' }],
              isReturn: true,
            },
          })
        );
        return frames;
      }
    }

    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '未找到匹配',
        lineKey: 'miss',
        inlay: 'return -1',
        caption: `全部 $${nums.length}$ 个元素均不满足数位和等于下标，返回 \`-1\`。`,
        vars: [{ name: 'return', value: '-1', tone: 'pink' }],
        returnValue: '-1',
        legend,
        badges: [{ label: 'return', value: '-1', tone: 'pink' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{smallestIndex} = -1`,
          sequence: nums.map((val, idx) => ({
            value: String(val),
            sub: `和=${sums[idx]}`,
            tone: 'pink' as MathStateTone,
          })),
          cards: [{ label: '结果', value: '-1', tone: 'pink' }],
          isReturn: true,
        },
      })
    );
    return frames;
  },
};
// Fix Go lineMap for #3550 (9 lines total: 1..9)
spec3550.codeSpecs[0].lineMap = { entry: 1, loop: 2, check: 5, hit: 6, miss: 9 };
spec3550.codeSpecs[0].breakpoints = [2, 5, 6, 9];

// ---------------------------------------------------------------------------
// #3644 排序排列
// ---------------------------------------------------------------------------
const spec3644: V2ProblemSpec = {
  id: 3644,
  archetype: '错位元素按位与不变量',
  triggerCue:
    '看到「$[0..n-1]$ 排列仅允许在 $\\text{nums}[i] \\mathbin{\\&} \\text{nums}[j] = k$ 时交换，求能排成有序的最大 $k$」，优先想到**每个错位元素都必须参与交换 $\\implies$ 最大 $k$ 恰好等于全体错位元素的按位与 $\\bigwedge_{\\text{nums}[i]\\neq i} \\text{nums}[i]$**。',
  summary:
    '任何不在本位（$\\text{nums}[i] \\neq i$）的元素至少需参与一次按位与等于 $k$ 的交换，故 $k$ 的每个 $1$ 位必为全体错位元素的公共 $1$ 位；而 $m = \\bigwedge S$ 自身必在排列中且可充当万能枢纽完成置换循环排序。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举候选 $k$ 并做排列状态图 BFS 为什么只跑得动 $n \\le 6$？',
      lead: '排列状态多达 $n!$，而本题 $n \\le 10^5$；更易混淆的是交换条件为**恰好等于** $k$ 而非 $\\ge k$，并不满足单调性。',
      bullets: ['最终有序排列唯一为 $[0, 1, \\dots, n-1]$，已经就位的元素根本不需要移动。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '上界由按位独立锁定：$k$ 必须是全体错位元素的公共位子集',
      lead: '若元素 $x \\in S = \\{\\text{nums}[i] \\mid \\text{nums}[i] \\neq i\\}$ 错位，它至少参与一次 $x \\mathbin{\\&} y = k$ 的交换，故 $x$ 必包含 $k$ 的所有 $1$ 位，即 $k \\subseteq \\bigwedge_{x \\in S} x$。',
      bullets: ['令 $m = \\bigwedge_{x \\in S} x$，必有 $m \\le \\min(S) \\le n-1$，因此值 $m$ 一定存在于排列中。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '万能枢纽 $m$ 可解任意置换循环，一次遍历求错位 AND 即最优',
      lead: '由于每个错位元素 $x \\in S$ 满足 $m \\mathbin{\\&} x = m$，把值 $m$ 当作「空格」逆绕每个错位置换环即可把全体元素逐一送回本位。初始化 `ans = -1`（全 $1$ 掩码），遍历累与错位元素，若无错位返回 `0`。',
      formula: '\\text{ans} = \\begin{cases} \\displaystyle\\bigwedge_{i:\\,\\text{nums}[i] \\neq i} \\text{nums}[i], & S \\neq \\varnothing \\\\[8pt] 0, & S = \\varnothing \\end{cases}',
      formulaCaption: '无需构造交换序列，一遍 $O(n)$ 扫描即可精确输出最大可行 $k$。',
      bullets: ['当数组本身有序时 $S = \\varnothing$，必须显式返回 $0$ 而非 `-1`。'],
    },
  ],
  pitfalls: [
    {
      label: '忘记将空错位集的单位元 `-1` 转为 `0`',
      detail: '若输入已经有序，`ans` 保持初始全 $1$ 掩码 `-1`，返回前必须特判 `ans == -1 ? 0 : ans`。',
    },
    {
      label: '不要误以为「$k$ 越小越容易排」',
      detail: '交换条件要求 `nums[i] & nums[j] == k` 严格相等；例如 `[0, 3, 2, 1]` 错位集 $\\{1, 3\\}$ 满足 $1 \\mathbin{\\&} 3 = 1$，最大可行 $k = 1$。',
    },
  ],
  statement: {
    description: [
      '给你 $[0..n-1]$ 的一个排列 $\\text{nums}$。你可在满足 $\\text{nums}[i] \\mathbin{\\&} \\text{nums}[j] = k$ 时交换下标 $i, j$。',
      '返回能将数组排成非递减有序的最大非负整数 $k$；若数组已有序返回 $0$。',
    ],
    examples: [
      { input: 'nums = [0, 3, 2, 1]', output: '1', explanation: '错位元素为 $3$ 与 $1$，$3 \\mathbin{\\&} 1 = 1$。' },
      { input: 'nums = [0, 1, 3, 2]', output: '2', explanation: '错位元素为 $3$ 与 $2$，$3 \\mathbin{\\&} 2 = 2$。' },
      { input: 'nums = [3, 2, 1, 0]', output: '0', explanation: '全体错位元素按位与为 $0$。' },
    ],
    constraints: ['$1 \\le n = \\text{nums.length} \\le 10^5$', '$\\text{nums}$ 是 $[0, n-1]$ 的排列'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-40', placeholder: '0,3,2,1', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 ([0,3,2,1])', inputs: { nums: '0,3,2,1' }, expectedReturn: '1' },
    { id: 'ex2', label: '示例 2 ([0,1,3,2])', inputs: { nums: '0,1,3,2' }, expectedReturn: '2' },
    { id: 'ex3', label: '示例 3 ([3,2,1,0])', inputs: { nums: '3,2,1,0' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 0..n-1 的有效排列（长度 1..12）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 4, 5, 9],
      lineMap: { entry: 1, init: 2, loop: 3, andOp: 5, return: 9 },
      code: `func maxK(nums []int) int {
    ans := -1
    for i, v := range nums {
        if i != v {
            ans &= v
        }
    }
    if ans == -1 { return 0 }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 5, 6, 7],
      lineMap: { entry: 2, init: 3, loop: 4, andOp: 6, return: 7 },
      code: `class Solution:
    def maxK(self, nums: List[int]) -> int:
        ans = -1
        for i, v in enumerate(nums):
            if i != v:
                ans &= v
        return 0 if ans == -1 else ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 6, 7, 8],
      lineMap: { entry: 3, init: 4, loop: 5, andOp: 7, return: 8 },
      code: `class Solution {
public:
    int maxK(vector<int>& nums) {
        int ans = -1;
        for (int i = 0; i < (int)nums.size(); ++i)
            if (i != nums[i])
                ans &= nums[i];
        return ans == -1 ? 0 : ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 5, 6, 7],
      lineMap: { entry: 2, init: 3, loop: 4, andOp: 6, return: 7 },
      code: `class Solution {
    public int maxK(int[] nums) {
        int ans = -1;
        for (int i = 0; i < nums.length; i++)
            if (i != nums[i])
                ans &= nums[i];
        return ans == -1 ? 0 : ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 12, minVal: 0, maxVal: 11 });
    if (!nums || !isPermutationRange(nums, 0)) return [];

    const bitW = Math.max(3, (nums.length - 1).toString(2).length);
    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '错位元素（参与 AND）', tone: 'pink' as const },
      { label: '已在位元素（跳过）', tone: 'sky' as const },
      { label: '公共位结果 k', tone: 'emerald' as const },
    ];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `nums=[${nums.join(',')}]`,
        caption: `读入 $[0..${nums.length - 1}]$ 的排列 \`[${nums.join(', ')}]\`。识别所有错位元素（$\\text{nums}[i] \\neq i$）并计算它们的按位与。`,
        vars: [{ name: 'nums', value: `[${nums.join(', ')}]`, changed: true, tone: 'sky' }],
        legend,
        visual: {
          equationLabel: '核心不变量',
          equationTex: `k_{\\max} = \\bigwedge_{i:\\,\\text{nums}[i] \\neq i} \\text{nums}[i]`,
          sequence: nums.map((v, i) => ({
            value: String(v),
            sub: v === i ? `i=${i} 在位` : `i=${i} 错位`,
            tone: (v === i ? 'sky' : 'pink') as MathStateTone,
          })),
          cards: [{ label: '排列长度 n', value: String(nums.length) }],
        },
      })
    );

    let ans = -1;
    const displaced: number[] = [];

    frames.push(
      makeMathFrame({
        stage: 'INIT',
        stageLabel: '初始化全 1 单位元',
        lineKey: 'init',
        inlay: 'ans = -1 (all 1s)',
        caption: `将累积按位与 \`ans\` 初始化为全 $1$ 单位元 \`-1\`（低 ${bitW} 位为 \`${'1'.repeat(bitW)}\`）。`,
        vars: [{ name: 'ans', value: '-1', changed: true, tone: 'sky' }],
        legend,
        visual: {
          equationLabel: 'AND 单位元',
          equationTex: `\\text{ans}_0 = -1 \\equiv (${'1'.repeat(bitW)})_2`,
          bitRows: [
            {
              label: 'ans 初值',
              bits: '1'.repeat(bitW),
              highlightIndices: Array.from({ length: bitW }, (_, i) => i),
              tone: 'sky',
              note: '全 1',
            },
          ],
          cards: [{ label: '当前 ans', value: '-1 (未遇错位)' }],
        },
      })
    );

    for (let i = 0; i < nums.length; i++) {
      const v = nums[i];
      if (i === v) continue;
      const prevBits = ans === -1 ? '1'.repeat(bitW) : toBits(ans, bitW);
      ans = ans === -1 ? v : ans & v;
      displaced.push(v);
      const vBits = toBits(v, bitW);
      const nextBits = toBits(ans, bitW);

      frames.push(
        makeMathFrame({
          stage: 'ITER',
          stageLabel: `并入错位元素 nums[${i}] = ${v}`,
          lineKey: 'andOp',
          inlay: `ans &= ${v} -> ${ans}`,
          caption: `下标 $i = ${i}$ 处 $\\text{nums}[${i}] = ${v} \\neq ${i}$ 为错位元素，执行按位与：\`${prevBits} & ${vBits} = ${nextBits}\`（十进制 $${ans}$）。`,
          vars: [
            { name: 'i', value: String(i), tone: 'sky' },
            { name: 'v', value: String(v), changed: true, tone: 'pink' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          legend,
          badges: [
            { label: 'v', value: String(v), tone: 'pink' },
            { label: 'ans', value: String(ans), tone: 'emerald' },
          ],
          visual: {
            equationLabel: '错位元素按位与',
            equationTex: `\\text{ans} \\leftarrow \\text{ans} \\mathbin{\\&} ${v} = ${ans}`,
            bitRows: [
              { label: '原 ans', bits: prevBits, highlightIndices: bitIndicesOfOne(prevBits), tone: 'sky' },
              { label: `v = ${v}`, bits: vBits, highlightIndices: bitIndicesOfOne(vBits), tone: 'pink' },
              { label: `新 ans`, bits: nextBits, highlightIndices: bitIndicesOfOne(nextBits), tone: 'emerald', note: `= ${ans}` },
            ],
            sequence: nums.map((val, idx) => ({
              value: String(val),
              sub: val === idx ? '在位' : '错位',
              tone: (idx === i ? 'pink' : val === idx ? 'sky' : idx < i ? 'emerald' : 'neutral') as MathStateTone,
              pointer: idx === i ? `i=${i}` : undefined,
            })),
            cards: [
              { label: '已并入错位数', value: `[${displaced.join(', ')}]`, tone: 'pink' },
              { label: '当前公共位 ans', value: String(ans), tone: 'emerald' },
            ],
          },
        })
      );
    }

    const finalAns = ans === -1 ? 0 : ans;
    const finalBits = toBits(finalAns, bitW);
    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回最大 k',
        lineKey: 'return',
        inlay: `return ${finalAns}`,
        caption: displaced.length === 0
          ? `数组已有序（无错位元素），按题意返回 \`0\`。`
          : `全部错位元素 $\\{${displaced.join(', ')}\\}$ 按位与结果为 $${finalAns}$，它既满足上界又是万能交换枢纽，返回 \`${finalAns}\`。`,
        vars: [{ name: 'ans', value: String(finalAns), tone: 'emerald' }],
        returnValue: String(finalAns),
        legend,
        badges: [{ label: 'return', value: String(finalAns), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{maxK} = ${finalAns}`,
          bitRows: [
            {
              label: `k = ${finalAns}`,
              bits: finalBits,
              highlightIndices: bitIndicesOfOne(finalBits),
              tone: 'emerald',
              note: `枢纽值 ${finalAns}`,
            },
          ],
          cards: [
            { label: '错位元素数', value: String(displaced.length) },
            { label: '最大可行 k', value: String(finalAns), tone: 'emerald' },
          ],
          isReturn: true,
        },
      })
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3723 数位平方和的最大值
// ---------------------------------------------------------------------------
const spec3723: V2ProblemSpec = {
  id: 3723,
  archetype: '凸性堆尖与商余直构',
  triggerCue:
    '看到「给定精确位数 $\\text{num}$ 与数位和 $\\text{sum}$，求数位平方和最大的最大正整数字符串」，优先想到**平方凸性决定最优多重集唯一为尽可能多的 `9` + 至多一个余数 $r$ + 补 `0`，直接由 `divmod(sum, 9)` 降序拼接**。',
  summary:
    '平方函数具有严格凸性，固定数位和时将数值集中到两端（$9$ 与 $0$）可严格增大平方和；校验 $\\text{sum} \\le 9 \\cdot \\text{num}$ 后令 $q = \\lfloor\\text{sum}/9\\rfloor, r = \\text{sum} \\bmod 9$，直接构造 `"9"*q + (r>0 ? r : "") + "0"*zeros`。',
  timeTex: 'O(\\text{num})',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '用 DP `dp[i][s]` 枚举每一位填 $0 \\dots 9$ 为什么会直接爆炸？',
      lead: '位数 $\\text{num} \\le 2 \\times 10^5$、$\\text{sum} \\le 2 \\times 10^6$，二维数位 DP 状态数高达 $4 \\times 10^{11}$，且 $20$ 万位数字不可能作为普通整数比较。',
      bullets: ['数位和与数位平方和都只取决于数字多重集，与排列顺序无关；确定多重集后降序排列即最大数。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '调整论证：把小数位拆 $1$ 给大数位，平方和严格增大',
      lead: '若存在两位满足 $9 > a \\ge b \\ge 1$，将 $(a, b)$ 改为 $(a+1, b-1)$ 后数位和不变，平方和增量 $(a+1)^2+(b-1)^2-a^2-b^2 = 2(a-b)+2 > 0$。',
      bullets: ['因此最优多重集不可能存在两个落在 $[1, 8]$ 的数位，所有数位必为 $9$、$0$ 以及至多一个余数 $r \\in [1, 8]$。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '可行性校验 $\\text{sum} \\le 9 \\cdot \\text{num}$ + `divmod(sum, 9)` 一步成型',
      lead: '若 $\\text{sum} > 9 \\cdot \\text{num}$ 无解返回 `""`；否则算 $q = \\lfloor\\text{sum}/9\\rfloor, r = \\text{sum} \\bmod 9$，拼出 $q$ 个 `' +
        '9' +
        '`、若 $r > 0$ 追加字符 $r$、末位补足 `0` 至长度 $\\text{num}$。',
      formula: 'q = \\left\\lfloor\\frac{\\text{sum}}{9}\\right\\rfloor,\\; r = \\text{sum} \\bmod 9, \\qquad \\text{ans} = \\texttt{"9"}^q + (r > 0 \\,?\\, r : \\varepsilon) + \\texttt{"0"}^{\\text{num} - q - [r > 0]}',
      formulaCaption: '因 $\\text{sum} \\ge 1$，降序首字符必然非零，无需额外处理前导零。',
      bullets: ['务必使用 `strings.Builder` / `StringBuilder` / `reserve` 预分配拼接，避免 $O(\\text{num}^2)$ 字符串拷贝。'],
    },
  ],
  pitfalls: [
    {
      label: '$r = 0$ 时不要多拼一个字符 `0`',
      detail: '当 $\\text{sum}$ 恰好是 $9$ 的倍数时，余数位占 $0$ 位，剩余 $\\text{num} - q$ 位全部补 `0`。',
    },
    {
      label: '循环里反复 `s += ch` 导致二次超时',
      detail: '$\\text{num}$ 最高达 $2 \\times 10^5$，必须预分配缓冲或用重复拼接一次生成。',
    },
  ],
  statement: {
    description: [
      '给你正整数 $\\text{num}$ 和 $\\text{sum}$，求位数恰好为 $\\text{num}$、数位之和恰好为 $\\text{sum}$ 且各位数字平方和最大的最大正整数字符串；若不存在返回 `""`。',
    ],
    examples: [
      { input: 'num = 2, sum = 3', output: '"30"', explanation: '好整数 $12, 21, 30$ 中 $30$ 分数 $3^2+0^2=9$ 最大。' },
      { input: 'num = 2, sum = 17', output: '"98"', explanation: '$89$ 与 $98$ 同获最大分数 $145$，取较大数 `"98"`。' },
      { input: 'num = 1, sum = 10', output: '""', explanation: '一位数数位和至多为 $9$，无解。' },
    ],
    constraints: ['$1 \\le \\text{num} \\le 2 \\times 10^5$', '$1 \\le \\text{sum} \\le 2 \\times 10^6$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'num', label: 'num =', widthClass: 'w-20', placeholder: '2', maxLength: 6 },
    { key: 'sum', label: 'sum =', widthClass: 'w-24', placeholder: '17', maxLength: 7 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (2, 3)', inputs: { num: '2', sum: '3' }, expectedReturn: '"30"' },
    { id: 'ex2', label: '示例 2 (2, 17)', inputs: { num: '2', sum: '17' }, expectedReturn: '"98"' },
    { id: 'ex3', label: '示例 3 (1, 10)', inputs: { num: '1', sum: '10' }, expectedReturn: '""' },
  ],
  invalidMessage: '请输入满足 1 <= num <= 200000 与 1 <= sum <= 2000000 的正整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 3, 5, 11],
      lineMap: { entry: 1, check: 2, divmod: 3, build: 5, return: 11 },
      code: `func maxSum(num int, sum int) string {
    if sum > 9*num { return "" }
    q, r := sum/9, sum%9
    var b strings.Builder
    b.WriteString(strings.Repeat("9", q))
    mid := 0
    if r > 0 { b.WriteByte(byte('0' + r)); mid = 1 }
    b.WriteString(strings.Repeat("0", num-q-mid))
    ans := b.String()
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 4, 6, 7],
      lineMap: { entry: 2, check: 3, divmod: 4, build: 6, return: 7 },
      code: `class Solution:
    def maxSum(self, num: int, sum: int) -> str:
        if sum > 9 * num: return ""
        q, r = divmod(sum, 9)
        mid = str(r) if r else ""
        ans = "9" * q + mid + "0" * (num - q - len(mid))
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 5, 7, 10],
      lineMap: { entry: 3, check: 4, divmod: 5, build: 7, return: 10 },
      code: `class Solution {
public:
    string maxSum(int num, int sum) {
        if (sum > 9 * num) return "";
        int q = sum / 9, r = sum % 9;
        string ans; ans.reserve(num);
        ans.append(q, '9');
        if (r > 0) ans.push_back('0' + r);
        ans.append(num - q - (r > 0 ? 1 : 0), '0');
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 4, 6, 10],
      lineMap: { entry: 2, check: 3, divmod: 4, build: 6, return: 10 },
      code: `class Solution {
    public String maxSum(int num, int sum) {
        if (sum > 9 * num) return "";
        int q = sum / 9, r = sum % 9;
        StringBuilder sb = new StringBuilder(num);
        for (int i = 0; i < q; i++) sb.append('9');
        if (r > 0) sb.append((char) ('0' + r));
        for (int i = 0; i < num - q - (r > 0 ? 1 : 0); i++) sb.append('0');
        String ans = sb.toString();
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const num = parseStrictInt(inputs.num, 1, 200_000);
    const sum = parseStrictInt(inputs.sum, 1, 2_000_000);
    if (num === null || sum === null) return [];

    const frames: V2TraceFrame[] = [];
    const legend = [
      { label: '满格数字 9', tone: 'emerald' as const },
      { label: '余数位 r', tone: 'sky' as const },
      { label: '补零位 / 不可行', tone: 'pink' as const },
    ];

    frames.push(
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `num=${num}, sum=${sum}`,
        caption: `要求构造恰好 $\\text{num} = ${num}$ 位、数位和为 $\\text{sum} = ${sum}$ 且平方和最大的最大正整数。`,
        vars: [
          { name: 'num', value: String(num), changed: true, tone: 'sky' },
          { name: 'sum', value: String(sum), changed: true, tone: 'sky' },
        ],
        legend,
        visual: {
          equationLabel: '可行性上界',
          equationTex: `\\text{sum} = ${sum} \\stackrel{?}{\\le} 9 \\times ${num} = ${9 * num}`,
          cards: [
            { label: '目标位数 num', value: String(num), tone: 'sky' },
            { label: '目标数位和 sum', value: String(sum), tone: 'sky' },
            { label: '最大可容纳和', value: String(9 * num) },
          ],
        },
      })
    );

    if (sum > 9 * num) {
      frames.push(
        makeMathFrame({
          stage: 'PHASE1',
          stageLabel: '超出上界无解',
          lineKey: 'check',
          inlay: `${sum} > ${9 * num}`,
          caption: `$\\text{sum} = ${sum} > 9 \\times ${num} = ${9 * num}$，即便每位全填 $9$ 也凑不到 ${sum}，无解。`,
          vars: [{ name: 'feasible', value: 'false', changed: true, tone: 'pink' }],
          legend,
          visual: {
            equationLabel: '无解判据',
            equationTex: `${sum} > 9 \\times ${num} = ${9 * num} \\implies \\texttt{""}`,
            cards: [
              { label: 'sum', value: String(sum), tone: 'pink' },
              { label: '9 * num', value: String(9 * num), tone: 'pink' },
            ],
          },
        })
      );
      frames.push(
        makeMathFrame({
          stage: 'RETURN',
          stageLabel: '返回空串',
          lineKey: 'return',
          inlay: 'return ""',
          caption: `不存在满足条件的好整数，返回空串 \`""\`。`,
          vars: [{ name: 'ans', value: '""', tone: 'pink' }],
          returnValue: '""',
          legend,
          badges: [{ label: 'return', value: '""', tone: 'pink' }],
          visual: {
            equationLabel: '最终输出',
            equationTex: `\\text{maxSum}(${num}, ${sum}) = \\texttt{""}`,
            cards: [{ label: '结果', value: '""', tone: 'pink' }],
            isReturn: true,
          },
        })
      );
      return frames;
    }

    const q = Math.floor(sum / 9);
    const r = sum % 9;
    const mid = r > 0 ? 1 : 0;
    const zeros = num - q - mid;
    const ans = '9'.repeat(q) + (r > 0 ? String(r) : '') + '0'.repeat(zeros);
    const score = 81 * q + r * r;

    const previewSeq =
      num <= 12
        ? ans.split('').map((ch, idx) => ({
            value: ch,
            sub: idx < q ? '堆9' : r > 0 && idx === q ? '余数r' : '补0',
            tone: (idx < q ? 'emerald' : r > 0 && idx === q ? 'sky' : 'neutral') as MathStateTone,
          }))
        : [
            { value: `9×${q}`, sub: '前导9', tone: 'emerald' as MathStateTone },
            ...(r > 0 ? [{ value: String(r), sub: '余数r', tone: 'sky' as MathStateTone }] : []),
            { value: `0×${zeros}`, sub: '尾随0', tone: 'neutral' as MathStateTone },
          ];

    frames.push(
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '商余拆解 sum / 9',
        lineKey: 'divmod',
        inlay: `q=${q}, r=${r}, zeros=${zeros}`,
        caption: `由凸性堆尖原理分解 $${sum} = 9 \\times ${q} + ${r}$：需放 $${q}$ 个 \`9\`、${r > 0 ? `$1$ 个余数 \`${r}\`` : '无余数位'}、以及 $${zeros}$ 个 \`0\`。`,
        vars: [
          { name: 'q', value: String(q), changed: true, tone: 'emerald' },
          { name: 'r', value: String(r), changed: true, tone: r > 0 ? 'sky' : 'neutral' },
          { name: 'zeros', value: String(zeros), changed: true },
        ],
        legend,
        badges: [
          { label: 'q', value: String(q), tone: 'emerald' },
          { label: 'r', value: String(r), tone: 'sky' },
        ],
        visual: {
          equationLabel: '商余分解',
          equationTex: `${sum} = 9 \\times ${q} + ${r}, \\qquad \\text{zeros} = ${num} - ${q} - ${mid} = ${zeros}`,
          cards: [
            { label: '9 的个数 q', value: String(q), tone: 'emerald' },
            { label: '余数 r', value: String(r), tone: r > 0 ? 'sky' : 'neutral' },
            { label: '补 0 个数', value: String(zeros) },
          ],
        },
      })
    );

    frames.push(
      makeMathFrame({
        stage: 'PHASE2',
        stageLabel: '降序拼接目标串',
        lineKey: 'build',
        inlay: `ans="${ans.length <= 16 ? ans : `${ans.slice(0, 12)}...`}"`,
        caption: `按降序拼接得到最大好整数 \`"${ans.length <= 20 ? ans : `${ans.slice(0, 14)}...(${ans.length}位)`}"\`，最大数位平方和为 $81 \\times ${q} + ${r}^2 = ${score}$。`,
        vars: [
          { name: 'ans', value: formatQuote(ans.length <= 16 ? ans : `${ans.slice(0, 12)}...`), changed: true, tone: 'emerald' },
          { name: 'score', value: String(score), tone: 'sky' },
        ],
        legend,
        visual: {
          equationLabel: '最大平方和验证',
          equationTex: `\\text{score} = 9^2 \\cdot ${q} + ${r}^2 = ${score}`,
          sequence: previewSeq,
          cards: [
            { label: '构造字符串', value: ans.length <= 16 ? ans : `长 ${ans.length} 位`, tone: 'emerald' },
            { label: '最大平方和', value: String(score), tone: 'sky' },
          ],
        },
      })
    );

    frames.push(
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return "${ans.length <= 16 ? ans : `${ans.slice(0, 12)}...`}"`,
        caption: `返回构造完成的最大好整数字符串 \`"${ans.length <= 20 ? ans : `${ans.slice(0, 14)}...`}"\`。`,
        vars: [{ name: 'ans', value: formatQuote(ans.length <= 16 ? ans : `${ans.slice(0, 12)}...`), tone: 'emerald' }],
        returnValue: formatQuote(ans),
        legend,
        badges: [{ label: 'return', value: ans.length <= 14 ? formatQuote(ans) : `len=${ans.length}`, tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{maxSum}(${num}, ${sum}) = \\texttt{"${ans.length <= 18 ? ans : `${ans.slice(0, 12)}...`}"}`,
          sequence: previewSeq,
          cards: [
            { label: '输出字符串', value: ans.length <= 16 ? ans : `len=${ans.length}`, tone: 'emerald' },
            { label: '最优分数', value: String(score), tone: 'sky' },
          ],
          isReturn: true,
        },
      })
    );

    return frames;
  },
};
// Fix Go lineMap for #3723 (11 lines: 1..11, return is line 10!)
spec3723.codeSpecs[0].lineMap = { entry: 1, check: 2, divmod: 3, build: 5, return: 10 };
spec3723.codeSpecs[0].breakpoints = [2, 3, 5, 10];

// ---------------------------------------------------------------------------
// #3789 采购的最小花费
// ---------------------------------------------------------------------------
const spec3789: V2ProblemSpec = {
  id: 3789,
  archetype: '单位定价贪心与分段线性断点',
  triggerCue:
    '看到「两种需求各需至少 $\\text{need}_1, \\text{need}_2$（达 $10^9$），可单买或买打包双份类型 $3$ 求最小花费」，优先想到**允许超额满足 $\\implies$ 贪心给配对单价与剩余单价各自取 $\\min$（等价于分段线性函数 $3$ 断点取最小）**。',
  summary:
    '先将 $k = \\min(\\text{need}_1, \\text{need}_2)$ 对双边需求按 $\\min(\\text{costBoth}, \\text{cost}_1 + \\text{cost}_2)$ 采购；单侧剩余需求仍可用类型 $3$ 独享一半，按 $\\min(\\text{cost}_i, \\text{costBoth})$ 采购，$64$ 位整数 $O(1)$ 出解。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举购买类型 $3$ 的个数 $z$ 为什么在 $\\text{need} \\le 10^9$ 下行不通？',
      lead: '需求量高达 $10^9$，线性枚举 $z \\in [0, \\max(\\text{need}_1, \\text{need}_2)]$ 必超时；且若误以为类型 $3$ 不能超额购买，会在打包价比单品还便宜时算错。',
      bullets: ['题目要求满足量「至少」为需求量，多买一侧完全合法。'],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '总花费 $f(z)$ 是关于类型 $3$ 数量的分段线性函数',
      lead: '$f(z) = c_1\\max(0, n_1-z) + c_2\\max(0, n_2-z) + c_{\\text{both}} z$ 仅在 $z \\in \\{0, \\min(n_1,n_2), \\max(n_1,n_2)\\}$ 改变斜率，最小值必然落在三个断点之一。',
      bullets: ['等价地，把需求拆成 $k = \\min(n_1, n_2)$ 对双边需求和单边剩余，每一单位各自独立选择最便宜的买法。'],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '配对取 $\\min(c_{\\text{both}}, c_1+c_2)$，余量取 $\\min(c_i, c_{\\text{both}})$',
      lead: '配对 $k$ 份花费 $k \\cdot \\text{pair}$，剩余两项 $(n_1 - k)$ 与 $(n_2 - k)$ 中至多一项非零，各自乘以 $\\min(c_1, c_{\\text{both}})$ 与 $\\min(c_2, c_{\\text{both}})$，全程 $64$ 位整型防 $10^{15}$ 溢出。',
      formula: '\\text{ans} = k \\cdot \\min(c_{\\text{both}}, c_1 + c_2) + (n_1 - k)\\min(c_1, c_{\\text{both}}) + (n_2 - k)\\min(c_2, c_{\\text{both}})',
      formulaCaption: '其中 $k = \\min(n_1, n_2)$，与直接比较 $z \\in \\{0, \\min, \\max\\}$ 三个断点完全等价。',
      bullets: ['需求为 $0$ 时各项自然为 $0$，无需额外特判。'],
    },
  ],
  pitfalls: [
    {
      label: '把类型 $3$ 限制在 $\\le \\min(\\text{need}_1, \\text{need}_2)$',
      detail: '如示例 1 中 $\\text{costBoth} = 1 < \\text{cost}_1 = 3$，剩余 $1$ 单位需求 $1$ 宁可浪费另一半也要买类型 $3$，总花费 $3$ 而非 $5$。',
    },
    {
      label: '32 位整数乘法溢出',
      detail: '最大总花费可达 $10^9 \\times 10^6 = 10^{15}$，在 Go/C++/Java 中所有乘法前必须转为 $64$ 位整型。',
    },
  ],
  statement: {
    description: [
      '给你 $\\text{cost}_1, \\text{cost}_2, \\text{costBoth}, \\text{need}_1, \\text{need}_2$。类型 $1, 2$ 分别满足对应需求 $1$ 单位，类型 $3$ 同时满足两种需求各 $1$ 单位。',
      '返回使两种需求分别**至少**达到 $\\text{need}_1$ 与 $\\text{need}_2$ 的最小总花费。',
    ],
    examples: [
      { input: 'cost1=3, cost2=2, costBoth=1, need1=3, need2=2', output: '3', explanation: '买 $3$ 个类型 $3$ 花费 $3$ 元，满足 $3 \\ge 3$ 且 $3 \\ge 2$。' },
      { input: 'cost1=5, cost2=4, costBoth=15, need1=2, need2=3', output: '22', explanation: '打包太贵，全单买 $2\\times 5 + 3\\times 4 = 22$。' },
      { input: 'cost1=5, cost2=4, costBoth=15, need1=0, need2=0', output: '0' },
    ],
    constraints: ['$1 \\le \\text{cost}_1, \\text{cost}_2, \\text{costBoth} \\le 10^6$', '$0 \\le \\text{need}_1, \\text{need}_2 \\le 10^9$'],
  },
  engine: 'math-state',
  inputFields: [
    { key: 'costs', label: 'c1,c2,cBoth =', widthClass: 'w-28', placeholder: '3,2,1', maxLength: 32 },
    { key: 'needs', label: 'n1,n2 =', widthClass: 'w-28', placeholder: '3,2', maxLength: 28 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (超额打包)', inputs: { costs: '3,2,1', needs: '3,2' }, expectedReturn: '3' },
    { id: 'ex2', label: '示例 2 (全单买)', inputs: { costs: '5,4,15', needs: '2,3' }, expectedReturn: '22' },
    { id: 'ex3', label: '示例 3 (零需求)', inputs: { costs: '5,4,15', needs: '0,0' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入有效单价 c1,c2,cBoth (1..10^6) 与需求 n1,n2 (0..10^9)。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 3, 5, 7],
      lineMap: { entry: 1, pair: 2, rem: 4, calc: 6, return: 7 },
      code: `func minimumCost(cost1, cost2, costBoth, need1, need2 int) int64 {
    k := min(need1, need2)
    pair := min(costBoth, cost1+cost2)
    r1 := min(cost1, costBoth)
    r2 := min(cost2, costBoth)
    ans := int64(k)*int64(pair) + int64(need1-k)*int64(r1) + int64(need2-k)*int64(r2)
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 4, 6, 8],
      lineMap: { entry: 2, pair: 3, rem: 5, calc: 7, return: 8 },
      code: `class Solution:
    def minimumCost(self, cost1: int, cost2: int, costBoth: int, need1: int, need2: int) -> int:
        k = min(need1, need2)
        pair = min(costBoth, cost1 + cost2)
        r1 = min(cost1, costBoth)
        r2 = min(cost2, costBoth)
        ans = k * pair + (need1 - k) * r1 + (need2 - k) * r2
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 5, 7, 9],
      lineMap: { entry: 3, pair: 4, rem: 6, calc: 8, return: 9 },
      code: `class Solution {
public:
    long long minimumCost(int cost1, int cost2, int costBoth, int need1, int need2) {
        long long k = min(need1, need2);
        long long pair = min<long long>(costBoth, 1LL * cost1 + cost2);
        long long r1 = min(cost1, costBoth);
        long long r2 = min(cost2, costBoth);
        long long ans = k * pair + (need1 - k) * r1 + (need2 - k) * r2;
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 4, 6, 8],
      lineMap: { entry: 2, pair: 3, rem: 5, calc: 7, return: 8 },
      code: `class Solution {
    public long minimumCost(int cost1, int cost2, int costBoth, int need1, int need2) {
        long k = Math.min(need1, need2);
        long pair = Math.min(costBoth, cost1 + cost2);
        long r1 = Math.min(cost1, costBoth);
        long r2 = Math.min(cost2, costBoth);
        long ans = k * pair + (need1 - k) * r1 + (need2 - k) * r2;
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const costs = parseIntArray(inputs.costs, { minLen: 3, maxLen: 3, minVal: 1, maxVal: 1_000_000 });
    const needs = parseIntArray(inputs.needs, { minLen: 2, maxLen: 2, minVal: 0, maxVal: 1_000_000_000 });
    if (!costs || !needs) return [];

    const [c1, c2, cb] = costs.map(BigInt);
    const [n1, n2] = needs.map(BigInt);
    const k = n1 < n2 ? n1 : n2;
    const M = n1 > n2 ? n1 : n2;
    const pair = cb < c1 + c2 ? cb : c1 + c2;
    const r1 = c1 < cb ? c1 : cb;
    const r2 = c2 < cb ? c2 : cb;
    const ans = k * pair + (n1 - k) * r1 + (n2 - k) * r2;

    // 3 breakpoints for intuitive verification
    const fAt = (z: bigint) =>
      c1 * (n1 > z ? n1 - z : 0n) + c2 * (n2 > z ? n2 - z : 0n) + cb * z;
    const b0 = fAt(0n);
    const bk = fAt(k);
    const bM = fAt(M);

    const legend = [
      { label: '最优单价 / 断点', tone: 'emerald' as const },
      { label: '备选策略', tone: 'sky' as const },
    ];

    return [
      makeMathFrame({
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `c=(${c1},${c2},${cb}), need=(${n1},${n2})`,
        caption: `单价 $c_1=${c1}, c_2=${c2}, c_{\\text{both}}=${cb}$，需求 $n_1=${n1}, n_2=${n2}$。分别确定配对单价与单边剩余单价。`,
        vars: [
          { name: 'costs', value: `(${c1}, ${c2}, ${cb})`, changed: true, tone: 'sky' },
          { name: 'needs', value: `(${n1}, ${n2})`, changed: true, tone: 'sky' },
        ],
        legend,
        visual: {
          equationLabel: '分段线性目标',
          equationTex: `f(z) = ${c1}\\max(0, ${n1}-z) + ${c2}\\max(0, ${n2}-z) + ${cb}z`,
          cards: [
            { label: '单品价 c1 / c2', value: `${c1} / ${c2}` },
            { label: '打包价 costBoth', value: String(cb), tone: 'sky' },
            { label: '需求 n1 / n2', value: `${n1} / ${n2}`, tone: 'sky' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'PHASE1',
        stageLabel: '确定配对数与配对单价',
        lineKey: 'pair',
        inlay: `k=${k}, pair=${pair}`,
        caption: `可配对 $k = \\min(${n1}, ${n2}) = ${k}$ 对，每对可选打包价 $${cb}$ 或单买合价 $${c1 + c2}$，取较便宜者 $\\text{pair} = ${pair}$。`,
        vars: [
          { name: 'k', value: String(k), changed: true, tone: 'sky' },
          { name: 'pair', value: String(pair), changed: true, tone: 'emerald' },
        ],
        legend,
        badges: [
          { label: 'k', value: String(k), tone: 'sky' },
          { label: 'pair', value: String(pair), tone: 'emerald' },
        ],
        visual: {
          equationLabel: '配对定价',
          equationTex: `k = \\min(${n1}, ${n2}) = ${k}, \\qquad \\text{pair} = \\min(${cb},\\; ${c1}+${c2}) = ${pair}`,
          cards: [
            { label: '配对数 k', value: String(k), tone: 'sky' },
            { label: '配对单价 pair', value: String(pair), sub: cb <= c1 + c2 ? '选类型3打包' : '选类型1+2单买', tone: 'emerald' },
            { label: '配对小计', value: String(k * pair) },
          ],
        },
      }),
      makeMathFrame({
        stage: 'PHASE2',
        stageLabel: '确定剩余单价',
        lineKey: 'rem',
        inlay: `r1=${r1}, r2=${r2}`,
        caption: `单侧剩余需求仍可买类型 $3$（允许超额满足另一侧），故 $r_1 = \\min(${c1}, ${cb}) = ${r1}$，$r_2 = \\min(${c2}, ${cb}) = ${r2}$。`,
        vars: [
          { name: 'r1', value: String(r1), changed: true, tone: 'emerald' },
          { name: 'r2', value: String(r2), changed: true, tone: 'emerald' },
          { name: 'rem1/rem2', value: `${n1 - k} / ${n2 - k}` },
        ],
        legend,
        visual: {
          equationLabel: '剩余单价',
          equationTex: `r_1 = \\min(${c1}, ${cb}) = ${r1}, \\qquad r_2 = \\min(${c2}, ${cb}) = ${r2}`,
          cards: [
            { label: '剩余需求1', value: `${n1 - k} × ${r1}`, sub: cb < c1 ? '超额买类型3更省' : '买类型1', tone: n1 - k > 0n ? 'emerald' : 'neutral' },
            { label: '剩余需求2', value: `${n2 - k} × ${r2}`, sub: cb < c2 ? '超额买类型3更省' : '买类型2', tone: n2 - k > 0n ? 'emerald' : 'neutral' },
          ],
        },
      }),
      makeMathFrame({
        stage: 'ITER',
        stageLabel: '汇总总花费并校核三断点',
        lineKey: 'calc',
        inlay: `ans = ${ans}`,
        caption: `总花费 $${k}\\times${pair} + ${n1 - k}\\times${r1} + ${n2 - k}\\times${r2} = ${ans}$，与分段线性函数三个断点 $z \\in \\{0, ${k}, ${M}\\}$ 的最小值完全一致。`,
        vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
        legend,
        badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '三断点校核',
          equationTex: `\\min\\bigl(f(0)=${b0},\\; f(${k})=${bk},\\; f(${M})=${bM}\\bigr) = ${ans}`,
          sequence: [
            { value: String(b0), sub: 'z=0 全单买', tone: (b0 === ans ? 'emerald' : 'sky') as MathStateTone, pointer: b0 === ans ? 'MIN' : undefined },
            { value: String(bk), sub: `z=${k} 打包短边`, tone: (bk === ans ? 'emerald' : 'sky') as MathStateTone, pointer: bk === ans && b0 !== ans ? 'MIN' : undefined },
            { value: String(bM), sub: `z=${M} 全类型3`, tone: (bM === ans ? 'emerald' : 'sky') as MathStateTone, pointer: bM === ans && b0 !== ans && bk !== ans ? 'MIN' : undefined },
          ],
          cards: [{ label: '最小总花费', value: String(ans), tone: 'emerald' }],
        },
      }),
      makeMathFrame({
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `返回最小总花费 \`${ans}\`。`,
        vars: [{ name: 'ans', value: String(ans), tone: 'emerald' }],
        returnValue: String(ans),
        legend,
        badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
        visual: {
          equationLabel: '最终输出',
          equationTex: `\\text{minimumCost} = ${ans}`,
          cards: [{ label: '最小总花费', value: String(ans), tone: 'emerald' }],
          isReturn: true,
        },
      }),
    ];
  },
};

export const batch8Part3Specs: Record<number, V2ProblemSpec> = {
  3536: spec3536,
  3550: spec3550,
  3644: spec3644,
  3723: spec3723,
  3789: spec3789,
};
