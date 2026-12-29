import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  formatIntArray,
  gcdBig,
  lcmBig,
  makeCodeSpec,
  parseIntList,
  parseIntStrict,
} from './helpers.ts';

function buildSearchCheckpoints(loInit: number, hiInit: number, visited: number[], maxTiles = 9): number[] {
  if (hiInit - loInit + 1 <= maxTiles) {
    const all: number[] = [];
    for (let x = loInit; x <= hiInit; x++) all.push(x);
    return all;
  }
  const set = new Set<number>([loInit, hiInit, ...visited]);
  const arr = Array.from(set).sort((a, b) => a - b);
  if (arr.length <= maxTiles) return arr;
  // Keep endpoints and evenly sample interior including the last visited (answer)
  const must = new Set<number>([loInit, hiInit, visited[visited.length - 1] ?? hiInit]);
  const res = Array.from(must);
  for (const v of visited) {
    if (res.length >= maxTiles) break;
    if (!must.has(v)) {
      must.add(v);
      res.push(v);
    }
  }
  return res.sort((a, b) => a - b);
}

function nearestIndex(sorted: number[], val: number): number {
  let lo = 0;
  let hi = sorted.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < val) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// ============================================================================
// #1201 丑数 III
// ============================================================================
const spec1201: V2ProblemSpec = {
  id: 1201,
  archetype: '二分答案 + 容斥计数',
  triggerCue: '看到「被 $a$、$b$ 或 $c$ 整除的第 $n$ 个正整数且 $n \\le 10^9$」，优先想到**二分答案 + 三集合容斥计数**，将逐个生成降为 $O(\\log U)$ 判定。',
  summary: '构造单调计数函数 $\\text{count}(x)$（三集合容斥共 $7$ 项），在值域 $[1, \\min(2 \\times 10^9, n \\cdot \\min(a,b,c))]$ 上二分最小的满足 $\\text{count}(x) \\ge n$ 的 $x$。',
  timeTex: 'O(\\log(\\min(2 \\times 10^9, n \\cdot \\min(a,b,c))))',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '沿用丑数 II 的三指针或最小堆为什么失效？',
      lead: '本题 $n$ 高达 $10^9$，逐个生成第 $n$ 个丑数需要 $O(n)$ 步，时间和空间都会直接爆表。',
      bullets: [
        '直接构造第 $n$ 小很难，但判定「不超过 $x$ 的丑数有多少个」只需要常数次整数除法。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '将「第 $n$ 小」转化为单调计数判定 + 容斥原理',
      lead: '记 $\\text{count}(x)$ 为 $[1, x]$ 内能被 $a, b, c$ 之一整除的个数，它随 $x$ 单调不减，因此答案必为最小的满足 $\\text{count}(x) \\ge n$ 的整数。',
      bullets: [
        '两两交集必须用 $\\operatorname{lcm}(a,b)$ 而非乘积 $a \\cdot b$，否则会在公因子处重复扣除。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '值域二分收缩左边界，$O(1)$ 容斥完成单步判定',
      lead: '预先算出 $\\operatorname{lcm}(a,b), \\operatorname{lcm}(a,c), \\operatorname{lcm}(b,c), \\operatorname{lcm}(a,b,c)$（先除后乘防溢出），每次二分检查 $\\text{count}(\\text{mid}) \\ge n$ 则令 $\\text{hi} = \\text{mid}$，否则 $\\text{lo} = \\text{mid} + 1$。',
      formula: '\\text{count}(x) = \\left\\lfloor\\frac{x}{a}\\right\\rfloor + \\left\\lfloor\\frac{x}{b}\\right\\rfloor + \\left\\lfloor\\frac{x}{c}\\right\\rfloor - \\left\\lfloor\\frac{x}{L_{ab}}\\right\\rfloor - \\left\\lfloor\\frac{x}{L_{ac}}\\right\\rfloor - \\left\\lfloor\\frac{x}{L_{bc}}\\right\\rfloor + \\left\\lfloor\\frac{x}{L_{abc}}\\right\\rfloor',
      formulaCaption: '满足 $\\text{count}(x) \\ge n$ 的最小 $x$ 必然是丑数本身，否则 $\\text{count}(x-1) = \\text{count}(x) \\ge n$ 与最小性矛盾。',
      bullets: [
        '全程 64 位整数计算，先除 $\\gcd$ 再相乘彻底规避中间溢出。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '交集必须用最小公倍数 $\\operatorname{lcm}$',
      detail: '如 $a = 2, b = 4$ 时公共倍数是 $4$ 的倍数而非 $8$ 的倍数，直接相乘会导致容斥计数错误。',
    },
    {
      label: '先除后乘防 64 位溢出',
      detail: '$\\operatorname{lcm}(a,b,c)$ 可达 $10^{18}$，写 `x / gcd(x, y) * y` 并全程使用 `int64` / `long`。',
    },
    {
      label: '收缩规则保留 `mid`',
      detail: '当 $\\text{count}(\\text{mid}) \\ge n$ 时 `mid` 仍可能是答案，必须写 `hi = mid` 而非 `hi = mid - 1`。',
    },
  ],
  statement: {
    description: [
      '丑数是可以被 $a$ **或** $b$ **或** $c$ 整除的正整数。',
      '给你四个整数 $n, a, b, c$，请你设计一个算法来找出第 $n$ 个丑数。',
    ],
    examples: [
      { input: 'n = 3, a = 2, b = 3, c = 5', output: '4', explanation: '丑数序列为 $2, 3, 4, 5, 6, \\dots$，第 $3$ 个是 $4$。' },
      { input: 'n = 4, a = 2, b = 3, c = 4', output: '6', explanation: '丑数序列为 $2, 3, 4, 6, 8, \\dots$，第 $4$ 个是 $6$。' },
      { input: 'n = 5, a = 2, b = 11, c = 13', output: '10', explanation: '前 $5$ 个丑数为 $2, 4, 6, 8, 10$，第 $5$ 个是 $10$。' },
    ],
    constraints: ['$1 \\le n, a, b, c \\le 10^9$', '$1 \\le a \\cdot b \\cdot c \\le 10^{18}$', '答案保证在 $[1, 2 \\times 10^9]$ 范围内'],
  },
  engine: 'binary-search',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-16', placeholder: '3' },
    { key: 'a', label: 'a =', widthClass: 'w-16', placeholder: '2' },
    { key: 'b', label: 'b =', widthClass: 'w-16', placeholder: '3' },
    { key: 'c', label: 'c =', widthClass: 'w-16', placeholder: '5' },
  ],
  presets: [
    { id: 'ex1', label: 'n=3, (2,3,5)', inputs: { n: '3', a: '2', b: '3', c: '5' }, expectedReturn: '4' },
    { id: 'ex2', label: 'n=4, (2,3,4)', inputs: { n: '4', a: '2', b: '3', c: '4' }, expectedReturn: '6' },
    { id: 'ex3', label: 'n=5, (2,11,13)', inputs: { n: '5', a: '2', b: '11', c: '13' }, expectedReturn: '10' },
  ],
  invalidMessage: '请输入正整数 n, a, b, c（1 <= n, a, b, c <= 10^6）。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func nthUglyNumber(n, a, b, c int) int {', 'entry'],
      ['    gcd := func(x, y int64) int64 {', undefined],
      ['        for y != 0 { x, y = y, x%y }', undefined],
      ['        return x', undefined],
      ['    }', undefined],
      ['    lcm := func(x, y int64) int64 { return x / gcd(x, y) * y }', undefined],
      ['    la, lb, lc := int64(a), int64(b), int64(c)', 'init', true],
      ['    lab, lac, lbc := lcm(la, lb), lcm(la, lc), lcm(lb, lc)', undefined],
      ['    labc := lcm(lab, lc)', undefined],
      ['    count := func(x int64) int64 {', undefined],
      ['        return x/la + x/lb + x/lc - x/lab - x/lac - x/lbc + x/labc', undefined],
      ['    }', undefined],
      ['    lo, hi := int64(1), min(int64(2_000_000_000), int64(n)*min(la, min(lb, lc)))', undefined],
      ['    for lo < hi {', 'loop'],
      ['        mid := lo + (hi-lo)/2', 'mid', true],
      ['        if count(mid) >= int64(n) {', undefined],
      ['            hi = mid', 'shrinkHi', true],
      ['        } else {', undefined],
      ['            lo = mid + 1', 'raiseLo', true],
      ['        }', undefined],
      ['    }', undefined],
      ['    return int(lo)', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['from math import gcd', undefined],
      ['class Solution:', undefined],
      ['    def nthUglyNumber(self, n: int, a: int, b: int, c: int) -> int:', 'entry'],
      ['        lcm = lambda x, y: x // gcd(x, y) * y', undefined],
      ['        lab, lac, lbc = lcm(a, b), lcm(a, c), lcm(b, c)', 'init', true],
      ['        labc = lcm(lab, c)', undefined],
      ['        def count(x: int) -> int:', undefined],
      ['            return x // a + x // b + x // c - x // lab - x // lac - x // lbc + x // labc', undefined],
      ['        lo, hi = 1, min(2 * 10**9, n * min(a, b, c))', undefined],
      ['        while lo < hi:', 'loop'],
      ['            mid = (lo + hi) // 2', 'mid', true],
      ['            if count(mid) >= n:', undefined],
      ['                hi = mid', 'shrinkHi', true],
      ['            else:', undefined],
      ['                lo = mid + 1', 'raiseLo', true],
      ['        return lo', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['    using ll = long long;', undefined],
      ['    static ll lcm(ll x, ll y) { return x / std::gcd(x, y) * y; }', undefined],
      ['public:', undefined],
      ['    int nthUglyNumber(int n, int a, int b, int c) {', 'entry'],
      ['        ll lab = lcm(a, b), lac = lcm(a, c), lbc = lcm(b, c);', 'init', true],
      ['        ll labc = lcm(lab, c);', undefined],
      ['        auto count = [&](ll x) {', undefined],
      ['            return x/a + x/b + x/c - x/lab - x/lac - x/lbc + x/labc;', undefined],
      ['        };', undefined],
      ['        ll lo = 1, hi = min(2000000000LL, 1LL * n * min({a, b, c}));', undefined],
      ['        while (lo < hi) {', 'loop'],
      ['            ll mid = lo + (hi - lo) / 2;', 'mid', true],
      ['            if (count(mid) >= n) hi = mid;', 'shrinkHi', true],
      ['            else lo = mid + 1;', 'raiseLo', true],
      ['        }', undefined],
      ['        return (int)lo;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public int nthUglyNumber(int n, int a, int b, int c) {', 'entry'],
      ['        long lab = lcm(a, b), lac = lcm(a, c), lbc = lcm(b, c);', 'init', true],
      ['        long labc = lcm(lab, c);', undefined],
      ['        long lo = 1, hi = Math.min(2_000_000_000L, (long) n * Math.min(a, Math.min(b, c)));', undefined],
      ['        while (lo < hi) {', 'loop'],
      ['            long mid = lo + (hi - lo) / 2;', 'mid', true],
      ['            long cnt = mid/a + mid/b + mid/c - mid/lab - mid/lac - mid/lbc + mid/labc;', undefined],
      ['            if (cnt >= n) hi = mid;', 'shrinkHi', true],
      ['            else lo = mid + 1;', 'raiseLo', true],
      ['        }', undefined],
      ['        return (int) lo;', 'ret', true],
      ['    }', undefined],
      ['    private long lcm(long x, long y) { return x / gcd(x, y) * y; }', undefined],
      ['    private long gcd(long x, long y) { return y == 0 ? x : gcd(y, x % y); }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const n = parseIntStrict(inputs.n, 1, 1_000_000);
    const a = parseIntStrict(inputs.a, 1, 1_000_000);
    const b = parseIntStrict(inputs.b, 1, 1_000_000);
    const c = parseIntStrict(inputs.c, 1, 1_000_000);
    if (n === null || a === null || b === null || c === null) return [];

    const la = BigInt(a);
    const lb = BigInt(b);
    const lc = BigInt(c);
    const lab = lcmBig(la, lb);
    const lac = lcmBig(la, lc);
    const lbc = lcmBig(lb, lc);
    const labc = lcmBig(lab, lc);
    const count = (x: bigint): bigint =>
      x / la + x / lb + x / lc - x / lab - x / lac - x / lbc + x / labc;

    const hiInit = Math.min(2_000_000_000, n * Math.min(a, b, c));

    // Pre-pass to collect visited mids for clean tile checkpoints
    const visited: number[] = [];
    {
      let lo = 1;
      let hi = hiInit;
      while (lo < hi) {
        const mid = lo + Math.floor((hi - lo) / 2);
        visited.push(mid);
        if (count(BigInt(mid)) >= BigInt(n)) hi = mid;
        else lo = mid + 1;
      }
      visited.push(lo);
    }

    const xs = buildSearchCheckpoints(1, hiInit, visited, 9);
    const cntTiles = xs.map((x) => Number(count(BigInt(x))));
    const idxOf = (val: number) => nearestIndex(xs, val);
    const steps: V2TraceFrame[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `n=${n}, a=${a}, b=${b}, c=${c}`,
        caption: `求能被 $${a}$、$${b}$ 或 $${c}$ 整除的第 $${n}$ 个丑数；上界取 $\\text{hi} = ${hiInit}$。`,
        vars: [
          { name: 'n', value: String(n), changed: true, tone: 'sky' },
          { name: 'a,b,c', value: `${a}, ${b}, ${c}` },
        ],
      },
      badges: [
        { label: 'n', value: String(n), tone: 'sky' },
        { label: '值域', value: `[1, ${hiInit}]` },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: cntTiles,
          target: n,
          left: 0,
          right: xs.length - 1,
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    let lo = 1;
    let hi = hiInit;

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '预处理 LCM',
        lineKey: 'init',
        inlay: `lab=${lab}, lac=${lac}, lbc=${lbc}, labc=${labc}`,
        caption: `预计算两两与三元最小公倍数：$\\operatorname{lcm}(a,b)=${lab}$，$\\operatorname{lcm}(a,c)=${lac}$，$\\operatorname{lcm}(b,c)=${lbc}$，$\\operatorname{lcm}(a,b,c)=${labc}$，初始化 $[\\text{lo}, \\text{hi}] = [1, ${hi}]$。`,
        vars: [
          { name: 'lab/lac/lbc', value: `${lab}/${lac}/${lbc}`, changed: true, tone: 'sky' },
          { name: 'labc', value: String(labc), changed: true, tone: 'sky' },
          { name: 'lo, hi', value: `${lo}, ${hi}` },
        ],
      },
      badges: [
        { label: 'lo', value: String(lo), tone: 'sky' },
        { label: 'hi', value: String(hi), tone: 'sky' },
        { label: '格内数值', value: 'count(x)' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: cntTiles,
          target: n,
          left: idxOf(lo),
          right: idxOf(hi),
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    let iter = 0;
    while (lo < hi) {
      iter++;
      const mid = lo + Math.floor((hi - lo) / 2);
      const cnt = Number(count(BigInt(mid)));
      const cmp: 'lt' | 'gt' | 'eq' = cnt < n ? 'lt' : cnt === n ? 'eq' : 'gt';
      const midIdx = idxOf(mid);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `第 ${iter} 次探测`,
          lineKey: 'mid',
          inlay: `x=${mid}, count(${mid})=${cnt}`,
          caption: `取中点候选 $x = ${mid}$，容斥算得 $\\text{count}(${mid}) = ${cnt}$ ${
            cnt >= n ? `\\ge ${n}$，答案必在 $[${lo}, ${mid}]$ 内。` : `< ${n}$，丑数不足 $${n}$ 个，答案必严格大于 $${mid}$。`
          }`,
          vars: [
            { name: 'lo', value: String(lo) },
            { name: 'hi', value: String(hi) },
            { name: 'mid (x)', value: String(mid), changed: true, tone: 'sky' },
            { name: 'count(mid)', value: String(cnt), changed: true, tone: cnt >= n ? 'emerald' : 'pink' },
          ],
        },
        badges: [
          { label: 'x = mid', value: String(mid), tone: 'sky' },
          { label: 'count(x)', value: String(cnt), tone: cnt >= n ? 'emerald' : 'pink' },
          { label: '目标 n', value: String(n) },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: cntTiles,
            target: n,
            left: idxOf(lo),
            right: idxOf(hi),
            mid: midIdx,
            comparison: cmp,
            foundIdx: null,
            isReturn: false,
          },
        },
      });

      if (cnt >= n) {
        hi = mid;
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: '收缩右界',
            lineKey: 'shrinkHi',
            inlay: `hi = ${hi}`,
            caption: `令 $\\text{hi} = ${hi}$（保留 $\\text{mid}$），区间收缩为 $[${lo}, ${hi}]$。`,
            vars: [
              { name: 'lo', value: String(lo) },
              { name: 'hi', value: String(hi), changed: true, tone: 'emerald' },
            ],
          },
          badges: [
            { label: 'lo', value: String(lo), tone: 'sky' },
            { label: 'hi', value: String(hi), tone: 'emerald' },
          ],
          visual: {
            engine: 'binary-search',
            props: {
              nums: cntTiles,
              target: n,
              left: idxOf(lo),
              right: idxOf(hi),
              mid: null,
              comparison: null,
              foundIdx: null,
              isReturn: false,
            },
          },
        });
      } else {
        lo = mid + 1;
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: '抬升左界',
            lineKey: 'raiseLo',
            inlay: `lo = ${lo}`,
            caption: `令 $\\text{lo} = ${lo}$，区间收缩为 $[${lo}, ${hi}]$。`,
            vars: [
              { name: 'lo', value: String(lo), changed: true, tone: 'pink' },
              { name: 'hi', value: String(hi) },
            ],
          },
          badges: [
            { label: 'lo', value: String(lo), tone: 'pink' },
            { label: 'hi', value: String(hi), tone: 'sky' },
          ],
          visual: {
            engine: 'binary-search',
            props: {
              nums: cntTiles,
              target: n,
              left: idxOf(lo),
              right: idxOf(hi),
              mid: null,
              comparison: null,
              foundIdx: null,
              isReturn: false,
            },
          },
        });
      }
    }

    const ansIdx = idxOf(lo);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${lo}`,
        caption: `二分收敛于 $\\text{lo} = \\text{hi} = ${lo}$，满足 $\\text{count}(${lo}) = ${count(BigInt(lo))}$，返回第 $${n}$ 个丑数 $${lo}$。`,
        vars: [
          { name: 'ans', value: String(lo), changed: true, tone: 'emerald' },
          { name: 'count(ans)', value: String(count(BigInt(lo))) },
        ],
        returnValue: String(lo),
      },
      badges: [
        { label: '第 n 丑数', value: String(lo), tone: 'emerald' },
        { label: 'count', value: String(count(BigInt(lo))), tone: 'emerald' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: cntTiles,
          target: n,
          left: ansIdx,
          right: ansIdx,
          mid: ansIdx,
          comparison: 'eq',
          foundIdx: ansIdx,
          isReturn: true,
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #1385 两个数组间的距离值
// ============================================================================
const spec1385: V2ProblemSpec = {
  id: 1385,
  archetype: '排序 + lower_bound 区间判空',
  triggerCue: '看到「对每个 $a \\in \\text{arr}_1$ 要求不存在 $b \\in \\text{arr}_2$ 满足 $|a - b| \\le d$」，优先想到将不等式改写为闭区间 **$b \\in [a - d, a + d]$ 判空**，排序 $\\text{arr}_2$ 后用一次 `lower_bound(a - d)` 解决。',
  summary: '只排序 $\\text{arr}_2$，对每个 $a \\in \\text{arr}_1$ 二分找首个 $\\ge a - d$ 的位置 $i$；若越界或 $s[i] > a + d$ 则闭区间 $[a - d, a + d]$ 内无点，距离值计数加一。',
  timeTex: 'O((n + m)\\log m)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '双层循环逐对计算 $|a - b|$ 的冗余在哪？',
      lead: '对每个 $a \\in \\text{arr}_1$ 遍历整个 $\\text{arr}_2$ 需要 $O(nm)$ 时间，但我们并不需要知道所有元素的具体距离，只需确认最近的邻居是否落在危险半径 $d$ 内。',
      bullets: [
        '一旦 $\\text{arr}_2$ 无序，就无法跳过明显远离 $a$ 的大部分元素。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '绝对值不等式改写：$|a - b| \\le d \\iff b \\in [a - d, a + d]$',
      lead: '把距离条件转化为一维闭区间是否存在采样点的问题。将 $\\text{arr}_2$ 升序排列后，只需在有序数组里定位落入 $[a - d, a + d]$ 的第一个候选元素。',
      bullets: [
        '首个 $\\ge a - d$ 的下标 $i = \\text{lower\\_bound}(s, a - d)$ 就是区间左端点之后的最近候选。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '单次 `lower_bound` 完成区间判空',
      lead: '若 $i = m$（全部元素小于 $a - d$）或 $s[i] > a + d$（第一个 $\\ge a - d$ 的点已越过右界），说明区间 $[a - d, a + d]$ 为空，该 $a$ 合法计入答案。',
      formula: 'i = \\text{lower\\_bound}(s,\\, a - d), \\qquad \\text{valid}(a) \\iff (i = m) \\lor (s[i] > a + d)',
      formulaCaption: '无需分别查左右邻居，一次下界二分即可同时排除左越界与右越界。',
      bullets: [
        '总复杂度 $O(m \\log m + n \\log m)$，当 $\\text{arr}_2$ 已有序时更只需 $O(n \\log m)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '先判越界再访问 `s[i]`',
      detail: '当 `lower_bound` 返回数组长度 $m$ 时说明区间为空，必须把 `i == m` 写在短路或左侧以防越界。',
    },
    {
      label: '闭区间边界含等号',
      detail: '题目禁用 $|a - b| \\le d$，因此 $s[i] = a + d$ 属于踩点不合格，必须严格满足 $s[i] > a + d$ 才计数。',
    },
    {
      label: '$d = 0$ 的退化边界',
      detail: '当 $d = 0$ 时危险区间退化为单点 $[a, a]$，公式依然正确：只有恰好存在 $s[i] = a$ 才判不合格。',
    },
  ],
  statement: {
    description: [
      '给你两个整数数组 $\\text{arr}_1$、$\\text{arr}_2$ 和一个整数 $d$，请你返回两个数组之间的**距离值**。',
      '「距离值」定义为符合以下要求的元素数目：对于元素 $\\text{arr}_1[i]$，不存在任何元素 $\\text{arr}_2[j]$ 满足 $|\\text{arr}_1[i] - \\text{arr}_2[j]| \\le d$。',
    ],
    examples: [
      { input: 'arr1 = [4,5,8], arr2 = [10,9,1,8], d = 2', output: '2', explanation: '$4$ 和 $5$ 均满足距离严格大于 $2$；$8$ 与 $\\text{arr}_2$ 中的 $8, 9, 10$ 距离 $\\le 2$。' },
      { input: 'arr1 = [1,4,2,3], arr2 = [-4,-3,6,10,20,30], d = 3', output: '2', explanation: '只有 $1$ 和 $2$ 的危险区间不踩到 $\\text{arr}_2$ 中的任何元素。' },
    ],
    constraints: ['$1 \\le \\text{arr}_1.\\text{length}, \\text{arr}_2.\\text{length} \\le 500$', '$-10^3 \\le \\text{arr}_1[i], \\text{arr}_2[j] \\le 10^3$', '$0 \\le d \\le 100$'],
  },
  engine: 'binary-search',
  inputFields: [
    { key: 'arr1', label: 'arr1 =', widthClass: 'w-32', placeholder: '4, 5, 8' },
    { key: 'arr2', label: 'arr2 =', widthClass: 'w-36', placeholder: '10, 9, 1, 8' },
    { key: 'd', label: 'd =', widthClass: 'w-14', placeholder: '2' },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (d=2)', inputs: { arr1: '4, 5, 8', arr2: '10, 9, 1, 8', d: '2' }, expectedReturn: '2' },
    { id: 'ex2', label: '示例 2 (d=3)', inputs: { arr1: '1, 4, 2, 3', arr2: '-4, -3, 6, 10, 20, 30', d: '3' }, expectedReturn: '2' },
    { id: 'ex3', label: '示例 3 (d=6)', inputs: { arr1: '2, 1, 100, 3', arr2: '-5, -2, 10, -3, 7', d: '6' }, expectedReturn: '1' },
  ],
  invalidMessage: '请输入合法整数数组 arr1（1..8 项）、arr2（1..10 项）与非负整数 d。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func findTheDistanceValue(arr1, arr2 []int, d int) int {', 'entry'],
      ['    s := append([]int(nil), arr2...)', 'sort', true],
      ['    sort.Ints(s)', undefined],
      ['    m, cnt := len(s), 0', undefined],
      ['    for _, a := range arr1 {', 'outer', true],
      ['        lo, hi := 0, m', undefined],
      ['        for lo < hi {', undefined],
      ['            mid := lo + (hi-lo)/2', 'mid', true],
      ['            if s[mid] < a-d { lo = mid + 1 } else { hi = mid }', undefined],
      ['        }', undefined],
      ['        if lo == m || s[lo] > a+d {', 'check', true],
      ['            cnt++', undefined],
      ['        }', undefined],
      ['    }', undefined],
      ['    return cnt', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['from bisect import bisect_left', undefined],
      ['class Solution:', undefined],
      ['    def findTheDistanceValue(self, arr1: List[int], arr2: List[int], d: int) -> int:', 'entry'],
      ['        s = sorted(arr2)', 'sort', true],
      ['        m, cnt = len(s), 0', undefined],
      ['        for a in arr1:', 'outer', true],
      ['            i = bisect_left(s, a - d)', 'mid', true],
      ['            if i == m or s[i] > a + d:', 'check', true],
      ['                cnt += 1', undefined],
      ['        return cnt', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    int findTheDistanceValue(vector<int>& arr1, vector<int>& arr2, int d) {', 'entry'],
      ['        sort(arr2.begin(), arr2.end());', 'sort', true],
      ['        int cnt = 0;', undefined],
      ['        for (int a : arr1) {', 'outer', true],
      ['            auto it = lower_bound(arr2.begin(), arr2.end(), a - d);', 'mid', true],
      ['            if (it == arr2.end() || *it > a + d) cnt++;', 'check', true],
      ['        }', undefined],
      ['        return cnt;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public int findTheDistanceValue(int[] arr1, int[] arr2, int d) {', 'entry'],
      ['        int[] s = arr2.clone(); Arrays.sort(s);', 'sort', true],
      ['        int cnt = 0;', undefined],
      ['        for (int a : arr1) {', 'outer', true],
      ['            int lo = 0, hi = s.length;', undefined],
      ['            while (lo < hi) {', undefined],
      ['                int mid = lo + (hi - lo) / 2;', 'mid', true],
      ['                if (s[mid] < a - d) lo = mid + 1; else hi = mid;', undefined],
      ['            }', undefined],
      ['            if (lo == s.length || s[lo] > a + d) cnt++;', 'check', true],
      ['        }', undefined],
      ['        return cnt;', 'ret', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const arr1 = parseIntList(inputs.arr1, 1, 8, -1000, 1000);
    const arr2 = parseIntList(inputs.arr2, 1, 10, -1000, 1000);
    const d = parseIntStrict(inputs.d, 0, 100);
    if (!arr1 || !arr2 || d === null) return [];

    const s = [...arr2].sort((x, y) => x - y);
    const m = s.length;
    const steps: V2TraceFrame[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `|arr1|=${arr1.length}, |arr2|=${m}, d=${d}`,
        caption: `传入 $\\text{arr}_1 = [${arr1.join(', ')}]$、$\\text{arr}_2 = [${arr2.join(', ')}]$ 与距离阈值 $d = ${d}$。`,
        vars: [
          { name: 'arr1', value: `[${arr1.join(', ')}]` },
          { name: 'd', value: String(d), changed: true, tone: 'sky' },
        ],
      },
      badges: [
        { label: 'd', value: String(d), tone: 'sky' },
        { label: 'cnt', value: '0' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: arr2,
          target: arr1[0] - d,
          left: 0,
          right: m - 1,
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '排序 arr2',
        lineKey: 'sort',
        inlay: `s = [${s.join(', ')}]`,
        caption: `将 $\\text{arr}_2$ 升序排列得 $s = [${s.join(', ')}]$，准备对每个 $a \\in \\text{arr}_1$ 查询区间 $[a - ${d}, a + ${d}]$ 是否为空。`,
        vars: [
          { name: 's', value: `[${s.join(', ')}]`, changed: true, tone: 'sky' },
          { name: 'cnt', value: '0' },
        ],
      },
      badges: [
        { label: '已排序', value: `m = ${m}`, tone: 'sky' },
        { label: 'cnt', value: '0' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: s,
          target: arr1[0] - d,
          left: 0,
          right: m - 1,
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    let cnt = 0;
    let lastValidIdx: number | null = null;
    for (let idx = 0; idx < arr1.length; idx++) {
      const a = arr1[idx];
      const lowBound = a - d;
      const highBound = a + d;

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `检查 a=${a}`,
          lineKey: 'outer',
          inlay: `区间 [${lowBound}, ${highBound}]`,
          caption: `考察 $\\text{arr}_1[${idx}] = ${a}$，需判断 $s$ 中是否存在元素落在禁区 $[${lowBound}, ${highBound}]$。`,
          vars: [
            { name: 'a', value: String(a), changed: true, tone: 'sky' },
            { name: '[a-d, a+d]', value: `[${lowBound}, ${highBound}]`, changed: true, tone: 'sky' },
            { name: 'cnt', value: String(cnt) },
          ],
        },
        badges: [
          { label: 'a', value: String(a), tone: 'sky' },
          { label: '禁区', value: `[${lowBound}, ${highBound}]` },
          { label: 'cnt', value: String(cnt), tone: 'emerald' },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: s,
            target: lowBound,
            left: 0,
            right: m - 1,
            mid: null,
            comparison: null,
            foundIdx: null,
            isReturn: false,
          },
        },
      });

      let lo = 0;
      let hi = m;
      while (lo < hi) {
        const mid = lo + Math.floor((hi - lo) / 2);
        const cmp: 'lt' | 'gt' | 'eq' = s[mid] < lowBound ? 'lt' : s[mid] === lowBound ? 'eq' : 'gt';
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: '二分下界',
            lineKey: 'mid',
            inlay: `mid=${mid}, s[${mid}]=${s[mid]} vs ${lowBound}`,
            caption: `在 $[${lo}, ${hi - 1}]$ 内取中点 $\\text{mid} = ${mid}$，$s[${mid}] = ${s[mid]}$ ${
              s[mid] < lowBound ? `< ${lowBound}$，左半部分全部过小，令 $\\text{lo} = ${mid + 1}$。` : `\\ge ${lowBound}$，保留 $\\text{mid}$，令 $\\text{hi} = ${mid}$。`
            }`,
            vars: [
              { name: 'lo, hi', value: `${lo}, ${hi}` },
              { name: 'mid', value: String(mid), changed: true, tone: 'sky' },
              { name: `s[${mid}]`, value: String(s[mid]), changed: true, tone: 'sky' },
            ],
          },
          badges: [
            { label: 'a', value: String(a), tone: 'sky' },
            { label: 'target', value: `${lowBound}` },
            { label: 'cnt', value: String(cnt), tone: 'emerald' },
          ],
          visual: {
            engine: 'binary-search',
            props: {
              nums: s,
              target: lowBound,
              left: lo,
              right: Math.min(m - 1, hi - 1),
              mid,
              comparison: cmp,
              foundIdx: null,
              isReturn: false,
            },
          },
        });
        if (s[mid] < lowBound) lo = mid + 1;
        else hi = mid;
      }

      const ok = lo === m || s[lo] > highBound;
      if (ok) {
        cnt++;
        lastValidIdx = lo < m ? lo : m - 1;
      }
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: ok ? '安全计数 +1' : '踩点淘汰',
          lineKey: 'check',
          inlay: ok ? `ok -> cnt=${cnt}` : `s[${lo}]=${s[lo]} <= ${highBound}`,
          caption: ok
            ? `下界落点 $i = ${lo}${lo === m ? ' = m$（全部元素小于左界）' : `$ 且 $s[${lo}] = ${s[lo]} > ${highBound}$`}，禁区为空，$a = ${a}$ 合格，计数 $\\text{cnt} = ${cnt}$。`
            : `下界落点 $s[${lo}] = ${s[lo]} \\in [${lowBound}, ${highBound}]$，距离 $\\le ${d}$，$a = ${a}$ 不合格。`,
          vars: [
            { name: 'lo', value: String(lo), tone: ok ? 'emerald' : 'pink' },
            { name: 's[lo]', value: lo < m ? String(s[lo]) : '越界(m)', tone: ok ? 'emerald' : 'pink' },
            { name: 'cnt', value: String(cnt), changed: ok, tone: ok ? 'emerald' : 'neutral' },
          ],
        },
        badges: [
          { label: 'a', value: String(a) },
          { label: '判定', value: ok ? '合格 (+1)' : '踩点', tone: ok ? 'emerald' : 'pink' },
          { label: 'cnt', value: String(cnt), tone: 'emerald' },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: s,
            target: lowBound,
            left: lo < m ? lo : m - 1,
            right: lo < m ? lo : m - 1,
            mid: lo < m ? lo : null,
            comparison: lo < m ? (s[lo] === lowBound ? 'eq' : 'gt') : null,
            foundIdx: ok && lo < m ? lo : null,
            isReturn: false,
          },
        },
      });
    }

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${cnt}`,
        caption: `全部 $${arr1.length}$ 个元素检测完毕，返回距离值 $${cnt}$。`,
        vars: [{ name: 'cnt', value: String(cnt), changed: true, tone: 'emerald' }],
        returnValue: String(cnt),
      },
      badges: [{ label: '距离值', value: String(cnt), tone: 'emerald' }],
      visual: {
        engine: 'binary-search',
        props: {
          nums: s,
          target: d,
          left: 0,
          right: m - 1,
          mid: lastValidIdx,
          comparison: null,
          foundIdx: lastValidIdx ?? 0,
          isReturn: true,
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #2089 找出数组排序后的目标下标
// ============================================================================
const spec2089: V2ProblemSpec = {
  id: 2089,
  archetype: '排序 + 左右边界二分',
  triggerCue: '看到「数组非递减排序后返回所有等于 $\\text{target}$ 的下标列表」，优先想到排序后相等元素必成连续段，用 **`lower_bound` 与 `upper_bound` 圈定 $[\\text{lo}, \\text{hi})$**（或直接一次扫描统计小于与等于的个数）。',
  summary: '排序后相等元素形成连续区间 $[\\text{lo}, \\text{hi}-1]$：先二分求首个 $\\ge \\text{target}$ 的下标 $\\text{lo}$，再二分求首个 $> \\text{target}$ 的下标 $\\text{hi}$，直接输出连续区间。',
  timeTex: 'O(n \\log n)',
  spaceTex: 'O(\\log n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '排序后线性扫描每个元素有什么可优化之处？',
      lead: '排序后直接遍历整个数组收集 `nums[i] == target` 需要额外的 $O(n)$ 扫描；如果只看有序后的查找阶段，还能更快定位目标段。',
      bullets: [
        '有序数组中所有等于 $\\text{target}$ 的元素必然紧挨在一起，中间不会夹杂其他数值。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '把「逐个比对」收束为「找左右边界」',
      lead: '目标下标列表一定是连续整数段 $[\\text{lo}, \\text{hi}-1]$。只要在有序数组上通过两次二分分别定位起点 $\\text{lo}$ 与终点后继 $\\text{hi}$，查找代价即从 $O(n)$ 降为 $O(\\log n)$。',
      bullets: [
        '提示：若不要求真实排好数组，甚至可一步统计 `less` 与 `cnt` 在 $O(n)$ 内直接构造 $[\\text{less}, \\text{less}+\\text{cnt}-1]$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '左闭右开不变量统一定位 `lower_bound` 与 `upper_bound`',
      lead: '统一维护搜索区间 $[l, r)$：找下界时满足 `nums[mid] < target` 才右移 `l = mid + 1`，找上界时将 `<` 换成 `<=` 即可复用同一套无死循环模板。',
      formula: '\\text{lo} = \\min\\{i : \\text{nums}[i] \\ge t\\}, \\qquad \\text{hi} = \\min\\{i : \\text{nums}[i] > t\\}, \\qquad \\text{ans} = [\\text{lo},\\, \\text{hi} - 1]',
      formulaCaption: '当 $\\text{target}$ 不存在时自动满足 $\\text{lo} = \\text{hi}$，返回空列表 `[]`，无需额外特判。',
      bullets: [
        '排序 $O(n \\log n)$ + 两次边界二分 $O(\\log n)$，代码直观且直接对应力扣 34 题双边界套路。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '上界初始化为 `n` 而非 `n - 1`',
      detail: '左闭右开 `[0, n)` 才能表达「所有元素都小于目标值」时的插入点 $n$，否则会漏掉末尾元素。',
    },
    {
      label: '区分 `<` 与 `<=` 的语义差异',
      detail: '`nums[mid] < target` 停在首个 $\\ge \\text{target}$ 处（`lo`）；`nums[mid] <= target` 停在首个 $> \\text{target}$ 处（`hi`）。',
    },
    {
      label: '目标不存在时避免越界读取',
      detail: '区间 `[lo, hi)` 在 $\\text{lo} = \\text{hi}$ 时天然为空循环，切勿在未判空前访问 `nums[lo]`。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $0$ 开始的整数数组 $\\text{nums}$ 以及一个目标元素 $\\text{target}$。',
      '将 $\\text{nums}$ 按**非递减**顺序排序后，返回由所有满足 $\\text{nums}[i] = \\text{target}$ 的下标组成的递增列表；若不存在则返回空列表。',
    ],
    examples: [
      { input: 'nums = [1,2,5,2,3], target = 2', output: '[1, 2]', explanation: '排序后为 $[1,2,2,3,5]$，值 $2$ 占据下标 $1$ 和 $2$。' },
      { input: 'nums = [1,2,5,2,3], target = 3', output: '[3]', explanation: '排序后下标 $3$ 为 $3$。' },
      { input: 'nums = [1,2,5,2,3], target = 4', output: '[]', explanation: '数组中不含 $4$，返回空列表。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 100$', '$1 \\le \\text{nums}[i], \\text{target} \\le 100$'],
  },
  engine: 'binary-search',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-40', placeholder: '1, 2, 5, 2, 3' },
    { key: 'target', label: 'target =', widthClass: 'w-16', placeholder: '2' },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,5,2,3], t=2', inputs: { nums: '1, 2, 5, 2, 3', target: '2' }, expectedReturn: '[1, 2]' },
    { id: 'ex2', label: '[1,2,5,2,3], t=3', inputs: { nums: '1, 2, 5, 2, 3', target: '3' }, expectedReturn: '[3]' },
    { id: 'edge', label: '[1,2,5,2,3], t=4', inputs: { nums: '1, 2, 5, 2, 3', target: '4' }, expectedReturn: '[]' },
  ],
  invalidMessage: '请输入 1..10 个整数的 nums 与整数 target（1..100）。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func targetIndices(nums []int, target int) []int {', 'entry'],
      ['    sort.Ints(nums)', 'sort', true],
      ['    lo := sort.SearchInts(nums, target)', 'lower', true],
      ['    hi := sort.SearchInts(nums, target+1)', 'upper', true],
      ['    ans := make([]int, 0, hi-lo)', 'collect'],
      ['    for i := lo; i < hi; i++ {', undefined],
      ['        ans = append(ans, i)', undefined],
      ['    }', undefined],
      ['    return ans', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['from bisect import bisect_left, bisect_right', undefined],
      ['class Solution:', undefined],
      ['    def targetIndices(self, nums: List[int], target: int) -> List[int]:', 'entry'],
      ['        nums.sort()', 'sort', true],
      ['        lo = bisect_left(nums, target)', 'lower', true],
      ['        hi = bisect_right(nums, target)', 'upper', true],
      ['        ans = list(range(lo, hi))', 'collect'],
      ['        return ans', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    vector<int> targetIndices(vector<int>& nums, int target) {', 'entry'],
      ['        sort(nums.begin(), nums.end());', 'sort', true],
      ['        int lo = lower_bound(nums.begin(), nums.end(), target) - nums.begin();', 'lower', true],
      ['        int hi = upper_bound(nums.begin(), nums.end(), target) - nums.begin();', 'upper', true],
      ['        vector<int> ans;', 'collect'],
      ['        for (int i = lo; i < hi; ++i) ans.push_back(i);', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public List<Integer> targetIndices(int[] nums, int target) {', 'entry'],
      ['        Arrays.sort(nums);', 'sort', true],
      ['        int lo = lowerBound(nums, target);', 'lower', true],
      ['        int hi = lowerBound(nums, target + 1);', 'upper', true],
      ['        List<Integer> ans = new ArrayList<>();', 'collect'],
      ['        for (int i = lo; i < hi; i++) ans.add(i);', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['    private int lowerBound(int[] a, int t) {', undefined],
      ['        int l = 0, r = a.length;', undefined],
      ['        while (l < r) { int m = l + (r - l) / 2; if (a[m] < t) l = m + 1; else r = m; }', undefined],
      ['        return l;', undefined],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const rawNums = parseIntList(inputs.nums, 1, 10, 1, 100);
    const target = parseIntStrict(inputs.target, 1, 100);
    if (!rawNums || target === null) return [];

    const n = rawNums.length;
    const s = [...rawNums].sort((a, b) => a - b);
    const steps: V2TraceFrame[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `nums=[${rawNums.join(',')}], target=${target}`,
        caption: `传入无序数组 $[${rawNums.join(', ')}]$ 与目标值 $${target}$，准备排序后用双边界二分定位连续区间。`,
        vars: [
          { name: 'nums', value: `[${rawNums.join(', ')}]` },
          { name: 'target', value: String(target), changed: true, tone: 'sky' },
        ],
      },
      badges: [{ label: 'target', value: String(target), tone: 'sky' }],
      visual: {
        engine: 'binary-search',
        props: {
          nums: rawNums,
          target,
          left: 0,
          right: n - 1,
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '升序排序',
        lineKey: 'sort',
        inlay: `sorted = [${s.join(', ')}]`,
        caption: `排序后数组变为 $[${s.join(', ')}]$，所有等于 $${target}$ 的元素已聚集为连续段。`,
        vars: [
          { name: 'nums', value: `[${s.join(', ')}]`, changed: true, tone: 'sky' },
          { name: 'target', value: String(target) },
        ],
      },
      badges: [
        { label: 'target', value: String(target), tone: 'sky' },
        { label: '阶段', value: '找左界 lo' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: s,
          target,
          left: 0,
          right: n - 1,
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    // Phase 1: lowerBound(target)
    let l1 = 0;
    let r1 = n;
    while (l1 < r1) {
      const m = l1 + Math.floor((r1 - l1) / 2);
      const cmp: 'lt' | 'gt' | 'eq' = s[m] < target ? 'lt' : s[m] === target ? 'eq' : 'gt';
      steps.push({
        debug: {
          stage: 'PHASE1',
          stageLabel: '二分左界 lo',
          lineKey: 'lower',
          inlay: `mid=${m}, s[${m}]=${s[m]}`,
          caption: `找首个 $\\ge ${target}$ 的下标：$\\text{mid} = ${m}$，$s[${m}] = ${s[m]}$ ${
            s[m] < target ? `< ${target}$，排除左半，令 $l = ${m + 1}$。` : `\\ge ${target}$，收缩右界 $r = ${m}$。`
          }`,
          vars: [
            { name: '[l, r)', value: `[${l1}, ${r1})` },
            { name: 'mid', value: String(m), changed: true, tone: 'sky' },
            { name: `s[${m}]`, value: String(s[m]), changed: true, tone: cmp === 'eq' ? 'emerald' : 'sky' },
          ],
        },
        badges: [
          { label: '阶段', value: 'lower_bound', tone: 'sky' },
          { label: '区间', value: `[${l1}, ${r1})` },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: s,
            target,
            left: l1,
            right: Math.min(n - 1, r1 - 1),
            mid: m,
            comparison: cmp,
            foundIdx: null,
            isReturn: false,
          },
        },
      });
      if (s[m] < target) l1 = m + 1;
      else r1 = m;
    }
    const lo = l1;

    // Phase 2: upperBound(target) = lowerBound(target + 1)
    let l2 = lo;
    let r2 = n;
    while (l2 < r2) {
      const m = l2 + Math.floor((r2 - l2) / 2);
      const cmp: 'lt' | 'gt' | 'eq' = s[m] <= target ? (s[m] === target ? 'eq' : 'lt') : 'gt';
      steps.push({
        debug: {
          stage: 'PHASE2',
          stageLabel: '二分右界 hi',
          lineKey: 'upper',
          inlay: `mid=${m}, s[${m}]=${s[m]}`,
          caption: `找首个 $> ${target}$ 的下标：$\\text{mid} = ${m}$，$s[${m}] = ${s[m]}$ ${
            s[m] <= target ? `\\le ${target}$，右移 $l = ${m + 1}$。` : `> ${target}$，收缩右界 $r = ${m}$。`
          }`,
          vars: [
            { name: 'lo', value: String(lo), tone: 'emerald' },
            { name: '[l, r)', value: `[${l2}, ${r2})` },
            { name: 'mid', value: String(m), changed: true, tone: 'sky' },
          ],
        },
        badges: [
          { label: 'lo', value: String(lo), tone: 'emerald' },
          { label: '阶段', value: 'upper_bound', tone: 'sky' },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: s,
            target,
            left: l2,
            right: Math.min(n - 1, r2 - 1),
            mid: m,
            comparison: cmp,
            foundIdx: null,
            isReturn: false,
          },
        },
      });
      if (s[m] <= target) l2 = m + 1;
      else r2 = m;
    }
    const hi = l2;

    const ans: number[] = [];
    for (let i = lo; i < hi; i++) ans.push(i);
    const ansStr = formatIntArray(ans);

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${ansStr}`,
        caption:
          ans.length > 0
            ? `定位到连续下标段 $[${lo}, ${hi - 1}]$，共 $${ans.length}$ 个目标下标，返回 $${ansStr}$。`
            : `左右边界重合（$\\text{lo} = \\text{hi} = ${lo}$），数组中不含 $${target}$，返回空列表 $[]$。`,
        vars: [
          { name: 'lo', value: String(lo) },
          { name: 'hi', value: String(hi) },
          { name: 'ans', value: ansStr, changed: true, tone: ans.length > 0 ? 'emerald' : 'pink' },
        ],
        returnValue: ansStr,
      },
      badges: [
        { label: '区间', value: `[${lo}, ${hi})` },
        { label: 'ans', value: ansStr, tone: ans.length > 0 ? 'emerald' : 'pink' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: s,
          target,
          left: ans.length > 0 ? lo : 1,
          right: ans.length > 0 ? hi - 1 : 0,
          mid: ans.length > 0 ? lo : null,
          comparison: ans.length > 0 ? 'eq' : null,
          foundIdx: ans.length > 0 ? lo : null,
          isReturn: ans.length > 0,
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #2333 最小差值平方和
// ============================================================================
const spec2333: V2ProblemSpec = {
  id: 2333,
  archetype: '二分最终上限 + 余量贪心摊派',
  triggerCue: '看到「两数组各可 $\\pm 1$ 至多 $k_1, k_2$ 次（高达 $10^9$），求最小差值平方和」，优先想到**合并预算 $k = k_1 + k_2$ + 削峰凸优化**：二分最终差值上限 $L$ 并把余量逐一再降 $1$。',
  summary: '构造绝对差数组 $a_i = |\\text{nums}_1[i] - \\text{nums}_2[i]|$ 与总预算 $k = k_1 + k_2$，二分最小可行上限 $L$ 使 $\\sum \\max(a_i - L, 0) \\le k$，再将余量 $\\text{rem}$ 摊派给停在 $L$ 上的元素。',
  timeTex: 'O(n \\log C)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '用大根堆每次把最大差值减 $1$ 为什么会超时？',
      lead: '把高度 $m$ 削 $1$ 可令平方和减少 $2m - 1$，因此每次削当前最大差值确实最优；但预算 $k = k_1 + k_2$ 高达 $2 \\times 10^9$，逐次弹堆 $O(k \\log n)$ 必然超时。',
      bullets: [
        '修改 $\\text{nums}_1[i]$ 与修改 $\\text{nums}_2[i]$ 对差值 $|d_i|$ 完全对称，两笔预算直接合并为 $k = k_1 + k_2$。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '把「逐次削峰」转化为「二分最终平顶水位 $L$」',
      lead: '最终形态必然是把所有超过水位 $L$ 的差值统统压平到 $L$（以及余量再将部分 $L$ 压到 $L - 1$）。记 $\\text{needed}(L) = \\sum \\max(a_i - L, 0)$，它随 $L$ 单调递减。',
      bullets: [
        '差值上界 $C = \\max a_i \\le 10^5$，在 $[0, C]$ 上只需 $\\approx 17$ 轮二分即可锁死最小可行水位 $L$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '锁定水位 $L$ 后，用剩余名额再削去 $\\min(\\text{rem}, \\text{cnt})$ 个台阶',
      lead: '若 $L = 0$ 则全部差值清零返回 $0$；否则剩余预算 $\\text{rem} = k - \\text{needed}(L)$ 还能将 $\\text{take} = \\min(\\text{rem}, \\text{cnt})$ 个位于 $L$ 的差值降为 $L - 1$，每个再省 $2L - 1$。',
      formula: '\\text{needed}(L) = \\sum_{i=0}^{n-1} \\max(a_i - L, 0) \\le k, \\qquad \\text{ans} = \\sum_{i=0}^{n-1} \\min(a_i, L)^2 - \\min(\\text{rem}, \\text{cnt}) \\cdot (2L - 1)',
      formulaCaption: '严格凸函数的最优资源分配：先削到统一平顶 $L$，再把零头均匀多压一层。',
      bullets: [
        '全程 64 位整数计算，彻底规避 $k_1 + k_2 \\le 2 \\times 10^9$ 与平方和 $\\le 10^{15}$ 溢出。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '漏掉余量摊派步骤',
      detail: '只压到水位 $L$ 会残留 $\\text{rem} = k - \\text{needed}(L)$ 次未用操作，漏摊会算出偏大答案（如示例 2 错算为 $57$ 而非 $43$）。',
    },
    {
      label: '必须特判 $L = 0$',
      detail: '当预算足以把全部差值清零时 $L = 0$，若直接套用 $(L - 1)^2$ 会错误算出 $1$，应直接返回 $0$。',
    },
    {
      label: '64 位整数防溢出',
      detail: '$k_1 + k_2$ 可达 $2 \\times 10^9$ 且答案可达 $10^{15}$，必须用 `int64` / `long` 存储总预算与平方和。',
    },
  ],
  statement: {
    description: [
      '给你两个长度为 $n$ 的整数数组 $\\text{nums}_1$ 和 $\\text{nums}_2$，以及两个非负整数 $k_1, k_2$。',
      '你可以将 $\\text{nums}_1$ 中任意元素 $+1$ 或 $-1$ 至多 $k_1$ 次，将 $\\text{nums}_2$ 中任意元素 $+1$ 或 $-1$ 至多 $k_2$ 次。返回修改后的最小差值平方和 $\\sum (\\text{nums}_1[i] - \\text{nums}_2[i])^2$。',
    ],
    examples: [
      { input: 'nums1 = [1,2,3,4], nums2 = [2,10,20,19], k1 = 0, k2 = 0', output: '579', explanation: '无法修改，直接求差值平方和 $1^2 + 8^2 + 17^2 + 15^2 = 579$。' },
      { input: 'nums1 = [1,4,10,12], nums2 = [5,8,6,9], k1 = 1, k2 = 1', output: '43', explanation: '差值为 $[4,4,4,3]$，总预算 $k=2$ 将两个 $4$ 降为 $3$，得 $3^2 + 4^2 + 3^2 + 3^2 = 43$。' },
    ],
    constraints: ['$1 \\le n \\le 10^5$', '$0 \\le \\text{nums}_1[i], \\text{nums}_2[i] \\le 10^5$', '$0 \\le k_1, k_2 \\le 10^9$'],
  },
  engine: 'binary-search',
  inputFields: [
    { key: 'nums1', label: 'nums1 =', widthClass: 'w-32', placeholder: '1, 4, 10, 12' },
    { key: 'nums2', label: 'nums2 =', widthClass: 'w-32', placeholder: '5, 8, 6, 9' },
    { key: 'k1', label: 'k1 =', widthClass: 'w-14', placeholder: '1' },
    { key: 'k2', label: 'k2 =', widthClass: 'w-14', placeholder: '1' },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (k=0)', inputs: { nums1: '1, 2, 3, 4', nums2: '2, 10, 20, 19', k1: '0', k2: '0' }, expectedReturn: '579' },
    { id: 'ex2', label: '示例 2 (k=2)', inputs: { nums1: '1, 4, 10, 12', nums2: '5, 8, 6, 9', k1: '1', k2: '1' }, expectedReturn: '43' },
    { id: 'edge', label: '清零边界', inputs: { nums1: '2, 5, 7', nums2: '1, 3, 4', k1: '3', k2: '5' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入等长数组 nums1/nums2（1..8 项）与非负整数 k1, k2。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func minSumSquareDiff(nums1, nums2 []int, k1, k2 int) int64 {', 'entry'],
      ['    a := make([]int64, len(nums1))', 'init', true],
      ['    var hi int64', undefined],
      ['    for i := range nums1 {', undefined],
      ['        d := int64(nums1[i] - nums2[i]); if d < 0 { d = -d }', undefined],
      ['        a[i] = d; if d > hi { hi = d }', undefined],
      ['    }', undefined],
      ['    k := int64(k1) + int64(k2)', undefined],
      ['    needed := func(lim int64) int64 {', undefined],
      ['        var s int64; for _, x := range a { if x > lim { s += x - lim } }; return s', undefined],
      ['    }', undefined],
      ['    lo := int64(0)', undefined],
      ['    for lo < hi {', 'loop'],
      ['        mid := (lo + hi) / 2', 'mid', true],
      ['        if needed(mid) <= k { hi = mid } else { lo = mid + 1 }', 'step', true],
      ['    }', undefined],
      ['    if lo == 0 { return 0 }', 'zero', true],
      ['    rem, cnt, ans := k-needed(lo), int64(0), int64(0)', 'rem', true],
      ['    for _, x := range a {', undefined],
      ['        v := min(x, lo); ans += v * v; if x >= lo { cnt++ }', undefined],
      ['    }', undefined],
      ['    return ans - min(rem, cnt)*(2*lo-1)', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def minSumSquareDiff(self, nums1: List[int], nums2: List[int], k1: int, k2: int) -> int:', 'entry'],
      ['        a = [abs(x - y) for x, y in zip(nums1, nums2)]', 'init', true],
      ['        k = k1 + k2', undefined],
      ['        needed = lambda lim: sum(x - lim for x in a if x > lim)', undefined],
      ['        lo, hi = 0, max(a)', undefined],
      ['        while lo < hi:', 'loop'],
      ['            mid = (lo + hi) // 2', 'mid', true],
      ['            if needed(mid) <= k: hi = mid', 'step', true],
      ['            else: lo = mid + 1', undefined],
      ['        if lo == 0: return 0', 'zero', true],
      ['        rem = k - needed(lo)', 'rem', true],
      ['        cnt = sum(1 for x in a if x >= lo)', undefined],
      ['        ans = sum(min(x, lo) ** 2 for x in a)', undefined],
      ['        return ans - min(rem, cnt) * (2 * lo - 1)', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    long long minSumSquareDiff(vector<int>& nums1, vector<int>& nums2, int k1, int k2) {', 'entry'],
      ['        int n = nums1.size(); vector<long long> a(n); long long hi = 0;', 'init', true],
      ['        for (int i = 0; i < n; i++) { a[i] = llabs((long long)nums1[i] - nums2[i]); hi = max(hi, a[i]); }', undefined],
      ['        long long k = (long long)k1 + k2, lo = 0;', undefined],
      ['        auto needed = [&](long long lim) { long long s = 0; for (long long x : a) if (x > lim) s += x - lim; return s; };', undefined],
      ['        while (lo < hi) {', 'loop'],
      ['            long long mid = (lo + hi) / 2;', 'mid', true],
      ['            if (needed(mid) <= k) hi = mid; else lo = mid + 1;', 'step', true],
      ['        }', undefined],
      ['        if (lo == 0) return 0;', 'zero', true],
      ['        long long rem = k - needed(lo), cnt = 0, ans = 0;', 'rem', true],
      ['        for (long long x : a) { long long v = min(x, lo); ans += v * v; if (x >= lo) cnt++; }', undefined],
      ['        return ans - min(rem, cnt) * (2 * lo - 1);', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public long minSumSquareDiff(int[] nums1, int[] nums2, int k1, int k2) {', 'entry'],
      ['        int n = nums1.length; long[] a = new long[n]; long hi = 0;', 'init', true],
      ['        for (int i = 0; i < n; i++) { a[i] = Math.abs((long) nums1[i] - nums2[i]); hi = Math.max(hi, a[i]); }', undefined],
      ['        long k = (long) k1 + k2, lo = 0;', undefined],
      ['        while (lo < hi) {', 'loop'],
      ['            long mid = (lo + hi) >>> 1;', 'mid', true],
      ['            if (needed(a, mid) <= k) hi = mid; else lo = mid + 1;', 'step', true],
      ['        }', undefined],
      ['        if (lo == 0) return 0;', 'zero', true],
      ['        long rem = k - needed(a, lo), cnt = 0, ans = 0;', 'rem', true],
      ['        for (long x : a) { long v = Math.min(x, lo); ans += v * v; if (x >= lo) cnt++; }', undefined],
      ['        return ans - Math.min(rem, cnt) * (2 * lo - 1);', 'ret', true],
      ['    }', undefined],
      ['    private long needed(long[] a, long lim) { long s = 0; for (long x : a) if (x > lim) s += x - lim; return s; }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const nums1 = parseIntList(inputs.nums1, 1, 8, 0, 100000);
    const nums2 = parseIntList(inputs.nums2, 1, 8, 0, 100000);
    const k1 = parseIntStrict(inputs.k1, 0, 1_000_000_000);
    const k2 = parseIntStrict(inputs.k2, 0, 1_000_000_000);
    if (!nums1 || !nums2 || nums1.length !== nums2.length || k1 === null || k2 === null) return [];

    const a = nums1.map((x, i) => Math.abs(x - nums2[i]));
    const k = k1 + k2;
    const maxA = Math.max(...a);
    const needed = (lim: number) => a.reduce((acc, x) => acc + (x > lim ? x - lim : 0), 0);

    // Pre-pass to collect candidate limits
    const visited: number[] = [];
    {
      let lo = 0;
      let hi = maxA;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        visited.push(mid);
        if (needed(mid) <= k) hi = mid;
        else lo = mid + 1;
      }
      visited.push(lo);
    }

    const lims = buildSearchCheckpoints(0, maxA, visited, 9);
    const needTiles = lims.map((L) => needed(L));
    const idxOf = (L: number) => nearestIndex(lims, L);
    const steps: V2TraceFrame[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `n=${a.length}, k1=${k1}, k2=${k2}`,
        caption: `传入两数组与操作预算 $k_1 = ${k1}, k_2 = ${k2}$，合并总预算 $k = ${k}$。`,
        vars: [
          { name: 'k = k1+k2', value: String(k), changed: true, tone: 'sky' },
          { name: 'n', value: String(a.length) },
        ],
      },
      badges: [
        { label: '预算 k', value: String(k), tone: 'sky' },
        { label: 'max(|d|)', value: String(maxA) },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: needTiles,
          target: k,
          left: 0,
          right: lims.length - 1,
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '构造差值',
        lineKey: 'init',
        inlay: `a = [${a.join(', ')}]`,
        caption: `计算绝对差值数组 $a = [${a.join(', ')}]$，在水位 $[0, ${maxA}]$ 上二分最小可行上限 $L$（格内显示 $\\text{needed}(L)$，随 $L$ 单调递减）。`,
        vars: [
          { name: 'a', value: `[${a.join(', ')}]`, changed: true, tone: 'sky' },
          { name: 'lo, hi', value: `0, ${maxA}` },
        ],
      },
      badges: [
        { label: '水位区间', value: `[0, ${maxA}]`, tone: 'sky' },
        { label: '格内值', value: 'needed(L)' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: needTiles,
          target: k,
          left: idxOf(0),
          right: idxOf(maxA),
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    let lo = 0;
    let hi = maxA;
    let round = 0;
    while (lo < hi) {
      round++;
      const mid = Math.floor((lo + hi) / 2);
      const req = needed(mid);
      const cmp: 'lt' | 'gt' | 'eq' = req < k ? 'lt' : req === k ? 'eq' : 'gt';
      const midIdx = idxOf(mid);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `第 ${round} 轮二分`,
          lineKey: 'mid',
          inlay: `L=${mid}, needed(${mid})=${req}`,
          caption: `测试水位 $L = ${mid}$，将所有差值压到 $\\le ${mid}$ 需操作 $\\text{needed}(${mid}) = ${req}$ 次 ${
            req <= k ? `\\le ${k}$，可行！尝试压得更低。` : `> ${k}$，预算不够，水位必须抬高。`
          }`,
          vars: [
            { name: 'lo, hi', value: `${lo}, ${hi}` },
            { name: 'mid (L)', value: String(mid), changed: true, tone: 'sky' },
            { name: 'needed', value: String(req), changed: true, tone: req <= k ? 'emerald' : 'pink' },
          ],
        },
        badges: [
          { label: '水位 L', value: String(mid), tone: 'sky' },
          { label: 'needed(L)', value: String(req), tone: req <= k ? 'emerald' : 'pink' },
          { label: '预算 k', value: String(k) },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: needTiles,
            target: k,
            left: idxOf(lo),
            right: idxOf(hi),
            mid: midIdx,
            comparison: cmp,
            foundIdx: null,
            isReturn: false,
          },
        },
      });

      if (req <= k) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: req <= k ? '压低上界' : '抬高下界',
          lineKey: 'step',
          inlay: `[lo, hi] = [${lo}, ${hi}]`,
          caption: `更新水位搜索区间为 $[${lo}, ${hi}]$。`,
          vars: [
            { name: 'lo', value: String(lo), changed: req > k, tone: req > k ? 'pink' : 'neutral' },
            { name: 'hi', value: String(hi), changed: req <= k, tone: req <= k ? 'emerald' : 'neutral' },
          ],
        },
        badges: [
          { label: '水位区间', value: `[${lo}, ${hi}]`, tone: 'sky' },
          { label: '预算 k', value: String(k) },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: needTiles,
            target: k,
            left: idxOf(lo),
            right: idxOf(hi),
            mid: null,
            comparison: null,
            foundIdx: null,
            isReturn: false,
          },
        },
      });
    }

    const lim = lo;
    const ansIdx = idxOf(lim);
    if (lim === 0) {
      steps.push({
        debug: {
          stage: 'RETURN',
          stageLabel: '清零返回',
          lineKey: 'zero',
          inlay: 'limit = 0 -> return 0',
          caption: `最小可行水位 $L = 0$，总预算 $${k}$ 足以把全部差值清零，直接返回 $0$。`,
          vars: [{ name: 'limit', value: '0', changed: true, tone: 'emerald' }],
          returnValue: '0',
        },
        badges: [
          { label: '水位 L', value: '0', tone: 'emerald' },
          { label: 'ans', value: '0', tone: 'emerald' },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: needTiles,
            target: k,
            left: ansIdx,
            right: ansIdx,
            mid: ansIdx,
            comparison: 'lt',
            foundIdx: ansIdx,
            isReturn: true,
          },
        },
      });
      return steps;
    }

    const rem = k - needed(lim);
    let cnt = 0;
    let baseAns = 0;
    for (const x of a) {
      const v = Math.min(x, lim);
      baseAns += v * v;
      if (x >= lim) cnt++;
    }
    const take = Math.min(rem, cnt);
    const finalAns = baseAns - take * (2 * lim - 1);

    steps.push({
      debug: {
        stage: 'PHASE2',
        stageLabel: '摊派余量',
        lineKey: 'rem',
        inlay: `rem=${rem}, cnt=${cnt}, take=${take}`,
        caption: `压平至 $L = ${lim}$ 后平方和为 $${baseAns}$，剩余预算 $\\text{rem} = ${rem}$ 可将 $${take}$ 个停在 $${lim}$ 的差值再降 $1$，共再减 $${take * (2 * lim - 1)}$。`,
        vars: [
          { name: 'limit', value: String(lim), tone: 'emerald' },
          { name: 'rem', value: String(rem), changed: true, tone: 'sky' },
          { name: 'take', value: String(take), changed: true, tone: 'emerald' },
        ],
      },
      badges: [
        { label: 'L', value: String(lim), tone: 'emerald' },
        { label: 'rem', value: String(rem), tone: 'sky' },
        { label: 'take', value: String(take), tone: 'emerald' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: needTiles,
          target: k,
          left: ansIdx,
          right: ansIdx,
          mid: ansIdx,
          comparison: needed(lim) === k ? 'eq' : 'lt',
          foundIdx: ansIdx,
          isReturn: false,
        },
      },
    });

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${finalAns}`,
        caption: `最终最小差值平方和为 $${baseAns} - ${take} \\times ${2 * lim - 1} = ${finalAns}$。`,
        vars: [{ name: 'ans', value: String(finalAns), changed: true, tone: 'emerald' }],
        returnValue: String(finalAns),
      },
      badges: [
        { label: '水位 L', value: String(lim), tone: 'emerald' },
        { label: '最小平方和', value: String(finalAns), tone: 'emerald' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: needTiles,
          target: k,
          left: ansIdx,
          right: ansIdx,
          mid: ansIdx,
          comparison: needed(lim) === k ? 'eq' : 'lt',
          foundIdx: ansIdx,
          isReturn: true,
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #3116 单面值组合的第K小金额
// ============================================================================
const spec3116: V2ProblemSpec = {
  id: 3116,
  archetype: '二分答案 + 子集容斥计数',
  triggerCue: '看到「$n \\le 15$ 种面额各自任意倍数取并集、求第 $k$ 小（$k \\le 2 \\times 10^9$）」，优先想到**二分答案 + $2^n$ 位掩码容斥计数**，将 $O(k)$ 归并降为 $O(2^n \\log(k \\cdot c_{\\min}))$。',
  summary: '用位掩码递推预处理所有非空硬币子集的 $\\operatorname{lcm}$，在 $[1, k \\cdot \\min(\\text{coins})]$ 上二分最小的 $x$ 使容斥计数 $\\text{count}(x) \\ge k$。',
  timeTex: 'O(2^n \\log(k \\cdot \\min(\\text{coins})))',
  spaceTex: 'O(2^n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '小根堆多路归并为什么跑不动？',
      lead: '将 $n$ 条等差数列用小根堆归并弹出第 $k$ 个需 $O(k \\log n)$ 时间，在 $k \\le 2 \\times 10^9$ 下必然超时。',
      bullets: [
        '硬币种类 $n \\le 15$ 非常小（$2^{15} = 32768$），这正是子集枚举配合二分答案的强烈信号。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '第 $k$ 小 $\\iff$ 最小的 $x$ 使去重倍数计数 $\\text{count}(x) \\ge k$',
      lead: '不超过 $x$ 且能被子集 $S$ 中所有硬币整除的金额恰有 $\\lfloor x / \\operatorname{lcm}(S) \\rfloor$ 个；按 $|S|$ 奇正偶负累加即可精确算出并集大小。',
      bullets: [
        '子集 $\\operatorname{lcm}$ 可从去掉最低位的子集 $O(1)$ 递推，无需对每个子集重算。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '值域二分锁定答案，嵌套面额自动抵消',
      lead: '二分上界取 $k \\cdot \\min(\\text{coins}) \\le 5 \\times 10^{10}$，每轮检查 $\\text{count}(\\text{mid}) \\ge k$ 则令 $\\text{hi} = \\text{mid}$，否则 $\\text{lo} = \\text{mid} + 1$。',
      formula: '\\text{count}(x) = \\sum_{\\emptyset \\ne S \\subseteq \\text{coins}} (-1)^{|S|+1} \\left\\lfloor \\frac{x}{\\operatorname{lcm}(S)} \\right\\rfloor, \\qquad \\text{ans} = \\min\\{x : \\text{count}(x) \\ge k\\}',
      formulaCaption: '如 $[3,6,9]$ 这类倍数嵌套面额会被偶数子集精确抵消，无需手工去重。',
      bullets: [
        '所有面额 $\\le 25$，任意子集 $\\operatorname{lcm} \\le 2.68 \\times 10^{10}$，64 位整数全程无溢出。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '答案与上界超过 32 位整数',
      detail: '$k \\cdot \\min(\\text{coins})$ 可达 $5 \\times 10^{10}$，二分边界、$\\operatorname{lcm}$ 与返回值必须用 64 位整数。',
    },
    {
      label: '容斥符号按子集大小奇偶确定',
      detail: '奇数大小子集（$|S| \\bmod 2 = 1$）取正号，偶数大小取负号，写反会导致计数为负。',
    },
    {
      label: '$\\operatorname{lcm}$ 先除后乘',
      detail: '递推时写 `lcms[prev] / gcd(lcms[prev], c) * c`，避免中间乘积溢出。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 $\\text{coins}$ 表示不同面额的硬币，另给你一个整数 $k$。每种面额都有无限枚，但不能组合使用不同面额的硬币。',
      '返回使用这些硬币能制造的第 $k$ 小金额。',
    ],
    examples: [
      { input: 'coins = [3,6,9], k = 3', output: '9', explanation: '可制造金额去重升序为 $3, 6, 9, 12, \\dots$，第 $3$ 小是 $9$。' },
      { input: 'coins = [5,2], k = 7', output: '12', explanation: '金额序列为 $2, 4, 5, 6, 8, 10, 12, \\dots$，第 $7$ 小是 $12$。' },
    ],
    constraints: ['$1 \\le \\text{coins.length} \\le 15$', '$1 \\le \\text{coins}[i] \\le 25$', '$1 \\le k \\le 2 \\times 10^9$'],
  },
  engine: 'binary-search',
  inputFields: [
    { key: 'coins', label: 'coins =', widthClass: 'w-32', placeholder: '5, 2' },
    { key: 'k', label: 'k =', widthClass: 'w-16', placeholder: '7' },
  ],
  presets: [
    { id: 'ex1', label: '[3,6,9], k=3', inputs: { coins: '3, 6, 9', k: '3' }, expectedReturn: '9' },
    { id: 'ex2', label: '[5,2], k=7', inputs: { coins: '5, 2', k: '7' }, expectedReturn: '12' },
    { id: 'edge', label: '[2,3,5], k=10', inputs: { coins: '2, 3, 5', k: '10' }, expectedReturn: '14' },
  ],
  invalidMessage: '请输入 1..6 个互异硬币面额（1..25）与正整数 k（1..10^6）。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func findKthSmallest(coins []int, k int) int64 {', 'entry'],
      ['    n := len(coins)', 'init', true],
      ['    lcms := make([]int64, 1<<n)', undefined],
      ['    for mask := 1; mask < 1<<n; mask++ {', undefined],
      ['        b := bits.TrailingZeros(uint(mask))', undefined],
      ['        prev := mask ^ (1 << b)', undefined],
      ['        c := int64(coins[b])', undefined],
      ['        if prev == 0 { lcms[mask] = c } else { lcms[mask] = lcms[prev] / gcd(lcms[prev], c) * c }', undefined],
      ['    }', undefined],
      ['    mn := slices.Min(coins)', undefined],
      ['    lo, hi := int64(1), int64(k)*int64(mn)', undefined],
      ['    for lo < hi {', 'loop'],
      ['        mid := lo + (hi-lo)/2', 'mid', true],
      ['        if count(mid, lcms) >= int64(k) { hi = mid } else { lo = mid + 1 }', 'step', true],
      ['    }', undefined],
      ['    return lo', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['from math import gcd', undefined],
      ['class Solution:', undefined],
      ['    def findKthSmallest(self, coins: List[int], k: int) -> int:', 'entry'],
      ['        n = len(coins)', 'init', true],
      ['        lcms = [0] * (1 << n)', undefined],
      ['        for mask in range(1, 1 << n):', undefined],
      ['            b = (mask & -mask).bit_length() - 1', undefined],
      ['            prev = mask ^ (1 << b)', undefined],
      ['            lcms[mask] = coins[b] if prev == 0 else lcms[prev] // gcd(lcms[prev], coins[b]) * coins[b]', undefined],
      ['        def count(x: int) -> int:', undefined],
      ['            return sum((x // lcms[m]) * (1 if m.bit_count() & 1 else -1) for m in range(1, 1 << n))', undefined],
      ['        lo, hi = 1, k * min(coins)', undefined],
      ['        while lo < hi:', 'loop'],
      ['            mid = (lo + hi) // 2', 'mid', true],
      ['            if count(mid) >= k: hi = mid', 'step', true],
      ['            else: lo = mid + 1', undefined],
      ['        return lo', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    long long findKthSmallest(vector<int>& coins, int k) {', 'entry'],
      ['        int n = coins.size(); vector<long long> lcms(1 << n);', 'init', true],
      ['        for (int mask = 1; mask < (1 << n); mask++) {', undefined],
      ['            int b = __builtin_ctz(mask), prev = mask ^ (1 << b);', undefined],
      ['            long long c = coins[b];', undefined],
      ['            lcms[mask] = prev == 0 ? c : lcms[prev] / std::gcd(lcms[prev], c) * c;', undefined],
      ['        }', undefined],
      ['        auto count = [&](long long x) {', undefined],
      ['            long long r = 0; for (int m = 1; m < (1 << n); m++) r += (__builtin_popcount(m) & 1 ? 1 : -1) * (x / lcms[m]); return r;', undefined],
      ['        };', undefined],
      ['        long long lo = 1, hi = 1LL * k * *min_element(coins.begin(), coins.end());', undefined],
      ['        while (lo < hi) {', 'loop'],
      ['            long long mid = lo + (hi - lo) / 2;', 'mid', true],
      ['            if (count(mid) >= k) hi = mid; else lo = mid + 1;', 'step', true],
      ['        }', undefined],
      ['        return lo;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public long findKthSmallest(int[] coins, int k) {', 'entry'],
      ['        int n = coins.length; long[] lcms = new long[1 << n];', 'init', true],
      ['        for (int mask = 1; mask < (1 << n); mask++) {', undefined],
      ['            int b = Integer.numberOfTrailingZeros(mask), prev = mask ^ (1 << b);', undefined],
      ['            long c = coins[b];', undefined],
      ['            lcms[mask] = prev == 0 ? c : lcms[prev] / gcd(lcms[prev], c) * c;', undefined],
      ['        }', undefined],
      ['        long lo = 1, hi = (long) k * Arrays.stream(coins).min().getAsInt();', undefined],
      ['        while (lo < hi) {', 'loop'],
      ['            long mid = lo + (hi - lo) / 2;', 'mid', true],
      ['            if (count(mid, lcms) >= k) hi = mid; else lo = mid + 1;', 'step', true],
      ['        }', undefined],
      ['        return lo;', 'ret', true],
      ['    }', undefined],
      ['    private long count(long x, long[] lcms) {', undefined],
      ['        long r = 0; for (int m = 1; m < lcms.length; m++) r += ((Integer.bitCount(m) & 1) == 1 ? 1 : -1) * (x / lcms[m]); return r;', undefined],
      ['    }', undefined],
      ['    private long gcd(long a, long b) { return b == 0 ? a : gcd(b, a % b); }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const coins = parseIntList(inputs.coins, 1, 6, 1, 25);
    const k = parseIntStrict(inputs.k, 1, 1_000_000);
    if (!coins || k === null) return [];
    if (new Set(coins).size !== coins.length) return [];

    const n = coins.length;
    const totalMasks = 1 << n;
    const lcms: bigint[] = new Array<bigint>(totalMasks).fill(0n);
    const signs: number[] = new Array<number>(totalMasks).fill(0);
    for (let mask = 1; mask < totalMasks; mask++) {
      const lsb = mask & -mask;
      const b = Math.clz32(lsb) ^ 31;
      const prev = mask ^ lsb;
      const c = BigInt(coins[b]);
      lcms[mask] = prev === 0 ? c : (lcms[prev] / gcdBig(lcms[prev], c)) * c;
      signs[mask] = (signs[prev] === 1 ? -1 : 1);
    }

    const count = (x: bigint): bigint => {
      let res = 0n;
      for (let m = 1; m < totalMasks; m++) {
        const q = x / lcms[m];
        if (q > 0n) res += signs[m] === 1 ? q : -q;
      }
      return res;
    };

    const mn = Math.min(...coins);
    const hiInit = k * mn;

    const visited: number[] = [];
    {
      let lo = 1;
      let hi = hiInit;
      while (lo < hi) {
        const mid = lo + Math.floor((hi - lo) / 2);
        visited.push(mid);
        if (count(BigInt(mid)) >= BigInt(k)) hi = mid;
        else lo = mid + 1;
      }
      visited.push(lo);
    }

    const xs = buildSearchCheckpoints(1, hiInit, visited, 9);
    const cntTiles = xs.map((x) => Number(count(BigInt(x))));
    const idxOf = (x: number) => nearestIndex(xs, x);
    const steps: V2TraceFrame[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `coins=[${coins.join(',')}], k=${k}`,
        caption: `传入面额 $[${coins.join(', ')}]$ 与目标名次 $k = ${k}$，最小面额为 $${mn}$，搜索上界 $\\text{hi} = ${hiInit}$。`,
        vars: [
          { name: 'coins', value: `[${coins.join(', ')}]` },
          { name: 'k', value: String(k), changed: true, tone: 'sky' },
        ],
      },
      badges: [
        { label: 'k', value: String(k), tone: 'sky' },
        { label: '值域', value: `[1, ${hiInit}]` },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: cntTiles,
          target: k,
          left: 0,
          right: xs.length - 1,
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    const sampleLcms = [];
    for (let m = 1; m < Math.min(totalMasks, 8); m++) sampleLcms.push(String(lcms[m]));
    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '递推子集 LCM',
        lineKey: 'init',
        inlay: `${totalMasks - 1} 个子集 LCM`,
        caption: `位掩码递推生成全部 $${totalMasks - 1}$ 个非空子集的最小公倍数（前若干项：$[${sampleLcms.join(', ')}]$），准备在 $[1, ${hiInit}]$ 二分。`,
        vars: [
          { name: '子集数', value: String(totalMasks - 1), changed: true, tone: 'sky' },
          { name: 'lo, hi', value: `1, ${hiInit}` },
        ],
      },
      badges: [
        { label: '子集数', value: String(totalMasks - 1), tone: 'sky' },
        { label: '格内数值', value: 'count(x)' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: cntTiles,
          target: k,
          left: idxOf(1),
          right: idxOf(hiInit),
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    let lo = 1;
    let hi = hiInit;
    let round = 0;
    while (lo < hi) {
      round++;
      const mid = lo + Math.floor((hi - lo) / 2);
      const cnt = Number(count(BigInt(mid)));
      const cmp: 'lt' | 'gt' | 'eq' = cnt < k ? 'lt' : cnt === k ? 'eq' : 'gt';
      const midIdx = idxOf(mid);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `第 ${round} 次容斥`,
          lineKey: 'mid',
          inlay: `x=${mid}, count(${mid})=${cnt}`,
          caption: `测试金额 $x = ${mid}$，容斥得 $\\le ${mid}$ 的不同金额共 $\\text{count}(${mid}) = ${cnt}$ 个 ${
            cnt >= k ? `\\ge ${k}$，右界收缩至 $${mid}$。` : `< ${k}$，左界抬升至 $${mid + 1}$。`
          }`,
          vars: [
            { name: 'lo, hi', value: `${lo}, ${hi}` },
            { name: 'mid (x)', value: String(mid), changed: true, tone: 'sky' },
            { name: 'count(mid)', value: String(cnt), changed: true, tone: cnt >= k ? 'emerald' : 'pink' },
          ],
        },
        badges: [
          { label: '金额 x', value: String(mid), tone: 'sky' },
          { label: 'count(x)', value: String(cnt), tone: cnt >= k ? 'emerald' : 'pink' },
          { label: '目标 k', value: String(k) },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: cntTiles,
            target: k,
            left: idxOf(lo),
            right: idxOf(hi),
            mid: midIdx,
            comparison: cmp,
            foundIdx: null,
            isReturn: false,
          },
        },
      });

      if (cnt >= k) hi = mid;
      else lo = mid + 1;

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: cnt >= k ? '收缩右界' : '抬升左界',
          lineKey: 'step',
          inlay: `[lo, hi] = [${lo}, ${hi}]`,
          caption: `候选金额区间更新为 $[${lo}, ${hi}]$。`,
          vars: [
            { name: 'lo', value: String(lo), changed: cnt < k, tone: cnt < k ? 'pink' : 'neutral' },
            { name: 'hi', value: String(hi), changed: cnt >= k, tone: cnt >= k ? 'emerald' : 'neutral' },
          ],
        },
        badges: [
          { label: 'lo', value: String(lo), tone: 'sky' },
          { label: 'hi', value: String(hi), tone: 'sky' },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: cntTiles,
            target: k,
            left: idxOf(lo),
            right: idxOf(hi),
            mid: null,
            comparison: null,
            foundIdx: null,
            isReturn: false,
          },
        },
      });
    }

    const ansIdx = idxOf(lo);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${lo}`,
        caption: `二分收敛于 $x = ${lo}$（$\\text{count}(${lo}) = ${count(BigInt(lo))}$），返回第 $${k}$ 小金额 $${lo}$。`,
        vars: [{ name: 'ans', value: String(lo), changed: true, tone: 'emerald' }],
        returnValue: String(lo),
      },
      badges: [
        { label: '第 k 小金额', value: String(lo), tone: 'emerald' },
        { label: 'count', value: String(count(BigInt(lo))), tone: 'emerald' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: cntTiles,
          target: k,
          left: ansIdx,
          right: ansIdx,
          mid: ansIdx,
          comparison: 'eq',
          foundIdx: ansIdx,
          isReturn: true,
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #3934 最短唯一子数组
// ============================================================================
const spec3934: V2ProblemSpec = {
  id: 3934,
  archetype: '二分答案 + 双滚动哈希',
  triggerCue: '看到「在数组中找出与其他任意子数组都不同的最短连续子数组长度」，优先想到**唯一性随长度单调增强**：在 $[1, n]$ 上二分长度 $L$，用**双模数滚动哈希** $O(n)$ 判定是否存在频次恰好为 $1$ 的窗口。',
  summary: '预处理两套模数与基数的前缀滚动哈希，在长度区间 $[1, n]$ 上二分最小长度 $L$，每轮用复合指纹 $(h_1, h_2)$ 线性统计全部 $n - L + 1$ 个定长窗口是否出现唯一指纹。',
  timeTex: 'O(n \\log n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举全部子数组或从 $L=1$ 逐长度扫描为什么超时？',
      lead: '数组长度 $n \\le 10^5$ 时子数组总数达 $O(n^2)$，即便固定长度逐个截取切片比对也会在全等数组上退化为 $O(n^3)$。',
      bullets: [
        '关键短板在于两点：外层长度线性试探太慢，内层窗口内容比较代价过高。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '扩展锁定引理：唯一性关于长度 $L$ 严格单调',
      lead: '若长度为 $L$ 的子数组 $A$ 全场只出现一次，将它向左或向右扩 $1$ 格得到长度为 $L+1$ 的子数组 $B$ 也必唯一（否则 $B$ 重复会推出 $A$ 重复）。因此 $\\text{ok}(L) \\implies \\text{ok}(L+1)$。',
      bullets: [
        '同时 $\\text{ok}(n)$ 恒真（整个数组只有一个窗口），满足标准的「先假后真」二分结构。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '前缀双滚动哈希 $O(1)$ 提取窗口指纹，二分 $O(\\log n)$ 锁定最短长度',
      lead: '一次 $O(n)$ 预处理两套独立参数的前缀哈希 $H^{(1)}, H^{(2)}$ 与幂表 $P^{(1)}, P^{(2)}$，二分检查每个长度 $L$ 时仅需 $O(n)$ 计数复合指纹是否存在频次恰为 $1$ 的键。',
      formula: 'h(i, L) = \\bigl(H_{i+L} - H_i \\cdot B^L\\bigr) \\bmod M, \\qquad \\text{ans} = \\min\\{L \\in [1, n] : \\exists\\, \\text{cnt}[(h_1, h_2)] = 1\\}',
      formulaCaption: '双模数哈希将 $10^5$ 窗口规模下的生日碰撞概率压低至 $10^{-18}$ 级别。',
      bullets: [
        '外层二分 $\\lceil \\log_2 n \\rceil$ 次，内层线性扫描，总复杂度 $O(n \\log n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '单模数哈希易发生生日碰撞',
      detail: '$10^5$ 个窗口在单模数 $10^9+7$ 下期望碰撞约 $5$ 对，会把唯一窗口误判成重复导致答案偏大，必须使用双哈希。',
    },
    {
      label: '减法取模先加模数防负值',
      detail: 'Go / C++ / Java 中 `h[i+L] - h[i]*p[L]%mod` 可能为负，必须写成 `(diff + mod) % mod`。',
    },
    {
      label: '判定频次恰好为 $1$ 且上界为 $n$',
      detail: '必须判断是否存在 `cnt == 1`；且初始 `hi = n` 而非 `n + 1`（长度 $n + 1$ 无窗口恒假会破坏单调性）。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 $\\text{nums}$，找出其中与其他任何子数组均不相同的子数组的最小长度。',
      '两个子数组长度相同且对应位置元素全部相等时视为相同。',
    ],
    examples: [
      { input: 'nums = [3,3,3]', output: '3', explanation: '长度 $1, 2$ 的子数组均重复出现，只有整段 $[3,3,3]$ 唯一，答案为 $3$。' },
      { input: 'nums = [2,1,2,3,3]', output: '1', explanation: '单元素子数组 $[1]$ 恰好出现 $1$ 次，最短长度为 $1$。' },
      { input: 'nums = [1,1,2,2,1]', output: '2', explanation: '长度 $1$ 均重复，长度 $2$ 存在唯一子数组（如 $[1,2]$），答案为 $2$。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^5$'],
  },
  engine: 'binary-search',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '1, 1, 2, 2, 1' },
  ],
  presets: [
    { id: 'ex1', label: '[3,3,3]', inputs: { nums: '3, 3, 3' }, expectedReturn: '3' },
    { id: 'ex2', label: '[2,1,2,3,3]', inputs: { nums: '2, 1, 2, 3, 3' }, expectedReturn: '1' },
    { id: 'ex3', label: '[1,1,2,2,1]', inputs: { nums: '1, 1, 2, 2, 1' }, expectedReturn: '2' },
  ],
  invalidMessage: '请输入 1..9 个正整数（1..10^5）构成的数组 nums。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func smallestUniqueSubarray(nums []int) int {', 'entry'],
      ['    const mod1, mod2, b1, b2 = 1_000_000_007, 998_244_353, 131, 137', 'init', true],
      ['    n := len(nums)', undefined],
      ['    h1, h2 := make([]int64, n+1), make([]int64, n+1)', undefined],
      ['    p1, p2 := make([]int64, n+1), make([]int64, n+1)', undefined],
      ['    p1[0], p2[0] = 1, 1', undefined],
      ['    for i, v := range nums {', undefined],
      ['        h1[i+1] = (h1[i]*b1 + int64(v)) % mod1; p1[i+1] = p1[i] * b1 % mod1', undefined],
      ['        h2[i+1] = (h2[i]*b2 + int64(v)) % mod2; p2[i+1] = p2[i] * b2 % mod2', undefined],
      ['    }', undefined],
      ['    ok := func(L int) bool {', undefined],
      ['        cnt := make(map[int64]int, n-L+1)', undefined],
      ['        for i := 0; i+L <= n; i++ {', undefined],
      ['            a := (h1[i+L] - h1[i]*p1[L]%mod1 + mod1) % mod1', undefined],
      ['            b := (h2[i+L] - h2[i]*p2[L]%mod2 + mod2) % mod2', undefined],
      ['            cnt[a*mod2+b]++', undefined],
      ['        }', undefined],
      ['        for _, c := range cnt { if c == 1 { return true } }', undefined],
      ['        return false', undefined],
      ['    }', undefined],
      ['    lo, hi := 1, n', undefined],
      ['    for lo < hi {', 'loop'],
      ['        mid := lo + (hi-lo)/2', 'mid', true],
      ['        if ok(mid) { hi = mid } else { lo = mid + 1 }', 'step', true],
      ['    }', undefined],
      ['    return lo', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def smallestUniqueSubarray(self, nums: List[int]) -> int:', 'entry'],
      ['        MOD1, B1, MOD2, B2 = 1_000_000_007, 131, 998_244_353, 137', 'init', true],
      ['        n = len(nums)', undefined],
      ['        h1, h2, p1, p2 = [0]*(n+1), [0]*(n+1), [1]*(n+1), [1]*(n+1)', undefined],
      ['        for i, v in enumerate(nums):', undefined],
      ['            h1[i+1] = (h1[i]*B1 + v) % MOD1; p1[i+1] = p1[i]*B1 % MOD1', undefined],
      ['            h2[i+1] = (h2[i]*B2 + v) % MOD2; p2[i+1] = p2[i]*B2 % MOD2', undefined],
      ['        def ok(L: int) -> bool:', undefined],
      ['            cnt = {}', undefined],
      ['            for i in range(n - L + 1):', undefined],
      ['                key = ((h1[i+L] - h1[i]*p1[L]) % MOD1, (h2[i+L] - h2[i]*p2[L]) % MOD2)', undefined],
      ['                cnt[key] = cnt.get(key, 0) + 1', undefined],
      ['            return 1 in cnt.values()', undefined],
      ['        lo, hi = 1, n', undefined],
      ['        while lo < hi:', 'loop'],
      ['            mid = (lo + hi) // 2', 'mid', true],
      ['            if ok(mid): hi = mid', 'step', true],
      ['            else: lo = mid + 1', undefined],
      ['        return lo', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['    static constexpr long long M1 = 1e9+7, M2 = 998244353, B1 = 131, B2 = 137;', undefined],
      ['public:', undefined],
      ['    int smallestUniqueSubarray(vector<int>& nums) {', 'entry'],
      ['        int n = nums.size();', 'init', true],
      ['        vector<long long> h1(n+1), h2(n+1), p1(n+1, 1), p2(n+1, 1);', undefined],
      ['        for (int i = 0; i < n; i++) {', undefined],
      ['            h1[i+1] = (h1[i]*B1 + nums[i]) % M1; p1[i+1] = p1[i]*B1 % M1;', undefined],
      ['            h2[i+1] = (h2[i]*B2 + nums[i]) % M2; p2[i+1] = p2[i]*B2 % M2;', undefined],
      ['        }', undefined],
      ['        auto ok = [&](int L) {', undefined],
      ['            unordered_map<long long, int> cnt;', undefined],
      ['            for (int i = 0; i + L <= n; i++) {', undefined],
      ['                long long a = ((h1[i+L] - h1[i]*p1[L]%M1) + M1) % M1;', undefined],
      ['                long long b = ((h2[i+L] - h2[i]*p2[L]%M2) + M2) % M2;', undefined],
      ['                cnt[a * M2 + b]++;', undefined],
      ['            }', undefined],
      ['            for (auto& [_, c] : cnt) if (c == 1) return true; return false;', undefined],
      ['        };', undefined],
      ['        int lo = 1, hi = n;', undefined],
      ['        while (lo < hi) {', 'loop'],
      ['            int mid = lo + (hi - lo) / 2;', 'mid', true],
      ['            if (ok(mid)) hi = mid; else lo = mid + 1;', 'step', true],
      ['        }', undefined],
      ['        return lo;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public int smallestUniqueSubarray(int[] nums) {', 'entry'],
      ['        final long M1 = 1_000_000_007L, M2 = 998_244_353L, B1 = 131, B2 = 137;', 'init', true],
      ['        int n = nums.length;', undefined],
      ['        long[] h1 = new long[n+1], h2 = new long[n+1], p1 = new long[n+1], p2 = new long[n+1];', undefined],
      ['        p1[0] = p2[0] = 1;', undefined],
      ['        for (int i = 0; i < n; i++) {', undefined],
      ['            h1[i+1] = (h1[i]*B1 + nums[i]) % M1; p1[i+1] = p1[i]*B1 % M1;', undefined],
      ['            h2[i+1] = (h2[i]*B2 + nums[i]) % M2; p2[i+1] = p2[i]*B2 % M2;', undefined],
      ['        }', undefined],
      ['        int lo = 1, hi = n;', undefined],
      ['        while (lo < hi) {', 'loop'],
      ['            int mid = (lo + hi) >>> 1;', 'mid', true],
      ['            if (ok(mid, n, h1, h2, p1, p2, M1, M2)) hi = mid; else lo = mid + 1;', 'step', true],
      ['        }', undefined],
      ['        return lo;', 'ret', true],
      ['    }', undefined],
      ['    private boolean ok(int L, int n, long[] h1, long[] h2, long[] p1, long[] p2, long M1, long M2) {', undefined],
      ['        Map<Long, Integer> cnt = new HashMap<>();', undefined],
      ['        for (int i = 0; i + L <= n; i++) {', undefined],
      ['            long a = (h1[i+L] - h1[i]*p1[L]%M1 + M1) % M1;', undefined],
      ['            long b = (h2[i+L] - h2[i]*p2[L]%M2 + M2) % M2;', undefined],
      ['            cnt.merge(a * M2 + b, 1, Integer::sum);', undefined],
      ['        }', undefined],
      ['        for (int c : cnt.values()) if (c == 1) return true; return false;', undefined],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums, 1, 9, 1, 100000);
    if (!nums) return [];

    const n = nums.length;
    const M1 = 1_000_000_007n;
    const M2 = 998_244_353n;
    const B1 = 131n;
    const B2 = 137n;

    const h1: bigint[] = new Array<bigint>(n + 1).fill(0n);
    const h2: bigint[] = new Array<bigint>(n + 1).fill(0n);
    const p1: bigint[] = new Array<bigint>(n + 1).fill(1n);
    const p2: bigint[] = new Array<bigint>(n + 1).fill(1n);
    for (let i = 0; i < n; i++) {
      const v = BigInt(nums[i]);
      h1[i + 1] = (h1[i] * B1 + v) % M1;
      h2[i + 1] = (h2[i] * B2 + v) % M2;
      p1[i + 1] = (p1[i] * B1) % M1;
      p2[i + 1] = (p2[i] * B2) % M2;
    }

    const countUnique = (L: number): { uniqueCnt: number; example: number[] | null } => {
      const freq = new Map<string, { count: number; start: number }>();
      for (let i = 0; i + L <= n; i++) {
        const a = (h1[i + L] - ((h1[i] * p1[L]) % M1) + M1) % M1;
        const b = (h2[i + L] - ((h2[i] * p2[L]) % M2) + M2) % M2;
        const key = `${a}:${b}`;
        const prev = freq.get(key);
        if (prev) prev.count++;
        else freq.set(key, { count: 1, start: i });
      }
      let uniqueCnt = 0;
      let example: number[] | null = null;
      for (const entry of freq.values()) {
        if (entry.count === 1) {
          uniqueCnt++;
          if (!example) example = nums.slice(entry.start, entry.start + L);
        }
      }
      return { uniqueCnt, example };
    };

    const lengths = Array.from({ length: n }, (_, i) => i + 1);
    const uniqueCounts = lengths.map((L) => countUnique(L).uniqueCnt);
    const steps: V2TraceFrame[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `nums=[${nums.join(',')}], n=${n}`,
        caption: `传入数组 $[${nums.join(', ')}]$（长度 $n = ${n}$），求最短唯一子数组长度。`,
        vars: [
          { name: 'nums', value: `[${nums.join(', ')}]` },
          { name: 'n', value: String(n), changed: true, tone: 'sky' },
        ],
      },
      badges: [
        { label: '长度区间', value: `[1, ${n}]`, tone: 'sky' },
        { label: '格内值', value: '唯一窗数' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: uniqueCounts,
          target: 1,
          left: 0,
          right: n - 1,
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '预处理双哈希',
        lineKey: 'init',
        inlay: `h1, h2 长度 ${n + 1}`,
        caption: `完成双模数前缀滚动哈希与幂表预处理，在长度区间 $[1, ${n}]$ 上二分最小可行长度 $L$（格内显示各长度对应的唯一窗口数量，目标 $\\ge 1$）。`,
        vars: [
          { name: 'lo, hi', value: `1, ${n}`, changed: true, tone: 'sky' },
          { name: 'h1[n]', value: String(h1[n]) },
        ],
      },
      badges: [
        { label: 'lo', value: '1', tone: 'sky' },
        { label: 'hi', value: String(n), tone: 'sky' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: uniqueCounts,
          target: 1,
          left: 0,
          right: n - 1,
          mid: null,
          comparison: null,
          foundIdx: null,
          isReturn: false,
        },
      },
    });

    let lo = 1;
    let hi = n;
    let round = 0;
    while (lo < hi) {
      round++;
      const mid = lo + Math.floor((hi - lo) / 2);
      const { uniqueCnt, example } = countUnique(mid);
      const ok = uniqueCnt >= 1;
      const cmp: 'lt' | 'gt' | 'eq' = uniqueCnt < 1 ? 'lt' : uniqueCnt === 1 ? 'eq' : 'gt';

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `第 ${round} 轮验证`,
          lineKey: 'mid',
          inlay: `L=${mid}, 唯一窗=${uniqueCnt}`,
          caption: ok
            ? `检验长度 $L = ${mid}$：双哈希统计到 $${uniqueCnt}$ 个唯一窗口（如 $[${example!.join(', ')}]$），可行！`
            : `检验长度 $L = ${mid}$：全部 $${n - mid + 1}$ 个窗口均重复出现（唯一窗数 $= 0$），不可行。`,
          vars: [
            { name: 'lo, hi', value: `${lo}, ${hi}` },
            { name: 'mid (L)', value: String(mid), changed: true, tone: 'sky' },
            { name: '唯一窗数', value: String(uniqueCnt), changed: true, tone: ok ? 'emerald' : 'pink' },
          ],
        },
        badges: [
          { label: 'L = mid', value: String(mid), tone: 'sky' },
          { label: '唯一窗', value: String(uniqueCnt), tone: ok ? 'emerald' : 'pink' },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: uniqueCounts,
            target: 1,
            left: lo - 1,
            right: hi - 1,
            mid: mid - 1,
            comparison: cmp,
            foundIdx: null,
            isReturn: false,
          },
        },
      });

      if (ok) hi = mid;
      else lo = mid + 1;

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: ok ? '收缩右界' : '抬升左界',
          lineKey: 'step',
          inlay: `[lo, hi] = [${lo}, ${hi}]`,
          caption: `根据单调性将候选长度收缩至 $[${lo}, ${hi}]$。`,
          vars: [
            { name: 'lo', value: String(lo), changed: !ok, tone: !ok ? 'pink' : 'neutral' },
            { name: 'hi', value: String(hi), changed: ok, tone: ok ? 'emerald' : 'neutral' },
          ],
        },
        badges: [
          { label: '长度区间', value: `[${lo}, ${hi}]`, tone: 'sky' },
        ],
        visual: {
          engine: 'binary-search',
          props: {
            nums: uniqueCounts,
            target: 1,
            left: lo - 1,
            right: hi - 1,
            mid: null,
            comparison: null,
            foundIdx: null,
            isReturn: false,
          },
        },
      });
    }

    const bestEx = countUnique(lo).example ?? nums;
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${lo}`,
        caption: `二分收敛于最短唯一长度 $L = ${lo}$（唯一子数组示例：$[${bestEx.join(', ')}]$），返回 $${lo}$。`,
        vars: [
          { name: 'ans', value: String(lo), changed: true, tone: 'emerald' },
          { name: '示例窗口', value: `[${bestEx.join(', ')}]` },
        ],
        returnValue: String(lo),
      },
      badges: [
        { label: '最短长度', value: String(lo), tone: 'emerald' },
        { label: '唯一示例', value: `[${bestEx.join(',')}]`, tone: 'emerald' },
      ],
      visual: {
        engine: 'binary-search',
        props: {
          nums: uniqueCounts,
          target: 1,
          left: lo - 1,
          right: lo - 1,
          mid: lo - 1,
          comparison: uniqueCounts[lo - 1] === 1 ? 'eq' : 'gt',
          foundIdx: lo - 1,
          isReturn: true,
        },
      },
    });

    return steps;
  },
};

export const binarySearchBatch5Specs: Record<number, V2ProblemSpec> = {
  1201: spec1201,
  1385: spec1385,
  2089: spec2089,
  2333: spec2333,
  3116: spec3116,
  3934: spec3934,
};
