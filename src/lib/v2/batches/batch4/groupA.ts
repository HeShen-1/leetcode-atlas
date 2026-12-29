import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  buildLangSpec,
  fmtArr,
  makeLinearFrame,
  metricCard,
  parseBinaryString,
  parseIntArray,
  parseLowerString,
  seqFromNums,
  seqFromStr,
} from './shared.ts';

// ---------------------------------------------------------------------------
// #3105 最长的严格递增或递减子数组
// ---------------------------------------------------------------------------
const spec3105: V2ProblemSpec = {
  id: 3105,
  archetype: '双计数单调段',
  triggerCue:
    '看到「最长严格递增或严格递减的连续子数组」，优先想到**双滚动计数器一趟扫描**：相邻比较只分增、减、等三种情况，转折点自动复用为新链起点。',
  summary:
    '用 `inc` 与 `dec` 同步记录以当前位置结尾的严格递增、严格递减链长；方向反转时新链从转折点起长为 $2$，相等时双双重置为 $1$。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举起点 $i$ 再向右延伸，为什么有重复比较？',
      lead: '固定起点 $i$ 后向右检查严格单调段需要 $O(n^2)$ 时间；每当在断点处停下，从 $i+1$ 重扫又会把同一对相邻元素重新比较一遍。',
      bullets: [
        '连续子数组的单调性完全由相邻对 $(\\text{nums}[i-1], \\text{nums}[i])$ 决定，前缀更早的元素无法跨断点参与。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '以 $i$ 结尾的两条链只依赖 $i-1$ 的状态',
      lead: '分别定义 $\\text{inc}[i]$、$\\text{dec}[i]$ 为以 $i$ 结尾的最长严格递增、递减子数组长度。若 $\\text{nums}[i] > \\text{nums}[i-1]$，增链延伸 $+1$、减链断为 $1$；小于对称；相等则双双断为 $1$。',
      bullets: [
        '方向反转时（如 `[1, 2, 3, 2]` 的 `3 -> 2`），转折点 `3` 自然并入新减链 `[3, 2]`，由 `dec = 1 + 1 = 2` 自动给出。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '空间压成两个变量，$O(n)$ 一趟维护全局最长',
      lead: '初始化 $\\text{ans} = \\text{inc} = \\text{dec} = 1$，从 $i = 1$ 遍历到 $n - 1$，按相邻大小关系滚动更新 `inc`、`dec` 并刷新 $\\text{ans} = \\max(\\text{ans}, \\text{inc}, \\text{dec})$。',
      formula:
        '\\text{inc} = \\begin{cases}\\text{inc}+1, & a_i > a_{i-1} \\\\ 1, & \\text{otherwise}\\end{cases}, \\qquad \\text{dec} = \\begin{cases}\\text{dec}+1, & a_i < a_{i-1} \\\\ 1, & \\text{otherwise}\\end{cases}',
      formulaCaption: '增链与减链必须并行维护且彼此独立，不能把山峰两侧拼成一段。',
      bullets: [
        '单元素数组循环不执行，直接返回初值 $1$；全等数组每步双重置为 $1$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '严格单调不可含相等',
      detail: '若误用 `>=` 或 `<=`，全等数组 `[3, 3, 3, 3]` 会错误返回 $4$；相等必须将 `inc` 与 `dec` 同时重置为 $1$。',
    },
    {
      label: '转折点复用长度是 $2$',
      detail: '方向反转时旧链尾元素同时是新链首元素（如 `[4, 3, 5]` 中 `3` 同时属 `[4, 3]` 与 `[3, 5]`），新链从 `1` 增到 `2`。',
    },
    {
      label: '初值必须为 $1$ 而非 $0$',
      detail: '题目要求非空子数组，$n = 1$ 时不进入循环，`ans` 若初始化为 $0$ 会给出错误答案。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 `nums`，返回 `nums` 中**严格递增**或**严格递减**的最长非空子数组的长度。',
    ],
    examples: [
      {
        input: 'nums = [1, 4, 3, 3, 2]',
        output: '2',
        explanation: '严格递增子数组最长为 `[1, 4]`（长度 $2$），严格递减最长为 `[4, 3]`、`[3, 2]`（长度 $2$）。',
      },
      {
        input: 'nums = [3, 3, 3, 3]',
        output: '1',
        explanation: '元素全相等，不存在长度 $\\ge 2$ 的严格单调子数组。',
      },
      {
        input: 'nums = [3, 2, 1]',
        output: '3',
        explanation: '整个数组 `[3, 2, 1]` 严格递减，长度为 $3$。',
      },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 50$', '$1 \\le \\text{nums}[i] \\le 50$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '1,4,3,3,2' },
  ],
  presets: [
    { id: 'ex1', label: '例1 [1,4,3,3,2]', inputs: { nums: '1,4,3,3,2' }, expectedReturn: '2' },
    { id: 'ex2', label: '全等 [3,3,3,3]', inputs: { nums: '3,3,3,3' }, expectedReturn: '1' },
    { id: 'ex3', label: '递减 [3,2,1]', inputs: { nums: '3,2,1' }, expectedReturn: '3' },
  ],
  invalidMessage: '请输入 1 到 14 个整数，用逗号分隔，例如 1,4,3,3,2。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func longestMonotonicSubarray(nums []int) int {', 'entry'],
        ['    ans, inc, dec := 1, 1, 1', 'init'],
        ['    for i := 1; i < len(nums); i++ {', 'loop'],
        ['        if nums[i] > nums[i-1] {', 'cmp'],
        ['            inc, dec = inc+1, 1', 'inc'],
        ['        } else if nums[i] < nums[i-1] {', 'cmpDec'],
        ['            inc, dec = 1, dec+1', 'dec'],
        ['        } else {', 'cmpEq'],
        ['            inc, dec = 1, 1', 'eq'],
        ['        }', 'endIf'],
        ['        ans = max(ans, max(inc, dec))', 'update'],
        ['    }', 'endLoop'],
        ['    return ans', 'return'],
        ['}', 'close'],
      ],
      ['init', 'inc', 'dec', 'update', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def longestMonotonicSubarray(self, nums: List[int]) -> int:', 'entry'],
        ['        ans = inc = dec = 1', 'init'],
        ['        for i in range(1, len(nums)):', 'loop'],
        ['            if nums[i] > nums[i - 1]:', 'cmp'],
        ['                inc, dec = inc + 1, 1', 'inc'],
        ['            elif nums[i] < nums[i - 1]:', 'cmpDec'],
        ['                inc, dec = 1, dec + 1', 'dec'],
        ['            else:', 'cmpEq'],
        ['                inc = dec = 1', 'eq'],
        ['            ans = max(ans, inc, dec)', 'update'],
        ['        return ans', 'return'],
      ],
      ['init', 'inc', 'dec', 'update', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int longestMonotonicSubarray(vector<int>& nums) {', 'entry'],
        ['        int ans = 1, inc = 1, dec = 1;', 'init'],
        ['        for (int i = 1; i < (int)nums.size(); i++) {', 'loop'],
        ['            if (nums[i] > nums[i - 1]) {', 'cmp'],
        ['                inc++; dec = 1;', 'inc'],
        ['            } else if (nums[i] < nums[i - 1]) {', 'cmpDec'],
        ['                dec++; inc = 1;', 'dec'],
        ['            } else {', 'cmpEq'],
        ['                inc = dec = 1;', 'eq'],
        ['            }', 'endIf'],
        ['            ans = max({ans, inc, dec});', 'update'],
        ['        }', 'endLoop'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['init', 'inc', 'dec', 'update', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int longestMonotonicSubarray(int[] nums) {', 'entry'],
        ['        int ans = 1, inc = 1, dec = 1;', 'init'],
        ['        for (int i = 1; i < nums.length; i++) {', 'loop'],
        ['            if (nums[i] > nums[i - 1]) {', 'cmp'],
        ['                inc++; dec = 1;', 'inc'],
        ['            } else if (nums[i] < nums[i - 1]) {', 'cmpDec'],
        ['                dec++; inc = 1;', 'dec'],
        ['            } else {', 'cmpEq'],
        ['                inc = 1; dec = 1;', 'eq'],
        ['            }', 'endIf'],
        ['            ans = Math.max(ans, Math.max(inc, dec));', 'update'],
        ['        }', 'endLoop'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['init', 'inc', 'dec', 'update', 'return']
    ),
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 14, minVal: -1000, maxVal: 1000 });
    if (!nums) return [];

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前递增/延长段', tone: 'sky' },
      { label: '断层/重置', tone: 'pink' },
      { label: '当前最优段', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${nums.length}`,
          caption: `传入长度为 $${nums.length}$ 的数组 ${fmtArr(nums)}，寻找最长严格递增或严格递减子数组。`,
          vars: [
            { name: 'nums', value: fmtArr(nums), changed: true },
            { name: 'n', value: String(nums.length) },
          ],
        },
        {
          equationLabel: '函数入口',
          equationTex: `n = ${nums.length}, \\quad \\text{目标: } \\max(\\text{inc}, \\text{dec})`,
          sequence: seqFromNums(nums),
          cards: [metricCard('数组长度 n', String(nums.length), 'sky')],
        },
        { legend, badges: [{ label: 'n', value: String(nums.length), tone: 'neutral' }] }
      )
    );

    let ans = 1;
    let inc = 1;
    let dec = 1;
    let bestL = 0;
    let bestR = 0;

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'ans = inc = dec = 1',
          caption: '单个元素自成长度为 $1$ 的严格单调子数组，初始化 `ans = inc = dec = 1`。',
          vars: [
            { name: 'ans', value: '1', changed: true, tone: 'emerald' },
            { name: 'inc', value: '1', changed: true, tone: 'sky' },
            { name: 'dec', value: '1', changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '初始化计数器',
          equationTex: '\\text{ans} = 1,\\quad \\text{inc} = 1,\\quad \\text{dec} = 1',
          sequence: seqFromNums(nums, (_, idx) => (idx === 0 ? { tone: 'emerald', pointer: '0' } : {})),
          cards: [
            metricCard('inc', '1', 'sky', '当前增链长'),
            metricCard('dec', '1', 'sky', '当前减链长'),
            metricCard('ans', '1', 'emerald', '全局最长'),
          ],
        },
        { legend, badges: [{ label: 'ans', value: '1', tone: 'emerald' }] }
      )
    );

    for (let i = 1; i < nums.length; i++) {
      const prev = nums[i - 1];
      const cur = nums[i];
      let lineKey: string;
      let relation: string;
      let relationTex: string;
      let activeStart: number;
      let activeTone: 'sky' | 'pink' | 'emerald' = 'sky';

      if (cur > prev) {
        inc += 1;
        dec = 1;
        lineKey = 'inc';
        relation = `nums[${i}]=${cur} > nums[${i - 1}]=${prev}，增链延至 ${inc}，减链断为 1`;
        relationTex = `${cur} > ${prev} \\implies \\text{inc} = ${inc},\\ \\text{dec} = 1`;
        activeStart = i - inc + 1;
      } else if (cur < prev) {
        dec += 1;
        inc = 1;
        lineKey = 'dec';
        relation = `nums[${i}]=${cur} < nums[${i - 1}]=${prev}，减链延至 ${dec}，增链断为 1`;
        relationTex = `${cur} < ${prev} \\implies \\text{dec} = ${dec},\\ \\text{inc} = 1`;
        activeStart = i - dec + 1;
      } else {
        inc = 1;
        dec = 1;
        lineKey = 'eq';
        relation = `nums[${i}]=${cur} == nums[${i - 1}]=${prev}，严格性破坏，双链重置为 1`;
        relationTex = `${cur} = ${prev} \\implies \\text{inc} = 1,\\ \\text{dec} = 1`;
        activeStart = i;
        activeTone = 'pink';
      }

      const curBest = Math.max(inc, dec);
      if (curBest > ans) {
        ans = curBest;
        bestL = activeStart;
        bestR = i;
      }

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `i = ${i}`,
            lineKey,
            inlay: `inc=${inc}, dec=${dec}`,
            caption: `比较相邻对 $(${prev}, ${cur})$：${relation}。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'nums[i]', value: String(cur) },
              { name: 'inc', value: String(inc), changed: true, tone: inc > 1 ? 'sky' : 'neutral' },
              { name: 'dec', value: String(dec), changed: true, tone: dec > 1 ? 'sky' : 'neutral' },
              { name: 'ans', value: String(ans), tone: 'emerald' },
            ],
          },
          {
            equationLabel: `相邻转移 i = ${i}`,
            equationTex: relationTex,
            sequence: seqFromNums(nums, (_, idx) => {
              if (idx === i) return { tone: activeTone, pointer: 'i' };
              if (idx >= activeStart && idx < i) return { tone: activeTone };
              return {};
            }),
            cards: [
              metricCard('inc', String(inc), inc > 1 ? 'sky' : 'neutral', '递增链长'),
              metricCard('dec', String(dec), dec > 1 ? 'sky' : 'neutral', '递减链长'),
              metricCard('ans', String(ans), 'emerald', `最优 [${bestL}..${bestR}]`),
            ],
          },
          {
            legend,
            badges: [
              { label: 'inc', value: String(inc), tone: 'sky' },
              { label: 'dec', value: String(dec), tone: 'sky' },
              { label: 'ans', value: String(ans), tone: 'emerald' },
            ],
          }
        )
      );

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `更新 i = ${i}`,
            lineKey: 'update',
            inlay: `ans = ${ans}`,
            caption: `用 $\\max(\\text{inc}, \\text{dec}) = ${curBest}$ 刷新全局答案，$\\text{ans} = ${ans}$。`,
            vars: [
              { name: 'i', value: String(i) },
              { name: 'inc', value: String(inc) },
              { name: 'dec', value: String(dec) },
              { name: 'ans', value: String(ans), changed: curBest === ans, tone: 'emerald' },
            ],
          },
          {
            equationLabel: '刷新全局最优',
            equationTex: `\\text{ans} = \\max(${ans}, ${inc}, ${dec}) = ${ans}`,
            sequence: seqFromNums(nums, (_, idx) => {
              if (idx >= bestL && idx <= bestR) {
                return { tone: 'emerald', pointer: idx === i ? 'i' : undefined };
              }
              return idx === i ? { tone: 'sky', pointer: 'i' } : {};
            }),
            cards: [
              metricCard('inc', String(inc), 'neutral'),
              metricCard('dec', String(dec), 'neutral'),
              metricCard('ans', String(ans), 'emerald', `区间 [${bestL}..${bestR}]`),
            ],
          },
          { legend, badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }] }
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
          caption: `扫描结束，最长严格单调子数组长度为 $${ans}$（如区间 $[${bestL}, ${bestR}]$）。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '返回答案',
          equationTex: `\\text{return } ${ans}`,
          sequence: seqFromNums(nums, (_, idx) =>
            idx >= bestL && idx <= bestR ? { tone: 'emerald' } : {}
          ),
          cards: [
            metricCard('最终答案', String(ans), 'emerald', `代表区间 [${bestL}..${bestR}]`),
            metricCard('扫描步数', String(nums.length), 'neutral'),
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
// #3302 字典序最小的合法序列
// ---------------------------------------------------------------------------
const spec3302: V2ProblemSpec = {
  id: 3302,
  archetype: '后缀预处理贪心',
  triggerCue:
    '看到「子序列下标数组字典序最小 + 允许至多改 $1$ 个字符」，优先想到**从右向左预处理后缀匹配起点 `suf`，再从左向右贪心尽早选下标**。',
  summary:
    '先反向双指针求出 `suf[i]`（不修改时 `word1[i..]` 能覆盖的最长 `word2` 后缀起点），再正向贪心：字符相等免费选，否则若尚未修改且 `suf[i+1] <= j+1` 则立即花掉修改选中 `i`。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举把哪一位改掉再贪心匹配，为什么超时？',
      lead: '若枚举修改 `word2` 中的位置 $k$（共 $m$ 种），每次再扫一遍 `word1` 找最早下标序列，总耗时 $O(nm)$，在 $n, m \\le 3 \\times 10^5$ 下必然超时。',
      bullets: [
        '关键难点在于：扫描到 `word1[i] != word2[j]` 时，如果在这里花掉唯一一次修改机会，后面剩下的串还能否无修改补齐？',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '用后缀数组 `suf[i]` $O(1)$ 回答「后续能否无修改补齐」',
      lead: '定义 `suf[i]` 为从 `word1[i..n-1]` 中不修改任何字符能匹配到的 `word2` 最长后缀的起始下标（哨兵 `suf[n] = m`）。则 `word1[i+1..]` 能补齐 `word2[j+1..]` 当且仅当 `suf[i+1] <= j + 1`。',
      bullets: [
        '从右向左用双指针一次扫描即可填出全部 `suf[i]`，耗时 $O(n)$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '字典序最小 $\\iff$ 每一步优先选最小可行下标',
      lead: '从左向右扫 `word1`，若 `word1[i] == word2[j]` 则免费选中（不消耗修改永远不劣）；若不等且 `!changed && suf[i+1] <= j + 1`，立刻在这里花掉修改并选中 `i`。凑满 $m$ 个即返回。',
      formula:
        '\\text{选 } i \\iff \\text{word1}[i] = \\text{word2}[j] \\;\\lor\\; \\bigl(\\neg\\text{changed} \\land \\text{suf}[i+1] \\le j+1\\bigr)',
      formulaCaption: '免费匹配既拿下最小下标又保住修改预算，贪心选择严格最优。',
      bullets: [
        '两趟线性扫描合计 $O(n)$ 时间、$O(n)$ 空间；扫描结束若 $j < m$ 返回空数组 `[]`。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '字典序看的是下标而非字符',
      detail: '题目要求下标序列字典序最小，因此遇到能改且能补齐的最早下标 `i` 必须立刻出手，不能等后面免费匹配。',
    },
    {
      label: '必须检查 `suf[i + 1]` 而非 `suf[i]`',
      detail: '下标 `i` 已被用于匹配 `word2[j]`，后续匹配必须严格从 `i + 1` 开始，因此哨兵数组长度需为 $n + 1$ 且 `suf[n] = m`。',
    },
    {
      label: '免费匹配优先于花掉修改',
      detail: '当 `word1[i] == word2[j]` 时切勿把 `changed` 置为 `true`，只有字符不相等时才消耗修改机会。',
    },
  ],
  statement: {
    description: [
      '给你两个字符串 `word1` 和 `word2`。若修改至多一个字符可使两串相等，则称它们**几乎相等**。',
      '请返回长度为 `word2.length`、字典序最小的严格升序下标序列 `seq`，使得由 `word1[seq[k]]` 拼成的字符串与 `word2` 几乎相等；若不存在返回空数组 `[]`。',
    ],
    examples: [
      {
        input: 'word1 = "vbcca", word2 = "abc"',
        output: '[0, 1, 2]',
        explanation: '将 `word1[0]` 的 `v` 改为 `a`，再免费匹配 `word1[1]=b` 与 `word1[2]=c`。',
      },
      {
        input: 'word1 = "bacdc", word2 = "abc"',
        output: '[1, 2, 4]',
        explanation: '免费匹配 `word1[1]=a`，改 `word1[2]=c` 为 `b`，免费匹配 `word1[4]=c`。',
      },
      {
        input: 'word1 = "aaaaaa", word2 = "aaabc"',
        output: '[]',
        explanation: '至少需要修改 $2$ 处，无法构造合法序列。',
      },
    ],
    constraints: [
      '$1 \\le \\text{word2.length} < \\text{word1.length} \\le 3 \\times 10^5$',
      '`word1` 和 `word2` 只包含小写英文字母',
    ],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'word1', label: 'word1 =', widthClass: 'w-32', placeholder: 'vbcca' },
    { key: 'word2', label: 'word2 =', widthClass: 'w-28', placeholder: 'abc' },
  ],
  presets: [
    {
      id: 'ex1',
      label: '例1 vbcca / abc',
      inputs: { word1: 'vbcca', word2: 'abc' },
      expectedReturn: '[0, 1, 2]',
    },
    {
      id: 'ex2',
      label: '例2 bacdc / abc',
      inputs: { word1: 'bacdc', word2: 'abc' },
      expectedReturn: '[1, 2, 4]',
    },
    {
      id: 'ex3',
      label: '无解 aaaaaa / aaabc',
      inputs: { word1: 'aaaaaa', word2: 'aaabc' },
      expectedReturn: '[]',
    },
  ],
  invalidMessage: '请输入两个小写字母串（长度 1..14 且 word2 长度 < word1 长度）。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func validSequence(word1 string, word2 string) []int {', 'entry'],
        ['    n, m := len(word1), len(word2)', 'init'],
        ['    suf := make([]int, n+1)', 'allocSuf'],
        ['    suf[n] = m', 'sufSentinel'],
        ['    for i, j := n-1, m-1; i >= 0; i-- {', 'sufLoop'],
        ['        if j >= 0 && word1[i] == word2[j] { j-- }', 'sufMatch'],
        ['        suf[i] = j + 1', 'sufSet'],
        ['    }', 'endSuf'],
        ['    ans := make([]int, m)', 'initAns'],
        ['    changed, j := false, 0', 'initGreedy'],
        ['    for i := 0; i < n; i++ {', 'greedyLoop'],
        ['        if word1[i] == word2[j] || (!changed && suf[i+1] <= j+1) {', 'greedyCheck'],
        ['            if word1[i] != word2[j] { changed = true }', 'useChange'],
        ['            ans[j] = i; j++', 'pick'],
        ['            if j == m { return ans }', 'retOk'],
        ['        }', 'endIf'],
        ['    }', 'endGreedy'],
        ['    return []int{}', 'retEmpty'],
        ['}', 'close'],
      ],
      ['sufSet', 'greedyCheck', 'pick', 'retOk', 'retEmpty']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def validSequence(self, word1: str, word2: str) -> List[int]:', 'entry'],
        ['        n, m = len(word1), len(word2)', 'init'],
        ['        suf = [0] * (n + 1)', 'allocSuf'],
        ['        suf[n] = m', 'sufSentinel'],
        ['        j = m - 1', 'sufLoop'],
        ['        for i in range(n - 1, -1, -1):', 'sufIter'],
        ['            if j >= 0 and word1[i] == word2[j]: j -= 1', 'sufMatch'],
        ['            suf[i] = j + 1', 'sufSet'],
        ['        ans, changed, j = [0] * m, False, 0', 'initGreedy'],
        ['        for i in range(n):', 'greedyLoop'],
        ['            if word1[i] == word2[j] or (not changed and suf[i + 1] <= j + 1):', 'greedyCheck'],
        ['                if word1[i] != word2[j]: changed = True', 'useChange'],
        ['                ans[j] = i; j += 1', 'pick'],
        ['                if j == m: return ans', 'retOk'],
        ['        return []', 'retEmpty'],
      ],
      ['sufSet', 'greedyCheck', 'pick', 'retOk', 'retEmpty']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    vector<int> validSequence(string word1, string word2) {', 'entry'],
        ['        int n = word1.size(), m = word2.size();', 'init'],
        ['        vector<int> suf(n + 1, m);', 'sufSentinel'],
        ['        for (int i = n - 1, j = m - 1; i >= 0; i--) {', 'sufLoop'],
        ['            if (j >= 0 && word1[i] == word2[j]) j--;', 'sufMatch'],
        ['            suf[i] = j + 1;', 'sufSet'],
        ['        }', 'endSuf'],
        ['        vector<int> ans(m); bool changed = false;', 'initGreedy'],
        ['        for (int i = 0, j = 0; i < n; i++) {', 'greedyLoop'],
        ['            if (word1[i] == word2[j] || (!changed && suf[i + 1] <= j + 1)) {', 'greedyCheck'],
        ['                if (word1[i] != word2[j]) changed = true;', 'useChange'],
        ['                ans[j++] = i;', 'pick'],
        ['                if (j == m) return ans;', 'retOk'],
        ['            }', 'endIf'],
        ['        }', 'endGreedy'],
        ['        return {};', 'retEmpty'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['sufSet', 'greedyCheck', 'pick', 'retOk', 'retEmpty']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int[] validSequence(String word1, String word2) {', 'entry'],
        ['        int n = word1.length(), m = word2.length();', 'init'],
        ['        int[] suf = new int[n + 1]; suf[n] = m;', 'sufSentinel'],
        ['        for (int i = n - 1, j = m - 1; i >= 0; i--) {', 'sufLoop'],
        ['            if (j >= 0 && word1.charAt(i) == word2.charAt(j)) j--;', 'sufMatch'],
        ['            suf[i] = j + 1;', 'sufSet'],
        ['        }', 'endSuf'],
        ['        int[] ans = new int[m]; boolean changed = false;', 'initGreedy'],
        ['        for (int i = 0, j = 0; i < n; i++) {', 'greedyLoop'],
        ['            if (word1.charAt(i) == word2.charAt(j) || (!changed && suf[i + 1] <= j + 1)) {', 'greedyCheck'],
        ['                if (word1.charAt(i) != word2.charAt(j)) changed = true;', 'useChange'],
        ['                ans[j++] = i;', 'pick'],
        ['                if (j == m) return ans;', 'retOk'],
        ['            }', 'endIf'],
        ['        }', 'endGreedy'],
        ['        return new int[0];', 'retEmpty'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['sufSet', 'greedyCheck', 'pick', 'retOk', 'retEmpty']
    ),
  ],
  generateTrace(inputs) {
    const word1 = parseLowerString(inputs.word1, { minLen: 2, maxLen: 14 });
    const word2 = parseLowerString(inputs.word2, { minLen: 1, maxLen: 13 });
    if (!word1 || !word2 || word2.length >= word1.length) return [];

    const n = word1.length;
    const m = word2.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前扫描 / 免费选中', tone: 'sky' },
      { label: '消耗 1 次修改选中', tone: 'pink' },
      { label: '已定案序列', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n=${n}, m=${m}`,
          caption: `传入 \`word1 = "${word1}"\` 与 \`word2 = "${word2}"\`，求字典序最小的合法下标序列（允许至多改 $1$ 处）。`,
          vars: [
            { name: 'word1', value: `"${word1}"`, changed: true },
            { name: 'word2', value: `"${word2}"`, changed: true },
          ],
        },
        {
          equationLabel: '函数入口',
          equationTex: `n = ${n},\\ m = ${m},\\ \\text{目标串 } \\text{"${word2}"}`,
          sequence: seqFromStr(word1),
          cards: [
            metricCard('word1', word1, 'sky'),
            metricCard('word2', word2, 'emerald'),
          ],
        },
        { legend, badges: [{ label: 'm', value: String(m), tone: 'neutral' }] }
      )
    );

    // Phase 1: suf
    const suf = new Array<number>(n + 1).fill(m);
    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化 suf',
          lineKey: 'sufSentinel',
          inlay: `suf[${n}] = ${m}`,
          caption: `分配长度为 $${n + 1}$ 的 \`suf\` 数组并置哨兵 \`suf[${n}] = ${m}\`，准备从右向左计算后缀匹配起点。`,
          vars: [
            { name: 'n', value: String(n) },
            { name: 'm', value: String(m) },
            { name: `suf[${n}]`, value: String(m), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '阶段一：反向预处理 suf',
          equationTex: `\\text{suf}[${n}] = ${m}`,
          sequence: seqFromStr(word1, (_, idx) => ({ sub: `[${idx}] ?` })),
          cards: [metricCard('哨兵 suf[n]', String(m), 'sky')],
        },
        { legend, badges: [{ label: '阶段', value: '预处理 suf', tone: 'sky' }] }
      )
    );

    let j = m - 1;
    for (let i = n - 1; i >= 0; i--) {
      const matched = j >= 0 && word1[i] === word2[j];
      if (matched) j--;
      suf[i] = j + 1;
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '完成 suf',
          lineKey: 'sufSet',
          inlay: `suf = ${fmtArr(suf)}`,
          caption: `从右向左扫描完毕，得到 $\\text{suf} = ${fmtArr(suf)}$：\`suf[i]\` 表示从 \`word1[i..]\` 可无修改覆盖 \`word2[suf[i]..]\`。`,
          vars: [{ name: 'suf', value: fmtArr(suf), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: 'suf 预处理完成',
          equationTex: `\\text{suf} = ${fmtArr(suf)}`,
          sequence: seqFromStr(word1, (_, idx) => ({
            sub: `suf=${suf[idx]}`,
            tone: suf[idx] < m ? 'sky' : 'neutral',
          })),
          cards: [
            metricCard('suf[0..n]', fmtArr(suf), 'sky'),
            metricCard('目标 word2', word2, 'neutral'),
          ],
        },
        { legend, badges: [{ label: '阶段', value: '贪心选下标', tone: 'sky' }] }
      )
    );

    // Phase 2: greedy
    const picked: number[] = [];
    let changedIdx = -1;
    let changed = false;
    j = 0;

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE2',
          stageLabel: '贪心初始化',
          lineKey: 'initGreedy',
          inlay: 'changed=false, j=0',
          caption: '进入正向贪心阶段：`changed = false`、`j = 0`，优先取最早合法下标。',
          vars: [
            { name: 'changed', value: 'false', changed: true },
            { name: 'j', value: '0', changed: true },
            { name: 'ans', value: '[]' },
          ],
        },
        {
          equationLabel: '阶段二：正向贪心',
          equationTex: `\\text{待匹配 } \\text{word2}[0] = \\text{'${word2[0]}'}`,
          sequence: seqFromStr(word1, (_, idx) => ({ sub: `suf=${suf[idx]}` })),
          cards: [
            metricCard('待匹配 j', `0 ('${word2[0]}')`, 'sky'),
            metricCard('已修改', 'false', 'neutral'),
            metricCard('已选下标', '[]', 'emerald'),
          ],
        },
        { legend, badges: [{ label: 'j', value: `0/${m}`, tone: 'sky' }] }
      )
    );

    for (let i = 0; i < n; i++) {
      const equal = word1[i] === word2[j];
      const canModify = !equal && !changed && suf[i + 1] <= j + 1;
      if (equal || canModify) {
        if (!equal) {
          changed = true;
          changedIdx = i;
        }
        picked.push(i);
        const matchedTarget = word2[j];
        j++;

        const pickedSet = new Set(picked);
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `i = ${i}`,
              lineKey: equal ? 'pick' : 'useChange',
              inlay: equal
                ? `免费选 ${i} ('${word1[i]}')`
                : `改 '${word1[i]}'->'${matchedTarget}', suf[${i + 1}]=${suf[i + 1]}<=${j}`,
              caption: equal
                ? `\`word1[${i}] = '${word1[i]}'\` 与 \`word2[${j - 1}]\` 免费匹配，直接选中下标 $${i}$。`
                : `\`word1[${i}] = '${word1[i]}'\` 不等，但未修改且 $\\text{suf}[${i + 1}] = ${suf[i + 1]} \\le ${j}$，花掉修改机会将其视作 \`'${matchedTarget}'\` 并选中 $${i}$。`,
              vars: [
                { name: 'i', value: String(i), changed: true },
                { name: 'j', value: String(j), changed: true },
                { name: 'changed', value: String(changed), changed: !equal, tone: changed ? 'pink' : 'neutral' },
                { name: 'ans', value: fmtArr(picked), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: equal ? '免费匹配' : '消耗唯一修改',
              equationTex: equal
                ? `\\text{word1}[${i}] = \\text{'${word1[i]}'} = \\text{word2}[${j - 1}] \\implies \\text{pick } ${i}`
                : `\\text{suf}[${i + 1}] = ${suf[i + 1]} \\le ${j} \\implies \\text{改 } ${i} \\text{ 为 '${matchedTarget}'}`,
              sequence: seqFromStr(word1, (_, idx) => {
                if (idx === changedIdx) return { sub: `suf=${suf[idx]}`, tone: 'pink', pointer: idx === i ? 'i' : '改' };
                if (pickedSet.has(idx)) return { sub: `suf=${suf[idx]}`, tone: 'emerald', pointer: idx === i ? 'i' : undefined };
                return { sub: `suf=${suf[idx]}` };
              }),
              cards: [
                metricCard('已选序列', fmtArr(picked), 'emerald'),
                metricCard('已修改', String(changed), changed ? 'pink' : 'neutral'),
                metricCard('进度 j', `${j} / ${m}`, 'sky'),
              ],
            },
            {
              legend,
              badges: [
                { label: 'j', value: `${j}/${m}`, tone: 'sky' },
                { label: 'changed', value: String(changed), tone: changed ? 'pink' : 'neutral' },
              ],
            }
          )
        );

        if (j === m) {
          frames.push(
            makeLinearFrame(
              {
                stage: 'RETURN',
                stageLabel: '返回',
                lineKey: 'retOk',
                inlay: `return ${fmtArr(picked)}`,
                caption: `已凑齐全部 $${m}$ 个下标，立即返回字典序最小的合法序列 ${fmtArr(picked)}。`,
                vars: [{ name: 'ans', value: fmtArr(picked), changed: true, tone: 'emerald' }],
                returnValue: fmtArr(picked),
              },
              {
                equationLabel: '返回答案',
                equationTex: `\\text{return } ${fmtArr(picked)}`,
                sequence: seqFromStr(word1, (_, idx) => {
                  if (idx === changedIdx) return { sub: `改->${word2[picked.indexOf(idx)]}`, tone: 'pink', pointer: '改' };
                  if (pickedSet.has(idx)) return { sub: `[${idx}]`, tone: 'emerald' };
                  return { sub: `[${idx}]` };
                }),
                cards: [
                  metricCard('最终序列', fmtArr(picked), 'emerald'),
                  metricCard('使用修改', changed ? `下标 ${changedIdx}` : '0 次', changed ? 'pink' : 'emerald'),
                ],
                isReturn: true,
              },
              { legend, badges: [{ label: 'return', value: fmtArr(picked), tone: 'emerald' }] }
            )
          );
          return frames;
        }
      } else {
        const pickedSet = new Set(picked);
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `跳过 i = ${i}`,
              lineKey: 'greedyCheck',
              inlay: `跳过 '${word1[i]}' (suf[${i + 1}]=${suf[i + 1]})`,
              caption: changed
                ? `\`word1[${i}] = '${word1[i]}'\` 与 \`'${word2[j]}'\` 不等且修改已用完，跳过下标 $${i}$。`
                : `\`word1[${i}] = '${word1[i]}'\` 不等且 $\\text{suf}[${i + 1}] = ${suf[i + 1]} > ${j + 1}$，改此处后续无法补齐，跳过。`,
              vars: [
                { name: 'i', value: String(i), changed: true },
                { name: 'j', value: String(j) },
                { name: 'changed', value: String(changed) },
                { name: `suf[${i + 1}]`, value: String(suf[i + 1]), tone: 'pink' },
              ],
            },
            {
              equationLabel: '跳过不可行下标',
              equationTex: changed
                ? `\\text{changed} = \\text{true},\\ \\text{'${word1[i]}'} \\ne \\text{'${word2[j]}'} \\implies \\text{skip}`
                : `\\text{suf}[${i + 1}] = ${suf[i + 1]} > ${j + 1} \\implies \\text{skip}`,
              sequence: seqFromStr(word1, (_, idx) => {
                if (idx === i) return { sub: `suf=${suf[idx]}`, tone: 'pink', pointer: 'i' };
                if (pickedSet.has(idx)) return { sub: `suf=${suf[idx]}`, tone: 'emerald' };
                return { sub: `suf=${suf[idx]}` };
              }),
              cards: [
                metricCard('已选序列', fmtArr(picked), 'neutral'),
                metricCard(`suf[${i + 1}]`, String(suf[i + 1]), 'pink', `需 <= ${j + 1}`),
                metricCard('进度 j', `${j} / ${m}`, 'sky'),
              ],
            },
            { legend, badges: [{ label: 'j', value: `${j}/${m}`, tone: 'sky' }] }
          )
        );
      }
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'retEmpty',
          inlay: 'return []',
          caption: `扫描完 \`word1\` 仅匹配了 $${j}/${m}$ 个字符，不存在合法序列，返回 \`[]\`。`,
          vars: [{ name: 'ans', value: '[]', changed: true, tone: 'pink' }],
          returnValue: '[]',
        },
        {
          equationLabel: '无合法解',
          equationTex: `j = ${j} < ${m} \\implies \\text{return } []`,
          sequence: seqFromStr(word1, (_, idx) => ({ sub: `suf=${suf[idx]}`, tone: 'neutral' })),
          cards: [
            metricCard('最终结果', '[]', 'pink', '无合法下标序列'),
            metricCard('已匹配', `${j} / ${m}`, 'neutral'),
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: '[]', tone: 'pink' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3303 第一个几乎相等子字符串的下标
// ---------------------------------------------------------------------------
function computeZ(t: string): number[] {
  const n = t.length;
  const z = new Array<number>(n).fill(0);
  let l = 0;
  let r = 0;
  for (let i = 1; i < n; i++) {
    if (i <= r) z[i] = Math.min(z[i - l], r - i + 1);
    while (i + z[i] < n && t[z[i]] === t[i + z[i]]) {
      l = i;
      r = i + z[i];
      z[i]++;
    }
  }
  return z;
}

const spec3303: V2ProblemSpec = {
  id: 3303,
  archetype: 'Z 函数夹逼',
  triggerCue:
    '看到「连续子串与模式串至多 $1$ 处不同、求最小起点下标」，优先想到**两次 Z 函数求前后缀最长公共匹配，再用 `pre[i] + suf[i+m-1] >= m - 1` 夹逼唯一空位**。',
  summary:
    '分别对 `pattern + s` 与反转串 `rev(pattern) + rev(s)` 跑 Z 函数得到每个起点的前缀 LCP 和后缀 LCS，从左到右找首个满足两者之和 $\\ge m - 1$ 的起点。',
  timeTex: 'O(n + m)',
  spaceTex: 'O(n + m)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举每个窗口起点 $i$ 逐位计数失配，为什么超时？',
      lead: '对每个起点 $i \\in [0, n - m]$ 逐字符比对 `s[i..i+m-1]` 与 `pattern`，最坏复杂度 $O(nm)$；当 $n, m \\le 10^5$ 时达到 $10^{10}$ 级别必然超时。',
      bullets: [
        '相邻起点之间的字符比对信息完全丢弃，没有利用模式串自身的重复结构。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '至多 $1$ 处失配 $\\iff$ 前缀匹配与后缀匹配之和 $\\ge m - 1$',
      lead: '长为 $m$ 的窗口若与 `pattern` 至多差 $1$ 个字符，则从左端连续相同的长度 `pre[i]` 与从右端连续相同的长度 `suf[i+m-1]` 合起来至少覆盖 $m - 1$ 个位置，至多空出 $1$ 格用于修改。',
      bullets: [
        '只要能 $O(n+m)$ 一次性求出全部起点的 `pre[i]` 与全部终点的 `suf[j]`，每个窗口只需 $O(1)$ 判定。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '正反两次 Z 函数，把前缀 LCP 与后缀 LCS 全部线性算出',
      lead: '对 `pattern + s` 求 Z 函数，截取后缀即得 `pre[i]`；把两串反转后对 `rev(pattern) + rev(s)` 求 Z 函数再反序，即得 `suf[j]`。顺序扫 $i = 0 \\dots n - m$ 返回首个满足夹逼条件的下标。',
      formula:
        '\\text{pre}[i] + \\text{suf}[i + m - 1] \\ge m - 1',
      formulaCaption: '左侧连续匹配与右侧连续匹配把唯一失配位夹在中间；若完全相等则和 $\\ge m$，同样成立。',
      bullets: [
        '整体两次 Z 函数加一次扫描，时间与空间复杂度均为 $O(n + m)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '反转后的 `suf` 下标对齐',
      detail: '`zFunc(rev(pattern) + rev(s))` 整体反转后，`suf[i + m - 1]` 才对应窗口右端点 `s[i + m - 1]`；若漏反或偏移错 $m$ 会全盘错位。',
    },
    {
      label: '完全匹配时两段可能重叠',
      detail: '当子串与 `pattern` 完全相等时 `pre[i] + suf[i + m - 1] >= m`，条件仍应写 `>= m - 1` 而非 `== m - 1`。',
    },
    {
      label: '模式串长度为 $1$ 的边界',
      detail: '当 $m = 1$ 时 $m - 1 = 0$，任意起点都至多改 $1$ 字符即可匹配，下标 $0$ 必然立刻返回。',
    },
  ],
  statement: {
    description: [
      '给你两个字符串 `s` 和 `pattern`。若修改至多一个字符可使两串相等，则称它们**几乎相等**。',
      '请返回 `s` 中与 `pattern` 几乎相等的**下标最小**连续子字符串的起始下标；若不存在返回 `-1`。',
    ],
    examples: [
      {
        input: 's = "abcdefg", pattern = "bcdffg"',
        output: '1',
        explanation: '子串 `s[1..6] = "bcdefg"` 仅将 `e` 改为 `f` 即可得到 `"bcdffg"`。',
      },
      {
        input: 's = "ababbababa", pattern = "bacaba"',
        output: '4',
        explanation: '子串 `s[4..9] = "bababa"` 将 `s[6]` 改为 `c` 即得 `"bacaba"`。',
      },
      {
        input: 's = "abcd", pattern = "dba"',
        output: '-1',
        explanation: '任意长度为 $3$ 的子串都至少有 $2$ 处不同。',
      },
    ],
    constraints: [
      '$1 \\le \\text{pattern.length} < \\text{s.length} \\le 10^5$',
      '`s` 和 `pattern` 只包含小写英文字母',
    ],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: 'abcdefg' },
    { key: 'pattern', label: 'pattern =', widthClass: 'w-28', placeholder: 'bcdffg' },
  ],
  presets: [
    {
      id: 'ex1',
      label: '例1 abcdefg / bcdffg',
      inputs: { s: 'abcdefg', pattern: 'bcdffg' },
      expectedReturn: '1',
    },
    {
      id: 'ex2',
      label: '例2 ababbababa / bacaba',
      inputs: { s: 'ababbababa', pattern: 'bacaba' },
      expectedReturn: '4',
    },
    {
      id: 'ex3',
      label: '无解 abcd / dba',
      inputs: { s: 'abcd', pattern: 'dba' },
      expectedReturn: '-1',
    },
  ],
  invalidMessage: '请输入小写字母串 s（长度 2..14）和 pattern（1 <= len(pattern) < len(s)）。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func minStartingIndex(s string, pattern string) int {', 'entry'],
        ['    n, m := len(s), len(pattern)', 'init'],
        ['    pre := zFunc(pattern + s)[m:]', 'preZ'],
        ['    suf := reverseInt(zFunc(revStr(pattern) + revStr(s))[m:])', 'sufZ'],
        ['    for i := 0; i <= n-m; i++ {', 'loop'],
        ['        if pre[i]+suf[i+m-1] >= m-1 {', 'check'],
        ['            return i', 'retFound'],
        ['        }', 'endIf'],
        ['    }', 'endLoop'],
        ['    return -1', 'retNone'],
        ['}', 'close'],
      ],
      ['preZ', 'sufZ', 'check', 'retFound', 'retNone']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def minStartingIndex(self, s: str, pattern: str) -> int:', 'entry'],
        ['        n, m = len(s), len(pattern)', 'init'],
        ['        pre = z_func(pattern + s)[m:]', 'preZ'],
        ['        suf = z_func(pattern[::-1] + s[::-1])[m:][::-1]', 'sufZ'],
        ['        for i in range(n - m + 1):', 'loop'],
        ['            if pre[i] + suf[i + m - 1] >= m - 1:', 'check'],
        ['                return i', 'retFound'],
        ['        return -1', 'retNone'],
      ],
      ['preZ', 'sufZ', 'check', 'retFound', 'retNone']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int minStartingIndex(string s, string pattern) {', 'entry'],
        ['        int n = s.size(), m = pattern.size();', 'init'],
        ['        auto preZ = getZ(pattern + s);', 'preZ'],
        ['        auto sufZ = getZ(rev(pattern) + rev(s)); reverse(sufZ.begin(), sufZ.end());', 'sufZ'],
        ['        for (int i = 0; i <= n - m; i++) {', 'loop'],
        ['            if (preZ[i + m] + sufZ[i + m - 1] >= m - 1)', 'check'],
        ['                return i;', 'retFound'],
        ['        }', 'endLoop'],
        ['        return -1;', 'retNone'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['preZ', 'sufZ', 'check', 'retFound', 'retNone']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int minStartingIndex(String s, String pattern) {', 'entry'],
        ['        int n = s.length(), m = pattern.length();', 'init'],
        ['        int[] pre = zFunc(pattern + s);', 'preZ'],
        ['        int[] suf = reverseArr(zFunc(rev(pattern) + rev(s)));', 'sufZ'],
        ['        for (int i = 0; i <= n - m; i++) {', 'loop'],
        ['            if (pre[i + m] + suf[i + m - 1] >= m - 1)', 'check'],
        ['                return i;', 'retFound'],
        ['        }', 'endLoop'],
        ['        return -1;', 'retNone'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['preZ', 'sufZ', 'check', 'retFound', 'retNone']
    ),
  ],
  generateTrace(inputs) {
    const s = parseLowerString(inputs.s, { minLen: 2, maxLen: 14 });
    const pattern = parseLowerString(inputs.pattern, { minLen: 1, maxLen: 13 });
    if (!s || !pattern || pattern.length >= s.length) return [];

    const n = s.length;
    const m = pattern.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前检查窗口 / 前后缀匹配', tone: 'sky' },
      { label: '唯一允许修改位 / 失配', tone: 'pink' },
      { label: '命中几乎相等窗口', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n=${n}, m=${m}`,
          caption: `传入文本 \`s = "${s}"\` 与模式 \`pattern = "${pattern}"\`，找首个至多 $1$ 处不同的长度为 $${m}$ 的子串起点。`,
          vars: [
            { name: 's', value: `"${s}"`, changed: true },
            { name: 'pattern', value: `"${pattern}"`, changed: true },
          ],
        },
        {
          equationLabel: '函数入口',
          equationTex: `n = ${n},\\ m = ${m},\\ \\text{需 } \\text{pre}[i] + \\text{suf}[i + ${m - 1}] \\ge ${m - 1}`,
          sequence: seqFromStr(s),
          cards: [
            metricCard('s', s, 'sky'),
            metricCard('pattern', pattern, 'emerald'),
          ],
        },
        { legend, badges: [{ label: 'm-1', value: String(m - 1), tone: 'neutral' }] }
      )
    );

    const pre = computeZ(pattern + s).slice(m);
    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '前缀 Z 函数',
          lineKey: 'preZ',
          inlay: `pre = ${fmtArr(pre)}`,
          caption: `对 \`pattern + s\` 计算 Z 函数并截取后段，得到每个起点的最长前缀匹配 $\\text{pre} = ${fmtArr(pre)}$。`,
          vars: [{ name: 'pre', value: fmtArr(pre), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '计算前缀 LCP (pre)',
          equationTex: `\\text{pre} = Z(\\text{pattern} + s)[${m}:] = ${fmtArr(pre)}`,
          sequence: seqFromStr(s, (_, idx) => ({
            sub: `pre=${pre[idx]}`,
            tone: pre[idx] > 0 ? 'sky' : 'neutral',
          })),
          cards: [metricCard('pre[i]', fmtArr(pre), 'sky', '从 i 向右匹配长度')],
        },
        { legend, badges: [{ label: '阶段', value: 'pre 完成', tone: 'sky' }] }
      )
    );

    const revP = Array.from(pattern).reverse().join('');
    const revS = Array.from(s).reverse().join('');
    const suf = computeZ(revP + revS).slice(m).reverse();

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE2',
          stageLabel: '后缀 Z 函数',
          lineKey: 'sufZ',
          inlay: `suf = ${fmtArr(suf)}`,
          caption: `对反转串 \`rev(pattern) + rev(s)\` 计算 Z 函数并倒序对齐，得到以各位置结尾的后缀匹配 $\\text{suf} = ${fmtArr(suf)}$。`,
          vars: [
            { name: 'pre', value: fmtArr(pre) },
            { name: 'suf', value: fmtArr(suf), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '计算后缀 LCS (suf)',
          equationTex: `\\text{suf} = ${fmtArr(suf)}`,
          sequence: seqFromStr(s, (_, idx) => ({
            sub: `${pre[idx]}/${suf[idx]}`,
            tone: suf[idx] > 0 ? 'sky' : 'neutral',
          })),
          cards: [
            metricCard('pre[i]', fmtArr(pre), 'neutral'),
            metricCard('suf[j]', fmtArr(suf), 'sky', '到 j 结尾匹配长度'),
          ],
        },
        { legend, badges: [{ label: '阈值', value: `>= ${m - 1}`, tone: 'emerald' }] }
      )
    );

    for (let i = 0; i <= n - m; i++) {
      const pLen = pre[i];
      const sLen = suf[i + m - 1];
      const cover = pLen + sLen;
      const ok = cover >= m - 1;
      const diffIdx = pLen < m ? i + pLen : -1;

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `起点 i = ${i}`,
            lineKey: 'check',
            inlay: `${pLen} + ${sLen} = ${cover} ${ok ? '>=' : '<'} ${m - 1}`,
            caption: ok
              ? `窗口 \`s[${i}..${i + m - 1}] = "${s.slice(i, i + m)}"\`：$\\text{pre}[${i}] + \\text{suf}[${i + m - 1}] = ${pLen} + ${sLen} = ${cover} \\ge ${m - 1}$，命中答案！`
              : `窗口 \`s[${i}..${i + m - 1}] = "${s.slice(i, i + m)}"\`：$\\text{pre}[${i}] + \\text{suf}[${i + m - 1}] = ${pLen} + ${sLen} = ${cover} < ${m - 1}$，失配超过 $1$ 处。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: `pre[${i}]`, value: String(pLen), tone: 'sky' },
              { name: `suf[${i + m - 1}]`, value: String(sLen), tone: 'sky' },
              { name: 'sum', value: String(cover), changed: true, tone: ok ? 'emerald' : 'pink' },
            ],
          },
          {
            equationLabel: `夹逼检查 i = ${i}`,
            equationTex: `\\text{pre}[${i}] + \\text{suf}[${i + m - 1}] = ${pLen} + ${sLen} = ${cover} ${ok ? '\\ge' : '<'} ${m - 1}`,
            sequence: seqFromStr(s, (_, idx) => {
              if (idx < i || idx > i + m - 1) return { sub: `${pre[idx]}/${suf[idx]}` };
              if (ok && idx === diffIdx) return { sub: '改1处', tone: 'pink', pointer: '改' };
              return {
                sub: `${pre[idx]}/${suf[idx]}`,
                tone: ok ? 'emerald' : 'sky',
                pointer: idx === i ? 'i' : undefined,
              };
            }),
            cards: [
              metricCard('当前窗口', s.slice(i, i + m), ok ? 'emerald' : 'sky', `[${i}..${i + m - 1}]`),
              metricCard('pre + suf', `${pLen} + ${sLen} = ${cover}`, ok ? 'emerald' : 'pink', `阈值 ${m - 1}`),
            ],
          },
          { legend, badges: [{ label: 'i', value: String(i), tone: ok ? 'emerald' : 'sky' }] }
        )
      );

      if (ok) {
        frames.push(
          makeLinearFrame(
            {
              stage: 'RETURN',
              stageLabel: '返回',
              lineKey: 'retFound',
              inlay: `return ${i}`,
              caption: `找到首个几乎相等的子串起点下标 $${i}$（子串 \`"${s.slice(i, i + m)}"\`），直接返回。`,
              vars: [{ name: 'i', value: String(i), changed: true, tone: 'emerald' }],
              returnValue: String(i),
            },
            {
              equationLabel: '返回最小起点',
              equationTex: `\\text{return } ${i}`,
              sequence: seqFromStr(s, (_, idx) => {
                if (idx < i || idx > i + m - 1) return {};
                if (idx === diffIdx) return { sub: '修改位', tone: 'pink', pointer: '改' };
                return { tone: 'emerald', pointer: idx === i ? 'ans' : undefined };
              }),
              cards: [
                metricCard('最小起点', String(i), 'emerald'),
                metricCard('匹配子串', s.slice(i, i + m), 'emerald', `vs ${pattern}`),
              ],
              isReturn: true,
            },
            { legend, badges: [{ label: 'return', value: String(i), tone: 'emerald' }] }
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
          lineKey: 'retNone',
          inlay: 'return -1',
          caption: '所有窗口均至少有 $2$ 处不同，返回 `-1`。',
          vars: [{ name: 'return', value: '-1', changed: true, tone: 'pink' }],
          returnValue: '-1',
        },
        {
          equationLabel: '无匹配子串',
          equationTex: '\\text{return } -1',
          sequence: seqFromStr(s, (_, idx) => ({ sub: `${pre[idx]}/${suf[idx]}` })),
          cards: [metricCard('最终结果', '-1', 'pink', '不存在几乎相等子串')],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: '-1', tone: 'pink' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3498 字符串的反转度
// ---------------------------------------------------------------------------
const spec3498: V2ProblemSpec = {
  id: 3498,
  archetype: '线性加权求和',
  triggerCue:
    '看到「反转字母表位次 $\\times$ 从 $1$ 开始的字符串位置并求和」，直接用公式 $v(c) = 26 - (c - \\text{\x27a\x27}) = 123 - \\text{ord}(c)$ 一趟 $O(n)$ 累加。',
  summary:
    '反转字母表中每个小写字母的权值恒为 $26 - (c - \\text{\x27a\x27})$，单次遍历累加 $(i + 1) \\times v(s[i])$ 即可得到总反转度。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '先建反转字母表再查位置为什么略显冗余？',
      lead: '构造从 `z` 到 `a` 的映射表再逐字符查找也能 $O(n)$ 求解，但字母 ASCII 编码本身连续，可以直接用算术公式 $O(1)$ 算权值。',
      bullets: [
        '每个字符的贡献彼此独立，必须读完所有 $n$ 个字符，因此 $O(n)$ 已是理论下界。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '两处索引偏移必须对齐：反转权值与 $1$-based 位置',
      lead: '正常字母序中 `a -> 1`、`z -> 26`，反转后 `a -> 26`、`z -> 1`，满足 $v(c) = 26 - (\\text{ord}(c) - \\text{ord}(\\text{\x27a\x27}))$；而 $0$-based 循环变量 $i$ 对应的字符串位次是 $i + 1$。',
      bullets: [
        '数据上界为 $26 \\times \\frac{1000 \\times 1001}{2} = 13{,}013{,}000$，$32$ 位整数安全无溢出。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一趟线性加权累加，$O(n)$ 时间与 $O(1)$ 空间',
      lead: '遍历下标 $i = 0 \\dots n - 1$，每步算反转权值 $v = 26 - (s[i] - \\text{\x27a\x27})$，将 $(i + 1) \\cdot v$ 累加进 `ans`，扫描完毕直接返回。',
      formula:
        '\\text{ans} = \\sum_{i=0}^{n-1} (i + 1) \\cdot \\bigl(26 - (s[i] - \\text{\x27a\x27})\\bigr)',
      formulaCaption: '用两端验算防错：a 的权值为 $26$，z 的权值为 $1$，第 $1$ 位乘数为 $1$。',
      bullets: [
        '无需任何额外辅助数组，代码简洁且一次扫描直达答案。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '字符串下标必须 $1$-based',
      detail: '若漏写 `i + 1` 直接乘 `i`，示例 `"abc"` 会算出 $0 \\times 26 + 1 \\times 25 + 2 \\times 24 = 73$ 而非 $148$。',
    },
    {
      label: '反转字母表方向别写反',
      detail: '反转表中 `a = 26`、`z = 1`，写完后用 `"abc"` 验算 $1\\times 26 + 2\\times 25 + 3\\times 24 = 148$ 最稳妥。',
    },
    {
      label: '加权累加先估上界',
      detail: '本题 $n \\le 1000$ 答案约 $1.3 \\times 10^7$，`int` 够用；若推广到 $n = 10^5$ 则需改用 $64$ 位整数。',
    },
  ],
  statement: {
    description: [
      '给你一个由小写英文字母组成的字符串 `s`，计算其**反转度**：',
      '对每个字符，将其在反转字母表中的位置（`a = 26, b = 25, ..., z = 1`）乘以它在字符串中的 $1$-based 位置，求所有乘积之和。',
    ],
    examples: [
      {
        input: 's = "abc"',
        output: '148',
        explanation: '$1 \\times 26 + 2 \\times 25 + 3 \\times 24 = 26 + 50 + 72 = 148$。',
      },
      {
        input: 's = "zaza"',
        output: '160',
        explanation: '$1 \\times 1 + 2 \\times 26 + 3 \\times 1 + 4 \\times 26 = 1 + 52 + 3 + 104 = 160$。',
      },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 1000$', '`s` 仅包含小写英文字母'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 's', label: 's =', widthClass: 'w-36', placeholder: 'abc' }],
  presets: [
    { id: 'ex1', label: '例1 "abc"', inputs: { s: 'abc' }, expectedReturn: '148' },
    { id: 'ex2', label: '例2 "zaza"', inputs: { s: 'zaza' }, expectedReturn: '160' },
    { id: 'edge', label: '单字符 "z"', inputs: { s: 'z' }, expectedReturn: '1' },
  ],
  invalidMessage: '请输入 1 到 14 个小写英文字母，例如 abc。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func reverseDegree(s string) int {', 'entry'],
        ['    ans := 0', 'init'],
        ['    for i := 0; i < len(s); i++ {', 'loop'],
        ['        v := 26 - int(s[i]-\'a\')', 'val'],
        ['        ans += (i + 1) * v', 'acc'],
        ['    }', 'endLoop'],
        ['    return ans', 'return'],
        ['}', 'close'],
      ],
      ['init', 'val', 'acc', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def reverseDegree(self, s: str) -> int:', 'entry'],
        ['        ans = 0', 'init'],
        ['        for i, c in enumerate(s, start=1):', 'loop'],
        ['            v = 123 - ord(c)', 'val'],
        ['            ans += i * v', 'acc'],
        ['        return ans', 'return'],
      ],
      ['init', 'val', 'acc', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int reverseDegree(string s) {', 'entry'],
        ['        int ans = 0;', 'init'],
        ['        for (int i = 0; i < (int)s.size(); i++) {', 'loop'],
        ['            int v = 26 - (s[i] - \'a\');', 'val'],
        ['            ans += (i + 1) * v;', 'acc'],
        ['        }', 'endLoop'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['init', 'val', 'acc', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int reverseDegree(String s) {', 'entry'],
        ['        int ans = 0;', 'init'],
        ['        for (int i = 0; i < s.length(); i++) {', 'loop'],
        ['            int v = 26 - (s.charAt(i) - \'a\');', 'val'],
        ['            ans += (i + 1) * v;', 'acc'],
        ['        }', 'endLoop'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['init', 'val', 'acc', 'return']
    ),
  ],
  generateTrace(inputs) {
    const s = parseLowerString(inputs.s, { minLen: 1, maxLen: 14 });
    if (!s) return [];

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前计算字符', tone: 'sky' },
      { label: '已计入总和', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入字符串 \`"${s}"\`，逐位计算反转字母表权值与 $1$-based 位置的乘积之和。`,
          vars: [
            { name: 's', value: `"${s}"`, changed: true },
            { name: 'n', value: String(s.length) },
          ],
        },
        {
          equationLabel: '函数入口',
          equationTex: `v(c) = 26 - (c - \\text{'a'}),\\quad \\text{pos} = i + 1`,
          sequence: seqFromStr(s, (_, idx) => ({ sub: `pos=${idx + 1}` })),
          cards: [metricCard('字符串长度', String(s.length), 'sky')],
        },
        { legend, badges: [{ label: 'n', value: String(s.length), tone: 'neutral' }] }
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
          caption: '初始化累加器 `ans = 0`，准备从下标 $0$（第 $1$ 位）开始扫描。',
          vars: [{ name: 'ans', value: '0', changed: true, tone: 'emerald' }],
        },
        {
          equationLabel: '初始化',
          equationTex: '\\text{ans} = 0',
          sequence: seqFromStr(s, (_, idx) => ({ sub: `pos=${idx + 1}` })),
          cards: [metricCard('ans', '0', 'emerald')],
        },
        { legend, badges: [{ label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    const contribs: number[] = [];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      const v = 26 - (ch.charCodeAt(0) - 97);
      const pos = i + 1;
      const term = pos * v;
      ans += term;
      contribs.push(term);

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `i = ${i}`,
            lineKey: 'acc',
            inlay: `pos=${pos}, v=${v}, +${term}`,
            caption: `第 $${pos}$ 位字符 \`'${ch}'\` 的反转权值为 $v = ${v}$，贡献 $${pos} \\times ${v} = ${term}$，\`ans\` 增至 $${ans}$。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'ch', value: `'${ch}'` },
              { name: 'v', value: String(v), changed: true, tone: 'sky' },
              { name: 'term', value: String(term), changed: true, tone: 'sky' },
              { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: `位置 ${pos} 累加`,
            equationTex: `\\text{ans} \\mathrel{+}= ${pos} \\times ${v} = ${term} \\implies \\text{ans} = ${ans}`,
            sequence: seqFromStr(s, (_, idx) => {
              if (idx < i) return { sub: `+${contribs[idx]}`, tone: 'emerald' };
              if (idx === i) return { sub: `${pos}×${v}`, tone: 'sky', pointer: 'i' };
              return { sub: `pos=${idx + 1}` };
            }),
            cards: [
              metricCard('反转值 v', String(v), 'sky', `'${ch}' -> ${v}`),
              metricCard('本项乘积', String(term), 'sky', `${pos} × ${v}`),
              metricCard('累计 ans', String(ans), 'emerald'),
            ],
          },
          {
            legend,
            badges: [
              { label: 'v', value: String(v), tone: 'sky' },
              { label: 'ans', value: String(ans), tone: 'emerald' },
            ],
          }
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
          caption: `遍历完成，字符串 \`"${s}"\` 的反转度为 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '返回答案',
          equationTex: `\\text{return } ${ans}`,
          sequence: seqFromStr(s, (_, idx) => ({ sub: `+${contribs[idx]}`, tone: 'emerald' })),
          cards: [metricCard('总反转度', String(ans), 'emerald')],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3499 操作后最大活跃区段数 I
// ---------------------------------------------------------------------------
const spec3499: V2ProblemSpec = {
  id: 3499,
  archetype: '游程合并贪心',
  triggerCue:
    '看到「先将 `0..1..0` 中的 `1` 变 `0`，再把被 `1` 包围的 `0` 变 `1`」，立刻识别操作等价于**把某两段相邻连续 `0` 区块合并变 `1`**，一趟游程扫描取最大相邻零段和。',
  summary:
    '一次合法操作净增的 `1` 个数恰好等于某两段相邻连续 `0` 区块的长度之和；一趟统计所有 `1` 的总数，并维护相邻两段 `0` 的最大长度和即可。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举每段被 `0` 包围的 `1` 区块再模拟两步翻转，为什么多余？',
      lead: '若把原串真正修改后重新数 `1`，单次模拟 $O(n)$、枚举所有 `1` 块最坏 $O(n^2)$，在 $n \\le 10^5$ 时超时。',
      bullets: [
        '第一步把中间的 `1` 块变 `0`，第二步又立刻把合并后的大 `0` 块全部翻回 `1`——中间那些 `1` 根本没有净损失。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '净收益就是被合并的两段相邻连续 `0` 之和',
      lead: '两端加上虚拟 `' + '1' + '` 后，只要中间存在 `0...1...0` 结构，翻掉中间 `1` 块就会把左右两段 `0` 连成一整段被 `1` 包围的 `0`，第二步整段翻 `1` 使总 `1` 数净增 `prevZero + curZero`。',
      bullets: [
        '若整个字符串里不足两段 `0`（例如 `"01"` 或 `"111"`），不存在被 `0` 包围的 `1` 块，最大净增益为 $0$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一趟游程分段，$O(n)$ 求原有 `1` 总数 + 最大相邻零段和',
      lead: '按连续相同字符分段扫描：遇 `1` 段累加 `ones`；遇 `0` 段若此前已有零段 `prevZero > 0`，用 `prevZero + curLen` 更新 `maxGain`，再令 `prevZero = curLen`。最后返回 `ones + maxGain`。',
      formula:
        '\\text{ans} = \\text{totalOnes} + \\max\\bigl(0,\\; \\max_{k}(\\text{zero}_{k-1} + \\text{zero}_k)\\bigr)',
      formulaCaption: '只需记住上一段 `0` 的长度，空间复杂度压至 $O(1)$。',
      bullets: [
        '两端虚拟 `1` 仅用于保证第二步合法，不计入 `ones`。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '第一段 `0` 不能单独计入增益',
      detail: '必须满足 `prevZero > 0`（即确实有两段 `0` 夹着一段 `1`）才能更新 `maxGain`，否则 `"01"` 会误判为增益 $1$。',
    },
    {
      label: '两端虚拟 `1` 不计入总数',
      detail: '哨兵 `1` 只是说明边缘的 `0` 段也能在第二步被翻成 `1`，千万不要把额外 $2$ 个虚拟 `1` 算进答案。',
    },
    {
      label: '尾段收尾别漏判',
      detail: '用 `i == n - 1 || s[i] != s[i + 1]` 触发游程结算，保证最后一段 `0` 或 `1` 必然进入统计。',
    },
  ],
  statement: {
    description: [
      '给你一个二进制字符串 `s`（两端可视作各附加一个不计入答案的虚拟 `1`）。最多执行一次两步操作：先将一段被 `0` 包围的连续 `1` 翻成 `0`，再将一段被 `1` 包围的连续 `0` 翻成 `1`。',
      '返回操作后字符串中 `1`（活跃区段）的最大数量。',
    ],
    examples: [
      {
        input: 's = "01"',
        output: '1',
        explanation: '不存在被 `0` 包围的 `1` 区块，无法操作，保持原有 $1$ 个 `1`。',
      },
      {
        input: 's = "0100"',
        output: '4',
        explanation: '将中间 `1` 翻成 `0` 合并两段 `0`（长 $1$ 与 $2$），再全部翻 `1`，净增 $3$，共 $1 + 3 = 4$。',
      },
      {
        input: 's = "1000100"',
        output: '7',
        explanation: '两段 `0` 长度分别为 $3$ 与 $2$，合并翻 `1` 后净增 $5$，共 $2 + 5 = 7$。',
      },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 10^5$', '`s[i]` 仅为 `0` 或 `1`'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 's', label: 's =', widthClass: 'w-40', placeholder: '0100' }],
  presets: [
    { id: 'ex1', label: '例1 "01"', inputs: { s: '01' }, expectedReturn: '1' },
    { id: 'ex2', label: '例2 "0100"', inputs: { s: '0100' }, expectedReturn: '4' },
    { id: 'ex3', label: '例3 "1000100"', inputs: { s: '1000100' }, expectedReturn: '7' },
  ],
  invalidMessage: '请输入长度 1 到 14 的 01 字符串，例如 0100。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func maxActiveSectionsAfterTrade(s string) int {', 'entry'],
        ['    ones, maxGain, prevZero, curLen := 0, 0, 0, 0', 'init'],
        ['    for i := 0; i < len(s); i++ {', 'loop'],
        ['        curLen++', 'inc'],
        ['        if i == len(s)-1 || s[i] != s[i+1] {', 'segEnd'],
        ['            if s[i] == \'1\' {', 'isOne'],
        ['                ones += curLen', 'addOne'],
        ['            } else {', 'isZero'],
        ['                if prevZero > 0 { maxGain = max(maxGain, prevZero+curLen) }', 'updGain'],
        ['                prevZero = curLen', 'setPrev'],
        ['            }', 'endType'],
        ['            curLen = 0', 'reset'],
        ['        }', 'endSeg'],
        ['    }', 'endLoop'],
        ['    return ones + maxGain', 'return'],
        ['}', 'close'],
      ],
      ['init', 'addOne', 'updGain', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def maxActiveSectionsAfterTrade(self, s: str) -> int:', 'entry'],
        ['        ones = max_gain = prev_zero = cur_len = 0', 'init'],
        ['        for i, ch in enumerate(s):', 'loop'],
        ['            cur_len += 1', 'inc'],
        ['            if i == len(s) - 1 or ch != s[i + 1]:', 'segEnd'],
        ['                if ch == "1":', 'isOne'],
        ['                    ones += cur_len', 'addOne'],
        ['                else:', 'isZero'],
        ['                    if prev_zero > 0: max_gain = max(max_gain, prev_zero + cur_len)', 'updGain'],
        ['                    prev_zero = cur_len', 'setPrev'],
        ['                cur_len = 0', 'reset'],
        ['        return ones + max_gain', 'return'],
      ],
      ['init', 'addOne', 'updGain', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int maxActiveSectionsAfterTrade(string s) {', 'entry'],
        ['        int ones = 0, maxGain = 0, prevZero = 0, curLen = 0;', 'init'],
        ['        for (int i = 0; i < (int)s.size(); i++) {', 'loop'],
        ['            curLen++;', 'inc'],
        ['            if (i == (int)s.size() - 1 || s[i] != s[i + 1]) {', 'segEnd'],
        ['                if (s[i] == \'1\') ones += curLen;', 'addOne'],
        ['                else {', 'isZero'],
        ['                    if (prevZero > 0) maxGain = max(maxGain, prevZero + curLen);', 'updGain'],
        ['                    prevZero = curLen;', 'setPrev'],
        ['                }', 'endType'],
        ['                curLen = 0;', 'reset'],
        ['            }', 'endSeg'],
        ['        }', 'endLoop'],
        ['        return ones + maxGain;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['init', 'addOne', 'updGain', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int maxActiveSectionsAfterTrade(String s) {', 'entry'],
        ['        int ones = 0, maxGain = 0, prevZero = 0, curLen = 0;', 'init'],
        ['        for (int i = 0; i < s.length(); i++) {', 'loop'],
        ['            curLen++;', 'inc'],
        ['            if (i == s.length() - 1 || s.charAt(i) != s.charAt(i + 1)) {', 'segEnd'],
        ['                if (s.charAt(i) == \'1\') ones += curLen;', 'addOne'],
        ['                else {', 'isZero'],
        ['                    if (prevZero > 0) maxGain = Math.max(maxGain, prevZero + curLen);', 'updGain'],
        ['                    prevZero = curLen;', 'setPrev'],
        ['                }', 'endType'],
        ['                curLen = 0;', 'reset'],
        ['            }', 'endSeg'],
        ['        }', 'endLoop'],
        ['        return ones + maxGain;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['init', 'addOne', 'updGain', 'return']
    ),
  ],
  generateTrace(inputs) {
    const s = parseBinaryString(inputs.s, { minLen: 1, maxLen: 14 });
    if (!s) return [];

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前结算游程', tone: 'sky' },
      { label: '上一段 0 区块', tone: 'pink' },
      { label: '已统计 1 / 最终答案', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入二进制串 \`"${s}"\`，按游程分段统计原有 \`1\` 总数与相邻两段 \`0\` 的最大长度和。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true }],
        },
        {
          equationLabel: '函数入口',
          equationTex: `\\text{ans} = \\text{ones} + \\max(\\text{prevZero} + \\text{curZero})`,
          sequence: seqFromStr(s),
          cards: [metricCard('字符串长度', String(s.length), 'sky')],
        },
        { legend, badges: [{ label: 'n', value: String(s.length), tone: 'neutral' }] }
      )
    );

    let ones = 0;
    let maxGain = 0;
    let prevZero = 0;
    let prevZeroRange: [number, number] | null = null;
    let bestMergeRange: [number, number] | null = null;

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'ones=0, maxGain=0, prevZero=0',
          caption: '初始化 `ones = 0`、`maxGain = 0`、`prevZero = 0`，准备切分连续相同字符段。',
          vars: [
            { name: 'ones', value: '0', changed: true },
            { name: 'maxGain', value: '0', changed: true },
            { name: 'prevZero', value: '0', changed: true },
          ],
        },
        {
          equationLabel: '初始化游程变量',
          equationTex: '\\text{ones} = 0,\\ \\text{maxGain} = 0,\\ \\text{prevZero} = 0',
          sequence: seqFromStr(s),
          cards: [
            metricCard('ones', '0', 'emerald'),
            metricCard('prevZero', '0', 'neutral'),
            metricCard('maxGain', '0', 'sky'),
          ],
        },
        { legend, badges: [{ label: 'ones', value: '0', tone: 'emerald' }] }
      )
    );

    let segStart = 0;
    for (let i = 0; i < s.length; i++) {
      if (i === s.length - 1 || s[i] !== s[i + 1]) {
        const curLen = i - segStart + 1;
        const ch = s[i];
        if (ch === '1') {
          ones += curLen;
          frames.push(
            makeLinearFrame(
              {
                stage: 'ITER',
                stageLabel: `1-段 [${segStart}..${i}]`,
                lineKey: 'addOne',
                inlay: `ones += ${curLen} -> ${ones}`,
                caption: `结算连续 \`'1'\` 段 $[${segStart}, ${i}]$（长 $${curLen}$），累计 \`ones\` 增至 $${ones}$。`,
                vars: [
                  { name: 'seg', value: `[${segStart}..${i}]` },
                  { name: 'curLen', value: String(curLen) },
                  { name: 'ones', value: String(ones), changed: true, tone: 'emerald' },
                  { name: 'prevZero', value: String(prevZero) },
                  { name: 'maxGain', value: String(maxGain) },
                ],
              },
              {
                equationLabel: '累加活跃段',
                equationTex: `\\text{ones} \\mathrel{+}= ${curLen} \\implies \\text{ones} = ${ones}`,
                sequence: seqFromStr(s, (_, idx) => {
                  if (idx >= segStart && idx <= i) return { tone: 'emerald', pointer: idx === i ? 'i' : undefined };
                  if (prevZeroRange && idx >= prevZeroRange[0] && idx <= prevZeroRange[1]) return { tone: 'pink' };
                  return {};
                }),
                cards: [
                  metricCard('ones', String(ones), 'emerald'),
                  metricCard('prevZero', String(prevZero), prevZero > 0 ? 'pink' : 'neutral'),
                  metricCard('maxGain', String(maxGain), 'sky'),
                ],
              },
              {
                legend,
                badges: [
                  { label: 'ones', value: String(ones), tone: 'emerald' },
                  { label: 'maxGain', value: String(maxGain), tone: 'sky' },
                ],
              }
            )
          );
        } else {
          const canMerge = prevZero > 0;
          const cand = prevZero + curLen;
          if (canMerge && cand > maxGain) {
            maxGain = cand;
            bestMergeRange = [prevZeroRange![0], i];
          }
          const oldPrev = prevZero;
          const oldRange = prevZeroRange;
          prevZero = curLen;
          prevZeroRange = [segStart, i];

          frames.push(
            makeLinearFrame(
              {
                stage: 'ITER',
                stageLabel: `0-段 [${segStart}..${i}]`,
                lineKey: canMerge ? 'updGain' : 'setPrev',
                inlay: canMerge ? `gain=${oldPrev}+${curLen}=${cand}, maxGain=${maxGain}` : `首段 0，prevZero=${curLen}`,
                caption: canMerge
                  ? `结算 \`'0'\` 段 $[${segStart}, ${i}]$（长 $${curLen}$），与上一段 \`'0'\`（长 $${oldPrev}$）合并净增 $${cand}$，\`maxGain = ${maxGain}\`，更新 \`prevZero = ${curLen}\`。`
                  : `结算首段 \`'0'\` $[${segStart}, ${i}]$（长 $${curLen}$），尚无前驱 \`'0'\` 段可合并，记录 \`prevZero = ${curLen}\`。`,
                vars: [
                  { name: 'curLen', value: String(curLen) },
                  { name: 'prevZero', value: String(prevZero), changed: true, tone: 'pink' },
                  { name: 'maxGain', value: String(maxGain), changed: canMerge && cand === maxGain, tone: 'sky' },
                  { name: 'ones', value: String(ones) },
                ],
              },
              {
                equationLabel: canMerge ? '合并相邻零段' : '记录首个零段',
                equationTex: canMerge
                  ? `\\text{maxGain} = \\max(${maxGain},\\ ${oldPrev} + ${curLen}) = ${maxGain}`
                  : `\\text{prevZero} = ${curLen}\\ (\\text{尚无前驱 0 段})`,
                sequence: seqFromStr(s, (_, idx) => {
                  if (idx >= segStart && idx <= i) return { tone: 'sky', pointer: idx === i ? 'i' : undefined };
                  if (oldRange && idx >= oldRange[0] && idx <= oldRange[1]) return { tone: 'pink' };
                  return {};
                }),
                cards: [
                  metricCard('ones', String(ones), 'emerald'),
                  metricCard('prevZero', String(prevZero), 'pink', `[${segStart}..${i}]`),
                  metricCard('maxGain', String(maxGain), 'sky'),
                ],
              },
              {
                legend,
                badges: [
                  { label: 'ones', value: String(ones), tone: 'emerald' },
                  { label: 'maxGain', value: String(maxGain), tone: 'sky' },
                ],
              }
            )
          );
        }
        segStart = i + 1;
      }
    }

    const ans = ones + maxGain;
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `返回原有 \`1\` 数 $${ones}$ 加上最大交易净增益 $${maxGain}$，总活跃区段数为 $${ans}$。`,
          vars: [
            { name: 'ones', value: String(ones) },
            { name: 'maxGain', value: String(maxGain) },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          returnValue: String(ans),
        },
        {
          equationLabel: '返回答案',
          equationTex: `\\text{return } ${ones} + ${maxGain} = ${ans}`,
          sequence: seqFromStr(s, (ch, idx) => {
            if (bestMergeRange && idx >= bestMergeRange[0] && idx <= bestMergeRange[1]) {
              return { tone: 'emerald', sub: '→1' };
            }
            return ch === '1' ? { tone: 'emerald' } : {};
          }),
          cards: [
            metricCard('最终答案', String(ans), 'emerald', `${ones} + ${maxGain}`),
            metricCard('最大增益', String(maxGain), 'sky'),
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

export const groupASpecs: Record<number, V2ProblemSpec> = {
  3105: spec3105,
  3302: spec3302,
  3303: spec3303,
  3498: spec3498,
  3499: spec3499,
};
