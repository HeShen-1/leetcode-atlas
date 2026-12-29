import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export const CODE_SPECS_1254: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [7, 19, 26, 29],
    lineMap: {
      entry: 1,
      init: 2,
      p1Scan: 16,
      p1FloodStart: 19,
      p1FloodStep: 7,
      p2Scan: 24,
      p2Count: 26,
      p2FloodStep: 7,
      return: 29,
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
      p1Scan: 14,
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
    breakpoints: [9, 21, 25, 26],
    lineMap: {
      entry: 3,
      init: 4,
      p1Scan: 19,
      p1FloodStart: 21,
      p1FloodStep: 9,
      p2Scan: 23,
      p2Count: 25,
      p2FloodStep: 9,
      return: 26,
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
    breakpoints: [8, 15, 20, 26],
    lineMap: {
      entry: 2,
      init: 3,
      p1Scan: 5,
      p1FloodStart: 8,
      p1FloodStep: 26,
      p2Scan: 12,
      p2Count: 15,
      p2FloodStep: 26,
      return: 20,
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

export interface GridPreset1254 {
  id: string;
  label: string;
  grid: number[][];
}

export const PRESETS_1254: GridPreset1254[] = [
  {
    id: 'ex1',
    label: '示例 1',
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
    label: '示例 2',
    grid: [
      [0, 0, 1, 0, 0],
      [0, 1, 0, 1, 0],
      [0, 1, 1, 1, 0],
    ],
  },
  {
    id: 'custom',
    label: '双岛对照',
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
  islandIds: number[][];
  cursor: [number, number] | null;
  pulseCells: [number, number][];
  queue: [number, number][];
  phase: 0 | 1 | 2 | 3;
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
          .slice(0, 3)
          .map(([r, c]) => `(${r},${c})`)
          .join(', ')}${q.length > 3 ? `, +${q.length - 3}` : ''}]`;

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '入口',
      lineKey: 'entry',
      inlay: `m = ${m}, n = ${n}`,
      caption: `读入 $${m} \\times ${n}$ 网格（$0$ 为陆地，$1$ 为水域），准备分两阶段洪泛。`,
      vars: [
        { name: 'm', value: String(m), changed: true },
        { name: 'n', value: String(n), changed: true },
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

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '第一阶段',
      lineKey: 'p1Scan',
      inlay: '扫描四条外边界',
      caption: '第一阶段：扫描矩阵四条边界上的陆地，优先淹没所有触边连通块。',
      vars: [
        { name: 'excluded', value: '0', changed: true },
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
          stageLabel: '排除触边',
          lineKey: 'p1FloodStart',
          inlay: `flood(${r}, ${c})`,
          caption: `边界 $(${r}, ${c})$ 发现触边陆地，启动波前淹没将其整块排除。`,
          vars: [
            { name: '(r, c)', value: `(${r}, ${c})`, changed: true },
            { name: 'q', value: formatQueue(frontier), changed: true },
            { name: 'excluded', value: String(excludedCount), changed: true },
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
              stageLabel: '排除触边',
              lineKey: 'p1FloodStep',
              inlay: `淹没 ${nextWave.length} 格`,
              caption: `触边洪泛扩散至相邻 ${nextWave.length} 格，累计排除 ${excludedCount} 个触边陆地格。`,
              vars: [
                { name: 'q', value: formatQueue(nextWave), changed: true },
                { name: 'excluded', value: String(excludedCount), changed: true },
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

  steps.push({
    debug: {
      stage: 'PHASE2',
      stageLabel: '第二阶段',
      lineKey: 'p2Scan',
      inlay: 'ans = 0, 扫描内部网格',
      caption: '第二阶段：触边陆地已全部排除，内部残留的每个 $0$ 连通块均为封闭岛。',
      vars: [
        { name: 'excluded', value: String(excludedCount) },
        { name: 'ans', value: '0', changed: true },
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
          stageLabel: `封闭岛 #${ans}`,
          lineKey: 'p2Count',
          inlay: `ans = ${ans}, flood(${r}, ${c})`,
          caption: `内部 $(${r}, ${c})$ 发现第 ${ans} 座封闭岛，计数增至 ${ans} 并开始标记整岛。`,
          vars: [
            { name: '(r, c)', value: `(${r}, ${c})`, changed: true },
            { name: 'ans', value: String(ans), changed: true },
            { name: 'q', value: formatQueue(frontier), changed: true },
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
              stageLabel: `封闭岛 #${ans}`,
              lineKey: 'p2FloodStep',
              inlay: `岛 #${ans} 纳入 ${nextWave.length} 格`,
              caption: `封闭岛 #${ans} 波前扩展 ${nextWave.length} 格，整块标记完毕后避免重复计数。`,
              vars: [
                { name: 'q', value: formatQueue(nextWave), changed: true },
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

      for (const [ir, ic] of islandCells) {
        states[ir][ic] = 'closed_done';
      }

      steps.push({
        debug: {
          stage: 'PHASE2',
          stageLabel: `确认 #${ans}`,
          lineKey: 'p2Count',
          inlay: `岛 #${ans} 确认 (${islandCells.length} 格)`,
          caption: `封闭岛 #${ans}（共 ${islandCells.length} 格）完全被水域包围，确认计入答案。`,
          vars: [
            { name: 'island', value: `#${ans}`, changed: true },
            { name: 'size', value: String(islandCells.length), changed: true },
            { name: 'ans', value: String(ans) },
          ],
        },
        visual: {
          m,
          n,
          states: cloneStates(),
          islandIds: cloneIslands(),
          cursor: null,
          pulseCells: islandCells,
          queue: [],
          phase: 2,
          ans,
          excludedCount,
        },
      });
    }
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `扫描完成，共排除 ${excludedCount} 个触边陆地格，确认 ${ans} 座封闭岛屿。`,
      vars: [
        { name: 'excluded', value: String(excludedCount) },
        { name: 'ans', value: String(ans), changed: true },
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
