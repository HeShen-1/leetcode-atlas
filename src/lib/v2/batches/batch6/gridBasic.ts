import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import type {
  BitStripRow,
  LinearChipItem,
  StateMetricCard,
} from '../../../../components/flagships/engines/MathStateStage';
import {
  fmtMatrix,
  fmtStrArray,
  gridVisual,
  makeInvalidFrame,
  parseIntGrid,
} from './helpers.ts';

// ============================================================================
// #59 螺旋矩阵 II
// ============================================================================

export const spec59: V2ProblemSpec = {
  id: 59,
  archetype: '二维边界收缩模拟',
  triggerCue:
    '看到「将 $1 \\sim n^2$ 按顺时针螺旋填入 $n \\times n$ 矩阵」，优先想到**四边界逐圈收缩**：每圈固定走上行、右列、下行、左列四段并同步内缩边界。',
  summary:
    '维护 `top`、`bottom`、`left`、`right` 四个边界与递增计数器 `num`，逐圈按顺时针填满四条边，每填完一条边立即收缩对应边界直至矩阵填满。',
  timeTex: 'O(n^2)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '逐格试探转向为什么不如按圈划分清晰？',
      lead: '按方向数组一步步试探并在越界或遇非零格时右转虽然可行，但每步都要反复判断越界与已填状态，掩盖了螺旋矩阵「同心圆分层」的几何结构。',
      bullets: [
        '一个 $n \\times n$ 矩阵天然由 $\\lceil n / 2 \\rceil$ 个嵌套洋葱圈构成，每圈的起止坐标可直接由四个边界确定。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '用四条活动边界锁定未填充矩形，消除已填检测',
      lead: '令 `top`、`bottom`、`left`、`right` 始终框住尚未填充的子矩阵。每填完上行就 `top++`，填完右列就 `right--`，后续区间严格不与已填区域重叠。',
      bullets: [
        '走下行前判断 `top <= bottom`、走左列前判断 `left <= right`，同一模板对任意矩形退化为单行/单列时也完全安全。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '四段闭区间循环：每圈收缩一格，$O(n^2)$ 无重复写入',
      lead: '当 `top <= bottom && left <= right` 时依次填上行（左到右）、右列（上到下）、下行（右到左）、左列（下到上），每写入一格即 `num++`。',
      formula:
        '\\text{top} \\le \\text{bottom} \\land \\text{left} \\le \\text{right} \\implies \\text{填四边并内缩 } 1 \\text{ 格}',
      formulaCaption:
        '共写入 $n^2$ 个格，除输出矩阵外只占 $O(1)$ 边界变量空间。',
      bullets: [
        '当 $n$ 为奇数时，最内层中心单格恰好在上行循环中写入 `n * n`，其余三段自动跳过。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '内圈退化时漏加方向守护条件',
      detail:
        '填完上行与右列后，`top` 与 `right` 已发生改变；走下行与左列前保留 `top <= bottom` 与 `left <= right` 可统一兼容正方形与矩形螺旋。',
    },
    {
      label: '拐角元素被重复写入',
      detail:
        '填完上行后必须立刻 `top++`，填完右列后立刻 `right--`，这样相邻两段在闭区间端点处不会重叠。',
    },
    {
      label: '$n = 1$ 的单格边界',
      detail:
        '初始 `top = bottom = left = right = 0`，仅执行上行一次填入 $1$ 后 `top = 1 > bottom`，直接安全退出返回 `[[1]]`。',
    },
  ],
  statement: {
    description: [
      '给你一个正整数 $n$，生成一个包含 $1$ 到 $n^2$ 所有元素，且元素按**顺时针顺序**螺旋排列的 $n \\times n$ 正方形矩阵 `matrix`。',
    ],
    examples: [
      {
        input: 'n = 3',
        output: '[[1,2,3],[8,9,4],[7,6,5]]',
        explanation: '从左上角出发，沿顺时针方向逐圈填入 $1 \\sim 9$。',
      },
      {
        input: 'n = 1',
        output: '[[1]]',
        explanation: '单格矩阵仅包含元素 $1$。',
      },
    ],
    constraints: ['$1 \\le n \\le 20$'],
  },
  engine: 'grid-2d',
  inputFields: [
    { key: 'n', label: 'n', widthClass: 'w-20', placeholder: '3', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · n=3', inputs: { n: '3' }, expectedReturn: '[[1,2,3],[8,9,4],[7,6,5]]' },
    { id: 'ex2', label: '示例 2 · n=1', inputs: { n: '1' }, expectedReturn: '[[1]]' },
    { id: 'even4', label: '偶数阶 · n=4', inputs: { n: '4' }, expectedReturn: '[[1,2,3,4],[12,13,14,5],[11,16,15,6],[10,9,8,7]]' },
  ],
  invalidMessage: '请输入 1 到 5 之间的正整数 n。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 7, 11, 16, 22, 27],
      lineMap: {
        entry: 1,
        init: 4,
        top: 7,
        right: 11,
        bottom: 16,
        left: 22,
        return: 27,
      },
      code: `func generateMatrix(n int) [][]int {
    ans := make([][]int, n)
    for i := range ans { ans[i] = make([]int, n) }
    top, bottom, left, right, num := 0, n-1, 0, n-1, 1
    for top <= bottom && left <= right {
        for j := left; j <= right; j++ {
            ans[top][j] = num; num++
        }
        top++
        for i := top; i <= bottom; i++ {
            ans[i][right] = num; num++
        }
        right--
        if top <= bottom {
            for j := right; j >= left; j-- {
                ans[bottom][j] = num; num++
            }
            bottom--
        }
        if left <= right {
            for i := bottom; i >= top; i-- {
                ans[i][left] = num; num++
            }
            left++
        }
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 7, 10, 14, 18, 20],
      lineMap: {
        entry: 2,
        init: 4,
        top: 7,
        right: 10,
        bottom: 14,
        left: 18,
        return: 20,
      },
      code: `class Solution:
    def generateMatrix(self, n: int) -> List[List[int]]:
        ans = [[0] * n for _ in range(n)]
        top, bottom, left, right, num = 0, n - 1, 0, n - 1, 1
        while top <= bottom and left <= right:
            for j in range(left, right + 1):
                ans[top][j] = num; num += 1
            top += 1
            for i in range(top, bottom + 1):
                ans[i][right] = num; num += 1
            right -= 1
            if top <= bottom:
                for j in range(right, left - 1, -1):
                    ans[bottom][j] = num; num += 1
                bottom -= 1
            if left <= right:
                for i in range(bottom, top - 1, -1):
                    ans[i][left] = num; num += 1
                left += 1
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 7, 9, 12, 16, 20],
      lineMap: {
        entry: 3,
        init: 5,
        top: 7,
        right: 9,
        bottom: 12,
        left: 16,
        return: 20,
      },
      code: `class Solution {
public:
    vector<vector<int>> generateMatrix(int n) {
        vector<vector<int>> ans(n, vector<int>(n, 0));
        int top = 0, bottom = n - 1, left = 0, right = n - 1, num = 1;
        while (top <= bottom && left <= right) {
            for (int j = left; j <= right; ++j) ans[top][j] = num++;
            ++top;
            for (int i = top; i <= bottom; ++i) ans[i][right] = num++;
            --right;
            if (top <= bottom) {
                for (int j = right; j >= left; --j) ans[bottom][j] = num++;
                --bottom;
            }
            if (left <= right) {
                for (int i = bottom; i >= top; --i) ans[i][left] = num++;
                ++left;
            }
        }
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 6, 8, 11, 15, 19],
      lineMap: {
        entry: 2,
        init: 4,
        top: 6,
        right: 8,
        bottom: 11,
        left: 15,
        return: 19,
      },
      code: `class Solution {
    public int[][] generateMatrix(int n) {
        int[][] ans = new int[n][n];
        int top = 0, bottom = n - 1, left = 0, right = n - 1, num = 1;
        while (top <= bottom && left <= right) {
            for (int j = left; j <= right; j++) ans[top][j] = num++;
            top++;
            for (int i = top; i <= bottom; i++) ans[i][right] = num++;
            right--;
            if (top <= bottom) {
                for (int j = right; j >= left; j--) ans[bottom][j] = num++;
                bottom--;
            }
            if (left <= right) {
                for (int i = bottom; i >= top; i--) ans[i][left] = num++;
                left++;
            }
        }
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const raw = (inputs.n ?? '').trim();
    if (!/^\d+$/.test(raw)) return makeInvalidFrame('请输入 $1 \\sim 5$ 的整数 $n$。');
    const n = Number(raw);
    if (n < 1 || n > 5) return makeInvalidFrame('请输入 $1 \\sim 5$ 的整数 $n$。');

    const ans: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
    const steps: V2TraceFrame[] = [];

    const buildRows = (activeCells: [number, number][], done = false): BitStripRow[] => {
      const activeSet = new Set(activeCells.map(([r, c]) => `${r},${c}`));
      return ans.map((row, r) => {
        const hl: number[] = [];
        const bits = row
          .map((v, c) => {
            if (activeSet.has(`${r},${c}`) || (done && v > 0)) hl.push(c);
            return v === 0 ? '.' : v <= 9 ? String(v) : String.fromCharCode(55 + v);
          })
          .join('');
        return {
          label: `行 ${r}`,
          bits,
          highlightIndices: hl,
          tone: done ? 'emerald' : 'sky',
          note: `[${row.join(', ')}]`,
        };
      });
    };

    const buildCards = (
      top: number,
      bottom: number,
      left: number,
      right: number,
      num: number,
      dir: string,
      done = false
    ): StateMetricCard[] => [
      { label: '上下边界', value: `[${top}, ${bottom}]`, sub: 'top .. bottom', tone: done ? 'emerald' : 'sky' },
      { label: '左右边界', value: `[${left}, ${right}]`, sub: 'left .. right', tone: done ? 'emerald' : 'sky' },
      { label: '当前计数 / 方向', value: `${Math.min(num, n * n)} / ${n * n}`, sub: dir, tone: done ? 'emerald' : 'neutral' },
    ];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n = ${n}`,
        caption: `读入矩阵阶数 $n = ${n}$，目标按顺时针螺旋填入 $1 \\sim ${n * n}$。`,
        vars: [{ name: 'n', value: String(n), changed: true, tone: 'sky' }],
      },
      visual: gridVisual({
        equationLabel: '目标规模',
        equationTex: `n = ${n}, \\quad \\text{共 } ${n * n} \\text{ 格}, \\quad \\lceil n/2 \\rceil = ${Math.ceil(n / 2)} \\text{ 圈}`,
        bitRows: buildRows([]),
        cards: buildCards(0, n - 1, 0, n - 1, 1, '准备入场'),
      }),
      badges: [{ label: 'n', value: String(n), tone: 'sky' }],
    });

    let top = 0;
    let bottom = n - 1;
    let left = 0;
    let right = n - 1;
    let num = 1;

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化边界',
        lineKey: 'init',
        inlay: `top=0, bottom=${bottom}, left=0, right=${right}`,
        caption: `创建 $${n} \\times ${n}$ 零矩阵，初始化四条边界 $[\\text{top}, \\text{bottom}] = [0, ${bottom}]$、$[\\text{left}, \\text{right}] = [0, ${right}]$ 与计数 $\\text{num} = 1$。`,
        vars: [
          { name: 'top..bottom', value: `0..${bottom}`, changed: true, tone: 'sky' },
          { name: 'left..right', value: `0..${right}`, changed: true, tone: 'sky' },
          { name: 'num', value: '1', changed: true },
        ],
      },
      visual: gridVisual({
        equationLabel: '四边界初始化',
        equationTex: `\\text{top}=0,\\; \\text{bottom}=${bottom},\\; \\text{left}=0,\\; \\text{right}=${right},\\; \\text{num}=1`,
        bitRows: buildRows([]),
        cards: buildCards(top, bottom, left, right, num, '等待首圈'),
      }),
      badges: [
        { label: 'num', value: '1', tone: 'sky' },
        { label: '已填', value: `0/${n * n}`, tone: 'neutral' },
      ],
    });

    let layer = 1;
    while (top <= bottom && left <= right) {
      // 1. Top row: left -> right
      const topCells: [number, number][] = [];
      const topChips: LinearChipItem[] = [];
      for (let j = left; j <= right; j++) {
        ans[top][j] = num;
        topCells.push([top, j]);
        topChips.push({ value: String(num), sub: `(${top},${j})`, tone: 'sky', pointer: j === right ? '→' : undefined });
        num++;
      }
      const prevTop = top;
      top++;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `第 ${layer} 圈 · 上行`,
          lineKey: 'top',
          inlay: `row ${prevTop}: ${topCells.map(([r, c]) => ans[r][c]).join('→')}, top=${top}`,
          caption: `第 $${layer}$ 圈上行：沿第 $${prevTop}$ 行从左到右填入 $${topChips.map((x) => x.value).join(', ')}$，随后收缩上界 $\\text{top} \\leftarrow ${top}$。`,
          vars: [
            { name: 'top', value: String(top), changed: true, tone: 'sky' },
            { name: 'bottom', value: String(bottom) },
            { name: 'left..right', value: `${left}..${right}` },
            { name: 'num', value: String(num), changed: true },
          ],
        },
        visual: gridVisual({
          equationLabel: `第 ${layer} 圈 · 上行左→右`,
          equationTex: `r=${prevTop},\\; c \\in [${left},${right}] \\implies \\text{top} \\leftarrow ${top}`,
          bitRows: buildRows(topCells),
          sequence: topChips,
          cards: buildCards(top, bottom, left, right, num - 1, '上行完成 → top++'),
        }),
        badges: [
          { label: '圈次', value: String(layer), tone: 'sky' },
          { label: '已填', value: `${num - 1}/${n * n}`, tone: 'emerald' },
        ],
      });

      // 2. Right col: top -> bottom
      if (top <= bottom) {
        const rightCells: [number, number][] = [];
        const rightChips: LinearChipItem[] = [];
        for (let i = top; i <= bottom; i++) {
          ans[i][right] = num;
          rightCells.push([i, right]);
          rightChips.push({ value: String(num), sub: `(${i},${right})`, tone: 'sky', pointer: i === bottom ? '↓' : undefined });
          num++;
        }
        const prevRight = right;
        right--;
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `第 ${layer} 圈 · 右列`,
            lineKey: 'right',
            inlay: `col ${prevRight}: ${rightCells.map(([r, c]) => ans[r][c]).join('↓')}, right=${right}`,
            caption: `第 $${layer}$ 圈右列：沿第 $${prevRight}$ 列从上到下填入 $${rightChips.map((x) => x.value).join(', ')}$，随后收缩右界 $\\text{right} \\leftarrow ${right}$。`,
            vars: [
              { name: 'top..bottom', value: `${top}..${bottom}` },
              { name: 'left', value: String(left) },
              { name: 'right', value: String(right), changed: true, tone: 'sky' },
              { name: 'num', value: String(num), changed: true },
            ],
          },
          visual: gridVisual({
            equationLabel: `第 ${layer} 圈 · 右列上→下`,
            equationTex: `c=${prevRight},\\; r \\in [${top},${bottom}] \\implies \\text{right} \\leftarrow ${right}`,
            bitRows: buildRows(rightCells),
            sequence: rightChips,
            cards: buildCards(top, bottom, left, right, num - 1, '右列完成 → right--'),
          }),
          badges: [
            { label: '圈次', value: String(layer), tone: 'sky' },
            { label: '已填', value: `${num - 1}/${n * n}`, tone: 'emerald' },
          ],
        });
      } else {
        right--;
      }

      // 3. Bottom row: right -> left
      if (top <= bottom && left <= right) {
        const botCells: [number, number][] = [];
        const botChips: LinearChipItem[] = [];
        for (let j = right; j >= left; j--) {
          ans[bottom][j] = num;
          botCells.push([bottom, j]);
          botChips.push({ value: String(num), sub: `(${bottom},${j})`, tone: 'sky', pointer: j === left ? '←' : undefined });
          num++;
        }
        const prevBottom = bottom;
        bottom--;
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `第 ${layer} 圈 · 下行`,
            lineKey: 'bottom',
            inlay: `row ${prevBottom}: ${botCells.map(([r, c]) => ans[r][c]).join('←')}, bottom=${bottom}`,
            caption: `第 $${layer}$ 圈下行：沿第 $${prevBottom}$ 行从右到左填入 $${botChips.map((x) => x.value).join(', ')}$，随后收缩下界 $\\text{bottom} \\leftarrow ${bottom}$。`,
            vars: [
              { name: 'top', value: String(top) },
              { name: 'bottom', value: String(bottom), changed: true, tone: 'sky' },
              { name: 'left..right', value: `${left}..${right}` },
              { name: 'num', value: String(num), changed: true },
            ],
          },
          visual: gridVisual({
            equationLabel: `第 ${layer} 圈 · 下行右→左`,
            equationTex: `r=${prevBottom},\\; c \\in [${right},${left}] \\implies \\text{bottom} \\leftarrow ${bottom}`,
            bitRows: buildRows(botCells),
            sequence: botChips,
            cards: buildCards(top, bottom, left, right, num - 1, '下行完成 → bottom--'),
          }),
          badges: [
            { label: '圈次', value: String(layer), tone: 'sky' },
            { label: '已填', value: `${num - 1}/${n * n}`, tone: 'emerald' },
          ],
        });
      }

      // 4. Left col: bottom -> top
      if (left <= right && top <= bottom) {
        const leftCells: [number, number][] = [];
        const leftChips: LinearChipItem[] = [];
        for (let i = bottom; i >= top; i--) {
          ans[i][left] = num;
          leftCells.push([i, left]);
          leftChips.push({ value: String(num), sub: `(${i},${left})`, tone: 'sky', pointer: i === top ? '↑' : undefined });
          num++;
        }
        const prevLeft = left;
        left++;
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `第 ${layer} 圈 · 左列`,
            lineKey: 'left',
            inlay: `col ${prevLeft}: ${leftCells.map(([r, c]) => ans[r][c]).join('↑')}, left=${left}`,
            caption: `第 $${layer}$ 圈左列：沿第 $${prevLeft}$ 列从下到上填入 $${leftChips.map((x) => x.value).join(', ')}$，随后收缩左界 $\\text{left} \\leftarrow ${left}$。`,
            vars: [
              { name: 'top..bottom', value: `${top}..${bottom}` },
              { name: 'left', value: String(left), changed: true, tone: 'sky' },
              { name: 'right', value: String(right) },
              { name: 'num', value: String(num), changed: true },
            ],
          },
          visual: gridVisual({
            equationLabel: `第 ${layer} 圈 · 左列下→上`,
            equationTex: `c=${prevLeft},\\; r \\in [${bottom},${top}] \\implies \\text{left} \\leftarrow ${left}`,
            bitRows: buildRows(leftCells),
            sequence: leftChips,
            cards: buildCards(top, bottom, left, right, num - 1, '左列完成 → left++'),
          }),
          badges: [
            { label: '圈次', value: String(layer), tone: 'sky' },
            { label: '已填', value: `${num - 1}/${n * n}`, tone: 'emerald' },
          ],
        });
      }
      layer++;
    }

    const ret = fmtMatrix(ans);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回矩阵',
        lineKey: 'return',
        inlay: `return ${ret}`,
        caption: `四条边界交错收缩完毕，$1 \\sim ${n * n}$ 已全部按顺时针螺旋填满，返回结果矩阵。`,
        returnValue: ret,
        vars: [{ name: 'ans', value: ret, changed: true, tone: 'emerald' }],
      },
      visual: gridVisual({
        equationLabel: '填充完成',
        equationTex: `\\text{return } ${ret}`,
        bitRows: buildRows([], true),
        cards: buildCards(top, bottom, left, right, n * n, '全部填满', true),
        isReturn: true,
      }),
      badges: [{ label: '已填', value: `${n * n}/${n * n}`, tone: 'emerald' }],
    });

    return steps;
  },
};

// ============================================================================
// #1267 统计参与通信的服务器
// ============================================================================

export const spec1267: V2ProblemSpec = {
  id: 1267,
  archetype: '二维行列频次统计',
  triggerCue:
    '看到「网格中只要同行或同列存在另一台服务器即可通信、求可通信总数」，优先想到**两遍扫描 + 行列计数数组**，无需建图或并查集。',
  summary:
    '第一遍遍历统计每行 `rows[i]` 与每列 `cols[j]` 的服务器数量；第二遍遍历每台服务器，只要 `rows[i] >= 2` 或 `cols[j] >= 2` 即计入答案。',
  timeTex: 'O(mn)',
  spaceTex: 'O(m + n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '为每台服务器扫整行整列，或建图跑并查集为什么多余？',
      lead: '对每台服务器分别扫所在行与列需 $O(mn(m+n))$；若连边跑 DFS/并查集，虽然也能做，但引入了题目根本不需要的传递连通性。',
      bullets: [
        '题目只问「每台服务器有没有同行或同列的同伴」，不问它们如何分组连通。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '可通信条件完全由两个全局统计量决定',
      lead: '服务器 $(i, j)$ 自身对第 $i$ 行和第 $j$ 列各贡献了 $1$ 台计数。同行存在别的服务器等价于 `rows[i] >= 2`，同列存在别的服务器等价于 `cols[j] >= 2`。',
      bullets: [
        '只要预先数清每行每列的服务器台数，每台机器的可通信性就能在 $O(1)$ 内判定。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '两遍线性扫描：先累行列频次，再判 $\\ge 2$',
      lead: '第一遍遇 `grid[i][j] == 1` 就令 `rows[i]++` 且 `cols[j]++`；第二遍统计满足 `grid[i][j] == 1 && (rows[i] >= 2 || cols[j] >= 2)` 的格子数。',
      formula:
        '\\text{ans} = \\sum_{\\text{grid}[i][j] = 1} \\mathbb{I}\\bigl(\\text{rows}[i] \\ge 2 \\lor \\text{cols}[j] \\ge 2\\bigr)',
      formulaCaption:
        '等价于「总服务器数减去孤立服务器数（行计数与列计数均为 $1$）」。',
      bullets: [
        '两遍扫描时间严格 $O(mn)$，仅需长度 $m$ 和 $n$ 的两个计数数组，空间 $O(m+n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '判定条件错写成 `> 0` 或 `>= 1`',
      detail:
        '服务器自身已被计入 `rows[i]` 和 `cols[j]`，只有计数 $\\ge 2$ 才说明同行或同列还有**另一台**服务器。',
    },
    {
      label: '第二遍忘记检查 `grid[i][j] == 1`',
      detail:
        '空格子 `0` 所在的行或列也可能有 $\\ge 2$ 台服务器，必须先确认当前格本身是服务器再累加。',
    },
    {
      label: '试图把 `rows` 与 `cols` 相加去重',
      detail:
        '直接累加所有 $\\ge 2$ 的行和列计数会把同时满足同行与同列通信的服务器算重两次，第二遍按格子逐台计数最简洁无重。',
    },
  ],
  statement: {
    description: [
      '给定一个 $m \\times n$ 的二进制矩阵 `grid`，其中 `1` 表示该单元格有服务器，`0` 表示没有。',
      '如果两台服务器位于**同一行**或者**同一列**，它们之间就可以通信。请返回能够与**至少一台其他服务器**通信的服务器总数。',
    ],
    examples: [
      { input: 'grid = [[1,0],[0,1]]', output: '0', explanation: '两台服务器不同行也不同列，无法通信。' },
      { input: 'grid = [[1,0],[1,1]]', output: '3', explanation: '三台服务器呈 L 形分布，每台都至少有一台同行或同列同伴。' },
    ],
    constraints: ['$1 \\le m, n \\le 250$', '`grid[i][j]` 为 `0` 或 `1`'],
  },
  engine: 'grid-2d',
  inputFields: [
    { key: 'grid', label: 'grid', widthClass: 'w-64', placeholder: '1,0; 1,1', maxLength: 60 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 孤立对角', inputs: { grid: '1,0; 0,1' }, expectedReturn: '0' },
    { id: 'ex2', label: '示例 2 · L形全连', inputs: { grid: '1,0; 1,1' }, expectedReturn: '3' },
    { id: 'ex3', label: '示例 3 · 4×4混合', inputs: { grid: '1,1,0,0; 0,0,1,0; 0,0,1,0; 0,0,0,1' }, expectedReturn: '4' },
  ],
  invalidMessage: '请输入以分号分隔行的 0/1 网格（1..6 行、1..6 列，如 1,0; 1,1）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 8, 15, 20],
      lineMap: {
        entry: 1,
        init: 3,
        countRow: 8,
        check: 15,
        return: 20,
      },
      code: `func countServers(grid [][]int) int {
    m, n := len(grid), len(grid[0])
    rows, cols := make([]int, m), make([]int, n)
    for i := 0; i < m; i++ {
        for j := 0; j < n; j++ {
            if grid[i][j] == 1 {
                rows[i]++
                cols[j]++
            }
        }
    }
    ans := 0
    for i := 0; i < m; i++ {
        for j := 0; j < n; j++ {
            if grid[i][j] == 1 && (rows[i] >= 2 || cols[j] >= 2) {
                ans++
            }
        }
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 8, 13, 14],
      lineMap: {
        entry: 2,
        init: 4,
        countRow: 8,
        check: 13,
        return: 14,
      },
      code: `class Solution:
    def countServers(self, grid: List[List[int]]) -> int:
        m, n = len(grid), len(grid[0])
        rows, cols = [0] * m, [0] * n
        for i in range(m):
            for j in range(n):
                if grid[i][j] == 1:
                    rows[i] += 1; cols[j] += 1
        ans = 0
        for i in range(m):
            for j in range(n):
                if grid[i][j] == 1 and (rows[i] >= 2 or cols[j] >= 2):
                    ans += 1
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 8, 13, 14],
      lineMap: {
        entry: 3,
        init: 5,
        countRow: 8,
        check: 13,
        return: 14,
      },
      code: `class Solution {
public:
    int countServers(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size();
        vector<int> rows(m, 0), cols(n, 0);
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j] == 1) { ++rows[i]; ++cols[j]; }
        int ans = 0;
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j] == 1 && (rows[i] >= 2 || cols[j] >= 2))
                    ++ans;
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 7, 12, 13],
      lineMap: {
        entry: 2,
        init: 4,
        countRow: 7,
        check: 12,
        return: 13,
      },
      code: `class Solution {
    public int countServers(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        int[] rows = new int[m], cols = new int[n];
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                if (grid[i][j] == 1) { rows[i]++; cols[j]++; }
        int ans = 0;
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                if (grid[i][j] == 1 && (rows[i] >= 2 || cols[j] >= 2))
                    ans++;
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const grid = parseIntGrid(inputs.grid ?? '', { maxRows: 5, maxCols: 5, minVal: 0, maxVal: 1 });
    if (!grid) return makeInvalidFrame('请输入合法的 0/1 矩阵（每行逗号分隔、行间分号分隔，至多 $5 \\times 5$）。');

    const m = grid.length;
    const n = grid[0].length;
    const rows = Array(m).fill(0);
    const cols = Array(n).fill(0);
    const steps: V2TraceFrame[] = [];

    const makeBitRows = (
      activeRow: number | null,
      activeCol: number | null,
      tone: 'sky' | 'emerald' | 'pink' = 'sky',
      communicativeSet?: Set<string>
    ): BitStripRow[] =>
      grid.map((row, r) => {
        const hl: number[] = [];
        for (let c = 0; c < n; c++) {
          if (communicativeSet) {
            if (communicativeSet.has(`${r},${c}`)) hl.push(c);
          } else if (activeRow === r && (activeCol === null ? row[c] === 1 : activeCol === c)) {
            hl.push(c);
          }
        }
        return {
          label: `行 ${r}`,
          bits: row.join(''),
          highlightIndices: hl,
          tone: communicativeSet ? 'emerald' : tone,
          note: `rows[${r}]=${rows[r]}`,
        };
      });

    const makeColSeq = (activeCol: number | null): LinearChipItem[] =>
      cols.map((cnt, j) => ({
        value: String(cnt),
        sub: `cols[${j}]`,
        tone: cnt >= 2 ? 'emerald' : activeCol === j ? 'sky' : 'neutral',
        pointer: activeCol === j ? `c=${j}` : undefined,
      }));

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `m = ${m}, n = ${n}`,
        caption: `读入 $${m} \\times ${n}$ 服务器网格（$1$ 为服务器，$0$ 为空位），准备分两遍完成行列计数与通信判定。`,
        vars: [
          { name: 'm', value: String(m), changed: true },
          { name: 'n', value: String(n), changed: true },
        ],
      },
      visual: gridVisual({
        equationLabel: '网格输入',
        equationTex: `m = ${m},\\; n = ${n}`,
        bitRows: makeBitRows(null, null),
        sequence: makeColSeq(null),
      }),
      badges: [{ label: '尺寸', value: `${m}×${n}`, tone: 'sky' }],
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化计数数组',
        lineKey: 'init',
        inlay: `rows=[${rows.join(',')}], cols=[${cols.join(',')}]`,
        caption: `分配长度为 $${m}$ 的行计数数组 \`rows\` 与长度为 $${n}$ 的列计数数组 \`cols\`，初始全为 $0$。`,
        vars: [
          { name: 'rows', value: `[${rows.join(',')}]`, changed: true, tone: 'sky' },
          { name: 'cols', value: `[${cols.join(',')}]`, changed: true, tone: 'sky' },
        ],
      },
      visual: gridVisual({
        equationLabel: '阶段 1 · 准备行列计数',
        equationTex: `\\text{rows} = [${rows.join(',')}], \\quad \\text{cols} = [${cols.join(',')}]`,
        bitRows: makeBitRows(null, null),
        sequence: makeColSeq(null),
        cards: [
          { label: 'rows[]', value: `[${rows.join(', ')}]`, tone: 'sky' },
          { label: 'cols[]', value: `[${cols.join(', ')}]`, tone: 'sky' },
          { label: 'ans', value: '0', tone: 'neutral' },
        ],
      }),
    });

    // Phase 1: row-by-row counting
    for (let i = 0; i < m; i++) {
      let rowFound = 0;
      for (let j = 0; j < n; j++) {
        if (grid[i][j] === 1) {
          rows[i]++;
          cols[j]++;
          rowFound++;
        }
      }
      steps.push({
        debug: {
          stage: 'PHASE1',
          stageLabel: `统计第 ${i} 行`,
          lineKey: 'countRow',
          inlay: `rows[${i}] = ${rows[i]}, cols = [${cols.join(',')}]`,
          caption: `扫描第 $${i}$ 行，发现 $${rowFound}$ 台服务器：更新 $\\text{rows}[${i}] = ${rows[i]}$，同步累加对应列计数。`,
          vars: [
            { name: 'i', value: String(i), changed: true, tone: 'sky' },
            { name: 'rows', value: `[${rows.join(',')}]`, changed: rowFound > 0, tone: 'sky' },
            { name: 'cols', value: `[${cols.join(',')}]`, changed: rowFound > 0, tone: 'sky' },
          ],
        },
        visual: gridVisual({
          equationLabel: '阶段 1 · 行列统计',
          equationTex: `\\text{row } ${i}:\\; \\text{rows}[${i}] = ${rows[i]}, \\quad \\text{cols} = [${cols.join(',')}]`,
          bitRows: makeBitRows(i, null, 'sky'),
          sequence: makeColSeq(null),
          cards: [
            { label: `第 ${i} 行发现`, value: `${rowFound} 台`, tone: rowFound > 0 ? 'sky' : 'neutral' },
            { label: 'rows[]', value: `[${rows.join(', ')}]`, tone: 'sky' },
            { label: 'cols[]', value: `[${cols.join(', ')}]`, tone: 'sky' },
          ],
        }),
        badges: [{ label: '阶段', value: '1/2 行列统计', tone: 'sky' }],
      });
    }

    // Phase 2: evaluate every server cell
    let ans = 0;
    const commSet = new Set<string>();
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        if (grid[i][j] !== 1) continue;
        const ok = rows[i] >= 2 || cols[j] >= 2;
        if (ok) {
          ans++;
          commSet.add(`${i},${j}`);
        }
        steps.push({
          debug: {
            stage: 'PHASE2',
            stageLabel: ok ? '可通信 ✓' : '孤立 ✗',
            lineKey: 'check',
            inlay: `(${i},${j}): rows=${rows[i]}, cols=${cols[j]} → ${ok ? 'ans=' + ans : '跳过'}`,
            caption: ok
              ? `检查服务器 $(${i}, ${j})$：$\\text{rows}[${i}] = ${rows[i]}$、$\\text{cols}[${j}] = ${cols[j]}$，至少一项 $\\ge 2$，可通信，\`ans\` 增至 $${ans}$。`
              : `检查服务器 $(${i}, ${j})$：$\\text{rows}[${i}] = 1$ 且 $\\text{cols}[${j}] = 1$，同行同列均无同伴，属于孤立服务器。`,
            vars: [
              { name: '(i, j)', value: `(${i}, ${j})`, changed: true, tone: ok ? 'emerald' : 'pink' },
              { name: `rows[${i}]`, value: String(rows[i]) },
              { name: `cols[${j}]`, value: String(cols[j]) },
              { name: 'ans', value: String(ans), changed: ok, tone: ok ? 'emerald' : 'neutral' },
            ],
          },
          visual: gridVisual({
            equationLabel: '阶段 2 · 通信判定',
            equationTex: `(${i},${j}):\\; \\text{rows}[${i}]=${rows[i]},\\; \\text{cols}[${j}]=${cols[j]} \\implies ${ok ? '\\text{可通信 (+1)}' : '\\text{孤立 (+0)}'}`,
            bitRows: makeBitRows(i, j, ok ? 'emerald' : 'pink'),
            sequence: makeColSeq(j),
            cards: [
              { label: '当前服务器', value: `(${i}, ${j})`, sub: ok ? '有同行/同列同伴' : '行列均仅自身', tone: ok ? 'emerald' : 'pink' },
              { label: 'rows[i] / cols[j]', value: `${rows[i]} / ${cols[j]}`, tone: ok ? 'emerald' : 'pink' },
              { label: '可通信 ans', value: String(ans), tone: 'emerald' },
            ],
          }),
          badges: [
            { label: '阶段', value: '2/2 判定', tone: 'sky' },
            { label: 'ans', value: String(ans), tone: 'emerald' },
          ],
        });
      }
    }

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `两遍扫描结束，共有 $${ans}$ 台服务器能够与至少一台其他服务器通信。`,
        returnValue: String(ans),
        vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
      },
      visual: gridVisual({
        equationLabel: '最终结果',
        equationTex: `\\text{return } ${ans}`,
        bitRows: makeBitRows(null, null, 'emerald', commSet),
        sequence: makeColSeq(null),
        cards: [
          { label: 'rows[]', value: `[${rows.join(', ')}]`, tone: 'neutral' },
          { label: 'cols[]', value: `[${cols.join(', ')}]`, tone: 'neutral' },
          { label: '可通信总数', value: String(ans), tone: 'emerald' },
        ],
        isReturn: true,
      }),
      badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }],
    });

    return steps;
  },
};

// ============================================================================
// #1992 找到所有的农场组
// ============================================================================

export const spec1992: V2ProblemSpec = {
  id: 1992,
  archetype: '二维矩形左上角扩展',
  triggerCue:
    '看到「二维矩阵中所有 $1$ 连通块均为互不相邻的矩形、求每块左上与右下坐标」，优先想到**左上角唯一判定 + 沿边直线扩展**，$O(1)$ 额外空间出解。',
  summary:
    '扫描矩阵定位上方与左方均非农场的 `1`（即矩形左上角），再沿左边界向下走到底、沿上边界向右走到头，直接得到右下角 `[i, j, r2, c2]`。',
  timeTex: 'O(mn)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '套用通用 DFS/BFS 洪泛求包围盒会付出什么代价？',
      lead: '把每个农场组当普通岛屿做洪泛并维护最小/最大行列坐标固然可行，但需要 $O(mn)$ 的 `visited` 矩阵与显式栈，且未利用「组皆为矩形」的强保证。',
      bullets: [
        '在 $300 \\times 300$ 全 $1$ 网格上，递归 DFS 深度可达 $9 \\times 10^4$，容易触发栈溢出。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '互不相邻的矩形由左上角唯一确定',
      lead: '格 $(i, j)$ 是某农场组左上角，当且仅当 `land[i][j] == 1` 且上方 $(i-1, j)$ 与左方 $(i, j-1)$ 均非农场（越界视同非农场）。',
      bullets: [
        '矩形内既不会出现凹陷也不会与另一组贴边，因此不会误判非左上角，也不会漏判任何组。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '沿两条边直线扩出右下角，无需 `visited` 与修改原表',
      lead: '锁定左上角 $(i, j)$ 后，固定第 $j$ 列向下扩至最后一个 $1$ 得 $r_2$，再固定第 $i$ 行向右扩至最后一个 $1$ 得 $c_2$，直接记录 `[i, j, r2, c2]`。',
      formula:
        '\\text{isTopLeft}(i,j) \\iff \\text{land}[i][j]=1 \\land (i=0 \\lor \\text{land}[i-1][j]=0) \\land (j=0 \\lor \\text{land}[i][j-1]=0)',
      formulaCaption:
        '所有组的「高 + 宽」之和不超过 $O(mn)$，不修改原矩阵且额外空间严格 $O(1)$。',
      bullets: [
        '若矩阵全为森林 `0`，循环不触发任何扩展，直接返回空数组 `[]`。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '漏掉边界越界保护',
      detail:
        '第 $0$ 行没有上方格、第 $0$ 列没有左方格，必须写成 `i == 0 || land[i-1][j] == 0` 与 `j == 0 || land[i][j-1] == 0`。',
    },
    {
      label: '向右扩展时错用 `r2` 行而非 `i` 行（或写错下标）',
      detail:
        '沿左边界向下查 `land[r2+1][j]`，沿上边界向右查 `land[i][c2+1]`，循环条件都要严格判断 `r2 + 1 < m` 与 `c2 + 1 < n`。',
    },
    {
      label: '全 $0$ 网格返回值格式',
      detail:
        '没有任何农场组时应返回空列表 `[]`，而不是包含空元素的 `[[]]`。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $0$ 开始、大小为 $m \\times n$ 的二进制矩阵 `land`，其中 `0` 表示森林，`1` 表示农场。',
      '所有农场土地都以**互不相邻的矩形农场组**存在。请返回所有农场组的左上角与右下角坐标 `[r1, c1, r2, c2]`（顺序任意）。',
    ],
    examples: [
      { input: 'land = [[1,0,0],[0,1,1],[0,1,1]]', output: '[[0,0,0,0],[1,1,2,2]]', explanation: '左上单格 `[0,0,0,0]` 与右下 $2 \\times 2$ 矩形 `[1,1,2,2]`。' },
      { input: 'land = [[1,1],[1,1]]', output: '[[0,0,1,1]]', explanation: '整张网格构成一个农场组。' },
    ],
    constraints: ['$1 \\le m, n \\le 300$', '`land[i][j]` 为 `0` 或 `1`', '所有农场组均为矩形且四方向互不相邻'],
  },
  engine: 'grid-2d',
  inputFields: [
    { key: 'land', label: 'land', widthClass: 'w-64', placeholder: '1,0,0; 0,1,1; 0,1,1', maxLength: 60 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 双农场组', inputs: { land: '1,0,0; 0,1,1; 0,1,1' }, expectedReturn: '[[0,0,0,0],[1,1,2,2]]' },
    { id: 'ex2', label: '示例 2 · 全农场', inputs: { land: '1,1; 1,1' }, expectedReturn: '[[0,0,1,1]]' },
    { id: 'ex3', label: '示例 3 · 全森林', inputs: { land: '0' }, expectedReturn: '[]' },
  ],
  invalidMessage: '请输入以分号分隔行的 0/1 矩阵（至多 5×5，如 1,0,0; 0,1,1; 0,1,1）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 7, 10, 15, 19],
      lineMap: {
        entry: 1,
        init: 3,
        corner: 7,
        expand: 10,
        record: 15,
        return: 19,
      },
      code: `func findFarmland(land [][]int) [][]int {
    m, n := len(land), len(land[0])
    ans := [][]int{}
    for i := 0; i < m; i++ {
        for j := 0; j < n; j++ {
            up, left := i == 0 || land[i-1][j] == 0, j == 0 || land[i][j-1] == 0
            if land[i][j] == 1 && up && left {
                r2, c2 := i, j
                for r2+1 < m && land[r2+1][j] == 1 {
                    r2++
                }
                for c2+1 < n && land[i][c2+1] == 1 {
                    c2++
                }
                ans = append(ans, []int{i, j, r2, c2})
            }
        }
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 7, 10, 13, 14],
      lineMap: {
        entry: 2,
        init: 4,
        corner: 7,
        expand: 10,
        record: 13,
        return: 14,
      },
      code: `class Solution:
    def findFarmland(self, land: List[List[int]]) -> List[List[int]]:
        m, n = len(land), len(land[0])
        ans = []
        for i in range(m):
            for j in range(n):
                if land[i][j] == 1 and (i == 0 or land[i-1][j] == 0) and (j == 0 or land[i][j-1] == 0):
                    r2, c2 = i, j
                    while r2 + 1 < m and land[r2 + 1][j] == 1:
                        r2 += 1
                    while c2 + 1 < n and land[i][c2 + 1] == 1:
                        c2 += 1
                    ans.append([i, j, r2, c2])
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 8, 10, 12, 16],
      lineMap: {
        entry: 3,
        init: 5,
        corner: 8,
        expand: 10,
        record: 12,
        return: 16,
      },
      code: `class Solution {
public:
    vector<vector<int>> findFarmland(vector<vector<int>>& land) {
        int m = land.size(), n = land[0].size();
        vector<vector<int>> ans;
        for (int i = 0; i < m; ++i) {
            for (int j = 0; j < n; ++j) {
                if (land[i][j] == 1 && (i == 0 || land[i-1][j] == 0) && (j == 0 || land[i][j-1] == 0)) {
                    int r2 = i, c2 = j;
                    while (r2 + 1 < m && land[r2 + 1][j] == 1) ++r2;
                    while (c2 + 1 < n && land[i][c2 + 1] == 1) ++c2;
                    ans.push_back({i, j, r2, c2});
                }
            }
        }
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 7, 9, 11, 15],
      lineMap: {
        entry: 2,
        init: 4,
        corner: 7,
        expand: 9,
        record: 11,
        return: 15,
      },
      code: `class Solution {
    public int[][] findFarmland(int[][] land) {
        int m = land.length, n = land[0].length;
        List<int[]> ans = new ArrayList<>();
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (land[i][j] == 1 && (i == 0 || land[i-1][j] == 0) && (j == 0 || land[i][j-1] == 0)) {
                    int r2 = i, c2 = j;
                    while (r2 + 1 < m && land[r2 + 1][j] == 1) r2++;
                    while (c2 + 1 < n && land[i][c2 + 1] == 1) c2++;
                    ans.add(new int[]{i, j, r2, c2});
                }
            }
        }
        return ans.toArray(new int[0][]);
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const land = parseIntGrid(inputs.land ?? '', { maxRows: 5, maxCols: 5, minVal: 0, maxVal: 1 });
    if (!land) return makeInvalidFrame('请输入合法的 0/1 土地网格（至多 $5 \\times 5$）。');

    const m = land.length;
    const n = land[0].length;
    const ans: [number, number, number, number][] = [];
    const steps: V2TraceFrame[] = [];

    const makeRows = (
      box: [number, number, number, number] | null,
      tone: 'sky' | 'emerald' = 'sky',
      allBoxes: [number, number, number, number][] = []
    ): BitStripRow[] =>
      land.map((row, r) => {
        const hl: number[] = [];
        for (let c = 0; c < n; c++) {
          const inActive = box && r >= box[0] && r <= box[2] && c >= box[1] && c <= box[3];
          const inAll = allBoxes.some(([r1, c1, r2, c2]) => r >= r1 && r <= r2 && c >= c1 && c <= c2);
          if (inActive || inAll) hl.push(c);
        }
        return {
          label: `行 ${r}`,
          bits: row.join(''),
          highlightIndices: hl,
          tone: allBoxes.length > 0 && !box ? 'emerald' : tone,
        };
      });

    const makeSeq = (): LinearChipItem[] =>
      ans.map((b, idx) => ({
        value: `#${idx + 1}`,
        sub: `[${b.join(',')}]`,
        tone: 'emerald',
      }));

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `m = ${m}, n = ${n}`,
        caption: `读入 $${m} \\times ${n}$ 土地矩阵，准备定位每个矩形农场组的左上角并直线扩展边界。`,
        vars: [
          { name: 'm', value: String(m), changed: true },
          { name: 'n', value: String(n), changed: true },
        ],
      },
      visual: gridVisual({
        equationLabel: '土地网格',
        equationTex: `m = ${m},\\; n = ${n}`,
        bitRows: makeRows(null),
      }),
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化结果集',
        lineKey: 'init',
        inlay: 'ans = []',
        caption: '初始化空列表 `ans`，按行主序扫描寻找「上邻与左邻均非农场」的左上角起点。',
        vars: [{ name: 'ans', value: '[]', changed: true, tone: 'sky' }],
      },
      visual: gridVisual({
        equationLabel: '左上角判定准则',
        equationTex: '\\text{land}[i][j]=1 \\land \\text{up}=0 \\land \\text{left}=0',
        bitRows: makeRows(null),
        cards: [{ label: '已发现农场组', value: '0', tone: 'sky' }],
      }),
    });

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        const up = i === 0 || land[i - 1][j] === 0;
        const left = j === 0 || land[i][j - 1] === 0;
        if (land[i][j] === 1 && up && left) {
          steps.push({
            debug: {
              stage: 'ITER',
              stageLabel: '发现左上角',
              lineKey: 'corner',
              inlay: `左上角 (${i}, ${j})`,
              caption: `位置 $(${i}, ${j})$ 为农场且上方、左方均非农场，确认它是第 $${ans.length + 1}$ 个农场组的左上角。`,
              vars: [
                { name: '(i, j)', value: `(${i}, ${j})`, changed: true, tone: 'sky' },
                { name: 'up && left', value: 'true', tone: 'emerald' },
              ],
            },
            visual: gridVisual({
              equationLabel: '定位左上角',
              equationTex: `(r_1, c_1) = (${i}, ${j})`,
              bitRows: makeRows([i, j, i, j], 'sky'),
              sequence: makeSeq(),
              cards: [
                { label: '左上角', value: `(${i}, ${j})`, tone: 'sky' },
                { label: '已记录组数', value: String(ans.length), tone: 'neutral' },
              ],
            }),
          });

          let r2 = i;
          let c2 = j;
          while (r2 + 1 < m && land[r2 + 1][j] === 1) r2++;
          while (c2 + 1 < n && land[i][c2 + 1] === 1) c2++;

          steps.push({
            debug: {
              stage: 'ITER',
              stageLabel: '沿边扩展右下角',
              lineKey: 'expand',
              inlay: `r2 = ${r2}, c2 = ${c2}`,
              caption: `沿第 $${j}$ 列向下扩至行 $${r2}$，沿第 $${i}$ 行向右扩至列 $${c2}$，锁定矩形 $[${i}, ${j}, ${r2}, ${c2}]$（高 $${r2 - i + 1}$、宽 $${c2 - j + 1}$）。`,
              vars: [
                { name: '(r1, c1)', value: `(${i}, ${j})` },
                { name: '(r2, c2)', value: `(${r2}, ${c2})`, changed: true, tone: 'emerald' },
              ],
            },
            visual: gridVisual({
              equationLabel: '沿边扩展矩形',
              equationTex: `[${i}, ${j}] \\to [${r2}, ${c2}], \\quad ${r2 - i + 1} \\times ${c2 - j + 1}`,
              bitRows: makeRows([i, j, r2, c2], 'emerald'),
              sequence: makeSeq(),
              cards: [
                { label: '左上角 (r1,c1)', value: `(${i}, ${j})`, tone: 'sky' },
                { label: '右下角 (r2,c2)', value: `(${r2}, ${c2})`, tone: 'emerald' },
                { label: '矩形尺寸', value: `${r2 - i + 1} × ${c2 - j + 1}`, tone: 'emerald' },
              ],
            }),
          });

          ans.push([i, j, r2, c2]);
          steps.push({
            debug: {
              stage: 'ITER',
              stageLabel: `收录组 #${ans.length}`,
              lineKey: 'record',
              inlay: `ans.push([${i},${j},${r2},${c2}])`,
              caption: `将矩形 $[${i}, ${j}, ${r2}, ${c2}]$ 加入答案，累计已找到 $${ans.length}$ 个农场组。`,
              vars: [
                { name: 'box', value: `[${i},${j},${r2},${c2}]`, changed: true, tone: 'emerald' },
                { name: 'len(ans)', value: String(ans.length), changed: true },
              ],
            },
            visual: gridVisual({
              equationLabel: '加入答案列表',
              equationTex: `\\text{ans} \\leftarrow [${i}, ${j}, ${r2}, ${c2}]`,
              bitRows: makeRows([i, j, r2, c2], 'emerald'),
              sequence: makeSeq(),
              cards: [{ label: '累计农场组', value: String(ans.length), tone: 'emerald' }],
            }),
            badges: [{ label: '组数', value: String(ans.length), tone: 'emerald' }],
          });
        }
      }
    }

    const ret = fmtMatrix(ans);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ret}`,
        caption: `全图扫描完毕，共找到 $${ans.length}$ 个互不相邻的矩形农场组，返回 \`${ret}\`。`,
        returnValue: ret,
        vars: [{ name: 'ans', value: ret, changed: true, tone: 'emerald' }],
      },
      visual: gridVisual({
        equationLabel: '全部农场组',
        equationTex: `\\text{return } ${ret}`,
        bitRows: makeRows(null, 'emerald', ans),
        sequence: makeSeq(),
        cards: [{ label: '农场组总数', value: String(ans.length), tone: 'emerald' }],
        isReturn: true,
      }),
      badges: [{ label: '组数', value: String(ans.length), tone: 'emerald' }],
    });

    return steps;
  },
};

// ============================================================================
// #3963 构造恰好一条路径的网格
// ============================================================================

export const spec3963: V2ProblemSpec = {
  id: 3963,
  archetype: '二维网格唯一通路构造',
  triggerCue:
    '看到「构造一个 $m \\times n$ 网格，使只能向右或向下从左上到右下**恰好有一条**路径」，优先想到**右上 L 形独木桥**：第一行与最后一列全放 `.`，其余全放 `#`。',
  summary:
    '从路径计数 DP 反推唯一性：只需除第一行与最后一列外全置障碍 `#`，每个 `.` 格除终点外仅有唯一合法后继，保证从 $(0,0)$ 到 $(m-1,n-1)$ 恰有一条通路。',
  timeTex: 'O(mn)',
  spaceTex: 'O(mn)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '随机摆障碍再做路径计数验算为什么舍近求远？',
      lead: '在 $m \\times n$ 网格上搜索障碍组合是指数级的；本题允许返回**任意**合法构造，真正要抓的是「路径数恰好为 $1$」的充要结构特征。',
      bullets: [
        '只要存在某个 `.` 格同时能从上方与左方到达，DP 路径数 $f(i,j) = f(i-1,j) + f(i,j-1)$ 就会立刻 $\\ge 2$。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '从路径计数 DP 反推：让桥上每格恰好只有一个开放后继',
      lead: '把整个网格先视为障碍 `#`，只挖出一条宽度为 $1$、不产生任何分叉的「独木桥」贯通左上 $(0,0)$ 与右下 $(m-1,n-1)$，路径数就必然锁定为 $1$。',
      bullets: [
        '最简独木桥就是沿第 $0$ 行一路向右到 $(0, n-1)$，再沿第 $n-1$ 列一路向下到 $(m-1, n-1)$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '右上 L 形一行公式：天然兼容 $m = 1$ 与 $n = 1$',
      lead: '令第 $0$ 行为 $n$ 个 `.`，第 $1 \\dots m-1$ 行为 $n-1$ 个 `#` 加 $1$ 个 `.`。第 $0$ 行每格下方皆堵死只能右行，最后一列每格右侧越界只能下行，无需任何边界特判。',
      formula:
        '\\text{grid}[i][j] = \\begin{cases} \\text{`.`} & i = 0 \\lor j = n - 1 \\\\ \\text{`\\#`} & \\text{otherwise} \\end{cases}, \\qquad f(m-1, n-1) = 1',
      formulaCaption:
        '独木桥恰好经过 $m + n - 1$ 个空格，DP 路径计数在终点严格为 $1$。',
      bullets: [
        '时间与空间复杂度均为输出规模 $O(mn)$，额外辅助空间 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '误开成「第一行 + 第一列」左上 L 形',
      detail:
        '若开放第 $0$ 行与第 $0$ 列，右下角终点 $(m-1, n-1)$ 被 `#` 堵死无法到达；必须开放「第一行 + **最后一列**」（或「第一列 + 最后一行」）。',
    },
    {
      label: '多留一格 `.` 导致路径翻倍',
      detail:
        '任何附着在桥弯角内侧的额外空格都会制造捷径分叉，使路径数变成 $2$ 条以上。',
    },
    {
      label: '误以为输出必须与示例阶梯形逐字符一致',
      detail:
        '题目采用 Special Judge，只要起点到终点恰有 $1$ 条右/下路径即判通过；L 形构造代码最短且无退化分支。',
    },
  ],
  statement: {
    description: [
      '给你两个整数 $m$ 和 $n$，请构造任意一个仅包含 `.`（空）与 `#`（障碍）的 $m \\times n$ 网格。',
      '要求只能向右或向下移动时，从左上角 $(0, 0)$ 到右下角 $(m - 1, n - 1)$ **恰好只有一条**有效路径。',
    ],
    examples: [
      { input: 'm = 2, n = 3', output: '["...", "##."]', explanation: '唯一路径为 $(0,0) \\to (0,1) \\to (0,2) \\to (1,2)$（答案不唯一，示例阶梯形同样合法）。' },
      { input: 'm = 1, n = 4', output: '["...."]', explanation: '单行网格整行开放，路径唯一。' },
    ],
    constraints: ['$1 \\le m, n \\le 25$'],
  },
  engine: 'grid-2d',
  inputFields: [
    { key: 'm', label: 'm', widthClass: 'w-16', placeholder: '2', maxLength: 2 },
    { key: 'n', label: 'n', widthClass: 'w-16', placeholder: '3', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 2×3', inputs: { m: '2', n: '3' }, expectedReturn: '["...","##."]' },
    { id: 'ex2', label: '示例 2 · 3×3', inputs: { m: '3', n: '3' }, expectedReturn: '["...","##.","##."]' },
    { id: 'ex3', label: '示例 3 · 1×4', inputs: { m: '1', n: '4' }, expectedReturn: '["...."]' },
  ],
  invalidMessage: '请输入 1 到 6 之间的正整数 m 与 n。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 3, 5, 7],
      lineMap: {
        entry: 1,
        init: 2,
        firstRow: 3,
        otherRow: 5,
        return: 7,
      },
      code: `func createGrid(m int, n int) []string {
    ans := make([]string, m)
    ans[0] = strings.Repeat(".", n)
    for i := 1; i < m; i++ {
        ans[i] = strings.Repeat("#", n-1) + "."
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 4, 6, 7],
      lineMap: {
        entry: 2,
        init: 3,
        firstRow: 4,
        otherRow: 6,
        return: 7,
      },
      code: `class Solution:
    def createGrid(self, m: int, n: int) -> List[str]:
        ans = []
        ans.append("." * n)
        for i in range(1, m):
            ans.append("#" * (n - 1) + ".")
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 5, 7, 9],
      lineMap: {
        entry: 3,
        init: 4,
        firstRow: 5,
        otherRow: 7,
        return: 9,
      },
      code: `class Solution {
public:
    vector<string> createGrid(int m, int n) {
        vector<string> ans(m);
        ans[0] = string(n, '.');
        for (int i = 1; i < m; ++i) {
            ans[i] = string(n - 1, '#') + '.';
        }
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 4, 6, 8],
      lineMap: {
        entry: 2,
        init: 3,
        firstRow: 4,
        otherRow: 6,
        return: 8,
      },
      code: `class Solution {
    public String[] createGrid(int m, int n) {
        String[] ans = new String[m];
        ans[0] = ".".repeat(n);
        for (int i = 1; i < m; i++) {
            ans[i] = "#".repeat(n - 1) + ".";
        }
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const mr = (inputs.m ?? '').trim();
    const nr = (inputs.n ?? '').trim();
    if (!/^\d+$/.test(mr) || !/^\d+$/.test(nr)) return makeInvalidFrame('请输入 $1 \\sim 6$ 的正整数 $m, n$。');
    const m = Number(mr);
    const n = Number(nr);
    if (m < 1 || m > 6 || n < 1 || n > 6) return makeInvalidFrame('请输入 $1 \\sim 6$ 的正整数 $m, n$。');

    const ans: string[] = Array(m).fill('?'.repeat(n));
    const steps: V2TraceFrame[] = [];

    const makeRows = (activeRow: number | null, done = false): BitStripRow[] =>
      ans.map((rowStr, r) => {
        const hl: number[] = [];
        for (let c = 0; c < n; c++) {
          if (rowStr[c] === '.') hl.push(c);
        }
        return {
          label: `行 ${r}`,
          bits: rowStr,
          highlightIndices: hl,
          tone: done ? 'emerald' : activeRow === r ? 'sky' : 'emerald',
          note: rowStr.includes('?') ? '待构造' : r === 0 ? '全开放行' : '仅末列开放',
        };
      });

    const pathNodes: LinearChipItem[] = [];
    for (let c = 0; c < n; c++) pathNodes.push({ value: `0,${c}`, sub: c === 0 ? '起点' : '右移', tone: 'emerald' });
    for (let r = 1; r < m; r++) pathNodes.push({ value: `${r},${n - 1}`, sub: r === m - 1 ? '终点' : '下移', tone: 'emerald' });

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `m = ${m}, n = ${n}`,
        caption: `读入尺寸 $${m} \\times ${n}$，目标构造恰好存在 $1$ 条右/下路径的网格。`,
        vars: [
          { name: 'm', value: String(m), changed: true },
          { name: 'n', value: String(n), changed: true },
        ],
      },
      visual: gridVisual({
        equationLabel: '构造目标',
        equationTex: `m = ${m},\\; n = ${n},\\; f(m-1, n-1) = 1`,
        bitRows: makeRows(null),
      }),
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '分配行数组',
        lineKey: 'init',
        inlay: `ans = string[${m}]`,
        caption: `准备长度为 $${m}$ 的结果数组，将采用「第一行 + 最后一列」右上 L 形独木桥构造。`,
        vars: [{ name: 'len(ans)', value: String(m), changed: true, tone: 'sky' }],
      },
      visual: gridVisual({
        equationLabel: '右上 L 形规则',
        equationTex: `\\text{grid}[i][j] = \\text{\`. \`} \\iff i = 0 \\lor j = ${n - 1}`,
        bitRows: makeRows(null),
        cards: [
          { label: '网格尺寸', value: `${m} × ${n}`, tone: 'sky' },
          { label: '独木桥步长', value: `${m + n - 1} 格`, tone: 'neutral' },
        ],
      }),
    });

    ans[0] = '.'.repeat(n);
    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: '铺设第 0 行',
        lineKey: 'firstRow',
        inlay: `ans[0] = "${ans[0]}"`,
        caption: `将第 $0$ 行全部设为 \`.\`（共 $${n}$ 格），打通从起点 $(0,0)$ 直达右上角 $(0, ${n - 1})$ 的水平通道。`,
        vars: [{ name: 'ans[0]', value: `"${ans[0]}"`, changed: true, tone: 'sky' }],
      },
      visual: gridVisual({
        equationLabel: '第 0 行全开放',
        equationTex: `\\text{ans}[0] = \\text{"${ans[0]}"}`,
        bitRows: makeRows(0),
        cards: [
          { label: '第 0 行', value: `"${ans[0]}"`, tone: 'sky' },
          { label: '拐点坐标', value: `(0, ${n - 1})`, tone: 'emerald' },
        ],
      }),
    });

    for (let i = 1; i < m; i++) {
      ans[i] = '#'.repeat(n - 1) + '.';
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `铺设第 ${i} 行`,
          lineKey: 'otherRow',
          inlay: `ans[${i}] = "${ans[i]}"`,
          caption: `第 $${i}$ 行前 $${n - 1}$ 列全填障碍 \`#\` 封死分叉，仅在最右列 $(${i}, ${n - 1})$ 留一格 \`.\` 延续竖直通道。`,
          vars: [
            { name: 'i', value: String(i), changed: true, tone: 'sky' },
            { name: `ans[${i}]`, value: `"${ans[i]}"`, changed: true, tone: 'emerald' },
          ],
        },
        visual: gridVisual({
          equationLabel: `第 ${i} 行封叉留末列`,
          equationTex: `\\text{ans}[${i}] = \\text{"${ans[i]}"}`,
          bitRows: makeRows(i),
          cards: [
            { label: '当前行', value: `i = ${i}`, tone: 'sky' },
            { label: '开放格', value: `(${i}, ${n - 1})`, tone: 'emerald' },
          ],
        }),
      });
    }

    // Verify exact path count via DP
    const dp: number[][] = Array.from({ length: m }, () => Array(n).fill(0));
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < n; c++) {
        if (ans[r][c] === '#') dp[r][c] = 0;
        else if (r === 0 && c === 0) dp[r][c] = 1;
        else dp[r][c] = (r > 0 ? dp[r - 1][c] : 0) + (c > 0 ? dp[r][c - 1] : 0);
      }
    }
    const ret = fmtStrArray(ans);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '验算并返回',
        lineKey: 'return',
        inlay: `f(${m - 1},${n - 1}) = ${dp[m - 1][n - 1]}, return`,
        caption: `构造完成，路径计数 DP 验算得 $f(${m - 1}, ${n - 1}) = ${dp[m - 1][n - 1]}$（严格唯一），返回 \`${ret}\`。`,
        returnValue: ret,
        vars: [
          { name: 'f(m-1,n-1)', value: String(dp[m - 1][n - 1]), tone: 'emerald' },
          { name: 'ans', value: ret, changed: true, tone: 'emerald' },
        ],
      },
      visual: gridVisual({
        equationLabel: '构造完成且 DP 验算 = 1',
        equationTex: `f(${m - 1}, ${n - 1}) = ${dp[m - 1][n - 1]} \\implies \\text{唯一路径长度 } ${m + n - 1}`,
        bitRows: makeRows(null, true),
        sequence: pathNodes.slice(0, 8),
        cards: [
          { label: 'DP 路径数', value: String(dp[m - 1][n - 1]), sub: '严格唯一', tone: 'emerald' },
          { label: '网格规模', value: `${m} × ${n}`, tone: 'neutral' },
        ],
        isReturn: true,
      }),
      badges: [{ label: '路径数', value: String(dp[m - 1][n - 1]), tone: 'emerald' }],
    });

    return steps;
  },
};
