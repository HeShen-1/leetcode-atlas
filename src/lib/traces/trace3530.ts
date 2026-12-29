import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export interface DagMaskEntry {
  mask: number;
  profit: number;
  order: number[];
}

export interface DagTopo3530Visual {
  n: number;
  edges: [number, number][];
  score: number[];
  pre: number[];
  mask: number;
  pos: number;
  candidateNode: number | null;
  nextMask: number | null;
  unlockedNodes: number[];
  dpEntries: DagMaskEntry[];
  bestOrder: number[];
  answer: number | null;
  isReturn: boolean;
}

export interface Trace3530Step {
  debug: DebuggerStep;
  visual: DagTopo3530Visual | null;
}

export interface Preset3530 {
  id: string;
  label: string;
  n: number;
  edges: [number, number][];
  scoreText: string;
}

export const PRESETS_3530: Preset3530[] = [
  {
    id: 'ex2',
    label: '示例2 · 3点分支',
    n: 3,
    edges: [
      [0, 1],
      [0, 2],
    ],
    scoreText: '1, 6, 3',
  },
  {
    id: 'diamond',
    label: '4点菱形 DAG',
    n: 4,
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
    ],
    scoreText: '2, 8, 3, 5',
  },
  {
    id: 'ex1',
    label: '示例1 · 2点链',
    n: 2,
    edges: [[0, 1]],
    scoreText: '2, 3',
  },
];

export const CODE_SPECS_3530: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [3, 12, 16],
    lineMap: {
      entry: 1,
      init: 3,
      trans: 12,
      return: 16,
    },
    code: `func maxProfit(n int, edges [][]int, score []int) int {
    pre := make([]int, n)
    for _, e := range edges { pre[e[1]] |= 1 << e[0] }
    dp := make([]int, 1<<n)
    for i := 1; i < len(dp); i++ { dp[i] = -1 }
    for mask := 0; mask < (1 << n); mask++ {
        if dp[mask] < 0 { continue }
        pos := bits.OnesCount(uint(mask)) + 1
        for u := 0; u < n; u++ {
            if (mask&(1<<u)) == 0 && (mask&pre[u]) == pre[u] {
                next := mask | (1 << u)
                dp[next] = max(dp[next], dp[mask]+pos*score[u])
            }
        }
    }
    return dp[(1<<n)-1]
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 12, 13],
    lineMap: {
      entry: 1,
      init: 3,
      trans: 12,
      return: 13,
    },
    code: `def maxProfit(n: int, edges: list[list[int]], score: list[int]) -> int:
    pre = [0] * n
    for u, v in edges: pre[v] |= 1 << u
    dp = [-1] * (1 << n)
    dp[0] = 0
    for mask in range(1 << n):
        if dp[mask] < 0: continue
        pos = mask.bit_count() + 1
        for u in range(n):
            if not (mask & (1 << u)) and (mask & pre[u]) == pre[u]:
                nxt = mask | (1 << u)
                dp[nxt] = max(dp[nxt], dp[mask] + pos * score[u])
    return dp[(1 << n) - 1]`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [3, 12, 16],
    lineMap: {
      entry: 1,
      init: 3,
      trans: 12,
      return: 16,
    },
    code: `int maxProfit(int n, vector<vector<int>>& edges, vector<int>& score) {
    vector<int> pre(n, 0);
    for (auto& e : edges) pre[e[1]] |= 1 << e[0];
    vector<int> dp(1 << n, -1);
    dp[0] = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        if (dp[mask] < 0) continue;
        int pos = __builtin_popcount(mask) + 1;
        for (int u = 0; u < n; ++u) {
            if (!(mask & (1 << u)) && (mask & pre[u]) == pre[u]) {
                int nxt = mask | (1 << u);
                dp[nxt] = max(dp[nxt], dp[mask] + pos * score[u]);
            }
        }
    }
    return dp[(1 << n) - 1];
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 12, 16],
    lineMap: {
      entry: 1,
      init: 3,
      trans: 12,
      return: 16,
    },
    code: `public int maxProfit(int n, int[][] edges, int[] score) {
    int[] pre = new int[n];
    for (int[] e : edges) pre[e[1]] |= 1 << e[0];
    int[] dp = new int[1 << n];
    Arrays.fill(dp, -1); dp[0] = 0;
    for (int mask = 0; mask < (1 << n); mask++) {
        if (dp[mask] < 0) continue;
        int pos = Integer.bitCount(mask) + 1;
        for (int u = 0; u < n; u++) {
            if ((mask & (1 << u)) == 0 && (mask & pre[u]) == pre[u]) {
                int nxt = mask | (1 << u);
                dp[nxt] = Math.max(dp[nxt], dp[mask] + pos * score[u]);
            }
        }
    }
    return dp[(1 << n) - 1];
}`,
  },
];

function fmtMask(mask: number, n: number): string {
  return mask.toString(2).padStart(n, '0');
}

function popcount(x: number): number {
  let c = 0;
  let v = x;
  while (v > 0) {
    c += v & 1;
    v >>= 1;
  }
  return c;
}

export function parseScore3530(raw: string, n: number): number[] | null {
  const parts = raw
    .split(/[,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length !== n) return null;
  const nums: number[] = [];
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    const v = Number(p);
    if (v < 1 || v > 99) return null;
    nums.push(v);
  }
  return nums;
}

export function generateTrace3530(
  preset: Preset3530,
  scoreRaw: string
): Trace3530Step[] {
  const score = parseScore3530(scoreRaw, preset.n);
  if (!score) {
    return [
      {
        debug: {
          stage: 'ENTRY',
          stageLabel: '输入校验',
          lineKey: 'entry',
          caption: `请输入 $${preset.n}$ 个正整数得分（$1 \\le \\text{score}[i] \\le 99$）。`,
          vars: [],
        },
        visual: null,
      },
    ];
  }

  const n = preset.n;
  const edges = preset.edges;
  const pre = Array(n).fill(0);
  for (const [u, v] of edges) {
    pre[v] |= 1 << u;
  }

  const fullMask = (1 << n) - 1;
  const dp = Array(1 << n).fill(-1);
  const bestOrderMap: Record<number, number[]> = { 0: [] };
  dp[0] = 0;

  const snapshotEntries = (): DagMaskEntry[] => {
    const out: DagMaskEntry[] = [];
    for (let m = 0; m <= fullMask; m++) {
      if (dp[m] >= 0) {
        out.push({ mask: m, profit: dp[m], order: bestOrderMap[m] ?? [] });
      }
    }
    return out;
  };

  const getUnlocked = (mask: number): number[] => {
    const list: number[] = [];
    for (let u = 0; u < n; u++) {
      if ((mask & (1 << u)) === 0 && (mask & pre[u]) === pre[u]) {
        list.push(u);
      }
    }
    return list;
  };

  const steps: Trace3530Step[] = [];

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '预处理前置掩码',
      lineKey: 'init',
      inlay: `pre = [${pre.map((p) => fmtMask(p, n)).join(', ')}]`,
      caption: `预处理每个节点的前置依赖掩码 $\\text{pre}[v]$：只有当 $\\text{mask}$ 包含 $\\text{pre}[u]$ 全部位时，节点 $u$ 才解锁可选。`,
      vars: [
        { name: 'n', value: String(n) },
        { name: 'score', value: `[${score.join(',')}]` },
        { name: 'pre', value: `[${pre.map((p) => fmtMask(p, n)).join(',')}]`, changed: true, tone: 'sky' },
      ],
    },
    visual: {
      n,
      edges,
      score,
      pre: [...pre],
      mask: 0,
      pos: 1,
      candidateNode: null,
      nextMask: null,
      unlockedNodes: getUnlocked(0),
      dpEntries: snapshotEntries(),
      bestOrder: [],
      answer: null,
      isReturn: false,
    },
  });

  for (let mask = 0; mask < fullMask; mask++) {
    if (dp[mask] < 0) continue;
    const pos = popcount(mask) + 1;
    const unlocked = getUnlocked(mask);

    for (const u of unlocked) {
      const nxt = mask | (1 << u);
      const gain = pos * score[u];
      const cand = dp[mask] + gain;
      const improved = cand > dp[nxt];
      if (improved) {
        dp[nxt] = cand;
        bestOrderMap[nxt] = [...(bestOrderMap[mask] ?? []), u];
      }

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: '刷表状态转移',
          lineKey: 'trans',
          inlay: `u=${u} @pos ${pos}: ${dp[mask]}+${pos}×${score[u]}=${cand}${improved ? ' ↑' : ''}`,
          caption: `状态 $\\text{mask} = ${fmtMask(mask, n)}$（第 $${pos}$ 位）解锁节点 $${u}$：新增利润 $${pos} \\times ${score[u]} = ${gain}$，转移到 $\\text{dp}[${fmtMask(nxt, n)}] = ${dp[nxt]}$${improved ? '（刷新最优）' : '（不优于旧值）'}。`,
          vars: [
            { name: 'mask', value: fmtMask(mask, n) },
            { name: 'pos', value: String(pos) },
            { name: 'u', value: String(u), changed: true, tone: 'sky' },
            { name: `dp[${fmtMask(nxt, n)}]`, value: String(dp[nxt]), changed: improved, tone: improved ? 'emerald' : 'neutral' },
          ],
        },
        visual: {
          n,
          edges,
          score,
          pre: [...pre],
          mask,
          pos,
          candidateNode: u,
          nextMask: nxt,
          unlockedNodes: unlocked,
          dpEntries: snapshotEntries(),
          bestOrder: bestOrderMap[nxt] ?? [],
          answer: null,
          isReturn: false,
        },
      });
    }
  }

  const ans = dp[fullMask];
  const bestOrder = bestOrderMap[fullMask] ?? [];

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return dp[${fmtMask(fullMask, n)}] = ${ans}`,
      caption: `全部节点安排完毕：最优拓扑序为 $[${bestOrder.join(' \\to ')}]$，最大利润 $\\text{dp}[${fmtMask(fullMask, n)}] = ${ans}$。`,
      returnValue: String(ans),
      vars: [
        { name: 'order', value: `[${bestOrder.join('→')}]`, changed: true, tone: 'emerald' },
      ],
    },
    visual: {
      n,
      edges,
      score,
      pre: [...pre],
      mask: fullMask,
      pos: n,
      candidateNode: null,
      nextMask: null,
      unlockedNodes: [],
      dpEntries: snapshotEntries(),
      bestOrder,
      answer: ans,
      isReturn: true,
    },
  });

  return steps;
}
