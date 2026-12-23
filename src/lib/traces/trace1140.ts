import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export const CODE_SPECS_1140: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 13, 18, 23],
    lineMap: {
      entry: 1,
      suffix: 5,
      initDp: 8,
      takeAll: 13,
      tryX: 18,
      commitCell: 19,
      return: 23,
    },
    code: `func stoneGameII(piles []int) int {
    n := len(piles)
    suffix := make([]int, n+1)
    for i := n - 1; i >= 0; i-- {
        suffix[i] = suffix[i+1] + piles[i]
    }
    dp := make([][]int, n+1)
    for i := range dp { dp[i] = make([]int, n+1) }

    for i := n - 1; i >= 0; i-- {
        for m := 1; m <= n; m++ {
            if i+2*m >= n {
                dp[i][m] = suffix[i]
                continue
            }
            for x := 1; x <= 2*m; x++ {
                nm := max(m, x)
                cand := suffix[i] - dp[i+x][nm]
                if cand > dp[i][m] { dp[i][m] = cand }
            }
        }
    }
    return dp[0][1]
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [6, 12, 16, 18],
    lineMap: {
      entry: 2,
      suffix: 6,
      initDp: 8,
      takeAll: 12,
      tryX: 16,
      commitCell: 17,
      return: 18,
    },
    code: `class Solution:
    def stoneGameII(self, piles: List[int]) -> int:
        n = len(piles)
        suffix = [0] * (n + 1)
        for i in range(n - 1, -1, -1):
            suffix[i] = suffix[i + 1] + piles[i]

        dp = [[0] * (n + 1) for _ in range(n + 1)]
        for i in range(n - 1, -1, -1):
            for m in range(1, n + 1):
                if i + 2 * m >= n:
                    dp[i][m] = suffix[i]
                else:
                    for x in range(1, 2 * m + 1):
                        nm = max(m, x)
                        cand = suffix[i] - dp[i + x][nm]
                        dp[i][m] = max(dp[i][m], cand)
        return dp[0][1]`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 13, 17, 23],
    lineMap: {
      entry: 3,
      suffix: 7,
      initDp: 9,
      takeAll: 13,
      tryX: 17,
      commitCell: 18,
      return: 23,
    },
    code: `class Solution {
public:
    int stoneGameII(vector<int>& piles) {
        int n = piles.size();
        vector<int> suffix(n + 1, 0);
        for (int i = n - 1; i >= 0; --i)
            suffix[i] = suffix[i + 1] + piles[i];

        vector<vector<int>> dp(n + 1, vector<int>(n + 1, 0));
        for (int i = n - 1; i >= 0; --i) {
            for (int m = 1; m <= n; ++m) {
                if (i + 2 * m >= n) {
                    dp[i][m] = suffix[i];
                } else {
                    for (int x = 1; x <= 2 * m; ++x) {
                        int nm = max(m, x);
                        int cand = suffix[i] - dp[i + x][nm];
                        dp[i][m] = max(dp[i][m], cand);
                    }
                }
            }
        }
        return dp[0][1];
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [6, 12, 16, 22],
    lineMap: {
      entry: 2,
      suffix: 6,
      initDp: 8,
      takeAll: 12,
      tryX: 16,
      commitCell: 17,
      return: 22,
    },
    code: `class Solution {
    public int stoneGameII(int[] piles) {
        int n = piles.length;
        int[] suffix = new int[n + 1];
        for (int i = n - 1; i >= 0; i--) {
            suffix[i] = suffix[i + 1] + piles[i];
        }
        int[][] dp = new int[n + 1][n + 1];
        for (int i = n - 1; i >= 0; i--) {
            for (int m = 1; m <= n; m++) {
                if (i + 2 * m >= n) {
                    dp[i][m] = suffix[i];
                } else {
                    for (int x = 1; x <= 2 * m; x++) {
                        int nm = Math.max(m, x);
                        int cand = suffix[i] - dp[i + x][nm];
                        dp[i][m] = Math.max(dp[i][m], cand);
                    }
                }
            }
        }
        return dp[0][1];
    }
}`,
  },
];

export interface PilesPreset1140 {
  id: string;
  label: string;
  piles: number[];
}

export const PRESETS_1140: PilesPreset1140[] = [
  { id: 'ex1', label: '[2, 7, 9, 4, 4]', piles: [2, 7, 9, 4, 4] },
  { id: 'ex2', label: '[1, 2, 3, 4, 5, 100]', piles: [1, 2, 3, 4, 5, 100] },
  { id: 'ex3', label: '[5, 3, 4, 5]', piles: [5, 3, 4, 5] },
];

export interface Trace1140Visual {
  piles: number[];
  suffix: number[];
  dp: (number | null)[][];
  activeI: number | null;
  activeM: number | null;
  activeX: number | null;
  oppI: number | null;
  oppM: number | null;
  oppVal: number | null;
  candVal: number | null;
  takeAll: boolean;
  isReturn: boolean;
}

export interface Trace1140Step {
  debug: DebuggerStep;
  visual: Trace1140Visual;
}

function validPiles(piles: number[]): boolean {
  return piles.length >= 1 && piles.length <= 7 &&
    piles.every(n => Number.isInteger(n) && n >= 1 && n <= 10000);
}

export function parsePilesInput1140(raw: string): number[] {
  const parts = raw.trim().split(/\s*[,，]\s*|\s+/);
  if (!parts.every(part => /^\d+$/.test(part))) return [];
  const piles = parts.map(Number);
  return validPiles(piles) ? piles : [];
}

export function generateTrace1140(inputPiles: number[]): Trace1140Step[] {
  if (!validPiles(inputPiles)) return [];
  const piles = [...inputPiles];
  const n = piles.length;
  const suffix = Array<number>(n + 1).fill(0);
  const dp: (number | null)[][] = Array.from({ length: n }, () =>
    Array<number | null>(n + 1).fill(null)
  );
  const steps: Trace1140Step[] = [];

  const cloneDp = () => dp.map((row) => [...row]);

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '入口',
      lineKey: 'entry',
      inlay: `n = ${n}`,
      caption: `读入 ${n} 堆石子，目标计算初始局面 $\\text{dp}[0][1]$。`,
      vars: [
        { name: 'piles', value: `[${piles.join(',')}]`, changed: true },
        { name: 'n', value: String(n), changed: true },
      ],
    },
    visual: {
      piles,
      suffix: [...suffix],
      dp: cloneDp(),
      activeI: null,
      activeM: null,
      activeX: null,
      oppI: null,
      oppM: null,
      oppVal: null,
      candVal: null,
      takeAll: false,
      isReturn: false,
    },
  });

  for (let i = n - 1; i >= 0; i--) {
    suffix[i] = suffix[i + 1] + piles[i];
  }
  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '后缀和',
      lineKey: 'suffix',
      inlay: `suffix[0] = ${suffix[0]}`,
      caption: `倒序预处理后缀和 $\\text{suffix}[i]$，全部石子总数为 ${suffix[0]}。`,
      vars: [
        { name: 'suffix', value: `[${suffix.slice(0, n).join(',')}]`, changed: true },
      ],
    },
    visual: {
      piles,
      suffix: [...suffix],
      dp: cloneDp(),
      activeI: 0,
      activeM: null,
      activeX: null,
      oppI: null,
      oppM: null,
      oppVal: null,
      candVal: null,
      takeAll: false,
      isReturn: false,
    },
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '填表',
      lineKey: 'initDp',
      inlay: `dp[${n}][1..${n}]`,
      caption: `按 $i$ 从 ${n - 1} 倒推至 $0$ 填写二维状态表 $\\text{dp}[i][M]$。`,
      vars: [
        { name: 'n', value: String(n) },
        { name: 'suffix[0]', value: String(suffix[0]) },
      ],
    },
    visual: {
      piles,
      suffix: [...suffix],
      dp: cloneDp(),
      activeI: null,
      activeM: null,
      activeX: null,
      oppI: null,
      oppM: null,
      oppVal: null,
      candVal: null,
      takeAll: false,
      isReturn: false,
    },
  });

  for (let i = n - 1; i >= 0; i--) {
    let takeAllMStart: number | null = null;

    for (let m = 1; m <= n; m++) {
      if (i + 2 * m >= n) {
        dp[i][m] = suffix[i];
        if (takeAllMStart === null) {
          takeAllMStart = m;
        }
      } else {
        let best = 0;
        for (let x = 1; x <= 2 * m; x++) {
          const nm = Math.min(n, Math.max(m, x));
          const oppVal = dp[i + x][nm] ?? 0;
          const cand = suffix[i] - oppVal;
          const improved = cand > best;
          if (improved) {
            best = cand;
            dp[i][m] = best;
          }

          steps.push({
            debug: {
              stage: 'ITER',
              stageLabel: `i=${i}, M=${m}`,
              lineKey: improved ? 'commitCell' : 'tryX',
              inlay: `x = ${x}, cand = ${suffix[i]} - ${oppVal} = ${cand}`,
              caption: improved
                ? `$(i=${i}, M=${m})$ 尝试拿 $x=${x}$ 堆：对手剩 $\\text{dp}[${i + x}][${nm}] = ${oppVal}$，我方净得 ${cand}，刷新最优。`
                : `$(i=${i}, M=${m})$ 尝试拿 $x=${x}$ 堆：我方得 $${cand} \\le ${best}$，保持原最优值。`,
              vars: [
                { name: 'i', value: String(i) },
                { name: 'm', value: String(m) },
                { name: 'x', value: String(x), changed: true },
                { name: `dp[${i + x}][${nm}]`, value: String(oppVal) },
                { name: `dp[${i}][${m}]`, value: String(best), changed: improved },
              ],
            },
            visual: {
              piles,
              suffix: [...suffix],
              dp: cloneDp(),
              activeI: i,
              activeM: m,
              activeX: x,
              oppI: i + x,
              oppM: nm,
              oppVal,
              candVal: cand,
              takeAll: false,
              isReturn: false,
            },
          });
        }
      }
    }

    if (takeAllMStart !== null) {
      const mRange = takeAllMStart === n ? `${n}` : `${takeAllMStart}..${n}`;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `i=${i}`,
          lineKey: 'takeAll',
          inlay: `dp[${i}][${mRange}] = ${suffix[i]}`,
          caption: `位置 $i = ${i}$ 当 $M \\in [${mRange}]$ 时满足 $i + 2M \\ge ${n}$，直接拿光剩余石子得 ${suffix[i]}。`,
          vars: [
            { name: 'i', value: String(i), changed: true },
            { name: 'm', value: mRange, changed: true },
            { name: `suffix[${i}]`, value: String(suffix[i]), changed: true },
          ],
        },
        visual: {
          piles,
          suffix: [...suffix],
          dp: cloneDp(),
          activeI: i,
          activeM: takeAllMStart,
          activeX: n - i,
          oppI: null,
          oppM: null,
          oppVal: 0,
          candVal: suffix[i],
          takeAll: true,
          isReturn: false,
        },
      });
    }
  }

  const answer = dp[0][1] ?? 0;

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回',
      lineKey: 'return',
      inlay: `return ${answer}`,
      caption: `全部状态推导完毕，Alice 在初始局面最多可得 ${answer} 颗石子。`,
      vars: [
        { name: 'suffix[0]', value: String(suffix[0]) },
        { name: 'dp[0][1]', value: String(answer), changed: true },
      ],
      returnValue: String(answer),
    },
    visual: {
      piles,
      suffix: [...suffix],
      dp: cloneDp(),
      activeI: 0,
      activeM: 1,
      activeX: null,
      oppI: null,
      oppM: null,
      oppVal: null,
      candVal: answer,
      takeAll: false,
      isReturn: true,
    },
  });

  return steps;
}
