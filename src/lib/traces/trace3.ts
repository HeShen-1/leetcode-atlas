import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export const CODE_SPECS_3: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 8, 12],
    lineMap: {
      entry: 1,
      init: 2,
      checkDup: 5,
      shrink: 6,
      setLast: 8,
      updateAns: 9,
      return: 12,
    },
    code: `func lengthOfLongestSubstring(s string) int {
    last := make(map[byte]int)
    left, ans := 0, 0
    for right := 0; right < len(s); right++ {
        if p, ok := last[s[right]]; ok && p >= left {
            left = p + 1
        }
        last[s[right]] = right
        if cur := right - left + 1; cur > ans {
            ans = cur
        }
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [6, 8, 10],
    lineMap: {
      entry: 2,
      init: 3,
      checkDup: 6,
      shrink: 7,
      setLast: 8,
      updateAns: 9,
      return: 10,
    },
    code: `class Solution:
    def lengthOfLongestSubstring(self, s: str) -> int:
        last = {}
        left = ans = 0
        for right, ch in enumerate(s):
            if ch in last and last[ch] >= left:
                left = last[ch] + 1
            last[ch] = right
            ans = max(ans, right - left + 1)
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 10, 13],
    lineMap: {
      entry: 3,
      init: 4,
      checkDup: 7,
      shrink: 8,
      setLast: 10,
      updateAns: 11,
      return: 13,
    },
    code: `class Solution {
public:
    int lengthOfLongestSubstring(const string& s) {
        array<int, 128> last; last.fill(-1);
        int left = 0, ans = 0;
        for (int right = 0; right < (int)s.size(); ++right) {
            if (last[s[right]] >= left) {
                left = last[s[right]] + 1;
            }
            last[s[right]] = right;
            ans = max(ans, right - left + 1);
        }
        return ans;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [7, 10, 13],
    lineMap: {
      entry: 2,
      init: 3,
      checkDup: 7,
      shrink: 8,
      setLast: 10,
      updateAns: 11,
      return: 13,
    },
    code: `class Solution {
    public int lengthOfLongestSubstring(String s) {
        int[] last = new int[128];
        Arrays.fill(last, -1);
        int left = 0, ans = 0;
        for (int right = 0; right < s.length(); right++) {
            if (last[s.charAt(right)] >= left) {
                left = last[s.charAt(right)] + 1;
            }
            last[s.charAt(right)] = right;
            ans = Math.max(ans, right - left + 1);
        }
        return ans;
    }
}`,
  },
];

// Align Go return line
CODE_SPECS_3[0].lineMap.return = 13;
CODE_SPECS_3[0].breakpoints = [5, 9, 13];

export const PRESETS_3 = ['abcabcbb', 'abba', 'pwwkew', 'bbbbb'];

export interface Trace3Visual {
  s: string;
  left: number;
  right: number;
  dupPrev: number | null;
  ans: number;
  bestRange: [number, number] | null;
  lastMap: Record<string, number>;
  updatedChar: string | null;
  isReturn: boolean;
}

export interface Trace3Step {
  debug: DebuggerStep;
  visual: Trace3Visual;
}

export function isValidInput3(raw: string): boolean {
  return raw.length >= 1 && raw.length <= 10 && /^[a-zA-Z0-9]+$/.test(raw);
}

export function generateTrace3(raw: string): Trace3Step[] {
  if (!isValidInput3(raw)) return [];
  const s = raw;
  const steps: Trace3Step[] = [];
  const lastMap: Record<string, number> = {};
  let left = 0;
  let ans = 0;
  let bestRange: [number, number] | null = null;

  const snapLast = () => ({ ...lastMap });

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '入口',
      lineKey: 'entry',
      inlay: `s = "${s}" (n = ${s.length})`,
      caption: `传入字符串 "${s}"，准备用单调滑动窗口 $[\\text{left}, \\text{right}]$ 求最长无重复子串。`,
      vars: [
        { name: 's', value: `"${s}"`, changed: true, tone: 'sky' },
        { name: 'n', value: String(s.length) },
      ],
    },
    visual: {
      s,
      left: 0,
      right: -1,
      dupPrev: null,
      ans: 0,
      bestRange: null,
      lastMap: {},
      updatedChar: null,
      isReturn: false,
    },
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化',
      lineKey: 'init',
      inlay: 'left = 0, ans = 0, last = {}',
      caption: '初始化窗口左边界 $\\text{left} = 0$、最优长度 $\\text{ans} = 0$ 与字符上次位置表 $\\text{last}$。',
      vars: [
        { name: 'left', value: '0', changed: true },
        { name: 'ans', value: '0', changed: true },
      ],
    },
    visual: {
      s,
      left: 0,
      right: -1,
      dupPrev: null,
      ans: 0,
      bestRange: null,
      lastMap: {},
      updatedChar: null,
      isReturn: false,
    },
  });

  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    const hasPrev = ch in lastMap;
    const prev = hasPrev ? lastMap[ch] : -1;
    const collides = hasPrev && prev >= left;

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `r = ${right}`,
        lineKey: 'checkDup',
        inlay: collides
          ? `'${ch}' 在窗口内重复 (p=${prev} ≥ left=${left})`
          : hasPrev
            ? `'${ch}' 上次 p=${prev} < left=${left}，已过期`
            : `'${ch}' 首次出现`,
        caption: collides
          ? `右端点扩展到 $s[${right}] = \\text{'${ch}'}$，与窗口内 $p = ${prev}$ 冲突，必须收缩左边界。`
          : hasPrev
            ? `右端点读到 $s[${right}] = \\text{'${ch}'}$，上次出现位置 $p = ${prev} < \\text{left} = ${left}$ 已在窗外，无冲突。`
            : `右端点扩展到 $s[${right}] = \\text{'${ch}'}$，窗口内无重复字符。`,
        vars: [
          { name: 'left', value: String(left) },
          { name: 'right', value: String(right), changed: true, tone: 'sky' },
          { name: 'ch', value: `'${ch}'`, changed: true, tone: collides ? 'pink' : 'sky' },
          { name: 'ans', value: String(ans) },
        ],
      },
      visual: {
        s,
        left,
        right,
        dupPrev: collides ? prev : null,
        ans,
        bestRange: bestRange ? [...bestRange] : null,
        lastMap: snapLast(),
        updatedChar: null,
        isReturn: false,
      },
    });

    if (collides) {
      left = prev + 1;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: '收缩',
          lineKey: 'shrink',
          inlay: `left = ${prev} + 1 = ${left}`,
          caption: `左指针一步跳至 $\\text{left} = ${prev} + 1 = ${left}$，直接剔除冲突字符及其左侧区间。`,
          vars: [
            { name: 'left', value: String(left), changed: true, tone: 'pink' },
            { name: 'right', value: String(right) },
            { name: 'ans', value: String(ans) },
          ],
        },
        visual: {
          s,
          left,
          right,
          dupPrev: prev,
          ans,
          bestRange: bestRange ? [...bestRange] : null,
          lastMap: snapLast(),
          updatedChar: null,
          isReturn: false,
        },
      });
    }

    lastMap[ch] = right;
    const curLen = right - left + 1;
    const improved = curLen > ans;
    if (improved) {
      ans = curLen;
      bestRange = [left, right];
    }

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: '更新',
        lineKey: 'updateAns',
        inlay: `len = ${right} - ${left} + 1 = ${curLen}${improved ? ' → 新最优' : ''}`,
        caption: improved
          ? `记录 $\\text{last}[\\text{'${ch}'}] = ${right}$，当前合法窗口 $[${left}, ${right}]$ 长度为 $${curLen}$，刷新最优解！`
          : `记录 $\\text{last}[\\text{'${ch}'}] = ${right}$，当前窗口长度 $${curLen} \\le ${ans}$，保持原最优。`,
        vars: [
          { name: 'left', value: String(left) },
          { name: 'right', value: String(right) },
          { name: `last['${ch}']`, value: String(right), changed: true, tone: 'sky' },
          { name: 'ans', value: String(ans), changed: improved, tone: 'emerald' },
        ],
      },
      visual: {
        s,
        left,
        right,
        dupPrev: null,
        ans,
        bestRange: bestRange ? [...bestRange] : null,
        lastMap: snapLast(),
        updatedChar: ch,
        isReturn: false,
      },
    });
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `遍历结束，最长无重复子串长度为 $${ans}$${
        bestRange ? `（例如子串 "${s.slice(bestRange[0], bestRange[1] + 1)}"）` : ''
      }。`,
      vars: [
        { name: 'left', value: String(left) },
        { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
      ],
      returnValue: String(ans),
    },
    visual: {
      s,
      left: bestRange ? bestRange[0] : 0,
      right: bestRange ? bestRange[1] : s.length - 1,
      dupPrev: null,
      ans,
      bestRange: bestRange ? [...bestRange] : null,
      lastMap: snapLast(),
      updatedChar: null,
      isReturn: true,
    },
  });

  return steps;
}
