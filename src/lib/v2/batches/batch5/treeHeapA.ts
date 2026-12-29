import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import type { TreeHeapNode } from '../../../../components/flagships/engines/TreeHeapStage';
import type { MathStateTone } from '../../../../components/flagships/engines/MathStateStage';
import {
  buildHeapNodes,
  formatIntArray,
  makeCodeSpec,
  parseIntList,
  parseIntStrict,
} from './helpers.ts';

// ============================================================================
// #1569 将子数组重新排序得到同一个二叉搜索树的方案数
// ============================================================================
const spec1569: V2ProblemSpec = {
  id: 1569,
  archetype: 'BST 结构分治 + 组合数学',
  triggerCue: '看到「重排数组插入顺序使生成的二叉搜索树完全相同，求方案数对 $10^9+7$ 取模」，优先想到**根固定 + 左右子树任意交错**：用组合数 $\\binom{l+r}{l}$ 乘以左右子问题方案数分治求解。',
  summary: '首元素必为根节点，其余元素按与根的大小关系分为保序的左、右子序列；左右元素可任意交错共 $\\binom{l+r}{l}$ 种方式，分治累乘后减 $1$ 排除原排列。',
  timeTex: 'O(n^2)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举 $n!$ 个排列并逐一建树比对为什么不可行？',
      lead: '数组长度 $n \\le 1000$，阶乘规模早已远超宇宙原子数，不可能通过枚举排列检验 BST 是否一致。',
      bullets: [
        '必须反过来从目标 BST 的唯一拓扑结构出发，直接刻画等价插入序列的充要条件。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '首元素锁死根节点，左右子树互不干扰',
      lead: '第一个插入的元素永远占据根节点；随后所有小于根的元素必落入左子树、大于根的元素必落入右子树，两组元素相互交错不会改变任一子树的形状。',
      bullets: [
        '同一子树内部的元素必须保持原有相对插入顺序（或等价于生成同一子树的合法排列）。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '槽位交错组合数 $\\times$ 递归子问题方案数',
      lead: '预处理阶乘与费马小定理逆元阶乘，在分治 `dfs(seq)` 中按 `seq[0]` 分流左右子序列（长度 $l, r$），交错方案数为 $\\binom{l+r}{l}$，再乘以左右递归结果；最终减 $1$ 去掉原数组本身。',
      formula: 'F(\\text{seq}) = \\binom{l + r}{l} \\cdot F(\\text{left}) \\cdot F(\\text{right}) \\pmod{10^9 + 7}, \\qquad \\text{ans} = (F(\\text{nums}) - 1) \\bmod (10^9 + 7)',
      formulaCaption: '当序列长度 $\\le 2$ 时 BST 形状与插入序一一对应，递归基 $F = 1$。',
      bullets: [
        '每层划分代价为当前序列长，最坏（链状 BST）总时间 $O(n^2)$，空间 $O(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '最终答案必须减 $1$ 且防负数',
      detail: '题目统计的是「重新排序」方案数，需排除原排列；取模后可能出现 $F \\equiv 0$，应写 `(F - 1 + MOD) % MOD`。',
    },
    {
      label: '分流左右子序列必须保持相对顺序',
      detail: '按原序列从左到右扫描分流 `left` / `right`，切勿在分流前排序，否则会破坏子树原始形状。',
    },
    {
      label: '中间乘法及时取模',
      detail: '三个可达 $10^9$ 的因子连乘会超出 64 位整数范围，每次二元乘法后都应立即 `% MOD`。',
    },
  ],
  statement: {
    description: [
      '给你一个表示 $1$ 到 $n$ 排列的数组 $\\text{nums}$。按元素顺序依次插入初始为空的二叉搜索树（BST）。',
      '统计将 $\\text{nums}$ 重新排序后能得到与原数组完全相同 BST 的方案数，结果对 $10^9 + 7$ 取余。',
    ],
    examples: [
      { input: 'nums = [2,1,3]', output: '1', explanation: '除原排列外只有 $[2,3,1]$ 能生成同一棵以 $2$ 为根的 BST。' },
      { input: 'nums = [3,4,5,1,2]', output: '5', explanation: '根为 $3$，左子序列 $[1,2]$ 与右子序列 $[4,5]$ 共有 $\\binom{4}{2} - 1 = 5$ 种重排。' },
      { input: 'nums = [1,2,3]', output: '0', explanation: '退化为单向右链，插入顺序唯一，重排方案数为 $0$。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 1000$', '$1 \\le \\text{nums}[i] \\le n$ 且元素两两互异'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '3, 4, 5, 1, 2' },
  ],
  presets: [
    { id: 'ex1', label: '[2,1,3]', inputs: { nums: '2, 1, 3' }, expectedReturn: '1' },
    { id: 'ex2', label: '[3,4,5,1,2]', inputs: { nums: '3, 4, 5, 1, 2' }, expectedReturn: '5' },
    { id: 'ex3', label: '[1,2,3]', inputs: { nums: '1, 2, 3' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1..8 个互异整数构成的数组 nums。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func numOfWays(nums []int) int {', 'entry'],
      ['    const MOD = 1_000_000_007', 'init', true],
      ['    n := len(nums)', undefined],
      ['    fact, inv := make([]int, n), make([]int, n)', undefined],
      ['    fact[0] = 1', undefined],
      ['    for i := 1; i < n; i++ { fact[i] = fact[i-1] * i % MOD }', undefined],
      ['    inv[n-1] = modPow(fact[n-1], MOD-2, MOD)', undefined],
      ['    for i := n - 1; i > 0; i-- { inv[i-1] = inv[i] * i % MOD }', undefined],
      ['    comb := func(a, b int) int { return fact[a] * inv[b] % MOD * inv[a-b] % MOD }', undefined],
      ['    var dfs func([]int) int', undefined],
      ['    dfs = func(seq []int) int {', undefined],
      ['        if len(seq) <= 2 { return 1 }', 'base', true],
      ['        var left, right []int', 'split', true],
      ['        for _, x := range seq[1:] {', undefined],
      ['            if x < seq[0] { left = append(left, x) } else { right = append(right, x) }', undefined],
      ['        }', undefined],
      ['        return comb(len(left)+len(right), len(left)) * dfs(left) % MOD * dfs(right) % MOD', 'combine', true],
      ['    }', undefined],
      ['    return (dfs(nums) - 1 + MOD) % MOD', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def numOfWays(self, nums: List[int]) -> int:', 'entry'],
      ['        MOD, n = 1_000_000_007, len(nums)', 'init', true],
      ['        fact = [1] * n', undefined],
      ['        for i in range(1, n): fact[i] = fact[i - 1] * i % MOD', undefined],
      ['        inv = [1] * n; inv[-1] = pow(fact[-1], MOD - 2, MOD)', undefined],
      ['        for i in range(n - 1, 0, -1): inv[i - 1] = inv[i] * i % MOD', undefined],
      ['        comb = lambda a, b: fact[a] * inv[b] % MOD * inv[a - b] % MOD', undefined],
      ['        def dfs(seq: List[int]) -> int:', undefined],
      ['            if len(seq) <= 2: return 1', 'base', true],
      ['            left = [x for x in seq[1:] if x < seq[0]]', 'split', true],
      ['            right = [x for x in seq[1:] if x > seq[0]]', undefined],
      ['            return comb(len(left) + len(right), len(left)) * dfs(left) % MOD * dfs(right) % MOD', 'combine', true],
      ['        return (dfs(nums) - 1 + MOD) % MOD', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['    static constexpr long long MOD = 1e9 + 7;', undefined],
      ['    vector<long long> fact, inv;', undefined],
      ['    long long modPow(long long x, long long e) {', undefined],
      ['        long long r = 1; for (; e; e >>= 1, x = x*x%MOD) if (e&1) r = r*x%MOD; return r;', undefined],
      ['    }', undefined],
      ['    long long comb(int a, int b) { return fact[a] * inv[b] % MOD * inv[a-b] % MOD; }', undefined],
      ['    long long dfs(const vector<int>& seq) {', undefined],
      ['        if (seq.size() <= 2) return 1;', 'base', true],
      ['        vector<int> L, R;', 'split', true],
      ['        for (size_t i = 1; i < seq.size(); ++i) (seq[i] < seq[0] ? L : R).push_back(seq[i]);', undefined],
      ['        return comb(L.size() + R.size(), L.size()) * dfs(L) % MOD * dfs(R) % MOD;', 'combine', true],
      ['    }', undefined],
      ['public:', undefined],
      ['    int numOfWays(vector<int>& nums) {', 'entry'],
      ['        int n = nums.size(); fact.assign(n, 1); inv.assign(n, 1);', 'init', true],
      ['        for (int i = 1; i < n; ++i) fact[i] = fact[i-1] * i % MOD;', undefined],
      ['        inv[n-1] = modPow(fact[n-1], MOD - 2);', undefined],
      ['        for (int i = n - 1; i > 0; --i) inv[i-1] = inv[i] * i % MOD;', undefined],
      ['        return (int)((dfs(nums) - 1 + MOD) % MOD);', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    private static final long MOD = 1_000_000_007L;', undefined],
      ['    private long[] fact, inv;', undefined],
      ['    public int numOfWays(int[] nums) {', 'entry'],
      ['        int n = nums.length; fact = new long[n]; inv = new long[n]; fact[0] = 1;', 'init', true],
      ['        for (int i = 1; i < n; i++) fact[i] = fact[i-1] * i % MOD;', undefined],
      ['        inv[n-1] = modPow(fact[n-1], MOD - 2);', undefined],
      ['        for (int i = n - 1; i > 0; i--) inv[i-1] = inv[i] * i % MOD;', undefined],
      ['        return (int) ((dfs(nums) - 1 + MOD) % MOD);', 'ret', true],
      ['    }', undefined],
      ['    private long dfs(int[] seq) {', undefined],
      ['        if (seq.length <= 2) return 1;', 'base', true],
      ['        int[] L = new int[seq.length], R = new int[seq.length]; int lc = 0, rc = 0;', 'split', true],
      ['        for (int i = 1; i < seq.length; i++) if (seq[i] < seq[0]) L[lc++] = seq[i]; else R[rc++] = seq[i];', undefined],
      ['        return comb(lc + rc, lc) * dfs(Arrays.copyOf(L, lc)) % MOD * dfs(Arrays.copyOf(R, rc)) % MOD;', 'combine', true],
      ['    }', undefined],
      ['    private long comb(int a, int b) { return fact[a] * inv[b] % MOD * inv[a-b] % MOD; }', undefined],
      ['    private long modPow(long x, long e) { long r = 1; for (; e > 0; e >>= 1, x = x*x%MOD) if ((e&1)==1) r = r*x%MOD; return r; }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums, 1, 8, 1, 1000);
    if (!nums || new Set(nums).size !== nums.length) return [];

    const MOD = 1_000_000_007n;
    const n = nums.length;

    // Build real BST topology from insertion order
    interface BstNode {
      val: number;
      parentVal: number | null;
      side?: 'left' | 'right';
      left: BstNode | null;
      right: BstNode | null;
    }
    const insertBst = (root: BstNode | null, val: number, parentVal: number | null, side?: 'left' | 'right'): BstNode => {
      if (!root) return { val, parentVal, side, left: null, right: null };
      if (val < root.val) root.left = insertBst(root.left, val, root.val, 'left');
      else root.right = insertBst(root.right, val, root.val, 'right');
      return root;
    };
    let bstRoot: BstNode | null = null;
    for (const v of nums) bstRoot = insertBst(bstRoot, v, null);

    const flatBst: BstNode[] = [];
    const collectBst = (u: BstNode | null) => {
      if (!u) return;
      flatBst.push(u);
      collectBst(u.left);
      collectBst(u.right);
    };
    collectBst(bstRoot);

    const waysByVal = new Map<number, string>();
    const makeTreeNodes = (
      activeRoot: number | null,
      leftSet: Set<number>,
      rightSet: Set<number>,
      doneSet: Set<number>
    ): TreeHeapNode[] =>
      flatBst.map((u) => {
        let tone: MathStateTone = 'neutral';
        let pointer: string | undefined;
        if (u.val === activeRoot) {
          tone = 'sky';
          pointer = 'root';
        } else if (doneSet.has(u.val)) {
          tone = 'emerald';
        } else if (leftSet.has(u.val)) {
          tone = 'sky';
        } else if (rightSet.has(u.val)) {
          tone = 'pink';
        }
        return {
          id: `n-${u.val}`,
          label: String(u.val),
          sub: waysByVal.get(u.val),
          parentId: u.parentVal === null ? null : `n-${u.parentVal}`,
          side: u.side,
          tone,
          pointer,
        };
      });

    // Pascal table for exact comb mod MOD
    const C: bigint[][] = Array.from({ length: n + 1 }, () => new Array<bigint>(n + 1).fill(0n));
    for (let i = 0; i <= n; i++) {
      C[i][0] = 1n;
      for (let j = 1; j <= i; j++) {
        C[i][j] = (C[i - 1][j - 1] + C[i - 1][j]) % MOD;
      }
    }

    const doneSet = new Set<number>();
    const steps: V2TraceFrame[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `nums = [${nums.join(', ')}]`,
        caption: `按序列 $[${nums.join(', ')}]$ 建出目标 BST（根为 $${nums[0]}$），求与之结构完全一致的重排方案数。`,
        vars: [
          { name: 'nums', value: `[${nums.join(', ')}]` },
          { name: 'root', value: String(nums[0]), changed: true, tone: 'sky' },
        ],
      },
      badges: [{ label: 'n', value: String(n), tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'tree',
          nodes: makeTreeNodes(nums[0], new Set(), new Set(), doneSet),
          auxLabel: '插入序',
          auxItems: nums.map((x, idx) => ({ value: String(x), tone: idx === 0 ? 'sky' : 'neutral' })),
        },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '预处理阶乘',
        lineKey: 'init',
        inlay: `fact[0..${n - 1}], invFact`,
        caption: `预处理阶乘与逆元表以 $O(1)$ 查询组合数 $\\binom{a}{b} \\bmod (10^9+7)$，开始自顶向下分治。`,
        vars: [{ name: 'n', value: String(n), tone: 'sky' }],
      },
      badges: [{ label: 'MOD', value: '10^9+7' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'tree',
          nodes: makeTreeNodes(null, new Set(), new Set(), doneSet),
          auxLabel: '原排列',
          auxItems: nums.map((x) => ({ value: String(x) })),
        },
      },
    });

    const dfs = (seq: number[]): bigint => {
      if (seq.length <= 2) {
        if (seq.length > 0) {
          waysByVal.set(seq[0], 'F=1');
          for (const x of seq) doneSet.add(x);
          steps.push({
            debug: {
              stage: 'ITER',
              stageLabel: '递归基',
              lineKey: 'base',
              inlay: `seq=[${seq.join(',')}] -> 1`,
              caption: `子序列 $[${seq.join(', ')}]$ 长度 $\\le 2$，插入顺序唯一，返回方案数 $1$。`,
              vars: [
                { name: 'seq', value: `[${seq.join(', ')}]` },
                { name: 'F', value: '1', changed: true, tone: 'emerald' },
              ],
            },
            badges: [
              { label: '子序列', value: `[${seq.join(',')}]` },
              { label: 'F', value: '1', tone: 'emerald' },
            ],
            visual: {
              engine: 'tree-heap',
              props: {
                mode: 'tree',
                nodes: makeTreeNodes(seq[0], new Set(), new Set(), doneSet),
                auxLabel: '当前子序列',
                auxItems: seq.map((x) => ({ value: String(x), tone: 'emerald' })),
              },
            },
          });
        }
        return 1n;
      }

      const root = seq[0];
      const left = seq.slice(1).filter((x) => x < root);
      const right = seq.slice(1).filter((x) => x > root);
      const lSet = new Set(left);
      const rSet = new Set(right);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `分流根 ${root}`,
          lineKey: 'split',
          inlay: `L=[${left.join(',')}], R=[${right.join(',')}]`,
          caption: `固定根 $${root}$，分流为左子序列 $[${left.join(', ')}]$（$l=${left.length}$）与右子序列 $[${right.join(', ')}]$（$r=${right.length}$）。`,
          vars: [
            { name: 'root', value: String(root), changed: true, tone: 'sky' },
            { name: 'left', value: `[${left.join(', ')}]`, tone: 'sky' },
            { name: 'right', value: `[${right.join(', ')}]`, tone: 'pink' },
          ],
        },
        badges: [
          { label: 'root', value: String(root), tone: 'sky' },
          { label: 'C(l+r, l)', value: String(C[left.length + right.length][left.length]), tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'tree',
            nodes: makeTreeNodes(root, lSet, rSet, doneSet),
            auxLabel: '左右分流',
            auxItems: [
              { value: `root:${root}`, tone: 'sky' },
              { value: `L:[${left.join(',')}]`, tone: 'sky' },
              { value: `R:[${right.join(',')}]`, tone: 'pink' },
            ],
          },
        },
      });

      const wl = dfs(left);
      const wr = dfs(right);
      const combVal = C[left.length + right.length][left.length];
      const total = (((combVal * wl) % MOD) * wr) % MOD;
      waysByVal.set(root, `F=${total}`);
      doneSet.add(root);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `汇总根 ${root}`,
          lineKey: 'combine',
          inlay: `C(${left.length + right.length},${left.length})*${wl}*${wr} = ${total}`,
          caption: `以 $${root}$ 为根的子树：交错方式 $\\binom{${left.length + right.length}}{${left.length}} = ${combVal}$，乘以 $F(L)=${wl}, F(R)=${wr}$ 得 $F = ${total}$。`,
          vars: [
            { name: 'comb', value: String(combVal) },
            { name: 'F(L), F(R)', value: `${wl}, ${wr}` },
            { name: 'F(root)', value: String(total), changed: true, tone: 'emerald' },
          ],
        },
        badges: [
          { label: 'root', value: String(root), tone: 'emerald' },
          { label: 'F', value: String(total), tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'tree',
            nodes: makeTreeNodes(root, new Set(), new Set(), doneSet),
            auxLabel: '乘法原理',
            auxItems: [
              { value: `C=${combVal}`, tone: 'sky' },
              { value: `F(L)=${wl}`, tone: 'neutral' },
              { value: `F(R)=${wr}`, tone: 'neutral' },
              { value: `F=${total}`, tone: 'emerald' },
            ],
          },
        },
      });

      return total;
    };

    const allWays = dfs(nums);
    const ans = (allWays - 1n + MOD) % MOD;

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `(${allWays} - 1) % MOD = ${ans}`,
        caption: `总合法排列数 $F = ${allWays}$，减去原始排列本身得重排方案数 $${ans}$。`,
        vars: [
          { name: 'F(nums)', value: String(allWays) },
          { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
        ],
        returnValue: String(ans),
      },
      badges: [{ label: '重排方案数', value: String(ans), tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'tree',
          nodes: makeTreeNodes(null, new Set(), new Set(), doneSet),
          auxLabel: '结果',
          auxItems: [
            { value: `总计 ${allWays}`, tone: 'sky' },
            { value: `减原序列 -1`, tone: 'pink' },
            { value: `ans = ${ans}`, tone: 'emerald' },
          ],
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #1606 找到处理最多请求的服务器
// ============================================================================
const spec1606: V2ProblemSpec = {
  id: 1606,
  archetype: '有序集合 + 最小堆事件仿真',
  triggerCue: '看到「$k$ 台环形服务器按从 $i \\bmod k$ 起首个空闲分配、全忙丢弃，求处理最多请求的服务器」，优先想到**最小堆维护结束时刻 + 有序集合（或 0/1 BIT）做环形后继 `ceiling(i % k)`**。',
  summary: '繁忙池用小根堆按结束时刻 $\\text{end} \\le t$ 批量释放，空闲池用有序集合支持 $O(\\log k)$ 查询首个 $\\ge i \\bmod k$ 的空闲编号（找不到则环回取最小编号）。',
  timeTex: 'O(n \\log k)',
  spaceTex: 'O(k)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每个请求从 $i \\bmod k$ 环形扫描 $k$ 台服务器为什么超时？',
      lead: '请求数 $n$ 与服务器数 $k$ 均高达 $10^5$，最坏每条请求都扫满一整圈，总代价 $O(nk) \\approx 10^{10}$ 必然超时。',
      bullets: [
        '大量服务器处于忙碌状态时，线性扫描在重复跳过忙碌节点。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '查询起点每次都变：为什么普通堆撑不住空闲池？',
      lead: '分配规则要求从动态起点 $i \\bmod k$ 顺时针找首个空闲编号，不是固定的全局最小值；因此空闲池需要支持动态后继查询 `ceiling(i % k)` 与环回取首。',
      bullets: [
        '与此同时，繁忙池只需反复取出最早完工的服务器，恰好匹配按结束时刻排序的最小堆。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '繁忙最小堆批量放归 + 空闲有序集合环形后继',
      lead: '第 $i$ 个请求在时刻 $t = \\text{arrival}[i]$ 到达时，先将繁忙堆中所有满足 $\\text{end} \\le t$ 的服务器放回空闲集合；若空则丢弃，否则取 `ceiling(i % k)`（为空则取首元素）分配并入堆。',
      formula: '\\text{release}:\\; \\text{end}_s \\le \\text{arrival}_i, \\qquad s = \\operatorname{ceiling}(\\text{free},\\, i \\bmod k) \\;\\text{or}\\; \\min(\\text{free})',
      formulaCaption: '每台服务器每次请求至多经历一次出集合、入堆、出堆、入集合，均摊复杂度 $O(\\log k)$。',
      bullets: [
        'Go 无内置红黑树时，可用 0/1 树状数组前缀和 + 二进制倍增在 $O(\\log k)$ 内实现完全等价的 `ceiling` 与环回。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '释放条件必须含等号 `end <= t`',
      detail: '服务器在 `arrival[i] + load[i]` 时刻即恢复空闲并可同刻接新单；漏掉等号会在同刻衔接用例（如 `k=2, arrival=[1,2,3], load=[2,1,1]`）上误丢请求。',
    },
    {
      label: '`ceiling` 为空时必须环回取最小编号',
      detail: '若 `[i % k, k)` 内无空闲但 `[0, i % k)` 有空闲，必须绕回取空闲集合的最小元素而非丢弃请求。',
    },
    {
      label: '先批量释放再判空，且 `end` 防溢出',
      detail: '必须先弹出所有到期服务器再检查空闲池是否为空；`arrival + load` 可达 $2 \\times 10^9$，建议用 64 位整数。',
    },
  ],
  statement: {
    description: [
      '有 $k$ 台编号为 $0$ 到 $k-1$ 的服务器，每台同时只能处理一个请求。第 $i$ 个请求在严格递增时刻 $\\text{arrival}[i]$ 到达、耗时 $\\text{load}[i]$。',
      '请求优先分配给从 $i \\bmod k$ 起环形顺时针遇到的第一台空闲服务器；若全忙则丢弃。返回处理请求数最多的所有服务器编号。',
    ],
    examples: [
      { input: 'k = 3, arrival = [1,2,3,4,5], load = [5,2,3,3,3]', output: '[1]', explanation: '请求 3 绕过忙碌的 0 号落到 1 号，请求 4 丢弃；1 号处理 2 次最多。' },
      { input: 'k = 3, arrival = [1,2,3,4], load = [1,2,1,2]', output: '[0]', explanation: '0 号处理了请求 0 与请求 3，共 2 次最多。' },
    ],
    constraints: ['$1 \\le k \\le 10^5$', '$1 \\le \\text{arrival.length} = \\text{load.length} \\le 10^5$', '$1 \\le \\text{arrival}[i], \\text{load}[i] \\le 10^9$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'k', label: 'k =', widthClass: 'w-14', placeholder: '3' },
    { key: 'arrival', label: 'arrival =', widthClass: 'w-36', placeholder: '1, 2, 3, 4, 5' },
    { key: 'load', label: 'load =', widthClass: 'w-36', placeholder: '5, 2, 3, 3, 3' },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (k=3)', inputs: { k: '3', arrival: '1, 2, 3, 4, 5', load: '5, 2, 3, 3, 3' }, expectedReturn: '[1]' },
    { id: 'ex2', label: '示例 2 (k=3)', inputs: { k: '3', arrival: '1, 2, 3, 4', load: '1, 2, 1, 2' }, expectedReturn: '[0]' },
    { id: 'edge', label: '同刻释放边界', inputs: { k: '2', arrival: '1, 2, 3', load: '2, 1, 1' }, expectedReturn: '[0]' },
  ],
  invalidMessage: '请输入 k（1..8）与等长正整数数组 arrival（严格递增）和 load（1..8 项）。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func busiestServers(k int, arrival, load []int) []int {', 'entry'],
      ['    cnt := make([]int, k)', 'init', true],
      ['    free := newFreeBIT(k) // 0/1 BIT 维护空闲集合', undefined],
      ['    busy := &busyHeap{}   // 小根堆: {end, server}', undefined],
      ['    for i, t := range arrival {', undefined],
      ['        for busy.Len() > 0 && (*busy)[0][0] <= t {', 'release', true],
      ['            free.Add(heap.Pop(busy).([2]int)[1], 1)', undefined],
      ['        }', undefined],
      ['        if free.Total() == 0 { continue }', 'drop', true],
      ['        s := free.CeilingOrFirst(i % k)', 'assign', true],
      ['        free.Add(s, -1); cnt[s]++', undefined],
      ['        heap.Push(busy, [2]int{t + load[i], s})', undefined],
      ['    }', undefined],
      ['    best := slices.Max(cnt)', 'ret', true],
      ['    var ans []int', undefined],
      ['    for i, c := range cnt { if c == best { ans = append(ans, i) } }', undefined],
      ['    return ans', undefined],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['import heapq', undefined],
      ['from sortedcontainers import SortedList', undefined],
      ['class Solution:', undefined],
      ['    def busiestServers(self, k: int, arrival: List[int], load: List[int]) -> List[int]:', 'entry'],
      ['        cnt, free, busy = [0] * k, SortedList(range(k)), []', 'init', true],
      ['        for i, (t, d) in enumerate(zip(arrival, load)):', undefined],
      ['            while busy and busy[0][0] <= t:', 'release', true],
      ['                free.add(heapq.heappop(busy)[1])', undefined],
      ['            if not free: continue', 'drop', true],
      ['            j = free.bisect_left(i % k)', 'assign', true],
      ['            s = free.pop(0 if j == len(free) else j)', undefined],
      ['            cnt[s] += 1; heapq.heappush(busy, (t + d, s))', undefined],
      ['        best = max(cnt)', 'ret', true],
      ['        return [i for i, c in enumerate(cnt) if c == best]', undefined],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    vector<int> busiestServers(int k, vector<int>& arrival, vector<int>& load) {', 'entry'],
      ['        vector<int> cnt(k, 0); set<int> freeIds;', 'init', true],
      ['        for (int i = 0; i < k; ++i) freeIds.insert(i);', undefined],
      ['        priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<>> busy;', undefined],
      ['        for (int i = 0; i < (int)arrival.size(); ++i) {', undefined],
      ['            long long t = arrival[i];', undefined],
      ['            while (!busy.empty() && busy.top().first <= t) { freeIds.insert(busy.top().second); busy.pop(); }', 'release', true],
      ['            if (freeIds.empty()) continue;', 'drop', true],
      ['            auto it = freeIds.lower_bound(i % k); if (it == freeIds.end()) it = freeIds.begin();', 'assign', true],
      ['            int s = *it; freeIds.erase(it); cnt[s]++; busy.push({t + load[i], s});', undefined],
      ['        }', undefined],
      ['        int best = *max_element(cnt.begin(), cnt.end()); vector<int> ans;', 'ret', true],
      ['        for (int i = 0; i < k; ++i) if (cnt[i] == best) ans.push_back(i);', undefined],
      ['        return ans;', undefined],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public List<Integer> busiestServers(int k, int[] arrival, int[] load) {', 'entry'],
      ['        int[] cnt = new int[k]; TreeSet<Integer> free = new TreeSet<>();', 'init', true],
      ['        for (int i = 0; i < k; i++) free.add(i);', undefined],
      ['        PriorityQueue<long[]> busy = new PriorityQueue<>(Comparator.comparingLong(a -> a[0]));', undefined],
      ['        for (int i = 0; i < arrival.length; i++) {', undefined],
      ['            long t = arrival[i];', undefined],
      ['            while (!busy.isEmpty() && busy.peek()[0] <= t) free.add((int) busy.poll()[1]);', 'release', true],
      ['            if (free.isEmpty()) continue;', 'drop', true],
      ['            Integer s = free.ceiling(i % k); if (s == null) s = free.first();', 'assign', true],
      ['            free.remove(s); cnt[s]++; busy.offer(new long[]{t + load[i], s});', undefined],
      ['        }', undefined],
      ['        int best = Arrays.stream(cnt).max().getAsInt(); List<Integer> ans = new ArrayList<>();', 'ret', true],
      ['        for (int i = 0; i < k; i++) if (cnt[i] == best) ans.add(i);', undefined],
      ['        return ans;', undefined],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const k = parseIntStrict(inputs.k, 1, 8);
    const arrival = parseIntList(inputs.arrival, 1, 8, 1, 1_000_000_000);
    const load = parseIntList(inputs.load, 1, 8, 1, 1_000_000_000);
    if (k === null || !arrival || !load || arrival.length !== load.length) return [];
    for (let i = 1; i < arrival.length; i++) {
      if (arrival[i] <= arrival[i - 1]) return [];
    }

    const cnt = new Array<number>(k).fill(0);
    const free = Array.from({ length: k }, (_, i) => i);
    const busy: { end: number; s: number }[] = [];
    const sortBusy = () => busy.sort((a, b) => a.end - b.end || a.s - b.s);
    const makeAux = (highlightSrv?: number, tone?: MathStateTone) =>
      cnt.map((c, s) => ({
        value: `S${s}:${c}${free.includes(s) ? '(闲)' : '(忙)'}`,
        tone: s === highlightSrv ? tone : free.includes(s) ? 'sky' : 'neutral',
      }));
    const makeBusyHeap = (highlightSrv?: number, tone?: MathStateTone) =>
      buildHeapNodes(
        busy.map((b, idx) => ({
          label: `S${b.s}`,
          sub: `t=${b.end}`,
          tone: b.s === highlightSrv ? tone : idx === 0 ? 'sky' : 'neutral',
          pointer: idx === 0 ? 'minEnd' : undefined,
        })),
        '空',
        '全空闲'
      );

    const steps: V2TraceFrame[] = [];
    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `k=${k}, n=${arrival.length}`,
        caption: `共有 $${k}$ 台服务器与 $${arrival.length}$ 个请求，初始所有服务器空闲。`,
        vars: [
          { name: 'k', value: String(k), tone: 'sky' },
          { name: 'requests', value: String(arrival.length) },
        ],
      },
      badges: [{ label: '空闲池', value: `{${free.join(',')}}`, tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'heap',
          nodes: makeBusyHeap(),
          auxLabel: '服务器状态',
          auxItems: makeAux(),
        },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化双结构',
        lineKey: 'init',
        inlay: `free={${free.join(',')}}, busy=[]`,
        caption: `初始化有序空闲集合 $\\{${free.join(', ')}\\}$ 与按结束时刻排序的繁忙最小堆。`,
        vars: [
          { name: 'free', value: `{${free.join(', ')}}`, changed: true, tone: 'sky' },
          { name: 'cnt', value: formatIntArray(cnt) },
        ],
      },
      badges: [{ label: 'busy 堆', value: '0 台' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'heap',
          nodes: makeBusyHeap(),
          auxLabel: '服务器计数',
          auxItems: makeAux(),
        },
      },
    });

    for (let i = 0; i < arrival.length; i++) {
      const t = arrival[i];
      const d = load[i];
      const released: number[] = [];
      sortBusy();
      while (busy.length > 0 && busy[0].end <= t) {
        const top = busy.shift()!;
        free.push(top.s);
        free.sort((a, b) => a - b);
        released.push(top.s);
      }

      if (released.length > 0) {
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `t=${t} 批量释放`,
            lineKey: 'release',
            inlay: `释放 S${released.join(', S')}`,
            caption: `请求 $${i}$ 于时刻 $t = ${t}$ 到达，繁忙堆中满足 $\\text{end} \\le ${t}$ 的服务器 $[${released.join(', ')}]$ 批量回归空闲池。`,
            vars: [
              { name: 't', value: String(t), tone: 'sky' },
              { name: 'released', value: formatIntArray(released), changed: true, tone: 'emerald' },
              { name: 'free', value: `{${free.join(', ')}}`, changed: true, tone: 'sky' },
            ],
          },
          badges: [
            { label: 't', value: String(t), tone: 'sky' },
            { label: 'free', value: `{${free.join(',')}}`, tone: 'emerald' },
          ],
          visual: {
            engine: 'tree-heap',
            props: {
              mode: 'heap',
              nodes: makeBusyHeap(),
              auxLabel: '服务器计数',
              auxItems: makeAux(released[0], 'emerald'),
            },
          },
        });
      }

      if (free.length === 0) {
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `请求 ${i} 丢弃`,
            lineKey: 'drop',
            inlay: `t=${t}, free 为空 -> 丢弃`,
            caption: `时刻 $t = ${t}$ 所有服务器均忙碌，请求 $${i}$ 直接舍弃。`,
            vars: [
              { name: 'i', value: String(i) },
              { name: 't', value: String(t) },
              { name: '动作', value: '全忙丢弃', changed: true, tone: 'pink' },
            ],
          },
          badges: [
            { label: 'req', value: `#${i} (t=${t})`, tone: 'pink' },
            { label: '状态', value: '丢弃', tone: 'pink' },
          ],
          visual: {
            engine: 'tree-heap',
            props: {
              mode: 'heap',
              nodes: makeBusyHeap(busy[0]?.s, 'pink'),
              auxLabel: '服务器计数',
              auxItems: makeAux(),
            },
          },
        });
        continue;
      }

      const want = i % k;
      let idx = free.findIndex((x) => x >= want);
      const wrapped = idx === -1;
      if (wrapped) idx = 0;
      const s = free.splice(idx, 1)[0];
      cnt[s]++;
      busy.push({ end: t + d, s });
      sortBusy();

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `分配 req ${i} → S${s}`,
          lineKey: 'assign',
          inlay: `want=${want} -> S${s}, end=${t + d}`,
          caption: `请求 $${i}$（$t=${t}, \\text{load}=${d}$）目标起点 $i \\bmod k = ${want}$，${
            wrapped ? '右侧无空闲环回取最小编号' : '有序集合 `ceiling` 命中'
          }服务器 $S_${s}$，入堆至时刻 $${t + d}$。`,
          vars: [
            { name: 'i % k', value: String(want) },
            { name: '命中服务器', value: `S${s}`, changed: true, tone: 'emerald' },
            { name: 'end', value: String(t + d), changed: true, tone: 'sky' },
            { name: 'cnt', value: formatIntArray(cnt) },
          ],
        },
        badges: [
          { label: 'req', value: `#${i} (t=${t})`, tone: 'sky' },
          { label: '分配', value: `S${s}→t=${t + d}`, tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'heap',
            nodes: makeBusyHeap(s, 'emerald'),
            auxLabel: '服务器计数',
            auxItems: makeAux(s, 'emerald'),
          },
        },
      });
    }

    const best = Math.max(...cnt);
    const ans: number[] = [];
    for (let s = 0; s < k; s++) if (cnt[s] === best) ans.push(s);
    const ansStr = formatIntArray(ans);

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `max=${best}, return ${ansStr}`,
        caption: `最高请求处理数为 $${best}$，最繁忙服务器列表为 $${ansStr}$。`,
        vars: [
          { name: 'best', value: String(best) },
          { name: 'ans', value: ansStr, changed: true, tone: 'emerald' },
        ],
        returnValue: ansStr,
      },
      badges: [
        { label: '最高次数', value: String(best), tone: 'sky' },
        { label: '最繁忙', value: ansStr, tone: 'emerald' },
      ],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'heap',
          nodes: makeBusyHeap(),
          auxLabel: '最终计数',
          auxItems: cnt.map((c, s) => ({
            value: `S${s}:${c}`,
            tone: c === best ? 'emerald' : 'neutral',
          })),
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #1882 使用服务器处理任务
// ============================================================================
const spec1882: V2ProblemSpec = {
  id: 1882,
  archetype: '双堆事件驱动仿真',
  triggerCue: '看到「任务逐秒到达、优先选 $(权重, 下标)$ 最小空闲服务器，全忙则等最早完工机」，优先想到**双堆事件驱动**：`free` 小根堆管挑选序，`busy` 小根堆管完工时间跳跃。',
  summary: '维护 `free` 小根堆 $(w, \\text{idx})$ 与 `busy` 小根堆 $(\\text{end}, w, \\text{idx})$；无空闲时直接将时钟跳至 `busy` 堆顶，再批量释放与批量配对。',
  timeTex: 'O((n + m) \\log n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '逐秒推进时钟或每任务扫全服务器为什么超时？',
      lead: '服务器与任务数均达 $2 \\times 10^5$、单任务耗时达 $2 \\times 10^5$，串行完工时刻可达 $4 \\times 10^{10}$ 秒，逐秒模拟或 $O(nm)$ 扫描都会彻底超时。',
      bullets: [
        '相邻关键事件之间的大段空白时间没有任何状态变化，应当一步跨过。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '同一个服务器集合，两种访问顺序 $\\implies$ 双优先队列',
      lead: '分配时只看空闲机中 $(w, \\text{idx})$ 字典序最小者；释放时只看忙碌机中完工时刻 $\\text{end}$ 最早者。让每台机器在两个小根堆之间迁移即可各自保持 $O(\\log n)$。',
      bullets: [
        '释放条件必须用 $\\text{end} \\le t$ 并循环弹空，保证同刻多台完工机一起归队。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '空堆跳完工时刻，有闲跳下个任务到达时刻',
      lead: '若 `free` 为空则令 $t = \\max(t, \\text{busy}[0].\\text{end})$ 直接跳至下次释放；批量放回后对所有已到达任务 $i \\le t$ 批量分配；仍有闲机再跳至 $t = \\max(t, i)$。',
      formula: 't \\leftarrow \\begin{cases} \\max(t,\\, \\text{busy}[0].\\text{end}) & \\text{if } \\text{free} = \\emptyset \\\\ \\max(t,\\, i) & \\text{if } \\text{free} \\ne \\emptyset \\end{cases}',
      formulaCaption: '每个任务只触发常数次堆迁移，事件总数 $O(n + m)$，总复杂度 $O((n+m)\\log n)$。',
      bullets: [
        '时钟 $t$ 与完工时刻可能高达 $4 \\times 10^{10}$，必须全程使用 64 位整数。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '时间戳超过 32 位整数上限',
      detail: '单机串行 $2 \\times 10^5$ 个耗时 $2 \\times 10^5$ 的任务会达到 $4 \\times 10^{10}$，Java/C++ 必须用 `long` / `long long`。',
    },
    {
      label: '同刻释放与分配都必须是循环批量处理',
      detail: '同一时刻可能多台服务器同时完工且多项任务同时排队，必须用 `while` 循环而非 `if` 处理完当前时刻的全部事件。',
    },
    {
      label: '不得提前分配尚未到达的任务',
      detail: '分配循环必须检查 `i <= t`，第 $i$ 项任务最早只能在第 $i$ 秒开始。',
    },
  ],
  statement: {
    description: [
      '给你长度为 $n$ 的服务器权重数组 $\\text{servers}$ 与长度为 $m$ 的任务耗时数组 $\\text{tasks}$。第 $j$ 项任务在第 $j$ 秒到达。',
      '每次为空闲服务器中 $(权重, 下标)$ 最小者分配当前最早到达的等待任务；若无空闲则等待最早完工的服务器。返回每项任务分配的服务器下标数组。',
    ],
    examples: [
      { input: 'servers = [3,3,2], tasks = [1,2,3,2,1,2]', output: '[2, 2, 0, 2, 1, 2]', explanation: '2 号权重最小反复在 0、1、3、5 秒被复用。' },
      { input: 'servers = [5,1,4,3,2], tasks = [2,1,2,4,5,2,1]', output: '[1, 4, 1, 4, 1, 3, 2]', explanation: '1 号和 4 号权重最轻，优先承接任务。' },
    ],
    constraints: ['$1 \\le n, m \\le 2 \\times 10^5$', '$1 \\le \\text{servers}[i], \\text{tasks}[j] \\le 2 \\times 10^5$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'servers', label: 'servers =', widthClass: 'w-32', placeholder: '3, 3, 2' },
    { key: 'tasks', label: 'tasks =', widthClass: 'w-36', placeholder: '1, 2, 3, 2, 1, 2' },
  ],
  presets: [
    { id: 'ex1', label: '示例 1', inputs: { servers: '3, 3, 2', tasks: '1, 2, 3, 2, 1, 2' }, expectedReturn: '[2, 2, 0, 2, 1, 2]' },
    { id: 'ex2', label: '示例 2', inputs: { servers: '5, 1, 4, 3, 2', tasks: '2, 1, 2, 4, 5, 2, 1' }, expectedReturn: '[1, 4, 1, 4, 1, 3, 2]' },
    { id: 'edge', label: '单机时间跳跃', inputs: { servers: '1', tasks: '5, 2, 1' }, expectedReturn: '[0, 0, 0]' },
  ],
  invalidMessage: '请输入合法正整数数组 servers（1..8 项）与 tasks（1..8 项）。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func assignTasks(servers, tasks []int) []int {', 'entry'],
      ['    free := make(srvHeap, len(servers))', 'init', true],
      ['    for i, w := range servers { free[i] = [2]int{w, i} }', undefined],
      ['    heap.Init(&free); busy := &taskHeap{}', undefined],
      ['    ans := make([]int, len(tasks))', undefined],
      ['    for i, t := 0, 0; i < len(tasks); {', undefined],
      ['        if free.Len() == 0 { t = max(t, (*busy)[0][0]) }', 'jump', true],
      ['        for busy.Len() > 0 && (*busy)[0][0] <= t {', 'release', true],
      ['            top := heap.Pop(busy).([3]int); heap.Push(&free, [2]int{top[1], top[2]})', undefined],
      ['        }', undefined],
      ['        for free.Len() > 0 && i < len(tasks) && i <= t {', 'assign', true],
      ['            s := heap.Pop(&free).([2]int); ans[i] = s[1]', undefined],
      ['            heap.Push(busy, [3]int{t + tasks[i], s[0], s[1]}); i++', undefined],
      ['        }', undefined],
      ['        if i < len(tasks) && free.Len() > 0 { t = max(t, i) }', undefined],
      ['    }', undefined],
      ['    return ans', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['import heapq', undefined],
      ['class Solution:', undefined],
      ['    def assignTasks(self, servers: List[int], tasks: List[int]) -> List[int]:', 'entry'],
      ['        free = [(w, i) for i, w in enumerate(servers)]; heapq.heapify(free)', 'init', true],
      ['        busy, m, ans, i, t = [], len(tasks), [0] * len(tasks), 0, 0', undefined],
      ['        while i < m:', undefined],
      ['            if not free: t = max(t, busy[0][0])', 'jump', true],
      ['            while busy and busy[0][0] <= t:', 'release', true],
      ['                _, w, idx = heapq.heappop(busy); heapq.heappush(free, (w, idx))', undefined],
      ['            while free and i < m and i <= t:', 'assign', true],
      ['                w, idx = heapq.heappop(free); ans[i] = idx', undefined],
      ['                heapq.heappush(busy, (t + tasks[i], w, idx)); i += 1', undefined],
      ['            if i < m and free: t = max(t, i)', undefined],
      ['        return ans', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    vector<int> assignTasks(vector<int>& servers, vector<int>& tasks) {', 'entry'],
      ['        priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> freeH;', 'init', true],
      ['        for (int i = 0; i < (int)servers.size(); ++i) freeH.emplace(servers[i], i);', undefined],
      ['        priority_queue<tuple<long long,int,int>, vector<tuple<long long,int,int>>, greater<>> busy;', undefined],
      ['        int m = tasks.size(), i = 0; long long t = 0; vector<int> ans(m);', undefined],
      ['        while (i < m) {', undefined],
      ['            if (freeH.empty()) t = max(t, get<0>(busy.top()));', 'jump', true],
      ['            while (!busy.empty() && get<0>(busy.top()) <= t) { auto [ft,w,idx]=busy.top(); busy.pop(); freeH.emplace(w,idx); }', 'release', true],
      ['            while (!freeH.empty() && i < m && i <= t) { auto [w,idx]=freeH.top(); freeH.pop(); ans[i]=idx; busy.emplace(t+tasks[i],w,idx); i++; }', 'assign', true],
      ['            if (i < m && !freeH.empty()) t = max(t, (long long)i);', undefined],
      ['        }', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public int[] assignTasks(int[] servers, int[] tasks) {', 'entry'],
      ['        PriorityQueue<int[]> free = new PriorityQueue<>((a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);', 'init', true],
      ['        for (int i = 0; i < servers.length; i++) free.offer(new int[]{servers[i], i});', undefined],
      ['        PriorityQueue<long[]> busy = new PriorityQueue<>(Comparator.comparingLong(a -> a[0]));', undefined],
      ['        int m = tasks.length, i = 0; long t = 0; int[] ans = new int[m];', undefined],
      ['        while (i < m) {', undefined],
      ['            if (free.isEmpty()) t = Math.max(t, busy.peek()[0]);', 'jump', true],
      ['            while (!busy.isEmpty() && busy.peek()[0] <= t) { long[] x = busy.poll(); free.offer(new int[]{(int)x[1], (int)x[2]}); }', 'release', true],
      ['            while (!free.isEmpty() && i < m && i <= t) { int[] s = free.poll(); ans[i] = s[1]; busy.offer(new long[]{t + tasks[i], s[0], s[1]}); i++; }', 'assign', true],
      ['            if (i < m && !free.isEmpty()) t = Math.max(t, (long) i);', undefined],
      ['        }', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const servers = parseIntList(inputs.servers, 1, 8, 1, 200000);
    const tasks = parseIntList(inputs.tasks, 1, 8, 1, 200000);
    if (!servers || !tasks) return [];

    const m = tasks.length;
    const free = servers.map((w, idx) => ({ w, idx }));
    const sortFree = () => free.sort((a, b) => a.w - b.w || a.idx - b.idx);
    sortFree();
    const busy: { end: number; w: number; idx: number }[] = [];
    const sortBusy = () => busy.sort((a, b) => a.end - b.end || a.w - b.w || a.idx - b.idx);
    const ans: (number | null)[] = new Array<number | null>(m).fill(null);

    const makeFreeHeap = (hlIdx?: number, tone?: MathStateTone) =>
      free.length > 0
        ? buildHeapNodes(
            free.map((s, k) => ({
              label: `S${s.idx}`,
              sub: `w=${s.w}`,
              tone: s.idx === hlIdx ? tone : k === 0 ? 'sky' : 'neutral',
              pointer: k === 0 ? 'top' : undefined,
            }))
          )
        : buildHeapNodes(
            busy.map((b, k) => ({
              label: `S${b.idx}`,
              sub: `t=${b.end}`,
              tone: k === 0 ? 'pink' : 'neutral',
              pointer: k === 0 ? 'nextFree' : undefined,
            })),
            '空',
            '无闲机'
          );

    const makeAux = (curTask?: number) => [
      ...busy.map((b) => ({ value: `忙S${b.idx}→${b.end}`, tone: 'pink' as MathStateTone })),
      ...ans.map((v, k) => ({
        value: `T${k}:${v === null ? '?' : `S${v}`}`,
        tone: (k === curTask ? 'emerald' : v !== null ? 'sky' : 'neutral') as MathStateTone,
      })),
    ];

    const steps: V2TraceFrame[] = [];
    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `n=${servers.length}, m=${m}`,
        caption: `共 $${servers.length}$ 台服务器（权重 $[${servers.join(', ')}]$）与 $${m}$ 项任务（耗时 $[${tasks.join(', ')}]$）。`,
        vars: [
          { name: 'servers', value: formatIntArray(servers) },
          { name: 'tasks', value: formatIntArray(tasks) },
        ],
      },
      badges: [{ label: 't', value: '0', tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'heap', nodes: makeFreeHeap(), auxLabel: '任务分配', auxItems: makeAux() },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '建立空闲堆',
        lineKey: 'init',
        inlay: `堆顶 S${free[0].idx} (w=${free[0].w})`,
        caption: `按 $(w, \\text{idx})$ 建立 ` + '`free`' + ` 小根堆，当前最优空闲机为 $S_${free[0].idx}$（权重 $${free[0].w}$）。`,
        vars: [
          { name: 'free 堆顶', value: `(w=${free[0].w}, S${free[0].idx})`, changed: true, tone: 'sky' },
          { name: 't', value: '0' },
        ],
      },
      badges: [
        { label: 'free', value: String(free.length), tone: 'sky' },
        { label: 'busy', value: '0' },
      ],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'heap', nodes: makeFreeHeap(free[0].idx, 'sky'), auxLabel: '任务分配', auxItems: makeAux() },
      },
    });

    let i = 0;
    let t = 0;
    while (i < m) {
      if (free.length === 0) {
        sortBusy();
        const prevT = t;
        t = Math.max(t, busy[0].end);
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: '时间跳跃',
            lineKey: 'jump',
            inlay: `t: ${prevT} -> ${t}`,
            caption: `全部服务器均忙，时钟直接从 $${prevT}$ 跳至 ` + '`busy`' + ` 堆顶最早完工时刻 $t = ${t}$。`,
            vars: [
              { name: 't', value: String(t), changed: true, tone: 'pink' },
              { name: 'nextFree', value: `S${busy[0].idx} @ ${busy[0].end}`, tone: 'pink' },
            ],
          },
          badges: [
            { label: '时间跳至', value: `t=${t}`, tone: 'pink' },
            { label: '待分配', value: `T${i}` },
          ],
          visual: {
            engine: 'tree-heap',
            props: { mode: 'heap', nodes: makeFreeHeap(), auxLabel: '忙碌池 & 答案', auxItems: makeAux() },
          },
        });
      }

      sortBusy();
      const released: number[] = [];
      while (busy.length > 0 && busy[0].end <= t) {
        const top = busy.shift()!;
        free.push({ w: top.w, idx: top.idx });
        released.push(top.idx);
      }
      if (released.length > 0) {
        sortFree();
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `t=${t} 批量释放`,
            lineKey: 'release',
            inlay: `释放 S${released.join(', S')}`,
            caption: `时刻 $t = ${t}$，将所有完工时刻 $\\le ${t}$ 的服务器 $[${released.join(', ')}]$ 批量弹回 ` + '`free`' + ` 小根堆。`,
            vars: [
              { name: 't', value: String(t) },
              { name: '释放', value: formatIntArray(released), changed: true, tone: 'emerald' },
              { name: 'free 堆顶', value: `S${free[0].idx} (w=${free[0].w})`, tone: 'sky' },
            ],
          },
          badges: [
            { label: 't', value: String(t), tone: 'sky' },
            { label: 'free', value: String(free.length), tone: 'emerald' },
          ],
          visual: {
            engine: 'tree-heap',
            props: { mode: 'heap', nodes: makeFreeHeap(released[0], 'emerald'), auxLabel: '忙碌池 & 答案', auxItems: makeAux() },
          },
        });
      }

      while (free.length > 0 && i < m && i <= t) {
        sortFree();
        const s = free.shift()!;
        ans[i] = s.idx;
        const finish = t + tasks[i];
        busy.push({ end: finish, w: s.w, idx: s.idx });
        sortBusy();

        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `分配 T${i} → S${s.idx}`,
            lineKey: 'assign',
            inlay: `t=${t}: T${i}(耗时${tasks[i]}) -> S${s.idx}, 完工=${finish}`,
            caption: `时刻 $t = ${t}$，弹出最优空闲机 $S_${s.idx}$（权重 $${s.w}$）执行任务 $T_${i}$（耗时 $${tasks[i]}$），压入 ` + '`busy`' + ` 堆至时刻 $${finish}$。`,
            vars: [
              { name: 't', value: String(t) },
              { name: '任务', value: `T${i} (耗时 ${tasks[i]})`, changed: true, tone: 'sky' },
              { name: '分配机', value: `S${s.idx} → t=${finish}`, changed: true, tone: 'emerald' },
            ],
          },
          badges: [
            { label: 't', value: String(t), tone: 'sky' },
            { label: '分配', value: `T${i}→S${s.idx}`, tone: 'emerald' },
          ],
          visual: {
            engine: 'tree-heap',
            props: { mode: 'heap', nodes: makeFreeHeap(), auxLabel: '忙碌池 & 答案', auxItems: makeAux(i) },
          },
        });
        i++;
      }

      if (i < m && free.length > 0) {
        t = Math.max(t, i);
      }
    }

    const finalAns = ans.map((v) => v ?? 0);
    const ansStr = formatIntArray(finalAns);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${ansStr}`,
        caption: `全部 $${m}$ 项任务分配完成，返回结果数组 $${ansStr}$。`,
        vars: [{ name: 'ans', value: ansStr, changed: true, tone: 'emerald' }],
        returnValue: ansStr,
      },
      badges: [{ label: '分配结果', value: ansStr, tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'heap',
          nodes: makeFreeHeap(),
          auxLabel: '最终结果',
          auxItems: finalAns.map((v, idx) => ({ value: `T${idx}:S${v}`, tone: 'emerald' })),
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #2058 找出临界点之间的最小和最大距离
// ============================================================================
const spec2058: V2ProblemSpec = {
  id: 2058,
  archetype: '链表三指针单遍扫描',
  triggerCue: '看到「链表中局部极大/极小值节点（临界点）两两之间的最小与最大距离」，优先想到**最大距离必在首尾临界点、最小距离必在相邻临界点**，三指针 + 三标量一次遍历 $O(1)$ 空间求解。',
  summary: '维护三指针 `prev, curr, nxt` 与三个标量 `first, last, minGap`：每命中严格局部极值即更新最小相邻间距与最近位置，遍历结束返回 `[minGap, last - first]`。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '记录所有临界点下标再枚举所有点对为什么多余？',
      lead: '临界点按链表顺序天然严格递增 $p_1 < p_2 < \\dots < p_k$；若枚举全部 $\\binom{k}{2}$ 对求极值需 $O(k^2)$，既费时间又需 $O(n)$ 额外数组。',
      bullets: [
        '有序序列的极值距离完全由首尾与相邻差决定，无需两两比较。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '首尾锁死最大距离，相邻锁死最小距离',
      lead: '显然最大距离必为 $p_k - p_1$；而跨越中间临界点的距离满足 $p_l - p_i = (p_j - p_i) + (p_l - p_j)$，只会更大，故最小距离必出现在相邻临界点之间。',
      bullets: [
        '因此无需保存整个下标列表，只需维护 `first`、`last`、`minGap` 三个标量即可。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '三指针滑窗判定严格极值，单遍 $O(n)$ / $O(1)$ 收尾',
      lead: '从第 $2$ 个节点起同步推进 `prev, curr, nxt`（直到 `curr.next == null`），严格大于或严格小于左右邻居即为临界点；遍历结束后若 `minGap` 未被更新则不足两点返回 `[-1, -1]`。',
      formula: '\\text{minDist} = \\min_{1 \\le i < k}(p_{i+1} - p_i), \\qquad \\text{maxDist} = p_k - p_1',
      formulaCaption: '平台节点（与前驱或后继相等）不满足严格不等式，自动被排除。',
      bullets: [
        '避免使用 `(curr - prev) * (curr - nxt) > 0`，防止大值域下 32 位整数相乘溢出。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须严格大于或严格小于',
      detail: '与邻居相等的平台点（如 `[2,3,3,2]`）不是临界点，必须用严格 `<` / `>` 判定。',
    },
    {
      label: '首尾节点绝不是临界点',
      detail: '循环从第 2 个节点开始并在 `curr.next == null` 处终止，天然跳过缺少一侧邻居的首尾节点。',
    },
    {
      label: '临界点不足 2 个返回 `[-1, -1]`',
      detail: '长度 $n = 2$ 或仅命中 $1$ 个临界点时 `minGap` 保持哨兵值 $\\infty$，需返回 `[-1, -1]`。',
    },
  ],
  statement: {
    description: [
      '链表中的**临界点**定义为严格大于或严格小于其前驱与后继节点值的节点（首尾节点不计）。',
      '给你链表 `head`，返回 `[minDistance, maxDistance]` 表示任意两不同临界点间的最小与最大距离；若临界点少于 $2$ 个，返回 `[-1, -1]`。',
    ],
    examples: [
      { input: 'head = [3,1]', output: '[-1, -1]', explanation: '只有 2 个节点，不存在临界点。' },
      { input: 'head = [5,3,1,2,5,1,2]', output: '[1, 3]', explanation: '临界点位于第 3、5、6 号节点，最小距离 $6-5=1$，最大距离 $6-3=3$。' },
      { input: 'head = [1,3,2,2,3,2,2,2,7]', output: '[3, 3]', explanation: '临界点位于第 2、5 号节点，最小与最大距离均为 $3$。' },
    ],
    constraints: ['$2 \\le n \\le 10^5$', '$1 \\le \\text{Node.val} \\le 10^5$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'head', label: 'head =', widthClass: 'w-48', placeholder: '5, 3, 1, 2, 5, 1, 2' },
  ],
  presets: [
    { id: 'ex1', label: '[3,1]', inputs: { head: '3, 1' }, expectedReturn: '[-1, -1]' },
    { id: 'ex2', label: '[5,3,1,2,5,1,2]', inputs: { head: '5, 3, 1, 2, 5, 1, 2' }, expectedReturn: '[1, 3]' },
    { id: 'ex3', label: '含平台 [1,3,2,2,3...]', inputs: { head: '1, 3, 2, 2, 3, 2, 2, 2, 7' }, expectedReturn: '[3, 3]' },
  ],
  invalidMessage: '请输入 2..10 个正整数表示链表 head。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func nodesBetweenCriticalPoints(head *ListNode) []int {', 'entry'],
      ['    first, last, minGap := 0, 0, math.MaxInt', 'init', true],
      ['    prev, curr := head, head.Next', undefined],
      ['    for i := 2; curr.Next != nil; i++ {', 'loop'],
      ['        nxt := curr.Next', undefined],
      ['        if (curr.Val > prev.Val && curr.Val > nxt.Val) || (curr.Val < prev.Val && curr.Val < nxt.Val) {', 'check', true],
      ['            if first == 0 { first = i } else if i-last < minGap { minGap = i - last }', 'hit', true],
      ['            last = i', undefined],
      ['        }', undefined],
      ['        prev, curr = curr, nxt', undefined],
      ['    }', undefined],
      ['    if minGap == math.MaxInt { return []int{-1, -1} }', 'ret', true],
      ['    return []int{minGap, last - first}', undefined],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def nodesBetweenCriticalPoints(self, head: Optional[ListNode]) -> List[int]:', 'entry'],
      ['        first = last = 0; min_gap = float("inf")', 'init', true],
      ['        prev, curr, i = head, head.next, 2', undefined],
      ['        while curr.next:', 'loop'],
      ['            nxt = curr.next', undefined],
      ['            if (curr.val > prev.val and curr.val > nxt.val) or (curr.val < prev.val and curr.val < nxt.val):', 'check', true],
      ['                if first == 0: first = i', 'hit', true],
      ['                else: min_gap = min(min_gap, i - last)', undefined],
      ['                last = i', undefined],
      ['            prev, curr, i = curr, nxt, i + 1', undefined],
      ['        return [-1, -1] if min_gap == float("inf") else [min_gap, last - first]', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    vector<int> nodesBetweenCriticalPoints(ListNode* head) {', 'entry'],
      ['        int first = 0, last = 0, minGap = INT_MAX;', 'init', true],
      ['        ListNode *prev = head, *curr = head->next;', undefined],
      ['        for (int i = 2; curr->next; ++i) {', 'loop'],
      ['            ListNode *nxt = curr->next;', undefined],
      ['            if ((curr->val > prev->val && curr->val > nxt->val) || (curr->val < prev->val && curr->val < nxt->val)) {', 'check', true],
      ['                if (first == 0) first = i; else minGap = min(minGap, i - last);', 'hit', true],
      ['                last = i;', undefined],
      ['            }', undefined],
      ['            prev = curr; curr = nxt;', undefined],
      ['        }', undefined],
      ['        return minGap == INT_MAX ? vector<int>{-1, -1} : vector<int>{minGap, last - first};', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public int[] nodesBetweenCriticalPoints(ListNode head) {', 'entry'],
      ['        int first = 0, last = 0, minGap = Integer.MAX_VALUE;', 'init', true],
      ['        ListNode prev = head, curr = head.next;', undefined],
      ['        for (int i = 2; curr.next != null; i++) {', 'loop'],
      ['            ListNode nxt = curr.next;', undefined],
      ['            if ((curr.val > prev.val && curr.val > nxt.val) || (curr.val < prev.val && curr.val < nxt.val)) {', 'check', true],
      ['                if (first == 0) first = i; else minGap = Math.min(minGap, i - last);', 'hit', true],
      ['                last = i;', undefined],
      ['            }', undefined],
      ['            prev = curr; curr = nxt;', undefined],
      ['        }', undefined],
      ['        return minGap == Integer.MAX_VALUE ? new int[]{-1, -1} : new int[]{minGap, last - first};', 'ret', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const vals = parseIntList(inputs.head, 2, 10, 1, 100000);
    if (!vals) return [];

    const n = vals.length;
    const criticals: number[] = [];
    const makeListNodes = (currIdx: number | null): TreeHeapNode[] =>
      vals.map((v, idx) => {
        const pos = idx + 1;
        const isCrit = criticals.includes(pos);
        let tone: MathStateTone = isCrit ? 'emerald' : 'neutral';
        let pointer: string | undefined;
        if (currIdx !== null) {
          if (idx === currIdx) {
            tone = isCrit ? 'emerald' : 'sky';
            pointer = 'curr';
          } else if (idx === currIdx - 1) {
            pointer = 'prev';
          } else if (idx === currIdx + 1) {
            pointer = 'nxt';
          }
        }
        return {
          id: `l-${idx}`,
          label: String(v),
          sub: `#${pos}`,
          tone,
          pointer,
        };
      });

    const steps: V2TraceFrame[] = [];
    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `n=${n}`,
        caption: `传入长度为 $${n}$ 的单链表 $[${vals.join(' \\to ')}]$，准备三指针单遍识别所有临界点。`,
        vars: [{ name: 'n', value: String(n), tone: 'sky' }],
      },
      badges: [{ label: '节点数', value: String(n), tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'list', nodes: makeListNodes(null), auxLabel: '临界点', auxItems: [{ value: '暂无' }] },
      },
    });

    let first = 0;
    let last = 0;
    let minGap = Infinity;

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化三标量',
        lineKey: 'init',
        inlay: 'first=0, last=0, minGap=∞',
        caption: `初始化 ` + '`first = last = 0, minGap = ∞`' + `，从第 $2$ 个节点开始滑动三指针。`,
        vars: [
          { name: 'first / last', value: '0 / 0', changed: true, tone: 'sky' },
          { name: 'minGap', value: '∞', changed: true, tone: 'sky' },
        ],
      },
      badges: [
        { label: 'first', value: '0' },
        { label: 'minGap', value: '∞' },
      ],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'list', nodes: makeListNodes(n >= 3 ? 1 : null), auxLabel: '临界点', auxItems: [{ value: '暂无' }] },
      },
    });

    for (let idx = 1; idx < n - 1; idx++) {
      const pos = idx + 1;
      const pv = vals[idx - 1];
      const cv = vals[idx];
      const nv = vals[idx + 1];
      const isMax = cv > pv && cv > nv;
      const isMin = cv < pv && cv < nv;
      const isCrit = isMax || isMin;

      if (isCrit) {
        criticals.push(pos);
        if (first === 0) {
          first = pos;
        } else {
          minGap = Math.min(minGap, pos - last);
        }
        last = pos;
      }

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: isCrit ? (isMax ? `极大值 #${pos}` : `极小值 #${pos}`) : `跳过 #${pos}`,
          lineKey: isCrit ? 'hit' : 'check',
          inlay: `(${pv}, ${cv}, ${nv}) -> ${isCrit ? '临界点' : '非极值'}`,
          caption: isCrit
            ? `节点 $#${pos}$（值 $${cv}$）${isMax ? '严格大于' : '严格小于'}左右邻居 $${pv}, ${nv}$，记为临界点；当前 $\\text{first}=${first}, \\text{last}=${last}, \\text{minGap}=${minGap === Infinity ? '\\infty' : minGap}$。`
            : `节点 $#${pos}$（值 $${cv}$）与邻居 $${pv}, ${nv}$ 不构成严格极值，继续右移三指针。`,
          vars: [
            { name: 'pos', value: `#${pos} (val=${cv})`, changed: true, tone: isCrit ? 'emerald' : 'neutral' },
            { name: 'first / last', value: `${first} / ${last}`, changed: isCrit, tone: isCrit ? 'emerald' : 'neutral' },
            { name: 'minGap', value: minGap === Infinity ? '∞' : String(minGap), changed: isCrit && criticals.length >= 2, tone: 'sky' },
          ],
        },
        badges: [
          { label: 'first', value: String(first), tone: first > 0 ? 'emerald' : 'neutral' },
          { label: 'last', value: String(last), tone: last > 0 ? 'emerald' : 'neutral' },
          { label: 'minGap', value: minGap === Infinity ? '∞' : String(minGap), tone: 'sky' },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'list',
            nodes: makeListNodes(idx),
            auxLabel: '已发现临界点',
            auxItems:
              criticals.length > 0
                ? criticals.map((p) => ({ value: `#${p}`, tone: 'emerald' }))
                : [{ value: '暂无' }],
          },
        },
      });
    }

    const ans = minGap === Infinity ? [-1, -1] : [minGap, last - first];
    const ansStr = formatIntArray(ans);

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${ansStr}`,
        caption:
          minGap === Infinity
            ? `共找到 $${criticals.length}$ 个临界点（不足 $2$ 个），返回 $[-1, -1]$。`
            : `最小距离 $\\text{minGap} = ${minGap}$，最大距离 $\\text{last} - \\text{first} = ${last} - ${first} = ${last - first}$，返回 $${ansStr}$。`,
        vars: [{ name: 'ans', value: ansStr, changed: true, tone: minGap === Infinity ? 'pink' : 'emerald' }],
        returnValue: ansStr,
      },
      badges: [{ label: '结果', value: ansStr, tone: minGap === Infinity ? 'pink' : 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'list',
          nodes: makeListNodes(null),
          auxLabel: '临界点位置',
          auxItems:
            criticals.length > 0
              ? criticals.map((p) => ({ value: `#${p}`, tone: 'emerald' }))
              : [{ value: '不足 2 个', tone: 'pink' }],
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #2213 由单个字符重复的最长子字符串
// ============================================================================
const spec2213: V2ProblemSpec = {
  id: 2213,
  archetype: '可合并区间摘要线段树',
  triggerCue: '看到「动态单点修改字符，每次求全局最长单一重复字符子串长度」，优先想到**区间合并线段树**：每个节点维护 `(pre, suf, mx, lc, rc, len)`，单点改沿树高 $O(\\log n)$ 向上合并。',
  summary: '线段树每个区间节点记录最长同字符前缀 `pre`、后缀 `suf`、段内最长 `mx` 及两端字符 `lc/rc`；合并左右子区间时检查中缝 `L.rc == R.lc` 是否跨段拼接，每次单点更新后根节点的 `mx` 即答案。',
  timeTex: 'O(n + k \\log n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每次单点改字符后全串重新扫描为什么超时？',
      lead: '串长 $n$ 与查询数 $k$ 均高达 $10^5$，每次修改后花 $O(n)$ 扫一遍全局游程，总复杂度 $O(nk) = 10^{10}$ 必然超时。',
      bullets: [
        '修改下标 $i$ 的字符至多只会影响其左右两条相邻边界，绝大部分区间的信息其实原封未动。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '什么区间摘要能在 $O(1)$ 内「拼接封闭」？',
      lead: '合并相邻两段 $L$ 与 $R$ 时，跨中缝的新连续段只能由「$L$ 的同字符后缀 + $R$ 的同字符前缀」拼成，条件是 $L.\\text{rc} = R.\\text{lc}$。',
      bullets: [
        '为了让 `pre` 和 `suf` 自身也能递归合并，还需知道左段或右段是否整段全为同一字符（`pre == len`）。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '线段树点更新 + 自底向上 `pull` 合并，根节点 `mx` 即全局答案',
      lead: '建树 $O(n)$，每次查询单点修改对应叶子并沿祖先链回溯 $O(\\log n)$ 次 `pull`，无需任何区间查询操作，直接读取根节点 `mx[1]`。',
      formula: 'mx(p) = \\max\\bigl(L.mx,\\; R.mx,\\; [L.rc = R.lc] \\cdot (L.suf + R.pre)\\bigr)',
      formulaCaption: '前缀 `pre(p)` 在左段整段同字符且中缝相等时延伸 `R.pre`，后缀 `suf(p)` 完全对称。',
      bullets: [
        '每个查询仅访问 $O(\\log n)$ 个节点，总时间 $O(n + k \\log n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '更新 `pre` / `suf` 必须校验整段同字符',
      detail: '只有当 `L.pre == L.len` 且 `L.rc == R.lc` 时，父节点 `pre` 才能累加 `R.pre`，否则会跨过中间断点。',
    },
    {
      label: '叶子修改后别忘更新 `lc` 和 `rc`',
      detail: '叶子节点的 `pre = suf = mx = 1` 恒不变，但 `lc` 与 `rc` 必须同步改为新字符。',
    },
    {
      label: '数组开足 $4n$ 空间并统一 1-based 下标',
      detail: '递归线段树节点编号最大接近 $4n$，且外部传入的 `queryIndices[i]` 为 0-based，传入更新时加 $1$。',
    },
  ],
  statement: {
    description: [
      '给你下标从 $0$ 开始的字符串 $s$，以及长度同为 $k$ 的字符数组 `queryCharacters` 和下标数组 `queryIndices`。',
      '第 $i$ 次查询将 `s[queryIndices[i]]` 永久修改为 `queryCharacters[i]`，返回每次修改后 $s$ 中仅由单个字符重复组成的最长子串长度。',
    ],
    examples: [
      { input: 's = "babacc", queryCharacters = "bcb", queryIndices = [1,3,3]', output: '[3, 3, 4]', explanation: '字符串依次变为 `"bbbacc"`、`"bbbccc"`、`"bbbbcc"`，最长同字符段依次为 $3, 3, 4$。' },
      { input: 's = "abyzz", queryCharacters = "aa", queryIndices = [2,1]', output: '[2, 3]', explanation: '依次变为 `"abazz"`（最长 `"zz"` 为 $2$）与 `"aaazz"`（最长 `"aaa"` 为 $3$）。' },
    ],
    constraints: ['$1 \\le s.\\text{length}, k \\le 10^5$', '$s$ 与 `queryCharacters` 仅含小写字母'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-28', placeholder: 'babacc', maxLength: 8 },
    { key: 'qChars', label: 'chars =', widthClass: 'w-20', placeholder: 'bcb', maxLength: 6 },
    { key: 'qIdx', label: 'indices =', widthClass: 'w-28', placeholder: '1, 3, 3' },
  ],
  presets: [
    { id: 'ex1', label: 'babacc / bcb', inputs: { s: 'babacc', qChars: 'bcb', qIdx: '1, 3, 3' }, expectedReturn: '[3, 3, 4]' },
    { id: 'ex2', label: 'abyzz / aa', inputs: { s: 'abyzz', qChars: 'aa', qIdx: '2, 1' }, expectedReturn: '[2, 3]' },
    { id: 'edge', label: '拆合 aaaa', inputs: { s: 'aaaa', qChars: 'ba', qIdx: '1, 1' }, expectedReturn: '[2, 4]' },
  ],
  invalidMessage: '请输入小写串 s（1..8 字符）、等长修改串 chars 与合法下标 indices。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func longestRepeating(s, qChars string, qIdx []int) []int {', 'entry'],
      ['    n := len(s); N := 4 * n', 'init', true],
      ['    pre, suf, mx, ln := make([]int, N), make([]int, N), make([]int, N), make([]int, N)', undefined],
      ['    lc, rc := make([]byte, N), make([]byte, N)', undefined],
      ['    pull := func(p int) {', 'pull', true],
      ['        a, b := p*2, p*2+1; ln[p] = ln[a] + ln[b]; lc[p], rc[p] = lc[a], rc[b]', undefined],
      ['        pre[p] = pre[a]; if pre[a] == ln[a] && rc[a] == lc[b] { pre[p] += pre[b] }', undefined],
      ['        suf[p] = suf[b]; if suf[b] == ln[b] && rc[a] == lc[b] { suf[p] += suf[a] }', undefined],
      ['        mx[p] = max(mx[a], mx[b]); if rc[a] == lc[b] { mx[p] = max(mx[p], suf[a]+pre[b]) }', undefined],
      ['    }', undefined],
      ['    build(1, 1, n)', 'build', true],
      ['    ans := make([]int, len(qIdx))', undefined],
      ['    for i, idx := range qIdx {', undefined],
      ['        update(1, 1, n, idx+1, qChars[i])', 'update', true],
      ['        ans[i] = mx[1]', 'record', true],
      ['    }', undefined],
      ['    return ans', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def longestRepeating(self, s: str, queryCharacters: str, queryIndices: List[int]) -> List[int]:', 'entry'],
      ['        n = len(s); pre = [0]*(4*n); suf = [0]*(4*n); mx = [0]*(4*n); ln = [0]*(4*n)', 'init', true],
      ['        lc = [""]*(4*n); rc = [""]*(4*n)', undefined],
      ['        def pull(p: int):', 'pull', true],
      ['            a, b = p*2, p*2+1; ln[p] = ln[a] + ln[b]; lc[p], rc[p] = lc[a], rc[b]', undefined],
      ['            pre[p] = pre[a] + (pre[b] if pre[a] == ln[a] and rc[a] == lc[b] else 0)', undefined],
      ['            suf[p] = suf[b] + (suf[a] if suf[b] == ln[b] and rc[a] == lc[b] else 0)', undefined],
      ['            mx[p] = max(mx[a], mx[b], suf[a] + pre[b] if rc[a] == lc[b] else 0)', undefined],
      ['        build(1, 1, n)', 'build', true],
      ['        ans = []', undefined],
      ['        for ch, idx in zip(queryCharacters, queryIndices):', undefined],
      ['            update(1, 1, n, idx + 1, ch)', 'update', true],
      ['            ans.append(mx[1])', 'record', true],
      ['        return ans', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['    vector<int> pre, suf, mx, len; vector<char> lc, rc;', undefined],
      ['    void pull(int p) {', 'pull', true],
      ['        int a = p*2, b = p*2+1; len[p] = len[a] + len[b]; lc[p] = lc[a]; rc[p] = rc[b];', undefined],
      ['        pre[p] = pre[a] + (pre[a] == len[a] && rc[a] == lc[b] ? pre[b] : 0);', undefined],
      ['        suf[p] = suf[b] + (suf[b] == len[b] && rc[a] == lc[b] ? suf[a] : 0);', undefined],
      ['        mx[p] = max({mx[a], mx[b], rc[a] == lc[b] ? suf[a] + pre[b] : 0});', undefined],
      ['    }', undefined],
      ['public:', undefined],
      ['    vector<int> longestRepeating(string s, string qChars, vector<int>& qIdx) {', 'entry'],
      ['        int n = s.size(); pre.assign(4*n,0); suf.assign(4*n,0); mx.assign(4*n,0); len.assign(4*n,0); lc.assign(4*n,0); rc.assign(4*n,0);', 'init', true],
      ['        build(1, 1, n, s);', 'build', true],
      ['        vector<int> ans(qIdx.size());', undefined],
      ['        for (int i = 0; i < (int)qIdx.size(); ++i) {', undefined],
      ['            update(1, 1, n, qIdx[i] + 1, qChars[i]);', 'update', true],
      ['            ans[i] = mx[1];', 'record', true],
      ['        }', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    int[] pre, suf, mx, len; char[] lc, rc;', undefined],
      ['    private void pull(int p) {', 'pull', true],
      ['        int a = p*2, b = p*2+1; len[p] = len[a] + len[b]; lc[p] = lc[a]; rc[p] = rc[b];', undefined],
      ['        pre[p] = pre[a] + (pre[a] == len[a] && rc[a] == lc[b] ? pre[b] : 0);', undefined],
      ['        suf[p] = suf[b] + (suf[b] == len[b] && rc[a] == lc[b] ? suf[a] : 0);', undefined],
      ['        mx[p] = Math.max(Math.max(mx[a], mx[b]), rc[a] == lc[b] ? suf[a] + pre[b] : 0);', undefined],
      ['    }', undefined],
      ['    public int[] longestRepeating(String s, String qChars, int[] qIdx) {', 'entry'],
      ['        int n = s.length(); pre = new int[4*n]; suf = new int[4*n]; mx = new int[4*n]; len = new int[4*n]; lc = new char[4*n]; rc = new char[4*n];', 'init', true],
      ['        build(1, 1, n, s);', 'build', true],
      ['        int[] ans = new int[qIdx.length];', undefined],
      ['        for (int i = 0; i < qIdx.length; i++) {', undefined],
      ['            update(1, 1, n, qIdx[i] + 1, qChars.charAt(i));', 'update', true],
      ['            ans[i] = mx[1];', 'record', true],
      ['        }', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    const qChars = (inputs.qChars ?? '').trim();
    const qIdx = parseIntList(inputs.qIdx, 1, 6, 0, 7);
    if (!/^[a-z]{1,8}$/.test(s) || !/^[a-z]{1,6}$/.test(qChars) || !qIdx) return [];
    if (qChars.length !== qIdx.length) return [];
    const n = s.length;
    if (qIdx.some((idx) => idx < 0 || idx >= n)) return [];

    const chars = s.split('');
    interface SegNode {
      id: number;
      l: number;
      r: number;
      parentId: number | null;
      side?: 'left' | 'right';
      pre: number;
      suf: number;
      mx: number;
      len: number;
      lc: string;
      rc: string;
    }
    const segMap = new Map<number, SegNode>();
    const segOrder: number[] = [];

    const pull = (p: number) => {
      const node = segMap.get(p)!;
      const L = segMap.get(p * 2)!;
      const R = segMap.get(p * 2 + 1)!;
      node.len = L.len + R.len;
      node.lc = L.lc;
      node.rc = R.rc;
      node.pre = L.pre + (L.pre === L.len && L.rc === R.lc ? R.pre : 0);
      node.suf = R.suf + (R.suf === R.len && L.rc === R.lc ? L.suf : 0);
      node.mx = Math.max(L.mx, R.mx, L.rc === R.lc ? L.suf + R.pre : 0);
    };

    const build = (p: number, l: number, r: number, parentId: number | null, side?: 'left' | 'right') => {
      const node: SegNode = {
        id: p,
        l,
        r,
        parentId,
        side,
        pre: 1,
        suf: 1,
        mx: 1,
        len: 1,
        lc: chars[l - 1],
        rc: chars[l - 1],
      };
      segMap.set(p, node);
      segOrder.push(p);
      if (l === r) return;
      const m = (l + r) >> 1;
      build(p * 2, l, m, p, 'left');
      build(p * 2 + 1, m + 1, r, p, 'right');
      pull(p);
    };
    build(1, 1, n, null);

    const makeTreeNodes = (hlPath: Set<number>, doneRoot = false): TreeHeapNode[] =>
      segOrder.map((id) => {
        const u = segMap.get(id)!;
        const isLeaf = u.l === u.r;
        const inPath = hlPath.has(id);
        let tone: MathStateTone = 'neutral';
        if (doneRoot && id === 1) tone = 'emerald';
        else if (inPath) tone = id === 1 ? 'emerald' : 'sky';
        return {
          id: `s-${id}`,
          label: isLeaf ? chars[u.l - 1] : `mx=${u.mx}`,
          sub: isLeaf ? `[${u.l - 1}]` : `${u.l - 1}..${u.r - 1}`,
          parentId: u.parentId === null ? null : `s-${u.parentId}`,
          side: u.side,
          tone,
          pointer: id === 1 ? `ans=${u.mx}` : undefined,
        };
      });

    const ans: number[] = [];
    const makeAux = (hlIdx?: number) => [
      ...chars.map((c, idx) => ({
        value: `${idx}:${c}`,
        tone: (idx === hlIdx ? 'sky' : 'neutral') as MathStateTone,
      })),
      ...ans.map((v, k) => ({ value: `q${k}→${v}`, tone: 'emerald' as MathStateTone })),
    ];

    const steps: V2TraceFrame[] = [];
    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `s="${s}", k=${qIdx.length}`,
        caption: `传入字符串 ` + `\`"${s}"\`` + ` 与 $${qIdx.length}$ 次单点修改查询。`,
        vars: [
          { name: 's', value: `"${s}"` },
          { name: 'k', value: String(qIdx.length), tone: 'sky' },
        ],
      },
      badges: [{ label: '串长 n', value: String(n), tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'tree', nodes: makeTreeNodes(new Set()), auxLabel: '字符串 & 答案', auxItems: makeAux() },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '建线段树',
        lineKey: 'build',
        inlay: `root.mx = ${segMap.get(1)!.mx}`,
        caption: `自底向上构建可合并摘要线段树，初始全局最长重复子串长度 ` + '`mx[1]`' + ` $= ${segMap.get(1)!.mx}$。`,
        vars: [
          { name: 'mx[1]', value: String(segMap.get(1)!.mx), changed: true, tone: 'emerald' },
          { name: 's', value: `"${chars.join('')}"` },
        ],
      },
      badges: [{ label: '初始 mx[1]', value: String(segMap.get(1)!.mx), tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'tree', nodes: makeTreeNodes(new Set([1]), true), auxLabel: '字符串 & 答案', auxItems: makeAux() },
      },
    });

    const update = (p: number, l: number, r: number, pos: number, ch: string, path: Set<number>) => {
      path.add(p);
      if (l === r) {
        const node = segMap.get(p)!;
        node.lc = ch;
        node.rc = ch;
        return;
      }
      const m = (l + r) >> 1;
      if (pos <= m) update(p * 2, l, m, pos, ch, path);
      else update(p * 2 + 1, m + 1, r, pos, ch, path);
      pull(p);
    };

    for (let i = 0; i < qIdx.length; i++) {
      const idx = qIdx[i];
      const ch = qChars[i];
      const oldCh = chars[idx];
      chars[idx] = ch;
      const path = new Set<number>();
      update(1, 1, n, idx + 1, ch, path);
      const curMx = segMap.get(1)!.mx;
      ans.push(curMx);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `查询 ${i}: s[${idx}]='${ch}'`,
          lineKey: 'update',
          inlay: `s[${idx}]: '${oldCh}'->'${ch}', mx[1]=${curMx}`,
          caption: `将下标 $${idx}$ 处字符从 '${oldCh}' 改为 '${ch}'（串变为 ` + `\`"${chars.join('')}"\`` + `），沿树高回溯合并 $${path.size}$ 个节点，根节点更新为 ` + '`mx[1]`' + ` $= ${curMx}$。`,
          vars: [
            { name: 's', value: `"${chars.join('')}"`, changed: true, tone: 'sky' },
            { name: 'mx[1]', value: String(curMx), changed: true, tone: 'emerald' },
            { name: 'ans', value: formatIntArray(ans) },
          ],
        },
        badges: [
          { label: `q[${i}]`, value: `s[${idx}]='${ch}'`, tone: 'sky' },
          { label: 'mx[1]', value: String(curMx), tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: { mode: 'tree', nodes: makeTreeNodes(path, true), auxLabel: '字符串 & 答案', auxItems: makeAux(idx) },
        },
      });
    }

    const ansStr = formatIntArray(ans);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${ansStr}`,
        caption: `全部 $${qIdx.length}$ 次单点修改完成，返回每次查询后的最长重复子串长度数组 $${ansStr}$。`,
        vars: [{ name: 'ans', value: ansStr, changed: true, tone: 'emerald' }],
        returnValue: ansStr,
      },
      badges: [{ label: 'lengths', value: ansStr, tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'tree', nodes: makeTreeNodes(new Set([1]), true), auxLabel: '最终结果', auxItems: makeAux() },
      },
    });

    return steps;
  },
};

// ============================================================================
// #2265 统计值等于子树平均值的节点数
// ============================================================================
const spec2265: V2ProblemSpec = {
  id: 2265,
  archetype: '后序 DFS 自底向上聚合',
  triggerCue: '看到「统计二叉树中节点值等于其子树平均值（向下取整）的节点数」，优先想到**后序遍历返回二元组 `(sum, cnt)`**，自底向上一次扫描完成全部判定。',
  summary: '后序递归 `dfs(node)` 返回 `(子树总和, 子树节点数)`，父节点直接将左右孩子返回值加上自身即可在 $O(1)$ 内校验 $\\lfloor \\text{sum} / \\text{cnt} \\rfloor = \\text{node.val}$。',
  timeTex: 'O(n)',
  spaceTex: 'O(h)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '对每个节点单独遍历子树求和为什么会退化到 $O(n^2)$？',
      lead: '若把每个节点都当根重新遍历一次子树，在 $1000$ 节点的单斜链上会重复访问约 $5 \\times 10^5$ 次节点，底层的和被反复加了上千遍。',
      bullets: [
        '父节点的子树和完全包含左、右孩子的子树和，重复扫描毫无必要。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '用后序遍历的返回值充当自底向上的信息管道',
      lead: '先递归算完左子树 `(ls, lc)` 与右子树 `(rs, rc)`，回到当前节点时只需两次加法即可拿到自身的 `(sum, cnt)`，每个节点严格只访问一次。',
      bullets: [
        '节点值非负（$0 \\le \\text{val} \\le 1000$），向下取整平均值直接等价于整数除法 `sum / cnt`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一次后序 DFS 同步完成聚合与计数',
      lead: '空节点返回 `(0, 0)`；每个非空节点汇总 `sum = ls + rs + val`、`cnt = lc + rc + 1`，若 `sum / cnt == val` 则全局计数 `ans++`，再把 `(sum, cnt)` 上报给父节点。',
      formula: '\\text{sum}(u) = \\text{sum}(L) + \\text{sum}(R) + u.\\text{val}, \\qquad \\left\\lfloor\\frac{\\text{sum}(u)}{\\text{cnt}(u)}\\right\\rfloor = u.\\text{val}',
      formulaCaption: '时间复杂度 $O(n)$，空间复杂度为递归栈高 $O(h)$。',
      bullets: [
        '子树和上界 $1000 \\times 1000 = 10^6$，普通 32 位整型即可安全承载。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '向下取整直接用整数除法，切勿四舍五入',
      detail: '如树 `[2, 1, 1]` 根的子树平均值 $\\lfloor 4/3 \\rfloor = 1 \\ne 2$，必须向下取整。',
    },
    {
      label: '子树包含节点自身',
      detail: '叶子节点的子树节点数为 $1$，其平均值恒等于自身值，因此所有叶子必然计入答案。',
    },
    {
      label: '退化长链需留意默认递归栈限制',
      detail: '节点数达 $1000$ 的单链在 Python 中接近默认递归上限，必要时提高递归限制。',
    },
  ],
  statement: {
    description: [
      '给你一棵二叉树的根节点 `root`，找出并返回节点值等于其**子树平均值（向下取整）**的节点总数。',
      '节点的子树包含该节点本身及其所有后代。',
    ],
    examples: [
      { input: 'root = [4,8,5,0,1,null,6]', output: '5', explanation: '除节点 $8$（平均值 $\\lfloor 9/3 \\rfloor = 3 \\ne 8$）外，其余 $5$ 个节点均满足条件。' },
      { input: 'root = [1]', output: '1', explanation: '单节点平均值 $1/1 = 1$，返回 $1$。' },
    ],
    constraints: ['树中节点数在 $[1, 1000]$ 内', '$0 \\le \\text{Node.val} \\le 1000$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'tree', label: 'root =', widthClass: 'w-48', placeholder: '4, 8, 5, 0, 1, null, 6' },
  ],
  presets: [
    { id: 'ex1', label: '[4,8,5,0,1,null,6]', inputs: { tree: '4, 8, 5, 0, 1, null, 6' }, expectedReturn: '5' },
    { id: 'ex2', label: '[1]', inputs: { tree: '1' }, expectedReturn: '1' },
    { id: 'edge', label: '向下取整 [2,1,1]', inputs: { tree: '2, 1, 1' }, expectedReturn: '2' },
  ],
  invalidMessage: '请输入层序二叉树数组（1..15 项，空节点写 null，如 4, 8, 5, 0, 1, null, 6）。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func averageOfSubtree(root *TreeNode) int {', 'entry'],
      ['    ans := 0', 'init', true],
      ['    var dfs func(*TreeNode) (int, int)', undefined],
      ['    dfs = func(node *TreeNode) (int, int) {', undefined],
      ['        if node == nil { return 0, 0 }', undefined],
      ['        ls, lc := dfs(node.Left)', undefined],
      ['        rs, rc := dfs(node.Right)', undefined],
      ['        sum, cnt := ls+rs+node.Val, lc+rc+1', 'agg', true],
      ['        if sum/cnt == node.Val { ans++ }', 'check', true],
      ['        return sum, cnt', undefined],
      ['    }', undefined],
      ['    dfs(root)', undefined],
      ['    return ans', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def averageOfSubtree(self, root: Optional[TreeNode]) -> int:', 'entry'],
      ['        ans = 0', 'init', true],
      ['        def dfs(node):', undefined],
      ['            nonlocal ans', undefined],
      ['            if not node: return 0, 0', undefined],
      ['            ls, lc = dfs(node.left)', undefined],
      ['            rs, rc = dfs(node.right)', undefined],
      ['            s, c = ls + rs + node.val, lc + rc + 1', 'agg', true],
      ['            if s // c == node.val: ans += 1', 'check', true],
      ['            return s, c', undefined],
      ['        dfs(root)', undefined],
      ['        return ans', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['    int ans = 0;', undefined],
      ['    pair<int, int> dfs(TreeNode* node) {', undefined],
      ['        if (!node) return {0, 0};', undefined],
      ['        auto [ls, lc] = dfs(node->left);', undefined],
      ['        auto [rs, rc] = dfs(node->right);', undefined],
      ['        int sum = ls + rs + node->val, cnt = lc + rc + 1;', 'agg', true],
      ['        if (sum / cnt == node->val) ans++;', 'check', true],
      ['        return {sum, cnt};', undefined],
      ['    }', undefined],
      ['public:', undefined],
      ['    int averageOfSubtree(TreeNode* root) {', 'entry'],
      ['        ans = 0;', 'init', true],
      ['        dfs(root);', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    private int ans = 0;', undefined],
      ['    public int averageOfSubtree(TreeNode root) {', 'entry'],
      ['        ans = 0;', 'init', true],
      ['        dfs(root);', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['    private int[] dfs(TreeNode node) {', undefined],
      ['        if (node == null) return new int[]{0, 0};', undefined],
      ['        int[] l = dfs(node.left), r = dfs(node.right);', undefined],
      ['        int sum = l[0] + r[0] + node.val, cnt = l[1] + r[1] + 1;', 'agg', true],
      ['        if (sum / cnt == node.val) ans++;', 'check', true],
      ['        return new int[]{sum, cnt};', undefined],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const cleaned = (inputs.tree ?? '').trim().replace(/^\[|\]$/g, '');
    if (!cleaned) return [];
    const rawTokens = cleaned.split(/[\s,，]+/).filter(Boolean);
    if (rawTokens.length < 1 || rawTokens.length > 15) return [];

    const vals: (number | null)[] = [];
    for (const tok of rawTokens) {
      if (tok.toLowerCase() === 'null' || tok === '-') {
        vals.push(null);
      } else {
        const v = parseIntStrict(tok, 0, 1000);
        if (v === null) return [];
        vals.push(v);
      }
    }
    if (vals[0] === null) return [];

    interface TNode {
      id: number;
      val: number;
      parentId: number | null;
      side?: 'left' | 'right';
      left: TNode | null;
      right: TNode | null;
    }

    const root: TNode = { id: 0, val: vals[0], parentId: null, left: null, right: null };
    const allNodes: TNode[] = [root];
    const queue: TNode[] = [root];
    let ptr = 1;
    while (queue.length > 0 && ptr < vals.length) {
      const cur = queue.shift()!;
      if (ptr < vals.length) {
        const lv = vals[ptr++];
        if (lv !== null) {
          const ln: TNode = { id: allNodes.length, val: lv, parentId: cur.id, side: 'left', left: null, right: null };
          cur.left = ln;
          allNodes.push(ln);
          queue.push(ln);
        }
      }
      if (ptr < vals.length) {
        const rv = vals[ptr++];
        if (rv !== null) {
          const rn: TNode = { id: allNodes.length, val: rv, parentId: cur.id, side: 'right', left: null, right: null };
          cur.right = rn;
          allNodes.push(rn);
          queue.push(rn);
        }
      }
    }

    const stateMap = new Map<number, { sub: string; matched: boolean }>();
    const makeTreeNodes = (activeId: number | null): TreeHeapNode[] =>
      allNodes.map((u) => {
        const st = stateMap.get(u.id);
        let tone: MathStateTone = 'neutral';
        if (u.id === activeId) tone = st ? (st.matched ? 'emerald' : 'pink') : 'sky';
        else if (st) tone = st.matched ? 'emerald' : 'pink';
        return {
          id: `t-${u.id}`,
          label: String(u.val),
          sub: st?.sub,
          parentId: u.parentId === null ? null : `t-${u.parentId}`,
          side: u.side,
          tone,
          pointer: u.id === activeId ? 'dfs' : undefined,
        };
      });

    const steps: V2TraceFrame[] = [];
    const matchedVals: string[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `nodes = ${allNodes.length}`,
        caption: `传入含 $${allNodes.length}$ 个节点的二叉树（根值为 $${root.val}$），准备后序 DFS 自底向上聚合。`,
        vars: [{ name: '节点数', value: String(allNodes.length), tone: 'sky' }],
      },
      badges: [{ label: '节点数', value: String(allNodes.length), tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'tree', nodes: makeTreeNodes(null), auxLabel: '命中节点', auxItems: [{ value: '暂无' }] },
      },
    });

    let ans = 0;
    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化计数',
        lineKey: 'init',
        inlay: 'ans = 0',
        caption: `初始化全局计数 ` + '`ans = 0`' + `，从根节点启动后序遍历。`,
        vars: [{ name: 'ans', value: '0', changed: true, tone: 'sky' }],
      },
      badges: [{ label: 'ans', value: '0', tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'tree', nodes: makeTreeNodes(0), auxLabel: '命中节点', auxItems: [{ value: '暂无' }] },
      },
    });

    const dfs = (u: TNode | null): [number, number] => {
      if (!u) return [0, 0];
      const [ls, lc] = dfs(u.left);
      const [rs, rc] = dfs(u.right);
      const sum = ls + rs + u.val;
      const cnt = lc + rc + 1;
      const avg = Math.floor(sum / cnt);
      const ok = avg === u.val;
      if (ok) {
        ans++;
        matchedVals.push(`${u.val}(${sum}/${cnt})`);
      }
      stateMap.set(u.id, { sub: `${sum}/${cnt}=${avg}`, matched: ok });

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: ok ? `命中值 ${u.val}` : `失配值 ${u.val}`,
          lineKey: 'check',
          inlay: `sum=${sum}, cnt=${cnt}, avg=${avg} ${ok ? '==' : '!='} ${u.val}`,
          caption: `回溯到节点 $${u.val}$：子树和 $\\text{sum} = ${ls} + ${rs} + ${u.val} = ${sum}$，节点数 $\\text{cnt} = ${cnt}$，向下取整平均值 $\\lfloor ${sum}/${cnt} \\rfloor = ${avg}$ ${
            ok ? `= ${u.val}$，命中！` + '`ans`' + ` 增至 $${ans}$。` : `\\ne ${u.val}$，不计入。`
          }`,
          vars: [
            { name: 'node.val', value: String(u.val), tone: 'sky' },
            { name: 'sum / cnt', value: `${sum} / ${cnt} = ${avg}`, changed: true, tone: ok ? 'emerald' : 'pink' },
            { name: 'ans', value: String(ans), changed: ok, tone: ok ? 'emerald' : 'neutral' },
          ],
        },
        badges: [
          { label: 'avg', value: `${sum}/${cnt}=${avg}`, tone: ok ? 'emerald' : 'pink' },
          { label: 'ans', value: String(ans), tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'tree',
            nodes: makeTreeNodes(u.id),
            auxLabel: '已命中',
            auxItems:
              matchedVals.length > 0
                ? matchedVals.map((s) => ({ value: s, tone: 'emerald' }))
                : [{ value: '暂无' }],
          },
        },
      });

      return [sum, cnt];
    };

    dfs(root);

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${ans}`,
        caption: `后序遍历完成，共有 $${ans}$ 个节点的值等于其子树平均值。`,
        vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
        returnValue: String(ans),
      },
      badges: [{ label: '命中总数', value: String(ans), tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'tree',
          nodes: makeTreeNodes(null),
          auxLabel: '命中列表',
          auxItems: matchedVals.map((s) => ({ value: s, tone: 'emerald' })),
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #2916 子数组不同元素数目的平方和 II
// ============================================================================
const spec2916: V2ProblemSpec = {
  id: 2916,
  archetype: '平方增量展开 + 懒标记线段树',
  triggerCue: '看到「求所有子数组不同元素个数平方和且 $n \\le 10^5$」，优先想到**枚举右端点 $j$ + 懒标记线段树**：新元素令区间 $[p+1, j]$ 的 $f(i)$ 整体 $+1$，平方和增量恰好为 $2\\sum f(i) + (j - p)$。',
  summary: '用懒标记线段树维护以当前右端点 $j$ 结尾的各起点不同元素数 $f(i)$；加入 $x = \\text{nums}[j]$ 时先查区间 $[p+1, j]$ 的和 $S$，更新 $\\text{cur} \\mathrel{+}= 2S + (j - p)$，再对该区间整体 $+1$。',
  timeTex: 'O(n \\log n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举左右端点或逐格更新 $f(i)$ 为什么超时？',
      lead: '$n \\le 10^5$ 时子数组总数高达 $5 \\times 10^9$，即便固定右端点 $j$ 后逐格将 $[p+1, j]$ 加 $1$ 仍是 $O(n^2)$，必然超时。',
      bullets: [
        '关键在于把「逐格加 $1$ 并重新平方求和」升级为批量区间操作。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '展开 $(f + 1)^2 - f^2 = 2f + 1$，把平方和降阶为一次区间和',
      lead: '设 $p$ 为 $\\text{nums}[j]$ 上次出现的下标（不存在为 $-1$），只有左端点 $i \\in [p+1, j]$ 的子数组迎来了新元素，$f(i)$ 统一加 $1$。整行平方和的增量恰好只依赖区间和 $\\sum_{i=p+1}^j f(i)$！',
      bullets: [
        '无需维护每个 $f(i)^2$，只需支持「区间求和」与「区间加 $1$」两种经典线段树操作。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '先查后加：懒标记线段树每步 $O(\\log n)$ 推进整行平方和',
      lead: '右端点 $j$ 从 $0$ 扫到 $n-1$：先查区间 $[p+1, j]$ 的旧和 $S$，将增量 $2S + (j - p)$ 累入 $\\text{cur}$ 并累加至 $\\text{ans}$，最后对 $[p+1, j]$ 打区间 $+1$ 懒标记并刷新 $\\text{last}[x] = j$。',
      formula: '\\Delta\\text{cur} = \\sum_{i=p+1}^{j}\\bigl((f(i)+1)^2 - f(i)^2\\bigr) = 2\\sum_{i=p+1}^{j} f(i) + (j - p)',
      formulaCaption: '懒标记下传时将子节点区间和累加 $\\text{lazy} \\times \\text{len}$，保证查询与更新严格 $O(\\log n)$。',
      bullets: [
        '顺序绝不能反：必须先查询加 $1$ 之前的区间和 $S$，再执行区间 $+1$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须先查询区间和，再做区间加 $1$',
      detail: '展开式 $2f + 1$ 中的 $f$ 是加 $1$ 之前的旧值；若先加 $1$ 再查和会把增量多算 $2(j - p)$。',
    },
    {
      label: '线段树节点和必须用 64 位整数',
      detail: '区间和最高可达 $n^2 \\approx 10^{10}$，远超 32 位整型上限；`cur` 与 `ans` 每步对 $10^9 + 7$ 取模。',
    },
    {
      label: '`last` 数组初始化为 $-1$',
      detail: '元素首次出现时 $p = -1$，受影响区间为 $[0, j]$，恰好覆盖所有以 $j$ 结尾的子数组。',
    },
  ],
  statement: {
    description: [
      '给你下标从 $0$ 开始的整数数组 $\\text{nums}$。定义子数组 $\\text{nums}[i..j]$ 的不同计数为其中互不相同元素的个数。',
      '返回 $\\text{nums}$ 中所有非空子数组的不同计数的平方和，对 $10^9 + 7$ 取余。',
    ],
    examples: [
      { input: 'nums = [1,2,1]', output: '15', explanation: '六个子数组的不同计数分别为 $1, 1, 1, 2, 2, 2$，平方和为 $1+1+1+4+4+4 = 15$。' },
      { input: 'nums = [2,2]', output: '3', explanation: '三个子数组不同计数全为 $1$，平方和为 $3$。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^5$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-40', placeholder: '1, 2, 1' },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,1]', inputs: { nums: '1, 2, 1' }, expectedReturn: '15' },
    { id: 'ex2', label: '[2,2]', inputs: { nums: '2, 2' }, expectedReturn: '3' },
    { id: 'edge', label: '全互异 [1,2,3,4]', inputs: { nums: '1, 2, 3, 4' }, expectedReturn: '50' },
  ],
  invalidMessage: '请输入 1..8 个正整数（1..10^5）构成的数组 nums。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func sumCounts(nums []int) int {', 'entry'],
      ['    const MOD = 1_000_000_007', 'init', true],
      ['    n := len(nums); sum, lazy := make([]int64, 4*n), make([]int64, 4*n)', undefined],
      ['    last := map[int]int{}; var ans, cur int64', undefined],
      ['    for j, x := range nums {', undefined],
      ['        p := -1; if v, ok := last[x]; ok { p = v }', 'query', true],
      ['        s := query(1, 0, n-1, p+1, j)', undefined],
      ['        cur = (cur + 2*s + int64(j-p)) % MOD', 'accum', true],
      ['        ans = (ans + cur) % MOD', undefined],
      ['        update(1, 0, n-1, p+1, j)', 'update', true],
      ['        last[x] = j', undefined],
      ['    }', undefined],
      ['    return int(ans)', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def sumCounts(self, nums: List[int]) -> int:', 'entry'],
      ['        MOD, n = 10**9 + 7, len(nums)', 'init', true],
      ['        sum_, lazy = [0] * (4 * n), [0] * (4 * n)', undefined],
      ['        last, ans, cur = {}, 0, 0', undefined],
      ['        for j, x in enumerate(nums):', undefined],
      ['            p = last.get(x, -1)', 'query', true],
      ['            s = query(1, 0, n - 1, p + 1, j)', undefined],
      ['            cur = (cur + 2 * s + (j - p)) % MOD', 'accum', true],
      ['            ans = (ans + cur) % MOD', undefined],
      ['            update(1, 0, n - 1, p + 1, j)', 'update', true],
      ['            last[x] = j', undefined],
      ['        return ans', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    int sumCounts(vector<int>& nums) {', 'entry'],
      ['        const long long MOD = 1e9 + 7; int n = nums.size();', 'init', true],
      ['        sum_.assign(4 * n, 0); lazy_.assign(4 * n, 0);', undefined],
      ['        vector<int> last(100001, -1); long long ans = 0, cur = 0;', undefined],
      ['        for (int j = 0; j < n; ++j) {', undefined],
      ['            int p = last[nums[j]];', 'query', true],
      ['            long long s = query(1, 0, n - 1, p + 1, j);', undefined],
      ['            cur = (cur + 2 * s + (j - p)) % MOD;', 'accum', true],
      ['            ans = (ans + cur) % MOD;', undefined],
      ['            update(1, 0, n - 1, p + 1, j);', 'update', true],
      ['            last[nums[j]] = j;', undefined],
      ['        }', undefined],
      ['        return (int)ans;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public int sumCounts(int[] nums) {', 'entry'],
      ['        final int MOD = 1_000_000_007; int n = nums.length;', 'init', true],
      ['        sum = new long[4 * n]; lazy = new long[4 * n];', undefined],
      ['        int[] last = new int[100001]; Arrays.fill(last, -1);', undefined],
      ['        long ans = 0, cur = 0;', undefined],
      ['        for (int j = 0; j < n; j++) {', undefined],
      ['            int p = last[nums[j]];', 'query', true],
      ['            long s = query(1, 0, n - 1, p + 1, j);', undefined],
      ['            cur = (cur + 2 * s + (j - p)) % MOD;', 'accum', true],
      ['            ans = (ans + cur) % MOD;', undefined],
      ['            update(1, 0, n - 1, p + 1, j);', 'update', true],
      ['            last[nums[j]] = j;', undefined],
      ['        }', undefined],
      ['        return (int) ans;', 'ret', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums, 1, 8, 1, 100000);
    if (!nums) return [];

    const MOD = 1_000_000_007;
    const n = nums.length;
    interface LNode {
      id: number;
      lo: number;
      hi: number;
      parentId: number | null;
      side?: 'left' | 'right';
      sum: number;
      lazy: number;
    }
    const seg = new Map<number, LNode>();
    const order: number[] = [];
    const build = (id: number, lo: number, hi: number, parentId: number | null, side?: 'left' | 'right') => {
      seg.set(id, { id, lo, hi, parentId, side, sum: 0, lazy: 0 });
      order.push(id);
      if (lo === hi) return;
      const mid = (lo + hi) >> 1;
      build(id * 2, lo, mid, id, 'left');
      build(id * 2 + 1, mid + 1, hi, id, 'right');
    };
    build(1, 0, n - 1, null);

    const pushDown = (id: number) => {
      const u = seg.get(id)!;
      if (u.lazy !== 0 && u.lo < u.hi) {
        const L = seg.get(id * 2)!;
        const R = seg.get(id * 2 + 1)!;
        L.sum += u.lazy * (L.hi - L.lo + 1);
        L.lazy += u.lazy;
        R.sum += u.lazy * (R.hi - R.lo + 1);
        R.lazy += u.lazy;
        u.lazy = 0;
      }
    };

    const query = (id: number, l: number, r: number, hit: Set<number>): number => {
      const u = seg.get(id)!;
      if (r < u.lo || u.hi < l) return 0;
      if (l <= u.lo && u.hi <= r) {
        hit.add(id);
        return u.sum;
      }
      pushDown(id);
      return query(id * 2, l, r, hit) + query(id * 2 + 1, l, r, hit);
    };

    const update = (id: number, l: number, r: number, hit: Set<number>) => {
      const u = seg.get(id)!;
      if (r < u.lo || u.hi < l) return;
      if (l <= u.lo && u.hi <= r) {
        u.sum += u.hi - u.lo + 1;
        u.lazy += 1;
        hit.add(id);
        return;
      }
      pushDown(id);
      update(id * 2, l, r, hit);
      update(id * 2 + 1, l, r, hit);
      u.sum = seg.get(id * 2)!.sum + seg.get(id * 2 + 1)!.sum;
    };

    const makeTreeNodes = (hlIds: Set<number>, hlTone: MathStateTone = 'sky'): TreeHeapNode[] =>
      order.map((id) => {
        const u = seg.get(id)!;
        return {
          id: `seg-${id}`,
          label: String(u.sum),
          sub: u.lazy > 0 ? `[${u.lo}..${u.hi}]+${u.lazy}` : `[${u.lo}..${u.hi}]`,
          parentId: u.parentId === null ? null : `seg-${u.parentId}`,
          side: u.side,
          tone: hlIds.has(id) ? hlTone : u.lazy > 0 ? 'pink' : 'neutral',
          pointer: u.lazy > 0 ? `lazy=${u.lazy}` : undefined,
        };
      });

    const fArr = new Array<number>(n).fill(0);
    const makeAux = (l?: number, r?: number) =>
      fArr.map((v, idx) => ({
        value: `f[${idx}]=${v}`,
        tone: (l !== undefined && r !== undefined && idx >= l && idx <= r ? 'emerald' : 'neutral') as MathStateTone,
      }));

    const steps: V2TraceFrame[] = [];
    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `nums = [${nums.join(', ')}]`,
        caption: `传入数组 $[${nums.join(', ')}]$（$n = ${n}$），求全部非空子数组不同元素计数的平方和。`,
        vars: [{ name: 'nums', value: formatIntArray(nums), tone: 'sky' }],
      },
      badges: [{ label: 'n', value: String(n), tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'tree', nodes: makeTreeNodes(new Set()), auxLabel: '当前 f[]', auxItems: makeAux() },
      },
    });

    const last = new Map<number, number>();
    let ans = 0;
    let cur = 0;

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化线段树',
        lineKey: 'init',
        inlay: 'sum=0, lazy=0, cur=0, ans=0',
        caption: `构建 $[0, ${n - 1}]$ 懒标记线段树（全零初始化），右端点 $j$ 将从 $0$ 推进至 $${n - 1}$。`,
        vars: [
          { name: 'cur', value: '0', changed: true, tone: 'sky' },
          { name: 'ans', value: '0', changed: true, tone: 'sky' },
        ],
      },
      badges: [
        { label: 'cur', value: '0' },
        { label: 'ans', value: '0' },
      ],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'tree', nodes: makeTreeNodes(new Set([1]), 'sky'), auxLabel: '当前 f[]', auxItems: makeAux() },
      },
    });

    for (let j = 0; j < n; j++) {
      const x = nums[j];
      const p = last.get(x) ?? -1;
      const qHit = new Set<number>();
      const s = query(1, p + 1, j, qHit);
      const delta = 2 * s + (j - p);
      cur = (cur + delta) % MOD;
      ans = (ans + cur) % MOD;

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `j=${j} 查区间和`,
          lineKey: 'accum',
          inlay: `x=${x}, p=${p}, S=${s}, Δ=${delta}`,
          caption: `加入 $\\text{nums}[${j}] = ${x}$（上次出现 $p = ${p}$），先查 $[${p + 1}, ${j}]$ 的旧和 $S = ${s}$，增量 $\\Delta = 2(${s}) + (${j - p}) = ${delta}$，得 $\\text{cur} = ${cur}, \\text{ans} = ${ans}$。`,
          vars: [
            { name: 'j, x', value: `${j}, ${x}`, changed: true, tone: 'sky' },
            { name: '[p+1, j]', value: `[${p + 1}, ${j}]` },
            { name: 'S / Δ', value: `${s} / +${delta}`, changed: true, tone: 'sky' },
            { name: 'cur / ans', value: `${cur} / ${ans}`, changed: true, tone: 'emerald' },
          ],
        },
        badges: [
          { label: 'S', value: String(s), tone: 'sky' },
          { label: 'cur', value: String(cur), tone: 'emerald' },
          { label: 'ans', value: String(ans), tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: { mode: 'tree', nodes: makeTreeNodes(qHit, 'sky'), auxLabel: '加 1 前 f[]', auxItems: makeAux(p + 1, j) },
        },
      });

      const uHit = new Set<number>();
      update(1, p + 1, j, uHit);
      for (let i = p + 1; i <= j; i++) fArr[i]++;
      last.set(x, j);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `j=${j} 区间 +1`,
          lineKey: 'update',
          inlay: `update([${p + 1}, ${j}], +1)`,
          caption: `对线段树区间 $[${p + 1}, ${j}]$ 整体加 $1$（命中节点打懒标记），并更新 $\\text{last}[${x}] = ${j}$。`,
          vars: [
            { name: '区间 +1', value: `[${p + 1}, ${j}]`, changed: true, tone: 'emerald' },
            { name: `last[${x}]`, value: String(j), changed: true, tone: 'sky' },
            { name: 'ans', value: String(ans) },
          ],
        },
        badges: [
          { label: '区间 +1', value: `[${p + 1}, ${j}]`, tone: 'emerald' },
          { label: 'ans', value: String(ans), tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: { mode: 'tree', nodes: makeTreeNodes(uHit, 'emerald'), auxLabel: '加 1 后 f[]', auxItems: makeAux(p + 1, j) },
        },
      });
    }

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${ans}`,
        caption: `扫描完所有右端点，返回全部子数组不同计数平方和 $${ans}$。`,
        vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
        returnValue: String(ans),
      },
      badges: [{ label: '平方和', value: String(ans), tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'tree', nodes: makeTreeNodes(new Set([1]), 'emerald'), auxLabel: '最终 f[]', auxItems: makeAux() },
      },
    });

    return steps;
  },
};

export const treeHeapABatch5Specs: Record<number, V2ProblemSpec> = {
  1569: spec1569,
  1606: spec1606,
  1882: spec1882,
  2058: spec2058,
  2213: spec2213,
  2265: spec2265,
  2916: spec2916,
};
