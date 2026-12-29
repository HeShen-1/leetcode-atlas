import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  fmtFloat,
  fmtFloatArr,
  fmtIntArr,
  mathFrame,
  parseIntList,
  parseIntPairs,
  parseIntStrict,
} from './shared.ts';

// ---------------------------------------------------------------------------
// #202. 快乐数 (Happy Number)
// ---------------------------------------------------------------------------
function nextSquareSum(x: number): number {
  let s = 0;
  let cur = x;
  while (cur > 0) {
    const d = cur % 10;
    s += d * d;
    cur = Math.floor(cur / 10);
  }
  return s;
}

function digitSquareExpr(x: number): string {
  const digits = String(x).split('');
  return digits.map((d) => `${d}^2`).join(' + ');
}

const spec202: V2ProblemSpec = {
  id: 202,
  archetype: '哈希判环',
  triggerCue: '看到「按确定规则反复变换数值直到收敛或陷入死循环」，优先想到**哈希集合记录已见状态**（或 Floyd 快慢指针），一旦重访即判成环。',
  summary: '每次将 $n$ 替换为各位数字的平方和，用哈希集合 $\\text{seen}$ 记录轨道上已经出现过的数值；若抵达 $1$ 则返回 `true`，若命中 $\\text{seen}$ 则陷入循环返回 `false`。',
  timeTex: 'O(\\log n)',
  spaceTex: 'O(\\log n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '一直算各位平方和，什么时候该停下来？',
      lead: '若只做无保护的 `while n != 1` 模拟，遇到非快乐数（如 $n = 2$）会在有限环内永远打转，触发超时。',
      bullets: [
        '需要先确认轨道会不会无限增大，再决定终止判据。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '鸽笼收缩保证轨道必落入有限小值域',
      lead: '对任意 $n \\le 2^{31}-1$，一步平方和不超过 $1^2 + 9 \\times 9^2 = 730$，再一步必跌入 $[1, 243]$。有限值域内只有唯一后继，轨道只能到达 $1$ 或重复已见节点。',
      bullets: [
        '只要判断当前值 $n$ 是否已经在历史轨道中出现过，就能立刻截断死循环。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '哈希集合 $O(1)$ 判重，两步内收敛或入环',
      lead: '维护集合 $\\text{seen}$：循环条件为 $n \\ne 1$ 且 $n \\notin \\text{seen}$，每轮先将 $n$ 加入 $\\text{seen}$，再推进 $n \\leftarrow \\text{nextVal}(n)$；循环结束时判断 $n = 1$ 即可。',
      formula: '\\text{next}(x) = \\sum_{d \\in \\text{digits}(x)} d^2, \\qquad n \\in \\text{seen} \\implies \\text{成环返回 } \\text{false}',
      formulaCaption: '若需进一步将空间压至 $O(1)$，可将哈希集合替换为隐式链表上的 Floyd 快慢指针。',
      bullets: [
        '前两步即跌入常数级值域，时间与集合大小均为 $O(\\log n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '先判重再更新',
      detail: '循环条件同时检查 $n \\ne 1$ 与 $n \\notin \\text{seen}$，避免 $n = 1$ 时多余迭代，也确保首次重访即立刻退出。',
    },
    {
      label: '非快乐数汇聚同一环',
      detail: '所有非快乐数最终都会汇入 $4 \\to 16 \\to 37 \\to 58 \\to 89 \\to 145 \\to 42 \\to 20 \\to 4$，不会发散到无穷大。',
    },
    {
      label: '边界 $n = 1$',
      detail: '输入本身就是 $1$ 时，不进入循环体，直接返回 `true`。',
    },
  ],
  statement: {
    description: [
      '编写一个算法来判断一个正整数 $n$ 是不是快乐数。',
      '每次将该数替换为它每个位置上的数字的平方和，重复该过程直到变为 $1$，也可能是无限循环但始终变不到 $1$。若结果为 $1$ 返回 `true`，否则返回 `false`。',
    ],
    examples: [
      { input: 'n = 19', output: 'true', explanation: '$1^2 + 9^2 = 82 \\to 68 \\to 100 \\to 1$。' },
      { input: 'n = 2', output: 'false', explanation: '$2 \\to 4 \\to 16 \\to 37 \\to 58 \\to 89 \\to 145 \\to 42 \\to 20 \\to 4$，陷入循环。' },
    ],
    constraints: ['$1 \\le n \\le 2^{31} - 1$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-28', placeholder: '19', maxLength: 10 },
  ],
  presets: [
    { id: 'ex1', label: 'n = 19', inputs: { n: '19' }, expectedReturn: 'true' },
    { id: 'ex2', label: 'n = 2', inputs: { n: '2' }, expectedReturn: 'false' },
    { id: 'edge', label: 'n = 1', inputs: { n: '1' }, expectedReturn: 'true' },
  ],
  invalidMessage: '请输入范围在 1 到 2147483647 之间的正整数 n。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 5, 7],
      lineMap: { entry: 1, init: 2, loop: 3, mark: 4, step: 5, ret: 7 },
      code: `func isHappy(n int) bool {
    seen := make(map[int]bool)
    for n != 1 && !seen[n] {
        seen[n] = true
        n = nextVal(n)
    }
    return n == 1
}
func nextVal(x int) int {
    s := 0
    for x > 0 {
        d := x % 10
        s += d * d
        x /= 10
    }
    return s
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 6, 7],
      lineMap: { entry: 2, init: 3, loop: 4, mark: 5, step: 6, ret: 7 },
      code: `class Solution:
    def isHappy(self, n: int) -> bool:
        seen = set()
        while n != 1 and n not in seen:
            seen.add(n)
            n = sum(int(d) ** 2 for d in str(n))
        return n == 1`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 7, 9],
      lineMap: { entry: 3, init: 4, loop: 5, mark: 6, step: 7, ret: 9 },
      code: `class Solution {
public:
    bool isHappy(int n) {
        unordered_set<int> seen;
        while (n != 1 && !seen.count(n)) {
            seen.insert(n);
            n = nextVal(n);
        }
        return n == 1;
    }
private:
    int nextVal(int x) {
        int s = 0;
        for (; x > 0; x /= 10) s += (x % 10) * (x % 10);
        return s;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 6, 8],
      lineMap: { entry: 2, init: 3, loop: 4, mark: 5, step: 6, ret: 8 },
      code: `class Solution {
    public boolean isHappy(int n) {
        Set<Integer> seen = new HashSet<>();
        while (n != 1 && !seen.contains(n)) {
            seen.add(n);
            n = nextVal(n);
        }
        return n == 1;
    }
    private int nextVal(int x) {
        int s = 0;
        for (; x > 0; x /= 10) {
            int d = x % 10;
            s += d * d;
        }
        return s;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const startN = parseIntStrict(inputs.n ?? '', 1, 2_147_483_647);
    if (startN === null) return [];
    const frames: V2TraceFrame[] = [];
    const seen = new Set<number>();
    const orbit: number[] = [startN];
    let n = startN;

    const legend: V2TraceFrame['legend'] = [
      { label: '当前节点 n', tone: 'sky' },
      { label: '抵达 1（快乐）', tone: 'emerald' },
      { label: '重访成环', tone: 'pink' },
    ];

    const buildSeq = (dupVal: number | null, done: boolean) =>
      orbit.map((v, idx) => {
        const isLast = idx === orbit.length - 1;
        let tone: 'neutral' | 'sky' | 'pink' | 'emerald' = 'neutral';
        if (dupVal !== null && v === dupVal) tone = 'pink';
        else if (done && v === 1 && isLast) tone = 'emerald';
        else if (isLast) tone = 'sky';
        return {
          value: String(v),
          sub: `#${idx}`,
          tone,
          pointer: isLast ? 'n' : undefined,
        };
      });

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入正整数 $n = ${n}$，沿各位平方和轨道迭代检测是否收敛至 $1$。`,
          vars: [{ name: 'n', value: String(n), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '初始输入',
          equationTex: `n = ${n}`,
          sequence: buildSeq(null, false),
          cards: [
            { label: '当前值 n', value: String(n), tone: 'sky' },
            { label: 'seen 集合大小', value: '0' },
          ],
        },
        { legend, badges: [{ label: 'n', value: String(n), tone: 'sky' }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'seen = {}',
          caption: '初始化空哈希集合 $\\text{seen}$，用于 $O(1)$ 记录轨道上已经访问过的数值。',
          vars: [
            { name: 'n', value: String(n) },
            { name: 'seen', value: '{}', changed: true },
          ],
        },
        {
          equationLabel: '初始化判重表',
          equationTex: '\\text{seen} = \\varnothing',
          sequence: buildSeq(null, false),
          cards: [
            { label: '当前值 n', value: String(n), tone: 'sky' },
            { label: 'seen 集合', value: '{}', sub: '0 个元素' },
          ],
        },
        { legend, badges: [{ label: 'n', value: String(n), tone: 'sky' }, { label: '|seen|', value: '0' }] }
      )
    );

    while (n !== 1 && !seen.has(n)) {
      const prev = n;
      seen.add(prev);
      const nxt = nextSquareSum(prev);
      const expr = digitSquareExpr(prev);

      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: '入表',
            lineKey: 'mark',
            inlay: `seen.add(${prev})`,
            caption: `$n = ${prev} \\ne 1$ 且不在 $\\text{seen}$ 中，将 $${prev}$ 写入 $\\text{seen}$ 标记已访问。`,
            vars: [
              { name: 'n', value: String(prev), tone: 'sky' },
              { name: 'seen', value: `{${Array.from(seen).join(', ')}}`, changed: true },
            ],
          },
          {
            equationLabel: '写入已见集合',
            equationTex: `${prev} \\notin \\text{seen} \\implies \\text{seen} \\leftarrow \\text{seen} \\cup \\{${prev}\\}`,
            sequence: buildSeq(null, false),
            cards: [
              { label: '当前值 n', value: String(prev), tone: 'sky' },
              { label: 'seen 集合', value: `{${Array.from(seen).join(', ')}}`, sub: `${seen.size} 个已见值`, tone: 'sky' },
            ],
          },
          { legend, badges: [{ label: 'n', value: String(prev), tone: 'sky' }, { label: '|seen|', value: String(seen.size) }] }
        )
      );

      n = nxt;
      orbit.push(n);
      const isHitCycle = seen.has(n);
      const isOne = n === 1;

      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: '平方和',
            lineKey: 'step',
            inlay: `${prev} -> ${n}`,
            caption: `计算各位平方和：$${expr} = ${n}$，推进 $n = ${n}$。`,
            vars: [
              { name: 'prev', value: String(prev) },
              { name: 'n', value: String(n), changed: true, tone: isOne ? 'emerald' : isHitCycle ? 'pink' : 'sky' },
              { name: '|seen|', value: String(seen.size) },
            ],
          },
          {
            equationLabel: '各位平方和转移',
            equationTex: `\\text{next}(${prev}) = ${expr} = ${n}`,
            sequence: buildSeq(isHitCycle ? n : null, isOne),
            cards: [
              { label: '新值 n', value: String(n), tone: isOne ? 'emerald' : isHitCycle ? 'pink' : 'sky' },
              { label: 'seen 集合', value: `{${Array.from(seen).join(', ')}}`, sub: `${seen.size} 个已见值` },
            ],
          },
          {
            legend,
            badges: [
              { label: 'n', value: String(n), tone: isOne ? 'emerald' : isHitCycle ? 'pink' : 'sky' },
              { label: '|seen|', value: String(seen.size) },
            ],
          }
        )
      );
    }

    const ans = n === 1;
    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${ans}`,
          caption: ans
            ? `轨道抵达 $n = 1$，跳出循环并返回 \`true\`，说明 $${startN}$ 是快乐数。`
            : `值 $${n}$ 已存在于 $\\text{seen}$ 中，检测到死循环，跳出循环并返回 \`false\`。`,
          vars: [
            { name: 'n', value: String(n), tone: ans ? 'emerald' : 'pink' },
            { name: 'return', value: String(ans), changed: true, tone: ans ? 'emerald' : 'pink' },
          ],
          returnValue: String(ans),
        },
        {
          equationLabel: ans ? '收敛到 1' : '检测到循环',
          equationTex: ans ? `n = 1 \\implies \\text{true}` : `n = ${n} \\in \\text{seen} \\implies \\text{false}`,
          sequence: buildSeq(ans ? null : n, ans),
          cards: [
            { label: '终点值 n', value: String(n), tone: ans ? 'emerald' : 'pink' },
            { label: '轨道长度', value: String(orbit.length) },
            { label: '返回结果', value: String(ans), tone: ans ? 'emerald' : 'pink' },
          ],
          isReturn: true,
        },
        {
          legend,
          badges: [{ label: 'return', value: String(ans), tone: ans ? 'emerald' : 'pink' }],
        }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #242. 有效的字母异位词 (Valid Anagram)
// ---------------------------------------------------------------------------
const spec242: V2ProblemSpec = {
  id: 242,
  archetype: '频次桶计数',
  triggerCue: '看到「判断两字符串重排后能否相等（小写字母集）」，优先想到**26 桶频次差分**：先对 $s$ 加计数、再对 $t$ 减计数并逢负早停。',
  summary: '先判两串等长，再用固定 $26$ 格频次数组统计 $s$ 的字母增量、扣除 $t$ 的字母减量；只要途中不出现负桶，等长即保证最终全零。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '把两个字符串分别排序再逐位比对',
      lead: '将 $s$ 与 $t$ 各自排序后直接比较相等性，代码只需一行，但排序需要 $O(n \\log n)$ 时间与 $O(n)$ 拷贝空间。',
      bullets: [
        '异位词判定只关心每种字母出现了几次，完全不关心字符顺序，排序做了多余工作。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '字符集固定为 $26$ 个小写字母，可直接数组桶计数',
      lead: '异位词等价于字符多重集完全相等。将 `' + 'a' + '` 到 `' + 'z' + '` 映射到下标 $0 \\dots 25$，单次计数操作为真 $O(1)$ 访存。',
      bullets: [
        '若 $|s| \\ne |t|$，字符总数已不同，可先一步 $O(1)$ 返回 `false`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '等长条件下「无负即全零」，扫 $t$ 时逢负早停',
      lead: '先扫 $s$ 累加 `freq[c]`，再扫 $t$ 逐字符减 $1$；一旦某桶小于 $0$ 立即返回 `false`。因为两串总增量等于总减量 $n$，全程无负必然意味着最终所有桶归零。',
      formula: '\\sum_{c} \\text{freq}[c] = |s| - |t| = 0 \\;\\land\\; \\forall c,\\,\\text{freq}[c] \\ge 0 \\iff \\forall c,\\,\\text{freq}[c] = 0',
      formulaCaption: '无需第三次遍历验证全零；若扩展到 Unicode 字符集，只需将定长数组换成哈希表。',
      bullets: [
        '时间复杂度 $O(n)$，空间复杂度 $O(26) = O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '忘记预判长度',
      detail: '若不做 $|s| = |t|$ 检查，当 $s = \\text{"ab"}, t = \\text{"a"}$ 时，$t$ 不会把任何桶减到负数，会误判为 `true`。',
    },
    {
      label: 'Unicode 进阶扩展',
      detail: '若输入不再限于小写英文字母，应将 `[26]int` 改为哈希表 `map[rune]int`（按码点计数）。',
    },
  ],
  statement: {
    description: [
      '给定两个字符串 $s$ 和 $t$，编写一个函数来判断 $t$ 是否是 $s$ 的字母异位词。',
      '若 $s$ 和 $t$ 中每个字符出现的次数都相同，则称 $s$ 和 $t$ 互为字母异位词。',
    ],
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: 'true' },
      { input: 's = "rat", t = "car"', output: 'false' },
    ],
    constraints: ['$1 \\le |s|, |t| \\le 5 \\times 10^4$', '$s$ 和 $t$ 仅包含小写英文字母'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-28', placeholder: 'anagram', maxLength: 14 },
    { key: 't', label: 't =', widthClass: 'w-28', placeholder: 'nagaram', maxLength: 14 },
  ],
  presets: [
    { id: 'ex1', label: 'anagram / nagaram', inputs: { s: 'anagram', t: 'nagaram' }, expectedReturn: 'true' },
    { id: 'ex2', label: 'rat / car', inputs: { s: 'rat', t: 'car' }, expectedReturn: 'false' },
    { id: 'edge', label: 'ab / a (不等长)', inputs: { s: 'ab', t: 'a' }, expectedReturn: 'false' },
  ],
  invalidMessage: '请输入仅包含小写英文字母且长度在 1 到 14 之间的字符串 s 和 t。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [2, 5, 9, 11],
      lineMap: { entry: 1, lenCheck: 2, init: 3, inc: 5, dec: 8, fail: 9, retTrue: 11 },
      code: `func isAnagram(s string, t string) bool {
    if len(s) != len(t) { return false }
    var freq [26]int
    for i := 0; i < len(s); i++ {
        freq[s[i]-'a']++
    }
    for i := 0; i < len(t); i++ {
        freq[t[i]-'a']--
        if freq[t[i]-'a'] < 0 { return false }
    }
    return true
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 6, 9, 10],
      lineMap: { entry: 2, lenCheck: 3, init: 4, inc: 6, dec: 8, fail: 9, retTrue: 10 },
      code: `class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        if len(s) != len(t): return False
        freq = [0] * 26
        for ch in s:
            freq[ord(ch) - 97] += 1
        for ch in t:
            freq[ord(ch) - 97] -= 1
            if freq[ord(ch) - 97] < 0: return False
        return True`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 7, 10, 12],
      lineMap: { entry: 3, lenCheck: 4, init: 5, inc: 7, dec: 9, fail: 10, retTrue: 12 },
      code: `class Solution {
public:
    bool isAnagram(string s, string t) {
        if (s.size() != t.size()) return false;
        int freq[26] = {0};
        for (char c : s)
            freq[c - 'a']++;
        for (char c : t) {
            freq[c - 'a']--;
            if (freq[c - 'a'] < 0) return false;
        }
        return true;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [3, 6, 10, 12],
      lineMap: { entry: 2, lenCheck: 3, init: 4, inc: 6, dec: 9, fail: 10, retTrue: 12 },
      code: `class Solution {
    public boolean isAnagram(String s, String t) {
        if (s.length() != t.length()) return false;
        int[] freq = new int[26];
        for (int i = 0; i < s.length(); i++)
            freq[s.charAt(i) - 'a']++;
        for (int i = 0; i < t.length(); i++) {
            int idx = t.charAt(i) - 'a';
            freq[idx]--;
            if (freq[idx] < 0) return false;
        }
        return true;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    const t = (inputs.t ?? '').trim();
    if (!/^[a-z]{1,14}$/.test(s) || !/^[a-z]{1,14}$/.test(t)) return [];

    const frames: V2TraceFrame[] = [];
    const freq = new Map<string, number>();
    const legend: V2TraceFrame['legend'] = [
      { label: '当前扫描字符', tone: 'sky' },
      { label: '频次归零/合法', tone: 'emerald' },
      { label: '超额减负/不等长', tone: 'pink' },
    ];

    const freqSummary = () => {
      const entries = Array.from(freq.entries()).sort((a, b) => a[0].localeCompare(b[0]));
      if (entries.length === 0) return '{}';
      return entries.map(([ch, c]) => `${ch}:${c}`).join('  ');
    };

    const buildStrSeq = (str: string, activeIdx: number, prefix: string, failIdx = -1) =>
      str.split('').map((ch, idx) => ({
        value: ch,
        sub: `${prefix}[${idx}]`,
        tone: (idx === failIdx ? 'pink' : idx === activeIdx ? 'sky' : idx < activeIdx ? 'emerald' : 'neutral') as
          | 'neutral'
          | 'sky'
          | 'pink'
          | 'emerald',
        pointer: idx === activeIdx ? `i=${idx}` : undefined,
      }));

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `|s| = ${s.length}, |t| = ${t.length}`,
          caption: `传入字符串 $s = \\text{"${s}"}$ 与 $t = \\text{"${t}"}$，先检查长度再统计 26 字母频次差。`,
          vars: [
            { name: 's', value: `"${s}"`, changed: true, tone: 'sky' },
            { name: 't', value: `"${t}"`, changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '输入字符串',
          equationTex: `|s| = ${s.length}, \\quad |t| = ${t.length}`,
          sequence: buildStrSeq(s, -1, 's'),
          cards: [
            { label: 's', value: `"${s}"`, sub: `长度 ${s.length}`, tone: 'sky' },
            { label: 't', value: `"${t}"`, sub: `长度 ${t.length}`, tone: 'sky' },
          ],
        },
        { legend, badges: [{ label: '|s|', value: String(s.length) }, { label: '|t|', value: String(t.length) }] }
      )
    );

    if (s.length !== t.length) {
      frames.push(
        mathFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'lenCheck',
            inlay: 'len(s) != len(t) -> false',
            caption: `$|s| = ${s.length} \\ne |t| = ${t.length}$，字符总数不同，不可能互为异位词，直接返回 \`false\`。`,
            vars: [
              { name: '|s|', value: String(s.length), tone: 'pink' },
              { name: '|t|', value: String(t.length), tone: 'pink' },
              { name: 'return', value: 'false', changed: true, tone: 'pink' },
            ],
            returnValue: 'false',
          },
          {
            equationLabel: '长度预判失败',
            equationTex: `|s| = ${s.length} \\ne ${t.length} = |t| \\implies \\text{false}`,
            sequence: buildStrSeq(s, -1, 's'),
            cards: [
              { label: '|s| vs |t|', value: `${s.length} != ${t.length}`, tone: 'pink' },
              { label: '返回结果', value: 'false', tone: 'pink' },
            ],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: 'false', tone: 'pink' }] }
        )
      );
      return frames;
    }

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'freq = [0]*26',
          caption: `长度相等（均为 $${s.length}$），初始化 26 格频次桶 \`freq\` 全为 $0$。`,
          vars: [{ name: 'freq', value: 'all 0', changed: true }],
        },
        {
          equationLabel: '初始化 26 桶',
          equationTex: `|s| = |t| = ${s.length}, \\quad \\text{freq}[0..25] = 0`,
          sequence: buildStrSeq(s, -1, 's'),
          cards: [
            { label: '阶段', value: '阶段一：扫描 s (+1)', tone: 'sky' },
            { label: '活跃频次桶', value: '{}', sub: '等待累加' },
          ],
        },
        { legend, badges: [{ label: 'len', value: String(s.length), tone: 'emerald' }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      const nextCnt = (freq.get(ch) ?? 0) + 1;
      freq.set(ch, nextCnt);
      frames.push(
        mathFrame(
          {
            stage: 'PHASE1',
            stageLabel: `s[${i}]`,
            lineKey: 'inc',
            inlay: `freq['${ch}'] = ${nextCnt}`,
            caption: `扫描 $s[${i}] = \\text{'${ch}'}$，对应桶计数加 $1$，变为 $${nextCnt}$。`,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: 'sky' },
              { name: 'ch', value: `'${ch}'`, changed: true, tone: 'sky' },
              { name: `freq['${ch}']`, value: String(nextCnt), changed: true, tone: 'sky' },
            ],
          },
          {
            equationLabel: '阶段一：统计 s 增量',
            equationTex: `\\text{freq}[\\text{'${ch}'}] \\leftarrow ${nextCnt}`,
            sequence: buildStrSeq(s, i, 's'),
            cards: [
              { label: '当前字符', value: `'${ch}'`, sub: `s[${i}]`, tone: 'sky' },
              { label: 'freq 桶状态', value: freqSummary(), tone: 'sky' },
            ],
          },
          { legend, badges: [{ label: 'phase', value: 's (+1)', tone: 'sky' }, { label: `freq[${ch}]`, value: String(nextCnt) }] }
        )
      );
    }

    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      const nextCnt = (freq.get(ch) ?? 0) - 1;
      freq.set(ch, nextCnt);
      const isNeg = nextCnt < 0;

      frames.push(
        mathFrame(
          {
            stage: 'PHASE2',
            stageLabel: `t[${i}]`,
            lineKey: 'dec',
            inlay: `freq['${ch}'] = ${nextCnt}`,
            caption: `扫描 $t[${i}] = \\text{'${ch}'}$，对应桶计数减 $1$，变为 $${nextCnt}$。`,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: isNeg ? 'pink' : 'sky' },
              { name: 'ch', value: `'${ch}'`, changed: true, tone: isNeg ? 'pink' : 'sky' },
              { name: `freq['${ch}']`, value: String(nextCnt), changed: true, tone: isNeg ? 'pink' : 'emerald' },
            ],
          },
          {
            equationLabel: '阶段二：扣除 t 频次',
            equationTex: `\\text{freq}[\\text{'${ch}'}] \\leftarrow ${nextCnt}`,
            sequence: buildStrSeq(t, i, 't', isNeg ? i : -1),
            cards: [
              { label: '当前字符', value: `'${ch}'`, sub: `t[${i}]`, tone: isNeg ? 'pink' : 'sky' },
              { label: 'freq 桶状态', value: freqSummary(), tone: isNeg ? 'pink' : 'neutral' },
            ],
          },
          {
            legend,
            badges: [
              { label: 'phase', value: 't (-1)', tone: isNeg ? 'pink' : 'sky' },
              { label: `freq[${ch}]`, value: String(nextCnt), tone: isNeg ? 'pink' : 'emerald' },
            ],
          }
        )
      );

      if (isNeg) {
        frames.push(
          mathFrame(
            {
              stage: 'RETURN',
              stageLabel: '返回',
              lineKey: 'fail',
              inlay: `freq['${ch}'] < 0 -> false`,
              caption: `字符 $\\text{'${ch}'}$ 在 $t$ 中出现次数超过 $s$（桶值降为 $${nextCnt} < 0$），提前返回 \`false\`。`,
              vars: [
                { name: `freq['${ch}']`, value: String(nextCnt), tone: 'pink' },
                { name: 'return', value: 'false', changed: true, tone: 'pink' },
              ],
              returnValue: 'false',
            },
            {
              equationLabel: '逢负早停',
              equationTex: `\\text{freq}[\\text{'${ch}'}] = ${nextCnt} < 0 \\implies \\text{false}`,
              sequence: buildStrSeq(t, i, 't', i),
              cards: [
                { label: '失配字符', value: `'${ch}'`, sub: `freq = ${nextCnt}`, tone: 'pink' },
                { label: '返回结果', value: 'false', tone: 'pink' },
              ],
              isReturn: true,
            },
            { legend, badges: [{ label: 'return', value: 'false', tone: 'pink' }] }
          )
        );
        return frames;
      }
    }

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'retTrue',
          inlay: 'return true',
          caption: `两串等长且扣减 $t$ 全程无负数，所有 26 桶必然归零，返回 \`true\`。`,
          vars: [{ name: 'return', value: 'true', changed: true, tone: 'emerald' }],
          returnValue: 'true',
        },
        {
          equationLabel: '全部归零',
          equationTex: '\\forall c \\in \\Sigma,\\; \\text{freq}[c] = 0 \\implies \\text{true}',
          sequence: buildStrSeq(t, t.length, 't'),
          cards: [
            { label: 'freq 桶状态', value: freqSummary(), sub: '全部为 0', tone: 'emerald' },
            { label: '返回结果', value: 'true', tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: 'true', tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #349. 两个数组的交集 (Intersection of Two Arrays)
// ---------------------------------------------------------------------------
const spec349: V2ProblemSpec = {
  id: 349,
  archetype: '哈希集合求交',
  triggerCue: '看到「求两个无序数组的唯一交集」，优先想到**哈希集合预存一方 + 查表命中即删**，在线性时间内同步完成查找与去重。',
  summary: '将 $\\text{nums}_1$ 全部存入哈希集合 $\\text{seen}$，再扫描 $\\text{nums}_2$：若元素在 $\\text{seen}$ 中，加入结果并立刻从 $\\text{seen}$ 删除以保证结果唯一。',
  timeTex: 'O(m + n)',
  spaceTex: 'O(m)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '双重循环枚举并手动检查结果去重',
      lead: '对 $\\text{nums}_1$ 的每个元素在 $\\text{nums}_2$ 中线性查找，同时检查结果数组是否已含该值，时间复杂度高达 $O(m \\cdot n)$。',
      bullets: [
        '输入包含大量重复元素，重复查找既浪费时间又容易写错去重逻辑。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '用哈希集合把存在性查询与去重一次合并',
      lead: '将 $\\text{nums}_1$ 建成哈希集合 $\\text{seen}$，既自动去除了 $\\text{nums}_1$ 内部重复，又将成员判定压到均摊 $O(1)$。',
      bullets: [
        '遍历 $\\text{nums}_2$ 时若某元素多次命中，仍需防止重复写入结果。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '命中即删（Consume-on-Hit），单集合完成唯一交集',
      lead: '扫描 $\\text{nums}_2$ 中的 $x$：当 $x \\in \\text{seen}$ 时，将 $x$ 加入 `ans` 并立即执行 `delete(seen, x)`，此后 $\\text{nums}_2$ 再遇到相同的 $x$ 自然不会重复收录。',
      formula: 'x \\in \\text{seen} \\implies \\text{ans.push}(x),\\; \\text{seen} \\leftarrow \\text{seen} \\setminus \\{x\\}',
      formulaCaption: '省去第二个去重集合；若题目值域固定 $0 \\le x \\le 1000$，也可将集合替换为布尔桶数组。',
      bullets: [
        '总时间复杂度 $O(m + n)$，空间复杂度 $O(m)$（可对较短数组建集以压低空间）。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '输出不能含重复值',
      detail: '即使某个数在两个数组中各出现多次（如示例 1 中的 `2`），交集结果中也只能保留一次。',
    },
    {
      label: '命中后立即删除键',
      detail: '从 $\\text{seen}$ 中删除已命中的元素，可避免再开第二个 `resSet`，逻辑更简洁。',
    },
  ],
  statement: {
    description: [
      '给定两个数组 $\\text{nums}_1$ 和 $\\text{nums}_2$，返回它们的交集。输出结果中的每个元素一定是唯一的，不考虑输出顺序。',
    ],
    examples: [
      { input: 'nums1 = [1,2,2,1], nums2 = [2,2]', output: '[2]' },
      { input: 'nums1 = [4,9,5], nums2 = [9,4,9,8,4]', output: '[9,4]', explanation: '`[4,9]` 也是可通过的答案。' },
    ],
    constraints: ['$1 \\le |\\text{nums}_1|, |\\text{nums}_2| \\le 1000$', '$0 \\le \\text{nums}_1[i], \\text{nums}_2[i] \\le 1000$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'nums1', label: 'nums1 =', widthClass: 'w-32', placeholder: '1, 2, 2, 1', maxLength: 40 },
    { key: 'nums2', label: 'nums2 =', widthClass: 'w-32', placeholder: '2, 2', maxLength: 40 },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,2,1] ∩ [2,2]', inputs: { nums1: '1, 2, 2, 1', nums2: '2, 2' }, expectedReturn: '[2]' },
    { id: 'ex2', label: '[4,9,5] ∩ [9,4,9,8,4]', inputs: { nums1: '4, 9, 5', nums2: '9, 4, 9, 8, 4' }, expectedReturn: '[9, 4]' },
    { id: 'edge', label: '[1,3,5] ∩ [2,4] (空交集)', inputs: { nums1: '1, 3, 5', nums2: '2, 4' }, expectedReturn: '[]' },
  ],
  invalidMessage: '请为 nums1 和 nums2 各输入 1 到 10 个范围在 0 到 1000 的整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 8, 9, 13],
      lineMap: { entry: 1, init: 2, build: 4, check: 8, hit: 9, ret: 13 },
      code: `func intersection(nums1 []int, nums2 []int) []int {
    seen := make(map[int]bool)
    for _, x := range nums1 {
        seen[x] = true
    }
    ans := []int{}
    for _, x := range nums2 {
        if seen[x] {
            ans = append(ans, x)
            delete(seen, x)
        }
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 7, 10],
      lineMap: { entry: 2, init: 3, build: 4, check: 7, hit: 8, ret: 10 },
      code: `class Solution:
    def intersection(self, nums1: List[int], nums2: List[int]) -> List[int]:
        seen = set()
        for x in nums1: seen.add(x)
        ans = []
        for x in nums2:
            if x in seen:
                ans.append(x)
                seen.remove(x)
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 8, 13],
      lineMap: { entry: 3, init: 4, build: 5, check: 8, hit: 9, ret: 13 },
      code: `class Solution {
public:
    vector<int> intersection(vector<int>& nums1, vector<int>& nums2) {
        unordered_set<int> seen;
        for (int x : nums1) seen.insert(x);
        vector<int> ans;
        for (int x : nums2) {
            if (seen.count(x)) {
                ans.push_back(x);
                seen.erase(x);
            }
        }
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 7, 11],
      lineMap: { entry: 2, init: 3, build: 4, check: 7, hit: 8, ret: 11 },
      code: `class Solution {
    public int[] intersection(int[] nums1, int[] nums2) {
        Set<Integer> seen = new HashSet<>();
        for (int x : nums1) seen.add(x);
        List<Integer> ans = new ArrayList<>();
        for (int x : nums2) {
            if (seen.remove(x)) {
                ans.add(x);
            }
        }
        return ans.stream().mapToInt(Integer::intValue).toArray();
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const a = parseIntList(inputs.nums1 ?? '', { minLen: 1, maxLen: 10, minVal: 0, maxVal: 1000 });
    const b = parseIntList(inputs.nums2 ?? '', { minLen: 1, maxLen: 10, minVal: 0, maxVal: 1000 });
    if (!a || !b) return [];

    const frames: V2TraceFrame[] = [];
    const seen = new Set<number>();
    const ans: number[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前扫描元素', tone: 'sky' },
      { label: '命中并去重收录', tone: 'emerald' },
      { label: '未命中/已消耗', tone: 'pink' },
    ];

    const fmtSet = () => (seen.size ? `{${Array.from(seen).join(', ')}}` : '{}');

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `m = ${a.length}, n = ${b.length}`,
          caption: `传入 $\\text{nums}_1 = ${fmtIntArr(a)}$ 与 $\\text{nums}_2 = ${fmtIntArr(b)}$，准备建集合求唯一交集。`,
          vars: [
            { name: 'nums1', value: fmtIntArr(a), changed: true, tone: 'sky' },
            { name: 'nums2', value: fmtIntArr(b), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '输入两数组',
          equationTex: `|\\text{nums}_1| = ${a.length}, \\quad |\\text{nums}_2| = ${b.length}`,
          sequence: a.map((v, idx) => ({ value: String(v), sub: `a[${idx}]` })),
          cards: [
            { label: 'nums1', value: fmtIntArr(a) },
            { label: 'nums2', value: fmtIntArr(b) },
          ],
        },
        { legend, badges: [{ label: '|nums1|', value: String(a.length) }, { label: '|nums2|', value: String(b.length) }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'seen = {}',
          caption: '初始化空哈希集合 $\\text{seen}$，先录入 $\\text{nums}_1$ 中的去重元素。',
          vars: [{ name: 'seen', value: '{}', changed: true }],
        },
        {
          equationLabel: '初始化哈希集合',
          equationTex: '\\text{seen} = \\varnothing',
          sequence: a.map((v, idx) => ({ value: String(v), sub: `a[${idx}]` })),
          cards: [
            { label: 'seen 集合', value: '{}', tone: 'sky' },
            { label: '交集 ans', value: '[]' },
          ],
        },
        { legend, badges: [{ label: '|seen|', value: '0' }] }
      )
    );

    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      const existed = seen.has(x);
      seen.add(x);
      frames.push(
        mathFrame(
          {
            stage: 'PHASE1',
            stageLabel: `建集 [${i}]`,
            lineKey: 'build',
            inlay: `seen[${x}] = true`,
            caption: existed
              ? `扫描 $\\text{nums}_1[${i}] = ${x}$，已在集合中，自动去重。`
              : `扫描 $\\text{nums}_1[${i}] = ${x}$，写入哈希集合 $\\text{seen}$。`,
            vars: [
              { name: 'x', value: String(x), changed: true, tone: 'sky' },
              { name: 'seen', value: fmtSet(), changed: !existed },
            ],
          },
          {
            equationLabel: '阶段一：录入 nums1',
            equationTex: `\\text{seen} \\leftarrow \\text{seen} \\cup \\{${x}\\}`,
            sequence: a.map((v, idx) => ({
              value: String(v),
              sub: `a[${idx}]`,
              tone: idx === i ? 'sky' : idx < i ? 'emerald' : 'neutral',
              pointer: idx === i ? `i=${i}` : undefined,
            })),
            cards: [
              { label: 'seen 集合', value: fmtSet(), sub: `${seen.size} 个唯一值`, tone: 'sky' },
              { label: '交集 ans', value: fmtIntArr(ans) },
            ],
          },
          { legend, badges: [{ label: '|seen|', value: String(seen.size), tone: 'sky' }] }
        )
      );
    }

    for (let i = 0; i < b.length; i++) {
      const x = b[i];
      const hit = seen.has(x);
      if (hit) {
        ans.push(x);
        seen.delete(x);
        frames.push(
          mathFrame(
            {
              stage: 'PHASE2',
              stageLabel: `命中 [${i}]`,
              lineKey: 'hit',
              inlay: `hit ${x}, delete`,
              caption: `$\\text{nums}_2[${i}] = ${x}$ 命中 $\\text{seen}$！加入 \`ans\` 并立即从 $\\text{seen}$ 删除以防重复收录。`,
              vars: [
                { name: 'x', value: String(x), changed: true, tone: 'emerald' },
                { name: 'ans', value: fmtIntArr(ans), changed: true, tone: 'emerald' },
                { name: 'seen', value: fmtSet(), changed: true },
              ],
            },
            {
              equationLabel: '阶段二：查表命中并消耗',
              equationTex: `${x} \\in \\text{seen} \\implies \\text{ans.push}(${x}),\\; \\text{delete}(${x})`,
              sequence: b.map((v, idx) => ({
                value: String(v),
                sub: `b[${idx}]`,
                tone: idx === i ? 'emerald' : 'neutral',
                pointer: idx === i ? `j=${i}` : undefined,
              })),
              cards: [
                { label: '剩余 seen', value: fmtSet() },
                { label: '交集 ans', value: fmtIntArr(ans), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'hit', value: String(x), tone: 'emerald' }, { label: '|ans|', value: String(ans.length), tone: 'emerald' }] }
          )
        );
      } else {
        frames.push(
          mathFrame(
            {
              stage: 'PHASE2',
              stageLabel: `跳过 [${i}]`,
              lineKey: 'check',
              inlay: `${x} not in seen`,
              caption: `$\\text{nums}_2[${i}] = ${x}$ 不在剩余 $\\text{seen}$ 中（不存在或已收录过），跳过。`,
              vars: [
                { name: 'x', value: String(x), changed: true, tone: 'pink' },
                { name: 'ans', value: fmtIntArr(ans) },
              ],
            },
            {
              equationLabel: '阶段二：查表未命中',
              equationTex: `${x} \\notin \\text{seen} \\implies \\text{skip}`,
              sequence: b.map((v, idx) => ({
                value: String(v),
                sub: `b[${idx}]`,
                tone: idx === i ? 'pink' : 'neutral',
                pointer: idx === i ? `j=${i}` : undefined,
              })),
              cards: [
                { label: '剩余 seen', value: fmtSet() },
                { label: '交集 ans', value: fmtIntArr(ans) },
              ],
            },
            { legend, badges: [{ label: 'skip', value: String(x), tone: 'pink' }, { label: '|ans|', value: String(ans.length) }] }
          )
        );
      }
    }

    const retStr = fmtIntArr(ans);
    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${retStr}`,
          caption: `扫描完毕，返回唯一交集 $${retStr}$。`,
          vars: [{ name: 'ans', value: retStr, changed: true, tone: 'emerald' }],
          returnValue: retStr,
        },
        {
          equationLabel: '交集结果',
          equationTex: `\\text{nums}_1 \\cap \\text{nums}_2 = ${retStr}`,
          sequence: ans.length
            ? ans.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'emerald' as const }))
            : [{ value: '∅', sub: '空交集', tone: 'neutral' as const }],
          cards: [
            { label: '交集大小', value: String(ans.length), tone: 'emerald' },
            { label: '返回结果', value: retStr, tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: retStr, tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #454. 四数相加 II (4Sum II)
// ---------------------------------------------------------------------------
const spec454: V2ProblemSpec = {
  id: 454,
  archetype: '分组半和哈希',
  triggerCue: '看到「四个独立数组各选一个元素使其和为 $0$，统计下标元组个数」，优先想到**两两折半分组 + 频次哈希查补数**，将 $O(n^4)$ 降至 $O(n^2)$。',
  summary: '将四数之和拆为 $(a + b) = -(c + d)$：先用哈希表统计 $A \\times B$ 所有两两之和的出现次数，再枚举 $C \\times D$ 累加补数 $-(c + d)$ 的频次。',
  timeTex: 'O(n^2)',
  spaceTex: 'O(n^2)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '四重循环枚举 $(i, j, k, l)$ 为什么超时？',
      lead: '数组长度可达 $n \\le 200$，四重循环需要检查 $n^4 = 1.6 \\times 10^9$ 个元组，远超时间限制。',
      bullets: [
        '四个数组彼此独立，不同下标的相同数值都应计入，无需去重。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '为何「两两折半」优于「一三分组」？',
      lead: '若枚举前三组再查第四组，仍是 $O(n^3)$；而将四个数组均分为两组 $(A, B)$ 与 $(C, D)$，两侧规模均衡为 $n^2 \\le 4 \\times 10^4$。',
      bullets: [
        '关键语义升级：哈希表存的是「半和 $\\to$ 出现次数」，命中时累加次数而非加 $1$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '先建 $A+B$ 频次表，再查 $-(c+d)$ 累加贡献',
      lead: '第一趟双重循环对每对 $(a, b)$ 执行 `ab[a + b]++`；第二趟双重循环对每对 $(c, d)$ 查询补数 `-(c + d)`，将 `ab[-(c + d)]` 累加到答案。',
      formula: 'a + b + c + d = 0 \\iff a + b = -(c + d), \\qquad \\text{ans} = \\sum_{c \\in C,\\, d \\in D} \\text{ab}[-(c + d)]',
      formulaCaption: '两趟 $O(n^2)$ 扫描完成折半相遇，是两数之和补数思想的高维计数推广。',
      bullets: [
        '时间复杂度 $O(n^2)$，空间复杂度 $O(n^2)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '存频次而非布尔标记',
      detail: '同一个半和可能由多对 $(i, j)$ 产生，必须累加 `ab[-(c+d)]` 的次数；若用布尔集合会严重漏计（如全零数组应返回 $n^4$）。',
    },
    {
      label: '补数符号别写反',
      detail: '查询的键是 `-(c + d)` 而非 `c + d`，因为等式条件是 $(a + b) + (c + d) = 0$。',
    },
  ],
  statement: {
    description: [
      '给你四个长度均为 $n$ 的整数数组 $\\text{nums}_1, \\text{nums}_2, \\text{nums}_3, \\text{nums}_4$，请你计算有多少个下标元组 $(i, j, k, l)$ 满足 $\\text{nums}_1[i] + \\text{nums}_2[j] + \\text{nums}_3[k] + \\text{nums}_4[l] = 0$。',
    ],
    examples: [
      { input: 'nums1=[1,2], nums2=[-2,-1], nums3=[-1,2], nums4=[0,2]', output: '2', explanation: '元组 $(0,0,0,1)$ 与 $(1,1,0,0)$ 的四数之和为 $0$。' },
      { input: 'nums1=[0], nums2=[0], nums3=[0], nums4=[0]', output: '1' },
    ],
    constraints: ['$1 \\le n \\le 200$', '$-2^{28} \\le \\text{nums}_k[i] \\le 2^{28}$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'nums1', label: 'A =', widthClass: 'w-24', placeholder: '1, 2', maxLength: 24 },
    { key: 'nums2', label: 'B =', widthClass: 'w-24', placeholder: '-2, -1', maxLength: 24 },
    { key: 'nums3', label: 'C =', widthClass: 'w-24', placeholder: '-1, 2', maxLength: 24 },
    { key: 'nums4', label: 'D =', widthClass: 'w-24', placeholder: '0, 2', maxLength: 24 },
  ],
  presets: [
    {
      id: 'ex1',
      label: '官方示例 1 (ans=2)',
      inputs: { nums1: '1, 2', nums2: '-2, -1', nums3: '-1, 2', nums4: '0, 2' },
      expectedReturn: '2',
    },
    {
      id: 'ex2',
      label: '全零单元素 (ans=1)',
      inputs: { nums1: '0', nums2: '0', nums3: '0', nums4: '0' },
      expectedReturn: '1',
    },
    {
      id: 'edge',
      label: '重复计数 2^4 (ans=16)',
      inputs: { nums1: '1, 1', nums2: '-1, -1', nums3: '1, 1', nums4: '-1, -1' },
      expectedReturn: '16',
    },
  ],
  invalidMessage: '请为 A、B、C、D 输入等长的 1 到 4 个整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [5, 11, 12, 16],
      lineMap: { entry: 1, init: 2, build: 5, query: 11, hit: 12, ret: 16 },
      code: `func fourSumCount(nums1, nums2, nums3, nums4 []int) int {
    ab := make(map[int]int)
    for _, a := range nums1 {
        for _, b := range nums2 {
            ab[a+b]++
        }
    }
    ans := 0
    for _, c := range nums3 {
        for _, d := range nums4 {
            if cnt, ok := ab[-(c + d)]; ok {
                ans += cnt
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
      breakpoints: [6, 10, 11],
      lineMap: { entry: 2, init: 3, build: 6, query: 9, hit: 10, ret: 11 },
      code: `class Solution:
    def fourSumCount(self, nums1: List[int], nums2: List[int], nums3: List[int], nums4: List[int]) -> int:
        ab = defaultdict(int)
        for a in nums1:
            for b in nums2:
                ab[a + b] += 1
        ans = 0
        for c in nums3:
            for d in nums4:
                ans += ab[-(c + d)]
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [7, 13, 14, 17],
      lineMap: { entry: 3, init: 4, build: 7, query: 13, hit: 14, ret: 17 },
      code: `class Solution {
public:
    int fourSumCount(vector<int>& nums1, vector<int>& nums2, vector<int>& nums3, vector<int>& nums4) {
        unordered_map<int, int> ab;
        for (int a : nums1) {
            for (int b : nums2) {
                ab[a + b]++;
            }
        }
        int ans = 0;
        for (int c : nums3) {
            for (int d : nums4) {
                auto it = ab.find(-(c + d));
                if (it != ab.end()) ans += it->second;
            }
        }
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [6, 12, 15],
      lineMap: { entry: 2, init: 3, build: 6, query: 12, hit: 12, ret: 15 },
      code: `class Solution {
    public int fourSumCount(int[] nums1, int[] nums2, int[] nums3, int[] nums4) {
        Map<Integer, Integer> ab = new HashMap<>();
        for (int a : nums1) {
            for (int b : nums2) {
                ab.merge(a + b, 1, Integer::sum);
            }
        }
        int ans = 0;
        for (int c : nums3) {
            for (int d : nums4) {
                ans += ab.getOrDefault(-(c + d), 0);
            }
        }
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const a = parseIntList(inputs.nums1 ?? '', { minLen: 1, maxLen: 4, minVal: -1000, maxVal: 1000 });
    const b = parseIntList(inputs.nums2 ?? '', { minLen: 1, maxLen: 4, minVal: -1000, maxVal: 1000 });
    const c = parseIntList(inputs.nums3 ?? '', { minLen: 1, maxLen: 4, minVal: -1000, maxVal: 1000 });
    const d = parseIntList(inputs.nums4 ?? '', { minLen: 1, maxLen: 4, minVal: -1000, maxVal: 1000 });
    if (!a || !b || !c || !d) return [];
    const n = a.length;
    if (b.length !== n || c.length !== n || d.length !== n) return [];

    const frames: V2TraceFrame[] = [];
    const ab = new Map<number, number>();
    let ans = 0;
    const legend: V2TraceFrame['legend'] = [
      { label: '建表半和 (a+b)', tone: 'sky' },
      { label: '补数命中累加', tone: 'emerald' },
      { label: '补数未命中', tone: 'pink' },
    ];

    const mapStr = () => {
      const entries = Array.from(ab.entries()).sort((x, y) => x[0] - y[0]);
      return entries.length ? entries.map(([k, v]) => `${k}→${v}`).join(', ') : '{}';
    };

    const abSeq = (highlightKey?: number, tone: 'sky' | 'emerald' | 'pink' = 'sky') => {
      const entries = Array.from(ab.entries()).sort((x, y) => x[0] - y[0]);
      if (entries.length === 0) return [{ value: '∅', sub: 'ab 空表', tone: 'neutral' as const }];
      return entries.map(([k, v]) => ({
        value: `${k}`,
        sub: `×${v}`,
        tone: (highlightKey !== undefined && k === highlightKey ? tone : 'neutral') as
          | 'neutral'
          | 'sky'
          | 'pink'
          | 'emerald',
        pointer: highlightKey !== undefined && k === highlightKey ? `cnt=${v}` : undefined,
      }));
    };

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入四个长度为 $${n}$ 的数组，折半分组为 $(A, B)$ 与 $(C, D)$。`,
          vars: [
            { name: 'A', value: fmtIntArr(a), changed: true, tone: 'sky' },
            { name: 'B', value: fmtIntArr(b), changed: true, tone: 'sky' },
            { name: 'C', value: fmtIntArr(c) },
            { name: 'D', value: fmtIntArr(d) },
          ],
        },
        {
          equationLabel: '折半恒等式',
          equationTex: 'a + b + c + d = 0 \\iff a + b = -(c + d)',
          cards: [
            { label: 'A × B', value: `${fmtIntArr(a)} × ${fmtIntArr(b)}`, sub: `${n * n} 对`, tone: 'sky' },
            { label: 'C × D', value: `${fmtIntArr(c)} × ${fmtIntArr(d)}`, sub: `${n * n} 对` },
          ],
        },
        { legend, badges: [{ label: 'n', value: String(n) }, { label: 'ans', value: '0' }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'ab = {}',
          caption: '初始化频次哈希表 $\\text{ab}$（半和 $\\to$ 对数），开始统计 $A \\times B$ 的所有和。',
          vars: [{ name: 'ab', value: '{}', changed: true }],
        },
        {
          equationLabel: '初始化半和表',
          equationTex: '\\text{ab} = \\varnothing',
          sequence: abSeq(),
          cards: [
            { label: 'ab 频次表', value: '{}' },
            { label: 'ans', value: '0' },
          ],
        },
        { legend, badges: [{ label: '|ab|', value: '0' }, { label: 'ans', value: '0' }] }
      )
    );

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const s = a[i] + b[j];
        const nextV = (ab.get(s) ?? 0) + 1;
        ab.set(s, nextV);
        frames.push(
          mathFrame(
            {
              stage: 'PHASE1',
              stageLabel: `A[${i}]+B[${j}]`,
              lineKey: 'build',
              inlay: `ab[${s}] = ${nextV}`,
              caption: `枚举 $A[${i}] + B[${j}] = ${a[i]} + (${b[j]}) = ${s}$，频次更新为 $\\text{ab}[${s}] = ${nextV}$。`,
              vars: [
                { name: 'a+b', value: String(s), changed: true, tone: 'sky' },
                { name: `ab[${s}]`, value: String(nextV), changed: true, tone: 'sky' },
              ],
            },
            {
              equationLabel: '阶段一：累加 A+B 频次',
              equationTex: `A[${i}] + B[${j}] = ${a[i]} + (${b[j]}) = ${s} \\implies \\text{ab}[${s}] = ${nextV}`,
              sequence: abSeq(s, 'sky'),
              cards: [
                { label: '当前配对', value: `(${a[i]}, ${b[j]})`, sub: `和 = ${s}`, tone: 'sky' },
                { label: 'ab 频次表', value: mapStr(), sub: `${ab.size} 个不同和` },
              ],
            },
            { legend, badges: [{ label: 'a+b', value: String(s), tone: 'sky' }, { label: `ab[${s}]`, value: String(nextV) }] }
          )
        );
      }
    }

    for (let k = 0; k < n; k++) {
      for (let l = 0; l < n; l++) {
        const s = c[k] + d[l];
        const need = -s;
        const cnt = ab.get(need) ?? 0;
        if (cnt > 0) {
          ans += cnt;
          frames.push(
            mathFrame(
              {
                stage: 'PHASE2',
                stageLabel: `C[${k}]+D[${l}]`,
                lineKey: 'hit',
                inlay: `ans += ab[${need}] (${cnt})`,
                caption: `$C[${k}] + D[${l}] = ${s}$，查补数 $${need}$ 命中 $\\text{ab}[${need}] = ${cnt}$，累加后 $\\text{ans} = ${ans}$。`,
                vars: [
                  { name: 'need', value: String(need), changed: true, tone: 'emerald' },
                  { name: 'cnt', value: String(cnt), changed: true, tone: 'emerald' },
                  { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
                ],
              },
              {
                equationLabel: '阶段二：补数命中',
                equationTex: `-(C[${k}] + D[${l}]) = ${need} \\implies \\text{ans} \\leftarrow \\text{ans} + ${cnt} = ${ans}`,
                sequence: abSeq(need, 'emerald'),
                cards: [
                  { label: '查询补数', value: String(need), sub: `来自 (${c[k]}, ${d[l]})`, tone: 'emerald' },
                  { label: '命中次数', value: `+${cnt}`, tone: 'emerald' },
                  { label: '累计 ans', value: String(ans), tone: 'emerald' },
                ],
              },
              { legend, badges: [{ label: 'need', value: String(need), tone: 'emerald' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
            )
          );
        } else {
          frames.push(
            mathFrame(
              {
                stage: 'PHASE2',
                stageLabel: `C[${k}]+D[${l}]`,
                lineKey: 'query',
                inlay: `ab[${need}] = 0`,
                caption: `$C[${k}] + D[${l}] = ${s}$，补数 $${need}$ 不在 $\\text{ab}$ 中，本次贡献 $0$。`,
                vars: [
                  { name: 'need', value: String(need), changed: true, tone: 'pink' },
                  { name: 'ans', value: String(ans) },
                ],
              },
              {
                equationLabel: '阶段二：补数未命中',
                equationTex: `-(C[${k}] + D[${l}]) = ${need} \\notin \\text{ab}`,
                sequence: abSeq(),
                cards: [
                  { label: '查询补数', value: String(need), sub: `来自 (${c[k]}, ${d[l]})`, tone: 'pink' },
                  { label: '命中次数', value: '0', tone: 'pink' },
                  { label: '累计 ans', value: String(ans) },
                ],
              },
              { legend, badges: [{ label: 'need', value: String(need), tone: 'pink' }, { label: 'ans', value: String(ans) }] }
            )
          );
        }
      }
    }

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${ans}`,
          caption: `所有 $(C, D)$ 配对查询完毕，共找到 $${ans}$ 个和为 $0$ 的四元组。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '统计完成',
          equationTex: `\\text{ans} = ${ans}`,
          sequence: abSeq(),
          cards: [
            { label: 'ab 键数', value: String(ab.size) },
            { label: '返回结果', value: String(ans), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #1357. 每隔 n 个顾客打折 (Apply Discount Every n Orders)
// ---------------------------------------------------------------------------
function parseOrders1357(raw: string, priceMap: Map<number, number>): [number, number][][] | null {
  const billTexts = raw
    .trim()
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  if (billTexts.length < 1 || billTexts.length > 8) return null;
  const bills: [number, number][][] = [];
  for (const bt of billTexts) {
    const itemTexts = bt.split('+').map((s) => s.trim()).filter(Boolean);
    if (itemTexts.length < 1 || itemTexts.length > 10) return null;
    const items: [number, number][] = [];
    for (const it of itemTexts) {
      const m = it.match(/^(\d+)\s*\*\s*(\d+)$/);
      if (!m) return null;
      const pid = Number.parseInt(m[1], 10);
      const amt = Number.parseInt(m[2], 10);
      if (!priceMap.has(pid) || amt < 1 || amt > 1000) return null;
      items.push([pid, amt]);
    }
    bills.push(items);
  }
  return bills;
}

const spec1357: V2ProblemSpec = {
  id: 1357,
  archetype: '静态映射 + 周期计数',
  triggerCue: '看到「按编号反复查单价并每隔 $n$ 次调用触发周期折扣」，优先想到**编号到单价的 $O(1)$ 静态映射表 + 模 $n$ 清零计数器**。',
  summary: '构造时建立「商品编号 $\\to$ 单价」映射表并将顾客计数器 $\\text{cnt}$ 置 $0$；每次 `getBill` $O(L)$ 累计原价，第 $n$ 位顾客触发折扣并将 $\\text{cnt}$ 归零。',
  timeTex: 'O(P + \\sum L)',
  spaceTex: 'O(P)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每次结账都在商品数组里线性查找单价',
      lead: '若构造时仅保存 `products` 与 `prices` 两个数组，单次 `getBill` 对每个购买项都要 $O(P)$ 遍历查价，总耗时 $O(Q \\cdot L \\cdot P)$。',
      bullets: [
        '商品列表在构造后永不改变，重复线性扫描完全可以预处理消除。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '剥离设计题的最小跨调用状态',
      lead: '单张账单金额只依赖当前输入，需要跨调用持久化的状态只有两件：静态的「商品编号 $\\to$ 单价」映射，以及距上次打折已接待的顾客数 `cnt`。',
      bullets: [
        '因商品编号限定在 $1 \\dots 200$，既可用哈希表，也可用长度为 $201$ 的直接寻址数组实现零哈希开销查价。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '查表累加 + 满 $n$ 即折且清零，浮点防截断防溢出',
      lead: '单次 `getBill` 累加 $\\sum \\text{price}[p_i] \\times a_i$ 后递增 `cnt`；当 `cnt == n` 时将 `cnt` 重置为 $0$ 并按浮点公式计算折后实付。',
      formula: '\\text{bill} = \\begin{cases} \\dfrac{\\text{total} \\times (100 - \\text{discount})}{100.0}, & \\text{cnt} = n \\;(\\text{随后 } \\text{cnt} \\leftarrow 0) \\\\[6pt] \\text{total}, & \\text{cnt} < n \\end{cases}',
      formulaCaption: '原价上界 $2 \\times 10^8$ 乘以 $100$ 可达 $2 \\times 10^{10}$，先转 `float64`/`double` 再乘除同时避免整数溢出与除法截断。',
      bullets: [
        '构造 $O(P)$，单次结账 $O(L)$，状态精简到极致。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '整数除法截断与乘积溢出',
      detail: '写成 `total * (100 - discount) / 100` 会先在 `int32` 中溢出（最高 $2 \\times 10^{10}$）再截断小数，必须转为浮点运算。',
    },
    {
      label: '打折当次清零',
      detail: '第 $n, 2n, 3n, \\dots$ 位顾客本人享折扣，必须在 `cnt == n` 的当次调用内将 `cnt` 归零。',
    },
  ],
  statement: {
    description: [
      '超市正在举行每隔 $n$ 位顾客享受 $\\text{discount}\\%$ 折扣的活动。请你实现 `Cashier` 类：',
      '`Cashier(n, discount, products, prices)` 初始化打折周期、折扣百分比与商品价格表；`getBill(product, amount)` 返回当前顾客的实际应付金额（第 $n$ 位顾客打折并重新计数）。',
    ],
    examples: [
      {
        input: 'n=3, discount=50, products=[1..7], prices=[100,200,300,400,300,200,100]',
        output: '[500.0, 4000.0, 800.0, 4000.0, 4000.0, 7350.0, 2500.0]',
        explanation: '第 $3$ 与第 $6$ 位顾客享受 $50\\%$ 折扣，其余按原价结算。',
      },
    ],
    constraints: ['$1 \\le n \\le 10^4$', '$0 \\le \\text{discount} \\le 100$', '$1 \\le \\text{products}[i] \\le 200$', '$1 \\le \\text{prices}[i], \\text{amount}[i] \\le 1000$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-14', placeholder: '3', maxLength: 5 },
    { key: 'discount', label: 'discount =', widthClass: 'w-16', placeholder: '50', maxLength: 3 },
    { key: 'catalog', label: '价目(id:价) =', widthClass: 'w-44', placeholder: '1:100, 2:200, 3:300', maxLength: 100 },
    { key: 'orders', label: '账单(id*量;...) =', widthClass: 'w-52', placeholder: '1*1+2*2; 3*10+7*10', maxLength: 180 },
  ],
  presets: [
    {
      id: 'ex1',
      label: '官方示例 1 (7单)',
      inputs: {
        n: '3',
        discount: '50',
        catalog: '1:100, 2:200, 3:300, 4:400, 5:300, 6:200, 7:100',
        orders: '1*1+2*2; 3*10+7*10; 1*1+2*1+3*1+4*1+5*1+6*1+7*1; 4*10; 7*10+3*10; 7*10+5*10+3*10+1*9+6*9+4*9+2*7; 2*5+3*3+5*2',
      },
      expectedReturn: '[500.0, 4000.0, 800.0, 4000.0, 4000.0, 7350.0, 2500.0]',
    },
    {
      id: 'ex2',
      label: '小数精度 (discount=7)',
      inputs: {
        n: '2',
        discount: '7',
        catalog: '1:3, 2:10',
        orders: '1*1; 1*1; 2*3',
      },
      expectedReturn: '[3.0, 2.79, 30.0]',
    },
    {
      id: 'edge',
      label: '每单免单 (n=1, 100%)',
      inputs: {
        n: '1',
        discount: '100',
        catalog: '1:250, 2:80',
        orders: '1*2; 2*5',
      },
      expectedReturn: '[0.0, 0.0]',
    },
  ],
  invalidMessage: '请按格式输入：n(1..10000)、discount(0..100)、价目 id:price（逗号分隔）、账单 id*qty（同单 + 分隔，多单 ; 分隔）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [7, 13, 18, 20],
      lineMap: { entry: 5, init: 6, sum: 13, discount: 18, normal: 20 },
      code: `type Cashier struct {
    n, discount, cnt int
    price            map[int]int
}
func Constructor(n, discount int, products, prices []int) Cashier {
    price := make(map[int]int, len(products))
    for i, p := range products { price[p] = prices[i] }
    return Cashier{n: n, discount: discount, price: price}
}
func (c *Cashier) GetBill(product, amount []int) float64 {
    total := 0
    for i, p := range product {
        total += c.price[p] * amount[i]
    }
    c.cnt++
    if c.cnt == c.n {
        c.cnt = 0
        return float64(total) * float64(100-c.discount) / 100.0
    }
    return float64(total)
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 9, 12],
      lineMap: { entry: 2, init: 3, sum: 7, discount: 11, normal: 12 },
      code: `class Cashier:
    def __init__(self, n: int, discount: int, products: List[int], prices: List[int]):
        self.n, self.discount, self.cnt = n, discount, 0
        self.price = dict(zip(products, prices))

    def getBill(self, product: List[int], amount: List[int]) -> float:
        total = sum(self.price[p] * a for p, a in zip(product, amount))
        self.cnt += 1
        if self.cnt == self.n:
            self.cnt = 0
            return total * (100 - self.discount) / 100.0
        return float(total)`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [6, 11, 14, 16],
      lineMap: { entry: 5, init: 6, sum: 11, discount: 14, normal: 16 },
      code: `class Cashier {
    int n, discount, cnt = 0;
    unordered_map<int, int> price;
public:
    Cashier(int n, int discount, vector<int>& products, vector<int>& prices) : n(n), discount(discount) {
        for (int i = 0; i < (int)products.size(); ++i) price[products[i]] = prices[i];
    }
    double getBill(vector<int>& product, vector<int>& amount) {
        long long total = 0;
        for (int i = 0; i < (int)product.size(); ++i)
            total += 1LL * price[product[i]] * amount[i];
        if (++cnt == n) {
            cnt = 0;
            return total * (100 - discount) / 100.0;
        }
        return (double)total;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [7, 12, 15, 17],
      lineMap: { entry: 5, init: 7, sum: 12, discount: 15, normal: 17 },
      code: `class Cashier {
    private final int n, discount;
    private final Map<Integer, Integer> price = new HashMap<>();
    private int cnt = 0;
    public Cashier(int n, int discount, int[] products, int[] prices) {
        this.n = n; this.discount = discount;
        for (int i = 0; i < products.length; i++) price.put(products[i], prices[i]);
    }
    public double getBill(int[] product, int[] amount) {
        long total = 0;
        for (int i = 0; i < product.length; i++)
            total += (long) price.get(product[i]) * amount[i];
        if (++cnt == n) {
            cnt = 0;
            return total * (100 - discount) / 100.0;
        }
        return total;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const n = parseIntStrict(inputs.n ?? '', 1, 10000);
    const discount = parseIntStrict(inputs.discount ?? '', 0, 100);
    const catalogPairs = parseIntPairs(inputs.catalog ?? '', {
      minPairs: 1,
      maxPairs: 12,
      minA: 1,
      maxA: 200,
      minB: 1,
      maxB: 1000,
    });
    if (n === null || discount === null || !catalogPairs) return [];

    const priceMap = new Map<number, number>();
    for (const [pid, pr] of catalogPairs) {
      if (priceMap.has(pid)) return [];
      priceMap.set(pid, pr);
    }
    const bills = parseOrders1357(inputs.orders ?? '', priceMap);
    if (!bills) return [];

    const frames: V2TraceFrame[] = [];
    const results: number[] = [];
    let cnt = 0;
    const legend: V2TraceFrame['legend'] = [
      { label: '原价结算', tone: 'sky' },
      { label: '满 n 打折并清零', tone: 'emerald' },
    ];
    const catalogPreview = Array.from(priceMap.entries())
      .map(([k, v]) => `${k}→¥${v}`)
      .join(', ');

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '构造入口',
          lineKey: 'entry',
          inlay: `n = ${n}, discount = ${discount}%`,
          caption: `初始化收银台：每隔 $${n}$ 位顾客打 $${discount}\\%$ 折，共有 $${priceMap.size}$ 种商品、$${bills.length}$ 笔待结账单。`,
          vars: [
            { name: 'n', value: String(n), changed: true, tone: 'sky' },
            { name: 'discount', value: `${discount}%`, changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '收银台参数',
          equationTex: `n = ${n}, \\quad \\text{discount} = ${discount}\\%`,
          cards: [
            { label: '商品种数', value: String(priceMap.size), tone: 'sky' },
            { label: '待结账单数', value: String(bills.length) },
          ],
        },
        { legend, badges: [{ label: 'n', value: String(n) }, { label: 'discount', value: `${discount}%` }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '建价目表',
          lineKey: 'init',
          inlay: `|price| = ${priceMap.size}, cnt = 0`,
          caption: `建立「商品编号 $\\to$ 单价」映射表 $\\text{price}$，并将周期计数器 $\\text{cnt}$ 初始化为 $0$。`,
          vars: [
            { name: 'price', value: catalogPreview, changed: true, tone: 'sky' },
            { name: 'cnt', value: '0', changed: true },
          ],
        },
        {
          equationLabel: '构建 O(1) 价目映射',
          equationTex: '\\text{price}[\\text{id}] = \\text{unitPrice}, \\quad \\text{cnt} = 0',
          sequence: Array.from(priceMap.entries()).map(([k, v]) => ({
            value: `¥${v}`,
            sub: `#${k}`,
            tone: 'sky' as const,
          })),
          cards: [
            { label: 'price 映射', value: catalogPreview, tone: 'sky' },
            { label: '计数器 cnt', value: `0 / ${n}` },
          ],
        },
        { legend, badges: [{ label: 'cnt', value: `0/${n}` }] }
      )
    );

    for (let idx = 0; idx < bills.length; idx++) {
      const items = bills[idx];
      let total = 0;
      const exprParts: string[] = [];
      for (const [pid, amt] of items) {
        const pr = priceMap.get(pid)!;
        total += pr * amt;
        exprParts.push(`${pr} \\times ${amt}`);
      }
      cnt += 1;
      const isDiscount = cnt === n;
      const payable = isDiscount ? (total * (100 - discount)) / 100 : total;
      results.push(payable);
      const cntBeforeReset = cnt;
      if (isDiscount) cnt = 0;

      const billSeq = bills.map((_, bIdx) => {
        const solved = bIdx < results.length;
        const discounted = (bIdx + 1) % n === 0;
        return {
          value: solved ? fmtFloat(results[bIdx]) : '?',
          sub: `单#${bIdx + 1}`,
          tone: (bIdx === idx
            ? isDiscount
              ? 'emerald'
              : 'sky'
            : solved
              ? discounted
                ? 'emerald'
                : 'neutral'
              : 'neutral') as 'neutral' | 'sky' | 'pink' | 'emerald',
          pointer: bIdx === idx ? (isDiscount ? '打折!' : `cnt=${cnt}`) : undefined,
        };
      });

      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `账单 #${idx + 1}`,
            lineKey: 'sum',
            inlay: `total = ${total}`,
            caption: `第 $${idx + 1}$ 位顾客查表累加原价：$\\text{total} = ${exprParts.slice(0, 4).join(' + ')}${exprParts.length > 4 ? ' + \\cdots' : ''} = ${total}$。`,
            vars: [
              { name: 'order', value: `#${idx + 1}`, changed: true, tone: 'sky' },
              { name: 'total', value: String(total), changed: true, tone: 'sky' },
              { name: 'cnt', value: `${cntBeforeReset}/${n}`, changed: true },
            ],
          },
          {
            equationLabel: `第 ${idx + 1} 位顾客查价`,
            equationTex: `\\text{total} = ${total}, \\quad \\text{cnt} = ${cntBeforeReset}/${n}`,
            sequence: billSeq,
            cards: [
              { label: '原价 total', value: String(total), tone: 'sky' },
              { label: '递增后 cnt', value: `${cntBeforeReset} / ${n}`, tone: isDiscount ? 'emerald' : 'neutral' },
            ],
          },
          { legend, badges: [{ label: 'total', value: String(total), tone: 'sky' }, { label: 'cnt', value: `${cntBeforeReset}/${n}` }] }
        )
      );

      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: isDiscount ? '触发折扣' : '原价返回',
            lineKey: isDiscount ? 'discount' : 'normal',
            inlay: isDiscount ? `bill = ${fmtFloat(payable)}, cnt = 0` : `bill = ${fmtFloat(payable)}`,
            caption: isDiscount
              ? `达到第 $${n}$ 位顾客！应用 $${discount}\\%$ 折扣得实付 $${fmtFloat(payable)}$，并将 $\\text{cnt}$ 清零。`
              : `当前 $\\text{cnt} = ${cnt} < ${n}$，不打折，返回原价 $${fmtFloat(payable)}$。`,
            vars: [
              { name: 'bill', value: fmtFloat(payable), changed: true, tone: isDiscount ? 'emerald' : 'sky' },
              { name: 'cnt', value: String(cnt), changed: isDiscount },
            ],
          },
          {
            equationLabel: isDiscount ? '折扣结算并清零' : '原价结算',
            equationTex: isDiscount
              ? `${total} \\times \\frac{100 - ${discount}}{100} = ${fmtFloat(payable)}, \\quad \\text{cnt} \\leftarrow 0`
              : `\\text{bill} = ${fmtFloat(payable)}`,
            sequence: billSeq,
            cards: [
              { label: '实付金额', value: fmtFloat(payable), tone: isDiscount ? 'emerald' : 'sky' },
              { label: '当前 cnt', value: `${cnt} / ${n}` },
              { label: '已出账单', value: fmtFloatArr(results) },
            ],
          },
          {
            legend,
            badges: [
              { label: 'bill', value: fmtFloat(payable), tone: isDiscount ? 'emerald' : 'sky' },
              { label: 'cnt', value: `${cnt}/${n}` },
            ],
          }
        )
      );
    }

    const retStr = fmtFloatArr(results);
    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: results.length % n === 0 ? 'discount' : 'normal',
          inlay: `bills = ${retStr}`,
          caption: `全部 $${bills.length}$ 笔账单结算完毕，依次返回金额序列 $${retStr}$。`,
          vars: [{ name: 'bills', value: retStr, changed: true, tone: 'emerald' }],
          returnValue: retStr,
        },
        {
          equationLabel: '全部结算完成',
          equationTex: `\\text{results} = ${retStr}`,
          sequence: results.map((v, i) => ({
            value: fmtFloat(v),
            sub: `单#${i + 1}`,
            tone: ((i + 1) % n === 0 ? 'emerald' : 'sky') as 'emerald' | 'sky',
          })),
          cards: [
            { label: '完成笔数', value: String(results.length), tone: 'emerald' },
            { label: '账单序列', value: retStr, tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: retStr, tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

export const part1Specs: Record<number, V2ProblemSpec> = {
  202: spec202,
  242: spec242,
  349: spec349,
  454: spec454,
  1357: spec1357,
};
