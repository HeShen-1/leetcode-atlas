import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import type {
  BitStripRow,
  LinearChipItem,
} from '../../../../components/flagships/engines/MathStateStage';
import {
  gridVisual,
  makeInvalidFrame,
  parseCharGrid,
  parseIntGrid,
} from './helpers.ts';

// ============================================================================
// #2088 统计农场中肥沃金字塔的数目
// ============================================================================

export const spec2088: V2ProblemSpec = {
  id: 2088,
  archetype: '二维网格高度 DP',
  triggerCue:
    '看到「二维 $0/1$ 网格统计所有正/倒肥沃金字塔数目」，优先想到**自底向上最大高度 DP + 上下翻转复用**：每个顶点贡献 $\\max(0, \\text{dp}[r][c] - 1)$。',
  summary:
    '定义 `dp[r][c]` 为以 $(r, c)$ 为顶向下展开的最大金字塔高度，由下方三格取最小值加 $1$ 转移，累加 `dp[r][c] - 1` 得正金字塔数，上下翻转网格重跑一次得倒金字塔数。',
  timeTex: 'O(mn)',
  spaceTex: 'O(mn)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举每个顶点并逐层扩张检验为什么冗余？',
      lead: '即便用行前缀和把每一层的区间全 $1$ 检查压到 $O(1)$，逐顶点试探高度 $2 \\dots \\min(m, n)$ 仍需 $O(mn \\cdot \\min(m, n))$，没有利用高度间的自相似重叠。',
      bullets: [
        '高度为 $h$ 的金字塔必然包含高度为 $2, 3, \\dots, h-1$ 的同顶点金字塔，只需算出最大合法高度 $H(r, c)$。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '大金字塔 = 顶点 + 下方三个子金字塔的重叠并集',
      lead: '高度 $h$ 的正金字塔去掉顶端 $(r, c)$ 后，剩余部分恰好等于以左下 $(r+1, c-1)$、正下 $(r+1, c)$、右下 $(r+1, c+1)$ 为顶的三个高度 $h-1$ 金字塔之并。',
      bullets: [
        '倒金字塔只需将矩阵上下翻转，就完全转化为正金字塔，同一段计数函数跑两遍即可。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '三邻格取最小值转移，每格贡献 $\\text{dp}[r][c] - 1$',
      lead: '自底向上扫描：若 `g[r][c] == 1`，最底行置 `dp[r][c] = 1`，其余行取下方三格（越界视作 $0$）最小值加 $1$，并累加 `dp[r][c] - 1`（排除单格高度 $1$）。',
      formula:
        '\\text{dp}[r][c] = 1 + \\min\\bigl(\\text{dp}[r+1][c-1],\\, \\text{dp}[r+1][c],\\, \\text{dp}[r+1][c+1]\\bigr), \\qquad \\text{res} \\mathrel{+}= \\text{dp}[r][c] - 1',
      formulaCaption:
        '正反两遍各扫一次网格，总时间严格 $O(mn)$，空间可进一步滚动压缩至 $O(n)$。',
      bullets: [
        '同一片格子既可构成正金字塔也可构成倒金字塔，两者属于不同区域，两遍累加不重不漏。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '下方三格越界必须按 $0$ 处理',
      detail:
        '处于第 $0$ 列或第 $n-1$ 列时，左下或右下越界视为贫瘠（高度 $0$），故宽度不足 $3$ 列时永远无法形成高度 $\\ge 2$ 的金字塔。',
    },
    {
      label: '单格高度 $1$ 不能计入答案',
      detail:
        '题面要求区域内格子数大于 $1$，因此每个肥沃顶点对答案的贡献是 `dp[r][c] - 1` 而不是 `dp[r][c]`。',
    },
    {
      label: '忘记计算倒金字塔',
      detail:
        '必须把原矩阵上下翻转再跑一遍相同 DP 并把两次结果相加。',
    },
  ],
  statement: {
    description: [
      '给你一个 $m \\times n$ 的二进制矩阵 `grid`，`1` 表示肥沃格子，`0` 表示贫瘠格子，网格外视为贫瘠。',
      '请返回网格中所有合法**正金字塔**与**倒金字塔**（格子数大于 $1$ 且全为 `1`）的总数目。',
    ],
    examples: [
      { input: 'grid = [[0,1,1,0],[1,1,1,1]]', output: '2', explanation: '存在 $2$ 个高度为 $2$ 的正金字塔，无倒金字塔，共 $2$ 个。' },
      { input: 'grid = [[1,1,1],[1,1,1]]', output: '2', explanation: '正金字塔 $1$ 个、倒金字塔 $1$ 个，共 $2$ 个。' },
    ],
    constraints: ['$1 \\le m, n \\le 1000$', '$1 \\le m \\cdot n \\le 10^5$', '`grid[i][j]` 为 `0` 或 `1`'],
  },
  engine: 'grid-2d',
  inputFields: [
    { key: 'grid', label: 'grid', widthClass: 'w-72', placeholder: '0,1,1,0; 1,1,1,1', maxLength: 80 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 2正0倒', inputs: { grid: '0,1,1,0; 1,1,1,1' }, expectedReturn: '2' },
    { id: 'ex2', label: '示例 2 · 1正1倒', inputs: { grid: '1,1,1; 1,1,1' }, expectedReturn: '2' },
    { id: 'ex4', label: '示例 4 · 7正6倒', inputs: { grid: '1,1,1,1,0; 1,1,1,1,1; 1,1,1,1,1; 0,1,0,0,1' }, expectedReturn: '13' },
  ],
  invalidMessage: '请输入合法的 0/1 网格（至多 5×6，行间用分号分隔）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 10, 14, 21, 25],
      lineMap: {
        entry: 1,
        init: 3,
        baseRow: 10,
        transRow: 14,
        flip: 21,
        return: 25,
      },
      code: `func countPyramids(grid [][]int) int {
    m, n := len(grid), len(grid[0])
    count := func(g [][]int) int {
        dp := make([][]int, m)
        for i := range dp { dp[i] = make([]int, n) }
        res := 0
        for r := m - 1; r >= 0; r-- {
            for c := 0; c < n; c++ {
                if g[r][c] != 1 { continue }
                if r == m-1 { dp[r][c] = 1 } else {
                    l, ri := 0, 0
                    if c > 0 { l = dp[r+1][c-1] }
                    if c+1 < n { ri = dp[r+1][c+1] }
                    dp[r][c] = min(l, min(dp[r+1][c], ri)) + 1
                }
                res += dp[r][c] - 1
            }
        }
        return res
    }
    flip := make([][]int, m)
    for r := range grid { flip[r] = grid[m-1-r] }
    up := count(grid)
    down := count(flip)
    return up + down
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 12, 16, 19, 20],
      lineMap: {
        entry: 2,
        init: 4,
        baseRow: 12,
        transRow: 16,
        flip: 19,
        return: 20,
      },
      code: `class Solution:
    def countPyramids(self, grid: List[List[int]]) -> int:
        m, n = len(grid), len(grid[0])
        def count(g: List[List[int]]) -> int:
            dp = [[0] * n for _ in range(m)]
            res = 0
            for r in range(m - 1, -1, -1):
                for c in range(n):
                    if g[r][c] != 1:
                        continue
                    if r == m - 1:
                        dp[r][c] = 1
                    else:
                        l = dp[r + 1][c - 1] if c > 0 else 0
                        ri = dp[r + 1][c + 1] if c + 1 < n else 0
                        dp[r][c] = min(l, dp[r + 1][c], ri) + 1
                    res += dp[r][c] - 1
            return res
        flip = grid[::-1]
        return count(grid) + count(flip)`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 11, 15, 22, 23],
      lineMap: {
        entry: 3,
        init: 5,
        baseRow: 11,
        transRow: 15,
        flip: 22,
        return: 23,
      },
      code: `class Solution {
public:
    int countPyramids(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size();
        auto count = [&](const vector<vector<int>>& g) {
            vector<vector<int>> dp(m, vector<int>(n, 0));
            int res = 0;
            for (int r = m - 1; r >= 0; --r) {
                for (int c = 0; c < n; ++c) {
                    if (g[r][c] != 1) continue;
                    if (r == m - 1) dp[r][c] = 1;
                    else {
                        int l = c > 0 ? dp[r + 1][c - 1] : 0;
                        int ri = c + 1 < n ? dp[r + 1][c + 1] : 0;
                        dp[r][c] = min({l, dp[r + 1][c], ri}) + 1;
                    }
                    res += dp[r][c] - 1;
                }
            }
            return res;
        };
        vector<vector<int>> flip(grid.rbegin(), grid.rend());
        return count(grid) + count(flip);
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 6, 8, 16, 20],
      lineMap: {
        entry: 2,
        init: 4,
        baseRow: 16,
        transRow: 20,
        flip: 6,
        return: 8,
      },
      code: `class Solution {
    public int countPyramids(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        int up = count(grid);
        int[][] flip = new int[m][];
        for (int r = 0; r < m; r++) flip[r] = grid[m - 1 - r];
        int down = count(flip);
        return up + down;
    }
    private int count(int[][] g) {
        int m = g.length, n = g[0].length, res = 0;
        int[][] dp = new int[m][n];
        for (int r = m - 1; r >= 0; r--) {
            for (int c = 0; c < n; c++) {
                if (g[r][c] != 1) continue;
                if (r == m - 1) dp[r][c] = 1;
                else {
                    int l = c > 0 ? dp[r + 1][c - 1] : 0;
                    int ri = c + 1 < n ? dp[r + 1][c + 1] : 0;
                    dp[r][c] = Math.min(l, Math.min(dp[r + 1][c], ri)) + 1;
                }
                res += dp[r][c] - 1;
            }
        }
        return res;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const grid = parseIntGrid(inputs.grid ?? '', { maxRows: 5, maxCols: 6, minVal: 0, maxVal: 1 });
    if (!grid) return makeInvalidFrame('请输入合法的 0/1 网格（至多 $5 \\times 6$）。');

    const m = grid.length;
    const n = grid[0].length;
    const steps: V2TraceFrame[] = [];

    const gridToRows = (g: number[][], dp: number[][], activeRow: number | null, labelPrefix = '行'): BitStripRow[] =>
      g.map((row, r) => {
        const hl: number[] = [];
        for (let c = 0; c < n; c++) {
          if (activeRow === r && dp[r][c] >= 2) hl.push(c);
          else if (activeRow === r && dp[r][c] === 1 && r === m - 1) hl.push(c);
        }
        return {
          label: `${labelPrefix} ${r}`,
          bits: dp[r].map((v) => String(v)).join(''),
          highlightIndices: hl,
          tone: activeRow === r ? 'sky' : 'neutral',
          note: `orig:[${row.join('')}]`,
        };
      });

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `m = ${m}, n = ${n}`,
        caption: `读入 $${m} \\times ${n}$ 农场网格，分别对原网格与上下翻转网格运行高度 DP 统计正/倒金字塔。`,
        vars: [
          { name: 'm', value: String(m), changed: true },
          { name: 'n', value: String(n), changed: true },
        ],
      },
      visual: gridVisual({
        equationLabel: '农场输入网格',
        equationTex: `m = ${m},\\; n = ${n}`,
        bitRows: grid.map((row, r) => ({
          label: `行 ${r}`,
          bits: row.join(''),
          highlightIndices: row.map((v, c) => (v === 1 ? c : -1)).filter((c) => c >= 0),
          tone: 'sky',
        })),
      }),
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '启动正金字塔 DP',
        lineKey: 'init',
        inlay: 'dp = zeros(m, n)',
        caption: '阶段 1：初始化高度表 `dp` 为全 $0$，从最底行自底向上递推正金字塔最大高度。',
        vars: [
          { name: 'phase', value: '正金字塔', changed: true, tone: 'sky' },
          { name: 'up', value: '0' },
        ],
      },
      visual: gridVisual({
        equationLabel: '高度转移方程',
        equationTex: '\\text{dp}[r][c] = 1 + \\min(\\text{dp}[r+1][c-1],\\, \\text{dp}[r+1][c],\\, \\text{dp}[r+1][c+1])',
        bitRows: gridToRows(grid, Array.from({ length: m }, () => Array(n).fill(0)), null),
      }),
    });

    const runPass = (g: number[][], phaseName: string, stageTag: 'PHASE1' | 'PHASE2', prevTotal: number): { total: number; dp: number[][] } => {
      const dp: number[][] = Array.from({ length: m }, () => Array(n).fill(0));
      let res = 0;
      for (let r = m - 1; r >= 0; r--) {
        let rowGain = 0;
        for (let c = 0; c < n; c++) {
          if (g[r][c] !== 1) continue;
          if (r === m - 1) {
            dp[r][c] = 1;
          } else {
            const l = c > 0 ? dp[r + 1][c - 1] : 0;
            const ri = c + 1 < n ? dp[r + 1][c + 1] : 0;
            dp[r][c] = Math.min(l, dp[r + 1][c], ri) + 1;
          }
          rowGain += dp[r][c] - 1;
        }
        res += rowGain;
        const seq: LinearChipItem[] = dp[r].map((h, c) => ({
          value: String(h),
          sub: h >= 2 ? `+${h - 1}` : `c=${c}`,
          tone: h >= 2 ? 'emerald' : h === 1 ? 'sky' : 'neutral',
        }));

        steps.push({
          debug: {
            stage: stageTag,
            stageLabel: `${phaseName} · 行 ${r}`,
            lineKey: r === m - 1 ? 'baseRow' : 'transRow',
            inlay: `dp[${r}] = [${dp[r].join(',')}], +${rowGain}`,
            caption:
              r === m - 1
                ? `${phaseName}底行 $r = ${r}$：所有肥沃格高度初始化为 $1$，本行贡献 $+0$。`
                : `${phaseName}第 $${r}$ 行：对每个肥沃格取下方三格最小值加 $1$，本行新增 $${rowGain}$ 个金字塔，本轮累计 $${res}$。`,
            vars: [
              { name: 'r', value: String(r), changed: true, tone: 'sky' },
              { name: `dp[${r}]`, value: `[${dp[r].join(',')}]`, changed: true, tone: rowGain > 0 ? 'emerald' : 'sky' },
              { name: 'rowGain', value: `+${rowGain}`, changed: rowGain > 0, tone: rowGain > 0 ? 'emerald' : 'neutral' },
              { name: phaseName, value: String(res), changed: rowGain > 0, tone: 'emerald' },
            ],
          },
          visual: gridVisual({
            equationLabel: `${phaseName} · 行 ${r} 填表`,
            equationTex: `r = ${r}:\\; \\text{rowGain} = \\sum_{c} \\max(0, \\text{dp}[${r}][c]-1) = ${rowGain}`,
            bitRows: gridToRows(g, dp, r, stageTag === 'PHASE1' ? '行' : '翻行'),
            sequence: seq,
            cards: [
              { label: '当前阶段', value: phaseName, tone: 'sky' },
              { label: '本轮累计', value: String(res), tone: 'emerald' },
              { label: '全局累计', value: String(prevTotal + res), tone: 'emerald' },
            ],
          }),
          badges: [
            { label: phaseName, value: String(res), tone: 'emerald' },
            { label: '总计', value: String(prevTotal + res), tone: 'sky' },
          ],
        });
      }
      return { total: res, dp };
    };

    const upPass = runPass(grid, '正金字塔', 'PHASE1', 0);

    const flip = [...grid].reverse();
    steps.push({
      debug: {
        stage: 'PHASE2',
        stageLabel: '上下翻转网格',
        lineKey: 'flip',
        inlay: `up = ${upPass.total}, 翻转统计倒金字塔`,
        caption: `正金字塔统计完毕（共 $${upPass.total}$ 个）。将网格上下翻转后复用同一 DP 统计倒金字塔。`,
        vars: [
          { name: 'up', value: String(upPass.total), tone: 'emerald' },
          { name: 'phase', value: '倒金字塔', changed: true, tone: 'sky' },
        ],
      },
      visual: gridVisual({
        equationLabel: '上下翻转复用 DP',
        equationTex: `\\text{up} = ${upPass.total}, \\quad \\text{flip}[r] = \\text{grid}[m - 1 - r]`,
        bitRows: flip.map((row, r) => ({
          label: `翻行 ${r}`,
          bits: row.join(''),
          highlightIndices: row.map((v, c) => (v === 1 ? c : -1)).filter((c) => c >= 0),
          tone: 'sky',
        })),
      }),
    });

    const downPass = runPass(flip, '倒金字塔', 'PHASE2', upPass.total);
    const total = upPass.total + downPass.total;

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回总数',
        lineKey: 'return',
        inlay: `return ${upPass.total} + ${downPass.total} = ${total}`,
        caption: `汇总完成：正金字塔 $${upPass.total}$ 个 $+$ 倒金字塔 $${downPass.total}$ 个 $=$ 总计 $${total}$ 个。`,
        returnValue: String(total),
        vars: [
          { name: 'up', value: String(upPass.total), tone: 'emerald' },
          { name: 'down', value: String(downPass.total), tone: 'emerald' },
          { name: 'ans', value: String(total), changed: true, tone: 'emerald' },
        ],
      },
      visual: gridVisual({
        equationLabel: '最终结果',
        equationTex: `\\text{return } ${upPass.total} + ${downPass.total} = ${total}`,
        bitRows: gridToRows(flip, downPass.dp, null, '翻行'),
        cards: [
          { label: '正金字塔', value: String(upPass.total), tone: 'emerald' },
          { label: '倒金字塔', value: String(downPass.total), tone: 'emerald' },
          { label: '金字塔总数', value: String(total), tone: 'emerald' },
        ],
        isReturn: true,
      }),
      badges: [{ label: 'ans', value: String(total), tone: 'emerald' }],
    });

    return steps;
  },
};

// ============================================================================
// #2267 检查是否有合法括号字符串路径
// ============================================================================

export const spec2267: V2ProblemSpec = {
  id: 2267,
  archetype: '三维约束可达性 DP',
  triggerCue:
    '看到「只能向右或向下走的括号网格、判断是否存在合法括号路径」，优先想到**奇偶长度剪枝 + 把前缀平衡度 $b$ 编进 DP 状态**（可用位掩码左/右移加速）。',
  summary:
    '先校验路径长 $m+n-1$ 为偶数；逐格维护可达前缀平衡度集合 `dp[j]`，由上方与左侧取并后遇 `(` 整体 $+1$、遇 `)` 整体 $-1$ 并丢弃负值，最终检查终点集合是否包含 $0$。',
  timeTex: 'O(mn(m+n))',
  spaceTex: 'O(n(m+n))',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: 'DFS 枚举所有向右/向下路径为什么必然超时？',
      lead: '从 $(0, 0)$ 到 $(m-1, n-1)$ 的路径总数为 $\\binom{m+n-2}{m-1}$，在 $100 \\times 100$ 网格下是天文数字，且仅记录坐标 $(i, j)$ 的记忆化会忽略前缀括号平衡度。',
      bullets: [
        '同一格子以不同的前缀平衡度到达时，后续能否配平完全不同，坐标本身不足以概括状态。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '单种括号合法性只需一个非负平衡度计数器 $b$',
      lead: '令 $b = \\#\\text{`(`} - \\#\\text{`)`}$。一条括号路径合法，当且仅当路径长度 $m+n-1$ 为偶数、任意前缀 $b \\ge 0$ 且终点 $b = 0$。',
      bullets: [
        '平衡度上限不超过 $m + n - 1 \\le 199$，完全可以作为第三维状态合并同格同平衡度的海量路径。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '滚动集合/位掩码 DP：并集平移并剪掉负平衡度',
      lead: '设 `dp[i][j]` 为到达 $(i, j)$ 时所有合法前缀平衡度的集合。来源为 `dp[i-1][j] ∪ dp[i][j-1]`，当前格为 `(` 则全员 $+1$，为 `)` 则全员 $-1$ 且丢弃 $< 0$ 的非法前缀。',
      formula:
        '\\text{dp}[i][j] = \\bigl\\{\\, b + d \\;\\big|\\; b \\in \\text{dp}[i-1][j] \\cup \\text{dp}[i][j-1],\\; b + d \\ge 0 \\,\\bigr\\}',
      formulaCaption:
        '使用位掩码表示集合时，`+1` 即 `<< 1`、`-1` 即 `>> 1`（右移天然丢弃 $b=0 \\to -1$）。',
      bullets: [
        '终点 $(m-1, n-1)$ 的可达集合包含 $0$ 当且仅当存在合法括号路径。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '奇偶剪枝与起终点特判',
      detail:
        '路径长度恒为 $m + n - 1$，为奇数（如 $2 \\times 2$ 或 $100 \\times 100$）时必然无解，可 $O(1)$ 直接返回 `false`。',
    },
    {
      label: '滚动数组误读上一行左侧',
      detail:
        '左方转移来自**当前行**刚算好的 `ndp[j-1]`，上方转移来自**上一行** `dp[j]`，写反会丢失全部横向路径。',
    },
    {
      label: '只统计最终总数不拦截负前缀',
      detail:
        '遇到 `)` 时必须严格过滤 `b - 1 < 0` 的状态，否则 `")("` 这类先负后零的非法串会被误判合法。',
    },
  ],
  statement: {
    description: [
      '给你一个 $m \\times n$ 的括号网格 `grid`，每个单元格是 `(` 或 `)`。',
      '从左上角 $(0, 0)$ 出发每次只能向下或向右移动至右下角 $(m - 1, n - 1)$，判断是否存在一条路径使其经过字符组成**合法括号字符串**。',
    ],
    examples: [
      { input: 'grid = [["(","(","("],[")","(",")"],["(","(",")"],["(","(",")"]]', output: 'true', explanation: '存在合法路径 `"()(())"` 与 `"((()))"`。' },
      { input: 'grid = [[")",")"],["(","("]]', output: 'false', explanation: '路径长度 $3$ 为奇数且起点为 `)`，不存在合法路径。' },
    ],
    constraints: ['$1 \\le m, n \\le 100$', '`grid[i][j]` 为 `(` 或 `)`'],
  },
  engine: 'grid-2d',
  inputFields: [
    { key: 'grid', label: 'grid', widthClass: 'w-64', placeholder: '(((; )(); ((); (()', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 合法可达', inputs: { grid: '(((; )(); ((); (()' }, expectedReturn: 'true' },
    { id: 'ex2', label: '示例 2 · 奇偶剪枝', inputs: { grid: ')); ((' }, expectedReturn: 'false' },
    { id: 'unbal', label: '偶长不配平', inputs: { grid: '(((; (()' }, expectedReturn: 'false' },
  ],
  invalidMessage: '请输入仅含 ( 和 ) 的网格行，行间用分号分隔（至多 5×5，如 (((; )(); ((); (()）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 6, 16, 20, 22],
      lineMap: {
        entry: 1,
        parity: 3,
        init: 6,
        cell: 16,
        rowRoll: 20,
        return: 22,
      },
      code: `func hasValidPath(grid [][]byte) bool {
    m, n := len(grid), len(grid[0])
    if (m+n-1)%2 == 1 { return false }
    maxB := m + n - 1
    dp := make([][]bool, n)
    for j := range dp { dp[j] = make([]bool, maxB+1) }
    for i := 0; i < m; i++ {
        ndp := make([][]bool, n)
        for j := range ndp { ndp[j] = make([]bool, maxB+1) }
        for j := 0; j < n; j++ {
            d := 1
            if grid[i][j] == ')' { d = -1 }
            for b := 0; b <= maxB; b++ {
                src := (i == 0 && j == 0 && b == 0) || (i > 0 && dp[j][b]) || (j > 0 && ndp[j-1][b])
                if src && b+d >= 0 {
                    ndp[j][b+d] = true
                }
            }
        }
        dp = ndp
    }
    return dp[n-1][0]
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [5, 6, 12, 13, 14],
      lineMap: {
        entry: 2,
        parity: 5,
        init: 6,
        cell: 12,
        rowRoll: 13,
        return: 14,
      },
      code: `class Solution:
    def hasValidPath(self, grid: List[List[str]]) -> bool:
        m, n = len(grid), len(grid[0])
        if (m + n - 1) % 2 == 1:
            return False
        dp = [set() for _ in range(n)]
        for i in range(m):
            ndp = [set() for _ in range(n)]
            for j in range(n):
                src = {0} if (i == 0 and j == 0) else (dp[j] if i > 0 else set()) | (ndp[j - 1] if j > 0 else set())
                d = 1 if grid[i][j] == '(' else -1
                ndp[j] = {b + d for b in src if b + d >= 0}
            dp = ndp
        return 0 in dp[n - 1]`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 6, 16, 18, 20],
      lineMap: {
        entry: 3,
        parity: 5,
        init: 6,
        cell: 16,
        rowRoll: 18,
        return: 20,
      },
      code: `class Solution {
public:
    bool hasValidPath(vector<vector<char>>& grid) {
        int m = grid.size(), n = grid[0].size();
        if ((m + n - 1) & 1) return false;
        vector<bitset<200>> dp(n);
        for (int i = 0; i < m; ++i) {
            vector<bitset<200>> ndp(n);
            for (int j = 0; j < n; ++j) {
                bitset<200> src;
                if (i == 0 && j == 0) src[0] = 1;
                else {
                    if (i > 0) src |= dp[j];
                    if (j > 0) src |= ndp[j - 1];
                }
                ndp[j] = (grid[i][j] == '(') ? (src << 1) : (src >> 1);
            }
            dp = move(ndp);
        }
        return dp[n - 1][0];
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 6, 14, 17, 19],
      lineMap: {
        entry: 2,
        parity: 4,
        init: 6,
        cell: 14,
        rowRoll: 17,
        return: 19,
      },
      code: `class Solution {
    public boolean hasValidPath(char[][] grid) {
        int m = grid.length, n = grid[0].length;
        if ((m + n - 1) % 2 == 1) return false;
        int maxB = m + n - 1;
        boolean[][] dp = new boolean[n][maxB + 1];
        for (int i = 0; i < m; i++) {
            boolean[][] ndp = new boolean[n][maxB + 1];
            for (int j = 0; j < n; j++) {
                int d = grid[i][j] == '(' ? 1 : -1;
                for (int b = 0; b <= maxB; b++) {
                    boolean src = (i == 0 && j == 0 && b == 0) || (i > 0 && dp[j][b]) || (j > 0 && ndp[j - 1][b]);
                    if (src && b + d >= 0)
                        ndp[j][b + d] = true;
                }
            }
            dp = ndp;
        }
        return dp[n - 1][0];
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const grid = parseCharGrid(inputs.grid ?? '', /^[()]+$/, { maxRows: 5, maxCols: 5 });
    if (!grid) return makeInvalidFrame('请输入仅含 `(` 与 `)` 的等宽网格行（至多 $5 \\times 5$）。');

    const m = grid.length;
    const n = grid[0].length;
    const pathLen = m + n - 1;
    const steps: V2TraceFrame[] = [];

    const fmtSet = (s: Set<number>) => `{${Array.from(s).sort((a, b) => a - b).join(',')}}`;
    const makeGridRows = (activeI: number | null, activeJ: number | null, tone: 'sky' | 'emerald' | 'pink' = 'sky'): BitStripRow[] =>
      grid.map((rowStr, r) => ({
        label: `行 ${r}`,
        bits: rowStr,
        highlightIndices: activeI === r ? (activeJ === null ? Array.from({ length: n }, (_, c) => c) : [activeJ]) : [],
        tone,
      }));

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `m = ${m}, n = ${n}, L = ${pathLen}`,
        caption: `读入 $${m} \\times ${n}$ 括号网格，从左上到右下的路径长度恒为 $L = m + n - 1 = ${pathLen}$。`,
        vars: [
          { name: 'm', value: String(m), changed: true },
          { name: 'n', value: String(n), changed: true },
          { name: 'L', value: String(pathLen), changed: true, tone: 'sky' },
        ],
      },
      visual: gridVisual({
        equationLabel: '括号网格输入',
        equationTex: `m=${m},\\; n=${n},\\; L = m + n - 1 = ${pathLen}`,
        bitRows: makeGridRows(null, null),
      }),
    });

    if (pathLen % 2 === 1) {
      steps.push({
        debug: {
          stage: 'RETURN',
          stageLabel: '奇偶剪枝返回',
          lineKey: 'parity',
          inlay: `L = ${pathLen} 为奇数 → return false`,
          caption: `路径长度 $L = ${pathLen}$ 为奇数，左右括号数量不可能相等，直接剪枝返回 \`false\`。`,
          returnValue: 'false',
          vars: [
            { name: 'L % 2', value: '1', changed: true, tone: 'pink' },
            { name: 'return', value: 'false', changed: true, tone: 'pink' },
          ],
        },
        visual: gridVisual({
          equationLabel: '奇偶性直接剪枝',
          equationTex: `L = ${pathLen} \\equiv 1 \\pmod 2 \\implies \\text{return false}`,
          bitRows: makeGridRows(null, null, 'pink'),
          cards: [
            { label: '路径长度 L', value: String(pathLen), sub: '奇数无法配平', tone: 'pink' },
            { label: '判定结果', value: 'false', tone: 'pink' },
          ],
          isReturn: true,
        }),
        badges: [{ label: 'ans', value: 'false', tone: 'pink' }],
      });
      return steps;
    }

    let dp: Set<number>[] = Array.from({ length: n }, () => new Set<number>());

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化滚动集合',
        lineKey: 'init',
        inlay: `L = ${pathLen} (偶数), maxB = ${pathLen}`,
        caption: `路径长 $L = ${pathLen}$ 为偶数通过校验。初始化滚动行平衡度集合数组 \`dp[0..${n - 1}]\`，逐行递推可达非负平衡度。`,
        vars: [
          { name: 'maxB', value: String(pathLen), changed: true, tone: 'sky' },
          { name: 'dp', value: dp.map(fmtSet).join(' '), changed: true },
        ],
      },
      visual: gridVisual({
        equationLabel: '平衡度状态转移',
        equationTex: '\\text{ndp}[j] = \\{ b + d \\mid b \\in \\text{dp}[j] \\cup \\text{ndp}[j-1],\\; b+d \\ge 0 \\}',
        bitRows: makeGridRows(null, null),
        sequence: dp.map((s, j) => ({ value: fmtSet(s), sub: `col ${j}`, tone: 'neutral' })),
      }),
    });

    for (let i = 0; i < m; i++) {
      const ndp: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
      for (let j = 0; j < n; j++) {
        const src = new Set<number>();
        if (i === 0 && j === 0) {
          src.add(0);
        } else {
          if (i > 0) for (const b of dp[j]) src.add(b);
          if (j > 0) for (const b of ndp[j - 1]) src.add(b);
        }
        const ch = grid[i][j];
        const d = ch === '(' ? 1 : -1;
        for (const b of src) {
          if (b + d >= 0) ndp[j].add(b + d);
        }

        const isLastCell = i === m - 1 && j === n - 1;
        const okNow = ndp[j].size > 0;
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `格 (${i},${j}) '${ch}'`,
            lineKey: 'cell',
            inlay: `src=${fmtSet(src)} ${d > 0 ? '+1' : '-1'} → ${fmtSet(ndp[j])}`,
            caption: `处理 $(${i}, ${j})$ 字符 \`${ch}\`（$d = ${d > 0 ? '+1' : '-1'}$）：合并来源集合 $${fmtSet(src)}$ 后平移并过滤负值，得可达平衡度 $${fmtSet(ndp[j])}$。`,
            vars: [
              { name: '(i, j)', value: `(${i}, ${j}) '${ch}'`, changed: true, tone: okNow ? 'sky' : 'pink' },
              { name: 'src', value: fmtSet(src) },
              { name: `ndp[${j}]`, value: fmtSet(ndp[j]), changed: true, tone: isLastCell && ndp[j].has(0) ? 'emerald' : okNow ? 'sky' : 'pink' },
            ],
          },
          visual: gridVisual({
            equationLabel: `格 (${i}, ${j}) 平衡度平移`,
            equationTex: `\\text{src}=${fmtSet(src)} \\xrightarrow{${ch}\\;(${d > 0 ? '+1' : '-1'})} ${fmtSet(ndp[j])}`,
            bitRows: makeGridRows(i, j, okNow ? 'sky' : 'pink'),
            sequence: ndp.map((s, c) => ({
              value: fmtSet(s),
              sub: `c=${c}`,
              tone: c === j ? (okNow ? 'sky' : 'pink') : s.size > 0 ? 'emerald' : 'neutral',
              pointer: c === j ? `j=${j}` : undefined,
            })),
            cards: [
              { label: '当前字符', value: `'${ch}' (${d > 0 ? '+1' : '-1'})`, tone: 'sky' },
              { label: '来源并集 src', value: fmtSet(src), tone: 'neutral' },
              { label: '合法平衡度', value: fmtSet(ndp[j]), tone: okNow ? 'emerald' : 'pink' },
            ],
          }),
        });
      }
      dp = ndp;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `第 ${i} 行滚动完成`,
          lineKey: 'rowRoll',
          inlay: `dp = [${dp.map(fmtSet).join(', ')}]`,
          caption: `第 $${i}$ 行全部格子计算完成，将 \`ndp\` 滚动覆盖为新的上一行 \`dp\`。`,
          vars: [
            { name: 'row', value: String(i), changed: true },
            { name: 'dp', value: dp.map(fmtSet).join(' '), changed: true, tone: 'sky' },
          ],
        },
        visual: gridVisual({
          equationLabel: `行 ${i} 滚动结果`,
          equationTex: `\\text{row } ${i} \\text{ 完成},\\quad \\text{dp}[${n - 1}] = ${fmtSet(dp[n - 1])}`,
          bitRows: makeGridRows(i, null, 'emerald'),
          sequence: dp.map((s, c) => ({
            value: fmtSet(s),
            sub: `dp[${c}]`,
            tone: s.size > 0 ? 'emerald' : 'pink',
          })),
        }),
      });
    }

    const ans = dp[n - 1].has(0);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回判定结果',
        lineKey: 'return',
        inlay: `0 ∈ ${fmtSet(dp[n - 1])} → ${ans}`,
        caption: ans
          ? `终点 $(${m - 1}, ${n - 1})$ 的可达平衡度集合 $${fmtSet(dp[n - 1])}$ 包含 $0$，存在合法括号路径，返回 \`true\`。`
          : `终点 $(${m - 1}, ${n - 1})$ 的可达平衡度集合 $${fmtSet(dp[n - 1])}$ 不含 $0$，无法配平，返回 \`false\`。`,
        returnValue: String(ans),
        vars: [
          { name: `dp[${n - 1}]`, value: fmtSet(dp[n - 1]), tone: ans ? 'emerald' : 'pink' },
          { name: 'return', value: String(ans), changed: true, tone: ans ? 'emerald' : 'pink' },
        ],
      },
      visual: gridVisual({
        equationLabel: '终点平衡度判定',
        equationTex: `0 ${ans ? '\\in' : '\\notin'} ${fmtSet(dp[n - 1])} \\implies \\text{return } ${ans}`,
        bitRows: makeGridRows(m - 1, n - 1, ans ? 'emerald' : 'pink'),
        sequence: dp.map((s, c) => ({
          value: fmtSet(s),
          sub: c === n - 1 ? '终点' : `dp[${c}]`,
          tone: c === n - 1 ? (ans ? 'emerald' : 'pink') : 'neutral',
        })),
        cards: [
          { label: '终点集合', value: fmtSet(dp[n - 1]), tone: ans ? 'emerald' : 'pink' },
          { label: '存在合法路径', value: String(ans), tone: ans ? 'emerald' : 'pink' },
        ],
        isReturn: true,
      }),
      badges: [{ label: 'ans', value: String(ans), tone: ans ? 'emerald' : 'pink' }],
    });

    return steps;
  },
};

// ============================================================================
// #3665 统计镜子反射路径数目
// ============================================================================

export const spec3665: V2ProblemSpec = {
  id: 3665,
  archetype: '方向分流网格 DP',
  triggerCue:
    '看到「只能向右或向下走的网格中遇到镜子按进入方向反射、求到达终点的路径数」，优先想到**把进入方向升维为 `R[i][j]` 与 `D[i][j]` 两个计数矩阵**，链式反射自然摊平为 $O(mn)$ 转移。',
  summary:
    '分别记录向右进入与向下进入格 $(i, j)$ 的路径数 `R[i][j]`、`D[i][j]`：空格将两方向合并后再向右/下各发一份；镜面直接将 `R` 转下、`D` 转右，全程对 $10^9+7$ 取模。',
  timeTex: 'O(mn)',
  spaceTex: 'O(mn)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '单值 `dp[i][j]` 为什么无法描述镜面反射？',
      lead: '若在空格处沿镜面链逐格模拟，或直接 DFS 枚举选择序列，指数级路径数会立即超时；而普通的单值 `dp[i][j]` 丢失了「是从左边还是从上面撞进镜子」的方向信息。',
      bullets: [
        '镜面格的出口完全取决于进入方向（右进转下、下进转右），必须区分来源方向。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '空格是分叉合并器，镜面是交叉转接线',
      lead: '令 `R[i][j]` 为向右进入 $(i, j)$ 的路径数，`D[i][j]` 为向下进入 $(i, j)$ 的路径数。空格先把 `R + D` 合并（起点额外 $+1$），再原样发给右邻与下邻；镜面不吸收路径，只做交叉转接。',
      bullets: [
        '连续多面镜子组成的链式反射，会在行主序扫描中逐格自动接力完成，无需写内层模拟循环。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '按行主序刷表转移，每步 $r + c$ 严格递增无环',
      lead: '按 $i = 0 \\dots m-1, j = 0 \\dots n-1$ 扫描：空格向 `R[i][j+1]` 与 `D[i+1][j]` 各加 `total`；镜面向 `D[i+1][j]` 加 `R[i][j]`、向 `R[i][j+1]` 加 `D[i][j]`，越界自动丢弃。',
      formula:
        '\\text{镜面}:\\; D[i+1][j] \\mathrel{+}= R[i][j],\\quad R[i][j+1] \\mathrel{+}= D[i][j]; \\qquad \\text{ans} = (R[m-1][n-1] + D[m-1][n-1]) \\bmod (10^9+7)',
      formulaCaption:
        '每格常数次转移，总时间 $O(mn)$，所有越界反射分支自然计 $0$。',
      bullets: [
        '双镜汇合到同一空格时，两条路径分别经由 `R` 与 `D` 汇入后正确累加为 $2$ 条。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '镜面处错把 `R` 与 `D` 合并再转发',
      detail:
        '镜面不能主动分叉选择方向：向右进镜只能转向下（`D[i+1][j] += R[i][j]`），向下进镜只能转向右（`R[i][j+1] += D[i][j]`）。',
    },
    {
      label: '起点贡献重复叠加',
      detail:
        '仅在空格 $(0, 0)$ 处令 `total += 1`，且题目保证起终点均为 `0`。',
    },
    {
      label: '忘记全程对 $10^9 + 7$ 取模',
      detail:
        '在 $500 \\times 500$ 全空格网格中路径数是组合数级别，每次加法后都应及时取模防溢出。',
    },
  ],
  statement: {
    description: [
      '给你一个 $m \\times n$ 的二进制网格 `grid`，`0` 表示空格，`1` 表示镜子（起终点保证为 `0`）。',
      '机器人从 $(0, 0)$ 只能向右或向下移动至 $(m - 1, n - 1)$；试图进入镜子时，向右进会被反射向下、向下进会被反射向右（可链式反射，出界则无效）。返回有效路径数对 $10^9 + 7$ 取模的结果。',
    ],
    examples: [
      { input: 'grid = [[0,1,0],[0,0,1],[1,0,0]]', output: '5', explanation: '包含经过单面镜子与连续空格的共 $5$ 条合法路径。' },
      { input: 'grid = [[0,1,1],[1,1,0]]', output: '1', explanation: '向右进 `(0,1)` 反射向下进 `(1,1)` 再反射向右抵达终点 `(1,2)`，共 $1$ 条。' },
    ],
    constraints: ['$2 \\le m, n \\le 500$', '`grid[i][j]` 为 `0` 或 `1`', '`grid[0][0] == grid[m-1][n-1] == 0`'],
  },
  engine: 'grid-2d',
  inputFields: [
    { key: 'grid', label: 'grid', widthClass: 'w-64', placeholder: '0,1,0; 0,0,1; 1,0,0', maxLength: 60 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 5条路径', inputs: { grid: '0,1,0; 0,0,1; 1,0,0' }, expectedReturn: '5' },
    { id: 'ex2', label: '示例 2 · 无镜退化', inputs: { grid: '0,0; 0,0' }, expectedReturn: '2' },
    { id: 'ex3', label: '示例 3 · 链式反射', inputs: { grid: '0,1,1; 1,1,0' }, expectedReturn: '1' },
  ],
  invalidMessage: '请输入 2×2 至 4×4 的 0/1 网格，且左上与右下角须为 0。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 11, 14, 19],
      lineMap: {
        entry: 1,
        init: 4,
        empty: 11,
        mirror: 14,
        return: 19,
      },
      code: `func countPaths(grid [][]int) int {
    const MOD = 1_000_000_007
    m, n := len(grid), len(grid[0])
    R, D := make([][]int, m), make([][]int, m)
    for i := range R { R[i] = make([]int, n); D[i] = make([]int, n) }
    for i := 0; i < m; i++ {
        for j := 0; j < n; j++ {
            if grid[i][j] == 0 {
                total := (R[i][j] + D[i][j]) % MOD
                if i == 0 && j == 0 { total = (total + 1) % MOD }
                if j+1 < n { R[i][j+1] = (R[i][j+1] + total) % MOD }
                if i+1 < m { D[i+1][j] = (D[i+1][j] + total) % MOD }
            } else {
                if i+1 < m { D[i+1][j] = (D[i+1][j] + R[i][j]) % MOD }
                if j+1 < n { R[i][j+1] = (R[i][j+1] + D[i][j]) % MOD }
            }
        }
    }
    return (R[m-1][n-1] + D[m-1][n-1]) % MOD
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [5, 10, 14, 16],
      lineMap: {
        entry: 2,
        init: 5,
        empty: 10,
        mirror: 14,
        return: 16,
      },
      code: `class Solution:
    def countPaths(self, grid: List[List[int]]) -> int:
        MOD = 10**9 + 7
        m, n = len(grid), len(grid[0])
        R = [[0] * n for _ in range(m)]
        D = [[0] * n for _ in range(m)]
        for i in range(m):
            for j in range(n):
                if grid[i][j] == 0:
                    total = (R[i][j] + D[i][j] + (1 if i == 0 and j == 0 else 0)) % MOD
                    if j + 1 < n: R[i][j + 1] = (R[i][j + 1] + total) % MOD
                    if i + 1 < m: D[i + 1][j] = (D[i + 1][j] + total) % MOD
                else:
                    if i + 1 < m: D[i + 1][j] = (D[i + 1][j] + R[i][j]) % MOD
                    if j + 1 < n: R[i][j + 1] = (R[i][j + 1] + D[i][j]) % MOD
        return (R[m - 1][n - 1] + D[m - 1][n - 1]) % MOD`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [6, 10, 14, 19],
      lineMap: {
        entry: 3,
        init: 6,
        empty: 10,
        mirror: 14,
        return: 19,
      },
      code: `class Solution {
public:
    int countPaths(vector<vector<int>>& grid) {
        constexpr int MOD = 1'000'000'007;
        int m = grid.size(), n = grid[0].size();
        vector<vector<int>> R(m, vector<int>(n)), D(m, vector<int>(n));
        for (int i = 0; i < m; ++i) {
            for (int j = 0; j < n; ++j) {
                if (grid[i][j] == 0) {
                    int total = (R[i][j] + D[i][j] + (i == 0 && j == 0)) % MOD;
                    if (j + 1 < n) R[i][j + 1] = (R[i][j + 1] + total) % MOD;
                    if (i + 1 < m) D[i + 1][j] = (D[i + 1][j] + total) % MOD;
                } else {
                    if (i + 1 < m) D[i + 1][j] = (D[i + 1][j] + R[i][j]) % MOD;
                    if (j + 1 < n) R[i][j + 1] = (R[i][j + 1] + D[i][j]) % MOD;
                }
            }
        }
        return (R[m - 1][n - 1] + D[m - 1][n - 1]) % MOD;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [5, 9, 13, 18],
      lineMap: {
        entry: 2,
        init: 5,
        empty: 9,
        mirror: 13,
        return: 18,
      },
      code: `class Solution {
    public int countPaths(int[][] grid) {
        final int MOD = 1_000_000_007;
        int m = grid.length, n = grid[0].length;
        int[][] R = new int[m][n], D = new int[m][n];
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] == 0) {
                    int total = (R[i][j] + D[i][j] + (i == 0 && j == 0 ? 1 : 0)) % MOD;
                    if (j + 1 < n) R[i][j + 1] = (R[i][j + 1] + total) % MOD;
                    if (i + 1 < m) D[i + 1][j] = (D[i + 1][j] + total) % MOD;
                } else {
                    if (i + 1 < m) D[i + 1][j] = (D[i + 1][j] + R[i][j]) % MOD;
                    if (j + 1 < n) R[i][j + 1] = (R[i][j + 1] + D[i][j]) % MOD;
                }
            }
        }
        return (R[m - 1][n - 1] + D[m - 1][n - 1]) % MOD;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const grid = parseIntGrid(inputs.grid ?? '', { minRows: 2, maxRows: 4, minCols: 2, maxCols: 4, minVal: 0, maxVal: 1 });
    if (!grid) return makeInvalidFrame('请输入 $2 \\times 2$ 至 $4 \\times 4$ 的 0/1 网格。');
    const m = grid.length;
    const n = grid[0].length;
    if (grid[0][0] !== 0 || grid[m - 1][n - 1] !== 0) {
      return makeInvalidFrame('题面约束左上角 `(0,0)` 与右下角 `(m-1,n-1)` 必须为空格 `0`。');
    }

    const MOD = 1_000_000_007;
    const R: number[][] = Array.from({ length: m }, () => Array(n).fill(0));
    const D: number[][] = Array.from({ length: m }, () => Array(n).fill(0));
    const steps: V2TraceFrame[] = [];

    const makeBitRows = (ai: number | null, aj: number | null, tone: 'sky' | 'emerald' | 'pink' = 'sky'): BitStripRow[] =>
      grid.map((row, r) => ({
        label: `行 ${r}`,
        bits: row.map((v) => (v === 1 ? 'M' : '.')).join(''),
        highlightIndices: ai === r && aj !== null ? [aj] : [],
        tone,
        note: row.map((_, c) => `${R[r][c]}/${D[r][c]}`).join(' '),
      }));

    const makeRowSeq = (r: number, activeC: number | null): LinearChipItem[] =>
      grid[r].map((v, c) => ({
        value: `${R[r][c]}+${D[r][c]}`,
        sub: v === 1 ? `镜(${r},${c})` : `空(${r},${c})`,
        tone: c === activeC ? (v === 1 ? 'pink' : 'sky') : R[r][c] + D[r][c] > 0 ? 'emerald' : 'neutral',
        pointer: c === activeC ? `j=${c}` : undefined,
      }));

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `m = ${m}, n = ${n}`,
        caption: `读入 $${m} \\times ${n}$ 镜面网格（\`.\` 为空格，\`M\` 为镜面），准备按方向分流 DP 计数。`,
        vars: [
          { name: 'm', value: String(m), changed: true },
          { name: 'n', value: String(n), changed: true },
        ],
      },
      visual: gridVisual({
        equationLabel: '镜面网格',
        equationTex: `m = ${m},\\; n = ${n},\\; \\text{MOD} = 10^9 + 7`,
        bitRows: makeBitRows(null, null),
      }),
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化 R / D 矩阵',
        lineKey: 'init',
        inlay: 'R = 0, D = 0',
        caption: '创建两个 $m \\times n$ 矩阵 `R`（向右进入计数）与 `D`（向下进入计数），行主序逐格刷表转发流量。',
        vars: [
          { name: 'R[0][0]', value: '0', tone: 'sky' },
          { name: 'D[0][0]', value: '0', tone: 'sky' },
        ],
      },
      visual: gridVisual({
        equationLabel: '方向分流规则',
        equationTex: '\\text{空}: (R+D) \\to (\\text{右}, \\text{下}), \\quad \\text{镜}: R \\to \\text{下},\\; D \\to \\text{右}',
        bitRows: makeBitRows(null, null),
        sequence: makeRowSeq(0, null),
      }),
    });

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        if (grid[i][j] === 0) {
          let total = (R[i][j] + D[i][j]) % MOD;
          if (i === 0 && j === 0) total = (total + 1) % MOD;
          if (j + 1 < n) R[i][j + 1] = (R[i][j + 1] + total) % MOD;
          if (i + 1 < m) D[i + 1][j] = (D[i + 1][j] + total) % MOD;

          steps.push({
            debug: {
              stage: 'ITER',
              stageLabel: `空格 (${i},${j}) 分叉`,
              lineKey: 'empty',
              inlay: `total=${total} → 右:${j + 1 < n ? '+' + total : '界外'}, 下:${i + 1 < m ? '+' + total : '界外'}`,
              caption:
                i === 0 && j === 0
                  ? `起点空格 $(0, 0)$ 注入初始流量 $1$，分别向右格与下格各发出 $1$ 条路径。`
                  : `空格 $(${i}, ${j})$ 合并到达流量 $R + D = ${R[i][j]} + ${D[i][j]} = ${total}$，向右与向下各分流 $${total}$。`,
              vars: [
                { name: '(i, j)', value: `(${i}, ${j}) 空格`, changed: true, tone: 'sky' },
                { name: 'R / D', value: `${R[i][j]} / ${D[i][j]}` },
                { name: 'total', value: String(total), changed: true, tone: 'emerald' },
              ],
            },
            visual: gridVisual({
              equationLabel: `空格 (${i}, ${j}) 合并分流`,
              equationTex: `\\text{total} = ${total} \\implies R[${i}][${j + 1}]\\mathrel{+}=${total},\\; D[${i + 1}][${j}]\\mathrel{+}=${total}`,
              bitRows: makeBitRows(i, j, 'sky'),
              sequence: makeRowSeq(i, j),
              cards: [
                { label: '当前格', value: `(${i}, ${j}) 空格`, tone: 'sky' },
                { label: '合并流量 total', value: String(total), tone: 'emerald' },
                { label: '终点累计 R+D', value: String((R[m - 1][n - 1] + D[m - 1][n - 1]) % MOD), tone: 'neutral' },
              ],
            }),
          });
        } else {
          const rIn = R[i][j];
          const dIn = D[i][j];
          if (i + 1 < m) D[i + 1][j] = (D[i + 1][j] + rIn) % MOD;
          if (j + 1 < n) R[i][j + 1] = (R[i][j + 1] + dIn) % MOD;

          steps.push({
            debug: {
              stage: 'ITER',
              stageLabel: `镜面 (${i},${j}) 反射`,
              lineKey: 'mirror',
              inlay: `R=${rIn}→下, D=${dIn}→右`,
              caption: `镜面 $(${i}, ${j})$ 执行交叉转接：向右进入的 $${rIn}$ 条路径反射向下${i + 1 < m ? '' : '（出界丢弃）'}，向下进入的 $${dIn}$ 条路径反射向右${j + 1 < n ? '' : '（出界丢弃）'}。`,
              vars: [
                { name: '(i, j)', value: `(${i}, ${j}) 镜面`, changed: true, tone: 'pink' },
                { name: 'R→下', value: i + 1 < m ? `+${rIn}` : `${rIn}(出界)`, tone: i + 1 < m ? 'sky' : 'pink' },
                { name: 'D→右', value: j + 1 < n ? `+${dIn}` : `${dIn}(出界)`, tone: j + 1 < n ? 'sky' : 'pink' },
              ],
            },
            visual: gridVisual({
              equationLabel: `镜面 (${i}, ${j}) 交叉反射`,
              equationTex: `R[${i}][${j}]=${rIn} \\to D[${i + 1}][${j}], \\quad D[${i}][${j}]=${dIn} \\to R[${i}][${j + 1}]`,
              bitRows: makeBitRows(i, j, 'pink'),
              sequence: makeRowSeq(i, j),
              cards: [
                { label: '当前格', value: `(${i}, ${j}) 镜面`, tone: 'pink' },
                { label: '右进→转下', value: i + 1 < m ? `+${rIn}` : '出界作废', tone: i + 1 < m ? 'sky' : 'pink' },
                { label: '下进→转右', value: j + 1 < n ? `+${dIn}` : '出界作废', tone: j + 1 < n ? 'sky' : 'pink' },
              ],
            }),
          });
        }
      }
    }

    const ans = (R[m - 1][n - 1] + D[m - 1][n - 1]) % MOD;
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回路径总数',
        lineKey: 'return',
        inlay: `return (${R[m - 1][n - 1]} + ${D[m - 1][n - 1]}) % MOD = ${ans}`,
        caption: `到达终点 $(${m - 1}, ${n - 1})$：右进 $${R[m - 1][n - 1]}$ 条 $+$ 下进 $${D[m - 1][n - 1]}$ 条 $=$ 有效路径总数 $${ans}$。`,
        returnValue: String(ans),
        vars: [
          { name: 'R[m-1][n-1]', value: String(R[m - 1][n - 1]), tone: 'emerald' },
          { name: 'D[m-1][n-1]', value: String(D[m - 1][n - 1]), tone: 'emerald' },
          { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
        ],
      },
      visual: gridVisual({
        equationLabel: '最终结果',
        equationTex: `R[${m - 1}][${n - 1}] + D[${m - 1}][${n - 1}] = ${R[m - 1][n - 1]} + ${D[m - 1][n - 1]} = ${ans}`,
        bitRows: makeBitRows(m - 1, n - 1, 'emerald'),
        sequence: makeRowSeq(m - 1, n - 1),
        cards: [
          { label: '终点右进 R', value: String(R[m - 1][n - 1]), tone: 'emerald' },
          { label: '终点下进 D', value: String(D[m - 1][n - 1]), tone: 'emerald' },
          { label: '有效路径数', value: String(ans), tone: 'emerald' },
        ],
        isReturn: true,
      }),
      badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }],
    });

    return steps;
  },
};

// ============================================================================
// #4205 网格图中最小异或路径
// ============================================================================

export const spec4205: V2ProblemSpec = {
  id: 4205,
  archetype: '值域集合可达性 DP',
  triggerCue:
    '看到「只能向右或向下走的网格求路径按位异或最小值，且值域 $\\le 1023$」，优先想到**把异或值升维进状态做值域可达性 DP**，切忌只存单格最小值。',
  summary:
    '由于异或运算不满足保序性，每格必须维护所有可达异或值的布尔集合 `dp[j][0..1023]`；逐行合并上方与左方集合后整体异或当前格值，最终返回终点集合中最小的可达值。',
  timeTex: 'O(mn \\cdot V)',
  spaceTex: 'O(n \\cdot V)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '照搬「最小路径和」每格只保留最小异或值为什么会错？',
      lead: '加法满足单调保序性（$a \\le b \\implies a + v \\le b + v$），但按位异或**不保序**：较小的中间异或值 $6$ 异或 $3$ 得 $5$，而被丢弃的较大值 $7$ 异或 $3$ 反而得到更小的 $4$。',
      bullets: [
        '而暴力枚举所有 $\\binom{m+n-2}{m-1}$ 条路径是指数级的，在 $mn \\le 1000$ 时必然超时。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '值域极小（$0 \\le \\text{grid}[i][j] < 2^{10}$），把目标量升维为状态',
      lead: '任何路径异或和依然落在 $[0, 1024)$ 内。把最优化问题改写为可达性问题：`dp[i][j][x] = true` 表示存在从 $(0, 0)$ 到 $(i, j)$ 的路径异或和恰为 $x$。',
      bullets: [
        '总状态数至多 $mn \\times 1024 \\approx 10^6$，完全可以整集合精确转移，绝不丢失任何翻盘前缀。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '滚动两行集合转移，终点取最小可达值',
      lead: '起点 `cur[0][grid[0][0]] = true`；其余格将上一行 `prev[j]` 与本行左侧 `cur[j-1]` 取并，对每个可达的 $x$ 置位 `cur[j][x ^ v] = true`，最后扫描终点集合返回首个为真的 $x$。',
      formula:
        '\\text{dp}[i][j] = \\bigl\\{\\, x \\oplus \\text{grid}[i][j] \\;\\big|\\; x \\in \\text{dp}[i-1][j] \\cup \\text{dp}[i][j-1] \\,\\bigr\\}',
      formulaCaption:
        '时间复杂度 $O(mn \\cdot V)$（$V = 2^{10}$），滚动行空间 $O(n \\cdot V)$。',
      bullets: [
        '与 #2267（平衡度升维）、#3665（方向升维）同源：凡是单值不足以支撑无后效转移的量，就将其升维为状态。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '贪心只保留局部最小异或值',
      detail:
        '在 `[[1,2,1023],[3,4,3]]` 中，到达 `(1,1)` 处 $6 < 7$，但下一步异或 $3$ 后 $7 \\oplus 3 = 4 < 6 \\oplus 3 = 5$，单值 DP 会直接漏解。',
    },
    {
      label: '忘记异或起点 `grid[0][0]`',
      detail:
        '路径代价包含起点和终点，初始集合必须是 `{grid[0][0]}` 而非 `{0}`。',
    },
    {
      label: '异或值域数组开小导致越界',
      detail:
        '元素上限为 $1023 = 2^{10} - 1$，任意异或结果严格小于 $1024$，数组长度应固定开 $V = 1024$（`1 << 10`）。',
    },
  ],
  statement: {
    description: [
      '给你一个 $m \\times n$ 的二维整数数组 `grid`（$0 \\le \\text{grid}[i][j] \\le 1023$）。',
      '从左上角 $(0, 0)$ 出发每次只能向右或向下移动至右下角 $(m - 1, n - 1)$，路径代价为经过所有单元格值的按位异或。返回所有有效路径中**最小**的异或值。',
    ],
    examples: [
      { input: 'grid = [[1,2],[3,4]]', output: '6', explanation: '两条路径异或分别为 $1 \\oplus 2 \\oplus 4 = 7$ 与 $1 \\oplus 3 \\oplus 4 = 6$，最小为 $6$。' },
      { input: 'grid = [[2,7,5]]', output: '0', explanation: '唯一路径异或为 $2 \\oplus 7 \\oplus 5 = 0$。' },
    ],
    constraints: ['$1 \\le m, n \\le 1000$', '$m \\cdot n \\le 1000$', '$0 \\le \\text{grid}[i][j] \\le 1023$'],
  },
  engine: 'grid-2d',
  inputFields: [
    { key: 'grid', label: 'grid', widthClass: 'w-64', placeholder: '1,2,1023; 3,4,3', maxLength: 60 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 2×2', inputs: { grid: '1,2; 3,4' }, expectedReturn: '6' },
    { id: 'counter', label: '反例 · 7^3 反超 6^3', inputs: { grid: '1,2,1023; 3,4,3' }, expectedReturn: '4' },
    { id: 'ex3', label: '示例 3 · 单行归零', inputs: { grid: '2,7,5' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1..4 行、1..4 列的非负整数网格（值域 0..1023）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 9, 12, 16, 20],
      lineMap: {
        entry: 1,
        init: 2,
        start: 9,
        trans: 12,
        roll: 16,
        return: 20,
      },
      code: `func minCost(grid [][]int) int {
    m, n, V := len(grid), len(grid[0]), 1<<10
    var prev [][]bool
    for i := 0; i < m; i++ {
        cur := make([][]bool, n)
        for j := range cur { cur[j] = make([]bool, V) }
        for j := 0; j < n; j++ {
            v := grid[i][j]
            if i == 0 && j == 0 { cur[0][v] = true; continue }
            for x := 0; x < V; x++ {
                if (i > 0 && prev[j][x]) || (j > 0 && cur[j-1][x]) {
                    cur[j][x^v] = true
                }
            }
        }
        prev = cur
    }
    for x := 0; ; x++ {
        if prev[n-1][x] {
            return x
        }
    }
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 10, 14, 15, 16],
      lineMap: {
        entry: 2,
        init: 3,
        start: 10,
        trans: 14,
        roll: 15,
        return: 16,
      },
      code: `class Solution:
    def minCost(self, grid: List[List[int]]) -> int:
        m, n, V = len(grid), len(grid[0]), 1 << 10
        prev = None
        for i in range(m):
            cur = [bytearray(V) for _ in range(n)]
            for j in range(n):
                v = grid[i][j]
                if i == 0 and j == 0:
                    cur[0][v] = 1
                    continue
                for x in range(V):
                    if (i > 0 and prev[j][x]) or (j > 0 and cur[j - 1][x]):
                        cur[j][x ^ v] = 1
            prev = cur
        return prev[n - 1].index(1)`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 10, 13, 16, 20],
      lineMap: {
        entry: 3,
        init: 4,
        start: 10,
        trans: 13,
        roll: 16,
        return: 20,
      },
      code: `class Solution {
public:
    int minCost(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size(), V = 1 << 10;
        vector<vector<char>> prev;
        for (int i = 0; i < m; ++i) {
            vector<vector<char>> cur(n, vector<char>(V, 0));
            for (int j = 0; j < n; ++j) {
                int v = grid[i][j];
                if (i == 0 && j == 0) { cur[0][v] = 1; continue; }
                for (int x = 0; x < V; ++x) {
                    if ((i > 0 && prev[j][x]) || (j > 0 && cur[j - 1][x]))
                        cur[j][x ^ v] = 1;
                }
            }
            prev = move(cur);
        }
        for (int x = 0; ; ++x)
            if (prev[n - 1][x])
                return x;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 9, 12, 15, 18],
      lineMap: {
        entry: 2,
        init: 3,
        start: 9,
        trans: 12,
        roll: 15,
        return: 18,
      },
      code: `class Solution {
    public int minCost(int[][] grid) {
        int m = grid.length, n = grid[0].length, V = 1 << 10;
        boolean[][] prev = null;
        for (int i = 0; i < m; i++) {
            boolean[][] cur = new boolean[n][V];
            for (int j = 0; j < n; j++) {
                int v = grid[i][j];
                if (i == 0 && j == 0) { cur[0][v] = true; continue; }
                for (int x = 0; x < V; x++) {
                    if ((i > 0 && prev[j][x]) || (j > 0 && cur[j - 1][x]))
                        cur[j][x ^ v] = true;
                }
            }
            prev = cur;
        }
        for (int x = 0; ; x++)
            if (prev[n - 1][x]) return x;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const grid = parseIntGrid(inputs.grid ?? '', { maxRows: 4, maxCols: 4, minVal: 0, maxVal: 1023 });
    if (!grid) return makeInvalidFrame('请输入至多 $4 \\times 4$、元素在 $0 \\sim 1023$ 的整数矩阵。');

    const m = grid.length;
    const n = grid[0].length;
    const steps: V2TraceFrame[] = [];

    const maxVal = Math.max(...grid.flat(), 1);
    const bitWidth = Math.max(4, Math.min(10, Math.floor(Math.log2(maxVal)) + 1));
    const toBits = (x: number) => x.toString(2).padStart(bitWidth, '0');
    const fmtSet = (s: Set<number>) => {
      const arr = Array.from(s).sort((a, b) => a - b);
      if (arr.length <= 5) return `{${arr.join(',')}}`;
      return `{${arr.slice(0, 4).join(',')},+${arr.length - 4}}`;
    };

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `m = ${m}, n = ${n}`,
        caption: `读入 $${m} \\times ${n}$ 整数网格，元素均小于 $1024$，准备用值域可达集合 DP 求解最小路径异或。`,
        vars: [
          { name: 'm', value: String(m), changed: true },
          { name: 'n', value: String(n), changed: true },
        ],
      },
      visual: gridVisual({
        equationLabel: '网格与值域上限',
        equationTex: `m = ${m},\\; n = ${n},\\; V = 2^{10} = 1024`,
        sequence: grid[0].map((v, c) => ({ value: String(v), sub: `(0,${c})`, tone: 'sky' })),
        cards: grid.map((row, r) => ({ label: `第 ${r} 行`, value: `[${row.join(', ')}]`, tone: 'neutral' })),
      }),
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化值域状态',
        lineKey: 'init',
        inlay: 'V = 1024, 滚动两行集合',
        caption: '设定值域上界 $V = 2^{10} = 1024$，按行主序维护每个格子的完整可达异或集合，避免 XOR 不保序导致丢解。',
        vars: [{ name: 'V', value: '1024', changed: true, tone: 'sky' }],
      },
      visual: gridVisual({
        equationLabel: '异或集合转移',
        equationTex: '\\text{cur}[j] = \\{ x \\oplus v \\mid x \\in \\text{prev}[j] \\cup \\text{cur}[j-1] \\}',
        cards: [
          { label: '值域 V', value: '1024 (10 bit)', tone: 'sky' },
          { label: '起点值', value: String(grid[0][0]), sub: `bin ${toBits(grid[0][0])}`, tone: 'sky' },
        ],
      }),
    });

    let prev: Set<number>[] = [];
    for (let i = 0; i < m; i++) {
      const cur: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
      for (let j = 0; j < n; j++) {
        const v = grid[i][j];
        if (i === 0 && j === 0) {
          cur[0].add(v);
          steps.push({
            debug: {
              stage: 'ITER',
              stageLabel: '起点 (0,0)',
              lineKey: 'start',
              inlay: `cur[0] = {${v}}`,
              caption: `起点 $(0, 0)$ 的路径只包含自身，初始可达异或集合为 $\\{${v}\\}$。`,
              vars: [
                { name: '(0, 0)', value: String(v), changed: true, tone: 'sky' },
                { name: 'cur[0]', value: `{${v}}`, changed: true, tone: 'emerald' },
              ],
            },
            visual: gridVisual({
              equationLabel: '起点异或集合',
              equationTex: `\\text{dp}[0][0] = \\{ ${v} \\}`,
              bitRows: [{ label: `grid[0][0]`, bits: toBits(v), tone: 'sky', note: `= ${v}` }],
              sequence: cur.map((s, c) => ({
                value: fmtSet(s),
                sub: `(0,${c})=${grid[0][c]}`,
                tone: c === 0 ? 'emerald' : 'neutral',
                pointer: c === 0 ? '起点' : undefined,
              })),
            }),
          });
          continue;
        }

        const src = new Set<number>();
        if (i > 0) for (const x of prev[j]) src.add(x);
        if (j > 0) for (const x of cur[j - 1]) src.add(x);
        for (const x of src) cur[j].add(x ^ v);

        const bestOut = Math.min(...cur[j]);
        const bestPrev = bestOut ^ v;
        const bitRows: BitStripRow[] = [
          { label: `前驱 ${bestPrev}`, bits: toBits(bestPrev), tone: 'sky', note: 'src 成员' },
          { label: `格值 ${v}`, bits: toBits(v), tone: 'pink', note: `grid[${i}][${j}]` },
          {
            label: `异或 ${bestOut}`,
            bits: toBits(bestOut),
            highlightIndices: toBits(bestOut)
              .split('')
              .map((b, idx) => (b === '1' ? idx : -1))
              .filter((idx) => idx >= 0),
            tone: 'emerald',
            note: '当前最小',
          },
        ];

        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `格 (${i},${j}) 异或转移`,
            lineKey: 'trans',
            inlay: `${fmtSet(src)} ^ ${v} → ${fmtSet(cur[j])}`,
            caption: `格 $(${i}, ${j})$ 值为 $${v}$：合并上/左前驱集合 $${fmtSet(src)}$ 后逐一异或 $${v}$，得到 $${fmtSet(cur[j])}$（本格最小值为 $${bestPrev} \\oplus ${v} = ${bestOut}$）。`,
            vars: [
              { name: '(i, j)', value: `(${i}, ${j}) v=${v}`, changed: true, tone: 'sky' },
              { name: 'src', value: fmtSet(src) },
              { name: `cur[${j}]`, value: fmtSet(cur[j]), changed: true, tone: 'emerald' },
            ],
          },
          visual: gridVisual({
            equationLabel: `格 (${i}, ${j}) 按位异或演示`,
            equationTex: `${bestPrev} \\oplus ${v} = ${bestOut}, \\quad \\text{cur}[${j}] = ${fmtSet(cur[j])}`,
            bitRows,
            sequence: cur.map((s, c) => ({
              value: fmtSet(s),
              sub: `(${i},${c})=${grid[i][c]}`,
              tone: c === j ? 'emerald' : s.size > 0 ? 'sky' : 'neutral',
              pointer: c === j ? `j=${j}` : undefined,
            })),
            cards: [
              { label: '来源并集', value: fmtSet(src), tone: 'sky' },
              { label: '当前格值 v', value: String(v), tone: 'pink' },
              { label: '本格最小异或', value: String(bestOut), tone: 'emerald' },
            ],
          }),
        });
      }
      prev = cur;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `第 ${i} 行滚动完成`,
          lineKey: 'roll',
          inlay: `prev = [${prev.map(fmtSet).join(', ')}]`,
          caption: `第 $${i}$ 行可达异或集合全部更新完毕，滚动为上一行 \`prev\`。`,
          vars: [
            { name: 'row', value: String(i), changed: true },
            { name: `prev[${n - 1}]`, value: fmtSet(prev[n - 1]), tone: 'sky' },
          ],
        },
        visual: gridVisual({
          equationLabel: `第 ${i} 行滚动快照`,
          equationTex: `\\text{row } ${i} \\text{ 完成}, \\quad \\min \\text{prev}[${n - 1}] = ${Math.min(...prev[n - 1])}`,
          sequence: prev.map((s, c) => ({
            value: fmtSet(s),
            sub: `prev[${c}]`,
            tone: c === n - 1 ? 'emerald' : 'sky',
          })),
        }),
      });
    }

    const ans = Math.min(...prev[n - 1]);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回最小异或',
        lineKey: 'return',
        inlay: `min ${fmtSet(prev[n - 1])} = ${ans}`,
        caption: `扫描终点 $(${m - 1}, ${n - 1})$ 的可达异或集合 $${fmtSet(prev[n - 1])}$，最小可达异或值为 $${ans}$。`,
        returnValue: String(ans),
        vars: [
          { name: `prev[${n - 1}]`, value: fmtSet(prev[n - 1]), tone: 'emerald' },
          { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
        ],
      },
      visual: gridVisual({
        equationLabel: '终点最小异或值',
        equationTex: `\\min ${fmtSet(prev[n - 1])} = ${ans}`,
        bitRows: [
          {
            label: `ans = ${ans}`,
            bits: toBits(ans),
            highlightIndices: toBits(ans)
              .split('')
              .map((b, idx) => (b === '1' ? idx : -1))
              .filter((idx) => idx >= 0),
            tone: 'emerald',
            note: '全局最优',
          },
        ],
        sequence: prev.map((s, c) => ({
          value: fmtSet(s),
          sub: c === n - 1 ? '终点' : `prev[${c}]`,
          tone: c === n - 1 ? 'emerald' : 'neutral',
        })),
        cards: [
          { label: '终点可达集合', value: fmtSet(prev[n - 1]), tone: 'emerald' },
          { label: '最小异或路径', value: String(ans), tone: 'emerald' },
        ],
        isReturn: true,
      }),
      badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }],
    });

    return steps;
  },
};
