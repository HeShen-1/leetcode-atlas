import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export interface DistinctSubseq115Visual {
  s: string;
  t: string;
  dp: number[][];
  activeI: number | null;
  activeJ: number | null;
  isMatch: boolean;
  skipSource: [number, number] | null;
  matchSource: [number, number] | null;
  transitionTex: string | null;
  answer: number | null;
  isReturn: boolean;
}

export interface Trace115Step {
  debug: DebuggerStep;
  visual: DistinctSubseq115Visual | null;
}

export interface Preset115 {
  id: string;
  label: string;
  s: string;
  t: string;
}

export const PRESETS_115: Preset115[] = [
  { id: 'ex1', label: 'rabbbit / rabbit', s: 'rabbbit', t: 'rabbit' },
  { id: 'ex2', label: 'babgbag / bag', s: 'babgbag', t: 'bag' },
  { id: 'ex3', label: 'aab / ab', s: 'aab', t: 'ab' },
];

export const CODE_SPECS_115: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 7, 9, 13],
    lineMap: {
      entry: 1,
      init: 4,
      skip: 7,
      match: 9,
      return: 13,
    },
    code: `func numDistinct(s string, t string) int {
    m, n := len(s), len(t)
    dp := make([][]int, m+1)
    for i := range dp { dp[i] = make([]int, n+1); dp[i][0] = 1 }
    for i := 1; i <= m; i++ {
        for j := 1; j <= n; j++ {
            dp[i][j] = dp[i-1][j]
            if s[i-1] == t[j-1] {
                dp[i][j] += dp[i-1][j-1]
            }
        }
    }
    return dp[m][n]
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [4, 7, 9, 10],
    lineMap: {
      entry: 1,
      init: 4,
      skip: 7,
      match: 9,
      return: 10,
    },
    code: `def numDistinct(s: str, t: str) -> int:
    m, n = len(s), len(t)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1): dp[i][0] = 1
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            dp[i][j] = dp[i - 1][j]
            if s[i - 1] == t[j - 1]:
                dp[i][j] += dp[i - 1][j - 1]
    return dp[m][n]`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 7, 9, 13],
    lineMap: {
      entry: 1,
      init: 4,
      skip: 7,
      match: 9,
      return: 13,
    },
    code: `int numDistinct(string s, string t) {
    int m = s.size(), n = t.size();
    vector<vector<unsigned long long>> dp(m + 1, vector<unsigned long long>(n + 1, 0));
    for (int i = 0; i <= m; ++i) dp[i][0] = 1;
    for (int i = 1; i <= m; ++i) {
        for (int j = 1; j <= n; ++j) {
            dp[i][j] = dp[i - 1][j];
            if (s[i - 1] == t[j - 1]) {
                dp[i][j] += dp[i - 1][j - 1];
            }
        }
    }
    return (int)dp[m][n];
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [4, 7, 9, 13],
    lineMap: {
      entry: 1,
      init: 4,
      skip: 7,
      match: 9,
      return: 13,
    },
    code: `public int numDistinct(String s, String t) {
    int m = s.length(), n = t.length();
    long[][] dp = new long[m + 1][n + 1];
    for (int i = 0; i <= m; i++) dp[i][0] = 1;
    for (int i = 1; i <= m; i++) {
        for (int j = 1; j <= n; j++) {
            dp[i][j] = dp[i - 1][j];
            if (s.charAt(i - 1) == t.charAt(j - 1)) {
                dp[i][j] += dp[i - 1][j - 1];
            }
        }
    }
    return (int) dp[m][n];
}`,
  },
];

function cloneDp(dp: number[][]): number[][] {
  return dp.map((row) => [...row]);
}

export function validateStrings115(sRaw: string, tRaw: string): { s: string; t: string } | null {
  const s = sRaw.trim();
  const t = tRaw.trim();
  if (!/^[a-zA-Z]{1,8}$/.test(s) || !/^[a-zA-Z]{1,6}$/.test(t)) return null;
  return { s, t };
}

export function generateTrace115(sRaw: string, tRaw: string): Trace115Step[] {
  const parsed = validateStrings115(sRaw, tRaw);
  if (!parsed) {
    return [
      {
        debug: {
          stage: 'ENTRY',
          stageLabel: '输入校验',
          lineKey: 'entry',
          caption: '请输入合法英文字符串：$1 \\le |s| \\le 8$，$1 \\le |t| \\le 6$。',
          vars: [],
        },
        visual: null,
      },
    ];
  }

  const { s, t } = parsed;
  const m = s.length;
  const n = t.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  const steps: Trace115Step[] = [];

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `s="${s}", t="${t}"`,
      caption: `求 $s = \\text{"${s}"}$ 的子序列中等于 $t = \\text{"${t}"}$ 的方案数，构造 $(${m}+1) \\times (${n}+1)$ 二维表。`,
      vars: [
        { name: 'm', value: String(m) },
        { name: 'n', value: String(n) },
      ],
    },
    visual: {
      s,
      t,
      dp: cloneDp(dp),
      activeI: null,
      activeJ: null,
      isMatch: false,
      skipSource: null,
      matchSource: null,
      transitionTex: null,
      answer: null,
      isReturn: false,
    },
  });

  for (let i = 0; i <= m; i++) dp[i][0] = 1;
  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '边界初始化',
      lineKey: 'init',
      inlay: `dp[0..${m}][0] = 1`,
      caption: `初始化第 $0$ 列 $\\text{dp}[i][0] = 1$：空目标串 $t = \\text{""}$ 在任意前缀中都有且仅有 $1$ 种空选方案。`,
      vars: [
        { name: 'dp[*][0]', value: '1', changed: true, tone: 'sky' },
        { name: 'dp[0][1..n]', value: '0' },
      ],
    },
    visual: {
      s,
      t,
      dp: cloneDp(dp),
      activeI: null,
      activeJ: 0,
      isMatch: false,
      skipSource: null,
      matchSource: null,
      transitionTex: '\\text{dp}[i][0] = 1',
      answer: null,
      isReturn: false,
    },
  });

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (j > i) continue;
      const skipVal = dp[i - 1][j];
      const matched = s[i - 1] === t[j - 1];
      const matchVal = matched ? dp[i - 1][j - 1] : 0;
      dp[i][j] = skipVal + matchVal;

      if (matched) {
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: '字符匹配转移',
            lineKey: 'match',
            inlay: `'${s[i - 1]}'=='${t[j - 1]}' → ${skipVal}+${matchVal}=${dp[i][j]}`,
            caption: `字符匹配 $s[${i - 1}] = t[${j - 1}] = \\text{'${s[i - 1]}'}$：既可跳过（$\\text{dp}[${i - 1}][${j}] = ${skipVal}$），也可配对消耗（$\\text{dp}[${i - 1}][${j - 1}] = ${matchVal}$），合计 $${dp[i][j]}$。`,
            vars: [
              { name: 'i, j', value: `(${i}, ${j})`, changed: true, tone: 'sky' },
              { name: 'cmp', value: `'${s[i - 1]}' == '${t[j - 1]}'`, tone: 'emerald' },
              { name: `dp[${i}][${j}]`, value: String(dp[i][j]), changed: true, tone: 'emerald' },
            ],
          },
          visual: {
            s,
            t,
            dp: cloneDp(dp),
            activeI: i,
            activeJ: j,
            isMatch: true,
            skipSource: [i - 1, j],
            matchSource: [i - 1, j - 1],
            transitionTex: `\\text{dp}[${i}][${j}] = \\text{dp}[${i - 1}][${j}] + \\text{dp}[${i - 1}][${j - 1}] = ${skipVal} + ${matchVal} = ${dp[i][j]}`,
            answer: null,
            isReturn: false,
          },
        });
      } else {
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: '跳过字符转移',
            lineKey: 'skip',
            inlay: `'${s[i - 1]}'!='${t[j - 1]}' → inherit ${skipVal}`,
            caption: `字符不等 $s[${i - 1}] = \\text{'${s[i - 1]}'} \\neq t[${j - 1}] = \\text{'${t[j - 1]}'}$：只能跳过 $s[${i - 1}]$，直接继承上方 $\\text{dp}[${i - 1}][${j}] = ${skipVal}$。`,
            vars: [
              { name: 'i, j', value: `(${i}, ${j})`, changed: true, tone: 'sky' },
              { name: 'cmp', value: `'${s[i - 1]}' != '${t[j - 1]}'`, tone: 'pink' },
              { name: `dp[${i}][${j}]`, value: String(dp[i][j]), changed: true },
            ],
          },
          visual: {
            s,
            t,
            dp: cloneDp(dp),
            activeI: i,
            activeJ: j,
            isMatch: false,
            skipSource: [i - 1, j],
            matchSource: null,
            transitionTex: `\\text{dp}[${i}][${j}] = \\text{dp}[${i - 1}][${j}] = ${skipVal}`,
            answer: null,
            isReturn: false,
          },
        });
      }
    }
  }

  const ans = dp[m][n];
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return dp[${m}][${n}] = ${ans}`,
      caption: `填表完成：右下角 $\\text{dp}[${m}][${n}] = ${ans}$ 即为不同子序列总数。`,
      returnValue: String(ans),
      vars: [
        { name: `dp[${m}][${n}]`, value: String(ans), changed: true, tone: 'emerald' },
      ],
    },
    visual: {
      s,
      t,
      dp: cloneDp(dp),
      activeI: m,
      activeJ: n,
      isMatch: false,
      skipSource: null,
      matchSource: null,
      transitionTex: `\\text{Answer} = \\text{dp}[${m}][${n}] = ${ans}`,
      answer: ans,
      isReturn: true,
    },
  });

  return steps;
}
