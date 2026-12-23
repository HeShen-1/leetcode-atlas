import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export const CODE_SPECS_1140: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 14, 18, 23],
    lineMap: {
      entry: 1,
      suffix: 5,
      initDp: 8,
      takeAll: 14,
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
    breakpoints: [6, 13, 17, 21],
    lineMap: {
      entry: 3,
      suffix: 6,
      initDp: 8,
      takeAll: 13,
      tryX: 17,
      commitCell: 18,
      return: 21,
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
    breakpoints: [6, 12, 16, 20],
    lineMap: {
      entry: 2,
      suffix: 6,
      initDp: 8,
      takeAll: 12,
      tryX: 16,
      commitCell: 17,
      return: 20,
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

// Align exact 1-based line numbers
CODE_SPECS_1140[0].lineMap = {
  entry: 1,
  suffix: 5,
  initDp: 8,
  takeAll: 13,
  tryX: 18,
  commitCell: 19,
  return: 23,
};
CODE_SPECS_1140[0].breakpoints = [5, 13, 18, 23];

CODE_SPECS_1140[2].lineMap = {
  entry: 3,
  suffix: 7,
  initDp: 9,
  takeAll: 13,
  tryX: 17,
  commitCell: 18,
  return: 23,
};
CODE_SPECS_1140[2].breakpoints = [7, 13, 17, 23];

CODE_SPECS_1140[3].lineMap = {
  entry: 2,
  suffix: 6,
  initDp: 8,
  takeAll: 12,
  tryX: 16,
  commitCell: 17,
  return: 22,
};
CODE_SPECS_1140[3].breakpoints = [6, 12, 16, 22];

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
  dp: (number | null)[][]; // n rows x (n+1) cols (index 1..n used)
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

export function parsePilesInput1140(raw: string): number[] {
  const nums = raw
    .split(/[\s,，]+/)
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((v) => Number.isFinite(v) && v >= 1 && v <= 10000)
    .slice(0, 7);
  return nums.length > 0 ? nums : [2, 7, 9, 4, 4];
}

export function generateTrace1140(inputPiles: number[]): Trace1140Step[] {
  const piles = inputPiles.length > 0 ? inputPiles.slice(0, 7) : [2, 7, 9, 4, 4];
  const n = piles.length;
  const suffix = Array<number>(n + 1).fill(0);
  const dp: (number | null)[][] = Array.from({ length: n }, () =>
    Array<number | null>(n + 1).fill(null)
  );
  const steps: Trace1140Step[] = [];

  const cloneDp = () => dp.map((row) => [...row]);

  // 1. ENTRY
  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: 'INPUT · ENTRY',
      lineKey: 'entry',
      inlay: `piles = [${piles.join(', ')}] (n = ${n})`,
      caption: `进入 stoneGameII，共 ${n} 堆石子，目标求初始位置 i=0、参数 M=1 时 Alice 的最大得分 dp[0][1]。`,
      vars: [
        { name: 'piles', value: `[${piles.join(',')}]`, changed: true, tone: 'sky' },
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

  // 2. Suffix Sum computation
  for (let i = n - 1; i >= 0; i--) {
    suffix[i] = suffix[i + 1] + piles[i];
  }
  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: 'INIT · 后缀和',
      lineKey: 'suffix',
      inlay: `suffix = [${suffix.slice(0, n).join(', ')}]`,
      caption: `倒序预处理后缀和 suffix[i] = Σ piles[i..n-1]，总石子数 suffix[0] = ${suffix[0]}。`,
      vars: [
        { name: 'suffix', value: `[${suffix.slice(0, n).join(',')}]`, changed: true, tone: 'sky' },
        { name: 'total', value: String(suffix[0]) },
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

  // 3. Init DP table
  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: 'INIT · DP 表',
      lineKey: 'initDp',
      inlay: `dp[${n}][1..${n}] 自底向上倒序填表`,
      caption: '状态 dp[i][M] 表示剩 piles[i..n-1] 且参数为 M 时，当前先手能拿的最大石子数。',
      vars: [
        { name: 'dp', value: `${n}×${n} 状态表`, changed: true },
        { name: '目标', value: 'dp[0][1]', tone: 'emerald' },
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

  // 4. Bottom-up DP filling (i = n-1 down to 0)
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
              stageLabel: `DP · i=${i}, M=${m}`,
              lineKey: improved ? 'commitCell' : 'tryX',
              inlay: `x=${x}: ${suffix[i]} - dp[${i + x}][${nm}](${oppVal}) = ${cand}${improved ? ' ★更新' : ''}`,
              caption: improved
                ? `位置 i=${i}, M=${m} 尝试拿 x=${x} 堆：对手剩 dp[${i + x}][${nm}]=${oppVal}，我方净得 ${cand}，刷新最优！`
                : `位置 i=${i}, M=${m} 尝试拿 x=${x} 堆：我方得 ${cand} ≤ 当前最优 ${best}，保持不变。`,
              vars: [
                { name: 'i', value: String(i), tone: 'sky' },
                { name: 'M', value: String(m), tone: 'sky' },
                { name: 'x', value: String(x), changed: true, tone: 'sky' },
                { name: `dp[${i + x}][${nm}]`, value: String(oppVal), changed: true, tone: 'pink' },
                { name: 'cand', value: String(cand), changed: true, tone: improved ? 'emerald' : 'neutral' },
                { name: `dp[${i}][${m}]`, value: String(best), changed: improved, tone: 'emerald' },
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

    // Group the trivial take-all cells for this row i into one crisp step so trace stays focused & rhythmic
    if (takeAllMStart !== null) {
      const mRange = takeAllMStart === n ? `M=${n}` : `M=${takeAllMStart}..${n}`;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `DP · i=${i} 全拿`,
          lineKey: 'takeAll',
          inlay: `i + 2M ≥ ${n} (${mRange}) → dp[${i}][M] = suffix[${i}] = ${suffix[i]}`,
          caption: `位置 i=${i} 当 ${mRange} 时可一次拿光剩余 ${n - i} 堆，直接填入 suffix[${i}] = ${suffix[i]}。`,
          vars: [
            { name: 'i', value: String(i), changed: true, tone: 'sky' },
            { name: 'M', value: mRange, changed: true, tone: 'sky' },
            { name: `suffix[${i}]`, value: String(suffix[i]), changed: true, tone: 'emerald' },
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

  // 5. RETURN
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: 'OUTPUT · RETURN',
      lineKey: 'return',
      inlay: `return dp[0][1] = ${answer}`,
      caption: `全部状态推导完毕！初始局面 (i=0, M=1) 下 Alice 最多可拿 ${answer} 颗石子。`,
      vars: [
        { name: 'suffix[0]', value: String(suffix[0]) },
        { name: 'dp[0][1]', value: String(answer), changed: true, tone: 'emerald' },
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
