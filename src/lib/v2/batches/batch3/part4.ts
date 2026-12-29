import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { LinearChipItem } from '../../../../components/flagships/engines/MathStateStage';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import { formatArray, makeLinearFrame, parseIntArray } from './helpers.ts';

// ---------------------------------------------------------------------------
// #2914 使二进制字符串变美丽的最少修改次数
// ---------------------------------------------------------------------------
const CODE_2914: LanguageSourceSpec[] = [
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
      inc: 5,
      return: 8,
    },
    code: `func minChanges(s string) int {
    ans := 0
    for i := 0; i < len(s); i += 2 {
        if s[i] != s[i+1] {
            ans++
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
      inc: 6,
      return: 7,
    },
    code: `class Solution:
    def minChanges(self, s: str) -> int:
        ans = 0
        for i in range(0, len(s), 2):
            if s[i] != s[i + 1]:
                ans += 1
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
      inc: 7,
      return: 10,
    },
    code: `class Solution {
public:
    int minChanges(string s) {
        int ans = 0;
        for (int i = 0; i < (int)s.size(); i += 2) {
            if (s[i] != s[i + 1]) {
                ++ans;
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
      inc: 6,
      return: 9,
    },
    code: `class Solution {
    public int minChanges(String s) {
        int ans = 0;
        for (int i = 0; i < s.length(); i += 2) {
            if (s.charAt(i) != s.charAt(i + 1)) {
                ans++;
            }
        }
        return ans;
    }
}`,
  },
];

const SPEC_2914: V2ProblemSpec = {
  id: 2914,
  archetype: '偶偶成对贪心统计',
  triggerCue: '看到「将偶数长度二进制串分割为若干全 $0$ 或全 $1$ 的偶数长度子串、求最少修改次数」，优先想到**分割线必落偶数下标 $\\implies$ 每对 $(2i, 2i+1)$ 必属同段，统计不等对数即可**。',
  summary: '任意偶数长度分段方案的切点只能落在偶数下标，故每对相邻字符 $(s[2i], s[2i+1])$ 永不被切开；将所有不同对各改 $1$ 次即可达成上下界重合的最优解。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '为什么区间 DP 枚举所有偶数长度子串既慢又多余？',
      lead: '按常规动态规划枚举最后一段起点 $j$ 需 $O(n^2)$ 时间，在 $n \\le 10^5$ 下必然超时，且其实把任意长全同段拆成长为 $2$ 的小段绝不会变差。',
      bullets: [
        '合并多个长为 $2$ 的块反而要求块间颜色也必须统一，只会引入额外限制，不可能降低修改代价。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '奇偶不变量：每对 $(2i, 2i+1)$ 永远被绑在同一个子串里',
      lead: '因为每段长度都必须是偶数，从下标 $0$ 累加段长后，所有切割边界必然全部落在偶数位置 $2, 4, 6, \\dots$ 上，绝不可能切在 $2i$ 与 $2i+1$ 之间。',
      bullets: [
        '下界：只要 $s[2i] \\ne s[2i+1]$，该对内部必含一 $0$ 一 $1$，至少改 $1$ 次；各对互不重叠，总代价至少为不等对数。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '上界与下界重合：步长 $2$ 统计 $s[2i] \\ne s[2i+1]$',
      lead: '把每个不等对任改一个字符使其相同，再直接每 $2$ 位一刀切分，每段长度都是偶数 $2$ 且全同，恰好花费「不等对数」次修改，上下界严丝合缝闭合。',
      formula: '\\text{ans} = \\sum_{i=0}^{n/2 - 1} \\bigl[\\,s[2i] \\neq s[2i+1]\\,\\bigr]',
      formulaCaption: '步长 $2$ 单趟扫描即可完成计数，时间 $O(n)$、额外空间 $O(1)$。',
      bullets: [
        '完全交替串（如 `"1010"`）每对都不同，达到最坏答案 $n / 2$；全同串答案为 $0$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '步长必须为 $2$ 而非 $1$',
      detail: '必须按不重叠的偶偶对 $(0,1), (2,3), \\dots$ 分组比较，若步长为 $1$ 会错误比较跨切点对 $(1,2)$。',
    },
    {
      label: '不要误以为必须合并成更长的连续段',
      detail: '题目允许分割成任意多个偶数长度段，全部按长度 $2$ 切分即可，合并更长段永不更优。',
    },
    {
      label: '输入长度恒为偶数',
      detail: '约束保证 $n$ 为偶数且 $n \\ge 2$，因此 $i + 1 < n$ 恒成立。',
    },
  ],
  statement: {
    description: [
      '给你一个长度为偶数的二进制字符串 $s$。若一个字符串可以分割成若干长度为**偶数**、且每段只含 `' + "'0'" + '` 或只含 `' + "'1'" + '` 的子字符串，则称它是美丽的。',
      '每次可将任意字符改为 `' + "'0'" + '` 或 `' + "'1'" + '`，返回使 $s$ 美丽的最少修改次数。',
    ],
    examples: [
      { input: 's = "1001"', output: '2', explanation: '两对 `"10"` 与 `"01"` 各自不同，各改 $1$ 位变为 `"11|00"`，共 $2$ 次。' },
      { input: 's = "0000"', output: '0', explanation: '每对均已相同，无需任何修改。' },
    ],
    constraints: ['$2 \\le s.\\text{length} \\le 10^5$', '$s$ 的长度为偶数', '$s[i] \\in \\{\\text{\'0\'}, \\text{\'1\'}\\}$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-44', placeholder: '1001', maxLength: 16 },
  ],
  presets: [
    { id: 'ex1', label: '1001 (2)', inputs: { s: '1001' }, expectedReturn: '2' },
    { id: 'ex2', label: '10 (1)', inputs: { s: '10' }, expectedReturn: '1' },
    { id: 'ex3', label: '0000 (0)', inputs: { s: '0000' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入偶数长度（2~16）的 0/1 二进制字符串。',
  codeSpecs: CODE_2914,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (!/^[01]{2,16}$/.test(s) || s.length % 2 !== 0) return [];

    const pairCount = s.length / 2;
    const pairs = Array.from({ length: pairCount }, (_, p) => s.slice(p * 2, p * 2 + 2));
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '同色对 (+0)', tone: 'emerald' },
      { label: '异色对 (+1)', tone: 'pink' },
    ];

    const buildPairSeq = (doneUpTo: number, activePair: number): LinearChipItem[] =>
      pairs.map((pair, idx) => {
        const diff = pair[0] !== pair[1];
        let tone: LinearChipItem['tone'] = 'neutral';
        let pointer: string | undefined;
        if (idx <= doneUpTo) {
          tone = diff ? 'pink' : 'emerald';
        }
        if (idx === activePair) {
          tone = diff ? 'pink' : 'emerald';
          pointer = `i=${idx * 2}`;
        }
        return {
          value: pair,
          sub: idx <= doneUpTo ? (diff ? '改 1 次' : '已齐') : `[${idx * 2},${idx * 2 + 1}]`,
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
          inlay: `s = "${s}" (${pairCount} 对)`,
          caption: `传入长度为 $${s.length}$ 的二进制串 "${s}"，按偶数边界切为 $${pairCount}$ 个独立字符对。`,
          vars: [{ name: 's', value: `"${s}"` }],
        },
        {
          equationLabel: '成对切分',
          equationTex: `s = ${pairs.join(' \\mid ')}`,
          sequence: buildPairSeq(-1, -1),
          cards: [{ label: '总对数 n/2', value: String(pairCount) }],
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
          inlay: 'ans = 0',
          caption: '初始化修改计数 $\\text{ans} = 0$，准备以步长 $2$ 逐对核查。',
          vars: [{ name: 'ans', value: '0', changed: true }],
        },
        {
          equationLabel: '初始化',
          equationTex: 'ans = 0,\\quad i = 0, 2, 4, \\dots',
          sequence: buildPairSeq(-1, -1),
          cards: [{ label: 'ans', value: '0' }],
        },
        { legend, badges: [{ label: 'ans', value: '0' }] }
      )
    );

    for (let p = 0; p < pairCount; p++) {
      const i = p * 2;
      const diff = s[i] !== s[i + 1];
      if (diff) {
        ans++;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `异色对 #${p + 1}`,
              lineKey: 'inc',
              inlay: `s[${i}]='${s[i]}' != s[${i + 1}]='${s[i + 1]}' => ans=${ans}`,
              caption: `第 $${p + 1}$ 对 "${pairs[p]}" 两字符不同，必改 $1$ 次，$\\text{ans}$ 增至 $${ans}$。`,
              vars: [
                { name: 'i', value: String(i), tone: 'pink' },
                { name: 'pair', value: `"${pairs[p]}"`, tone: 'pink' },
                { name: 'ans', value: String(ans), changed: true, tone: 'pink' },
              ],
            },
            {
              equationLabel: '发现异色对',
              equationTex: `s[${i}] \\ne s[${i + 1}] \\implies ans \\leftarrow ${ans}`,
              sequence: buildPairSeq(p, p),
              cards: [
                { label: `第 ${p + 1} 对`, value: `"${pairs[p]}"`, sub: '需改 1 次', tone: 'pink' },
                { label: '累计修改 ans', value: String(ans), tone: 'pink' },
              ],
            },
            { legend, badges: [{ label: 'i', value: String(i), tone: 'pink' }, { label: 'ans', value: String(ans), tone: 'pink' }] }
          )
        );
      } else {
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `同色对 #${p + 1}`,
              lineKey: 'check',
              inlay: `s[${i}] == s[${i + 1}] == '${s[i]}' (+0)`,
              caption: `第 $${p + 1}$ 对 "${pairs[p]}" 字符一致，无需修改，$\\text{ans}$ 保持 $${ans}$。`,
              vars: [
                { name: 'i', value: String(i), tone: 'emerald' },
                { name: 'pair', value: `"${pairs[p]}"`, tone: 'emerald' },
                { name: 'ans', value: String(ans) },
              ],
            },
            {
              equationLabel: '同色跳过',
              equationTex: `s[${i}] = s[${i + 1}] = ${s[i]} \\implies +0`,
              sequence: buildPairSeq(p, p),
              cards: [
                { label: `第 ${p + 1} 对`, value: `"${pairs[p]}"`, sub: '无需修改', tone: 'emerald' },
                { label: '累计修改 ans', value: String(ans), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'i', value: String(i), tone: 'emerald' }, { label: 'ans', value: String(ans) }] }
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
          caption: `所有 $${pairCount}$ 对核查完毕，最少需要修改 $${ans}$ 次。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终结果',
          equationTex: `ans = ${ans}`,
          sequence: buildPairSeq(pairCount - 1, -1),
          cards: [
            { label: '总对数', value: String(pairCount) },
            { label: '最少修改次数', value: String(ans), tone: 'emerald' },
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
// #3014 输入单词需要的最少按键次数 I
// ---------------------------------------------------------------------------
const CODE_3014: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 6],
    lineMap: {
      entry: 1,
      init: 2,
      loop: 3,
      addPush: 4,
      return: 6,
    },
    code: `func minimumPushes(word string) int {
    ans := 0
    for i := 0; i < len(word); i++ {
        ans += i/8 + 1
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 6],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      addPush: 5,
      return: 6,
    },
    code: `class Solution:
    def minimumPushes(self, word: str) -> int:
        ans = 0
        for i in range(len(word)):
            ans += i // 8 + 1
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 8],
    lineMap: {
      entry: 3,
      init: 4,
      loop: 5,
      addPush: 6,
      return: 8,
    },
    code: `class Solution {
public:
    int minimumPushes(string word) {
        int ans = 0;
        for (int i = 0; i < (int)word.size(); ++i) {
            ans += i / 8 + 1;
        }
        return ans;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 7],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      addPush: 5,
      return: 7,
    },
    code: `class Solution {
    public int minimumPushes(String word) {
        int ans = 0;
        for (int i = 0; i < word.length(); i++) {
            ans += i / 8 + 1;
        }
        return ans;
    }
}`,
  },
];

const SPEC_3014: V2ProblemSpec = {
  id: 3014,
  archetype: '等权轮流派键贪心',
  triggerCue: '看到「所有字母互不相同、将字母自由映射到 $8$ 个电话按键（$2\\sim 9$）求最少按键次数」，优先想到**等权分层填满**：每 $8$ 个字母构成一层，第 $i$ 个字母代价恒为 $\\lfloor i/8 \\rfloor + 1$。',
  summary: '所有字母频率恒为 $1$ 且完全对称，贪心先占满 $8$ 个按 $1$ 次位，再占 $8$ 个按 $2$ 次位……直接对 $i \\in [0, n)$ 累加 $\\lfloor i/8 \\rfloor + 1$。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '真的需要构造完整的按键映射表再模拟输入吗？',
      lead: '若把注意力放在「字母 `a` 放几号键、字母 `b` 放几号键」的组合分配上，会白白陷入无意义的映射维护。',
      bullets: [
        '每个键 $2 \\sim 9$ 地位完全等价，关键只在于字母排在某个键的第几个槽位。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '字母互不相同 $\\implies$ 频率全为 $1$，答案仅取决于长度 $n$',
      lead: '可用按键共有 $8$ 个（$2$ 到 $9$），因此全键盘共有 $8$ 个「$1$ 次位」、$8$ 个「$2$ 次位」、$8$ 个「$3$ 次位」与 $2$ 个「$4$ 次位」。每个字母只需按一次，彼此完全对称。',
      bullets: [
        '把前 $8$ 个字母全放第 $1$ 层、第 $9\\sim 16$ 个放第 $2$ 层……能用尽所有最便宜的槽位。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '下标分桶 $\\lfloor i/8 \\rfloor + 1$ 直接算出每字母按键代价',
      lead: '对 $0$-based 下标 $i = 0 \\dots n - 1$，其所在层级正好为 $\\lfloor i/8 \\rfloor + 1$，累加即得最小总次数（亦可用封闭式 $(q+1)(4q+r)$ 做到 $O(1)$）。',
      formula: '\\text{ans} = \\sum_{i=0}^{n-1} \\left(\\left\\lfloor\\frac{i}{8}\\right\\rfloor + 1\\right)',
      formulaCaption: '当 $n = 26$ 时为 $8\\times 1 + 8\\times 2 + 8\\times 3 + 2\\times 4 = 56$。',
      bullets: [
        '与 #3016 的核心区别：本题字母不重复，无需统计频次与排序。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '数错可用按键数量',
      detail: '电话键盘上 `1, *, 0, #` 不映射字母，只有 `2` 到 `9` 共 $8$ 个键，除数必须是 $8$ 而非 $9$ 或 $10$。',
    },
    {
      label: '注意 `i` 从 $0$ 起始的整除边界',
      detail: '用 $0$-based 的 `i / 8 + 1` 时，$0 \\sim 7$ 映射到 $1$、$8 \\sim 15$ 映射到 $2$；若误用 $1$-based 直接 `i / 8 + 1` 会在 $i = 8$ 提前跳层。',
    },
    {
      label: '审清「互不相同」约束',
      detail: '本题所有字符互异，一旦字符可重复（见 #3016）就必须按出现频次降序分配。',
    },
  ],
  statement: {
    description: [
      '给你一个由**不同**小写英文字母组成的字符串 $\\text{word}$。你可以将数字按键 $2$ 到 $9$（共 $8$ 个键）重新映射到互不相交的字母集合，按键第 $j$ 个位置的字母需按 $j$ 次。',
      '返回输入 $\\text{word}$ 所需的最少按键总次数。',
    ],
    examples: [
      { input: 'word = "abcde"', output: '5', explanation: '$5$ 个字母均放入 $8$ 个按键的第 $1$ 位，总计 $5 \\times 1 = 5$ 次。' },
      { input: 'word = "xycdefghij"', output: '12', explanation: '前 $8$ 个字母各按 $1$ 次，剩余 $2$ 个字母放第 $2$ 位各按 $2$ 次，共 $8 + 4 = 12$ 次。' },
    ],
    constraints: ['$1 \\le \\text{word.length} \\le 26$', '$\\text{word}$ 仅由互不相同的小写英文字母组成'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'word', label: 'word =', widthClass: 'w-48', placeholder: 'xycdefghij', maxLength: 26 },
  ],
  presets: [
    { id: 'ex1', label: 'abcde (5)', inputs: { word: 'abcde' }, expectedReturn: '5' },
    { id: 'ex2', label: 'xycdefghij (12)', inputs: { word: 'xycdefghij' }, expectedReturn: '12' },
    { id: 'tier3', label: '18 字母 (30)', inputs: { word: 'abcdefghijklmnopqr' }, expectedReturn: '30' },
  ],
  invalidMessage: '请输入 1~26 个互不相同的小写英文字母。',
  codeSpecs: CODE_3014,
  generateTrace(inputs) {
    const word = (inputs.word ?? '').trim();
    if (!/^[a-z]{1,26}$/.test(word)) return [];
    if (new Set(word).size !== word.length) return [];

    const n = word.length;
    const tiers: { tier: number; chars: string; count: number; cost: number }[] = [];
    for (let start = 0; start < n; start += 8) {
      const chunk = word.slice(start, start + 8);
      const tier = Math.floor(start / 8) + 1;
      tiers.push({ tier, chars: chunk, count: chunk.length, cost: chunk.length * tier });
    }

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前装填按键层', tone: 'sky' },
      { label: '已结算层', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n} 个互异字母`,
          caption: `传入 $${n}$ 个互不相同的小写字母 "${word}"，准备按每 $8$ 个一层贪心派键。`,
          vars: [
            { name: 'word', value: `"${word}"` },
            { name: 'n', value: String(n) },
          ],
        },
        {
          equationLabel: '等权分层公式',
          equationTex: 'ans = \\sum_{i=0}^{n-1} (\\lfloor i/8 \\rfloor + 1)',
          sequence: tiers.map((t) => ({ value: t.chars, sub: `第 ${t.tier} 层 (×${t.tier})`, tone: 'neutral' })),
          cards: [
            { label: '可用按键数', value: '8 (2~9)' },
            { label: '字母总数 n', value: String(n) },
          ],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'ans = 0',
          caption: '初始化总按键次数 $\\text{ans} = 0$，从第 $1$ 层（按 $1$ 次位）开始逐层装填。',
          vars: [{ name: 'ans', value: '0', changed: true }],
        },
        {
          equationLabel: '初始化',
          equationTex: 'ans = 0',
          sequence: tiers.map((t) => ({ value: t.chars, sub: `${t.count} 个`, tone: 'neutral' })),
          cards: [{ label: 'ans', value: '0' }],
        },
        { legend, badges: [{ label: 'ans', value: '0' }] }
      )
    );

    let ans = 0;
    for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
      const t = tiers[tIdx];
      ans += t.cost;
      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `第 ${t.tier} 层`,
            lineKey: 'addPush',
            inlay: `${t.count} × ${t.tier} = +${t.cost} => ans=${ans}`,
            caption: `将 $${t.count}$ 个字母 "${t.chars}" 填入按键第 $${t.tier}$ 槽位（各按 $${t.tier}$ 次），增量 $${t.count} \\times ${t.tier} = ${t.cost}$，$\\text{ans} = ${ans}$。`,
            vars: [
              { name: 'tier', value: `${t.tier} 次/字母`, tone: 'sky' },
              { name: 'count', value: String(t.count), tone: 'sky' },
              { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: `填满第 ${t.tier} 层槽位`,
            equationTex: `ans \\leftarrow ${ans - t.cost} + ${t.count} \\times ${t.tier} = ${ans}`,
            sequence: tiers.map((item, idx) => ({
              value: item.chars,
              sub: `${item.count}×${item.tier}=${item.cost}`,
              tone: idx === tIdx ? 'sky' : idx < tIdx ? 'emerald' : 'neutral',
              pointer: idx === tIdx ? `L${item.tier}` : undefined,
            })),
            cards: [
              { label: '当前层单价', value: `${t.tier} 次`, tone: 'sky' },
              { label: '本层字母数', value: String(t.count) },
              { label: '累计按键 ans', value: String(ans), tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'tier', value: String(t.tier), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
        )
      );
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `全部 $${n}$ 个互异字母分配完毕，最少需要按 $${ans}$ 次键。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终结果',
          equationTex: `ans = ${tiers.map((t) => `${t.count} \\times ${t.tier}`).join(' + ')} = ${ans}`,
          sequence: tiers.map((t) => ({ value: t.chars, sub: `+${t.cost}`, tone: 'emerald' })),
          cards: [
            { label: '占用层数', value: String(tiers.length) },
            { label: '最少按键次数', value: String(ans), tone: 'emerald' },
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
// #3016 输入单词需要的最少按键次数 II
// ---------------------------------------------------------------------------
const CODE_3016: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 6, 10, 12],
    lineMap: {
      entry: 1,
      count: 4,
      sort: 6,
      loop: 8,
      addCost: 10,
      return: 12,
    },
    code: `func minimumPushes(word string) int {
    cnt := make([]int, 26)
    for i := 0; i < len(word); i++ {
        cnt[word[i]-'a']++
    }
    sort.Sort(sort.Reverse(sort.IntSlice(cnt)))
    ans := 0
    for i, c := range cnt {
        if c == 0 { break }
        ans += c * (i/8 + 1)
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 6, 10, 11],
    lineMap: {
      entry: 2,
      count: 5,
      sort: 6,
      loop: 8,
      addCost: 10,
      return: 11,
    },
    code: `class Solution:
    def minimumPushes(self, word: str) -> int:
        cnt = [0] * 26
        for ch in word:
            cnt[ord(ch) - 97] += 1
        cnt.sort(reverse=True)
        ans = 0
        for i, c in enumerate(cnt):
            if c == 0: break
            ans += c * (i // 8 + 1)
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 6, 9, 11],
    lineMap: {
      entry: 3,
      count: 5,
      sort: 6,
      loop: 8,
      addCost: 9,
      return: 11,
    },
    code: `class Solution {
public:
    int minimumPushes(string word) {
        int cnt[26] = {0};
        for (char c : word) ++cnt[c - 'a'];
        sort(cnt, cnt + 26, greater<int>());
        int ans = 0;
        for (int i = 0; i < 26 && cnt[i] > 0; ++i) {
            ans += cnt[i] * (i / 8 + 1);
        }
        return ans;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [4, 5, 8, 10],
    lineMap: {
      entry: 2,
      count: 4,
      sort: 5,
      loop: 7,
      addCost: 8,
      return: 10,
    },
    code: `class Solution {
    public int minimumPushes(String word) {
        int[] cnt = new int[26];
        for (int i = 0; i < word.length(); i++) cnt[word.charAt(i) - 'a']++;
        Arrays.sort(cnt);
        int ans = 0, rank = 0;
        for (int i = 25; i >= 0 && cnt[i] > 0; i--) {
            ans += cnt[i] * (rank / 8 + 1); rank++;
        }
        return ans;
    }
}`,
  },
];

const SPEC_3016: V2ProblemSpec = {
  id: 3016,
  archetype: '频次降序重排贪心',
  triggerCue: '看到「含重复字母的长字符串映射到 $8$ 个电话按键求最少总按键次数」，优先想到**统计 $26$ 字母频次 + 降序排序**：由重排不等式，把最高频字母配给最便宜的按键位次 $\\lfloor i/8 \\rfloor + 1$。',
  summary: '统计 $26$ 个小写字母的出现频次并降序排序，前 $8$ 高频字母放第 $1$ 层（单价 $1$）、次 $8$ 高频放第 $2$ 层（单价 $2$）……累加 `freq[i] * (i / 8 + 1)`。',
  timeTex: 'O(n + |\\Sigma| \\log |\\Sigma|)',
  spaceTex: 'O(|\\Sigma|)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '为什么不能直接照搬 #3014 按长度套公式？',
      lead: '本题字母允许重复且 $|\\text{word}| \\le 10^5$，同一字母每次出现都要按相同次数。若把高频字母错放到第 $2$ 层、低频字母占了第 $1$ 层，总按键数会显著上升。',
      bullets: [
        '所有相同字母共享同一个按键槽位，因此只需为最多 $26$ 种不同字母决定排位。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '重排不等式：大频次乘小单价使加权和全局最小',
      lead: '总按键次数为加权和 $\\sum_c \\text{freq}(c) \\cdot \\text{presses}(c)$，其中单价集合固定为 $8$ 个 $1$、$8$ 个 $2$、$8$ 个 $3$、$2$ 个 $4$。按排序不等式，频次降序配单价升序唯一达到最小值。',
      bullets: [
        '只需对长度为 $26$ 的频次数组排序，排序代价为常数 $26 \\log 26$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '计数 $\\to$ 降序 $\\to$ 按排位加权求和',
      lead: '一趟扫描统计 $26$ 字母频次，降序排列后依次枚举非零频次 `cnt[i]`，累加 `cnt[i] * (i / 8 + 1)` 即得最少按键总次数。',
      formula: '\\text{ans} = \\sum_{i=0}^{25} \\text{freq}_{\\downarrow}[i] \\cdot \\left(\\left\\lfloor\\frac{i}{8}\\right\\rfloor + 1\\right)',
      formulaCaption: '当所有字母各出现一次时，该式自动退化为 #3014 的等权公式。',
      bullets: [
        '时间 $O(n)$（排序仅针对 $26$ 个桶），额外空间 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '升序排序后忘了倒序配对单价',
      detail: '在 Java 中 `Arrays.sort(cnt)` 是升序，必须从末尾 `i = 25` 往回调并配合独立递增变量 `rank = 0, 1, 2...` 计算 `rank / 8 + 1`。',
    },
    {
      label: '不要漏掉频次为 $0$ 的提早退出',
      detail: '降序后一旦 `cnt[i] == 0`，后续所有未出现字母频次均为 $0$，可直接 `break`。',
    },
    {
      label: '按键数仍为 $8$（$2\\sim 9$）',
      detail: '与 #3014 一致，每 $8$ 个不同字母单价上升 $1$ 次。',
    },
  ],
  statement: {
    description: [
      '给你一个由小写英文字母组成的字符串 $\\text{word}$（字母可重复）。你可以将电话按键 $2$ 到 $9$ 重新映射到互不相交的字母集合。',
      '返回输入整个字符串 $\\text{word}$ 所需的最少按键总次数。',
    ],
    examples: [
      { input: 'word = "xyzxyzxyzxyz"', output: '12', explanation: '`x, y, z` 各出现 $4$ 次，均占第 $1$ 位，总计 $(4+4+4)\\times 1 = 12$。' },
      { input: 'word = "aabbccddeeffgghhiiiiii"', output: '24', explanation: '频次降序 $[6,2,2,2,2,2,2,2,2]$，前 $8$ 字母按 $1$ 次，第 $9$ 字母按 $2$ 次，总计 $6 + 14 + 4 = 24$。' },
    ],
    constraints: ['$1 \\le \\text{word.length} \\le 10^5$', '$\\text{word}$ 仅由小写英文字母组成'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'word', label: 'word =', widthClass: 'w-52', placeholder: 'aabbccddeeffgghhiiiiii', maxLength: 40 },
  ],
  presets: [
    { id: 'ex1', label: 'abcde (5)', inputs: { word: 'abcde' }, expectedReturn: '5' },
    { id: 'ex2', label: 'xyz×4 (12)', inputs: { word: 'xyzxyzxyzxyz' }, expectedReturn: '12' },
    { id: 'ex3', label: '9 字母超 8 键 (24)', inputs: { word: 'aabbccddeeffgghhiiiiii' }, expectedReturn: '24' },
  ],
  invalidMessage: '请输入 1~40 个小写英文字母。',
  codeSpecs: CODE_3016,
  generateTrace(inputs) {
    const word = (inputs.word ?? '').trim();
    if (!/^[a-z]{1,40}$/.test(word)) return [];

    const freqMap = new Map<string, number>();
    for (const ch of word) {
      freqMap.set(ch, (freqMap.get(ch) ?? 0) + 1);
    }
    const rawEntries = Array.from(freqMap.entries());
    const sorted = [...rawEntries].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '第 1 层 (×1)', tone: 'emerald' },
      { label: '第 2+ 层 (×2+)', tone: 'pink' },
      { label: '当前结算字母', tone: 'sky' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `len = ${word.length}, 种类 = ${sorted.length}`,
          caption: `传入字符串 "${word}"（长 $${word.length}$，含 $${sorted.length}$ 种不同字母），准备按频次降序贪心派键。`,
          vars: [
            { name: 'len', value: String(word.length) },
            { name: 'distinct', value: String(sorted.length) },
          ],
        },
        {
          equationLabel: '重排不等式',
          equationTex: 'ans = \\sum freq_{\\downarrow}[i] \\cdot (\\lfloor i/8 \\rfloor + 1)',
          sequence: rawEntries.map(([ch, f]) => ({ value: ch, sub: `×${f}`, tone: 'neutral' })),
          cards: [
            { label: '字符总数', value: String(word.length) },
            { label: '不同字母数', value: String(sorted.length) },
          ],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '统计频次',
          lineKey: 'count',
          inlay: rawEntries.map(([c, f]) => `${c}:${f}`).join(' '),
          caption: `一趟扫描统计完所有非零字母频次，共 $${rawEntries.length}$ 个非零桶。`,
          vars: [{ name: 'nonZero', value: String(rawEntries.length), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '26 桶频次统计',
          equationTex: 'cnt[ch - a]++',
          sequence: rawEntries.map(([ch, f]) => ({ value: `${ch}:${f}`, sub: '频次', tone: 'sky' })),
          cards: [{ label: '非零字母数', value: String(rawEntries.length), tone: 'sky' }],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '降序排序',
          lineKey: 'sort',
          inlay: sorted.map(([c, f]) => `${c}:${f}`).join(' '),
          caption: '将非零频次按从大到小排序，确保最高频字母优先拿到单价 $1$ 次的按键首槽。',
          vars: [
            { name: 'sorted', value: sorted.map(([c, f]) => `${c}:${f}`).join(', '), changed: true, tone: 'emerald' },
            { name: 'ans', value: '0' },
          ],
        },
        {
          equationLabel: '频次降序排列',
          equationTex: sorted.map(([, f]) => String(f)).join(' \\ge '),
          sequence: sorted.map(([ch, f], idx) => {
            const tier = Math.floor(idx / 8) + 1;
            return { value: `${ch}:${f}`, sub: `L${tier}(×${tier})`, tone: tier === 1 ? 'emerald' : 'pink' };
          }),
          cards: [{ label: 'ans', value: '0' }],
        },
        { legend, badges: [{ label: 'ans', value: '0' }] }
      )
    );

    let ans = 0;
    for (let i = 0; i < sorted.length; i++) {
      const [ch, freq] = sorted[i];
      const tier = Math.floor(i / 8) + 1;
      const cost = freq * tier;
      ans += cost;

      frames.push(
        makeLinearFrame(
          {
            stage: 'PHASE2',
            stageLabel: `排位 #${i + 1}`,
            lineKey: 'addCost',
            inlay: `'${ch}'(${freq}) × L${tier} = +${cost} => ans=${ans}`,
            caption: `排位 $i = ${i}$ 的字母 '${ch}'（频次 $${freq}$）分配到第 $${tier}$ 层（单价 $${tier}$ 次），贡献 $${freq} \\times ${tier} = ${cost}$，$\\text{ans} = ${ans}$。`,
            vars: [
              { name: 'i', value: String(i), tone: 'sky' },
              { name: 'ch / freq', value: `'${ch}' / ${freq}`, tone: 'sky' },
              { name: 'presses', value: String(tier), tone: tier === 1 ? 'emerald' : 'pink' },
              { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: '加权累加',
            equationTex: `ans \\leftarrow ${ans - cost} + ${freq} \\times ${tier} = ${ans}`,
            sequence: sorted.map(([c, f], idx) => {
              const t = Math.floor(idx / 8) + 1;
              return {
                value: `${c}:${f}`,
                sub: idx <= i ? `+${f * t}` : `L${t}`,
                tone: idx === i ? 'sky' : idx < i ? (t === 1 ? 'emerald' : 'pink') : 'neutral',
                pointer: idx === i ? `i=${i}` : undefined,
              };
            }),
            cards: [
              { label: `字母 '${ch}'`, value: `${freq} × ${tier} = ${cost}`, tone: 'sky' },
              { label: '累计按键 ans', value: String(ans), tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'tier', value: String(tier), tone: tier === 1 ? 'emerald' : 'pink' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
        )
      );
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `全部 $${sorted.length}$ 种字母结算完成，返回最少总按键次数 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终结果',
          equationTex: `ans = ${ans}`,
          sequence: sorted.map(([c, f], idx) => {
            const t = Math.floor(idx / 8) + 1;
            return { value: `${c}:${f}`, sub: `×${t}=${f * t}`, tone: t === 1 ? 'emerald' : 'pink' };
          }),
          cards: [
            { label: '不同字母数', value: String(sorted.length) },
            { label: '最少按键次数', value: String(ans), tone: 'emerald' },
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
// #3069 将元素分配到两个数组中 I
// ---------------------------------------------------------------------------
const CODE_3069: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [2, 5, 7, 10],
    lineMap: {
      entry: 1,
      init: 2,
      loop: 3,
      push1: 5,
      push2: 7,
      return: 10,
    },
    code: `func resultArray(nums []int) []int {
    arr1, arr2 := []int{nums[0]}, []int{nums[1]}
    for i := 2; i < len(nums); i++ {
        if arr1[len(arr1)-1] > arr2[len(arr2)-1] {
            arr1 = append(arr1, nums[i])
        } else {
            arr2 = append(arr2, nums[i])
        }
    }
    return append(arr1, arr2...)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 6, 8, 9],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      push1: 6,
      push2: 8,
      return: 9,
    },
    code: `class Solution:
    def resultArray(self, nums: List[int]) -> List[int]:
        arr1, arr2 = [nums[0]], [nums[1]]
        for x in nums[2:]:
            if arr1[-1] > arr2[-1]:
                arr1.append(x)
            else:
                arr2.append(x)
        return arr1 + arr2`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 7, 9, 13],
    lineMap: {
      entry: 3,
      init: 4,
      loop: 5,
      push1: 7,
      push2: 9,
      return: 13,
    },
    code: `class Solution {
public:
    vector<int> resultArray(vector<int>& nums) {
        vector<int> arr1{nums[0]}, arr2{nums[1]};
        for (int i = 2; i < (int)nums.size(); ++i) {
            if (arr1.back() > arr2.back()) {
                arr1.push_back(nums[i]);
            } else {
                arr2.push_back(nums[i]);
            }
        }
        arr1.insert(arr1.end(), arr2.begin(), arr2.end());
        return arr1;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [4, 7, 9, 15],
    lineMap: {
      entry: 2,
      init: 4,
      loop: 5,
      push1: 7,
      push2: 9,
      return: 15,
    },
    code: `class Solution {
    public int[] resultArray(int[] nums) {
        List<Integer> arr1 = new ArrayList<>(), arr2 = new ArrayList<>();
        arr1.add(nums[0]); arr2.add(nums[1]);
        for (int i = 2; i < nums.length; i++) {
            if (arr1.get(arr1.size() - 1) > arr2.get(arr2.size() - 1)) {
                arr1.add(nums[i]);
            } else {
                arr2.add(nums[i]);
            }
        }
        int[] res = new int[nums.length]; int k = 0;
        for (int v : arr1) res[k++] = v;
        for (int v : arr2) res[k++] = v;
        return res;
    }
}`,
  },
];

const SPEC_3069: V2ProblemSpec = {
  id: 3069,
  archetype: '双数组尾部竞赛模拟',
  triggerCue: '看到「前两元素分别入 `arr1, arr2`，此后每步比较两数组尾元素大小决定归属，最后拼接返回」，优先想到**双动态数组尾部直接模拟**：全过程决策仅依赖两个队尾值。',
  summary: '初始化 `arr1 = [nums[0]]`、`arr2 = [nums[1]]`，从下标 $2$ 起逐个比较两数组尾元素，将新元素追加到尾部较大的一侧，最终顺序拼接 `arr1 + arr2`。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '题面按 $1$-based 描述 $n$ 次操作时如何清晰落代码？',
      lead: '题面给出了第 $1$ 次、第 $2$ 次与第 $i$ 次（$i \\ge 3$）三条规则，容易把逻辑下标和代码 $0$-based 下标混在一起，或误在循环里多写前两步分支。',
      bullets: [
        '由于 $n \\ge 3$，前两步总是固定的初始化动作，提至循环外最干净。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '全部历史被压缩为两个尾部元素的大小竞赛',
      lead: '第 $i$ 个元素（$0$-based $i \\ge 2$）进入哪一侧只取决于 `arr1` 最后一个元素是否严格大于 `arr2` 最后一个元素，与其他历史元素完全无关；且所有元素互不相同，永无平局。',
      bullets: [
        '数组末尾读取与追加均为 $O(1)$，不需要任何排序或平衡树结构。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '单趟双尾比对追加，末尾拼接 `arr1 + arr2` 返回',
      lead: '令 `arr1 = [nums[0]], arr2 = [nums[1]]`，遍历 $i = 2 \\dots n-1$：若 `arr1.back() > arr2.back()` 则追加进 `arr1`，否则追加进 `arr2`。循环结束拼接两者返回。',
      formula: '\\text{nums}[i] \\to \\begin{cases} \\text{arr1}, & \\text{last}(\\text{arr1}) > \\text{last}(\\text{arr2}) \\\\[4pt] \\text{arr2}, & \\text{otherwise} \\end{cases}',
      formulaCaption: '每个元素入队一次、拼接一次，总时间 $O(n)$，不计输出空间为 $O(1)$。',
      bullets: [
        '单调递增输入会使 `arr1` 始终只有首元素，其余全部进入 `arr2`。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '拼接顺序固定为 `arr1` 在前、`arr2` 在后',
      detail: '返回的是 `arr1 + arr2`，不要把两数组顺序拼反。',
    },
    {
      label: '比较的是两数组当前的「最后一个」元素',
      detail: '每次追加后会立即改变对应数组的队尾值，下一轮必须比较最新尾部而非首元素。',
    },
    {
      label: '元素互不相同保证无平局',
      detail: '两队尾永不相等，写 `>` 即可无歧义分流。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $1$ 开始、包含互不相同整数的数组 $\\text{nums}$。前两次操作分别将 $\\text{nums}[1]$ 追加到 $\\text{arr1}$、$\\text{nums}[2]$ 追加到 $\\text{arr2}$。',
      '此后每次若 $\\text{arr1}$ 的尾元素大于 $\\text{arr2}$ 的尾元素则追加到 $\\text{arr1}$，否则追加到 $\\text{arr2}$。返回连接 $\\text{arr1}$ 和 $\\text{arr2}$ 后的数组。',
    ],
    examples: [
      { input: 'nums = [2, 1, 3]', output: '[2, 3, 1]', explanation: '`arr1=[2], arr2=[1]`；因 $2 > 1$，将 $3$ 追加到 `arr1` 得 `[2, 3]`，拼接 `[2, 3, 1]`。' },
      { input: 'nums = [5, 4, 3, 8]', output: '[5, 3, 4, 8]', explanation: '$5 > 4 \\implies 3$ 进 `arr1`；$3 < 4 \\implies 8$ 进 `arr2`，拼接 `[5, 3, 4, 8]`。' },
    ],
    constraints: ['$3 \\le n \\le 50$', '$1 \\le \\text{nums}[i] \\le 100$', '$\\text{nums}$ 中所有元素互不相同'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '5, 4, 3, 8', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '[2,1,3]', inputs: { nums: '2, 1, 3' }, expectedReturn: '[2, 3, 1]' },
    { id: 'ex2', label: '[5,4,3,8]', inputs: { nums: '5, 4, 3, 8' }, expectedReturn: '[5, 3, 4, 8]' },
    { id: 'inc', label: '[1,2,3,4] (递增)', inputs: { nums: '1, 2, 3, 4' }, expectedReturn: '[1, 2, 3, 4]' },
  ],
  invalidMessage: '请输入 3~10 个互不相同的正整数（1~100，逗号分隔）。',
  codeSpecs: CODE_3069,
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums ?? '', {
      minLen: 3,
      maxLen: 10,
      minVal: 1,
      maxVal: 100,
      distinct: true,
    });
    if (!nums) return [];

    const n = nums.length;
    const owner: (0 | 1 | 2)[] = Array(n).fill(0);
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '归入 arr1', tone: 'sky' },
      { label: '归入 arr2', tone: 'pink' },
      { label: '最终拼接', tone: 'emerald' },
    ];

    const buildSeq = (activeIdx: number): LinearChipItem[] =>
      nums.map((v, idx) => ({
        value: String(v),
        sub: owner[idx] === 1 ? 'arr1' : owner[idx] === 2 ? 'arr2' : `[${idx}]`,
        tone: owner[idx] === 1 ? 'sky' : owner[idx] === 2 ? 'pink' : 'neutral',
        pointer: idx === activeIdx ? 'i' : undefined,
      }));

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `nums = ${formatArray(nums)}`,
          caption: `传入互异数组 $${formatArray(nums)}$，准备按两数组队尾大小竞赛分流。`,
          vars: [{ name: 'n', value: String(n) }],
        },
        {
          equationLabel: '分配规则',
          equationTex: 'last(arr1) > last(arr2) \\implies arr1,\\; \\text{else } arr2',
          sequence: buildSeq(-1),
          cards: [{ label: '元素个数 n', value: String(n) }],
        },
        { legend }
      )
    );

    const arr1 = [nums[0]];
    const arr2 = [nums[1]];
    owner[0] = 1;
    owner[1] = 2;

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: `arr1 = [${nums[0]}], arr2 = [${nums[1]}]`,
          caption: `前两步固定分流：$\\text{arr1} = [${nums[0]}]$，$\\text{arr2} = [${nums[1]}]$。`,
          vars: [
            { name: 'arr1', value: formatArray(arr1), changed: true, tone: 'sky' },
            { name: 'arr2', value: formatArray(arr2), changed: true, tone: 'pink' },
          ],
        },
        {
          equationLabel: '前两步初始化',
          equationTex: `arr1 = [${nums[0]}],\\quad arr2 = [${nums[1]}]`,
          sequence: buildSeq(-1),
          cards: [
            { label: 'arr1 (尾)', value: formatArray(arr1), sub: `tail = ${arr1[arr1.length - 1]}`, tone: 'sky' },
            { label: 'arr2 (尾)', value: formatArray(arr2), sub: `tail = ${arr2[arr2.length - 1]}`, tone: 'pink' },
          ],
        },
        { legend, badges: [{ label: 'tail1', value: String(nums[0]), tone: 'sky' }, { label: 'tail2', value: String(nums[1]), tone: 'pink' }] }
      )
    );

    for (let i = 2; i < n; i++) {
      const t1 = arr1[arr1.length - 1];
      const t2 = arr2[arr2.length - 1];
      const x = nums[i];
      if (t1 > t2) {
        arr1.push(x);
        owner[i] = 1;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `入 arr1 [${i}]`,
              lineKey: 'push1',
              inlay: `${t1} > ${t2} => ${x} -> arr1`,
              caption: `比较两队尾：$${t1} > ${t2}$，将 $\\text{nums}[${i}] = ${x}$ 追加到 $\\text{arr1}$，现为 $${formatArray(arr1)}$。`,
              vars: [
                { name: 'x', value: String(x), tone: 'sky' },
                { name: 'arr1', value: formatArray(arr1), changed: true, tone: 'sky' },
                { name: 'arr2', value: formatArray(arr2), tone: 'pink' },
              ],
            },
            {
              equationLabel: 'tail1 > tail2',
              equationTex: `${t1} > ${t2} \\implies arr1.push(${x})`,
              sequence: buildSeq(i),
              cards: [
                { label: 'arr1', value: formatArray(arr1), sub: `新尾 = ${x}`, tone: 'sky' },
                { label: 'arr2', value: formatArray(arr2), sub: `尾 = ${t2}`, tone: 'pink' },
              ],
            },
            { legend, badges: [{ label: 'tail1', value: String(x), tone: 'sky' }, { label: 'tail2', value: String(t2), tone: 'pink' }] }
          )
        );
      } else {
        arr2.push(x);
        owner[i] = 2;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `入 arr2 [${i}]`,
              lineKey: 'push2',
              inlay: `${t1} < ${t2} => ${x} -> arr2`,
              caption: `比较两队尾：$${t1} < ${t2}$，将 $\\text{nums}[${i}] = ${x}$ 追加到 $\\text{arr2}$，现为 $${formatArray(arr2)}$。`,
              vars: [
                { name: 'x', value: String(x), tone: 'pink' },
                { name: 'arr1', value: formatArray(arr1), tone: 'sky' },
                { name: 'arr2', value: formatArray(arr2), changed: true, tone: 'pink' },
              ],
            },
            {
              equationLabel: 'tail1 < tail2',
              equationTex: `${t1} < ${t2} \\implies arr2.push(${x})`,
              sequence: buildSeq(i),
              cards: [
                { label: 'arr1', value: formatArray(arr1), sub: `尾 = ${t1}`, tone: 'sky' },
                { label: 'arr2', value: formatArray(arr2), sub: `新尾 = ${x}`, tone: 'pink' },
              ],
            },
            { legend, badges: [{ label: 'tail1', value: String(t1), tone: 'sky' }, { label: 'tail2', value: String(x), tone: 'pink' }] }
          )
        );
      }
    }

    const res = [...arr1, ...arr2];
    const retStr = formatArray(res);
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '拼接返回',
          lineKey: 'return',
          inlay: `return ${retStr}`,
          caption: `将 $\\text{arr1} = ${formatArray(arr1)}$ 与 $\\text{arr2} = ${formatArray(arr2)}$ 顺序拼接，返回 $${retStr}$。`,
          vars: [{ name: 'result', value: retStr, changed: true, tone: 'emerald' }],
          returnValue: retStr,
        },
        {
          equationLabel: '拼接结果',
          equationTex: `arr1 + arr2 = ${retStr}`,
          sequence: res.map((v, idx) => ({
            value: String(v),
            sub: idx < arr1.length ? 'arr1' : 'arr2',
            tone: 'emerald',
          })),
          cards: [
            { label: 'arr1', value: formatArray(arr1), tone: 'sky' },
            { label: 'arr2', value: formatArray(arr2), tone: 'pink' },
            { label: '返回结果', value: retStr, tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'len', value: String(res.length), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

export const PART4_SPECS: V2ProblemSpec[] = [SPEC_2914, SPEC_3014, SPEC_3016, SPEC_3069];
