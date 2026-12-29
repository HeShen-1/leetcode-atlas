export interface FlagshipStepContent {
  number: '01' | '02' | '03';
  tag: string;
  title: string;
  lead: string;
  bullets: string[];
  formula?: string;
  formulaCaption?: string;
}

export interface FlagshipMeta {
  id: 2262 | 1254 | 1140;
  archetype: string;
  triggerCue: string;
  summary: string;
  timeTex: string;
  spaceTex: string;
  ladder: [FlagshipStepContent, FlagshipStepContent, FlagshipStepContent];
  pitfalls: { label: string; detail: string }[];
  statement: {
    description: string[];
    examples: { input: string; output: string; explanation?: string }[];
    constraints: string[];
  };
}

export const FLAGSHIPS: Record<2262 | 1254 | 1140, FlagshipMeta> = {
  2262: {
    id: 2262,
    archetype: '线性贡献递推',
    triggerCue: '看到「所有连续子串的不同字符统计之和」，优先想到**固定右端点算新增贡献**，只维护每个字符上次出现位置 $p$。',
    summary: '用上次出现位置 $p$ 把左端点一刀切为 $+0$ 冲突区与 $+1$ 增益区，$O(n)$ 求出所有子串引力之和。',
    timeTex: 'O(n)',
    spaceTex: 'O(1)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '逐个枚举所有子串 $[l, r]$ 为什么会超时？',
        lead: '字符串长度可达 $n \\le 10^5$，非空连续子串总数高达 $\\frac{n(n+1)}{2} \\approx 5 \\times 10^9$。两层循环枚举左右端点并维护字符集合，时间复杂度为 $O(n^2)$，必然超时。',
        bullets: [
          '相邻子串共享绝大部分前缀，重复统计同一批字符导致大量冗余计算。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '固定右端点 $r$，观察新字符 $s[r]$ 的增量划分',
        lead: '设所有以 $r-1$ 结尾的子串引力和为 $F(r-1)$。将这些子串整体向右延伸一格接上 $s[r]$，并补上单字符子串 $s[r..r]$，记 $p = \\text{last}[s[r]]$ 为上次出现下标（未出现取 $-1$）。',
        bullets: [
          '左端点 $l \\in [0, p]$：旧子串已经包含 $s[r]$，延伸后引力变化为 $+0$（粉色冲突区）。',
          '左端点 $l \\in (p, r]$：旧子串不含 $s[r]$，这 $r - p$ 个子串的引力各自 $+1$（天蓝增益区）。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '一次减法 $r - p$ 合并整段左端点的增量',
        lead: '无需枚举左端点。每个右端点只需 $O(1)$ 查表得到 $p$，立即递推 $F(r)$ 并累加到总答案；由于每个子串都有唯一右端点，总和不重不漏。',
        formula: 'F(r) = F(r - 1) + \\bigl(r - \\text{last}[s[r]]\\bigr), \\qquad \\text{Answer} = \\sum_{r=0}^{n-1} F(r)',
        formulaCaption: '首次出现时 $\\text{last}[s[r]] = -1$，单字符子串 $s[r..r]$ 已自动包含在左端点 $l = r$ 的增益内。',
        bullets: [
          '仅维护长度为 $26$ 的数组 $\\text{last}$ 与两个标量，额外空间严格 $O(1)$。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '先查后写与哨兵 $-1$',
        detail: '先读取旧位置 $p = \\text{last}[\\text{slot}]$ 计算 $r - p$，再写回 $\\text{last}[\\text{slot}] = r$；未出现时哨兵 $-1$ 恰好给出 $r - (-1) = r + 1$。',
      },
      {
        label: '区分当前和与总答案',
        detail: '$\\text{ending}$ 只记录以当前右端点 $r$ 结尾的引力和，每轮必须累加进 $\\text{total}$。',
      },
      {
        label: '$64$ 位整数防溢出',
        detail: '当 $n = 10^5$ 时答案可达 $1.3 \\times 10^{11}$，超过 $32$ 位有符号整型上限，需使用 $64$ 位整数累加。',
      },
    ],
    statement: {
      description: [
        '一个字符串的「引力」定义为其中不同字符的个数。给定字符串 $s$，返回所有非空连续子串的引力总和。',
        '相同文本出现在不同区间时，分别计入答案。',
      ],
      examples: [
        { input: 's = "abbca"', output: '28', explanation: '长度 $1 \\sim 5$ 的子串引力和依次为 $5 + 7 + 7 + 6 + 3 = 28$。' },
        { input: 's = "code"', output: '20', explanation: '四个字符互不相同，总和为 $4\\times 1 + 3\\times 2 + 2\\times 3 + 1\\times 4 = 20$。' },
      ],
      constraints: ['$1 \\le s.\\text{length} \\le 10^5$', '$s$ 仅由小写英文字母组成'],
    },
  },
  1254: {
    id: 1254,
    archetype: '二维网格波前洪泛',
    triggerCue: '看到「二维网格中不触碰边界的连通块计数」，优先想到**先从四条边界淹没淘汰，再统计剩余内部连通块**。',
    summary: '逆否转化为「不触边即封闭」：先沿四边洪泛排除所有触边陆地，再统计内部剩余连通块。',
    timeTex: 'O(mn)',
    spaceTex: 'O(mn)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '直接验证“四周完全被 $1$ 包围”为什么容易出错？',
        lead: '网格中的 $0$ 连通块可以呈任意蜿蜒或嵌套形态，很难靠局部轮廓判断封闭性；本题中 $0$ 表示陆地、$1$ 表示水域，与常见岛屿题语义相反。',
        bullets: [
          '单遍递归若用逻辑与 `&&` 短路，可能在发现触边后提前返回，遗漏同一连通块其余格子的访问标记。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '逆否转化：一座岛不封闭，当且仅当它触及矩阵边界',
        lead: '只要一个 $0$ 连通块内至少有一个格子位于四条外边界上，它就无法被 $1$ 完全包围。先从四边出发把所有触边连通块整体淹没，剩余的 $0$ 必然全部封闭。',
        bullets: [
          '两阶段拆分彻底解耦「排除不合法块」与「计数封闭岛」，消除状态回传与短路陷阱。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '两阶段波前洪泛：先清边界，再数内部',
        lead: '每个格子至多入队一次、被翻转一次。先沿四条边界执行波前扩散淹没所有触边陆地，再遍历内部区域，每遇到一个未访问的 $0$ 即计数加一并淹没整岛。',
        formula: '\\text{ClosedIslands} = \\#\\bigl\\{\\text{0-components in } G \\setminus \\text{Flood}(\\partial G)\\bigr\\}',
        formulaCaption: '$\\partial G$ 表示矩阵四条外边界上的陆地格，$\\text{Flood}(\\partial G)$ 为从边界四向可达的全部陆地集合。',
        bullets: [
          '第一阶段（粉色）：从四条边界淹没所有触边陆地；第二阶段（天蓝至翠绿）：逐一发现并确认内部封闭岛。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '$0$ 与 $1$ 的语义',
        detail: '本题 $0$ 代表陆地、$1$ 代表水域，淹没陆地对应将 $\\text{grid}[r][c]$ 由 $0$ 改为 $1$。',
      },
      {
        label: '入队前立即标记',
        detail: '将相邻陆地 $(nr, nc)$ 压入队列前必须立即置为 $1$，防止同一格被多个邻居重复入队。',
      },
      {
        label: '单行单列与嵌套岛',
        detail: '当 $m = 1$ 或 $n = 1$ 时所有格子都贴边，答案恒为 $0$；被一圈 $1$ 隔开的内外两个 $0$ 区域互不连通，分别计为独立封闭岛。',
      },
    ],
    statement: {
      description: [
        '二维矩阵 $\\text{grid}$ 由 $0$（土地）和 $1$（水）组成。岛是由最大四方向连通的 $0$ 组成的区域，封闭岛是指完全由 $1$ 包围的岛。',
        '请返回封闭岛屿的数目。',
      ],
      examples: [
        { input: '5×8 示例网格', output: '2', explanation: '右侧贴边长条陆地触边被排除，内部有 $2$ 座完全被 $1$ 包围的封闭岛。' },
        { input: '[[0,0,1,0,0],[0,1,0,1,0],[0,1,1,1,0]]', output: '1', explanation: '四周贴边的 $0$ 均不封闭，仅正中央单格 $0$ 被 $1$ 完全包围。' },
      ],
      constraints: ['$1 \\le m, n \\le 100$', '$\\text{grid}[i][j] \\in \\{0, 1\\}$'],
    },
  },
  1140: {
    id: 1140,
    archetype: '区间博弈二维 DP',
    triggerCue: '看到「双人轮流从头取 $1 \\sim 2M$ 堆、双方最优求先手最大得分」，优先想到**后缀和化简零和博弈**：$\\text{dp}[i][M] = \\text{suffix}[i] - \\min_{1 \\le x \\le 2M} \\text{dp}[i+x][\\max(M, x)]$。',
    summary: '用「后缀和减去对手最优」消解零和博弈，倒序填写 $\\text{dp}[i][M]$ 求出先手最高得分。',
    timeTex: 'O(n^3)',
    spaceTex: 'O(n^2)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '为什么仅凭当前下标 $i$ 无法确定状态？',
        lead: '每回合允许拿走前 $x \\in [1, 2M]$ 堆，且下一轮上限会动态更新为 $\\max(M, x)$。同样面对剩余区间 $[i, n-1]$，不同的 $M$ 对应不同的可选步数。',
        bullets: [
          '直接展开博弈树搜索，分支因子随 $M$ 增长，最坏时间复杂度呈指数级。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '用二维状态 $(i, M)$ 配合零和转化消解对抗',
        lead: '剩余区间 $[i, n-1]$ 的总石子数为固定值 $\\text{suffix}[i]$。我方拿走前 $x$ 堆后，对手将在 $(i+x, \\max(M, x))$ 下拿到最优值 $\\text{dp}[i+x][\\max(M, x)]$，其余石子全部归我方。',
        bullets: [
          '零和博弈中「最大化我方总得分」完全等价于「最小化对手在剩余子问题中的最优得分」。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '倒序填表 $\\text{dp}[i][M]$：一把拿光剪枝 + 最优转移',
        lead: '按 $i$ 从 $n-1$ 倒推至 $0$，确保所有更靠右的子状态均已就绪。若 $i + 2M \\ge n$ 可直接取走剩余全部石子，否则枚举 $x \\in [1, 2M]$ 取最大值，答案为 $\\text{dp}[0][1]$。',
        formula: '\\text{dp}[i][M] = \\begin{cases} \\text{suffix}[i], & i + 2M \\ge n \\\\[4pt] \\text{suffix}[i] - \\displaystyle\\min_{1 \\le x \\le 2M} \\text{dp}\\bigl[i+x\\bigr]\\bigl[\\max(M, x)\\bigr], & i + 2M < n \\end{cases}',
        formulaCaption: '其中 $\\text{suffix}[i] = \\sum_{k=i}^{n-1} \\text{piles}[k]$ 可预先 $O(n)$ 倒序算出。',
        bullets: [
          '状态总数 $O(n^2)$，单状态转移 $O(n)$，整体时间复杂度 $O(n^3)$，在 $n \\le 100$ 下轻松通过。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '$M$ 只能单调不减',
        detail: '下一轮参数必须是 $\\max(M, x)$ 而非直接赋值为 $x$；若当前 $M$ 较大而本步只取 $1$ 堆，$M$ 仍保持不变。',
      },
      {
        label: '全拿剪枝 $i + 2M \\ge n$',
        detail: '由于每堆石子数均为正整数，一旦当前步数足以拿光剩余石子，直接全拿必为最优。',
      },
      {
        label: '外层下标必须倒序',
        detail: '$\\text{dp}[i][M]$ 依赖行号更大的状态 $\\text{dp}[i+x][\\cdot]$，因此 $i$ 必须从 $n-1$ 递减至 $0$。',
      },
    ],
    statement: {
      description: [
        'Alice 和 Bob 轮流从一排正整数石子堆 $\\text{piles}$ 的最前端取石子，Alice 先手，初始 $M = 1$。',
        '每回合当前玩家可拿走剩下的前 $X$ 堆（$1 \\le X \\le 2M$），随后令 $M = \\max(M, X)$。两人都发挥最佳水平，返回 Alice 能得到的最大石子总数。',
      ],
      examples: [
        { input: 'piles = [2, 7, 9, 4, 4]', output: '10', explanation: 'Alice 先拿 $1$ 堆（$2$），Bob 拿 $2$ 堆（$7,9$），Alice 拿剩余 $2$ 堆（$4,4$），共得 $10$ 颗。' },
        { input: 'piles = [1, 2, 3, 4, 5, 100]', output: '104', explanation: 'Alice 开局拿 $1$ 堆迫使 Bob 无法触及 $100$，最终获得 $104$ 颗。' },
      ],
      constraints: ['$1 \\le \\text{piles.length} \\le 100$', '$1 \\le \\text{piles}[i] \\le 10^4$'],
    },
  },
};

export const FLAGSHIP_LIST: FlagshipMeta[] = [
  FLAGSHIPS[2262],
  FLAGSHIPS[1254],
  FLAGSHIPS[1140],
];
