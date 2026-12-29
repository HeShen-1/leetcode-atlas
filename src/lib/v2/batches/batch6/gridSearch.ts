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
// #3568 清理教室的最少移动
// ============================================================================

export const spec3568: V2ProblemSpec = {
  id: 3568,
  archetype: '状压分层 BFS + 支配剪枝',
  triggerCue:
    '看到「网格含障碍、至多 $10$ 处必收集垃圾、移动耗能且遇重置格补满、求最少步数」，优先想到**四元组 `(x, y, mask, e)` 分层 BFS + `best[x][y][mask]` 最大能量支配剪枝**。',
  summary:
    '给每个垃圾 `' + "'L'" + '` 分配位编号，以 `(x, y, mask, e)` 按层 BFS 搜索；利用支配关系，仅当新能量严格大于 `best[x][y][mask]` 才入队，首次集齐 `full` 立即返回步数。',
  timeTex: 'O(mn \\cdot 2^L \\cdot E)',
  spaceTex: 'O(mn \\cdot 2^L)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '只记录坐标与收集进度 `(x, y, mask)` 的 BFS 为什么会错？',
      lead: '能量约束会否决表面更短的路径：例如走直线虽步数少但半路耗尽能量卡死，而先绕路踩重置区 `' + "'R'" + '` 满电后再折返反而能够通关。',
      bullets: [
        '同一 `(x, y, mask)` 在更晚的步数若带着更高剩余能量到达，依然可能反超解锁后续路径。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '支配剪枝：同一 `(x, y, mask)` 只保留严格更高的能量',
      lead: '因为 BFS 按步数从小到大分层扩展，后到状态的步数必然 $\\ge$ 先到状态。若后到状态的剩余能量也 $\\le$ 之前记录的最大能量 `best[x][y][mask]`，它绝无翻盘可能，可直接剪枝。',
      bullets: [
        '把四维 `visited[x][y][mask][e]` 折叠为三维最大能量表 `best[x][y][mask]`，大幅削减队列状态。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '分层 BFS：满电遇 `' + "'R'" + '` 重置，集齐 `full` 立即返回',
      lead: '扫描网格定位起点 `' + "'S'" + '` 并为所有 `' + "'L'" + '` 编号得 `full = (1 << cnt) - 1`。按层出队：若 `mask == full` 返回层数；若 `e == 0` 则卡死跳过；否则四向扩展并在 `ne > best[nx][ny][nmask]` 时入队。',
      formula:
        'ne = \\begin{cases} E & c = \\text{`R`} \\\\ e - 1 & \\text{otherwise} \\end{cases}, \\qquad ne > \\text{best}[nx][ny][nmask] \\implies \\text{入队}',
      formulaCaption:
        '垃圾总数 $L \\le 10$ 使 $2^L \\le 1024$，支配剪枝让实际访问状态远小于最坏上界。',
      bullets: [
        '若教室里没有垃圾（`full == 0`），第 $0$ 层出队即命中返回 $0$；队列耗尽仍未集齐则返回 $-1$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '把支配条件错写成 `>=` 导致死循环',
      detail:
        '必须严格大于 `ne > best[nx][ny][nmask]` 才入队；写成 `>=` 会让同能量状态反复来回横跳。',
    },
    {
      label: '在出队时忘记检查 `e == 0`',
      detail:
        '踏入 `' + "'R'" + '` 时能量已经立刻重置为 `energy`；若出队时 `e == 0`，说明能量归零且不在重置格上，不能再迈出下一步（但若此时已经 `mask == full` 应先判胜！）。',
    },
    {
      label: '先判 `e == 0` 再判 `mask == full`',
      detail:
        '最后一步恰好用完最后 $1$ 点能量踩上最后一块垃圾时，`e == 0` 且 `mask == full` 是合法通关，必须**先判 `mask == full` 再判 `e == 0`**！',
    },
  ],
  statement: {
    description: [
      '给你一个 $m \\times n$ 的教室网格 `classroom`（含起点 `S`、垃圾 `L`、能量重置格 `R`、障碍 `X`、空地 `.`）与最大能量 `energy`。',
      '学生从 `S` 携带满能量出发，每次四向移动耗 $1$ 能量，踩入 `R` 恢复至 `energy`。返回收集全部 `L` 的最少移动次数，无法完成返回 `-1`。',
    ],
    examples: [
      { input: 'classroom = ["S.", "XL"], energy = 2', output: '2', explanation: '绕开障碍 `(1,0)` 沿 `(0,0) → (0,1) → (1,1)` 共 $2$ 步集齐。' },
      { input: 'classroom = ["S...L", "..R.."], energy = 3', output: '6', explanation: '直走能量耗尽卡死，须绕经 `(1,2)` 的 `R` 充满电，共 $6$ 步。' },
    ],
    constraints: ['$1 \\le m, n \\le 20$', '$1 \\le \\text{energy} \\le 50$', '恰有 $1$ 个 `S`，至多 $10$ 个 `L`'],
  },
  engine: 'grid-2d',
  inputFields: [
    { key: 'classroom', label: 'classroom', widthClass: 'w-56', placeholder: 'S.; XL', maxLength: 48 },
    { key: 'energy', label: 'energy', widthClass: 'w-16', placeholder: '2', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 绕障2步', inputs: { classroom: 'S.; XL', energy: '2' }, expectedReturn: '2' },
    { id: 'detour', label: '绕 R 充电 · 6步', inputs: { classroom: 'S...L; ..R..', energy: '3' }, expectedReturn: '6' },
    { id: 'ex3', label: '示例 3 · 无解 -1', inputs: { classroom: 'L.S; RXL', energy: '3' }, expectedReturn: '-1' },
  ],
  invalidMessage: '请输入仅含 S/L/R/X/. 的网格（至多 5×6，恰含 1 个 S、至多 4 个 L）与正整数 energy（1..20）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [12, 18, 21, 29, 34],
      lineMap: {
        entry: 1,
        init: 12,
        layer: 18,
        win: 21,
        expand: 29,
        returnFail: 34,
      },
      code: `func minMoves(classroom []string, energy int) int {
    m, n := len(classroom), len(classroom[0])
    id := make([][]int, m)
    sx, sy, cnt := 0, 0, 0
    for i := 0; i < m; i++ {
        id[i] = make([]int, n)
        for j := 0; j < n; j++ {
            if classroom[i][j] == 'S' { sx, sy = i, j }
            if classroom[i][j] == 'L' { id[i][j] = cnt; cnt++ }
        }
    }
    full := 1<<cnt - 1
    best := make([][][]int, m)
    for i := range best { best[i] = make([][]int, n); for j := range best[i] { best[i][j] = make([]int, full+1); for k := range best[i][j] { best[i][j][k] = -1 } } }
    best[sx][sy][0] = energy
    type st struct{ x, y, mask, e int }
    q, steps := []st{{sx, sy, 0, energy}}, 0
    for len(q) > 0 {
        nxt := []st{}
        for _, cur := range q {
            if cur.mask == full { return steps }
            if cur.e == 0 { continue }
            for _, d := range [4][2]int{{1,0},{-1,0},{0,1},{0,-1}} {
                nx, ny := cur.x+d[0], cur.y+d[1]
                if nx < 0 || nx >= m || ny < 0 || ny >= n || classroom[nx][ny] == 'X' { continue }
                ne, nmask := cur.e-1, cur.mask
                if classroom[nx][ny] == 'R' { ne = energy }
                if classroom[nx][ny] == 'L' { nmask |= 1 << id[nx][ny] }
                if ne > best[nx][ny][nmask] { best[nx][ny][nmask] = ne; nxt = append(nxt, st{nx, ny, nmask, ne}) }
            }
        }
        q = nxt; steps++
    }
    return -1
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [9, 14, 17, 25, 27],
      lineMap: {
        entry: 2,
        init: 9,
        layer: 14,
        win: 17,
        expand: 25,
        returnFail: 27,
      },
      code: `class Solution:
    def minMoves(self, classroom: List[str], energy: int) -> int:
        m, n = len(classroom), len(classroom[0])
        idx, sx, sy = {}, 0, 0
        for i in range(m):
            for j in range(n):
                if classroom[i][j] == 'S': sx, sy = i, j
                elif classroom[i][j] == 'L': idx[(i, j)] = len(idx)
        full = (1 << len(idx)) - 1
        best = [[[-1] * (full + 1) for _ in range(n)] for _ in range(m)]
        best[sx][sy][0] = energy
        q, steps = deque([(sx, sy, 0, energy)]), 0
        while q:
            for _ in range(len(q)):
                x, y, mask, e = q.popleft()
                if mask == full:
                    return steps
                if e == 0: continue
                for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                    if not (0 <= nx < m and 0 <= ny < n) or classroom[nx][ny] == 'X': continue
                    c = classroom[nx][ny]
                    ne = energy if c == 'R' else e - 1
                    nmask = mask | (1 << idx[(nx, ny)]) if c == 'L' else mask
                    if ne > best[nx][ny][nmask]:
                        best[nx][ny][nmask] = ne; q.append((nx, ny, nmask, ne))
            steps += 1
        return -1`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [11, 17, 19, 26, 31],
      lineMap: {
        entry: 3,
        init: 11,
        layer: 17,
        win: 19,
        expand: 26,
        returnFail: 31,
      },
      code: `class Solution {
public:
    int minMoves(vector<string>& classroom, int energy) {
        int m = classroom.size(), n = classroom[0].size(), sx = 0, sy = 0, cnt = 0;
        vector<vector<int>> id(m, vector<int>(n, -1));
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j) {
                if (classroom[i][j] == 'S') { sx = i; sy = j; }
                else if (classroom[i][j] == 'L') id[i][j] = cnt++;
            }
        int full = (1 << cnt) - 1, steps = 0;
        vector<vector<vector<int>>> best(m, vector<vector<int>>(n, vector<int>(full + 1, -1)));
        best[sx][sy][0] = energy;
        queue<array<int, 4>> q; q.push({sx, sy, 0, energy});
        int dx[4] = {1,-1,0,0}, dy[4] = {0,0,1,-1};
        while (!q.empty()) {
            for (int sz = q.size(); sz > 0; --sz) {
                auto [x, y, mask, e] = q.front(); q.pop();
                if (mask == full) return steps;
                if (e == 0) continue;
                for (int k = 0; k < 4; ++k) {
                    int nx = x + dx[k], ny = y + dy[k];
                    if (nx < 0 || nx >= m || ny < 0 || ny >= n || classroom[nx][ny] == 'X') continue;
                    char c = classroom[nx][ny];
                    int ne = (c == 'R') ? energy : e - 1, nmask = (c == 'L') ? (mask | (1 << id[nx][ny])) : mask;
                    if (ne > best[nx][ny][nmask]) { best[nx][ny][nmask] = ne; q.push({nx, ny, nmask, ne}); }
                }
            }
            ++steps;
        }
        return -1;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [10, 17, 19, 28, 33],
      lineMap: {
        entry: 2,
        init: 10,
        layer: 17,
        win: 19,
        expand: 28,
        returnFail: 33,
      },
      code: `class Solution {
    public int minMoves(String[] classroom, int energy) {
        int m = classroom.length, n = classroom[0].length(), sx = 0, sy = 0, cnt = 0;
        int[][] id = new int[m][n];
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++) {
                if (classroom[i].charAt(j) == 'S') { sx = i; sy = j; }
                else if (classroom[i].charAt(j) == 'L') id[i][j] = cnt++;
            }
        int full = (1 << cnt) - 1, steps = 0;
        int[][][] best = new int[m][n][full + 1];
        for (int[][] a : best) for (int[] b : a) Arrays.fill(b, -1);
        best[sx][sy][0] = energy;
        Deque<int[]> q = new ArrayDeque<>(); q.offer(new int[]{sx, sy, 0, energy});
        int[] dx = {1,-1,0,0}, dy = {0,0,1,-1};
        while (!q.isEmpty()) {
            for (int sz = q.size(); sz > 0; sz--) {
                int[] cur = q.poll();
                if (cur[2] == full) return steps;
                if (cur[3] == 0) continue;
                for (int k = 0; k < 4; k++) {
                    int nx = cur[0] + dx[k], ny = cur[1] + dy[k];
                    if (nx < 0 || nx >= m || ny < 0 || ny >= n) continue;
                    char c = classroom[nx].charAt(ny);
                    if (c == 'X') continue;
                    int ne = c == 'R' ? energy : cur[3] - 1;
                    int nmask = c == 'L' ? (cur[2] | (1 << id[nx][ny])) : cur[2];
                    if (ne > best[nx][ny][nmask]) { best[nx][ny][nmask] = ne; q.offer(new int[]{nx, ny, nmask, ne}); }
                }
            }
            steps++;
        }
        return -1;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const grid = parseCharGrid(inputs.classroom ?? '', /^[SLRX.]+$/, { maxRows: 5, maxCols: 6 });
    const eRaw = (inputs.energy ?? '').trim();
    if (!grid || !/^\d+$/.test(eRaw)) {
      return makeInvalidFrame('请输入合法的教室网格（含 `S/L/R/X/.`）与正整数能量 `energy`。');
    }
    const energy = Number(eRaw);
    if (energy < 1 || energy > 20) return makeInvalidFrame('能量 `energy` 需在 $1 \\sim 20$ 之间。');

    const m = grid.length;
    const n = grid[0].length;
    const id: number[][] = Array.from({ length: m }, () => Array(n).fill(-1));
    let sx = -1;
    let sy = -1;
    let sCount = 0;
    let cnt = 0;
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        if (grid[i][j] === 'S') {
          sx = i;
          sy = j;
          sCount++;
        } else if (grid[i][j] === 'L') {
          id[i][j] = cnt++;
        }
      }
    }
    if (sCount !== 1 || cnt > 4) {
      return makeInvalidFrame('教室须恰有 $1$ 个起点 `S` 且垃圾 `L` 不超过 $4$ 个。');
    }

    const full = (1 << cnt) - 1;
    const fmtMask = (mask: number) => (cnt === 0 ? '0' : mask.toString(2).padStart(cnt, '0'));
    const steps: V2TraceFrame[] = [];

    const makeRows = (hlCells: [number, number][], tone: 'sky' | 'emerald' | 'pink' = 'sky'): BitStripRow[] => {
      const set = new Set(hlCells.map(([r, c]) => `${r},${c}`));
      return grid.map((rowStr, r) => ({
        label: `行 ${r}`,
        bits: rowStr,
        highlightIndices: rowStr
          .split('')
          .map((_, c) => (set.has(`${r},${c}`) ? c : -1))
          .filter((c) => c >= 0),
        tone,
      }));
    };

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `m=${m}, n=${n}, energy=${energy}`,
        caption: `读入 $${m} \\times ${n}$ 教室网格与满格能量 $E = ${energy}$，准备扫描起点与垃圾并运行状压 BFS。`,
        vars: [
          { name: 'size', value: `${m}×${n}`, changed: true },
          { name: 'energy', value: String(energy), changed: true, tone: 'sky' },
        ],
      },
      visual: gridVisual({
        equationLabel: '教室地图',
        equationTex: `\\text{start}=(${sx},${sy}),\\; E=${energy},\\; L=${cnt}`,
        bitRows: makeRows([[sx, sy]], 'sky'),
      }),
    });

    type State = { x: number; y: number; mask: number; e: number };
    const best: number[][][] = Array.from({ length: m }, () =>
      Array.from({ length: n }, () => Array(full + 1).fill(-1))
    );
    best[sx][sy][0] = energy;
    let q: State[] = [{ x: sx, y: sy, mask: 0, e: energy }];
    let moveSteps = 0;
    let pruned = 0;
    let recharged = 0;

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '编号垃圾与初始化队列',
        lineKey: 'init',
        inlay: `S=(${sx},${sy}), L=${cnt}, full=${fmtMask(full)}`,
        caption: `定位起点 $(${sx}, ${sy})$，共发现 $${cnt}$ 处垃圾（目标掩码 \`${fmtMask(full)}\`）。初始状态入队并置 \`best[${sx}][${sy}][0] = ${energy}\`。`,
        vars: [
          { name: 'start', value: `(${sx},${sy})`, changed: true, tone: 'sky' },
          { name: 'full', value: fmtMask(full), changed: true, tone: 'sky' },
          { name: 'energy', value: String(energy) },
        ],
      },
      visual: gridVisual({
        equationLabel: '初始状态入队',
        equationTex: `\\text{best}[${sx}][${sy}][${fmtMask(0)}] = ${energy},\\quad \\text{full} = ${fmtMask(full)}`,
        bitRows: makeRows([[sx, sy]], 'sky'),
        sequence: [{ value: `(${sx},${sy})`, sub: `m=${fmtMask(0)} e=${energy}`, tone: 'sky', pointer: '起点' }],
        cards: [
          { label: '目标掩码 full', value: fmtMask(full), tone: 'sky' },
          { label: '队列大小', value: '1', tone: 'neutral' },
          { label: '支配剪枝次数', value: '0', tone: 'neutral' },
        ],
      }),
      badges: [{ label: 'steps', value: '0', tone: 'sky' }],
    });

    const DIRS: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    while (q.length > 0) {
      const winState = q.find((s) => s.mask === full);
      if (winState) {
        steps.push({
          debug: {
            stage: 'RETURN',
            stageLabel: '全部清理完成',
            lineKey: 'win',
            inlay: `mask=${fmtMask(full)} @ steps=${moveSteps} → return ${moveSteps}`,
            caption: `在第 $${moveSteps}$ 层状态 $(${winState.x}, ${winState.y})$（剩余能量 $${winState.e}$）首次集齐全部垃圾 \`${fmtMask(full)}\`，最少移动次数为 $${moveSteps}$！`,
            returnValue: String(moveSteps),
            vars: [
              { name: 'pos', value: `(${winState.x},${winState.y})`, tone: 'emerald' },
              { name: 'mask', value: fmtMask(winState.mask), tone: 'emerald' },
              { name: 'steps', value: String(moveSteps), changed: true, tone: 'emerald' },
            ],
          },
          visual: gridVisual({
            equationLabel: '首次集齐全部垃圾',
            equationTex: `\\text{mask} = ${fmtMask(full)} \\implies \\text{return } ${moveSteps}`,
            bitRows: makeRows([[winState.x, winState.y]], 'emerald'),
            sequence: q.slice(0, 6).map((s) => ({
              value: `(${s.x},${s.y})`,
              sub: `m=${fmtMask(s.mask)} e=${s.e}`,
              tone: s.mask === full ? 'emerald' : 'neutral',
              pointer: s.mask === full ? '通关' : undefined,
            })),
            cards: [
              { label: '最少移动步数', value: String(moveSteps), tone: 'emerald' },
              { label: '触发 R 充电', value: `${recharged} 次`, tone: 'sky' },
              { label: '支配剪枝拦截', value: `${pruned} 次`, tone: 'neutral' },
            ],
            isReturn: true,
          }),
          badges: [{ label: 'ans', value: String(moveSteps), tone: 'emerald' }],
        });
        return steps;
      }

      const nxt: State[] = [];
      let layerPruned = 0;
      let layerRecharged = 0;
      let deadEnergy = 0;

      for (const cur of q) {
        if (cur.e === 0) {
          deadEnergy++;
          continue;
        }
        for (const [dx, dy] of DIRS) {
          const nx = cur.x + dx;
          const ny = cur.y + dy;
          if (nx < 0 || nx >= m || ny < 0 || ny >= n) continue;
          const c = grid[nx][ny];
          if (c === 'X') continue;
          const ne = c === 'R' ? energy : cur.e - 1;
          if (c === 'R') {
            layerRecharged++;
            recharged++;
          }
          const nmask = c === 'L' ? cur.mask | (1 << id[nx][ny]) : cur.mask;
          if (ne > best[nx][ny][nmask]) {
            best[nx][ny][nmask] = ne;
            nxt.push({ x: nx, y: ny, mask: nmask, e: ne });
          } else {
            layerPruned++;
            pruned++;
          }
        }
      }

      const nextSteps = moveSteps + 1;
      const frontCells: [number, number][] = nxt.map((s) => [s.x, s.y]);
      const seq: LinearChipItem[] = nxt.slice(0, 6).map((s) => ({
        value: `(${s.x},${s.y})`,
        sub: `m=${fmtMask(s.mask)} e=${s.e}`,
        tone: s.mask === full ? 'emerald' : grid[s.x][s.y] === 'R' ? 'sky' : 'neutral',
        pointer: s.mask === full ? '达标' : grid[s.x][s.y] === 'R' ? '满电' : undefined,
      }));

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `第 ${moveSteps}→${nextSteps} 步扩展`,
          lineKey: nxt.length > 0 ? 'expand' : 'layer',
          inlay: `出队 ${q.length} → 入队 ${nxt.length}（剪枝 ${layerPruned}${layerRecharged > 0 ? `, 充电 ${layerRecharged}` : ''}）`,
          caption: `第 $${moveSteps}$ 层共 $${q.length}$ 个状态向外扩展，生成 $${nxt.length}$ 个严格更优后继状态（支配剪枝拦截 $${layerPruned}$ 次${layerRecharged > 0 ? `，触发 \`R\` 满电重置 $${layerRecharged}$ 次` : ''}${deadEnergy > 0 ? `，$${deadEnergy}$ 个状态因能量耗尽止步` : ''}）。`,
          vars: [
            { name: 'steps', value: `${moveSteps} → ${nextSteps}`, changed: true, tone: 'sky' },
            { name: 'nextQueue', value: String(nxt.length), changed: true },
            { name: 'pruned', value: String(pruned), tone: layerPruned > 0 ? 'pink' : 'neutral' },
          ],
        },
        visual: gridVisual({
          equationLabel: `BFS 第 ${nextSteps} 层波前`,
          equationTex: `\\text{steps}=${nextSteps},\\; |Q|=${nxt.length},\\; \\text{pruned}=${pruned}`,
          bitRows: makeRows(frontCells.length > 0 ? frontCells : [[sx, sy]], frontCells.length > 0 ? 'sky' : 'pink'),
          sequence: seq,
          cards: [
            { label: '当前步数', value: String(nextSteps), tone: 'sky' },
            { label: '下层状态数', value: String(nxt.length), tone: nxt.length > 0 ? 'sky' : 'pink' },
            { label: '累计支配剪枝', value: String(pruned), sub: `R 充电 ${recharged} 次`, tone: 'neutral' },
          ],
        }),
        badges: [
          { label: 'steps', value: String(nextSteps), tone: 'sky' },
          { label: '队列', value: String(nxt.length), tone: nxt.length > 0 ? 'sky' : 'pink' },
        ],
      });

      q = nxt;
      moveSteps = nextSteps;
    }

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '队列耗尽无解',
        lineKey: 'returnFail',
        inlay: 'queue empty → return -1',
        caption: '队列已空，没有任何可行路径能在能量约束下收集全部垃圾，返回 `-1`。',
        returnValue: '-1',
        vars: [{ name: 'return', value: '-1', changed: true, tone: 'pink' }],
      },
      visual: gridVisual({
        equationLabel: '无法完成清理',
        equationTex: 'Q = \\varnothing \\implies \\text{return } -1',
        bitRows: makeRows([], 'pink'),
        cards: [
          { label: '可达状态', value: '已全部探索', tone: 'pink' },
          { label: '返回值', value: '-1', tone: 'pink' },
        ],
        isReturn: true,
      }),
      badges: [{ label: 'ans', value: '-1', tone: 'pink' }],
    });

    return steps;
  },
};

// ============================================================================
// #3619 总价值可以被 K 整除的岛屿数目
// ============================================================================

export const spec3619: V2ProblemSpec = {
  id: 3619,
  archetype: '二维网格洪泛聚合',
  triggerCue:
    '看到「二维网格中正数四连通构成岛屿、统计岛屿总价值能被 $k$ 整除的个数」，优先想到**迭代 BFS/DFS 洪泛连通块 + $64$ 位块和取模判定**。',
  summary:
    '顺序扫描矩阵，遇未访问正数格启动迭代 BFS 洪泛整座岛屿，用 $64$ 位整数累加该岛所有格值；整块遍历结束后判断 `total % k == 0` 即计数加一。',
  timeTex: 'O(mn)',
  spaceTex: 'O(mn)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '递归 DFS 或 $32$ 位整型求和为什么容易踩坑？',
      lead: '题面允许 $m \\cdot n \\le 10^5$ 且单格值高达 $10^6$：蛇形连通块会使递归深度逼近 $10^5$ 触发栈溢出，而整岛总价值最高达 $10^{11}$，直接冲爆 $32$ 位整型。',
      bullets: [
        '另外本题 `0` 为水域、**正数**为陆地，与常见 $0/1$ 网格语义略有不同。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '每个连通块彼此独立：入队前先标已访问防重算',
      lead: '把每个格子至多入队一次、出队累加一次。只要在相邻正数格入队前立刻标记 `seen[nx][ny] = true`，就能杜绝同一格子被多个邻居重复入队。',
      bullets: [
        '整除判定不需要逐格判断，等整座岛屿洪泛结束拿到完整块和 `total` 后判断一次即可。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '迭代 BFS + $64$ 位累加器，$O(mn)$ 线性统计达标岛屿',
      lead: '行主序遍历矩阵，遇 `grid[i][j] > 0 && !seen[i][j]` 即开启一次 BFS 累加该连通块总价值 `total`（`int64` / `long long`），若 `total % k == 0` 则答案加一。',
      formula:
        '\\text{ans} = \\#\\Bigl\\{\\, C \\in \\text{Components}(grid > 0) \\;\\Big|\\; \\Bigl(\\sum_{(x,y) \\in C} \\text{grid}[x][y]\\Bigr) \\bmod k = 0 \\,\\Bigr\\}',
      formulaCaption:
        '每格至多访问一次，总时间严格 $O(mn)$，彻底规避递归爆栈与整型溢出。',
      bullets: [
        '若矩阵全为 $0$，不会触发任何洪泛，直接返回 $0$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '块和溢出 $32$ 位有符号整数',
      detail:
        '单岛总价值最大可达 $10^5 \\times 10^6 = 10^{11} > 2^{31} - 1$，C++/Java/Go 必须使用 $64$ 位整数（或每步增量取模）。',
    },
    {
      label: '忘记「入队前先标记 `seen`」',
      detail:
        '若等到出队时才标记已访问，网格中的矩形区域会导致同一格子被重复入队指数级次，直接超时或爆内存。',
    },
    {
      label: '把陆地条件误写成 `== 1`',
      detail:
        '本题格值可以是任意正整数（如 $2, 5, 7$），判断陆地必须写成 `grid[i][j] > 0`。',
    },
  ],
  statement: {
    description: [
      '给你一个 $m \\times n$ 的非负整数矩阵 `grid` 和一个正整数 `k`。正整数单元格表示陆地，`0` 表示水域，四方向相邻的陆地构成一座岛屿。',
      '一座岛屿的总价值为其包含的所有格值之和。返回总价值能被 `k` 整除的岛屿数量。',
    ],
    examples: [
      { input: 'grid = [[0,2,1,0,0],[0,5,0,0,5],[0,0,1,0,0],[0,1,4,7,0],[0,2,0,0,8]], k = 5', output: '2', explanation: '四座岛屿总价值分别为 $8, 5, 15, 8$，其中 $5$ 与 $15$ 可被 $5$ 整除，共 $2$ 座。' },
      { input: 'grid = [[3,0,3,0],[0,3,0,3],[3,0,3,0]], k = 3', output: '6', explanation: '棋盘格分布的 $6$ 座单格岛价值均为 $3$，全部能被 $3$ 整除。' },
    ],
    constraints: ['$1 \\le m, n \\le 1000$', '$1 \\le m \\cdot n \\le 10^5$', '$0 \\le \\text{grid}[i][j] \\le 10^6$', '$1 \\le k \\le 10^6$'],
  },
  engine: 'grid-2d',
  inputFields: [
    { key: 'grid', label: 'grid', widthClass: 'w-72', placeholder: '0,2,1,0,0; 0,5,0,0,5; ...', maxLength: 90 },
    { key: 'k', label: 'k', widthClass: 'w-16', placeholder: '5', maxLength: 5 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 4岛2达标', inputs: { grid: '0,2,1,0,0; 0,5,0,0,5; 0,0,1,0,0; 0,1,4,7,0; 0,2,0,0,8', k: '5' }, expectedReturn: '2' },
    { id: 'ex2', label: '示例 2 · 棋盘6岛', inputs: { grid: '3,0,3,0; 0,3,0,3; 3,0,3,0', k: '3' }, expectedReturn: '6' },
    { id: 'allZero', label: '全水域 · 0岛', inputs: { grid: '0,0; 0,0', k: '2' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入合法非负整数网格（至多 5×5）及正整数 k。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 9, 15, 23, 27],
      lineMap: {
        entry: 1,
        init: 4,
        startIsland: 9,
        flood: 15,
        judge: 23,
        return: 27,
      },
      code: `func countIslands(grid [][]int, k int) int {
    m, n := len(grid), len(grid[0])
    seen := make([][]bool, m)
    for i := range seen { seen[i] = make([]bool, n) }
    type cell struct{ x, y int }
    ans := 0
    for i := 0; i < m; i++ {
        for j := 0; j < n; j++ {
            if grid[i][j] > 0 && !seen[i][j] {
                total := int64(0)
                q := []cell{{i, j}}
                seen[i][j] = true
                for len(q) > 0 {
                    c := q[0]; q = q[1:]
                    total += int64(grid[c.x][c.y])
                    for _, d := range [4][2]int{{1,0},{-1,0},{0,1},{0,-1}} {
                        nx, ny := c.x+d[0], c.y+d[1]
                        if 0 <= nx && nx < m && 0 <= ny && ny < n && grid[nx][ny] > 0 && !seen[nx][ny] {
                            seen[nx][ny] = true; q = append(q, cell{nx, ny})
                        }
                    }
                }
                if total%int64(k) == 0 { ans++ }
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
      breakpoints: [4, 8, 13, 18, 19],
      lineMap: {
        entry: 2,
        init: 4,
        startIsland: 8,
        flood: 13,
        judge: 18,
        return: 19,
      },
      code: `class Solution:
    def countIslands(self, grid: List[List[int]], k: int) -> int:
        m, n = len(grid), len(grid[0])
        seen = [[False] * n for _ in range(m)]
        ans = 0
        for i in range(m):
            for j in range(n):
                if grid[i][j] > 0 and not seen[i][j]:
                    total, q = 0, deque([(i, j)])
                    seen[i][j] = True
                    while q:
                        x, y = q.popleft()
                        total += grid[x][y]
                        for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                            if 0 <= nx < m and 0 <= ny < n and grid[nx][ny] > 0 and not seen[nx][ny]:
                                seen[nx][ny] = True
                                q.append((nx, ny))
                    if total % k == 0: ans += 1
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 9, 14, 22, 24],
      lineMap: {
        entry: 3,
        init: 5,
        startIsland: 9,
        flood: 14,
        judge: 22,
        return: 24,
      },
      code: `class Solution {
public:
    int countIslands(vector<vector<int>>& grid, int k) {
        int m = grid.size(), n = grid[0].size(), ans = 0;
        vector<vector<char>> seen(m, vector<char>(n, 0));
        int dirs[4][2] = {{1,0},{-1,0},{0,1},{0,-1}};
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j] > 0 && !seen[i][j]) {
                    long long total = 0;
                    queue<pair<int,int>> q; seen[i][j] = 1; q.emplace(i, j);
                    while (!q.empty()) {
                        auto [x, y] = q.front(); q.pop();
                        total += grid[x][y];
                        for (auto& d : dirs) {
                            int nx = x + d[0], ny = y + d[1];
                            if (nx >= 0 && nx < m && ny >= 0 && ny < n && grid[nx][ny] > 0 && !seen[nx][ny]) {
                                seen[nx][ny] = 1; q.emplace(nx, ny);
                            }
                        }
                    }
                    if (total % k == 0) ++ans;
                }
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 8, 13, 21, 25],
      lineMap: {
        entry: 2,
        init: 4,
        startIsland: 8,
        flood: 13,
        judge: 21,
        return: 25,
      },
      code: `class Solution {
    public int countIslands(int[][] grid, int k) {
        int m = grid.length, n = grid[0].length, ans = 0;
        boolean[][] seen = new boolean[m][n];
        int[][] dirs = {{1,0},{-1,0},{0,1},{0,-1}};
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] > 0 && !seen[i][j]) {
                    long total = 0;
                    Deque<int[]> q = new ArrayDeque<>(); seen[i][j] = true; q.offer(new int[]{i, j});
                    while (!q.isEmpty()) {
                        int[] c = q.poll();
                        total += grid[c[0]][c[1]];
                        for (int[] d : dirs) {
                            int nx = c[0] + d[0], ny = c[1] + d[1];
                            if (0 <= nx && nx < m && 0 <= ny && ny < n && grid[nx][ny] > 0 && !seen[nx][ny]) {
                                seen[nx][ny] = true; q.offer(new int[]{nx, ny});
                            }
                        }
                    }
                    if (total % k == 0) ans++;
                }
            }
        }
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const grid = parseIntGrid(inputs.grid ?? '', { maxRows: 5, maxCols: 5, minVal: 0, maxVal: 99 });
    const kRaw = (inputs.k ?? '').trim();
    if (!grid || !/^\d+$/.test(kRaw)) return makeInvalidFrame('请输入合法非负整数网格（至多 $5 \\times 5$）与正整数 $k$。');
    const k = Number(kRaw);
    if (k < 1 || k > 10000) return makeInvalidFrame('除数 $k$ 需为 $1 \\sim 10000$ 的正整数。');

    const m = grid.length;
    const n = grid[0].length;
    const seen: boolean[][] = Array.from({ length: m }, () => Array(n).fill(false));
    const steps: V2TraceFrame[] = [];
    const islands: { id: number; sum: number; ok: boolean; cells: [number, number][] }[] = [];

    const makeRows = (hlCells: [number, number][], tone: 'sky' | 'emerald' | 'pink' = 'sky'): BitStripRow[] => {
      const set = new Set(hlCells.map(([r, c]) => `${r},${c}`));
      return grid.map((row, r) => ({
        label: `行 ${r}`,
        bits: row.map((v) => (v === 0 ? '.' : v <= 9 ? String(v) : '+')).join(''),
        highlightIndices: row.map((_, c) => (set.has(`${r},${c}`) ? c : -1)).filter((c) => c >= 0),
        tone,
        note: `[${row.join(',')}]`,
      }));
    };

    const makeIslandSeq = (): LinearChipItem[] =>
      islands.map((isl) => ({
        value: String(isl.sum),
        sub: isl.ok ? `#${isl.id} ÷${k} ✓` : `#${isl.id} 余${isl.sum % k}`,
        tone: isl.ok ? 'emerald' : 'pink',
      }));

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `m = ${m}, n = ${n}, k = ${k}`,
        caption: `读入 $${m} \\times ${n}$ 网格与除数 $k = ${k}$（\`0\` 为水域，正数为陆地），准备逐岛洪泛求和。`,
        vars: [
          { name: 'size', value: `${m}×${n}`, changed: true },
          { name: 'k', value: String(k), changed: true, tone: 'sky' },
        ],
      },
      visual: gridVisual({
        equationLabel: '输入网格与除数',
        equationTex: `m = ${m},\\; n = ${n},\\; k = ${k}`,
        bitRows: makeRows([], 'sky'),
      }),
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化访问矩阵',
        lineKey: 'init',
        inlay: 'seen = false, ans = 0',
        caption: '分配 `seen` 标记矩阵并将答案 `ans` 归零，随后按行主序寻找尚未访问的正数陆地格。',
        vars: [{ name: 'ans', value: '0', changed: true, tone: 'sky' }],
      },
      visual: gridVisual({
        equationLabel: '整除判定准则',
        equationTex: `\\Bigl(\\sum_{(x,y) \\in C} \\text{grid}[x][y]\\Bigr) \\bmod ${k} = 0`,
        bitRows: makeRows([], 'sky'),
        cards: [
          { label: '除数 k', value: String(k), tone: 'sky' },
          { label: '已达标岛屿 ans', value: '0', tone: 'emerald' },
        ],
      }),
    });

    const DIRS: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let ans = 0;

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        if (grid[i][j] <= 0 || seen[i][j]) continue;
        const islId = islands.length + 1;
        seen[i][j] = true;
        const q: [number, number][] = [[i, j]];
        const cells: [number, number][] = [];
        let total = 0;

        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `发现岛 #${islId}`,
            lineKey: 'startIsland',
            inlay: `起点 (${i},${j}), val=${grid[i][j]}`,
            caption: `在 $(${i}, ${j})$ 发现未访问陆地（格值 $${grid[i][j]}$），先标 \`seen\` 再入队，启动第 $${islId}$ 座岛屿的 BFS 洪泛。`,
            vars: [
              { name: 'island', value: `#${islId}`, changed: true, tone: 'sky' },
              { name: 'start', value: `(${i},${j}) = ${grid[i][j]}`, changed: true },
              { name: 'ans', value: String(ans) },
            ],
          },
          visual: gridVisual({
            equationLabel: `岛 #${islId} 洪泛起点`,
            equationTex: `\\text{start} = (${i}, ${j}),\\; \\text{val} = ${grid[i][j]}`,
            bitRows: makeRows([[i, j]], 'sky'),
            sequence: makeIslandSeq(),
          }),
        });

        while (q.length > 0) {
          const [x, y] = q.shift()!;
          cells.push([x, y]);
          total += grid[x][y];
          for (const [dx, dy] of DIRS) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < m && ny >= 0 && ny < n && grid[nx][ny] > 0 && !seen[nx][ny]) {
              seen[nx][ny] = true;
              q.push([nx, ny]);
            }
          }
        }

        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `洪泛岛 #${islId}`,
            lineKey: 'flood',
            inlay: `${cells.length} 格, total = ${total}`,
            caption: `岛 #${islId} 洪泛完毕：共连通 $${cells.length}$ 个陆地格，累加总价值 $\\text{total} = ${total}$。`,
            vars: [
              { name: 'cells', value: `${cells.length} 格`, changed: true },
              { name: 'total', value: String(total), changed: true, tone: 'sky' },
              { name: `total % ${k}`, value: String(total % k) },
            ],
          },
          visual: gridVisual({
            equationLabel: `岛 #${islId} 连通块求和`,
            equationTex: `\\text{total} = ${cells.map(([r, c]) => grid[r][c]).join(' + ')} = ${total}`,
            bitRows: makeRows(cells, 'sky'),
            sequence: makeIslandSeq(),
            cards: [
              { label: '岛屿格数', value: String(cells.length), tone: 'sky' },
              { label: '总价值 total', value: String(total), tone: 'sky' },
              { label: `余数 mod ${k}`, value: String(total % k), tone: total % k === 0 ? 'emerald' : 'pink' },
            ],
          }),
        });

        const ok = total % k === 0;
        if (ok) ans++;
        islands.push({ id: islId, sum: total, ok, cells });

        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: ok ? `岛 #${islId} 达标 ✓` : `岛 #${islId} 不整除 ✗`,
            lineKey: 'judge',
            inlay: `${total} % ${k} = ${total % k} → ans = ${ans}`,
            caption: ok
              ? `判定岛 #${islId}：$${total} \\bmod ${k} = 0$，可被 $${k}$ 整除，计数 \`ans\` 增至 $${ans}$。`
              : `判定岛 #${islId}：$${total} \\bmod ${k} = ${total % k} \\ne 0$，不可整除，\`ans\` 保持 $${ans}$。`,
            vars: [
              { name: 'total', value: String(total) },
              { name: 'divisible', value: String(ok), changed: true, tone: ok ? 'emerald' : 'pink' },
              { name: 'ans', value: String(ans), changed: ok, tone: ok ? 'emerald' : 'neutral' },
            ],
          },
          visual: gridVisual({
            equationLabel: `岛 #${islId} 整除判定`,
            equationTex: `${total} \\bmod ${k} = ${total % k} \\implies ${ok ? '\\text{ans} \\leftarrow ' + ans : '\\text{跳过}'}`,
            bitRows: makeRows(cells, ok ? 'emerald' : 'pink'),
            sequence: makeIslandSeq(),
            cards: [
              { label: `岛 #${islId} 总价值`, value: String(total), tone: ok ? 'emerald' : 'pink' },
              { label: '已扫描岛数', value: String(islands.length), tone: 'neutral' },
              { label: '达标岛屿 ans', value: String(ans), tone: 'emerald' },
            ],
          }),
          badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }],
        });
      }
    }

    const okCells = islands.filter((isl) => isl.ok).flatMap((isl) => isl.cells);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ans}`,
        caption: `全图共扫描 $${islands.length}$ 座岛屿，其中 $${ans}$ 座总价值可被 $${k}$ 整除，返回 $${ans}$。`,
        returnValue: String(ans),
        vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
      },
      visual: gridVisual({
        equationLabel: '最终结果',
        equationTex: `\\text{return } ${ans}`,
        bitRows: makeRows(okCells, 'emerald'),
        sequence: makeIslandSeq(),
        cards: [
          { label: '岛屿总数', value: String(islands.length), tone: 'neutral' },
          { label: `可被 ${k} 整除`, value: String(ans), tone: 'emerald' },
        ],
        isReturn: true,
      }),
      badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }],
    });

    return steps;
  },
};
