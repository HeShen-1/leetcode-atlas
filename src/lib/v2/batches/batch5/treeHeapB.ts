import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import type { TreeHeapNode } from '../../../../components/flagships/engines/TreeHeapStage';
import type { MathStateTone } from '../../../../components/flagships/engines/MathStateStage';
import {
  buildHeapNodes,
  formatBoolArray,
  formatIntArray,
  makeCodeSpec,
  parseIntList,
  parseIntStrict,
  parseTupleList,
} from './helpers.ts';

// ============================================================================
// #3501 操作后最大活跃区段数 II
// ============================================================================
const spec3501: V2ProblemSpec = {
  id: 3501,
  archetype: '游程编码 + RMQ 稀疏表 + 端点截断',
  triggerCue: '看到「二进制串 $s$ 上多次独立区间查询 $[l, r]$，允许一次把被 $0$ 包围的 $1$ 翻转再把被 $1$ 包围的 $0$ 全翻为 $1$」，优先想到**整串原有 $1$ 总数 $T$ + 区间内相邻两段 $0$ 长度和的最大值**，用游程编码 + 稀疏表 RMQ 处理内部、单独处理左右端点截断。',
  summary: '预处理全局 $1$ 的总数 $T$、游程编码及相邻零段长度和数组 $P$ 的稀疏表 RMQ；每次查询二分定位左右游程，取内部完整相邻零段对的 RMQ 最大值，再与左右端点被 $[l, r]$ 截断后的零段配对取最大值。',
  timeTex: 'O((n + q)\\log n)',
  spaceTex: 'O(n \\log n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '对每次查询切片子串重新扫描零段为什么超时？',
      lead: '串长 $n$ 与查询数 $q$ 均达 $10^5$，每次查询单独扫描 $s[l..r]$ 统计相邻零段长度和需要 $O(nq) = 10^{10}$，必然超时。',
      bullets: [
        '每个查询只作用于 $s[l..r]$ 且各查询独立，串外原有的 $1$ 总数恒定不变。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '单次操作的净收益 $=$ 相邻两段连续 $0$ 的长度之和',
      lead: '先将中间一段被 $0$ 包围的 $1$ 变成 $0$，再把合并后的整块大 $0$ 翻回 $1$：原来那段 $1$ 失而复得，净增的 $1$ 恰好等于左右两段相邻 $0$ 的长度之和，故答案恒为 $T + \\text{maxGain}(l, r)$。',
      bullets: [
        '区间 $[l, r]$ 内部未被截断的相邻零段对长度和是静态数组 $P$ 的区间最大值查询（RMQ）。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '稀疏表 $O(1)$ 查内部 RMQ + 左右边界截断特判',
      lead: '用二分定位 $l, r$ 所在游程 $j_l, j_r$：严格落在 $(j_l, j_r)$ 内的相邻零段对直接用稀疏表 $O(1)$ 查最大和；若 $j_l$ 或 $j_r$ 本身是零段且满足 $0\\text{-}1\\text{-}0$ 相邻结构，则按截断后的有效长度计算边界配对。',
      formula: '\\text{ans}[i] = T + \\max\\bigl(0,\\; \\text{RMQ}(i_a, i_b - 1),\\; \\text{leftPair}(l, r),\\; \\text{rightPair}(l, r)\\bigr)',
      formulaCaption: '边界零段的有效长度为 $\\min(\\text{end}_k, r) - \\max(\\text{start}_k, l) + 1$。',
      bullets: [
        '预处理 $O(n \\log n)$，每次查询仅两次二分 + 一次 $O(1)$ RMQ，总复杂度 $O((n+q)\\log n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '遗漏边界零段截断',
      detail: '如 $s = \\text{"1000100"}$ 查询 $[1, 5]$，右侧零段在全局长度为 $2$，但在 $[1, 5]$ 内仅占下标 $5$（长度 $1$），未截断会误算成 $7$ 而非 $6$。',
    },
    {
      label: '端点配对的另一半也可能同时被另一端截断',
      detail: '当 $j_l + 2 = j_r$（区间恰好横跨 $0\\text{-}1\\text{-}0$ 三段）时，左右两段零段都要按 $[l, r]$ 截断后相加。',
    },
    {
      label: '子串内零段不足两段时收益为 $0$',
      detail: '若 $[l, r]$ 内不存在被 $1$ 隔开的两段 $0$，则无法执行有效操作，直接返回全局 $1$ 总数 $T$。',
    },
  ],
  statement: {
    description: [
      '给你二进制字符串 $s$（`\'1\'` 为活跃，`\'0\'` 为非活跃）及查询数组 `queries`，其中 `queries[i] = [li, ri]`。',
      '对每个独立查询，可在子串 $s[l_i..r_i]$（视作两端各补一个虚拟 `\'1\'`）上至多执行一次操作：把一段被 `\'0\'` 包围的 `\'1\'` 变 `\'0\'`，再把一段被 `\'1\'` 包围的 `\'0\'` 变 `\'1\'`。返回每次查询后整串 $s$ 可能的最大活跃区段数。',
    ],
    examples: [
      { input: 's = "01", queries = [[0,1]]', output: '[1]', explanation: '没有被 `\'0\'` 包围的 `\'1\'` 段，无有效操作，最大为 $1$。' },
      { input: 's = "0100", queries = [[0,3],[0,2],[1,3],[2,3]]', output: '[4, 3, 1, 1]', explanation: '查询 $[0,3]$ 合并两段 $0$ 净增 $3$，共得 $1+3=4$ 个 `\'1\'`。' },
      { input: 's = "1000100", queries = [[1,5],[0,6],[0,4]]', output: '[6, 7, 2]', explanation: '查询 $[1,5]$ 右侧零段被截断为长度 $1$，得 $2 + (3 + 1) = 6$。' },
    ],
    constraints: ['$1 \\le n, q \\le 10^5$', '$s[i] \\in \\{\\text{\'0\'}, \\text{\'1\'}\\}$', '$0 \\le l_i \\le r_i < n$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-28', placeholder: '1000100', maxLength: 12 },
    { key: 'queries', label: 'queries =', widthClass: 'w-44', placeholder: '[1,5],[0,6],[0,4]' },
  ],
  presets: [
    { id: 'ex1', label: '"01" / [0,1]', inputs: { s: '01', queries: '[0,1]' }, expectedReturn: '[1]' },
    { id: 'ex2', label: '"0100" / 4查询', inputs: { s: '0100', queries: '[0,3],[0,2],[1,3],[2,3]' }, expectedReturn: '[4, 3, 1, 1]' },
    { id: 'ex3', label: '"1000100" 截断', inputs: { s: '1000100', queries: '[1,5],[0,6],[0,4]' }, expectedReturn: '[6, 7, 2]' },
  ],
  invalidMessage: '请输入二进制串 s（1..12 位）与合法查询区间 [l,r]（1..6 组）。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func maxActiveSectionsAfterTrade(s string, queries [][]int) []int {', 'entry'],
      ['    R, Z, total := encodeRuns(s)', 'rle', true],
      ['    P := buildZeroPairs(Z); st := buildSparseTable(P)', 'rmq', true],
      ['    ans := make([]int, len(queries))', undefined],
      ['    for qi, q := range queries {', undefined],
      ['        l, r := q[0], q[1]', undefined],
      ['        jl, jr := lastLe(starts, l), lastLe(starts, r)', 'locate', true],
      ['        best := rmqInner(st, zRidx, jl, jr)', undefined],
      ['        best = max(best, leftBoundaryPair(R, jl, jr, l, r))', 'boundary', true],
      ['        best = max(best, rightBoundaryPair(R, jl, jr, l, r))', undefined],
      ['        ans[qi] = total + best', undefined],
      ['    }', undefined],
      ['    return ans', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def maxActiveSectionsAfterTrade(self, s: str, queries: List[List[int]]) -> List[int]:', 'entry'],
      ['        R, Z, total = encode_runs(s)', 'rle', true],
      ['        P = [Z[i][3] + Z[i+1][3] for i in range(len(Z) - 1)]; st = build_st(P)', 'rmq', true],
      ['        ans = []', undefined],
      ['        for l, r in queries:', undefined],
      ['            jl, jr = last_le(starts, l), last_le(starts, r)', 'locate', true],
      ['            best = rmq_inner(st, zRidx, jl, jr)', undefined],
      ['            best = max(best, boundary_pair(R, jl, jr, l, r))', 'boundary', true],
      ['            ans.append(total + best)', undefined],
      ['        return ans', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    vector<int> maxActiveSectionsAfterTrade(string s, vector<vector<int>>& queries) {', 'entry'],
      ['        auto [R, Z, total] = encodeRuns(s);', 'rle', true],
      ['        auto st = buildSparseTable(Z);', 'rmq', true],
      ['        vector<int> ans(queries.size());', undefined],
      ['        for (int qi = 0; qi < (int)queries.size(); ++qi) {', undefined],
      ['            int l = queries[qi][0], r = queries[qi][1];', undefined],
      ['            int jl = lastLe(starts, l), jr = lastLe(starts, r);', 'locate', true],
      ['            int best = max({rmqInner(st, jl, jr), boundaryPair(R, jl, jr, l, r)});', 'boundary', true],
      ['            ans[qi] = total + best;', undefined],
      ['        }', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public int[] maxActiveSectionsAfterTrade(String s, int[][] queries) {', 'entry'],
      ['        RunData rd = encodeRuns(s);', 'rle', true],
      ['        int[][] st = buildSparseTable(rd.P);', 'rmq', true],
      ['        int[] ans = new int[queries.length];', undefined],
      ['        for (int qi = 0; qi < queries.length; qi++) {', undefined],
      ['            int l = queries[qi][0], r = queries[qi][1];', undefined],
      ['            int jl = lastLe(rd.starts, l), jr = lastLe(rd.starts, r);', 'locate', true],
      ['            int best = Math.max(rmqInner(st, rd, jl, jr), boundaryPair(rd, jl, jr, l, r));', 'boundary', true],
      ['            ans[qi] = rd.total + best;', undefined],
      ['        }', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    const queries = parseTupleList(inputs.queries, 2, 1, 6);
    if (!/^[01]{1,12}$/.test(s) || !queries) return [];
    const n = s.length;
    if (queries.some(([l, r]) => l < 0 || r < l || r >= n)) return [];

    // 1. Run-length encoding
    interface Run { c: number; st: number; en: number }
    const R: Run[] = [];
    for (let i = 0; i < n; ) {
      let j = i;
      while (j < n && s[j] === s[i]) j++;
      R.push({ c: s[i] === '1' ? 1 : 0, st: i, en: j - 1 });
      i = j;
    }
    const Z = R.map((r, rIdx) => ({ rIdx, st: r.st, en: r.en, len: r.en - r.st + 1 })).filter((_, idx) => R[idx].c === 0);
    const P: number[] = [];
    for (let i = 0; i + 1 < Z.length; i++) P.push(Z[i].len + Z[i + 1].len);
    const total = s.split('').filter((c) => c === '1').length;

    // Build small RMQ binary tree over P for visualization
    interface RmqNode {
      id: number;
      lo: number;
      hi: number;
      val: number;
      parentId: number | null;
      side?: 'left' | 'right';
    }
    const rmqNodes: RmqNode[] = [];
    const buildRmq = (id: number, lo: number, hi: number, parentId: number | null, side?: 'left' | 'right'): number => {
      if (lo === hi) {
        rmqNodes.push({ id, lo, hi, val: P[lo], parentId, side });
        return P[lo];
      }
      const mid = (lo + hi) >> 1;
      const lv = buildRmq(id * 2, lo, mid, id, 'left');
      const rv = buildRmq(id * 2 + 1, mid + 1, hi, id, 'right');
      const v = Math.max(lv, rv);
      rmqNodes.push({ id, lo, hi, val: v, parentId, side });
      return v;
    };
    if (P.length > 0) buildRmq(1, 0, P.length - 1, null);
    rmqNodes.sort((a, b) => a.id - b.id);

    const makeRmqTree = (hlLo?: number, hlHi?: number): TreeHeapNode[] => {
      if (rmqNodes.length === 0) {
        return [{ id: 'empty', label: `T=${total}`, sub: '0对零段', parentId: null, tone: 'neutral' }];
      }
      return rmqNodes.map((u) => {
        const covered = hlLo !== undefined && hlHi !== undefined && u.lo >= hlLo && u.hi <= hlHi;
        return {
          id: `r-${u.id}`,
          label: `mx=${u.val}`,
          sub: u.lo === u.hi ? `P[${u.lo}]` : `P[${u.lo}..${u.hi}]`,
          parentId: u.parentId === null ? null : `r-${u.parentId}`,
          side: u.side,
          tone: covered ? 'emerald' : 'neutral',
        };
      });
    };

    const starts = R.map((r) => r.st);
    const zRidx = Z.map((z) => z.rIdx);
    const lastLe = (arr: number[], x: number) => {
      let lo = 0;
      let hi = arr.length;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (arr[m] <= x) lo = m + 1;
        else hi = m;
      }
      return lo - 1;
    };
    const firstGe = (arr: number[], x: number) => {
      let lo = 0;
      let hi = arr.length;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (arr[m] < x) lo = m + 1;
        else hi = m;
      }
      return lo;
    };
    const seg = (k: number, l: number, r: number) => Math.min(R[k].en, r) - Math.max(R[k].st, l) + 1;
    const rmqQuery = (l: number, r: number) => {
      let best = 0;
      for (let i = l; i <= r; i++) best = Math.max(best, P[i]);
      return best;
    };

    const steps: V2TraceFrame[] = [];
    const ans: number[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `s="${s}", T=${total}, q=${queries.length}`,
        caption: `传入二进制串 ` + `\`"${s}"\`` + `（原有 ` + `\`1\`` + ` 总数 $T = ${total}$）与 $${queries.length}$ 个独立区间查询。`,
        vars: [
          { name: 's', value: `"${s}"` },
          { name: 'T', value: String(total), changed: true, tone: 'sky' },
        ],
      },
      badges: [
        { label: '原有 1 总数 T', value: String(total), tone: 'sky' },
        { label: '查询数', value: String(queries.length) },
      ],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'tree',
          nodes: makeRmqTree(),
          auxLabel: '游程分解',
          auxItems: R.map((r) => ({ value: `${r.c === 1 ? '1' : '0'}×${r.en - r.st + 1}`, tone: r.c === 1 ? 'sky' : 'neutral' })),
        },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '建 RLE 与 RMQ',
        lineKey: 'rmq',
        inlay: `零段=${Z.length}, 相邻对 P=[${P.join(',')}]`,
        caption: `提取 $${Z.length}$ 个零段并构造相邻零段长度和 $P = [${P.join(', ')}]$，建立 RMQ 结构供 $O(1)$ 查内部最大净收益。`,
        vars: [
          { name: 'Z 段数', value: String(Z.length), changed: true, tone: 'sky' },
          { name: 'P', value: formatIntArray(P), changed: true, tone: 'sky' },
        ],
      },
      badges: [
        { label: '零段数', value: String(Z.length), tone: 'sky' },
        { label: 'P', value: formatIntArray(P) },
      ],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'tree',
          nodes: makeRmqTree(),
          auxLabel: '相邻零段和 P',
          auxItems: P.length > 0 ? P.map((v, i) => ({ value: `P[${i}]=${v}`, tone: 'sky' })) : [{ value: '无相邻零段对' }],
        },
      },
    });

    for (let qi = 0; qi < queries.length; qi++) {
      const [l, r] = queries[qi];
      const jl = lastLe(starts, l);
      const jr = lastLe(starts, r);
      const ia = firstGe(zRidx, jl + 1);
      const ib = lastLe(zRidx, jr - 1);
      const innerGain = ia <= ib - 1 ? rmqQuery(ia, ib - 1) : 0;

      let leftPair = 0;
      if (R[jl].c === 0 && jl + 2 <= jr && R[jl + 1].c === 1 && R[jl + 2].c === 0) {
        const pair = jl + 2 < jr ? R[jl + 2].en - R[jl + 2].st + 1 : seg(jl + 2, l, r);
        leftPair = seg(jl, l, r) + pair;
      }
      let rightPair = 0;
      if (R[jr].c === 0 && jr - 2 >= jl && R[jr - 1].c === 1 && R[jr - 2].c === 0) {
        const pair = jr - 2 > jl ? R[jr - 2].en - R[jr - 2].st + 1 : seg(jr - 2, l, r);
        rightPair = seg(jr, l, r) + pair;
      }

      const best = Math.max(0, innerGain, leftPair, rightPair);
      const res = total + best;
      ans.push(res);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `查询 ${qi}: [${l},${r}]`,
          lineKey: 'boundary',
          inlay: `inner=${innerGain}, L=${leftPair}, R=${rightPair} -> T+${best}=${res}`,
          caption: `查询子串 $s[${l}..${r}] = \\text{"${s.slice(l, r + 1)}"}$（游程 $[${jl}, ${jr}]$）：内部 RMQ $= ${innerGain}$，左端截断配对 $= ${leftPair}$，右端截断配对 $= ${rightPair}$，最优净增 $${best}$，答案 $T + ${best} = ${res}$。`,
          vars: [
            { name: '[l, r]', value: `[${l}, ${r}]`, changed: true, tone: 'sky' },
            { name: 'inner / L / R', value: `${innerGain} / ${leftPair} / ${rightPair}`, changed: true, tone: 'sky' },
            { name: 'ans[qi]', value: `${total} + ${best} = ${res}`, changed: true, tone: 'emerald' },
          ],
        },
        badges: [
          { label: `q[${qi}]`, value: `[${l},${r}]`, tone: 'sky' },
          { label: 'maxGain', value: String(best), tone: 'emerald' },
          { label: '结果', value: String(res), tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'tree',
            nodes: makeRmqTree(ia <= ib - 1 ? ia : undefined, ia <= ib - 1 ? ib - 1 : undefined),
            auxLabel: '已答查询',
            auxItems: ans.map((v, idx) => ({
              value: `q${idx}:${v}`,
              tone: idx === qi ? 'emerald' : 'sky',
            })),
          },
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
        caption: `全部 $${queries.length}$ 次独立查询回答完毕，返回结果数组 $${ansStr}$。`,
        vars: [{ name: 'ans', value: ansStr, changed: true, tone: 'emerald' }],
        returnValue: ansStr,
      },
      badges: [{ label: 'answer', value: ansStr, tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'tree',
          nodes: makeRmqTree(),
          auxLabel: '最终答案',
          auxItems: ans.map((v, idx) => ({ value: `q${idx}:${v}`, tone: 'emerald' })),
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #3505 使 K 个子数组内元素相等的最少操作数
// ============================================================================
const spec3505: V2ProblemSpec = {
  id: 3505,
  archetype: '对顶堆滑动中位数 + 分组 DP',
  triggerCue: '看到「选至少 $k$ 个互不重叠、长恰为 $x$ 的子数组，靠 $\\pm 1$ 使各段内元素全相等且总操作最少」，优先想到**两层解耦**：第一层用**对顶堆 + 懒删除** $O(n \\log n)$ 算每窗到中位数的距离和 `cost[i]`，第二层用 $O(nk)$ **分组 DP** 选 $k$ 个不重叠窗口。',
  summary: '第一层用大根堆 `small` 与小根堆 `large` 配合懒删除实时维护长 $x$ 窗口的上下半部和，算出单窗代价 `cost[i]`；第二层做分组 DP `dp[j][i] = min(dp[j][i-1], dp[j-1][max(i-x, 0)] + cost[i-1])`。',
  timeTex: 'O(n \\log n + nk)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每个长度 $x$ 的窗口单独排序求中位数为什么会超时？',
      lead: '数组长 $n \\le 10^5$，若对每个滑动窗口都复制排序求代价，单层预处理就需要 $O(n x \\log x)$，当 $x \\approx n/2$ 时高达 $10^{10}$ 必然超时。',
      bullets: [
        '相邻两个窗口只相差「右端进 1 个、左端出 1 个」，其余 $x - 1$ 个元素完全重合。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '单窗最小代价 $=$ 各元素到中位数的绝对差之和',
      lead: '将窗口内元素按中位数切为下半部 `small`（大根堆，堆顶即下中位数 `med`）和上半部 `large`（小根堆），同时维护两半的有效个数与和，即可 $O(1)$ 算出单窗代价 $\\text{sum}_L - \\text{sum}_S + \\text{med} \\cdot (\\text{sz}_S - \\text{sz}_L)$。',
      bullets: [
        '因为各窗口代价非负，「至少 $k$ 个」的最优解一定「恰好 $k$ 个」，且窗口互不重叠故总代价直接相加。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '对顶堆懒删除 $O(n \\log n)$ 产出 `cost[]`，分组 DP $O(nk)$ 选出最优 $k$ 段',
      lead: '对顶堆滑过全部窗口产出代价数组 `cost[0..m-1]`；随后定义 `dp[j][i]` 为前 $i$ 个窗口中选 $j$ 个互不重叠段的最小总代价，每步只需比较「不选当前窗」与「选当前窗并跳回 $i - x$」。',
      formula: '\\text{cost} = \\text{sum}_L - \\text{sum}_S + \\text{med}\\cdot(\\text{sz}_S - \\text{sz}_L), \\qquad dp[j][i] = \\min\\bigl(dp[j][i-1],\\; dp[j-1][\\max(i-x,0)] + \\text{cost}[i-1]\\bigr)',
      formulaCaption: '平衡对顶堆必须使用显式维护的有效个数 `szS, szL`，绝不能用含待删元素的物理堆长度。',
      bullets: [
        '约束 $k \\le 15$ 保证第二层 DP 状态总数至多 $16 \\times 10^5$，整体高效通过。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '对顶堆平衡判据只能看有效计数 `sz`',
      detail: '懒删除机制下堆内滞留着已失效的旧值，若拿物理 `len` 做平衡判断会在重复值密集时立即算错中位数。',
    },
    {
      label: '单窗代价与 DP 表必须使用 64 位整数',
      detail: '值域 $\\pm 10^6$、窗口长达 $10^5$ 时单窗代价可达 $2 \\times 10^{11}$，超过 32 位整型上限。',
    },
    {
      label: '不重叠转移下标为 `max(i - x, 0)`',
      detail: '选中起点为 $i - 1$ 的窗口会占据 $[i-1, i+x-2]$，前面只能取前 $i - x$ 个窗口，切勿写成 `i - x + 1`。',
    },
  ],
  statement: {
    description: [
      '给你整数数组 $\\text{nums}$ 与两个整数 $x, k$。每次操作可将任意元素加 $1$ 或减 $1$。',
      '返回使 $\\text{nums}$ 中至少包含 $k$ 个长度恰好为 $x$ 的互不重叠全等子数组所需的最少操作数。',
    ],
    examples: [
      { input: 'nums = [5,-2,1,3,7,3,6,4,-1], x = 3, k = 2', output: '8', explanation: '选 $[1..3]$ 统一为 $1$（代价 $5$）与 $[5..7]$ 统一为 $4$（代价 $3$），共 $8$ 次操作。' },
      { input: 'nums = [9,-2,-2,-2,1,5], x = 2, k = 2', output: '3', explanation: '选 $[1..2]$（代价 $0$）与 $[3..4]$（代价 $3$），共 $3$ 次操作。' },
    ],
    constraints: ['$2 \\le \\text{nums.length} \\le 10^5$', '$-10^6 \\le \\text{nums}[i] \\le 10^6$', '$1 \\le k \\le 15, \\; 2 \\le k \\cdot x \\le n$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '5, -2, 1, 3, 7, 3, 6, 4, -1' },
    { key: 'x', label: 'x =', widthClass: 'w-14', placeholder: '3' },
    { key: 'k', label: 'k =', widthClass: 'w-14', placeholder: '2' },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (x=3,k=2)', inputs: { nums: '5, -2, 1, 3, 7, 3, 6, 4, -1', x: '3', k: '2' }, expectedReturn: '8' },
    { id: 'ex2', label: '示例 2 (x=2,k=2)', inputs: { nums: '9, -2, -2, -2, 1, 5', x: '2', k: '2' }, expectedReturn: '3' },
    { id: 'edge', label: '紧贴 k*x==n', inputs: { nums: '1, 4, 2, 5', x: '2', k: '2' }, expectedReturn: '6' },
  ],
  invalidMessage: '请输入 nums（2..10 项）、x>=2、k>=1 且满足 k*x <= len(nums)。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func minOperations(nums []int, x, k int) int64 {', 'entry'],
      ['    cost := windowCosts(nums, x) // 对顶堆 + 懒删除算每窗中位数代价', 'init', true],
      ['    m := len(cost); const INF = int64(1e18)', 'slide', true],
      ['    dp := make([][]int64, k+1)', undefined],
      ['    for j := range dp { dp[j] = make([]int64, m+1) }', undefined],
      ['    for j := 1; j <= k; j++ {', undefined],
      ['        dp[j][0] = INF', undefined],
      ['        for i := 1; i <= m; i++ {', undefined],
      ['            prev := max(i-x, 0)', undefined],
      ['            dp[j][i] = min(dp[j][i-1], dp[j-1][prev]+cost[i-1])', 'dp', true],
      ['        }', undefined],
      ['    }', undefined],
      ['    return dp[k][m]', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def minOperations(self, nums: List[int], x: int, k: int) -> int:', 'entry'],
      ['        cost = self._window_costs(nums, x)  # 对顶堆 + 懒删除', 'init', true],
      ['        m, INF = len(cost), 10**18', 'slide', true],
      ['        dp = [[0] * (m + 1) for _ in range(k + 1)]', undefined],
      ['        for j in range(1, k + 1):', undefined],
      ['            dp[j][0] = INF', undefined],
      ['            for i in range(1, m + 1):', undefined],
      ['                dp[j][i] = min(dp[j][i - 1], dp[j - 1][max(i - x, 0)] + cost[i - 1])', 'dp', true],
      ['        return dp[k][m]', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    long long minOperations(vector<int>& nums, int x, int k) {', 'entry'],
      ['        vector<long long> cost = windowCosts(nums, x);', 'init', true],
      ['        int m = cost.size(); const long long INF = 1e18;', 'slide', true],
      ['        vector<vector<long long>> dp(k + 1, vector<long long>(m + 1, INF));', undefined],
      ['        fill(dp[0].begin(), dp[0].end(), 0LL);', undefined],
      ['        for (int j = 1; j <= k; ++j)', undefined],
      ['            for (int i = 1; i <= m; ++i)', undefined],
      ['                dp[j][i] = min(dp[j][i - 1], dp[j - 1][max(i - x, 0)] + cost[i - 1]);', 'dp', true],
      ['        return dp[k][m];', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public long minOperations(int[] nums, int x, int k) {', 'entry'],
      ['        long[] cost = windowCosts(nums, x);', 'init', true],
      ['        int m = cost.length; final long INF = Long.MAX_VALUE / 2;', 'slide', true],
      ['        long[][] dp = new long[k + 1][m + 1];', undefined],
      ['        for (int j = 1; j <= k; j++) {', undefined],
      ['            dp[j][0] = INF;', undefined],
      ['            for (int i = 1; i <= m; i++)', undefined],
      ['                dp[j][i] = Math.min(dp[j][i - 1], dp[j - 1][Math.max(i - x, 0)] + cost[i - 1]);', 'dp', true],
      ['        }', undefined],
      ['        return dp[k][m];', 'ret', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums, 2, 10, -1_000_000, 1_000_000);
    const x = parseIntStrict(inputs.x, 2, 10);
    const k = parseIntStrict(inputs.k, 1, 5);
    if (!nums || x === null || k === null || k * x > nums.length) return [];

    const n = nums.length;
    const m = n - x + 1;

    // Build dual-heap tree visualization for a window [l..r]
    const buildDualHeapTree = (win: number[], med: number, winCost: number): TreeHeapNode[] => {
      const sorted = [...win].sort((a, b) => a - b);
      const half = Math.ceil(sorted.length / 2);
      const small = sorted.slice(0, half).reverse(); // max-heap order (top = med)
      const large = sorted.slice(half); // min-heap order
      const nodes: TreeHeapNode[] = [
        { id: 'med', label: `med=${med}`, sub: `cost=${winCost}`, parentId: null, tone: 'emerald', pointer: '中位数' },
      ];
      if (small.length > 0) {
        nodes.push({ id: 's0', label: String(small[0]), sub: 'small顶', parentId: 'med', side: 'left', tone: 'sky' });
        if (small.length > 1) nodes.push({ id: 's1', label: String(small[1]), sub: 'small', parentId: 's0', side: 'left', tone: 'neutral' });
        if (small.length > 2) nodes.push({ id: 's2', label: String(small[2]), sub: 'small', parentId: 's0', side: 'right', tone: 'neutral' });
      }
      if (large.length > 0) {
        nodes.push({ id: 'l0', label: String(large[0]), sub: 'large顶', parentId: 'med', side: 'right', tone: 'pink' });
        if (large.length > 1) nodes.push({ id: 'l1', label: String(large[1]), sub: 'large', parentId: 'l0', side: 'left', tone: 'neutral' });
        if (large.length > 2) nodes.push({ id: 'l2', label: String(large[2]), sub: 'large', parentId: 'l0', side: 'right', tone: 'neutral' });
      }
      return nodes;
    };

    const steps: V2TraceFrame[] = [];
    const costs: number[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `n=${n}, x=${x}, k=${k}`,
        caption: `传入数组 $[${nums.join(', ')}]$，需选出 $k = ${k}$ 个长 $x = ${x}$ 的互不重叠全等子数组，使总操作数最小。`,
        vars: [
          { name: 'n, x, k', value: `${n}, ${x}, ${k}`, tone: 'sky' },
          { name: '窗口数 m', value: String(m) },
        ],
      },
      badges: [
        { label: 'x', value: String(x), tone: 'sky' },
        { label: 'k', value: String(k), tone: 'sky' },
      ],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'heap',
          nodes: [{ id: 'init', label: `m=${m}`, sub: '待滑窗', parentId: null, tone: 'sky' }],
          auxLabel: '输入数组',
          auxItems: nums.map((v, i) => ({ value: `[${i}]:${v}` })),
        },
      },
    });

    // Phase 1: exact sliding window median cost
    for (let i = 0; i < m; i++) {
      const win = nums.slice(i, i + x);
      const sorted = [...win].sort((a, b) => a - b);
      const half = Math.ceil(x / 2);
      const med = sorted[half - 1];
      let sumS = 0;
      let sumL = 0;
      for (let t = 0; t < half; t++) sumS += sorted[t];
      for (let t = half; t < x; t++) sumL += sorted[t];
      const c = sumL - sumS + med * (half - (x - half));
      costs.push(c);

      steps.push({
        debug: {
          stage: i === 0 ? 'INIT' : 'PHASE1',
          stageLabel: `滑窗 W${i} [${i}..${i + x - 1}]`,
          lineKey: i === 0 ? 'init' : 'slide',
          inlay: `med=${med}, cost[${i}]=${c}`,
          caption: `窗口 $W_${i} = [${win.join(', ')}]$：对顶堆中位数 $\\text{med} = ${med}$，下半部和 $${sumS}$、上半部和 $${sumL}$，算得单窗代价 $\\text{cost}[${i}] = ${c}$。`,
          vars: [
            { name: '窗口', value: `[${i}..${i + x - 1}]`, changed: true, tone: 'sky' },
            { name: 'med', value: String(med), changed: true, tone: 'emerald' },
            { name: `cost[${i}]`, value: String(c), changed: true, tone: 'emerald' },
          ],
        },
        badges: [
          { label: `W${i}`, value: `[${win.join(',')}]`, tone: 'sky' },
          { label: 'med', value: String(med), tone: 'emerald' },
          { label: 'cost', value: String(c), tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'heap',
            nodes: buildDualHeapTree(win, med, c),
            auxLabel: '窗口代价 cost[]',
            auxItems: costs.map((v, idx) => ({ value: `W${idx}:${v}`, tone: idx === i ? 'emerald' : 'sky' })),
          },
        },
      });
    }

    // Phase 2: Grouped DP
    const INF = 1e15;
    const dp: number[][] = Array.from({ length: k + 1 }, () => new Array<number>(m + 1).fill(INF));
    for (let i = 0; i <= m; i++) dp[0][i] = 0;

    for (let j = 1; j <= k; j++) {
      dp[j][0] = INF;
      for (let i = 1; i <= m; i++) {
        const prev = Math.max(i - x, 0);
        dp[j][i] = Math.min(dp[j][i - 1], dp[j - 1][prev] + costs[i - 1]);
      }

      steps.push({
        debug: {
          stage: 'PHASE2',
          stageLabel: `分组 DP 第 ${j} 层`,
          lineKey: 'dp',
          inlay: `dp[${j}][${m}] = ${dp[j][m]}`,
          caption: `完成选 $j = ${j}$ 个互不重叠窗口的 DP 转移，前 $${m}$ 个窗口的最优总代价 ` + `\`dp[${j}][${m}]\`` + ` $= ${dp[j][m]}$。`,
          vars: [
            { name: '已选段数 j', value: String(j), changed: true, tone: 'sky' },
            { name: `dp[${j}][${m}]`, value: String(dp[j][m]), changed: true, tone: 'emerald' },
          ],
        },
        badges: [
          { label: '阶段', value: `选 ${j} 段`, tone: 'sky' },
          { label: `dp[${j}][m]`, value: String(dp[j][m]), tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'heap',
            nodes: buildHeapNodes(
              costs.map((c, idx) => ({
                label: `W${idx}`,
                sub: `c=${c}`,
                tone: idx === m - 1 ? 'emerald' : 'sky',
              }))
            ),
            auxLabel: `dp[${j}][1..${m}]`,
            auxItems: dp[j].slice(1).map((v, idx) => ({
              value: `i=${idx + 1}:${v >= INF / 2 ? '∞' : v}`,
              tone: idx === m - 1 ? 'emerald' : 'neutral',
            })),
          },
        },
      });
    }

    const ans = dp[k][m];
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${ans}`,
        caption: `选出 $k = ${k}$ 个长 $x = ${x}$ 的不重叠子数组最少需要 $${ans}$ 次操作，返回 $${ans}$。`,
        vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
        returnValue: String(ans),
      },
      badges: [{ label: '最少操作数', value: String(ans), tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'heap',
          nodes: buildHeapNodes(
            costs.map((c, idx) => ({ label: `W${idx}`, sub: `c=${c}`, tone: 'sky' }))
          ),
          auxLabel: `dp[${k}]`,
          auxItems: dp[k].slice(1).map((v, idx) => ({
            value: `${v >= INF / 2 ? '∞' : v}`,
            tone: idx === m - 1 ? 'emerald' : 'neutral',
          })),
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #3525 求出数组的 X 值 II
// ============================================================================
const spec3525: V2ProblemSpec = {
  id: 3525,
  archetype: '非交换摘要线段树（余数计数向量）',
  triggerCue: '看到「持久单点修改 + 查询任意后缀中乘积 $\\bmod k = x$（$k \\le 5$）的非空前缀数」，优先想到**线段树维护 `(整段余数 prod, 前缀余数计数向量 cnt[0..k-1])`**，合并时保持左右顺序不可交换。',
  summary: '线段树每个节点记录整段乘积余数 `prod` 与段内各余数非空前缀数量 `cnt[0..k-1]`；每次查询先单点更新并沿树高回溯合并，再对后缀 `[start, n-1]` 保序合并返回 `cnt[x]`。',
  timeTex: 'O(nk + qk \\log n)',
  spaceTex: 'O(nk)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每次查询从 `start` 扫到末尾累乘取模为什么超时？',
      lead: '数组长 $n \\le 10^5$、查询数 $q \\le 2 \\times 10^4$，逐查询线性扫描需要 $O(nq) = 2 \\times 10^9$ 次运算，必然超时。',
      bullets: [
        '「移除任意后缀且非空」等价于只统计后缀 `nums[start..n-1]` 的非空前缀乘积余数。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '小模数 $k \\le 5$：把前缀余数分布压成长为 $k$ 的可合并向量',
      lead: '将相邻两段 $L, R$ 拼成 $L \\mid R$ 时，新段的前缀要么完全在 $L$ 内（直接取 `L.cnt`），要么是「整段 $L$ 接上 $R$ 的某个前缀」，其余数从 $r_2$ 映射为 $(p_L \\cdot r_2) \\bmod k$。',
      bullets: [
        '节点状态仅需 $1$ 个整数 `prod` 加长度 $k \\le 5$ 的数组 `cnt`，一次合并仅 $O(k)$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '保序线段树点修区查，单次查询 $O(k \\log n)$',
      lead: '修改是持久的：每个查询先更新叶子 `nums[idx] = val % k` 并沿祖先链重算摘要，再对后缀 `[start, n-1]` 做严格保序的区间合并，直接读出 `cnt[x]`。',
      formula: '\\text{cnt}[r] = \\text{cnt}_L[r] + \\sum_{(p_L \\cdot r_2) \\bmod k = r} \\text{cnt}_R[r_2], \\qquad p = (p_L \\cdot p_R) \\bmod k',
      formulaCaption: '合并运算满足结合律但不满足交换律，迭代线段树必须用 `resL` 向右、`resR` 向左双累积器保序拼接。',
      bullets: [
        '入树前先对 $k$ 取模，所有乘法保持在 $k^2 \\le 25$ 之内彻底杜绝溢出。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '区间合并不可交换，必须严格保序',
      detail: '拼接 `L|R` 与 `R|L` 的余数映射完全不同；递归线段树按先左后右自然保序，迭代线段树必须区分左右累积器方向。',
    },
    {
      label: '先持久化更新再查询',
      detail: '每次查询的 `nums[index] = value` 对后续所有查询永久生效，且必须在本次查询统计前完成更新。',
    },
    {
      label: '单位元 `prod = 1` 且先取模',
      detail: '空段单位元的 `prod` 必须为 $1$（非 $0$），且原始元素高达 $10^9$ 须先 `% k` 再存入叶子。',
    },
  ],
  statement: {
    description: [
      '给你正整数数组 $\\text{nums}$、正整数 $k$（$1 \\le k \\le 5$）及查询数组 `queries`，其中 `queries[i] = [index, value, start, x]`。',
      '每次查询先将 `nums[index]` 永久更新为 `value`，再求后缀 `nums[start..n-1]` 中有多少个非空前缀的乘积对 $k$ 取余恰好等于 $x$。',
    ],
    examples: [
      { input: 'nums = [1,2,3,4,5], k = 3, queries = [[2,2,0,2],[3,3,3,0],[0,1,0,1]]', output: '[2, 2, 2]', explanation: '三次持久修改与后缀统计依次返回 $2, 2, 2$。' },
      { input: 'nums = [1,2,4,8,16,32], k = 4, queries = [[0,2,0,2],[0,2,0,1]]', output: '[1, 0]', explanation: '更新后前缀余数依次为 $2,0,0,0,0,0$，余 $2$ 有 $1$ 个，余 $1$ 有 $0$ 个。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$1 \\le k \\le 5$', '$1 \\le \\text{queries.length} \\le 2 \\times 10^4$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-36', placeholder: '1, 2, 3, 4, 5' },
    { key: 'k', label: 'k =', widthClass: 'w-12', placeholder: '3' },
    { key: 'queries', label: 'queries =', widthClass: 'w-52', placeholder: '[2,2,0,2],[3,3,3,0],[0,1,0,1]' },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (k=3)', inputs: { nums: '1, 2, 3, 4, 5', k: '3', queries: '[2,2,0,2],[3,3,3,0],[0,1,0,1]' }, expectedReturn: '[2, 2, 2]' },
    { id: 'ex2', label: '示例 2 (k=4)', inputs: { nums: '1, 2, 4, 8, 16, 32', k: '4', queries: '[0,2,0,2],[0,2,0,1]' }, expectedReturn: '[1, 0]' },
    { id: 'ex3', label: '示例 3 (k=2)', inputs: { nums: '1, 1, 2, 1, 1', k: '2', queries: '[2,1,0,1]' }, expectedReturn: '[5]' },
  ],
  invalidMessage: '请输入 nums（1..8 项正整数）、k（1..5）及 queries 四元组 [idx,val,start,x]。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func resultArray(nums []int, k int, queries [][]int) []int64 {', 'entry'],
      ['    n := len(nums); prod := make([]int, 2*n); cnt := make([][]int64, 2*n)', 'build', true],
      ['    for i := 0; i < n; i++ { setLeaf(n+i, nums[i]) }', undefined],
      ['    for i := n - 1; i >= 1; i-- { pull(i) }', undefined],
      ['    ans := make([]int64, 0, len(queries))', undefined],
      ['    for _, q := range queries {', undefined],
      ['        idx, val, start, x := q[0], q[1], q[2], q[3]', undefined],
      ['        setLeaf(idx+n, val); for j := idx + n; j > 1; j >>= 1 { pull(j >> 1) }', 'update', true],
      ['        c := querySuffix(start, n)', 'query', true],
      ['        ans = append(ans, c[x])', undefined],
      ['    }', undefined],
      ['    return ans', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def resultArray(self, nums: List[int], k: int, queries: List[List[int]]) -> List[int]:', 'entry'],
      ['        n = len(nums); tree = build_seg(nums, k)', 'build', true],
      ['        ans = []', undefined],
      ['        for idx, val, start, x in queries:', undefined],
      ['            update(tree, idx, val, k)', 'update', true],
      ['            _, cnt = query(tree, start, n, k)', 'query', true],
      ['            ans.append(cnt[x])', undefined],
      ['        return ans', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    vector<long long> resultArray(vector<int>& nums, int k, vector<vector<int>>& queries) {', 'entry'],
      ['        int n = nums.size(); build(nums, k);', 'build', true],
      ['        vector<long long> ans;', undefined],
      ['        for (auto& q : queries) {', undefined],
      ['            update(q[0], q[1]);', 'update', true],
      ['            auto cnt = query(q[2], n);', 'query', true],
      ['            ans.push_back(cnt[q[3]]);', undefined],
      ['        }', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public long[] resultArray(int[] nums, int k, int[][] queries) {', 'entry'],
      ['        int n = nums.length; build(nums, k);', 'build', true],
      ['        long[] ans = new long[queries.length];', undefined],
      ['        for (int i = 0; i < queries.length; i++) {', undefined],
      ['            update(queries[i][0], queries[i][1]);', 'update', true],
      ['            long[] cnt = query(queries[i][2], n);', 'query', true],
      ['            ans[i] = cnt[queries[i][3]];', undefined],
      ['        }', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums, 1, 8, 1, 1_000_000_000);
    const k = parseIntStrict(inputs.k, 1, 5);
    const queries = parseTupleList(inputs.queries, 4, 1, 6);
    if (!nums || k === null || !queries) return [];
    const n = nums.length;
    if (queries.some(([idx, val, st, x]) => idx < 0 || idx >= n || val < 1 || st < 0 || st >= n || x < 0 || x >= k)) {
      return [];
    }

    interface Summary { prod: number; cnt: number[] }
    const mergeSum = (A: Summary, B: Summary): Summary => {
      const c = [...A.cnt];
      for (let r2 = 0; r2 < k; r2++) {
        if (B.cnt[r2] > 0) c[(A.prod * r2) % k] += B.cnt[r2];
      }
      return { prod: (A.prod * B.prod) % k, cnt: c };
    };
    const makeLeaf = (v: number): Summary => {
      const m = v % k;
      const c = new Array<number>(k).fill(0);
      c[m] = 1;
      return { prod: m, cnt: c };
    };

    interface SNode {
      id: number;
      lo: number;
      hi: number;
      parentId: number | null;
      side?: 'left' | 'right';
      sum: Summary;
    }
    const seg = new Map<number, SNode>();
    const order: number[] = [];
    const curArr = [...nums];

    const build = (id: number, lo: number, hi: number, parentId: number | null, side?: 'left' | 'right'): Summary => {
      order.push(id);
      if (lo === hi) {
        const s = makeLeaf(curArr[lo]);
        seg.set(id, { id, lo, hi, parentId, side, sum: s });
        return s;
      }
      const mid = (lo + hi) >> 1;
      seg.set(id, { id, lo, hi, parentId, side, sum: { prod: 1, cnt: new Array<number>(k).fill(0) } });
      const L = build(id * 2, lo, mid, id, 'left');
      const R = build(id * 2 + 1, mid + 1, hi, id, 'right');
      const merged = mergeSum(L, R);
      seg.get(id)!.sum = merged;
      return merged;
    };
    build(1, 0, n - 1, null);

    const update = (id: number, pos: number, val: number, path: Set<number>): Summary => {
      const u = seg.get(id)!;
      path.add(id);
      if (u.lo === u.hi) {
        u.sum = makeLeaf(val);
        return u.sum;
      }
      const mid = (u.lo + u.hi) >> 1;
      if (pos <= mid) update(id * 2, pos, val, path);
      else update(id * 2 + 1, pos, val, path);
      u.sum = mergeSum(seg.get(id * 2)!.sum, seg.get(id * 2 + 1)!.sum);
      return u.sum;
    };

    const query = (id: number, l: number, r: number, hit: Set<number>): Summary => {
      const u = seg.get(id)!;
      if (l <= u.lo && u.hi <= r) {
        hit.add(id);
        return u.sum;
      }
      const mid = (u.lo + u.hi) >> 1;
      if (r <= mid) return query(id * 2, l, r, hit);
      if (l > mid) return query(id * 2 + 1, l, r, hit);
      return mergeSum(query(id * 2, l, r, hit), query(id * 2 + 1, l, r, hit));
    };

    const makeTreeNodes = (hl: Set<number>, tone: MathStateTone = 'sky'): TreeHeapNode[] =>
      order.map((id) => {
        const u = seg.get(id)!;
        return {
          id: `x-${id}`,
          label: `p=${u.sum.prod}`,
          sub: `[${u.sum.cnt.join(',')}]`,
          parentId: u.parentId === null ? null : `x-${u.parentId}`,
          side: u.side,
          tone: hl.has(id) ? tone : 'neutral',
          pointer: u.lo === u.hi ? `#${u.lo}` : undefined,
        };
      });

    const steps: V2TraceFrame[] = [];
    const ans: number[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `nums=[${nums.join(',')}], k=${k}, q=${queries.length}`,
        caption: `传入数组 $[${nums.join(', ')}]$、模数 $k = ${k}$ 与 $${queries.length}$ 次持久修改后缀查询。`,
        vars: [
          { name: 'nums', value: formatIntArray(nums) },
          { name: 'k', value: String(k), tone: 'sky' },
        ],
      },
      badges: [{ label: '模数 k', value: String(k), tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'tree',
          nodes: makeTreeNodes(new Set()),
          auxLabel: '数组 mod k',
          auxItems: curArr.map((v, i) => ({ value: `[${i}]:${v % k}` })),
        },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '建余数线段树',
        lineKey: 'build',
        inlay: `root: p=${seg.get(1)!.sum.prod}, cnt=[${seg.get(1)!.sum.cnt.join(',')}]`,
        caption: `建树完成，每个节点维护整段乘积余数 $p$ 与长度为 $${k}$ 的前缀余数计数向量 ` + '`cnt`' + `。`,
        vars: [
          { name: 'root.prod', value: String(seg.get(1)!.sum.prod), tone: 'sky' },
          { name: 'root.cnt', value: formatIntArray(seg.get(1)!.sum.cnt), changed: true, tone: 'sky' },
        ],
      },
      badges: [{ label: 'root.cnt', value: formatIntArray(seg.get(1)!.sum.cnt), tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'tree',
          nodes: makeTreeNodes(new Set([1]), 'sky'),
          auxLabel: '根余数计数',
          auxItems: seg.get(1)!.sum.cnt.map((c, r) => ({ value: `r${r}:${c}`, tone: 'sky' })),
        },
      },
    });

    for (let qi = 0; qi < queries.length; qi++) {
      const [idx, val, start, x] = queries[qi];
      curArr[idx] = val;
      const upPath = new Set<number>();
      update(1, idx, val, upPath);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `q${qi} 点改 [${idx}]=${val}`,
          lineKey: 'update',
          inlay: `nums[${idx}]=${val} (mod ${k} = ${val % k})`,
          caption: `第 $${qi}$ 次查询先持久更新 $\\text{nums}[${idx}] = ${val}$（$\\bmod ${k} = ${val % k}$），沿叶子到根重算 $${upPath.size}$ 个节点摘要。`,
          vars: [
            { name: 'update', value: `[${idx}] ← ${val}`, changed: true, tone: 'sky' },
            { name: 'nums', value: formatIntArray(curArr) },
          ],
        },
        badges: [
          { label: `q[${qi}] 更新`, value: `[${idx}]←${val}`, tone: 'sky' },
          { label: 'mod k', value: String(val % k) },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'tree',
            nodes: makeTreeNodes(upPath, 'sky'),
            auxLabel: '数组 mod k',
            auxItems: curArr.map((v, i) => ({ value: `[${i}]:${v % k}`, tone: i === idx ? 'sky' : 'neutral' })),
          },
        },
      });

      const qHit = new Set<number>();
      const resSum = query(1, start, n - 1, qHit);
      const valAns = resSum.cnt[x];
      ans.push(valAns);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `q${qi} 查后缀 [${start}..${n - 1}]`,
          lineKey: 'query',
          inlay: `cnt=[${resSum.cnt.join(',')}], cnt[${x}]=${valAns}`,
          caption: `保序合并后缀 $[${start}, ${n - 1}]$ 覆盖节点，得前缀余数分布 $[${resSum.cnt.join(', ')}]$，其中余 $${x}$ 的前缀数为 $${valAns}$。`,
          vars: [
            { name: '后缀', value: `[${start}..${n - 1}]` },
            { name: 'merged cnt', value: formatIntArray(resSum.cnt), changed: true, tone: 'emerald' },
            { name: `cnt[${x}]`, value: String(valAns), changed: true, tone: 'emerald' },
          ],
        },
        badges: [
          { label: '后缀', value: `[${start},${n - 1}]`, tone: 'sky' },
          { label: `cnt[${x}]`, value: String(valAns), tone: 'emerald' },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'tree',
            nodes: makeTreeNodes(qHit, 'emerald'),
            auxLabel: '合并余数向量',
            auxItems: [
              ...resSum.cnt.map((c, r) => ({ value: `r${r}:${c}`, tone: (r === x ? 'emerald' : 'neutral') as MathStateTone })),
              { value: `ans=${formatIntArray(ans)}`, tone: 'sky' },
            ],
          },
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
        caption: `全部 $${queries.length}$ 次查询完成，返回结果数组 $${ansStr}$。`,
        vars: [{ name: 'ans', value: ansStr, changed: true, tone: 'emerald' }],
        returnValue: ansStr,
      },
      badges: [{ label: 'result', value: ansStr, tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'tree',
          nodes: makeTreeNodes(new Set([1]), 'emerald'),
          auxLabel: '最终结果',
          auxItems: ans.map((v, i) => ({ value: `q${i}:${v}`, tone: 'emerald' })),
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #3841 查询树上回文路径
// ============================================================================
const spec3841: V2ProblemSpec = {
  id: 3841,
  archetype: '欧拉序树状数组 + 倍增 LCA + 异或掩码',
  triggerCue: '看到「无向树单点改节点字符 + 多次询问路径 $u \\to v$ 字符能否重排为回文串」，优先想到**26 位奇偶异或掩码 + 树上前缀异或差分**：用欧拉序树状数组做子树区间异或改，用倍增 LCA 补回交点字符。',
  summary: '把路径字符奇偶压成 26 位异或掩码，重排成回文等价于 `mask & (mask - 1) == 0`；利用欧拉序子树连续性，以差分树状数组 $O(\\log n)$ 维护根前缀异或 $M(v)$，结合倍增 LCA 求路径掩码。',
  timeTex: 'O((n + q)\\log n)',
  spaceTex: 'O(n \\log n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每次查询沿树路径逐点统计 26 个字母频次为什么超时？',
      lead: '树规模 $n \\le 5 \\times 10^4$、查询 $q \\le 5 \\times 10^4$，在链状树上单次路径遍历达 $O(n)$，总代价 $O(nq) \\approx 2.5 \\times 10^9$ 必然超时。',
      bullets: [
        '重排为回文只关心每个字母出现次数的奇偶性（至多 $1$ 个奇数次），完全无需知道具体顺序或精确次数。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '异或可约性：路径掩码 $=$ 两端根前缀异或再补回 LCA 字符',
      lead: '记 $M(v)$ 为根到 $v$ 的路径字符异或掩码，则 $M(u) \\oplus M(v)$ 自动抵消公共祖先段，只需再异或一次 `bit(letters[lca])` 即得整条路径的奇偶掩码。',
      bullets: [
        '修改节点 $u$ 的字符时，恰好只有 $u$ 的整个子树内所有节点的 $M(v)$ 需统一异或差分值 $d = \\text{bit}(\\text{old}) \\oplus \\text{bit}(\\text{new})$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '欧拉序把子树拉直成连续区间，树状数组 + 倍增 LCA $O(\\log n)$ 搞定',
      lead: '在 DFS 欧拉序上，节点 $u$ 的子树恰为连续区间 $[\\text{tin}_u, \\text{tout}_u]$；对树状数组在 $\\text{tin}_u$ 与 $\\text{tout}_u + 1$ 两处单点异或 $d$ 即完成子树修改，单点读 $M(v)$ 只需一次前缀异或查询。',
      formula: '\\text{mask}(u \\to v) = M(u) \\oplus M(v) \\oplus \\text{bit}(\\text{letters}[\\text{lca}(u,v)]), \\qquad \\text{ok} \\iff \\text{mask} \\,\\&\\, (\\text{mask} - 1) = 0',
      formulaCaption: '巧妙借用异或自反性绕开重链剖分，单次修改与查询均仅需 $O(\\log n)$。',
      bullets: [
        '同步维护当前字符数组 `letters[]`，保证查询时补回的是 LCA 的最新字母。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '补回 LCA 字符必须读当前最新 `letters[lca]`',
      detail: '若误用初始字符串 `s[lca]`，一旦 LCA 节点被 `update` 改过字母，后续路径查询会出错。',
    },
    {
      label: '链状树深度达 $5 \\times 10^4$ 应避免裸递归 DFS',
      detail: '在 Python 等默认栈较浅的环境下，长链会直接触发栈溢出，务必使用迭代 DFS 求欧拉序。',
    },
    {
      label: '修改为相同字符时 $d = 0$ 可直接跳过',
      detail: '同时注意 `tout[u] == n` 时无需操作 `tout[u] + 1`，避免树状数组越界。',
    },
  ],
  statement: {
    description: [
      '给你一棵 $n$ 个节点的无向树 `edges`（编号 $0..n-1$）与长度为 $n$ 的小写字符串 $s$（`s[i]` 为节点 $i$ 的字符）。',
      '依次执行 `queries`：`"update u c"` 将节点 $u$ 的字符改为 `c`；`"query u v"` 判断 $u$ 到 $v$ 唯一路径上的字符能否重排为回文串。返回所有 `query` 的布尔结果数组。',
    ],
    examples: [
      { input: 'n = 3, edges = [[0,1],[1,2]], s = "aac", queries = ["query 0 2","update 1 b","query 0 2"]', output: '[true, false]', explanation: '路径 `"aac"` 可重排为 `"aca"`（true），改后 `"abc"` 不能重排为回文（false）。' },
      { input: 'n = 4, edges = [[0,1],[0,2],[0,3]], s = "abca", queries = ["query 1 2","update 0 b","query 2 3","update 3 a","query 1 3"]', output: '[false, false, true]', explanation: '最后路径 `1→0→3` 字符为 `"bba"` 可重排为 `"bab"`（true）。' },
    ],
    constraints: ['$1 \\le n = s.\\text{length} \\le 5 \\times 10^4$', '$1 \\le \\text{queries.length} \\le 5 \\times 10^4$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'edges', label: 'edges =', widthClass: 'w-40', placeholder: '0-1, 1-2' },
    { key: 's', label: 's =', widthClass: 'w-24', placeholder: 'aac', maxLength: 8 },
    { key: 'queries', label: 'queries =', widthClass: 'w-60', placeholder: 'query 0 2; update 1 b; query 0 2' },
  ],
  presets: [
    {
      id: 'ex1',
      label: '示例 1 (链)',
      inputs: { edges: '0-1, 1-2', s: 'aac', queries: 'query 0 2; update 1 b; query 0 2' },
      expectedReturn: '[true, false]',
    },
    {
      id: 'ex2',
      label: '示例 2 (星形树)',
      inputs: { edges: '0-1, 0-2, 0-3', s: 'abca', queries: 'query 1 2; update 0 b; query 2 3; update 3 a; query 1 3' },
      expectedReturn: '[false, false, true]',
    },
    {
      id: 'edge',
      label: '单点与改后回文',
      inputs: { edges: '0-1, 0-2', s: 'abc', queries: 'query 1 1; update 1 c; query 1 2' },
      expectedReturn: '[true, true]',
    },
  ],
  invalidMessage: '请输入合法树边 edges（n<=8）、等长小写串 s 及分号分隔的 query/update 指令。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func palindromePath(n int, edges [][]int, s string, queries []string) []bool {', 'entry'],
      ['    par, dep, tin, tout, M := eulerDFS(n, edges, s)', 'dfs', true],
      ['    up := buildLcaTable(n, par); bit := initXorBIT(n, tin, M)', 'init', true],
      ['    letters := []byte(s); var ans []bool', undefined],
      ['    for _, q := range queries {', undefined],
      ['        p := strings.Fields(q)', undefined],
      ['        if p[0] == "update" {', 'update', true],
      ['            u, _ := strconv.Atoi(p[1]); c := p[2][0]', undefined],
      ['            d := (1 << (letters[u] - \'a\')) ^ (1 << (c - \'a\'))', undefined],
      ['            if d != 0 { bit.RangeXor(tin[u], tout[u], d); letters[u] = c }', undefined],
      ['        } else {', 'query', true],
      ['            u, _ := strconv.Atoi(p[1]); v, _ := strconv.Atoi(p[2]); w := lca(u, v)', undefined],
      ['            mask := bit.Get(tin[u]) ^ bit.Get(tin[v]) ^ (1 << (letters[w] - \'a\'))', undefined],
      ['            ans = append(ans, mask&(mask-1) == 0)', undefined],
      ['        }', undefined],
      ['    }', undefined],
      ['    return ans', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def palindromePath(self, n: int, edges: List[List[int]], s: str, queries: List[str]) -> List[bool]:', 'entry'],
      ['        par, dep, tin, tout, M = euler_dfs(n, edges, s)', 'dfs', true],
      ['        up, bit = build_lca(n, par), init_xor_bit(n, tin, M)', 'init', true],
      ['        letters, ans = list(s), []', undefined],
      ['        for q in queries:', undefined],
      ['            parts = q.split()', undefined],
      ['            if parts[0] == "update":', 'update', true],
      ['                u, c = int(parts[1]), parts[2]', undefined],
      ['                d = (1 << (ord(letters[u]) - 97)) ^ (1 << (ord(c) - 97))', undefined],
      ['                if d: bit.range_xor(tin[u], tout[u], d); letters[u] = c', undefined],
      ['            else:', 'query', true],
      ['                u, v = int(parts[1]), int(parts[2]); w = lca(u, v)', undefined],
      ['                mask = bit.get(tin[u]) ^ bit.get(tin[v]) ^ (1 << (ord(letters[w]) - 97))', undefined],
      ['                ans.append((mask & (mask - 1)) == 0)', undefined],
      ['        return ans', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    vector<bool> palindromePath(int n, vector<vector<int>>& edges, string s, vector<string>& queries) {', 'entry'],
      ['        auto [par, dep, tin, tout, M] = eulerDFS(n, edges, s);', 'dfs', true],
      ['        auto up = buildLCA(n, par); XorBIT bit(n, tin, M);', 'init', true],
      ['        string letters = s; vector<bool> ans;', undefined],
      ['        for (auto& q : queries) {', undefined],
      ['            istringstream iss(q); string op; iss >> op;', undefined],
      ['            if (op[0] == \'u\') {', 'update', true],
      ['                int u; char c; iss >> u >> c;', undefined],
      ['                int d = (1 << (letters[u] - \'a\')) ^ (1 << (c - \'a\'));', undefined],
      ['                if (d) { bit.rangeXor(tin[u], tout[u], d); letters[u] = c; }', undefined],
      ['            } else {', 'query', true],
      ['                int u, v; iss >> u >> v; int w = lca(u, v);', undefined],
      ['                int mask = bit.get(tin[u]) ^ bit.get(tin[v]) ^ (1 << (letters[w] - \'a\'));', undefined],
      ['                ans.push_back((mask & (mask - 1)) == 0);', undefined],
      ['            }', undefined],
      ['        }', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public List<Boolean> palindromePath(int n, int[][] edges, String s, String[] queries) {', 'entry'],
      ['        EulerData ed = eulerDFS(n, edges, s);', 'dfs', true],
      ['        int[][] up = buildLCA(n, ed.par); XorBIT bit = new XorBIT(n, ed.tin, ed.M);', 'init', true],
      ['        char[] letters = s.toCharArray(); List<Boolean> ans = new ArrayList<>();', undefined],
      ['        for (String q : queries) {', undefined],
      ['            String[] p = q.split(" ");', undefined],
      ['            if (p[0].charAt(0) == \'u\') {', 'update', true],
      ['                int u = Integer.parseInt(p[1]); char c = p[2].charAt(0);', undefined],
      ['                int d = (1 << (letters[u] - \'a\')) ^ (1 << (c - \'a\'));', undefined],
      ['                if (d != 0) { bit.rangeXor(ed.tin[u], ed.tout[u], d); letters[u] = c; }', undefined],
      ['            } else {', 'query', true],
      ['                int u = Integer.parseInt(p[1]), v = Integer.parseInt(p[2]), w = lca(u, v);', undefined],
      ['                int mask = bit.get(ed.tin[u]) ^ bit.get(ed.tin[v]) ^ (1 << (letters[w] - \'a\'));', undefined],
      ['                ans.add((mask & (mask - 1)) == 0);', undefined],
      ['            }', undefined],
      ['        }', undefined],
      ['        return ans;', 'ret', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (!/^[a-z]{1,8}$/.test(s)) return [];
    const n = s.length;
    const edges = n === 1 ? [] : parseTupleList(inputs.edges, 2, n - 1, n - 1);
    if (!edges || edges.length !== n - 1) return [];
    if (edges.some(([u, v]) => u < 0 || u >= n || v < 0 || v >= n || u === v)) return [];

    const rawQs = (inputs.queries ?? '')
      .split(/[;；\n]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (rawQs.length < 1 || rawQs.length > 8) return [];

    type ParsedQ = { op: 'update'; u: number; c: string } | { op: 'query'; u: number; v: number };
    const parsedQs: ParsedQ[] = [];
    for (const q of rawQs) {
      const parts = q.split(/\s+/);
      if (parts[0] === 'update' && parts.length === 3 && /^[a-z]$/.test(parts[2])) {
        const u = parseIntStrict(parts[1], 0, n - 1);
        if (u === null) return [];
        parsedQs.push({ op: 'update', u, c: parts[2] });
      } else if (parts[0] === 'query' && parts.length === 3) {
        const u = parseIntStrict(parts[1], 0, n - 1);
        const v = parseIntStrict(parts[2], 0, n - 1);
        if (u === null || v === null) return [];
        parsedQs.push({ op: 'query', u, v });
      } else {
        return [];
      }
    }

    const adj: number[][] = Array.from({ length: n }, () => []);
    for (const [u, v] of edges) {
      adj[u].push(v);
      adj[v].push(u);
    }

    // DFS from root 0
    const par = new Array<number>(n).fill(-1);
    const dep = new Array<number>(n).fill(0);
    const tin = new Array<number>(n).fill(0);
    const tout = new Array<number>(n).fill(0);
    const eulerOrder: number[] = [];
    const children: number[][] = Array.from({ length: n }, () => []);
    const M = new Array<number>(n).fill(0);
    const seen = new Array<boolean>(n).fill(false);
    let timer = 0;

    const dfs = (u: number, p: number) => {
      seen[u] = true;
      par[u] = p;
      tin[u] = ++timer;
      eulerOrder.push(u);
      M[u] = (p === -1 ? 0 : M[p]) ^ (1 << (s.charCodeAt(u) - 97));
      for (const v of adj[u]) {
        if (!seen[v]) {
          dep[v] = dep[u] + 1;
          children[u].push(v);
          dfs(v, u);
        }
      }
      tout[u] = timer;
    };
    dfs(0, -1);
    if (timer !== n) return []; // disconnected

    const isBinaryTree = children.every((c) => c.length <= 2);

    const lca = (a: number, b: number): number => {
      let u = a;
      let v = b;
      while (dep[u] > dep[v]) u = par[u];
      while (dep[v] > dep[u]) v = par[v];
      while (u !== v) {
        u = par[u];
        v = par[v];
      }
      return u;
    };

    const pathNodesBetween = (u: number, v: number): Set<number> => {
      const w = lca(u, v);
      const res = new Set<number>([w]);
      let a = u;
      while (a !== w) {
        res.add(a);
        a = par[a];
      }
      let b = v;
      while (b !== w) {
        res.add(b);
        b = par[b];
      }
      return res;
    };

    // Fenwick BIT for range XOR + point query
    const tree = new Array<number>(n + 1).fill(0);
    const bitAdd = (i: number, d: number) => {
      for (let x = i; x <= n; x += x & -x) tree[x] ^= d;
    };
    const bitGet = (i: number) => {
      let r = 0;
      for (let x = i; x > 0; x -= x & -x) r ^= tree[x];
      return r;
    };
    const valByTin = new Array<number>(n + 1).fill(0);
    for (let v = 0; v < n; v++) valByTin[tin[v]] = M[v];
    let prevVal = 0;
    for (let i = 1; i <= n; i++) {
      if (valByTin[i] !== prevVal) {
        bitAdd(i, valByTin[i] ^ prevVal);
        prevVal = valByTin[i];
      }
    }

    const maskToLetters = (mask: number): string => {
      let out = '';
      for (let b = 0; b < 26; b++) if ((mask >> b) & 1) out += String.fromCharCode(97 + b);
      return out || '∅';
    };

    const letters = s.split('');
    const makeVisual = (hlSet: Set<number>, hlTone: MathStateTone, ptrMap: Map<number, string>): { mode: 'tree' | 'list'; nodes: TreeHeapNode[] } => {
      if (isBinaryTree) {
        const nodes: TreeHeapNode[] = eulerOrder.map((u) => {
          const p = par[u];
          const side: 'left' | 'right' | undefined =
            p === -1 ? undefined : children[p][0] === u ? 'left' : 'right';
          return {
            id: `u-${u}`,
            label: `${u}:${letters[u]}`,
            sub: `t${tin[u]}-${tout[u]}`,
            parentId: p === -1 ? null : `u-${p}`,
            side,
            tone: hlSet.has(u) ? hlTone : 'neutral',
            pointer: ptrMap.get(u),
          };
        });
        return { mode: 'tree', nodes };
      }
      // General tree with degree >= 3: render Euler tour sequence cleanly without overlap
      const nodes: TreeHeapNode[] = eulerOrder.map((u) => ({
        id: `e-${u}`,
        label: `${u}:${letters[u]}`,
        sub: `M=${maskToLetters(bitGet(tin[u]))}`,
        tone: hlSet.has(u) ? hlTone : 'neutral',
        pointer: ptrMap.get(u) ?? (par[u] === -1 ? 'root' : `p=${par[u]}`),
      }));
      return { mode: 'list', nodes };
    };

    const steps: V2TraceFrame[] = [];
    const ans: boolean[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `n=${n}, s="${s}", q=${parsedQs.length}`,
        caption: `传入 $${n}$ 节点无向树（字符 ` + `\`"${s}"\`` + `）与 $${parsedQs.length}$ 条操作指令。`,
        vars: [
          { name: 'n, s', value: `${n}, "${s}"`, tone: 'sky' },
          { name: '指令数', value: String(parsedQs.length) },
        ],
      },
      badges: [{ label: '节点数 n', value: String(n), tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: {
          ...makeVisual(new Set([0]), 'sky', new Map([[0, 'root']])),
          auxLabel: '欧拉序 M(v)',
          auxItems: eulerOrder.map((u) => ({ value: `v${u}:${maskToLetters(bitGet(tin[u]))}` })),
        },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '欧拉序 + BIT',
        lineKey: 'init',
        inlay: `tin=[${tin.join(',')}], tout=[${tout.join(',')}]`,
        caption: `DFS 求出欧拉序 $[\\text{tin}, \\text{tout}]$ 并建立差分异或树状数组与倍增 LCA 表。`,
        vars: [
          { name: 'tin', value: formatIntArray(tin), changed: true, tone: 'sky' },
          { name: 'tout', value: formatIntArray(tout), changed: true, tone: 'sky' },
        ],
      },
      badges: [{ label: '欧拉序', value: eulerOrder.join('→'), tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: {
          ...makeVisual(new Set(), 'sky', new Map()),
          auxLabel: '前缀异或 M(v)',
          auxItems: eulerOrder.map((u) => ({ value: `v${u}:${maskToLetters(bitGet(tin[u]))}`, tone: 'sky' })),
        },
      },
    });

    for (const q of parsedQs) {
      if (q.op === 'update') {
        const oldC = letters[q.u];
        const d = (1 << (oldC.charCodeAt(0) - 97)) ^ (1 << (q.c.charCodeAt(0) - 97));
        const subSet = new Set<number>();
        for (let v = 0; v < n; v++) {
          if (tin[v] >= tin[q.u] && tin[v] <= tout[q.u]) subSet.add(v);
        }
        if (d !== 0) {
          bitAdd(tin[q.u], d);
          if (tout[q.u] < n) bitAdd(tout[q.u] + 1, d);
          letters[q.u] = q.c;
        }

        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `update ${q.u} '${q.c}'`,
            lineKey: 'update',
            inlay: `s[${q.u}]: '${oldC}'->'${q.c}', 子树 [${tin[q.u]}..${tout[q.u]}]`,
            caption: `将节点 $${q.u}$ 由 '${oldC}' 改为 '${q.c}'，${
              d === 0
                ? '字母未变（$d = 0$）跳过更新。'
                : `在欧拉序区间 $[${tin[q.u]}, ${tout[q.u]}]$ 上树状数组整体异或差分掩码 ` + `\`${maskToLetters(d)}\`` + `。`
            }`,
            vars: [
              { name: 'update', value: `v${q.u} ← '${q.c}'`, changed: true, tone: 'sky' },
              { name: '子树区间', value: `[${tin[q.u]}, ${tout[q.u]}]` },
              { name: 'letters', value: `"${letters.join('')}"`, changed: d !== 0, tone: 'sky' },
            ],
          },
          badges: [
            { label: 'update', value: `v${q.u}='${q.c}'`, tone: 'sky' },
            { label: '区间', value: `[${tin[q.u]},${tout[q.u]}]` },
          ],
          visual: {
            engine: 'tree-heap',
            props: {
              ...makeVisual(subSet, 'sky', new Map([[q.u, 'upd']])),
              auxLabel: '更新后 M(v)',
              auxItems: eulerOrder.map((v) => ({
                value: `v${v}:${maskToLetters(bitGet(tin[v]))}`,
                tone: subSet.has(v) ? 'sky' : 'neutral',
              })),
            },
          },
        });
      } else {
        const w = lca(q.u, q.v);
        const mask = bitGet(tin[q.u]) ^ bitGet(tin[q.v]) ^ (1 << (letters[w].charCodeAt(0) - 97));
        const ok = (mask & (mask - 1)) === 0;
        ans.push(ok);
        const pSet = pathNodesBetween(q.u, q.v);
        const ptrs = new Map<number, string>([[w, 'LCA']]);
        if (q.u !== w) ptrs.set(q.u, 'u');
        if (q.v !== w) ptrs.set(q.v, 'v');

        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `query (${q.u}, ${q.v})`,
            lineKey: 'query',
            inlay: `lca=${w}, odd="${maskToLetters(mask)}" -> ${ok}`,
            caption: `查询路径 $${q.u} \\to ${q.v}$（$\\text{LCA} = ${w}$，字母 '${letters[w]}'）：路径奇偶掩码含奇数次字符 ` + `\`${maskToLetters(mask)}\`` + `，${
              ok ? '至多 $1$ 位为 $1$，可重排成回文（`true`）！' : '超过 $1$ 位为 $1$，无法重排成回文（`false`）。'
            }`,
            vars: [
              { name: 'u, v, lca', value: `${q.u}, ${q.v}, ${w}`, tone: 'sky' },
              { name: '奇数字符', value: maskToLetters(mask), changed: true, tone: ok ? 'emerald' : 'pink' },
              { name: '结果', value: String(ok), changed: true, tone: ok ? 'emerald' : 'pink' },
            ],
          },
          badges: [
            { label: '路径', value: `${q.u}↔${q.v} (LCA ${w})`, tone: 'sky' },
            { label: '判定', value: ok ? 'true' : 'false', tone: ok ? 'emerald' : 'pink' },
          ],
          visual: {
            engine: 'tree-heap',
            props: {
              ...makeVisual(pSet, ok ? 'emerald' : 'pink', ptrs),
              auxLabel: '查询结果',
              auxItems: ans.map((b, idx) => ({ value: `q${idx}:${b}`, tone: b ? 'emerald' : 'pink' })),
            },
          },
        });
      }
    }

    const ansStr = formatBoolArray(ans);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `return ${ansStr}`,
        caption: `全部查询处理完毕，返回回文路径判定结果 $${ansStr}$。`,
        vars: [{ name: 'ans', value: ansStr, changed: true, tone: 'emerald' }],
        returnValue: ansStr,
      },
      badges: [{ label: 'answer', value: ansStr, tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: {
          ...makeVisual(new Set(), 'emerald', new Map()),
          auxLabel: '最终结果',
          auxItems: ans.map((b, idx) => ({ value: `q${idx}:${b}`, tone: b ? 'emerald' : 'pink' })),
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #3947 购买最多物品数目 II
// ============================================================================
const spec3947: V2ProblemSpec = {
  id: 3947,
  archetype: '倍数筛 + 小根堆/排序批量边际贪心',
  triggerCue: '看到「每种物品无限购买，每买 $1$ 份可免费获赠 $1$ 份因子倍数物品（每有序对 $(i,j)$ 至多一次），预算高达 $10^9$ 求最多总件数」，优先想到**边际收益拆分为双倍件（价 $p$ 得 $2$ 件）与单倍件（全买最低价 $p_{\\min}$）**，按价贪心批量购买 $p < 2p_{\\min}$ 的双倍件。',
  summary: '调和级数倍数筛算出每类物品可赠送数 $\\text{gain}_i = \\text{cnt}[f_i] - 1$；把前 $\\text{gain}_i$ 份视作边际得 $2$ 件的双倍件，按价格升序贪心批量买入所有 $p < 2 p_{\\min}$ 的双倍件，余额全部按最低价 $p_{\\min}$ 折成单倍件。',
  timeTex: 'O(F \\log F + n \\log n)',
  spaceTex: 'O(F)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '沿用背包 DP 或把每份双倍件逐件入堆为什么都会超时？',
      lead: '预算高达 $10^9$，带预算维度的背包当场出局；若把所有双倍件逐份塞入优先队列，总双倍件数 $\\sum \\text{gain}_i$ 可达 $O(n^2) \\approx 10^{10}$，逐件弹堆也会超时。',
      bullets: [
        '同一物品的前 $\\text{gain}_i$ 份价格完全相同，完全可以一次除法整块买入。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '边际收益拆解：双倍件（得 $2$ 件）vs 最低价单倍件（得 $1$ 件）',
      lead: '记 $\\text{cnt}[f]$ 为因子能被 $f$ 整除的物品种类数，则物品 $i$ 前 $\\text{gain}_i = \\text{cnt}[f_i] - 1$ 份每份花 $p_i$ 得 $2$ 件，之后每份仅得 $1$ 件；所有单倍件显然只买全场最便宜的 $p_{\\min}$。',
      bullets: [
        '比较单价与取整损耗可得精确门槛：当且仅当 $p < 2 p_{\\min}$ 时，买双倍件严格不劣于买 $2$ 件单倍件。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '调和级数筛求 $\\text{gain}$，按价升序批量吃满 $p < 2 p_{\\min}$',
      lead: '用调和级数 $O(F \\log F)$ 筛出全部 $\\text{cnt}[f]$；从最便宜物品依次弹出，若 $p \\ge 2 p_{\\min}$ 立即终止，否则批量买下 $\\text{take} = \\min(\\text{gain}_i, \\lfloor \\text{rem} / p \\rfloor)$ 份双倍件，最后将剩余预算按 $p_{\\min}$ 全部折算。',
      formula: '\\text{take}_i = \\min\\bigl(\\text{cnt}[f_i] - 1,\\; \\lfloor \\text{rem} / p_i \\rfloor\\bigr), \\qquad \\text{ans} = 2 \\cdot \\text{dbl} + \\left\\lfloor\\frac{\\text{rem}}{p_{\\min}}\\right\\rfloor',
      formulaCaption: '用 `p - pMin >= pMin` 判断 $p \\ge 2 p_{\\min}$，既无乘法溢出又在首个超门槛物品处提前 `break`。',
      bullets: [
        '整除方向为 $f_i \\mid f_j$，同值因子之间允许按不同下标互赠，故 $\\text{gain}_i = \\text{cnt}[f_i] - 1$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '`gain <= 0` 必须 `continue` 跳过',
      detail: '若缺少 `if gain <= 0: continue`，在异常或边界处直接算 `min(gain, rem // p)` 会影响逻辑，且零赠送物品没有双倍件。',
    },
    {
      label: '碰到 $p \\ge 2 p_{\\min}$ 是 `break` 而非继续',
      detail: '按价格升序处理时，后续物品只会更贵，均不如买两件 $p_{\\min}$ 单倍件划算。',
    },
    {
      label: '同值因子之间可以互相免费赠送',
      detail: '规则要求 $i \\ne j$ 且 $f_i \\mid f_j$，相同因子的不同物品满足互整除，因此只需减去自身 $1$ 种。',
    },
  ],
  statement: {
    description: [
      '给你二维数组 `items`，其中 `items[i] = [factor_i, price_i]`，以及预算 `budget`。每种物品无限供应。',
      '每购买 $1$ 份物品 $i$，至多可免费获得 $1$ 份满足 $j \\ne i$ 且 $factor_i \\mid factor_j$ 的物品 $j$（每个有序对 $(i, j)$ 最多触发一次）。返回花费不超过 `budget` 时能获得的购买件与免费件最大总数。',
    ],
    examples: [
      { input: 'items = [[1,6],[2,4],[3,5]], budget = 19', output: '5', explanation: '买 2 份物品 0（花 12，送 2 件）+ 1 份最低价物品 1（花 4），共得 $4 + 1 = 5$ 件。' },
      { input: 'items = [[2,8],[1,10],[6,6],[4,12],[5,20],[5,17]], budget = 35', output: '7', explanation: '买 2 份物品 0 + 1 份物品 1（共 3 份双倍件花 26 得 6 件）+ 1 份物品 2（花 6 得 1 件），总计 7 件。' },
    ],
    constraints: ['$1 \\le \\text{items.length} \\le 10^5$', '$1 \\le \\text{factor}_i \\le n$', '$1 \\le \\text{price}_i, \\text{budget} \\le 10^9$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'items', label: 'items =', widthClass: 'w-52', placeholder: '[1,6],[2,4],[3,5]' },
    { key: 'budget', label: 'budget =', widthClass: 'w-16', placeholder: '19' },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 (B=19)', inputs: { items: '[1,6],[2,4],[3,5]', budget: '19' }, expectedReturn: '5' },
    { id: 'ex2', label: '示例 2 (B=35)', inputs: { items: '[2,8],[1,10],[6,6],[4,12],[5,20],[5,17]', budget: '35' }, expectedReturn: '7' },
    { id: 'edge', label: '门槛拦截', inputs: { items: '[1,10],[1,1]', budget: '10' }, expectedReturn: '11' },
  ],
  invalidMessage: '请输入 items 二元组 [factor,price]（1..8 组）与正整数 budget。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func maximumSaleItems(items [][]int, budget int) int {', 'entry'],
      ['    cnt := sieveMultiples(items) // 调和级数筛求 cnt[f]', 'sieve', true],
      ['    pMin := minPrice(items)', undefined],
      ['    sort.Slice(items, func(a, b int) bool { return items[a][1] < items[b][1] })', 'sort', true],
      ['    rem, dbl := budget, 0', undefined],
      ['    for _, it := range items {', undefined],
      ['        if it[1]-pMin >= pMin { break }', 'stop', true],
      ['        gain := cnt[it[0]] - 1; if gain <= 0 { continue }', 'skip', true],
      ['        take := min(gain, rem/it[1]); dbl += take; rem -= take * it[1]', 'buy', true],
      ['    }', undefined],
      ['    return 2*dbl + rem/pMin', 'ret', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['class Solution:', undefined],
      ['    def maximumSaleItems(self, items: List[List[int]], budget: int) -> int:', 'entry'],
      ['        cnt = sieve_multiples(items)', 'sieve', true],
      ['        p_min = min(p for _, p in items)', undefined],
      ['        rem, dbl = budget, 0', 'sort', true],
      ['        for f, p in sorted(items, key=lambda x: x[1]):', undefined],
      ['            if p >= 2 * p_min: break', 'stop', true],
      ['            gain = cnt[f] - 1', 'skip', true],
      ['            if gain <= 0: continue', undefined],
      ['            take = min(gain, rem // p); dbl += take; rem -= take * p', 'buy', true],
      ['        return 2 * dbl + rem // p_min', 'ret', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    int maximumSaleItems(vector<vector<int>>& items, int budget) {', 'entry'],
      ['        auto cnt = sieveMultiples(items);', 'sieve', true],
      ['        int pMin = minPrice(items);', undefined],
      ['        sort(items.begin(), items.end(), [](auto& a, auto& b){ return a[1] < b[1]; });', 'sort', true],
      ['        long long rem = budget, dbl = 0;', undefined],
      ['        for (auto& it : items) {', undefined],
      ['            if (it[1] - pMin >= pMin) break;', 'stop', true],
      ['            long long gain = cnt[it[0]] - 1; if (gain <= 0) continue;', 'skip', true],
      ['            long long take = min(gain, rem / it[1]); dbl += take; rem -= take * it[1];', 'buy', true],
      ['        }', undefined],
      ['        return (int)(2 * dbl + rem / pMin);', 'ret', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public int maximumSaleItems(int[][] items, int budget) {', 'entry'],
      ['        int[] cnt = sieveMultiples(items);', 'sieve', true],
      ['        int pMin = minPrice(items);', undefined],
      ['        Arrays.sort(items, Comparator.comparingInt(a -> a[1]));', 'sort', true],
      ['        int rem = budget, dbl = 0;', undefined],
      ['        for (int[] it : items) {', undefined],
      ['            if (it[1] - pMin >= pMin) break;', 'stop', true],
      ['            int gain = cnt[it[0]] - 1; if (gain <= 0) continue;', 'skip', true],
      ['            int take = Math.min(gain, rem / it[1]); dbl += take; rem -= take * it[1];', 'buy', true],
      ['        }', undefined],
      ['        return 2 * dbl + rem / pMin;', 'ret', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const items = parseTupleList(inputs.items, 2, 1, 8);
    const budget = parseIntStrict(inputs.budget, 1, 1_000_000_000);
    if (!items || budget === null) return [];
    if (items.some(([f, p]) => f < 1 || f > 100 || p < 1)) return [];

    const maxF = Math.max(...items.map(([f]) => f));
    const exact = new Array<number>(maxF + 1).fill(0);
    for (const [f] of items) exact[f]++;
    const cnt = new Array<number>(maxF + 1).fill(0);
    for (let f = 1; f <= maxF; f++) {
      for (let m = f; m <= maxF; m += f) cnt[f] += exact[m];
    }
    const pMin = Math.min(...items.map(([, p]) => p));
    const sorted = items
      .map(([f, p], id) => ({ id, f, p, gain: cnt[f] - 1 }))
      .sort((a, b) => a.p - b.p || a.id - b.id);

    const makeHeapView = (remain: typeof sorted, hlId?: number, tone?: MathStateTone) =>
      buildHeapNodes(
        remain.map((it, idx) => ({
          label: `p=${it.p}`,
          sub: `f=${it.f},g=${it.gain}`,
          tone: it.id === hlId ? tone : idx === 0 ? 'sky' : 'neutral',
          pointer: idx === 0 ? 'cheapest' : undefined,
        })),
        '空',
        '扫描结束'
      );

    const steps: V2TraceFrame[] = [];
    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `n=${items.length}, budget=${budget}`,
        caption: `共 $${items.length}$ 种物品，预算 $B = ${budget}$，求购买件加免费件的最大总数。`,
        vars: [
          { name: 'budget', value: String(budget), tone: 'sky' },
          { name: '种类数', value: String(items.length) },
        ],
      },
      badges: [{ label: 'budget', value: String(budget), tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'heap',
          nodes: makeHeapView(sorted),
          auxLabel: '原始物品',
          auxItems: items.map(([f, p], i) => ({ value: `#${i}(f=${f},p=${p})` })),
        },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '倍数筛 + 定门槛',
        lineKey: 'sieve',
        inlay: `pMin=${pMin}, 门槛 2*pMin=${2 * pMin}`,
        caption: `调和级数筛算出每种物品的可赠送数 ` + '`gain = cnt[f] - 1`' + `；全场最低价 $p_{\\min} = ${pMin}$，仅当 $p < ${2 * pMin}$ 时双倍件才值得买。`,
        vars: [
          { name: 'pMin', value: String(pMin), changed: true, tone: 'sky' },
          { name: '2*pMin 门槛', value: String(2 * pMin), changed: true, tone: 'pink' },
        ],
      },
      badges: [
        { label: 'pMin', value: String(pMin), tone: 'sky' },
        { label: '双倍门槛', value: `< ${2 * pMin}`, tone: 'pink' },
      ],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'heap',
          nodes: makeHeapView(sorted),
          auxLabel: '按价升序',
          auxItems: sorted.map((it) => ({
            value: `p=${it.p}(g=${it.gain})`,
            tone: it.p >= 2 * pMin ? 'pink' : it.gain > 0 ? 'sky' : 'neutral',
          })),
        },
      },
    });

    let rem = budget;
    let dbl = 0;
    const boughtLog: string[] = [];

    for (let idx = 0; idx < sorted.length; idx++) {
      const it = sorted[idx];
      const leftList = sorted.slice(idx);

      if (it.p - pMin >= pMin) {
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `触发门槛 break`,
            lineKey: 'stop',
            inlay: `p=${it.p} >= 2*${pMin} -> break`,
            caption: `堆顶物品价格 $p = ${it.p} \\ge 2 p_{\\min} = ${2 * pMin}$，双倍件不再优于 $2$ 件单倍件，提前终止扫描。`,
            vars: [
              { name: 'price', value: String(it.p), tone: 'pink' },
              { name: 'rem', value: String(rem) },
              { name: 'dbl', value: String(dbl) },
            ],
          },
          badges: [
            { label: '拦截', value: `${it.p} >= ${2 * pMin}`, tone: 'pink' },
            { label: 'rem', value: String(rem), tone: 'sky' },
          ],
          visual: {
            engine: 'tree-heap',
            props: {
              mode: 'heap',
              nodes: makeHeapView(leftList, it.id, 'pink'),
              auxLabel: '已购双倍件',
              auxItems: boughtLog.length > 0 ? boughtLog.map((s) => ({ value: s, tone: 'emerald' })) : [{ value: '暂无' }],
            },
          },
        });
        break;
      }

      if (it.gain <= 0) {
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `跳过无赠品 #${it.id}`,
            lineKey: 'skip',
            inlay: `f=${it.f}, gain=0 -> continue`,
            caption: `物品 $#${it.id}$（$f=${it.f}, p=${it.p}$）无倍数对象可赠送（$\\text{gain}=0$），无双倍件可买，跳过。`,
            vars: [
              { name: 'item', value: `#${it.id} (p=${it.p})` },
              { name: 'gain', value: '0', tone: 'neutral' },
            ],
          },
          badges: [
            { label: '跳过', value: `g=0`, tone: 'neutral' },
            { label: 'rem', value: String(rem), tone: 'sky' },
          ],
          visual: {
            engine: 'tree-heap',
            props: {
              mode: 'heap',
              nodes: makeHeapView(leftList, it.id, 'neutral'),
              auxLabel: '已购双倍件',
              auxItems: boughtLog.length > 0 ? boughtLog.map((s) => ({ value: s, tone: 'emerald' })) : [{ value: '暂无' }],
            },
          },
        });
        continue;
      }

      const take = Math.min(it.gain, Math.floor(rem / it.p));
      dbl += take;
      rem -= take * it.p;
      boughtLog.push(`#${it.id}×${take}(-${take * it.p})`);

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `批量买 #${it.id} ×${take}`,
          lineKey: 'buy',
          inlay: `take=min(${it.gain}, floor/p)=${take}, rem=${rem}`,
          caption: `物品 $#${it.id}$（$f=${it.f}, p=${it.p} < ${2 * pMin}, \\text{gain}=${it.gain}$）批量买入 $${take}$ 份双倍件（得 $${2 * take}$ 件），花费 $${take * it.p}$，剩余预算 $\\text{rem} = ${rem}$。`,
          vars: [
            { name: 'take', value: String(take), changed: true, tone: 'emerald' },
            { name: 'dbl', value: String(dbl), changed: true, tone: 'emerald' },
            { name: 'rem', value: String(rem), changed: true, tone: 'sky' },
          ],
        },
        badges: [
          { label: '双倍件 dbl', value: String(dbl), tone: 'emerald' },
          { label: '余预算 rem', value: String(rem), tone: 'sky' },
        ],
        visual: {
          engine: 'tree-heap',
          props: {
            mode: 'heap',
            nodes: makeHeapView(sorted.slice(idx + 1)),
            auxLabel: '已购双倍件',
            auxItems: boughtLog.map((s) => ({ value: s, tone: 'emerald' })),
          },
        },
      });
    }

    const singles = Math.floor(rem / pMin);
    const totalAns = 2 * dbl + singles;

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回',
        lineKey: 'ret',
        inlay: `2*${dbl} + floor(${rem}/${pMin}) = ${totalAns}`,
        caption: `剩余预算 $${rem}$ 全部按最低价 $p_{\\min} = ${pMin}$ 折成 $${singles}$ 件单倍件，总件数 $2 \\times ${dbl} + ${singles} = ${totalAns}$。`,
        vars: [
          { name: '2 * dbl', value: String(2 * dbl) },
          { name: '单倍件', value: String(singles) },
          { name: 'ans', value: String(totalAns), changed: true, tone: 'emerald' },
        ],
        returnValue: String(totalAns),
      },
      badges: [{ label: '最大总件数', value: String(totalAns), tone: 'emerald' }],
      visual: {
        engine: 'tree-heap',
        props: {
          mode: 'heap',
          nodes: [{ id: 'done', label: String(totalAns), sub: `${2 * dbl}+${singles}`, parentId: null, tone: 'emerald', pointer: 'ans' }],
          auxLabel: '构成',
          auxItems: [
            { value: `双倍得 ${2 * dbl} 件`, tone: 'emerald' },
            { value: `单倍得 ${singles} 件`, tone: 'sky' },
            { value: `总计 ${totalAns}`, tone: 'emerald' },
          ],
        },
      },
    });

    return steps;
  },
};

// ============================================================================
// #3970 最多 K 个连续相同字符的最短路径
// ============================================================================
const spec3970: V2ProblemSpec = {
  id: 3970,
  archetype: '分层图 Dijkstra（最小堆）',
  triggerCue: '看到「正权有向图最短路径，附加限制路径标签末尾连续相同字符不超过 $k$（$k \\le 50$）」，优先想到**把末尾游程长度 $c \\in [1, k]$ 编进节点状态**，在 $n \\cdot k$ 个状态的分层图上跑最小堆 Dijkstra。',
  summary: '将原图节点 $u$ 拆为 $k$ 层状态 $(u, c)$ 表示到达 $u$ 且末尾同字符连续恰为 $c$；从 $(0, 1)$ 出发用小根堆跑 Dijkstra，同标签游程 $+1$（超 $k$ 剪枝）、异标签归 $1$，首次弹出 $n - 1$ 即最优。',
  timeTex: 'O((nk + Ek)\\log(nk))',
  spaceTex: 'O(nk + E)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '直接跑普通 Dijkstra 为什么会给出非法路径或漏掉最优解？',
      lead: '普通最短路只记到达每个节点 $u$ 的最小距离，丢掉了末尾连续相同字符数信息；更短的路径可能已经用光 $k$ 次连续额度导致后续走不通，而稍长但游程更短的路径反而能到达终点。',
      bullets: [
        '合法性依赖路径历史，但不需要记住整条历史——只需记住「末尾字符已连续出现几次」。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '约束的马尔可夫性：状态升维为 $(u, c)$（$1 \\le c \\le k$）',
      lead: '抵达节点 $u$ 时末尾字符必定是 `labels[u]`，决定未来能否继续转移的唯一历史量就是当前连续次数 $c$。因为 $n \\cdot k \\le 2.5 \\times 10^6$ 且边权全正，把每条边映射到分层图即可继续使用 Dijkstra。',
      bullets: [
        '沿边 $u \\to v$（权 $w$）转移：同标签则 $nc = c + 1$（仅 $nc \\le k$ 合法），异标签则重置 $nc = 1$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '起点为 $(0, 1)$，小根堆首次弹出终点 $n - 1$ 即全局最短',
      lead: '将起点状态 $(0, 1)$ 以距离 $0$ 入小根堆（注意起点自身占 $1$ 个游程，非 $0$）；每次弹出最小距离状态，跳过过期条目，首次弹出 $u = n - 1$ 时立即可返回其距离，堆空未达则返回 $-1$。',
      formula: 'nc = \\begin{cases} c + 1 & \\text{labels}[v] = \\text{labels}[u] \\\\ 1 & \\text{labels}[v] \\ne \\text{labels}[u] \\end{cases}, \\qquad nc \\le k \\implies \\text{relax}\\bigl(\\text{dist}[v, nc],\\, d + w\\bigr)',
      formulaCaption: '分层图天然允许为打破游程而重复经过同一原节点，无需额外处理环路。',
      bullets: [
        '最坏路径总权可达 $2.5 \\times 10^{10}$，距离数组与堆内距离必须用 64 位整数。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '初始状态必须是 $(0, 1)$ 而非 $(0, 0)$',
      detail: '起点 `labels[0]` 本身就计作 $1$ 个连续字符；错写成 $(0, 0)$ 会允许起点开头多走 $1$ 次同字符。',
    },
    {
      label: '距离必须用 64 位整数防溢出',
      detail: '状态数 $nk \\le 2.5 \\times 10^6$ 乘以单边权 $10^4$ 可达 $2.5 \\times 10^{10}$，超过 32 位整型上限。',
    },
    {
      label: '小根堆必须过滤过期条目 `d > dist[u][c]`',
      detail: '同一状态可能多次松弛入堆，弹出时必须先判 `d > dist[u][c]` 跳过陈旧条目以保证复杂度。',
    },
  ],
  statement: {
    description: [
      '给你 $n$ 个节点的正权有向图 `edges`（`[u, v, w]`）、长度为 $n$ 的节点字符标签 `labels` 及整数 $k$。',
      '返回从节点 $0$ 到节点 $n - 1$ 的最小总边权路径，要求路径上节点标签按序拼接后不存在超过 $k$ 个连续相同字符；若无合法路径返回 $-1$。',
    ],
    examples: [
      { input: 'n = 3, edges = [[0,1,1],[1,2,1],[0,2,3]], labels = "aab", k = 1', output: '3', explanation: '路径 `0→1→2` 标签 `"aab"` 含两个连续 `a` 非法，只能走 `0→2` 权重 $3$。' },
      { input: 'n = 3, edges = [[0,1,1],[1,2,1],[0,2,3]], labels = "aab", k = 2', output: '2', explanation: '放宽至 $k=2$ 后 `0→1→2` 合法，最小权重为 $2$。' },
      { input: 'n = 3, edges = [[0,1,1],[1,2,1]], labels = "aaa", k = 2', output: '-1', explanation: '唯一路径标签 `"aaa"` 连续 $3$ 个 `a` 超出 $k=2$，返回 $-1$。' },
    ],
    constraints: ['$1 \\le n \\le 5 \\times 10^4$', '$0 \\le E \\le 5 \\times 10^4$', '$1 \\le w_i \\le 10^4, \\; 1 \\le k \\le 50$'],
  },
  engine: 'tree-heap',
  inputFields: [
    { key: 'edges', label: 'edges =', widthClass: 'w-48', placeholder: '0-1-1, 1-2-1, 0-2-3' },
    { key: 'labels', label: 'labels =', widthClass: 'w-20', placeholder: 'aab', maxLength: 6 },
    { key: 'k', label: 'k =', widthClass: 'w-12', placeholder: '1' },
  ],
  presets: [
    { id: 'ex1', label: 'aab, k=1 → 3', inputs: { edges: '0-1-1, 1-2-1, 0-2-3', labels: 'aab', k: '1' }, expectedReturn: '3' },
    { id: 'ex2', label: 'aab, k=2 → 2', inputs: { edges: '0-1-1, 1-2-1, 0-2-3', labels: 'aab', k: '2' }, expectedReturn: '2' },
    { id: 'ex3', label: 'aaa, k=2 → -1', inputs: { edges: '0-1-1, 1-2-1', labels: 'aaa', k: '2' }, expectedReturn: '-1' },
  ],
  invalidMessage: '请输入有向带权边 u-v-w、节点标签 labels（1..6 位小写）与 k（1..5）。',
  codeSpecs: [
    makeCodeSpec('go', 'solution.go', 'GO', [
      ['func shortestPath(n int, edges [][]int, labels string, k int) int64 {', 'entry'],
      ['    adj := buildAdj(n, edges)', 'init', true],
      ['    dist := makeInf(n * (k + 1)); dist[1] = 0', undefined],
      ['    h := &hp{{d: 0, u: 0, c: 1}}', undefined],
      ['    for h.Len() > 0 {', undefined],
      ['        cur := heap.Pop(h).(hstate)', 'pop', true],
      ['        if cur.d > dist[cur.u*(k+1)+cur.c] { continue }', undefined],
      ['        if cur.u == n-1 { return cur.d }', 'found', true],
      ['        for _, e := range adj[cur.u] {', undefined],
      ['            v, w := e[0], int64(e[1])', undefined],
      ['            nc := 1; if labels[v] == labels[cur.u] { nc = cur.c + 1 }', undefined],
      ['            if nc > k { continue }', 'reject', true],
      ['            if idx := v*(k+1) + nc; cur.d+w < dist[idx] {', 'relax', true],
      ['                dist[idx] = cur.d + w; heap.Push(h, hstate{dist[idx], v, nc})', undefined],
      ['            }', undefined],
      ['        }', undefined],
      ['    }', undefined],
      ['    return -1', 'noPath', true],
      ['}', undefined],
    ]),
    makeCodeSpec('python', 'solution.py', 'PY', [
      ['from heapq import heappush, heappop', undefined],
      ['class Solution:', undefined],
      ['    def shortestPath(self, n: int, edges: List[List[int]], labels: str, k: int) -> int:', 'entry'],
      ['        adj = [[] for _ in range(n)]', 'init', true],
      ['        for u, v, w in edges: adj[u].append((v, w))', undefined],
      ['        dist = [float("inf")] * (n * (k + 1)); dist[1] = 0; heap = [(0, 0, 1)]', undefined],
      ['        while heap:', undefined],
      ['            d, u, c = heappop(heap)', 'pop', true],
      ['            if d > dist[u * (k + 1) + c]: continue', undefined],
      ['            if u == n - 1: return d', 'found', true],
      ['            for v, w in adj[u]:', undefined],
      ['                nc = c + 1 if labels[v] == labels[u] else 1', undefined],
      ['                if nc > k: continue', 'reject', true],
      ['                idx = v * (k + 1) + nc', 'relax', true],
      ['                if d + w < dist[idx]: dist[idx] = d + w; heappush(heap, (d + w, v, nc))', undefined],
      ['        return -1', 'noPath', true],
    ]),
    makeCodeSpec('cpp', 'solution.cpp', 'C++', [
      ['class Solution {', undefined],
      ['public:', undefined],
      ['    long long shortestPath(int n, vector<vector<int>>& edges, string labels, int k) {', 'entry'],
      ['        vector<vector<pair<int,int>>> adj(n); for (auto& e : edges) adj[e[0]].emplace_back(e[1], e[2]);', 'init', true],
      ['        vector<long long> dist(1LL * n * (k + 1), LLONG_MAX); dist[1] = 0;', undefined],
      ['        priority_queue<tuple<long long,int,int>, vector<tuple<long long,int,int>>, greater<>> pq;', undefined],
      ['        pq.emplace(0, 0, 1);', undefined],
      ['        while (!pq.empty()) {', undefined],
      ['            auto [d, u, c] = pq.top(); pq.pop();', 'pop', true],
      ['            if (d > dist[u * (k + 1) + c]) continue;', undefined],
      ['            if (u == n - 1) return d;', 'found', true],
      ['            for (auto [v, w] : adj[u]) {', undefined],
      ['                int nc = labels[v] == labels[u] ? c + 1 : 1;', undefined],
      ['                if (nc > k) continue;', 'reject', true],
      ['                auto& t = dist[v * (k + 1) + nc];', 'relax', true],
      ['                if (d + w < t) { t = d + w; pq.emplace(t, v, nc); }', undefined],
      ['            }', undefined],
      ['        }', undefined],
      ['        return -1;', 'noPath', true],
      ['    }', undefined],
      ['};', undefined],
    ]),
    makeCodeSpec('java', 'Solution.java', 'JAVA', [
      ['class Solution {', undefined],
      ['    public long shortestPath(int n, int[][] edges, String labels, int k) {', 'entry'],
      ['        List<int[]>[] adj = buildAdj(n, edges);', 'init', true],
      ['        long[] dist = new long[n * (k + 1)]; Arrays.fill(dist, Long.MAX_VALUE); dist[1] = 0;', undefined],
      ['        PriorityQueue<long[]> pq = new PriorityQueue<>(Comparator.comparingLong(a -> a[0]));', undefined],
      ['        pq.add(new long[]{0, 0, 1});', undefined],
      ['        while (!pq.isEmpty()) {', undefined],
      ['            long[] top = pq.poll(); long d = top[0]; int u = (int) top[1], c = (int) top[2];', 'pop', true],
      ['            if (d > dist[u * (k + 1) + c]) continue;', undefined],
      ['            if (u == n - 1) return d;', 'found', true],
      ['            for (int[] e : adj[u]) {', undefined],
      ['                int v = e[0], w = e[1], nc = labels.charAt(v) == labels.charAt(u) ? c + 1 : 1;', undefined],
      ['                if (nc > k) continue;', 'reject', true],
      ['                int idx = v * (k + 1) + nc;', 'relax', true],
      ['                if (d + w < dist[idx]) { dist[idx] = d + w; pq.add(new long[]{dist[idx], v, nc}); }', undefined],
      ['            }', undefined],
      ['        }', undefined],
      ['        return -1;', 'noPath', true],
      ['    }', undefined],
      ['}', undefined],
    ]),
  ],
  generateTrace(inputs) {
    const labels = (inputs.labels ?? '').trim();
    const k = parseIntStrict(inputs.k, 1, 5);
    if (!/^[a-z]{1,6}$/.test(labels) || k === null) return [];
    const n = labels.length;
    const edges = (inputs.edges ?? '').trim() === '' ? [] : parseTupleList(inputs.edges, 3, 0, 12);
    if (!edges) return [];
    if (edges.some(([u, v, w]) => u < 0 || u >= n || v < 0 || v >= n || u === v || w < 1)) return [];

    const adj: { v: number; w: number }[][] = Array.from({ length: n }, () => []);
    for (const [u, v, w] of edges) adj[u].push({ v, w });

    const INF = Number.MAX_SAFE_INTEGER;
    const dist = new Array<number>(n * (k + 1)).fill(INF);
    dist[1] = 0;
    const pq: { d: number; u: number; c: number }[] = [{ d: 0, u: 0, c: 1 }];
    const sortPq = () => pq.sort((a, b) => a.d - b.d || a.u - b.u || a.c - b.c);

    const makeHeapView = (hlKey?: string, tone?: MathStateTone) =>
      buildHeapNodes(
        pq.map((s, idx) => ({
          label: `(${s.u},c${s.c})`,
          sub: `d=${s.d}`,
          tone: `${s.u}-${s.c}` === hlKey ? tone : idx === 0 ? 'sky' : 'neutral',
          pointer: idx === 0 ? 'minD' : undefined,
        })),
        '空堆',
        '无候选'
      );

    const makeDistAux = (hlU?: number, hlC?: number, tone?: MathStateTone) => {
      const items: { value: string; tone?: MathStateTone }[] = [];
      for (let u = 0; u < n; u++) {
        for (let c = 1; c <= k; c++) {
          const val = dist[u * (k + 1) + c];
          if (val < INF) {
            items.push({
              value: `d[${u},c${c}]=${val}`,
              tone: u === hlU && c === hlC ? tone : 'sky',
            });
          }
        }
      }
      return items.length > 0 ? items : [{ value: '暂无' }];
    };

    const steps: V2TraceFrame[] = [];
    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '入口',
        lineKey: 'entry',
        inlay: `n=${n}, labels="${labels}", k=${k}`,
        caption: `传入 $${n}$ 节点有向加权图（标签 ` + `\`"${labels}"\`` + `），求 $0 \\to ${n - 1}$ 连续同字符不超过 $k = ${k}$ 的最短路。`,
        vars: [
          { name: 'labels', value: `"${labels}"` },
          { name: 'k', value: String(k), tone: 'sky' },
        ],
      },
      badges: [
        { label: '终点', value: String(n - 1), tone: 'sky' },
        { label: '上限 k', value: String(k) },
      ],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'heap', nodes: makeHeapView(), auxLabel: '可达分层距离', auxItems: makeDistAux() },
      },
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化分层堆',
        lineKey: 'init',
        inlay: 'dist[0, c=1] = 0',
        caption: `起点 $0$ 的字符 '${labels[0]}' 自身占 $1$ 个游程，设 ` + '`dist[0, 1] = 0`' + ` 并将 $(0, 0, 1)$ 压入最小堆。`,
        vars: [
          { name: '起点状态', value: '(u=0, c=1, d=0)', changed: true, tone: 'sky' },
          { name: '堆大小', value: '1' },
        ],
      },
      badges: [{ label: '起点', value: `(0, '${labels[0]}', c=1)`, tone: 'sky' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'heap', nodes: makeHeapView('0-1', 'sky'), auxLabel: '可达分层距离', auxItems: makeDistAux(0, 1, 'sky') },
      },
    });

    let guard = 0;
    while (pq.length > 0 && guard < 40) {
      guard++;
      sortPq();
      const cur = pq.shift()!;
      if (cur.d > dist[cur.u * (k + 1) + cur.c]) continue;

      if (cur.u === n - 1) {
        steps.push({
          debug: {
            stage: 'RETURN',
            stageLabel: '命中终点',
            lineKey: 'found',
            inlay: `pop (u=${cur.u}, c=${cur.c}, d=${cur.d}) -> return ${cur.d}`,
            caption: `小根堆首次弹出终点节点 $u = ${cur.u}$（末尾游程 $c = ${cur.c} \\le ${k}$），最小总边权即为 $${cur.d}$！`,
            vars: [
              { name: '终点状态', value: `(u=${cur.u}, c=${cur.c})`, tone: 'emerald' },
              { name: 'ans', value: String(cur.d), changed: true, tone: 'emerald' },
            ],
            returnValue: String(cur.d),
          },
          badges: [{ label: '最短边权', value: String(cur.d), tone: 'emerald' }],
          visual: {
            engine: 'tree-heap',
            props: {
              mode: 'heap',
              nodes: [{ id: 'goal', label: `(${cur.u},c${cur.c})`, sub: `d=${cur.d}`, parentId: null, tone: 'emerald', pointer: '最优' }],
              auxLabel: '分层距离表',
              auxItems: makeDistAux(cur.u, cur.c, 'emerald'),
            },
          },
        });
        return steps;
      }

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `弹出 (${cur.u}, c=${cur.c})`,
          lineKey: 'pop',
          inlay: `d=${cur.d}, label='${labels[cur.u]}'`,
          caption: `弹出堆顶最优状态 $(u=${cur.u}, c=${cur.c})$（字符 '${labels[cur.u]}'，距离 $${cur.d}$），扫描其 $${adj[cur.u].length}$ 条出边。`,
          vars: [
            { name: 'cur', value: `(u=${cur.u}, c=${cur.c}, d=${cur.d})`, changed: true, tone: 'sky' },
            { name: '出度', value: String(adj[cur.u].length) },
          ],
        },
        badges: [
          { label: '当前状态', value: `(${cur.u},c${cur.c}) d=${cur.d}`, tone: 'sky' },
        ],
        visual: {
          engine: 'tree-heap',
          props: { mode: 'heap', nodes: makeHeapView(), auxLabel: '分层距离表', auxItems: makeDistAux(cur.u, cur.c, 'sky') },
        },
      });

      for (const { v, w } of adj[cur.u]) {
        const same = labels[v] === labels[cur.u];
        const nc = same ? cur.c + 1 : 1;
        if (nc > k) {
          steps.push({
            debug: {
              stage: 'ITER',
              stageLabel: `剪枝 ${cur.u}→${v}`,
              lineKey: 'reject',
              inlay: `nc=${nc} > k=${k} 非法`,
              caption: `边 $${cur.u} \\to ${v}$（权 $${w}$）同为字符 '${labels[v]}'，新游程 $nc = ${nc} > k = ${k}$，超出限制予以剪枝！`,
              vars: [
                { name: '边', value: `${cur.u} → ${v} (w=${w})`, tone: 'pink' },
                { name: 'nc > k', value: `${nc} > ${k}`, changed: true, tone: 'pink' },
              ],
            },
            badges: [{ label: '游程超限', value: `${cur.u}→${v} nc=${nc}`, tone: 'pink' }],
            visual: {
              engine: 'tree-heap',
              props: { mode: 'heap', nodes: makeHeapView(), auxLabel: '分层距离表', auxItems: makeDistAux(cur.u, cur.c, 'pink') },
            },
          });
          continue;
        }
        const idx = v * (k + 1) + nc;
        const nd = cur.d + w;
        if (nd < dist[idx]) {
          dist[idx] = nd;
          pq.push({ d: nd, u: v, c: nc });
          sortPq();
          steps.push({
            debug: {
              stage: 'ITER',
              stageLabel: `松弛 ${cur.u}→${v}`,
              lineKey: 'relax',
              inlay: `dist[${v}, c=${nc}] = ${nd}`,
              caption: `沿边 $${cur.u} \\to ${v}$（权 $${w}$，${same ? '同标签游程 +1' : '异标签游程归 1'}）松弛成功，更新 ` + `\`dist[${v}, ${nc}] = ${nd}\`` + ` 并入堆。`,
              vars: [
                { name: '边', value: `${cur.u} → ${v} (w=${w})` },
                { name: '新状态', value: `(v=${v}, nc=${nc}, d=${nd})`, changed: true, tone: 'emerald' },
              ],
            },
            badges: [
              { label: '松弛入堆', value: `(${v},c${nc}) d=${nd}`, tone: 'emerald' },
            ],
            visual: {
              engine: 'tree-heap',
              props: { mode: 'heap', nodes: makeHeapView(`${v}-${nc}`, 'emerald'), auxLabel: '分层距离表', auxItems: makeDistAux(v, nc, 'emerald') },
            },
          });
        }
      }
    }

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '无解返回',
        lineKey: 'noPath',
        inlay: 'heap 空 -> return -1',
        caption: `小根堆已空仍未到达终点 $${n - 1}$，不存在满足连续字符上限 $k = ${k}$ 的合法路径，返回 $-1$。`,
        vars: [{ name: 'ans', value: '-1', changed: true, tone: 'pink' }],
        returnValue: '-1',
      },
      badges: [{ label: '结果', value: '-1（无合法路径）', tone: 'pink' }],
      visual: {
        engine: 'tree-heap',
        props: { mode: 'heap', nodes: makeHeapView(), auxLabel: '分层距离表', auxItems: makeDistAux() },
      },
    });

    return steps;
  },
};

export const treeHeapBBatch5Specs: Record<number, V2ProblemSpec> = {
  3501: spec3501,
  3505: spec3505,
  3525: spec3525,
  3841: spec3841,
  3947: spec3947,
  3970: spec3970,
};
