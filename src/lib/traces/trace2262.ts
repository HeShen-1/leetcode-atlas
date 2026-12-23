import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export const CODE_SPECS_2262: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [8, 10, 13],
    lineMap: {
      entry: 1,
      init: 3,
      loop: 6,
      readP: 8,
      addEnding: 9,
      addTotal: 10,
      setLast: 11,
      return: 13,
    },
    code: `func appealSum(s string) int64 {
    var last [26]int
    for i := range last { last[i] = -1 }
    var ending, total int64

    for r := 0; r < len(s); r++ {
        slot := s[r] - 'a'
        p := last[slot]
        ending += int64(r - p)
        total += ending
        last[slot] = r
    }
    return total
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [7, 9, 11],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 5,
      readP: 7,
      addEnding: 8,
      addTotal: 9,
      setLast: 10,
      return: 11,
    },
    code: `class Solution:
    def appealSum(self, s: str) -> int:
        last = [-1] * 26
        ending = total = 0
        for r, ch in enumerate(s):
            slot = ord(ch) - ord('a')
            p = last[slot]
            ending += r - p
            total += ending
            last[slot] = r
        return total`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [9, 11, 14],
    lineMap: {
      entry: 3,
      init: 4,
      loop: 7,
      readP: 9,
      addEnding: 10,
      addTotal: 11,
      setLast: 12,
      return: 14,
    },
    code: `class Solution {
public:
    long long appealSum(const string& s) {
        array<int, 26> last; last.fill(-1);
        long long ending = 0, total = 0;

        for (int r = 0; r < (int)s.size(); ++r) {
            int slot = s[r] - 'a';
            int p = last[slot];
            ending += r - p;
            total += ending;
            last[slot] = r;
        }
        return total;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [8, 10, 13],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 6,
      readP: 8,
      addEnding: 9,
      addTotal: 10,
      setLast: 11,
      return: 13,
    },
    code: `class Solution {
    public long appealSum(String s) {
        int[] last = new int[26];
        Arrays.fill(last, -1);
        long ending = 0, total = 0;
        for (int r = 0; r < s.length(); r++) {
            int slot = s.charAt(r) - 'a';
            int p = last[slot];
            ending += r - p;
            total += ending;
            last[slot] = r;
        }
        return total;
    }
}`,
  },
];

export interface Trace2262Visual {
  s: string;
  r: number;
  ch: string | null;
  p: number | null;
  delta: number | null;
  ending: number;
  total: number;
  lastMap: Record<string, number>;
  highlightArc: boolean;
  highlightGain: boolean;
  updatedChar: string | null;
  isReturn: boolean;
}

export interface Trace2262Step {
  debug: DebuggerStep;
  visual: Trace2262Visual;
}

export function sanitizeInput2262(raw: string): string {
  const cleaned = raw.toLowerCase().replace(/[^a-z]/g, '').slice(0, 9);
  return cleaned.length > 0 ? cleaned : 'abbca';
}

export function generateTrace2262(rawInput: string): Trace2262Step[] {
  const s = sanitizeInput2262(rawInput);
  const steps: Trace2262Step[] = [];
  const lastMap: Record<string, number> = {};
  let ending = 0;
  let total = 0;

  const snapLast = () => ({ ...lastMap });

  // 1. ENTRY
  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '入口',
      lineKey: 'entry',
      inlay: `s = "${s}"`,
      caption: `传入字符串 "${s}"，从左到右按右端点 $r$ 递推所有子串的引力总和。`,
      vars: [
        { name: 's', value: `"${s}"`, changed: true },
        { name: 'n', value: String(s.length) },
      ],
    },
    visual: {
      s,
      r: -1,
      ch: null,
      p: null,
      delta: null,
      ending: 0,
      total: 0,
      lastMap: snapLast(),
      highlightArc: false,
      highlightGain: false,
      updatedChar: null,
      isReturn: false,
    },
  });

  // 2. INIT
  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化',
      lineKey: 'init',
      inlay: 'last[*] = -1, ending = 0, total = 0',
      caption: '将 $26$ 个字母的上次出现位置全部置为哨兵 $-1$，清零 $\\text{ending}$ 与 $\\text{total}$。',
      vars: [
        { name: 's', value: `"${s}"` },
        { name: 'ending', value: '0', changed: true },
        { name: 'total', value: '0', changed: true },
      ],
    },
    visual: {
      s,
      r: -1,
      ch: null,
      p: null,
      delta: null,
      ending: 0,
      total: 0,
      lastMap: snapLast(),
      highlightArc: false,
      highlightGain: false,
      updatedChar: null,
      isReturn: false,
    },
  });

  // 3. LOOP ITERATIONS
  for (let r = 0; r < s.length; r++) {
    const ch = s[r];
    const p = ch in lastMap ? lastMap[ch] : -1;
    const delta = r - p;

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `r = ${r}`,
        lineKey: 'readP',
        inlay: p >= 0 ? `p = ${p} (与上次 '${ch}' 冲突)` : `p = -1 (首次出现 '${ch}')`,
        caption:
          p >= 0
            ? `读到 $s[${r}] = \\text{'${ch}'}$，上次出现在 $p = ${p}$：左端点 $[0, ${p}]$ 已含该字符（$+0$）。`
            : `读到 $s[${r}] = \\text{'${ch}'}$，首次出现（$p = -1$）：全部左端点 $[0, ${r}]$ 均获益 $+1$。`,
        vars: [
          { name: 'r', value: String(r), changed: true },
          { name: 'ch', value: `'${ch}'`, changed: true },
          { name: 'p', value: String(p), changed: true },
          { name: 'ending', value: String(ending) },
          { name: 'total', value: String(total) },
        ],
      },
      visual: {
        s,
        r,
        ch,
        p,
        delta,
        ending,
        total,
        lastMap: snapLast(),
        highlightArc: p >= 0,
        highlightGain: false,
        updatedChar: null,
        isReturn: false,
      },
    });

    ending += delta;
    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `r = ${r}`,
        lineKey: 'addEnding',
        inlay: `ending = ${ending} (+${delta})`,
        caption: `左端点落在 $(${p}, ${r}]$ 的 ${delta} 个子串各新增 $1$ 点引力，$\\text{ending}$ 增至 ${ending}。`,
        vars: [
          { name: 'r', value: String(r) },
          { name: 'p', value: String(p) },
          { name: 'ending', value: String(ending), changed: true },
          { name: 'total', value: String(total) },
        ],
      },
      visual: {
        s,
        r,
        ch,
        p,
        delta,
        ending,
        total,
        lastMap: snapLast(),
        highlightArc: p >= 0,
        highlightGain: true,
        updatedChar: null,
        isReturn: false,
      },
    });

    total += ending;
    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `r = ${r}`,
        lineKey: 'addTotal',
        inlay: `total = ${total}`,
        caption: `将以 $r = ${r}$ 结尾的引力和 ${ending} 并入总答案，$\\text{total}$ 更新为 ${total}。`,
        vars: [
          { name: 'r', value: String(r) },
          { name: 'ending', value: String(ending) },
          { name: 'total', value: String(total), changed: true },
        ],
      },
      visual: {
        s,
        r,
        ch,
        p,
        delta,
        ending,
        total,
        lastMap: snapLast(),
        highlightArc: p >= 0,
        highlightGain: true,
        updatedChar: null,
        isReturn: false,
      },
    });

    lastMap[ch] = r;
    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `r = ${r}`,
        lineKey: 'setLast',
        inlay: `last['${ch}'] = ${r}`,
        caption: `记录字符 '${ch}' 的最新下标为 ${r}，供后续右端点判定碰撞边界。`,
        vars: [
          { name: 'r', value: String(r) },
          { name: `last['${ch}']`, value: String(r), changed: true },
          { name: 'ending', value: String(ending) },
          { name: 'total', value: String(total) },
        ],
      },
      visual: {
        s,
        r,
        ch,
        p,
        delta,
        ending,
        total,
        lastMap: snapLast(),
        highlightArc: false,
        highlightGain: false,
        updatedChar: ch,
        isReturn: false,
      },
    });
  }

  // 4. RETURN
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回',
      lineKey: 'return',
      inlay: `return ${total}`,
      caption: `扫描完所有右端点，返回字符串 "${s}" 的总引力 ${total}。`,
      vars: [
        { name: 's', value: `"${s}"` },
        { name: 'ending', value: String(ending) },
        { name: 'total', value: String(total), changed: true },
      ],
      returnValue: String(total),
    },
    visual: {
      s,
      r: s.length,
      ch: null,
      p: null,
      delta: null,
      ending,
      total,
      lastMap: snapLast(),
      highlightArc: false,
      highlightGain: false,
      updatedChar: null,
      isReturn: true,
    },
  });

  return steps;
}
