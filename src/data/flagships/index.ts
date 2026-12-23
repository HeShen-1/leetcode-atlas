export interface FlagshipStepContent {
  number: '01' | '02' | '03';
  tag: string;
  title: string;
  lead: string;
  bullets: string[];
  formula?: string;
  formulaHtml?: string;
  formulaCaption?: string;
}

export interface FlagshipMeta {
  id: 2262 | 1254 | 1140;
  archetype: string;
  archetypeEn: string;
  summary: string;
  timeComplexity: string;
  spaceComplexity: string;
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
    archetypeEn: 'Linear Contribution',
    summary: '用上次出现位置 p 将所有左端点一刀切为「+0 冲突区」与「+1 增益区」，O(n) 单趟求所有子串引力。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(26) = O(1)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '枚举所有子串 [l..r] 并去重计数，为什么会爆？',
        lead: '字符串长度为 n ≤ 10⁵，非空连续子串总数高达 n(n+1)/2 ≈ 5×10⁹。哪怕每个子串只花 O(1) 维护哈希集，两层循环也会直接超时。',
        bullets: [
          '外层枚举左端点 l、内层扩张右端点 r，需要 O(n²) 次子串访问。',
          '大多数相邻子串共享几乎完全相同的前缀，逐个重算不同字符数造成海量重复。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '把「逐个子串数字符」换成「固定右端点 r，看新字符 s[r] 带来了什么增量」',
        lead: '假设我们已经知道所有以 r-1 结尾的子串引力和 F(r-1)。现在把这些子串统一向右延长一格接上 s[r]，再加上新单字符子串 s[r..r]。',
        bullets: [
          '设 p = last[s[r]] 为 s[r] 上一次出现的下标（未出现则为 -1）。',
          '若左端点 l ≤ p：旧子串 s[l..r-1] 已经包含过 s[r]，再加一次 s[r] 引力变化为 +0（粉色冲突区）。',
          '若左端点 p < l ≤ r：旧子串里从未出现过 s[r]，新字符让这 r - p 个子串引力各 +1（天蓝增益区）。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '一次减法 r - p 合并整段左端点的增量',
        lead: '不再枚举任何左端点！每个右端点 r 只需查表拿到上次出现位置 p，O(1) 推出当前右端点的子串引力和 F(r)，再累加进总答案。',
        formula: 'F(r) = F(r - 1) + (r - p), \\quad \\text{Answer} = \\sum_{r=0}^{n-1} F(r)',
        formulaCaption: '其中 p = last[s[r]]（首次出现取 -1），单字符子串 s[r..r] 已自动包含在左端点 l = r 的增益里。',
        bullets: [
          '每个子串都有唯一的右端点 r，因此对所有 F(r) 求和恰好不重不漏覆盖全部非空子串。',
          '只需维护长度 26 的数组 last[] 与两个标量 ending、total，空间严格 O(1)。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '先查后写 + 哨兵 -1',
        detail: '必须先读取旧的 p = last[slot] 计算 r - p，再写回 last[slot] = r；首次出现时 p = -1 恰好贡献 r - (-1) = r + 1。',
      },
      {
        label: '区分 ending 与 total',
        detail: 'ending 仅代表「以当前 r 结尾」的子串引力和；必须每轮把 ending 累加到 total 才是全串答案。',
      },
      {
        label: '64 位整数防溢出',
        detail: 'n = 10⁵ 时总引力可达 ~1.3×10¹¹，超过 32 位 int 上限，Go/Java/C++ 必须用 int64 / long / long long。',
      },
    ],
    statement: {
      description: [
        '一个字符串的「引力」定义为其中不同字符的个数。给你一个字符串 s，返回其所有非空连续子串的引力总和。',
        '相同文本出现在不同区间时，按不同子串分别计入。',
      ],
      examples: [
        { input: 's = "abbca"', output: '28', explanation: '长度 1~5 的子串引力和依次为 5 + 7 + 7 + 6 + 3 = 28。' },
        { input: 's = "code"', output: '20', explanation: '4 个字符互不相同，每个子串引力等于其长度，总和 4×1 + 3×2 + 2×3 + 1×4 = 20。' },
      ],
      constraints: ['1 <= s.length <= 10⁵', 's 仅由小写英文字母组成'],
    },
  },
  1254: {
    id: 1254,
    archetype: '二维网格波前洪泛',
    archetypeEn: '2D Grid Wavefront Flood-Fill',
    summary: '逆否转化「封闭 ⇔ 不触边」：第一遍沿四边洪泛排除所有触边陆地，第二遍洪泛即纯封闭岛计数。',
    timeComplexity: 'O(mn)',
    spaceComplexity: 'O(mn)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '逐块检查“是否完全被 1 包围”为什么容易写错？',
        lead: '直觉想给每个 0 连通块找“外轮廓”并验证外轮廓全为 1，但任意弯曲、带空洞或呈甜甜圈状的岛屿边界极难几何刻画。',
        bullets: [
          '注意本题 0 是陆地、1 是水域，与第 200 题「岛屿数量」语义恰好相反。',
          '即使写递归带布尔返回值，也极易因 `&&` 短路提前退出而漏标同一连通块的剩余格子。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '逆否命题：什么时候一座岛「不封闭」？',
        lead: '一个 0 连通块不封闭，当且仅当它至少有一个格子贴在矩阵的四条外边界上——贴边格子在界外没有 1 可包围。',
        bullets: [
          '反过来说：只要把所有「能从四条外边走到的 0 连通块」全部淹掉（粉色排除区），剩下的每一块 0 都不可能接触边界。',
          '两阶段拆分彻底解耦「合法性过滤」与「连通块计数」，逻辑零分支、无短路陷阱。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '两阶段 BFS/DFS 波前洪泛：先清边，再计数',
        lead: '每个格子至多入队一次、被翻转一次。先从四边启动波前把触边陆地全部淹没，再扫描内部，每遇到一个残留 0 就 ans++ 并淹没整岛。',
        formula: '\\text{ClosedIslands} = \\#\\{\\text{0-components in } G \\setminus \\text{Flood}(\\partial G)\\}',
        formulaCaption: '∂G 表示矩阵四条外边界上的所有陆地格；Flood(∂G) 是从边界四向可达的全部陆地集合。',
        bullets: [
          'Phase 1（粉色）：遍历四条边，遇 0 立即 BFS 淹没整块触边陆地。',
          'Phase 2（天蓝 → 翠绿）：遍历内部 [1..m-2]×[1..n-2]，每遇一个 0 令 ans++ 并洪泛标记整岛。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '0/1 语义切勿混淆',
        detail: '本题 0 表示陆地、1 表示水；淹没陆地就是将 grid[r][c] 从 0 翻转为 1。',
      },
      {
        label: '入队前立即标记',
        detail: 'BFS 必须在将相邻格 (nr, nc) 压入队列之前就置为 1，否则同一格会被多个邻居重复入队导致内存与步数暴涨。',
      },
      {
        label: '1 行 / 1 列与嵌套岛',
        detail: '只有 1 行或 1 列时所有格子皆贴边，答案必为 0；外环 0 包着一圈 1 再包着中心 0 时，内外彼此隔离，计为 2 座封闭岛。',
      },
    ],
    statement: {
      description: [
        '二维矩阵 grid 由 0（土地）和 1（水）组成。岛是由最大 4 方向连通的 0 组成的区域，封闭岛是指完全由 1（上、下、左、右）包围的岛。',
        '请返回封闭岛屿的数目。',
      ],
      examples: [
        { input: 'grid = 5×8 示例网格', output: '2', explanation: '右侧贴边长条陆地触边被排除，内部有 2 座完全被 1 包围的封闭岛。' },
        { input: 'grid = [[0,0,1,0,0],[0,1,0,1,0],[0,1,1,1,0]]', output: '1', explanation: '四周贴边的 0 全部不封闭，唯有正中央单格 0 被 1 完全包围。' },
      ],
      constraints: ['1 <= grid.length, grid[0].length <= 100', '0 <= grid[i][j] <= 1'],
    },
  },
  1140: {
    id: 1140,
    archetype: '区间博弈二维 DP',
    archetypeEn: 'Interval Minimax Game DP',
    summary: '用「后缀和 − 对手最优」消解零和博弈对抗，倒序填写 dp[i][M] 状态表直接求 Alice 最高得分。',
    timeComplexity: 'O(n³)',
    spaceComplexity: 'O(n²)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '只记录「当前轮到哪一堆 i」为什么无法决策？',
        lead: '每回合能拿 1..2M 堆，而拿走 X 堆后下一轮上限会动态变成 max(M, X)。同样剩 piles[i..n-1]，不同的 M 允许的行动集合完全不同。',
        bullets: [
          '直接博弈树搜索每一轮分支多达 2M 个，递归深度 O(n)，最坏时间复杂度呈指数级。',
          '而且对手 Bob 也在最大化自己的石子数，不能简单贪心“本回合拿越多越好”。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '无后效性状态只需二维 (i, M) + 零和转换',
        lead: '剩余区间 piles[i..n-1] 的总石子数是固定常数 suffix[i]。我拿走前 x 堆后，对手会在新状态 (i+x, max(M, x)) 下拿走他能拿的最大值 dp[i+x][max(M, x)]。',
        bullets: [
          '因为剩余石子总数固定为 suffix[i]，对手拿完最优解后，剩下的全部都归我！',
          '因此「我本回合拿的 + 我以后还能拿的」直接化简为 suffix[i] - dp[i+x][max(M, x)]。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '倒序填表 dp[i][M]：让对手的最优解最小，就是让我方得分最大',
        lead: '按 i 从 n-1 倒推至 0，所有更靠右的状态 dp[i+x][M\'] 均已算好。若 i + 2M ≥ n 可一把拿完直接填 suffix[i]，否则枚举 x ∈ [1..2M] 取最大。',
        formula: 'dp[i][M] = \\begin{cases} \\text{suffix}[i], & i + 2M \\ge n \\\\ \\displaystyle\\max_{1 \\le x \\le 2M}\\bigl(\\text{suffix}[i] - dp[i+x][\\max(M, x)]\\bigr), & i + 2M < n \\end{cases}',
        formulaCaption: '最终答案即初始局面 dp[0][1]；后缀和 suffix[i] 提前 O(n) 倒序算出。',
        bullets: [
          '天蓝区间表示当前先手尝试拿走的 x 堆，粉色区间表示交给对手的最优子问题 dp[i+x][max(M, x)]。',
          '状态表共 O(n²) 格，每格最多枚举 O(n) 个 x，n ≤ 100 时总运算量不到百万级，瞬时通过。',
        ],
      },
    ],
    pitfalls: [
      {
        label: 'M 的更新是 max(M, x) 而非直接等于 x',
        detail: 'M 只增不减；如果此前 M 已经扩大到 2，本回合只拿 x = 1 堆，下一轮 M 仍保持为 2。',
      },
      {
        label: '一把拿光剪枝 i + 2M >= n',
        detail: '所有 piles[i] 均为正整数，只要当前允许拿取的堆数覆盖全部剩余石子，直接拿光必为最优，不必再留给对手。',
      },
      {
        label: '倒序依赖方向',
        detail: 'dp[i][M] 依赖更靠后的行 i + x（x ≥ 1），因此外层循环 i 必须严格从 n - 1 递减到 0。',
      },
    ],
    statement: {
      description: [
        'Alice 和 Bob 轮流从一排正整数石子堆 piles 的最前端取石子，Alice 先手，初始参数 M = 1。',
        '每回合当前玩家可拿走剩下的前 X 堆（1 <= X <= 2M），随后令 M = max(M, X)。两人都采取最优策略，返回 Alice 最多能得到的石子总数。',
      ],
      examples: [
        { input: 'piles = [2,7,9,4,4]', output: '10', explanation: 'Alice 先拿 1 堆(2)，Bob 拿 2 堆(7,9)，Alice 拿最后 2 堆(4,4)，共 10 颗；若 Alice 开局拿 2 堆(2,7)，Bob 会拿光剩下 3 堆，Alice 仅得 9 颗。' },
        { input: 'piles = [1,2,3,4,5,100]', output: '104', explanation: 'Alice 开局拿 1 堆(1) 迫使 Bob 无法一步拿到 100，最终 Alice 获得 104 颗。' },
      ],
      constraints: ['1 <= piles.length <= 100', '1 <= piles[i] <= 10⁴'],
    },
  },
};

export const FLAGSHIP_LIST: FlagshipMeta[] = [
  FLAGSHIPS[2262],
  FLAGSHIPS[1254],
  FLAGSHIPS[1140],
];
