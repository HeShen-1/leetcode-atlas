import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { LinearChipItem } from '../../../../components/flagships/engines/MathStateStage';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import { formatArray, makeLinearFrame, parseIntArray, parseSingleInt } from './helpers.ts';

// ---------------------------------------------------------------------------
// #2086 喂食仓鼠的最小食物桶数
// ---------------------------------------------------------------------------
const CODE_2086: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [7, 10, 12, 14, 17],
    lineMap: {
      entry: 1,
      init: 2,
      loop: 3,
      skipFed: 7,
      placeRight: 10,
      placeLeft: 12,
      impossible: 14,
      return: 17,
    },
    code: `func minimumBuckets(hamsters string) int {
    n, last, ans := len(hamsters), -2, 0
    for i := 0; i < n; i++ {
        if hamsters[i] != 'H' {
            continue
        }
        if i-1 == last {
            continue
        }
        if i+1 < n && hamsters[i+1] == '.' {
            last, ans = i+1, ans+1
        } else if i-1 >= 0 && hamsters[i-1] == '.' {
            last, ans = i-1, ans+1
        } else {
            return -1
        }
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [7, 10, 12, 14, 15],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      skipFed: 7,
      placeRight: 10,
      placeLeft: 12,
      impossible: 14,
      return: 15,
    },
    code: `class Solution:
    def minimumBuckets(self, hamsters: str) -> int:
        n, last, ans = len(hamsters), -2, 0
        for i, c in enumerate(hamsters):
            if c != 'H':
                continue
            if i - 1 == last:
                continue
            if i + 1 < n and hamsters[i + 1] == '.':
                last, ans = i + 1, ans + 1
            elif i - 1 >= 0 and hamsters[i - 1] == '.':
                last, ans = i - 1, ans + 1
            else:
                return -1
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 9, 11, 13, 16],
    lineMap: {
      entry: 3,
      init: 4,
      loop: 5,
      skipFed: 7,
      placeRight: 9,
      placeLeft: 11,
      impossible: 13,
      return: 16,
    },
    code: `class Solution {
public:
    int minimumBuckets(string hamsters) {
        int n = hamsters.size(), last = -2, ans = 0;
        for (int i = 0; i < n; ++i) {
            if (hamsters[i] != 'H') continue;
            if (i - 1 == last) continue;
            if (i + 1 < n && hamsters[i + 1] == '.') {
                last = i + 1; ++ans;
            } else if (i - 1 >= 0 && hamsters[i - 1] == '.') {
                last = i - 1; ++ans;
            } else {
                return -1;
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
    breakpoints: [6, 8, 10, 12, 15],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      skipFed: 6,
      placeRight: 8,
      placeLeft: 10,
      impossible: 12,
      return: 15,
    },
    code: `class Solution {
    public int minimumBuckets(String hamsters) {
        int n = hamsters.length(), last = -2, ans = 0;
        for (int i = 0; i < n; i++) {
            if (hamsters.charAt(i) != 'H') continue;
            if (i - 1 == last) continue;
            if (i + 1 < n && hamsters.charAt(i + 1) == '.') {
                last = i + 1; ans++;
            } else if (i - 1 >= 0 && hamsters.charAt(i - 1) == '.') {
                last = i - 1; ans++;
            } else {
                return -1;
            }
        }
        return ans;
    }
}`,
  },
];

// Align Go lines accurately: line 11 is last, ans = i+1; line 13 is last, ans = i-1; line 15 is return -1; line 18 is return ans
CODE_2086[0].lineMap = {
  entry: 1,
  init: 2,
  loop: 3,
  skipFed: 7,
  placeRight: 11,
  placeLeft: 13,
  impossible: 15,
  return: 18,
};
CODE_2086[0].breakpoints = [7, 11, 13, 15, 18];

const SPEC_2086: V2ProblemSpec = {
  id: 2086,
  archetype: '贪心优先右侧放置',
  triggerCue: '看到「在空位放最少食物桶覆盖所有相邻仓鼠，无解返回 $-1$」，优先想到**从左到右贪心：遇未喂食仓鼠优先在右侧 $i+1$ 放桶**，以便顺带喂饱 $i+2$。',
  summary: '维护最近放桶下标 `last`（初始 $-2$）：遇到仓鼠 $i$ 时若 `last == i - 1` 说明已被喂饱；否则优先放右侧空位 $i+1$，退而放左侧 $i-1$，两侧均无空位即无解返回 $-1$。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举每个空位放或不放桶为什么会指数爆炸？',
      lead: '字符串长度可达 $n \\le 10^5$，每个空位都有放/不放两种选择，暴力搜索的状态数是 $2^n$ 级别，完全不可行。',
      bullets: [
        '而状态机 DP 虽能做到 $O(n)$，却需要维护前后两格的 $4$ 个布尔组合状态。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '交换论证：左侧仓鼠均已喂饱，桶放右侧严格不劣于放左侧',
      lead: '从左到右扫到未喂食的仓鼠 $i$ 时，$i$ 左边所有仓鼠都已满足。在 $i-1$ 放桶只能救仓鼠 $i$ 一只；而在 $i+1$ 放桶不仅能喂 $i$，还能顺带喂到 $i+2$。',
      bullets: [
        '只要每只仓鼠左右至少有一侧是空位 `.`，一定存在合法方案；若两侧都是 `H` 或越界则必无解。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '单变量 `last` 追踪最近桶位，一趟扫描敲定最小桶数',
      lead: '初始置 `last = -2, ans = 0`。扫到 `' + "'H'" + '` 时若 `last == i - 1` 直接跳过；否则若 `i + 1` 为空则置 `last = i + 1` 并计数加一；否则若 `i - 1` 为空则置 `last = i - 1` 并计数加一；否则返回 $-1$。',
      formula: '\\text{priority}(i):\\; \\text{already fed } (\\text{last}=i-1) \\;\\succ\\; i+1 \\;\\succ\\; i-1 \\;\\succ\\; -1',
      formulaCaption: '对于 `"H.H"`，仓鼠 $0$ 把桶放在 $1$，仓鼠 $2$ 发现 `last == 1` 直接白吃共享，仅需 $1$ 桶。',
      bullets: [
        '时间严格 $O(n)$，仅维护 `last` 与 `ans` 两个标量，额外空间 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '`last` 必须初始化为 $-2$ 而非 $-1$',
      detail: '若初始化为 $-1$，在下标 $i = 0$ 遇到仓鼠时会误判 `i - 1 == -1 == last` 认为它已被喂食！初始化为 $-2$ 可彻底杜绝越界误判。',
    },
    {
      label: '贴边双仓鼠与连续三仓鼠均无解',
      detail: '串首 `"HH..."`、串尾 `"...HH"`、单仓鼠 `"H"` 及 `"HHH"` 中间仓鼠都两侧无空位，必须返回 $-1$。',
    },
    {
      label: '不能只检查 `i + 1` 而忽略退路 `i - 1`',
      detail: '当 `i + 1` 越界或也是 `' + "'H'" + '` 时（如 `".H"`），必须退而检查左侧 `i - 1` 是否有空位。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $0$ 开始的字符串 $\\text{hamsters}$，其中 `' + "'H'" + '` 表示仓鼠、`' + "'.'" + '` 表示空位。',
      '在空位放置食物桶，若仓鼠左侧 `i - 1` 或右侧 `i + 1` 至少有一个桶即可被喂食。返回喂饱所有仓鼠所需的最少食物桶数，无解返回 $-1$。',
    ],
    examples: [
      { input: 'hamsters = "H..H"', output: '2', explanation: '在下标 $1$ 和 $2$ 放桶，分别喂食下标 $0$ 和 $3$ 的仓鼠。' },
      { input: 'hamsters = ".H.H."', output: '1', explanation: '只在下标 $2$ 放 $1$ 个桶，同时喂饱下标 $1$ 和 $3$ 两只仓鼠。' },
    ],
    constraints: ['$1 \\le \\text{hamsters.length} \\le 10^5$', '$\\text{hamsters}[i]$ 仅为 `' + "'H'" + '` 或 `' + "'.'" + '`'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'hamsters', label: 'hamsters =', widthClass: 'w-44', placeholder: '.H.H.', maxLength: 14 },
  ],
  presets: [
    { id: 'ex1', label: 'H..H (2)', inputs: { hamsters: 'H..H' }, expectedReturn: '2' },
    { id: 'ex2', label: '.H.H. (1)', inputs: { hamsters: '.H.H.' }, expectedReturn: '1' },
    { id: 'ex3', label: '.HHH. (-1)', inputs: { hamsters: '.HHH.' }, expectedReturn: '-1' },
  ],
  invalidMessage: '请输入仅含 H 与 . 的字符串（长度 1~12）。',
  codeSpecs: CODE_2086,
  generateTrace(inputs) {
    const s = (inputs.hamsters ?? '').trim();
    if (!/^[H.]{1,12}$/.test(s)) return [];

    const n = s.length;
    const buckets = new Set<number>();
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '已放食物桶 (B)', tone: 'emerald' },
      { label: '当前检查仓鼠', tone: 'sky' },
      { label: '无解冲突', tone: 'pink' },
    ];

    const buildSeq = (activeIdx: number, failIdx = -1): LinearChipItem[] =>
      s.split('').map((ch, idx) => {
        const hasBucket = buckets.has(idx);
        let tone: LinearChipItem['tone'] = 'neutral';
        let pointer: string | undefined;
        if (idx === failIdx) {
          tone = 'pink';
          pointer = '死路';
        } else if (hasBucket) {
          tone = 'emerald';
          pointer = idx === activeIdx ? 'i,B' : '桶';
        } else if (idx === activeIdx) {
          tone = 'sky';
          pointer = 'i';
        }
        return {
          value: hasBucket ? 'B' : ch,
          sub: `[${idx}]`,
          tone,
          pointer,
        };
      });

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `hamsters = "${s}"`,
          caption: `传入仓鼠分布 "${s}"，从左到右贪心为每只未喂食仓鼠优先在右侧放桶。`,
          vars: [{ name: 'hamsters', value: `"${s}"` }],
        },
        {
          equationLabel: '贪心优先级',
          equationTex: 'last = i - 1 \\;\\succ\\; i + 1 \\;\\succ\\; i - 1',
          sequence: buildSeq(-1),
          cards: [{ label: '长度 n', value: String(n) }],
        },
        { legend }
      )
    );

    let last = -2;
    let ans = 0;

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'last = -2, ans = 0',
          caption: '初始化最近桶位 $\\text{last} = -2$（避免误判 $i=0$ 已被喂），已放桶数 $\\text{ans} = 0$。',
          vars: [
            { name: 'last', value: '-2', changed: true },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        {
          equationLabel: '初始化状态',
          equationTex: 'last = -2,\\quad ans = 0',
          sequence: buildSeq(-1),
          cards: [
            { label: 'last', value: '-2' },
            { label: '桶数 ans', value: '0' },
          ],
        },
        { legend, badges: [{ label: 'last', value: '-2' }, { label: 'ans', value: '0' }] }
      )
    );

    for (let i = 0; i < n; i++) {
      if (s[i] !== 'H') continue;
      if (i - 1 === last) {
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `共享 [${i}]`,
              lineKey: 'skipFed',
              inlay: `last == ${i - 1} 已喂食`,
              caption: `仓鼠 $i = ${i}$ 左侧下标 $${i - 1}$ 已有桶（$\\text{last} = ${last}$），直接共享无需新增！`,
              vars: [
                { name: 'i', value: String(i), tone: 'sky' },
                { name: 'last', value: String(last), tone: 'emerald' },
                { name: 'ans', value: String(ans) },
              ],
            },
            {
              equationLabel: '白吃左桶',
              equationTex: `i - 1 = ${i - 1} = last \\implies \\text{跳过}`,
              sequence: buildSeq(i),
              cards: [
                { label: '仓鼠位置', value: String(i), tone: 'sky' },
                { label: '复用桶位', value: String(last), tone: 'emerald' },
                { label: '桶数 ans', value: String(ans), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'last', value: String(last), tone: 'emerald' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      } else if (i + 1 < n && s[i + 1] === '.') {
        last = i + 1;
        ans++;
        buckets.add(last);
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `右放 [${last}]`,
              lineKey: 'placeRight',
              inlay: `桶放 ${last}, ans = ${ans}`,
              caption: `仓鼠 $i = ${i}$ 尚未喂食，右侧下标 $${last}$ 为空，贪心在 $${last}$ 放桶（顺带覆盖 $i+2$），$\\text{ans} = ${ans}$。`,
              vars: [
                { name: 'i', value: String(i), tone: 'sky' },
                { name: 'last', value: String(last), changed: true, tone: 'emerald' },
                { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: '优先右侧放桶',
              equationTex: `last \\leftarrow ${last},\\quad ans \\leftarrow ${ans}`,
              sequence: buildSeq(i),
              cards: [
                { label: '仓鼠位置', value: String(i), tone: 'sky' },
                { label: '新放桶位', value: String(last), sub: '右侧优先', tone: 'emerald' },
                { label: '桶数 ans', value: String(ans), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'last', value: String(last), tone: 'emerald' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      } else if (i - 1 >= 0 && s[i - 1] === '.') {
        last = i - 1;
        ans++;
        buckets.add(last);
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `左放 [${last}]`,
              lineKey: 'placeLeft',
              inlay: `右无空位 => 桶放 ${last}, ans = ${ans}`,
              caption: `仓鼠 $i = ${i}$ 右侧无法放桶，退而在左侧空位 $${last}$ 放桶，$\\text{ans} = ${ans}$。`,
              vars: [
                { name: 'i', value: String(i), tone: 'sky' },
                { name: 'last', value: String(last), changed: true, tone: 'emerald' },
                { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: '退而左侧放桶',
              equationTex: `last \\leftarrow ${last},\\quad ans \\leftarrow ${ans}`,
              sequence: buildSeq(i),
              cards: [
                { label: '仓鼠位置', value: String(i), tone: 'sky' },
                { label: '新放桶位', value: String(last), sub: '左侧兜底', tone: 'emerald' },
                { label: '桶数 ans', value: String(ans), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'last', value: String(last), tone: 'emerald' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      } else {
        frames.push(
          makeLinearFrame(
            {
              stage: 'RETURN',
              stageLabel: '无解返回',
              lineKey: 'impossible',
              inlay: `仓鼠 ${i} 两侧无空位 => return -1`,
              caption: `仓鼠 $i = ${i}$ 左右两侧均不是空位，无论如何无法喂食，立即返回 $-1$。`,
              vars: [
                { name: 'i', value: String(i), tone: 'pink' },
                { name: 'ans', value: '-1', changed: true, tone: 'pink' },
              ],
              returnValue: '-1',
            },
            {
              equationLabel: '无解判定',
              equationTex: `i = ${i} \\text{ 两侧无空位} \\implies -1`,
              sequence: buildSeq(i, i),
              cards: [
                { label: '受困仓鼠', value: `下标 ${i}`, tone: 'pink' },
                { label: '返回值', value: '-1', tone: 'pink' },
              ],
              isReturn: true,
            },
            { legend, badges: [{ label: 'ans', value: '-1', tone: 'pink' }] }
          )
        );
        return frames;
      }
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `所有仓鼠全部被喂食，最少需要 $${ans}$ 个食物桶。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终结果',
          equationTex: `ans = ${ans}`,
          sequence: buildSeq(-1),
          cards: [
            { label: '最少食物桶数', value: String(ans), tone: 'emerald' },
            { label: '桶下标', value: formatArray(Array.from(buckets).sort((a, b) => a - b)), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #2243 计算字符串的数字和
// ---------------------------------------------------------------------------
const CODE_2243: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [2, 7, 11, 13],
    lineMap: {
      entry: 1,
      whileLoop: 2,
      chunkLoop: 4,
      sumGroup: 7,
      appendSum: 9,
      replaceS: 11,
      return: 13,
    },
    code: `func digitSum(s string, k int) string {
    for len(s) > k {
        var b strings.Builder
        for i := 0; i < len(s); i += k {
            sum := 0
            for j := i; j < i+k && j < len(s); j++ {
                sum += int(s[j] - '0')
            }
            b.WriteString(strconv.Itoa(sum))
        }
        s = b.String()
    }
    return s
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 6, 8, 9],
    lineMap: {
      entry: 2,
      whileLoop: 3,
      chunkLoop: 5,
      sumGroup: 6,
      appendSum: 7,
      replaceS: 8,
      return: 9,
    },
    code: `class Solution:
    def digitSum(self, s: str, k: int) -> str:
        while len(s) > k:
            parts = []
            for i in range(0, len(s), k):
                group_sum = sum(ord(c) - 48 for c in s[i : i + k])
                parts.append(str(group_sum))
            s = "".join(parts)
        return s`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 9, 13, 15],
    lineMap: {
      entry: 3,
      whileLoop: 4,
      chunkLoop: 6,
      sumGroup: 9,
      appendSum: 11,
      replaceS: 13,
      return: 15,
    },
    code: `class Solution {
public:
    string digitSum(string s, int k) {
        while ((int)s.size() > k) {
            string next;
            for (int i = 0; i < (int)s.size(); i += k) {
                int sum = 0;
                for (int j = i; j < i + k && j < (int)s.size(); ++j) {
                    sum += s[j] - '0';
                }
                next += to_string(sum);
            }
            s = move(next);
        }
        return s;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 8, 10, 14],
    lineMap: {
      entry: 2,
      whileLoop: 3,
      chunkLoop: 5,
      sumGroup: 8,
      appendSum: 10,
      replaceS: 12,
      return: 14,
    },
    code: `class Solution {
    public String digitSum(String s, int k) {
        while (s.length() > k) {
            StringBuilder next = new StringBuilder();
            for (int i = 0; i < s.length(); i += k) {
                int sum = 0;
                for (int j = i; j < i + k && j < s.length(); j++) {
                    sum += s.charAt(j) - '0';
                }
                next.append(sum);
            }
            s = next.toString();
        }
        return s;
    }
}`,
  },
];

const SPEC_2243: V2ProblemSpec = {
  id: 2243,
  archetype: '逐轮分组规约模拟',
  triggerCue: '看到「只要字符串长度 $> k$ 就按每 $k$ 位切分求数字和再拼接」，优先想到**全程字符串语义的逐轮分组模拟**：切组、累加单组小整数、转回十进制串保留前导零。',
  summary: '循环条件为 $|s| > k$：每轮按步长 $k$ 切分（末组自动截短），逐字符累加每组数位和后转字符串拼接，直至长度 $\\le k$ 停止返回。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '把整段数字串转成整数拆分为什么会直接踩雷？',
      lead: '字符串长度可达 $100$ 位，远超 $64$ 位整型极限；更致命的是如 `"00000000"` 这类含前导零输入，转成整数再转回字符串会直接吞掉前导零。',
      bullets: [
        '整串必须始终以字符串形式保存，只对单组数字和做小整数累加（最大 $9k \\le 900$）。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '为什么过程必然在 $O(\\log n)$ 轮内终止？',
      lead: '虽然 $k = 2$ 时 `"99"` 变成 `"18"` 长度暂时不变，但势函数二元组 $(\\text{数位总和 } D, \\text{长度 } L)$ 每轮按字典序严格下降：若出现两位组和则 $D$ 严格减小，若全为一位组和则 $L$ 缩为 $\\lceil L / k \\rceil$。',
      bullets: [
        '在 $n \\le 100$ 下最坏仅需十余轮，各轮长度近似几何萎缩，摊还总时间为 $O(n)$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '外层 `len(s) > k`，内层步长 $k$ 切组求和拼接',
      lead: '外层判断 `len(s) > k`（恰好等于 $k$ 立刻停止）；内层按 `i = 0, k, 2k, ...` 划出 `[i, min(i + k, n))` 累加 `c - \'0\'`，将各组十进制结果拼入新串覆盖 `s`。',
      formula: 's_{\\text{next}} = \\bigoplus_{g=0}^{\\lceil |s|/k \\rceil - 1} \\mathrm{str}\\!\\left(\\sum_{j=gk}^{\\min((g+1)k, |s|)-1} (s[j] - \\text{\'0\'})\\right)',
      formulaCaption: '单组和不超过 $9k \\le 900$，转字符串后拼成 `"0"` 可自然保留前导零。',
      bullets: [
        '末组长度不足 $k$ 时通过 `min(i + k, len(s))` 统一收尾，无需特判。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '循环条件必须是严格大于 `len(s) > k`',
      detail: '长度恰好等于 $k$ 时题目要求直接返回，若误写成 `>= k` 会多做一轮甚至死循环。',
    },
    {
      label: '必须保留前导零',
      detail: '例如 `"00000000", k = 3` 每组和都为 `"0"`，拼出 `"000"` 返回，绝不可转成整数 `0`。',
    },
    {
      label: '末组长度可能小于 $k$',
      detail: '内层循环上界必须同时约束 `j < i + k && j < len(s)`，防止下标越界。',
    },
  ],
  statement: {
    description: [
      '给你一个由数字组成的字符串 $s$ 和一个整数 $k$。只要 $s$ 的长度大于 $k$，就将 $s$ 拆分为若干长度为 $k$ 的连续数字组（最后一组可小于 $k$），将每组替换为该组数字之和的字符串并拼接成新的 $s$。',
      '返回完成所有轮操作后的字符串 $s$。',
    ],
    examples: [
      { input: 's = "11111222223", k = 3', output: '"135"', explanation: '第 $1$ 轮 `"111|112|222|23"` $\\to$ `"3465"`；第 $2$ 轮 `"346|5"` $\\to$ `"135"`，长度 $\\le 3$ 停止。' },
      { input: 's = "00000000", k = 3', output: '"000"', explanation: '三组求和均为 $0$，拼接得 `"000"`，长度等于 $3$ 停止。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 100$', '$2 \\le k \\le 100$', '$s$ 仅由数字 `' + "'0'" + '`–`' + "'9'" + '` 组成'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-44', placeholder: '11111222223', maxLength: 24 },
    { key: 'k', label: 'k =', widthClass: 'w-16', placeholder: '3', maxLength: 3 },
  ],
  presets: [
    { id: 'ex1', label: '11111222223, k=3', inputs: { s: '11111222223', k: '3' }, expectedReturn: '"135"' },
    { id: 'ex2', label: '00000000, k=3', inputs: { s: '00000000', k: '3' }, expectedReturn: '"000"' },
    { id: 'noop', label: '123, k=3 (0轮)', inputs: { s: '123', k: '3' }, expectedReturn: '"123"' },
  ],
  invalidMessage: '请输入 1~24 位纯数字串 s 以及整数 k >= 2。',
  codeSpecs: CODE_2243,
  generateTrace(inputs) {
    const initS = (inputs.s ?? '').trim();
    if (!/^\d{1,24}$/.test(initS)) return [];
    const k = parseSingleInt(inputs.k ?? '', { min: 2, max: 24 });
    if (k === null) return [];

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前分组', tone: 'sky' },
      { label: '组和归约', tone: 'emerald' },
    ];

    let s = initS;
    let round = 0;

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}", k = ${k}`,
          caption: `传入数字串 "${s}"（长度 $${s.length}$）与组长 $k = ${k}$，只要长度 $> ${k}$ 就逐轮切组求和。`,
          vars: [
            { name: 's', value: `"${s}"` },
            { name: 'k', value: String(k), tone: 'sky' },
          ],
        },
        {
          equationLabel: '停止条件',
          equationTex: `|s| = ${s.length} \\le k = ${k} \\text{ 时停止}`,
          sequence: s.split('').map((ch, idx) => ({ value: ch, sub: `[${idx}]`, tone: 'neutral' })),
          cards: [
            { label: '当前长度', value: String(s.length) },
            { label: '组长 k', value: String(k), tone: 'sky' },
          ],
        },
        { legend, badges: [{ label: 'len', value: String(s.length) }, { label: 'k', value: String(k), tone: 'sky' }] }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '条件判定',
          lineKey: 'whileLoop',
          inlay: s.length > k ? `len=${s.length} > ${k} 进入循环` : `len=${s.length} <= ${k} 直接结束`,
          caption:
            s.length > k
              ? `检查循环条件：$|s| = ${s.length} > k = ${k}$，需要进入分组规约循环。`
              : `检查循环条件：$|s| = ${s.length} \\le k = ${k}$，不满足严格大于条件，跳过循环。`,
          vars: [
            { name: 'len(s)', value: String(s.length), tone: s.length > k ? 'sky' : 'emerald' },
            { name: 'k', value: String(k) },
          ],
        },
        {
          equationLabel: '外层循环判定',
          equationTex: `|s| = ${s.length} ${s.length > k ? '>' : '\\le'} k = ${k}`,
          sequence: s.split('').map((ch, idx) => ({ value: ch, sub: `[${idx}]`, tone: s.length > k ? 'sky' : 'emerald' })),
          cards: [
            { label: '当前长度', value: String(s.length), tone: s.length > k ? 'sky' : 'emerald' },
            { label: '目标阈值 k', value: String(k) },
          ],
        },
        { legend, badges: [{ label: 'len', value: String(s.length) }, { label: 'k', value: String(k), tone: 'sky' }] }
      )
    );

    while (s.length > k) {
      round++;
      const groups: string[] = [];
      const sums: string[] = [];
      for (let i = 0; i < s.length; i += k) {
        const chunk = s.slice(i, i + k);
        let sum = 0;
        for (const ch of chunk) sum += ch.charCodeAt(0) - 48;
        groups.push(chunk);
        sums.push(String(sum));
      }

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `第 ${round} 轮切组`,
            lineKey: 'sumGroup',
            inlay: `${groups.join(' | ')} => ${sums.join(' + ')}`,
            caption: `第 $${round}$ 轮：$|s| = ${s.length} > ${k}$，按每 $${k}$ 位切为 $${groups.length}$ 组，各组数字和依次为 $${formatArray(sums)}$。`,
            vars: [
              { name: 'round', value: String(round), changed: true, tone: 'sky' },
              { name: 'groups', value: groups.join(' | '), tone: 'sky' },
              { name: 'sums', value: formatArray(sums), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: `第 ${round} 轮分组求和`,
            equationTex: groups.map((g, idx) => `${g} \\to ${sums[idx]}`).join(',\\; '),
            sequence: groups.map((g, idx) => ({
              value: g,
              sub: `和=${sums[idx]}`,
              tone: 'sky',
              pointer: `G${idx + 1}`,
            })),
            cards: [
              { label: '轮次', value: `第 ${round} 轮`, tone: 'sky' },
              { label: '分组数', value: String(groups.length) },
              { label: '拼接结果', value: `"${sums.join('')}"`, tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'round', value: String(round), tone: 'sky' }, { label: 'len', value: String(s.length) }] }
        )
      );

      s = sums.join('');
      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `第 ${round} 轮更新`,
            lineKey: 'replaceS',
            inlay: `s = "${s}" (len=${s.length})`,
            caption: `将各组结果拼接覆盖为新串 $s = \\text{"${s}"}$，新长度为 $${s.length}$。`,
            vars: [
              { name: 's', value: `"${s}"`, changed: true, tone: 'emerald' },
              { name: 'len(s)', value: String(s.length), changed: true },
            ],
          },
          {
            equationLabel: '拼接新串',
            equationTex: `s \\leftarrow "${s}",\\quad |s| = ${s.length}`,
            sequence: s.split('').map((ch, idx) => ({ value: ch, sub: `[${idx}]`, tone: 'emerald' })),
            cards: [
              { label: '新串 s', value: `"${s}"`, tone: 'emerald' },
              { label: '长度 vs k', value: `${s.length} ${s.length > k ? '>' : '<='} ${k}`, tone: s.length > k ? 'sky' : 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'round', value: String(round) }, { label: 'len', value: String(s.length), tone: 'emerald' }] }
        )
      );
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return "${s}"`,
          caption: `当前长度 $|s| = ${s.length} \\le k = ${k}$，满足停止条件，返回 "${s}"。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true, tone: 'emerald' }],
          returnValue: `"${s}"`,
        },
        {
          equationLabel: '最终结果',
          equationTex: `|s| = ${s.length} \\le ${k} \\implies "${s}"`,
          sequence: s.split('').map((ch, idx) => ({ value: ch, sub: `[${idx}]`, tone: 'emerald' })),
          cards: [
            { label: '总轮数', value: String(round) },
            { label: '输出串', value: `"${s}"`, tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'ans', value: `"${s}"`, tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #2256 最小平均差
// ---------------------------------------------------------------------------
const CODE_2256: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [3, 9, 15, 20],
    lineMap: {
      entry: 1,
      sumTotal: 3,
      init: 6,
      loop: 7,
      calcAvg: 10,
      updateBest: 17,
      return: 20,
    },
    code: `func minimumAverageDifference(nums []int) int {
    n, total := len(nums), 0
    for _, x := range nums {
        total += x
    }
    left, best, bestDiff := 0, 0, math.MaxInt
    for i, x := range nums {
        left += x
        right := total - left
        la, ra := left/(i+1), 0
        if i < n-1 {
            ra = right / (n - i - 1)
        }
        d := la - ra
        if d < 0 { d = -d }
        if d < bestDiff {
            bestDiff, best = d, i
        }
    }
    return best
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 8, 12, 14],
    lineMap: {
      entry: 2,
      sumTotal: 3,
      init: 4,
      loop: 5,
      calcAvg: 8,
      updateBest: 12,
      return: 14,
    },
    code: `class Solution:
    def minimumAverageDifference(self, nums: List[int]) -> int:
        n, total = len(nums), sum(nums)
        left, best, best_diff = 0, 0, float('inf')
        for i, x in enumerate(nums):
            left += x
            right = total - left
            la = left // (i + 1)
            ra = right // (n - i - 1) if i < n - 1 else 0
            d = abs(la - ra)
            if d < best_diff:
                best_diff, best = d, i
        return best`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 11, 15, 18],
    lineMap: {
      entry: 3,
      sumTotal: 5,
      init: 6,
      loop: 7,
      calcAvg: 10,
      updateBest: 15,
      return: 18,
    },
    code: `class Solution {
public:
    int minimumAverageDifference(vector<int>& nums) {
        int n = nums.size();
        long long total = 0;
        for (int x : nums) total += x;
        long long left = 0, bestDiff = LLONG_MAX; int best = 0;
        for (int i = 0; i < n; ++i) {
            left += nums[i];
            long long right = total - left;
            long long la = left / (i + 1);
            long long ra = (i < n - 1) ? right / (n - i - 1) : 0;
            long long d = llabs(la - ra);
            if (d < bestDiff) {
                bestDiff = d; best = i;
            }
        }
        return best;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [4, 10, 14, 17],
    lineMap: {
      entry: 2,
      sumTotal: 4,
      init: 5,
      loop: 6,
      calcAvg: 9,
      updateBest: 14,
      return: 17,
    },
    code: `class Solution {
    public int minimumAverageDifference(int[] nums) {
        int n = nums.length;
        long total = 0;
        for (int x : nums) total += x;
        long left = 0, bestDiff = Long.MAX_VALUE; int best = 0;
        for (int i = 0; i < n; i++) {
            left += nums[i];
            long right = total - left;
            long la = left / (i + 1);
            long ra = (i < n - 1) ? right / (n - i - 1) : 0;
            long d = Math.abs(la - ra);
            if (d < bestDiff) {
                bestDiff = d; best = i;
            }
        }
        return best;
    }
}`,
  },
];

// Align exact line numbers for Python/C++/Java on CODE_2256
CODE_2256[1].lineMap = {
  entry: 2,
  sumTotal: 3,
  init: 4,
  loop: 5,
  calcAvg: 8,
  updateBest: 12,
  return: 13,
};
CODE_2256[1].breakpoints = [3, 8, 12, 13];

CODE_2256[2].lineMap = {
  entry: 3,
  sumTotal: 6,
  init: 7,
  loop: 8,
  calcAvg: 11,
  updateBest: 15,
  return: 18,
};
CODE_2256[2].breakpoints = [6, 11, 15, 18];

CODE_2256[3].lineMap = {
  entry: 2,
  sumTotal: 5,
  init: 6,
  loop: 7,
  calcAvg: 10,
  updateBest: 14,
  return: 17,
};
CODE_2256[3].breakpoints = [5, 10, 14, 17];

const SPEC_2256: V2ProblemSpec = {
  id: 2256,
  archetype: '总和反推滚动前缀',
  triggerCue: '看到「枚举每个分割点 $i$ 比较前 $i+1$ 项与后 $n-i-1$ 项的向下取整平均差」，优先想到**先求总和 `total` + 滚动累加左和 `left`**，右和用 `total - left` 常数反推。',
  summary: '先一趟算出数组总和 `total`，再一趟滚动维护左和 `left`，每个分割点 $O(1)$ 算出左右整数均值之差并严格小于更新最优下标。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每个下标都重新对左右两段求和为什么会超时？',
      lead: '数组长度 $n \\le 10^5$，若在每个分割点都分别线性求和左右两半，总运算量达 $O(n^2) \\approx 10^{10}$，必然超时。',
      bullets: [
        '平均差随下标不单调（先降后升或反复波动），必须检查全部 $n$ 个分割位置。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '右和恒等于总和减左和，连前缀和数组都可以省掉',
      lead: '相邻分割点 $i - 1$ 与 $i$ 的左半只多了一个 $\\text{nums}[i]$，而右半与左半互补满足 $R(i) = \\text{total} - L(i)$。',
      bullets: [
        '无需额外 $O(n)$ 前缀和数组，一个标量 `left` 就能在每步 $O(1)$ 拿到两段和。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '先各自向下取整再作差，末尾空半特判为 $0$',
      lead: '左均值 $\\lfloor \\text{left}/(i+1) \\rfloor$，右均值在 $i < n - 1$ 时为 $\\lfloor (\\text{total}-\\text{left})/(n-i-1) \\rfloor$、在 $i = n - 1$ 时按题意取 $0$（兼防除零）；仅当 `d < bestDiff`（严格小于）时刷新最优下标以保证平局取最小下标。',
      formula: '\\text{diff}(i) = \\left|\\left\\lfloor\\frac{L(i)}{i+1}\\right\\rfloor - \\left\\lfloor\\frac{\\text{total}-L(i)}{n-i-1}\\right\\rfloor\\right|',
      formulaCaption: '两趟线性扫描时间 $O(n)$，仅维护常数个 $64$ 位变量，空间严格 $O(1)$。',
      bullets: [
        '元素可达 $10^5$、长度可达 $10^5$，总和上限 $10^{10}$ 超过 $32$ 位整型，必须用 $64$ 位整数累计。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '末尾下标 $i = n - 1$ 防除零',
      detail: '此时右半元素个数 $n - i - 1 = 0$，必须显式将右均值置为 $0$，绝不能直接整除 $0$。',
    },
    {
      label: '总和可能高达 $10^{10}$ 溢出 $32$ 位',
      detail: 'Java/C++ 中 `total` 与 `left` 必须声明为 `long` / `long long`，避免累加溢出。',
    },
    {
      label: '平局取最小下标必须写严格 `<`',
      detail: '从左到右扫描时仅当 `d < bestDiff` 才更新 `best = i`，相等时保留更小的旧下标。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $0$ 开始长度为 $n$ 的非负整数数组 $\\text{nums}$。下标 $i$ 处的平均差定义为前 $i+1$ 个元素的向下取整平均值与后 $n-i-1$ 个元素的向下取整平均值之绝对差（$0$ 个元素的平均值视为 $0$）。',
      '返回产生最小平均差的下标；若有多个并列最小，返回最小的下标。',
    ],
    examples: [
      { input: 'nums = [2, 5, 3, 9, 5, 3]', output: '3', explanation: '下标 $3$ 左均值 $\\lfloor 19/4 \\rfloor = 4$，右均值 $\\lfloor 8/2 \\rfloor = 4$，平均差为 $0$ 最小。' },
      { input: 'nums = [0]', output: '0', explanation: '唯一下标 $0$，左右均值皆为 $0$，平均差为 $0$。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$0 \\le \\text{nums}[i] \\le 10^5$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '2, 5, 3, 9, 5, 3', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '[2,5,3,9,5,3]', inputs: { nums: '2, 5, 3, 9, 5, 3' }, expectedReturn: '3' },
    { id: 'ex2', label: '[0]', inputs: { nums: '0' }, expectedReturn: '0' },
    { id: 'tie', label: '[1,1,1] (平局)', inputs: { nums: '1, 1, 1' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1~10 个非负整数（0~100000，逗号分隔）。',
  codeSpecs: CODE_2256,
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums ?? '', { minLen: 1, maxLen: 10, minVal: 0, maxVal: 100000 });
    if (!nums) return [];

    const n = nums.length;
    const total = nums.reduce((acc, v) => acc + v, 0);
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '左前缀 [0..i]', tone: 'sky' },
      { label: '最优分割点', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 $${formatArray(nums)}$，先求总和再一趟滚动计算每个分割点的平均差。`,
          vars: [{ name: 'n', value: String(n) }],
        },
        {
          equationLabel: '平均差定义',
          equationTex: 'diff(i) = |\\lfloor L/(i+1) \\rfloor - \\lfloor R/(n-i-1) \\rfloor|',
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'neutral' })),
          cards: [{ label: '长度 n', value: String(n) }],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '求总和',
          lineKey: 'sumTotal',
          inlay: `total = ${total}`,
          caption: `预扫描求得数组总和 $\\text{total} = ${total}$，初始化滚动左和 $\\text{left} = 0$。`,
          vars: [
            { name: 'total', value: String(total), changed: true, tone: 'sky' },
            { name: 'left', value: '0', changed: true },
          ],
        },
        {
          equationLabel: '总和就绪',
          equationTex: `total = ${total},\\quad R(i) = ${total} - L(i)`,
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'neutral' })),
          cards: [
            { label: 'total', value: String(total), tone: 'sky' },
            { label: 'left', value: '0' },
          ],
        },
        { legend, badges: [{ label: 'total', value: String(total), tone: 'sky' }] }
      )
    );

    let left = 0;
    let best = 0;
    let bestDiff = Number.POSITIVE_INFINITY;
    const diffs: (number | null)[] = Array(n).fill(null);

    for (let i = 0; i < n; i++) {
      left += nums[i];
      const right = total - left;
      const la = Math.floor(left / (i + 1));
      const ra = i < n - 1 ? Math.floor(right / (n - i - 1)) : 0;
      const d = Math.abs(la - ra);
      diffs[i] = d;
      const improved = d < bestDiff;
      if (improved) {
        bestDiff = d;
        best = i;
      }

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `分割 i=${i}`,
            lineKey: improved ? 'updateBest' : 'calcAvg',
            inlay: `|${la} - ${ra}| = ${d}${improved ? ' (新最优)' : ''}`,
            caption:
              i < n - 1
                ? `分割 $i = ${i}$：左均 $\\lfloor ${left}/${i + 1} \\rfloor = ${la}$，右均 $\\lfloor ${right}/${n - i - 1} \\rfloor = ${ra}$，差 $|${la}-${ra}| = ${d}$${improved ? `，刷新最优下标为 $${best}$` : ''}。`
                : `末尾 $i = ${i}$：左均 $\\lfloor ${left}/${n} \\rfloor = ${la}$，右半为空记 $0$，差 $${d}$${improved ? `，刷新最优下标为 $${best}$` : ''}。`,
            vars: [
              { name: 'i', value: String(i), tone: 'sky' },
              { name: 'la / ra', value: `${la} / ${ra}`, changed: true },
              { name: 'd', value: String(d), changed: true, tone: improved ? 'emerald' : 'neutral' },
              { name: 'best', value: `${best} (diff=${bestDiff})`, changed: improved, tone: 'emerald' },
            ],
          },
          {
            equationLabel: improved ? '刷新最小平均差' : '计算平均差',
            equationTex: `diff(${i}) = |${la} - ${ra}| = ${d},\\quad best = ${best}`,
            sequence: nums.map((v, idx) => ({
              value: String(v),
              sub: diffs[idx] !== null ? `d=${diffs[idx]}` : `[${idx}]`,
              tone: idx === best ? 'emerald' : idx <= i ? 'sky' : 'neutral',
              pointer: idx === i ? (idx === best ? 'i,best' : 'i') : idx === best ? 'best' : undefined,
            })),
            cards: [
              { label: '左和 / 左均', value: `${left} → ${la}`, tone: 'sky' },
              { label: '右和 / 右均', value: i < n - 1 ? `${right} → ${ra}` : '空 → 0' },
              { label: '当前最优', value: `i=${best} (d=${bestDiff})`, tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'best', value: String(best), tone: 'emerald' }, { label: 'bestDiff', value: String(bestDiff), tone: 'emerald' }] }
        )
      );
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${best}`,
          caption: `扫描完所有分割点，最小平均差为 $${bestDiff}$，对应的最小下标为 $${best}$。`,
          vars: [
            { name: 'best', value: String(best), changed: true, tone: 'emerald' },
            { name: 'bestDiff', value: String(bestDiff), tone: 'emerald' },
          ],
          returnValue: String(best),
        },
        {
          equationLabel: '最终结果',
          equationTex: `\\arg\\min_i diff(i) = ${best}\\; (diff = ${bestDiff})`,
          sequence: nums.map((v, idx) => ({
            value: String(v),
            sub: `d=${diffs[idx]}`,
            tone: idx === best ? 'emerald' : 'neutral',
            pointer: idx === best ? 'best' : undefined,
          })),
          cards: [
            { label: '最小平均差', value: String(bestDiff), tone: 'emerald' },
            { label: '返回下标', value: String(best), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'best', value: String(best), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #2567 修改两个元素的最小分数
// ---------------------------------------------------------------------------
const CODE_2567: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [2, 4, 5, 6, 7],
    lineMap: {
      entry: 1,
      sort: 2,
      planA: 4,
      planB: 5,
      planC: 6,
      return: 7,
    },
    code: `func minimizeSum(nums []int) int {
    sort.Ints(nums)
    n := len(nums)
    a := nums[n-1] - nums[2]
    b := nums[n-2] - nums[1]
    c := nums[n-3] - nums[0]
    return min(a, b, c)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 5, 6, 7, 8],
    lineMap: {
      entry: 2,
      sort: 3,
      planA: 5,
      planB: 6,
      planC: 7,
      return: 8,
    },
    code: `class Solution:
    def minimizeSum(self, nums: List[int]) -> int:
        nums.sort()
        n = len(nums)
        a = nums[n - 1] - nums[2]
        b = nums[n - 2] - nums[1]
        c = nums[n - 3] - nums[0]
        return min(a, b, c)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 6, 7, 8, 9],
    lineMap: {
      entry: 3,
      sort: 4,
      planA: 6,
      planB: 7,
      planC: 8,
      return: 9,
    },
    code: `class Solution {
public:
    int minimizeSum(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        int n = nums.size();
        int a = nums[n - 1] - nums[2];
        int b = nums[n - 2] - nums[1];
        int c = nums[n - 3] - nums[0];
        return min({a, b, c});
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 5, 6, 7, 8],
    lineMap: {
      entry: 2,
      sort: 3,
      planA: 5,
      planB: 6,
      planC: 7,
      return: 8,
    },
    code: `class Solution {
    public int minimizeSum(int[] nums) {
        Arrays.sort(nums);
        int n = nums.length;
        int a = nums[n - 1] - nums[2];
        int b = nums[n - 2] - nums[1];
        int c = nums[n - 3] - nums[0];
        return Math.min(a, Math.min(b, c));
    }
}`,
  },
];

const SPEC_2567: V2ProblemSpec = {
  id: 2567,
  archetype: '排序两端三方案压缩极差',
  triggerCue: '看到「任意修改至多两个元素的值，最小化最大差与最小差之和」，优先想到**最小差恒可归零 + 排序后删两端的三种极差方案取最小**。',
  summary: '把两个修改名额改成某个保留元素的相同值即可令最小差归零且不扩极差；因此只需比较排序后「删两小 / 两端各删一 / 删两大」三种剩余极差的最小值。',
  timeTex: 'O(n \\log n)',
  spaceTex: 'O(\\log n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举修改哪两个元素以及改成什么新值为什么无从下手？',
      lead: '新值可以是任意整数且 $n \\le 10^5$，两两枚举删除对就需要 $O(n^2)$，同时优化最大差与最小差看似互相牵制。',
      bullets: [
        '如果不知道最小差可以无损归零，很容易在「如何造重复值」上陷入分叉。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '把两个被改元素同化到保留区间内：最小差直接归 $0$',
      lead: '一旦决定保留哪 $n - 2$ 个元素组成集合 $S$，把两个被改元素同时改成 $S$ 中的某个值（例如 $\\min S$），数组立刻出现重复元素使最小差 $= 0$，且总极差恰好等于 $\\max S - \\min S$。',
      bullets: [
        '于是原问题严格等价于：删掉 $2$ 个元素，最小化剩余 $n - 2$ 个元素的极差。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '删中间毫无意义，排序后枚举两端三种删法取最小',
      lead: '要压低极差只能收缩排序后的左右两端，因此 $2$ 个名额只有三种分配：删两小（$a_{n-1}-a_2$）、两端各删一（$a_{n-2}-a_1$）、删两大（$a_{n-3}-a_0$），取三者最小值即可。',
      formula: '\\text{ans} = \\min\\bigl(a_{n-1}-a_2,\\; a_{n-2}-a_1,\\; a_{n-3}-a_0\\bigr)',
      formulaCaption: '当 $n = 3$ 时三项下标自动退化为 $0$，无需额外特判；进阶可单趟扫出前三小与前三大做到 $O(n)$。',
      bullets: [
        '元素范围 $[1, 10^9]$，差值至多 $10^9 - 1$，完全不会溢出 $32$ 位整型。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '漏掉三种两端删法之一',
      detail: '删两小、两端各删一、删两大各有最优场景，缺一不可。',
    },
    {
      label: '纠结「至多改两个」是否要试只改 $0$ 或 $1$ 个',
      detail: '不改等价于把新值改成原值，是「改满两个」方案的特例，永远不会更优。',
    },
    {
      label: '企图把两类得分拆开单独优化',
      detail: '关键突破正是利用两个自由修改位将最小差直接归零，从而把问题坍缩为纯极差最小化。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $0$ 开始的整数数组 $\\text{nums}$。数组的最小得分是任意两元素绝对差的最小值，最大得分是任意两元素绝对差的最大值，总分数为两者之和。',
      '你最多可以修改 $\\text{nums}$ 中 $2$ 个元素的值，返回修改后能得到的最小分数。',
    ],
    examples: [
      { input: 'nums = [1, 4, 3]', output: '0', explanation: '将 $4$ 和 $3$ 都改为 $1$，全为 $[1, 1, 1]$，分数为 $0 + 0 = 0$。' },
      { input: 'nums = [1, 4, 7, 8, 5]', output: '3', explanation: '排序得 $[1, 4, 5, 7, 8]$，三种删法极差分别为 $8-5=3$、$7-4=3$、$5-1=4$，最小为 $3$。' },
    ],
    constraints: ['$3 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^9$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '1, 4, 7, 8, 5', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '[1,4,3]', inputs: { nums: '1, 4, 3' }, expectedReturn: '0' },
    { id: 'ex2', label: '[1,4,7,8,5]', inputs: { nums: '1, 4, 7, 8, 5' }, expectedReturn: '3' },
    { id: 'planA', label: '[1,2,100,101,102]', inputs: { nums: '1, 2, 100, 101, 102' }, expectedReturn: '2' },
  ],
  invalidMessage: '请输入 3~12 个正整数（逗号分隔）。',
  codeSpecs: CODE_2567,
  generateTrace(inputs) {
    const raw = parseIntArray(inputs.nums ?? '', { minLen: 3, maxLen: 12, minVal: 1, maxVal: 100000 });
    if (!raw) return [];

    const n = raw.length;
    const a = [...raw].sort((x, y) => x - y);
    const planA = a[n - 1] - a[2];
    const planB = a[n - 2] - a[1];
    const planC = a[n - 3] - a[0];
    const ans = Math.min(planA, planB, planC);

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '被修改/删除的 2 个元素', tone: 'pink' },
      { label: '保留区间 [min, max]', tone: 'emerald' },
    ];

    const buildPlanSeq = (drop1: number, drop2: number): LinearChipItem[] =>
      a.map((v, idx) => {
        const dropped = idx === drop1 || idx === drop2;
        return {
          value: String(v),
          sub: `[${idx}]`,
          tone: dropped ? 'pink' : 'emerald',
          pointer: dropped ? '改' : undefined,
        };
      });

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 $${formatArray(raw)}$，先排序再比较删两端的三种极差压缩方案。`,
          vars: [{ name: 'n', value: String(n) }],
        },
        {
          equationLabel: '核心转化',
          equationTex: '\\text{最小差}=0,\\quad \\text{ans} = \\min(a_{n-1}-a_2,\\; a_{n-2}-a_1,\\; a_{n-3}-a_0)',
          sequence: raw.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'neutral' })),
          cards: [{ label: '元素数 n', value: String(n) }],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '升序排序',
          lineKey: 'sort',
          inlay: `sorted = ${formatArray(a)}`,
          caption: `升序排序得到 $${formatArray(a)}$，所有极值都聚集在左右两端。`,
          vars: [{ name: 'sorted', value: formatArray(a), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '升序就位',
          equationTex: `a = ${formatArray(a)}`,
          sequence: a.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'sky' })),
          cards: [{ label: '原始极差', value: String(a[n - 1] - a[0]) }],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'ITER',
          stageLabel: '方案 A',
          lineKey: 'planA',
          inlay: `a[${n - 1}] - a[2] = ${planA}`,
          caption: `方案 A（删最小两个 $a[0], a[1]$）：剩余区间 $[a[2], a[${n - 1}]]$ 极差为 $${a[n - 1]} - ${a[2]} = ${planA}$。`,
          vars: [{ name: 'planA', value: String(planA), changed: true, tone: 'emerald' }],
        },
        {
          equationLabel: '方案 A：删两小',
          equationTex: `a[${n - 1}] - a[2] = ${a[n - 1]} - ${a[2]} = ${planA}`,
          sequence: buildPlanSeq(0, 1),
          cards: [{ label: '方案 A', value: String(planA), sub: '删 a[0], a[1]', tone: 'emerald' }],
        },
        { legend, badges: [{ label: 'A', value: String(planA), tone: 'sky' }] }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'ITER',
          stageLabel: '方案 B',
          lineKey: 'planB',
          inlay: `a[${n - 2}] - a[1] = ${planB}`,
          caption: `方案 B（两端各删一个 $a[0], a[${n - 1}]$）：剩余极差为 $${a[n - 2]} - ${a[1]} = ${planB}$。`,
          vars: [
            { name: 'planA', value: String(planA) },
            { name: 'planB', value: String(planB), changed: true, tone: 'emerald' },
          ],
        },
        {
          equationLabel: '方案 B：两端各删一',
          equationTex: `a[${n - 2}] - a[1] = ${a[n - 2]} - ${a[1]} = ${planB}`,
          sequence: buildPlanSeq(0, n - 1),
          cards: [
            { label: '方案 A', value: String(planA) },
            { label: '方案 B', value: String(planB), sub: `删 a[0], a[${n - 1}]`, tone: 'emerald' },
          ],
        },
        { legend, badges: [{ label: 'A', value: String(planA) }, { label: 'B', value: String(planB), tone: 'sky' }] }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'ITER',
          stageLabel: '方案 C',
          lineKey: 'planC',
          inlay: `a[${n - 3}] - a[0] = ${planC}`,
          caption: `方案 C（删最大两个 $a[${n - 2}], a[${n - 1}]$）：剩余极差为 $${a[n - 3]} - ${a[0]} = ${planC}$。`,
          vars: [
            { name: 'planA', value: String(planA) },
            { name: 'planB', value: String(planB) },
            { name: 'planC', value: String(planC), changed: true, tone: 'emerald' },
          ],
        },
        {
          equationLabel: '方案 C：删两大',
          equationTex: `a[${n - 3}] - a[0] = ${a[n - 3]} - ${a[0]} = ${planC}`,
          sequence: buildPlanSeq(n - 2, n - 1),
          cards: [
            { label: '方案 A', value: String(planA) },
            { label: '方案 B', value: String(planB) },
            { label: '方案 C', value: String(planC), sub: `删 a[${n - 2}], a[${n - 1}]`, tone: 'emerald' },
          ],
        },
        { legend, badges: [{ label: 'A', value: String(planA) }, { label: 'B', value: String(planB) }, { label: 'C', value: String(planC), tone: 'sky' }] }
      )
    );

    const bestPair: [number, number] =
      ans === planA ? [0, 1] : ans === planB ? [0, n - 1] : [n - 2, n - 1];
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `min(${planA}, ${planB}, ${planC}) = ${ans}`,
          caption: `三方案极差分别为 $${planA}, ${planB}, ${planC}$，取最小值返回 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终结果',
          equationTex: `\\min(${planA},\\; ${planB},\\; ${planC}) = ${ans}`,
          sequence: buildPlanSeq(bestPair[0], bestPair[1]),
          cards: [
            { label: '方案 A', value: String(planA), tone: ans === planA ? 'emerald' : 'neutral' },
            { label: '方案 B', value: String(planB), tone: ans === planB ? 'emerald' : 'neutral' },
            { label: '方案 C', value: String(planC), tone: ans === planC ? 'emerald' : 'neutral' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #2778 特殊元素平方和
// ---------------------------------------------------------------------------
const CODE_2778: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 5, 8],
    lineMap: {
      entry: 1,
      init: 2,
      loop: 3,
      check: 4,
      addSq: 5,
      return: 8,
    },
    code: `func sumOfSquares(nums []int) int {
    n, ans := len(nums), 0
    for i := 1; i <= n; i++ {
        if n%i == 0 {
            ans += nums[i-1] * nums[i-1]
        }
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 6, 7],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      check: 5,
      addSq: 6,
      return: 7,
    },
    code: `class Solution:
    def sumOfSquares(self, nums: List[int]) -> int:
        n, ans = len(nums), 0
        for i in range(1, n + 1):
            if n % i == 0:
                ans += nums[i - 1] * nums[i - 1]
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 7, 10],
    lineMap: {
      entry: 3,
      init: 4,
      loop: 5,
      check: 6,
      addSq: 7,
      return: 10,
    },
    code: `class Solution {
public:
    int sumOfSquares(vector<int>& nums) {
        int n = nums.size(), ans = 0;
        for (int i = 1; i <= n; ++i) {
            if (n % i == 0) {
                ans += nums[i - 1] * nums[i - 1];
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
    breakpoints: [5, 6, 9],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      check: 5,
      addSq: 6,
      return: 9,
    },
    code: `class Solution {
    public int sumOfSquares(int[] nums) {
        int n = nums.length, ans = 0;
        for (int i = 1; i <= n; i++) {
            if (n % i == 0) {
                ans += nums[i - 1] * nums[i - 1];
            }
        }
        return ans;
    }
}`,
  },
];

const SPEC_2778: V2ProblemSpec = {
  id: 2778,
  archetype: '因数下标筛选求和',
  triggerCue: '看到「$1$-indexed 下标能整除数组长度 $n$ 的元素平方和」，优先想到**按 $1 \\dots n$ 枚举整除判定 $n \\bmod i = 0$（进阶可试除到 $\\sqrt{n}$ 成对收集因数）**并映射为 `nums[i - 1]`。',
  summary: '特殊性仅取决于 $1$-based 下标 $i$ 是否为 $n$ 的因数，一趟扫描判定 $n \\bmod i = 0$ 并累加 $\\text{nums}[i-1]^2$ 即可（或试除到 $\\sqrt{n}$ 成对计入并去重完全平方根）。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '题面里的「下标从 $1$ 开始」为什么容易写成越界或错位？',
      lead: '代码数组普遍从 $0$ 编号，若直接用 $0$-based 下标做 `n % i == 0` 会在 $i = 0$ 触发除零错误，或漏掉末尾元素 $i = n$。',
      bullets: [
        '必须先明确逻辑下标 $i \\in [1, n]$ 与存储下标 $i - 1 \\in [0, n - 1]$ 的一一对应关系。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '特殊条件只与长度 $n$ 的因数有关，与元素数值无关',
      lead: '满足 $n \\bmod i = 0$ 的下标恰好是 $n$ 的全部正因数；$1$ 与 $n$ 恒为因数，因此首尾元素必定入选。若 $n$ 很大，还可以只枚举到 $\\lfloor\\sqrt{n}\\rfloor$ 成对取出 $i$ 与 $n / i$。',
      bullets: [
        '试除法遇完全平方数（如 $n = 4$ 的 $i = 2$）须判断 $i \\ne n / i$ 避免重复累加同一元素。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '逻辑下标 $1 \\to n$ 判定整除，取值统一偏移 `i - 1`',
      lead: '从 $i = 1$ 循环到 $n$，若 $n \\bmod i = 0$ 就把 $\\text{nums}[i-1]^2$ 累加到 `ans`。在 $n \\le 50$ 下简洁直白、零出错率。',
      formula: '\\text{ans} = \\sum_{i \\mid n} \\text{nums}[i - 1]^2',
      formulaCaption: '最大平方和不超过 $6 \\times 50^2 = 15000$，完全在 $32$ 位整型安全范围内。',
      bullets: [
        '时间复杂度 $O(n)$（试除优化版为 $O(\\sqrt{n})$），额外空间 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '混用 $0$-based 与 $1$-based 下标',
      detail: '整除判断必须用 $1$-based 的 $i \\in [1, n]$，读取数组元素时必须转换为 `nums[i - 1]`。',
    },
    {
      label: '不要写反取模方向 `i % n == 0`',
      detail: '条件是「$n$ 能被 $i$ 整除」即 `n % i == 0`；写反成 `i % n == 0` 只会命中 $i = n$ 一个元素。',
    },
    {
      label: '试除优化别忘完全平方去重',
      detail: '若改用 $i \\le \\sqrt{n}$ 试除，在 $i \\times i = n$ 时 $i$ 与 $n / i$ 重合，只能加一次。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $1$ 开始、长度为 $n$ 的整数数组 $\\text{nums}$。如果 $n$ 能够被 $i$ 整除（$n \\bmod i = 0$），则称 $\\text{nums}[i]$ 为特殊元素。',
      '返回 $\\text{nums}$ 中所有特殊元素的平方和。',
    ],
    examples: [
      { input: 'nums = [1, 2, 3, 4]', output: '21', explanation: '$n = 4$ 的因数为 $1, 2, 4$，平方和 $1^2 + 2^2 + 4^2 = 21$。' },
      { input: 'nums = [2, 7, 1, 19, 18, 3]', output: '63', explanation: '$n = 6$ 的因数为 $1, 2, 3, 6$，平方和 $2^2 + 7^2 + 1^2 + 3^2 = 63$。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} = n \\le 50$', '$1 \\le \\text{nums}[i] \\le 50$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '1, 2, 3, 4', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,3,4]', inputs: { nums: '1, 2, 3, 4' }, expectedReturn: '21' },
    { id: 'ex2', label: '[2,7,1,19,18,3]', inputs: { nums: '2, 7, 1, 19, 18, 3' }, expectedReturn: '63' },
    { id: 'prime', label: '[3,5,7,9,2] (n=5)', inputs: { nums: '3, 5, 7, 9, 2' }, expectedReturn: '13' },
  ],
  invalidMessage: '请输入 1~12 个正整数（1~50，逗号分隔）。',
  codeSpecs: CODE_2778,
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums ?? '', { minLen: 1, maxLen: 12, minVal: 1, maxVal: 50 });
    if (!nums) return [];

    const n = nums.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '因数位（计入平方）', tone: 'emerald' },
      { label: '非因数位（跳过）', tone: 'pink' },
    ];

    const picked = new Set<number>();
    const buildSeq = (activeOneBased: number, isHit = false): LinearChipItem[] =>
      nums.map((v, idx) => {
        const one = idx + 1;
        let tone: LinearChipItem['tone'] = 'neutral';
        let pointer: string | undefined;
        if (picked.has(one)) tone = 'emerald';
        if (one === activeOneBased) {
          tone = isHit ? 'emerald' : 'pink';
          pointer = `i=${one}`;
        }
        return { value: String(v), sub: `i=${one}`, tone, pointer };
      });

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 $${formatArray(nums)}$（长度 $n = ${n}$），筛选所有满足 $${n} \\bmod i = 0$ 的 $1$-based 下标并累加平方。`,
          vars: [{ name: 'n', value: String(n) }],
        },
        {
          equationLabel: '筛选规则',
          equationTex: `ans = \\sum_{${n} \\bmod i = 0} nums[i-1]^2`,
          sequence: buildSeq(-1),
          cards: [{ label: '长度 n', value: String(n) }],
        },
        { legend }
      )
    );

    let ans = 0;
    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: `n = ${n}, ans = 0`,
          caption: `初始化长度 $n = ${n}$ 与平方和 $\\text{ans} = 0$，从 $1$-based 下标 $i = 1$ 开始枚举。`,
          vars: [
            { name: 'n', value: String(n) },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        {
          equationLabel: '初始化',
          equationTex: `n = ${n},\\quad ans = 0`,
          sequence: buildSeq(-1),
          cards: [{ label: 'ans', value: '0' }],
        },
        { legend, badges: [{ label: 'n', value: String(n) }, { label: 'ans', value: '0' }] }
      )
    );

    for (let i = 1; i <= n; i++) {
      const val = nums[i - 1];
      if (n % i === 0) {
        const sq = val * val;
        ans += sq;
        picked.add(i);
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `整除 i=${i}`,
              lineKey: 'addSq',
              inlay: `${n} % ${i} == 0 => +${val}^2 = +${sq}`,
              caption: `$${n} \\bmod ${i} = 0$ 命中特殊元素 $\\text{nums}[${i - 1}] = ${val}$，累加平方 $${val}^2 = ${sq}$，$\\text{ans} = ${ans}$。`,
              vars: [
                { name: 'i (1-based)', value: String(i), tone: 'emerald' },
                { name: 'nums[i-1]', value: String(val), tone: 'emerald' },
                { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: '命中因数位',
              equationTex: `${n} \\bmod ${i} = 0 \\implies ans \\leftarrow ${ans - sq} + ${val}^2 = ${ans}`,
              sequence: buildSeq(i, true),
              cards: [
                { label: `nums[${i - 1}]`, value: String(val), sub: `平方 ${sq}`, tone: 'emerald' },
                { label: 'ans', value: String(ans), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'i', value: String(i), tone: 'emerald' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      } else {
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `跳过 i=${i}`,
              lineKey: 'check',
              inlay: `${n} % ${i} = ${n % i} != 0`,
              caption: `$${n} \\bmod ${i} = ${n % i} \\ne 0$，下标 $i = ${i}$ 不是 $${n}$ 的因数，跳过。`,
              vars: [
                { name: 'i (1-based)', value: String(i), tone: 'pink' },
                { name: 'n % i', value: String(n % i), tone: 'pink' },
                { name: 'ans', value: String(ans) },
              ],
            },
            {
              equationLabel: '非因数跳过',
              equationTex: `${n} \\bmod ${i} = ${n % i} \\ne 0`,
              sequence: buildSeq(i, false),
              cards: [
                { label: 'n % i', value: String(n % i), tone: 'pink' },
                { label: 'ans', value: String(ans) },
              ],
            },
            { legend, badges: [{ label: 'i', value: String(i), tone: 'pink' }, { label: 'ans', value: String(ans) }] }
          )
        );
      }
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `全部因数下标 ${formatArray(Array.from(picked))} 累加完毕，返回特殊元素平方和 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终结果',
          equationTex: `ans = ${ans}`,
          sequence: buildSeq(-1),
          cards: [
            { label: '因数下标', value: formatArray(Array.from(picked)), tone: 'emerald' },
            { label: '特殊元素平方和', value: String(ans), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

export const PART3_SPECS: V2ProblemSpec[] = [SPEC_2086, SPEC_2243, SPEC_2256, SPEC_2567, SPEC_2778];
