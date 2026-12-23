import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export const CODE_SPECS_1254: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [7, 17, 23, 28],
    lineMap: {
      entry: 1,
      init: 2,
      p1Scan: 15,
      p1FloodStart: 17,
      p1FloodStep: 7,
      p2Scan: 21,
      p2Count: 23,
      p2FloodStep: 7,
      return: 28,
    },
    code: `func closedIsland(grid [][]int) int {
    m, n := len(grid), len(grid[0])
    flood := func(sr, sc int) {
        q := [][2]int{{sr, sc}}
        grid[sr][sc] = 1
        for len(q) > 0 {
            cur := q[0]; q = q[1:]
            for _, d := range [4][2]int{{1,0},{-1,0},{0,1},{0,-1}} {
                nr, nc := cur[0]+d[0], cur[1]+d[1]
                if nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 0 {
                    grid[nr][nc] = 1; q = append(q, [2]int{nr, nc})
                }
            }
        }
    }
    for r := 0; r < m; r++ {
        for c := 0; c < n; c++ {
            if (r == 0 || r == m-1 || c == 0 || c == n-1) && grid[r][c] == 0 {
                flood(r, c)
            }
        }
    }
    ans := 0
    for r := 1; r < m-1; r++ {
        for c := 1; c < n-1; c++ {
            if grid[r][c] == 0 { ans++; flood(r, c) }
        }
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [8, 17, 22, 24],
    lineMap: {
      entry: 2,
      init: 3,
      p1Scan: 15,
      p1FloodStart: 17,
      p1FloodStep: 8,
      p2Scan: 19,
      p2Count: 22,
      p2FloodStep: 8,
      return: 24,
    },
    code: `class Solution:
    def closedIsland(self, grid: List[List[int]]) -> int:
        m, n = len(grid), len(grid[0])
        def flood(sr: int, sc: int) -> None:
            q = deque([(sr, sc)])
            grid[sr][sc] = 1
            while q:
                r, c = q.popleft()
                for nr, nc in ((r+1,c),(r-1,c),(r,c+1),(r,c-1)):
                    if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] == 0:
                        grid[nr][nc] = 1
                        q.append((nr, nc))

        for r in range(m):
            for c in range(n):
                if (r in (0, m - 1) or c in (0, n - 1)) and grid[r][c] == 0:
                    flood(r, c)
        ans = 0
        for r in range(1, m - 1):
            for c in range(1, n - 1):
                if grid[r][c] == 0:
                    ans += 1
                    flood(r, c)
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [9, 19, 25, 29],
    lineMap: {
      entry: 3,
      init: 4,
      p1Scan: 17,
      p1FloodStart: 19,
      p1FloodStep: 9,
      p2Scan: 22,
      p2Count: 25,
      p2FloodStep: 9,
      return: 29,
    },
    code: `class Solution {
public:
    int closedIsland(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size();
        auto flood = [&](int sr, int sc) {
            queue<pair<int,int>> q; q.push({sr, sc});
            grid[sr][sc] = 1;
            while (!q.empty()) {
                auto [r, c] = q.front(); q.pop();
                static int dir[4][2] = {{1,0},{-1,0},{0,1},{0,-1}};
                for (auto& d : dir) {
                    int nr = r + d[0], nc = c + d[1];
                    if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 0) {
                        grid[nr][nc] = 1; q.push({nr, nc});
                    }
                }
            }
        };
        for (int r = 0; r < m; ++r)
            for (int c = 0; c < n; ++c)
                if ((r==0||r==m-1||c==0||c==n-1) && grid[r][c]==0) flood(r, c);
        int ans = 0;
        for (int r = 1; r < m - 1; ++r)
            for (int c = 1; c < n - 1; ++c)
                if (grid[r][c] == 0) { ++ans; flood(r, c); }
        return ans;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [8, 17, 22, 26],
    lineMap: {
      entry: 2,
      init: 3,
      p1Scan: 15,
      p1FloodStart: 17,
      p1FloodStep: 8,
      p2Scan: 20,
      p2Count: 22,
      p2FloodStep: 8,
      return: 26,
    },
    code: `class Solution {
    public int closedIsland(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        int[][] dirs = {{1,0},{-1,0},{0,1},{0,-1}};
        for (int r = 0; r < m; r++) {
            for (int c = 0; c < n; c++) {
                if ((r==0||r==m-1||c==0||c==n-1) && grid[r][c] == 0)
                    flood(grid, r, c, dirs);
            }
        }
        int ans = 0;
        for (int r = 1; r < m - 1; r++) {
            for (int c = 1; c < n - 1; c++) {
                if (grid[r][c] == 0) {
                    ans++;
                    flood(grid, r, c, dirs);
                }
            }
        }
        return ans;
    }
    private void flood(int[][] g, int sr, int sc, int[][] dirs) {
        Queue<int[]> q = new ArrayDeque<>();
        q.offer(new int[]{sr, sc}); g[sr][sc] = 1;
        while (!q.isEmpty()) {
            int[] cur = q.poll();
            for (int[] d : dirs) {
                int nr = cur[0] + d[0], nc = cur[1] + d[1];
                if (nr >= 0 && nr < g.length && nc >= 0 && nc < g[0].length && g[nr][nc] == 0) {
                    g[nr][nc] = 1; q.offer(new int[]{nr, nc});
                }
            }
        }
    }
}`,
  },
];

// Fix Java lineMap to match exact lines above
CODE_SPECS_1254[3].lineMap = {
  entry: 2,
  init: 3,
  p1Scan: 5,
  p1FloodStart: 8,
  p1FloodStep: 26,
  p2Scan: 12,
  p2Count: 15,
  p2FloodStep: 26,
  return: 20,
};
CODE_SPECS_1254[3].breakpoints = [8, 15, 20, 26];

// Also fix Go & C++ exact lines
CODE_SPECS_1254[0].lineMap = {
  entry: 1,
  init: 2,
  p1Scan: 16,
  p1FloodStart: 19,
  p1FloodStep: 7,
  p2Scan: 24,
  p2Count: 26,
  p2FloodStep: 7,
  return: 29,
};
CODE_SPECS_1254[0].breakpoints = [7, 19, 26, 29];

CODE_SPECS_1254[2].lineMap = {
  entry: 3,
  init: 4,
  p1Scan: 19,
  p1FloodStart: 21,
  p1FloodStep: 9,
  p2Scan: 23,
  p2Count: 25,
  p2FloodStep: 9,
  return: 26,
};
CODE_SPECS_1254[2].breakpoints = [9, 21, 25, 26];

export interface GridPreset1254 {
  id: string;
  label: string;
  desc: string;
  grid: number[][];
}

export const PRESETS_1254: GridPreset1254[] = [
  {
    id: 'ex1',
    label: '示例 1 (5×8)',
    desc: '经典两岛 + 右侧贴边长条',
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 0],
      [1, 0, 0, 0, 0, 1, 1, 0],
      [1, 0, 1, 0, 1, 1, 1, 0],
      [1, 0, 0, 0, 0, 1, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 0],
    ],
  },
  {
    id: 'ex2',
    label: '示例 2 (3×5)',
    desc: '四角贴边排除，仅中心 1 岛',
    grid: [
      [0, 0, 1, 0, 0],
      [0, 1, 0, 1, 0],
      [0, 1, 1, 1, 0],
    ],
  },
  {
    id: 'custom',
    label: '双岛对照 (5×6)',
    desc: '2 处触边陆地 + 2 座封闭岛',
    grid: [
      [1, 1, 1, 1, 1, 0],
      [1, 0, 0, 1, 1, 0],
      [1, 0, 1, 0, 1, 1],
      [1, 1, 1, 0, 1, 1],
      [0, 0, 1, 1, 1, 1],
    ],
  },
];

export type CellVisualState = 'water' | 'land' | 'border_flooded' | 'closed_active' | 'closed_done';

export interface Trace1254Visual {
  m: number;
  n: number;
  states: CellVisualState[][];
  islandIds: number[][]; // 0 if not part of a closed island
  cursor: [number, number] | null;
  pulseCells: [number, number][];
  queue: [number, number][];
  phase: 0 | 1 | 2 | 3; // 0=init, 1=border flood, 2=closed discovery, 3=return
  ans: number;
  excludedCount: number;
}

export interface Trace1254Step {
  debug: DebuggerStep;
  visual: Trace1254Visual;
}

const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export function generateTrace1254(inputGrid: number[][]): Trace1254Step[] {
  const m = inputGrid.length;
  const n = inputGrid[0]?.length ?? 0;
  const work = inputGrid.map((row) => [...row]);
  const states: CellVisualState[][] = work.map((row) =>
    row.map((v) => (v === 0 ? 'land' : 'water'))
  );
  const islandIds: number[][] = Array.from({ length: m }, () => Array(n).fill(0));
  const steps: Trace1254Step[] = [];

  let ans = 0;
  let excludedCount = 0;

  const cloneStates = () => states.map((row) => [...row]);
  const cloneIslands = () => islandIds.map((row) => [...row]);

  const formatQueue = (q: [number, number][]) =>
    q.length === 0
      ? '[]'
      : `[${q
          .slice(0, 4)
          .map(([r, c]) => `(${r},${c})`)
          .join(', ')}${q.length > 4 ? `, +${q.length - 4}` : ''}]`;

  // 1. ENTRY
  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: 'INPUT · ENTRY',
      lineKey: 'entry',
      inlay: `grid = ${m}×${n}`,
      caption: `进入 closedIsland(grid)，网格尺寸 ${m}×${n}（0=陆地，1=水域）。`,
      vars: [
        { name: 'm', value: String(m), changed: true, tone: 'sky' },
        { name: 'n', value: String(n), changed: true, tone: 'sky' },
      ],
    },
    visual: {
      m,
      n,
      states: cloneStates(),
      islandIds: cloneIslands(),
      cursor: null,
      pulseCells: [],
      queue: [],
      phase: 0,
      ans: 0,
      excludedCount: 0,
    },
  });

  // 2. INIT
  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: 'PHASE 1 · 边界扫描',
      lineKey: 'p1Scan',
      inlay: `扫描四条边 (0 / ${m - 1} 行, 0 / ${n - 1} 列)`,
      caption: '第 1 阶段：巡检四条边界上的陆地 (0)，凡触边连通块必不封闭，优先洪泛排除。',
      vars: [
        { name: 'phase', value: '1 (边界排除)', changed: true, tone: 'pink' },
        { name: 'excluded', value: '0' },
        { name: 'ans', value: '0' },
      ],
    },
    visual: {
      m,
      n,
      states: cloneStates(),
      islandIds: cloneIslands(),
      cursor: [0, 0],
      pulseCells: [],
      queue: [],
      phase: 1,
      ans: 0,
      excludedCount: 0,
    },
  });

  // PHASE 1: Border flood-fill (BFS wave-by-wave for crisp wavefront visualization)
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      const isBorder = r === 0 || r === m - 1 || c === 0 || c === n - 1;
      if (!isBorder || work[r][c] !== 0) continue;

      work[r][c] = 1;
      states[r][c] = 'border_flooded';
      excludedCount++;
      let frontier: [number, number][] = [[r, c]];

      steps.push({
        debug: {
          stage: 'PHASE1',
          stageLabel: 'PHASE 1 · 触边排除',
          lineKey: 'p1FloodStart',
          inlay: `grid[${r}][${c}] == 0 → flood(${r}, ${c})`,
          caption: `边界 (${r}, ${c}) 发现触边陆地！启动洪泛将其所在连通块全部标记排除。`,
          vars: [
            { name: '(r, c)', value: `(${r}, ${c})`, changed: true, tone: 'pink' },
            { name: 'queue', value: formatQueue(frontier), changed: true, tone: 'pink' },
            { name: 'excluded', value: String(excludedCount), changed: true, tone: 'pink' },
            { name: 'ans', value: String(ans) },
          ],
        },
        visual: {
          m,
          n,
          states: cloneStates(),
          islandIds: cloneIslands(),
          cursor: [r, c],
          pulseCells: [[r, c]],
          queue: [...frontier],
          phase: 1,
          ans,
          excludedCount,
        },
      });

      while (frontier.length > 0) {
        const nextWave: [number, number][] = [];
        for (const [cr, cc] of frontier) {
          for (const [dr, dc] of DIRS) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < m && nc >= 0 && nc < n && work[nr][nc] === 0) {
              work[nr][nc] = 1;
              states[nr][nc] = 'border_flooded';
              excludedCount++;
              nextWave.push([nr, nc]);
            }
          }
        }
        if (nextWave.length > 0) {
          steps.push({
            debug: {
              stage: 'PHASE1',
              stageLabel: 'PHASE 1 · 波前扩散',
              lineKey: 'p1FloodStep',
              inlay: `扩散淹没 ${nextWave.length} 格 → ${formatQueue(nextWave)}`,
              caption: `触边洪泛向外扩散一圈，淹没 ${nextWave.length} 个相邻陆地格，共排除 ${excludedCount} 格。`,
              vars: [
                { name: 'wave', value: `${nextWave.length} 格`, changed: true, tone: 'pink' },
                { name: 'queue', value: formatQueue(nextWave), changed: true, tone: 'pink' },
                { name: 'excluded', value: String(excludedCount), changed: true, tone: 'pink' },
                { name: 'ans', value: String(ans) },
              ],
            },
            visual: {
              m,
              n,
              states: cloneStates(),
              islandIds: cloneIslands(),
              cursor: nextWave[0],
              pulseCells: nextWave,
              queue: [...nextWave],
              phase: 1,
              ans,
              excludedCount,
            },
          });
        }
        frontier = nextWave;
      }
    }
  }

  // PHASE 2: Interior scan & closed island flood
  steps.push({
    debug: {
      stage: 'PHASE2',
      stageLabel: 'PHASE 2 · 内部计数',
      lineKey: 'p2Scan',
      inlay: `ans = 0, 扫描内部 [1..${Math.max(1, m - 2)}]×[1..${Math.max(1, n - 2)}]`,
      caption: '第 2 阶段：所有触边陆地已清空！内部残留的每个 0 连通块必为独立封闭岛屿。',
      vars: [
        { name: 'phase', value: '2 (封闭岛计数)', changed: true, tone: 'sky' },
        { name: 'excluded', value: String(excludedCount) },
        { name: 'ans', value: '0', changed: true, tone: 'sky' },
      ],
    },
    visual: {
      m,
      n,
      states: cloneStates(),
      islandIds: cloneIslands(),
      cursor: m > 2 && n > 2 ? [1, 1] : null,
      pulseCells: [],
      queue: [],
      phase: 2,
      ans: 0,
      excludedCount,
    },
  });

  for (let r = 1; r < m - 1; r++) {
    for (let c = 1; c < n - 1; c++) {
      if (work[r][c] !== 0) continue;

      ans++;
      const islandCells: [number, number][] = [[r, c]];
      work[r][c] = 1;
      states[r][c] = 'closed_active';
      islandIds[r][c] = ans;
      let frontier: [number, number][] = [[r, c]];

      steps.push({
        debug: {
          stage: 'PHASE2',
          stageLabel: `PHASE 2 · 封闭岛 #${ans}`,
          lineKey: 'p2Count',
          inlay: `ans++ → ${ans}, flood(${r}, ${c})`,
          caption: `内部 (${r}, ${c}) 发现第 ${ans} 座封闭岛！计数 ans 增至 ${ans}，开始洪泛标记整岛。`,
          vars: [
            { name: '(r, c)', value: `(${r}, ${c})`, changed: true, tone: 'sky' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            { name: 'queue', value: formatQueue(frontier), changed: true, tone: 'sky' },
          ],
        },
        visual: {
          m,
          n,
          states: cloneStates(),
          islandIds: cloneIslands(),
          cursor: [r, c],
          pulseCells: [[r, c]],
          queue: [...frontier],
          phase: 2,
          ans,
          excludedCount,
        },
      });

      while (frontier.length > 0) {
        const nextWave: [number, number][] = [];
        for (const [cr, cc] of frontier) {
          for (const [dr, dc] of DIRS) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < m && nc >= 0 && nc < n && work[nr][nc] === 0) {
              work[nr][nc] = 1;
              states[nr][nc] = 'closed_active';
              islandIds[nr][nc] = ans;
              islandCells.push([nr, nc]);
              nextWave.push([nr, nc]);
            }
          }
        }
        if (nextWave.length > 0) {
          steps.push({
            debug: {
              stage: 'PHASE2',
              stageLabel: `PHASE 2 · 岛 #${ans} 洪泛`,
              lineKey: 'p2FloodStep',
              inlay: `纳入 ${nextWave.length} 格 → 岛 #${ans} 面积 ${islandCells.length}`,
              caption: `封闭岛 #${ans} 波前扩展 ${nextWave.length} 格，避免后续重复计数。`,
              vars: [
                { name: 'island', value: `#${ans} (${islandCells.length} 格)`, changed: true, tone: 'sky' },
                { name: 'queue', value: formatQueue(nextWave), changed: true, tone: 'sky' },
                { name: 'ans', value: String(ans) },
              ],
            },
            visual: {
              m,
              n,
              states: cloneStates(),
              islandIds: cloneIslands(),
              cursor: nextWave[0],
              pulseCells: nextWave,
              queue: [...nextWave],
              phase: 2,
              ans,
              excludedCount,
            },
          });
        }
        frontier = nextWave;
      }

      // Confirm island cells as emerald done
      for (const [ir, ic] of islandCells) {
        states[ir][ic] = 'closed_done';
      }
    }
  }

  // RETURN
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: 'OUTPUT · RETURN',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `两阶段扫描结束，共排除 ${excludedCount} 个触边陆地格，确认 ${ans} 座封闭岛屿。`,
      vars: [
        { name: 'excluded', value: String(excludedCount) },
        { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
      ],
      returnValue: String(ans),
    },
    visual: {
      m,
      n,
      states: cloneStates(),
      islandIds: cloneIslands(),
      cursor: null,
      pulseCells: [],
      queue: [],
      phase: 3,
      ans,
      excludedCount,
    },
  });

  return steps;
}
