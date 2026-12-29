import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  buildLangSpec,
  fmtArr,
  fmtStr,
  makeLinearFrame,
  metricCard,
  parseIntArray,
  parseLowerString,
  seqFromNums,
  seqFromStr,
} from './shared.ts';

// ---------------------------------------------------------------------------
// #3517 最小回文排列 I
// ---------------------------------------------------------------------------
const spec3517: V2ProblemSpec = {
  id: 3517,
  archetype: '计数贪心回文',
  triggerCue:
    '看到「给定回文串求字典序最小的回文重排」，立刻想到**回文由左半唯一决定**：计数统计 $26$ 个字母频次，按 `a..z` 顺序把每对字符从两端向中心对称填入。',
  summary:
    '统计各字母出现次数 `cnt[26]`，从 `a` 到 `z` 将 $\\lfloor \\text{cnt}[c]/2 \\rfloor$ 对字符由外向内对称写入两端；若长度为奇数，正中填入原中点 `s[n/2]`。',
  timeTex: 'O(n)',
  spaceTex: 'O(|\\Sigma|)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举全排列再筛回文为什么完全不可行？',
      lead: '字符串长度可达 $n \\le 10^5$，全排列数是阶乘级；哪怕对整串排序也无法保证保持回文对称结构。',
      bullets: [
        '回文串满足左半确定后右半即为其反转，真正有决策自由度的只有前 $\\lfloor n/2 \\rfloor$ 位。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '奇数长度的中点被唯一钉死，左半只需最小字典序',
      lead: '因为输入 `s` 本身就是回文，至多只有一个字符出现奇数次（且正好是 `s[n/2]`），它只能放在正中央；其余成对字符每个在左半恰好出现 $\\lfloor \\text{cnt}[c]/2 \\rfloor$ 次。',
      bullets: [
        '字典序由最左端决定，把更小的字母尽量靠左放即可让整个回文串字典序最小。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '计数桶按 `a..z` 双指针向中间对称铺填，$O(n)$ 构造',
      lead: '先一趟统计 `cnt[26]`，再用左右指针 `l = 0, r = n - 1` 按 `a` 到 `z` 依次将每对字符写入 `ans[l++]` 与 `ans[r--]`；奇数长度补填正中 `ans[n/2] = s[n/2]`。',
      formula:
        '\\text{ans} = \\text{left} + \\text{mid} + \\text{rev}(\\text{left}), \\qquad \\text{left} = \\prod_{c=\\text{\x27a\x27}}^{\\text{\x27z\x27}} c^{\\,\\lfloor \\text{cnt}[c]/2 \\rfloor}',
      formulaCaption: '用 $26$ 个桶代替通用排序，把时间复杂度从 $O(n \\log n)$ 进一步压到 $O(n)$。',
      bullets: [
        '除输出字符串外仅用 $26$ 格计数数组，辅助空间 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '奇数长度漏填正中字符',
      detail: '双指针只填充成对的 $\\lfloor \\text{cnt}[c]/2 \\rfloor$ 个位置，当 $n$ 为奇数时 `ans[n/2]` 必须单独写入 `s[n/2]`。',
    },
    {
      label: '单字符输入直接返回自身',
      detail: '如 `s = "z"` 时左半为空、双指针循环 $0$ 次，仅中点写入 `' + 'z' + '` 即得 `"z"`。',
    },
    {
      label: '切勿按整串排序',
      detail: '直接把整串排序会破坏回文对称性（如 `"babab"` 排成 `"aabbb"` 不是回文）。',
    },
  ],
  statement: {
    description: [
      '给你一个**回文**字符串 `s`，返回 `s` 所有回文排列中**字典序最小**的一个。',
    ],
    examples: [
      { input: 's = "z"', output: '"z"', explanation: '单字符本身已是最小回文排列。' },
      { input: 's = "babab"', output: '"abbba"', explanation: '左半重排为 `"ab"`，中点为 `"b"`，镜像得 `"abbba"`。' },
      { input: 's = "daccad"', output: '"acddca"', explanation: '左半重排为 `"acd"`，镜像得 `"acddca"`。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 10^5$', '`s` 仅包含小写英文字母且保证是回文字符串'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 's', label: 's =', widthClass: 'w-36', placeholder: 'babab' }],
  presets: [
    { id: 'ex2', label: '例2 "babab"', inputs: { s: 'babab' }, expectedReturn: '"abbba"' },
    { id: 'ex3', label: '例3 "daccad"', inputs: { s: 'daccad' }, expectedReturn: '"acddca"' },
    { id: 'ex1', label: '单字符 "z"', inputs: { s: 'z' }, expectedReturn: '"z"' },
  ],
  invalidMessage: '请输入长度 1 到 14 的小写回文字符串，例如 babab 或 daccad。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func smallestPalindrome(s string) string {', 'entry'],
        ['    var cnt [26]int', 'initCnt'],
        ['    for i := 0; i < len(s); i++ { cnt[s[i]-\'a\']++ }', 'count'],
        ['    n := len(s); ans := make([]byte, n); l, r := 0, n-1', 'initOut'],
        ['    for i := 0; i < 26; i++ {', 'charLoop'],
        ['        for j := 0; j < cnt[i]/2; j++ {', 'pairLoop'],
        ['            ans[l], ans[r] = byte(\'a\'+i), byte(\'a\'+i); l++; r--', 'fillPair'],
        ['        }', 'endPair'],
        ['    }', 'endChar'],
        ['    if n%2 == 1 { ans[n/2] = s[n/2] }', 'fillMid'],
        ['    return string(ans)', 'return'],
        ['}', 'close'],
      ],
      ['count', 'fillPair', 'fillMid', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def smallestPalindrome(self, s: str) -> str:', 'entry'],
        ['        cnt = [0] * 26', 'initCnt'],
        ['        for ch in s: cnt[ord(ch) - 97] += 1', 'count'],
        ['        n = len(s); ans = [""] * n; l, r = 0, n - 1', 'initOut'],
        ['        for i in range(26):', 'charLoop'],
        ['            for _ in range(cnt[i] // 2):', 'pairLoop'],
        ['                ans[l] = ans[r] = chr(97 + i); l += 1; r -= 1', 'fillPair'],
        ['        if n % 2 == 1: ans[n // 2] = s[n // 2]', 'fillMid'],
        ['        return "".join(ans)', 'return'],
      ],
      ['count', 'fillPair', 'fillMid', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    string smallestPalindrome(string s) {', 'entry'],
        ['        int cnt[26] = {0};', 'initCnt'],
        ['        for (char c : s) cnt[c - \'a\']++;', 'count'],
        ['        int n = s.size(), l = 0, r = n - 1; string ans(n, \' \');', 'initOut'],
        ['        for (int i = 0; i < 26; i++) {', 'charLoop'],
        ['            for (int j = 0; j < cnt[i] / 2; j++)', 'pairLoop'],
        ['                ans[l++] = ans[r--] = \'a\' + i;', 'fillPair'],
        ['        }', 'endChar'],
        ['        if (n % 2 == 1) ans[n / 2] = s[n / 2];', 'fillMid'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['count', 'fillPair', 'fillMid', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public String smallestPalindrome(String s) {', 'entry'],
        ['        int[] cnt = new int[26];', 'initCnt'],
        ['        for (int i = 0; i < s.length(); i++) cnt[s.charAt(i) - \'a\']++;', 'count'],
        ['        int n = s.length(), l = 0, r = n - 1; char[] ans = new char[n];', 'initOut'],
        ['        for (int i = 0; i < 26; i++) {', 'charLoop'],
        ['            for (int j = 0; j < cnt[i] / 2; j++)', 'pairLoop'],
        ['                ans[l++] = ans[r--] = (char) (\'a\' + i);', 'fillPair'],
        ['        }', 'endChar'],
        ['        if (n % 2 == 1) ans[n / 2] = s.charAt(n / 2);', 'fillMid'],
        ['        return new String(ans);', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['count', 'fillPair', 'fillMid', 'return']
    ),
  ],
  generateTrace(inputs) {
    const s = parseLowerString(inputs.s, { minLen: 1, maxLen: 14 });
    if (!s) return [];
    const rev = Array.from(s).reverse().join('');
    if (s !== rev) return [];

    const n = s.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '本步对称填入', tone: 'sky' },
      { label: '奇数中点字符', tone: 'pink' },
      { label: '已定稿位置', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入回文串 \`"${s}"\`（长 $${n}$），重排为字典序最小的回文排列。`,
          vars: [
            { name: 's', value: fmtStr(s), changed: true },
            { name: 'n', value: String(n) },
          ],
        },
        {
          equationLabel: '函数入口',
          equationTex: `s = \\text{"${s}"},\\quad n = ${n}`,
          sequence: seqFromStr(s),
          cards: [metricCard('原回文串', s, 'sky')],
        },
        { legend, badges: [{ label: 'n', value: String(n), tone: 'neutral' }] }
      )
    );

    const cnt = new Array<number>(26).fill(0);
    for (const ch of s) cnt[ch.charCodeAt(0) - 97]++;
    const activeFreqs = cnt
      .map((c, idx) => (c > 0 ? `${String.fromCharCode(97 + idx)}:${c}` : null))
      .filter((x): x is string => x !== null);

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '频次统计',
          lineKey: 'count',
          inlay: activeFreqs.join(', '),
          caption: `统计各字符出现次数：${activeFreqs.join('、')}；双指针 \`l = 0, r = ${n - 1}\` 准备由小到大对称填充。`,
          vars: [
            { name: 'freq', value: `{${activeFreqs.join(', ')}}`, changed: true, tone: 'sky' },
            { name: 'l', value: '0', changed: true },
            { name: 'r', value: String(n - 1), changed: true },
          ],
        },
        {
          equationLabel: '统计字符频次',
          equationTex: `\\text{每字母左半份数} = \\lfloor \\text{cnt}[c]/2 \\rfloor`,
          sequence: Array.from({ length: n }, (_, idx) => ({
            value: '_',
            sub: `[${idx}]`,
            tone: 'neutral',
            pointer: idx === 0 && n - 1 === 0 ? 'l,r' : idx === 0 ? 'l' : idx === n - 1 ? 'r' : undefined,
          })),
          cards: [
            metricCard('频次统计', activeFreqs.join(' '), 'sky'),
            metricCard('l / r', `0 / ${n - 1}`, 'neutral'),
          ],
        },
        { legend, badges: [{ label: 'l,r', value: `0,${n - 1}`, tone: 'sky' }] }
      )
    );

    const ans = new Array<string>(n).fill('_');
    let l = 0;
    let r = n - 1;
    for (let i = 0; i < 26; i++) {
      const pairs = Math.floor(cnt[i] / 2);
      if (pairs === 0) continue;
      const ch = String.fromCharCode(97 + i);
      for (let j = 0; j < pairs; j++) {
        ans[l] = ch;
        ans[r] = ch;
        const curL = l;
        const curR = r;
        l++;
        r--;

        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `填 '${ch}'`,
              lineKey: 'fillPair',
              inlay: `ans[${curL}] = ans[${curR}] = '${ch}'`,
              caption: `按字典序取出成对字符 \`'${ch}'\`，对称写入 \`ans[${curL}]\` 与 \`ans[${curR}]\`，指针收拢为 \`l = ${l}, r = ${r}\`。`,
              vars: [
                { name: 'ch', value: `'${ch}'`, changed: true, tone: 'sky' },
                { name: 'l', value: String(l), changed: true },
                { name: 'r', value: String(r), changed: true },
                { name: 'ans', value: fmtStr(ans.join('')), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: `对称填入 '${ch}'`,
              equationTex: `\\text{ans}[${curL}] = \\text{ans}[${curR}] = \\text{'${ch}'}`,
              sequence: ans.map((v, idx) => ({
                value: v,
                sub: `[${idx}]`,
                tone: idx === curL || idx === curR ? 'sky' : v !== '_' ? 'emerald' : 'neutral',
                pointer: idx === curL ? 'l' : idx === curR ? 'r' : undefined,
              })),
              cards: [
                metricCard('当前字符', `'${ch}' (余 ${pairs - j - 1} 对)`, 'sky'),
                metricCard('当前串', ans.join(''), 'emerald'),
              ],
            },
            { legend, badges: [{ label: 'l,r', value: `${l},${r}`, tone: 'sky' }] }
          )
        );
      }
    }

    if (n % 2 === 1) {
      const mid = Math.floor(n / 2);
      ans[mid] = s[mid];
      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: '填中点',
            lineKey: 'fillMid',
            inlay: `ans[${mid}] = '${s[mid]}'`,
            caption: `长度为奇数，将唯一奇频字符 \`'${s[mid]}'\` 填入正中位置 \`ans[${mid}]\`。`,
            vars: [
              { name: 'mid', value: String(mid), changed: true },
              { name: `ans[${mid}]`, value: `'${s[mid]}'`, changed: true, tone: 'pink' },
              { name: 'ans', value: fmtStr(ans.join('')), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: '钉死奇数中点',
            equationTex: `\\text{ans}[${mid}] = s[${mid}] = \\text{'${s[mid]}'}`,
            sequence: ans.map((v, idx) => ({
              value: v,
              sub: `[${idx}]`,
              tone: idx === mid ? 'pink' : 'emerald',
              pointer: idx === mid ? 'mid' : undefined,
            })),
            cards: [
              metricCard('中点字符', `'${s[mid]}'`, 'pink', `下标 ${mid}`),
              metricCard('完整回文', ans.join(''), 'emerald'),
            ],
          },
          { legend, badges: [{ label: 'mid', value: `'${s[mid]}'`, tone: 'pink' }] }
        )
      );
    }

    const res = ans.join('');
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${fmtStr(res)}`,
          caption: `构造完成，返回字典序最小的回文排列 \`"${res}"\`。`,
          vars: [{ name: 'ans', value: fmtStr(res), changed: true, tone: 'emerald' }],
          returnValue: fmtStr(res),
        },
        {
          equationLabel: '返回答案',
          equationTex: `\\text{return } \\text{"${res}"}`,
          sequence: seqFromStr(res, () => ({ tone: 'emerald' })),
          cards: [metricCard('最小回文排列', res, 'emerald')],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: fmtStr(res), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3727 最大交替平方和
// ---------------------------------------------------------------------------
const spec3727: V2ProblemSpec = {
  id: 3727,
  archetype: '绝对值排序贪心',
  triggerCue:
    '看到「任意重排数组最大化 $a_0^2 - a_1^2 + a_2^2 - \\dots$」，立刻识别**平方消除符号且偶数位全正、奇数位全负**：按绝对值排序，最大的 $\\lceil n/2 \\rceil$ 个取正、最小的 $\\lfloor n/2 \\rfloor$ 个取负。',
  summary:
    '元素符号被平方抹去，重排的唯一决策是挑 $\\lfloor n/2 \\rfloor$ 个最小绝对值放奇数（减）位，其余最大绝对值放偶数（加）位。',
  timeTex: 'O(n \\log n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举全排列计算交替平方和为什么多余？',
      lead: '全排列有 $n!$ 种方案，当 $n \\le 10^5$ 时完全不可行；且加号组内部、减号组内部各自重排根本不改变总和。',
      bullets: [
        '因为 $(-x)^2 = x^2$，所有元素只需看绝对值 $|\\text{nums}[i]|$。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '交换论证锁定切分点：加位装大值、减位装小值',
      lead: '数组中共有 $\\lceil n/2 \\rceil$ 个偶数加位和 $\\lfloor n/2 \\rfloor$ 个奇数减位。若减位元素 $|b|$ 大于加位元素 $|a|$，对调两者使总分净增 $2(b^2 - a^2) > 0$。',
      bullets: [
        '切忌「降序后 $+ - + -$ 交错取」：例如 `[1, 2, 3]` 交错只得 $9 - 4 + 1 = 6$，正确切分 $(9 + 4) - 1 = 12$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '绝对值升序排序，前 $\\lfloor n/2 \\rfloor$ 个减、后 $\\lceil n/2 \\rceil$ 个加',
      lead: '构造 $a_i = |\\text{nums}[i]|$ 并升序排序；下标 $< \\lfloor n/2 \\rfloor$ 的平方累加为负，其余平方累加为正，全程用 $64$ 位整数防溢出。',
      formula:
        '\\text{ans} = \\sum_{i=\\lfloor n/2 \\rfloor}^{n-1} a_i^2 - \\sum_{i=0}^{\\lfloor n/2 \\rfloor - 1} a_i^2',
      formulaCaption: '排序后两半一刀切即可直接求和，无需真正构造交替排列。',
      bullets: [
        '单元素平方可达 $1.6 \\times 10^9$，总和上界约 $8 \\times 10^{13}$，必须使用 $64$ 位整型。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '不可排序后正负交错取',
      detail: '加位可以同时装下最大与次大两个绝对值；交错取额外限制了顺序，会使 `[1, 2, 3]` 错算成 $6$。',
    },
    {
      label: '必须按绝对值排序而非原值',
      detail: '负数 $-3$ 的平方与 $3$ 同样大，若不取绝对值会把大负数错误丢进减位。',
    },
    {
      label: '中间乘积必须先转 $64$ 位',
      detail: '答案可达 $8 \\times 10^{13}$；Go/Java/C++ 中平方与累加都需用 `int64` / `long` / `long long`。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 `nums`，你可以任意重排元素。定义交替得分为 `arr[0]^2 - arr[1]^2 + arr[2]^2 - arr[3]^2 + ...`。',
      '返回重排后能获得的最大交替得分。',
    ],
    examples: [
      {
        input: 'nums = [1, 2, 3]',
        output: '12',
        explanation: '重排为 `[2, 1, 3]`，得分为 $2^2 - 1^2 + 3^2 = 12$。',
      },
      {
        input: 'nums = [1, -1, 2, -2, 3, -3]',
        output: '16',
        explanation: '将绝对值最大的 $3, 3, 2$ 放加位、最小的 $1, 1, 2$ 放减位，得 $9 + 9 + 4 - 4 - 1 - 1 = 16$。',
      },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$-4 \\times 10^4 \\le \\text{nums}[i] \\le 4 \\times 10^4$'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '1,2,3' }],
  presets: [
    { id: 'ex1', label: '例1 [1,2,3]', inputs: { nums: '1,2,3' }, expectedReturn: '12' },
    { id: 'ex2', label: '例2 [1,-1,2,-2,3,-3]', inputs: { nums: '1,-1,2,-2,3,-3' }, expectedReturn: '16' },
    { id: 'edge', label: '单负数 [-5]', inputs: { nums: '-5' }, expectedReturn: '25' },
  ],
  invalidMessage: '请输入 1 到 14 个整数，用逗号分隔，例如 1,-1,2,-2,3,-3。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func maxAlternatingSum(nums []int) int64 {', 'entry'],
        ['    a := make([]int, len(nums))', 'absAlloc'],
        ['    for i, x := range nums { if x < 0 { x = -x }; a[i] = x }', 'absFill'],
        ['    sort.Ints(a)', 'sort'],
        ['    var ans int64; negCnt := len(a) / 2', 'initAns'],
        ['    for i, v := range a {', 'loop'],
        ['        sq := int64(v) * int64(v)', 'sq'],
        ['        if i < negCnt { ans -= sq } else { ans += sq }', 'acc'],
        ['    }', 'endLoop'],
        ['    return ans', 'return'],
        ['}', 'close'],
      ],
      ['absFill', 'sort', 'acc', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def maxAlternatingSum(self, nums: List[int]) -> int:', 'entry'],
        ['        a = [abs(x) for x in nums]', 'absFill'],
        ['        a.sort()', 'sort'],
        ['        ans, neg_cnt = 0, len(a) // 2', 'initAns'],
        ['        for i, v in enumerate(a):', 'loop'],
        ['            sq = v * v', 'sq'],
        ['            ans += -sq if i < neg_cnt else sq', 'acc'],
        ['        return ans', 'return'],
      ],
      ['absFill', 'sort', 'acc', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    long long maxAlternatingSum(vector<int>& nums) {', 'entry'],
        ['        vector<int> a; for (int x : nums) a.push_back(abs(x));', 'absFill'],
        ['        sort(a.begin(), a.end());', 'sort'],
        ['        long long ans = 0; int negCnt = a.size() / 2;', 'initAns'],
        ['        for (int i = 0; i < (int)a.size(); i++) {', 'loop'],
        ['            long long sq = 1LL * a[i] * a[i];', 'sq'],
        ['            ans += (i < negCnt) ? -sq : sq;', 'acc'],
        ['        }', 'endLoop'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['absFill', 'sort', 'acc', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public long maxAlternatingSum(int[] nums) {', 'entry'],
        ['        int n = nums.length; int[] a = new int[n];', 'absAlloc'],
        ['        for (int i = 0; i < n; i++) a[i] = Math.abs(nums[i]);', 'absFill'],
        ['        Arrays.sort(a);', 'sort'],
        ['        long ans = 0; int negCnt = n / 2;', 'initAns'],
        ['        for (int i = 0; i < n; i++) {', 'loop'],
        ['            long sq = (long) a[i] * a[i];', 'sq'],
        ['            ans += (i < negCnt) ? -sq : sq;', 'acc'],
        ['        }', 'endLoop'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['absFill', 'sort', 'acc', 'return']
    ),
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 14, minVal: -40000, maxVal: 40000 });
    if (!nums) return [];

    const n = nums.length;
    const negCnt = Math.floor(n / 2);
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '减位（前 floor(n/2) 小）', tone: 'pink' },
      { label: '加位（后 ceil(n/2) 大）', tone: 'emerald' },
      { label: '当前处理项', tone: 'sky' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 ${fmtArr(nums)}，共有 $${n - negCnt}$ 个加位与 $${negCnt}$ 个减位。`,
          vars: [
            { name: 'nums', value: fmtArr(nums), changed: true },
            { name: 'negCnt', value: String(negCnt) },
          ],
        },
        {
          equationLabel: '函数入口',
          equationTex: `n = ${n},\\quad |P| = ${n - negCnt},\\ |N| = ${negCnt}`,
          sequence: seqFromNums(nums),
          cards: [
            metricCard('加位个数', String(n - negCnt), 'emerald'),
            metricCard('减位个数', String(negCnt), 'pink'),
          ],
        },
        { legend, badges: [{ label: 'negCnt', value: String(negCnt), tone: 'pink' }] }
      )
    );

    const a = nums.map((x) => Math.abs(x));
    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '取绝对值',
          lineKey: 'absFill',
          inlay: `a = ${fmtArr(a)}`,
          caption: `平方消去符号，提取绝对值数组 $a = ${fmtArr(a)}$。`,
          vars: [{ name: 'a', value: fmtArr(a), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '取绝对值',
          equationTex: `(-x)^2 = x^2 \\implies a = ${fmtArr(a)}`,
          sequence: seqFromNums(a, () => ({ tone: 'sky' })),
          cards: [metricCard('绝对值数组', fmtArr(a), 'sky')],
        },
        { legend }
      )
    );

    a.sort((x, y) => x - y);
    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '升序排序',
          lineKey: 'sort',
          inlay: `sorted = ${fmtArr(a)}`,
          caption: `升序排序得 ${fmtArr(a)}：前 $${negCnt}$ 个最小绝对值进减位，后 $${n - negCnt}$ 个最大绝对值进加位。`,
          vars: [
            { name: 'a', value: fmtArr(a), changed: true, tone: 'sky' },
            { name: 'negCnt', value: String(negCnt), tone: 'pink' },
          ],
        },
        {
          equationLabel: '切分减位与加位',
          equationTex: `i < ${negCnt}\\ (\\text{减位}) \\;\\big|\\; i \\ge ${negCnt}\\ (\\text{加位})`,
          sequence: seqFromNums(a, (_, idx) => ({
            sub: idx < negCnt ? '−' : '+',
            tone: idx < negCnt ? 'pink' : 'emerald',
          })),
          cards: [
            metricCard('减位段', fmtArr(a.slice(0, negCnt)), 'pink'),
            metricCard('加位段', fmtArr(a.slice(negCnt)), 'emerald'),
          ],
        },
        { legend, badges: [{ label: '切分点', value: String(negCnt), tone: 'sky' }] }
      )
    );

    let ans = 0;
    for (let i = 0; i < n; i++) {
      const sq = a[i] * a[i];
      const isNeg = i < negCnt;
      ans += isNeg ? -sq : sq;

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `i = ${i}`,
            lineKey: 'acc',
            inlay: `${isNeg ? '-' : '+'}${sq} -> ans=${ans}`,
            caption: isNeg
              ? `下标 $i = ${i} < ${negCnt}$ 归入减位：\`ans -= ${a[i]}^2 = -${sq}\`，当前 \`ans = ${ans}\`。`
              : `下标 $i = ${i} \\ge ${negCnt}$ 归入加位：\`ans += ${a[i]}^2 = +${sq}\`，当前 \`ans = ${ans}\`。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'v', value: String(a[i]) },
              { name: 'sq', value: String(sq), changed: true, tone: isNeg ? 'pink' : 'emerald' },
              { name: 'ans', value: String(ans), changed: true, tone: 'sky' },
            ],
          },
          {
            equationLabel: isNeg ? '减位扣除平方' : '加位累加平方',
            equationTex: `\\text{ans} ${isNeg ? '\\mathrel{-}=' : '\\mathrel{+}='} ${a[i]}^2 = ${sq} \\implies \\text{ans} = ${ans}`,
            sequence: seqFromNums(a, (v, idx) => ({
              sub: `${idx < negCnt ? '-' : '+'}${v * v}`,
              tone: idx === i ? 'sky' : idx < i ? (idx < negCnt ? 'pink' : 'emerald') : 'neutral',
              pointer: idx === i ? 'i' : undefined,
            })),
            cards: [
              metricCard('当前项平方', `${isNeg ? '-' : '+'}${sq}`, isNeg ? 'pink' : 'emerald'),
              metricCard('累计 ans', String(ans), 'sky'),
            ],
          },
          { legend, badges: [{ label: 'ans', value: String(ans), tone: 'sky' }] }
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
          caption: `累加完毕，最大交替平方和为 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '返回答案',
          equationTex: `\\text{return } ${ans}`,
          sequence: seqFromNums(a, (v, idx) => ({
            sub: `${idx < negCnt ? '-' : '+'}${v * v}`,
            tone: idx < negCnt ? 'pink' : 'emerald',
          })),
          cards: [metricCard('最大交替得分', String(ans), 'emerald')],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3732 一次替换后的三元素最大乘积
// ---------------------------------------------------------------------------
const spec3732: V2ProblemSpec = {
  id: 3732,
  archetype: '两极绝对值扫描',
  triggerCue:
    '看到「必将 $1$ 个元素替换为 $[-10^5, 10^5]$ 后选三元素最大乘积」，立刻抓住**替换值绝对值上界 $\\ge$ 任意原元素且符号任配**：最优解恒为 $10^5 \\times m_1 \\times m_2$（绝对值最大与次大）。',
  summary:
    '把三元组中一个元素替换为与另两数乘积同号的 $\\pm 10^5$ 永远不劣，问题坍缩为一趟 $O(n)$ 找出最大与次大绝对值 $m_1, m_2$，返回 $10^5 \\cdot m_1 \\cdot m_2$。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '沿 628 题思路枚举替换哪个下标并分类正负，为什么复杂？',
      lead: '无替换时需比较「三最大」与「两负一正」，再叠加「替换三元组内还是三元组外」的分支讨论极易遗漏边界。',
      bullets: [
        '关键约束：替换范围 $[-10^5, 10^5]$ 完整覆盖原数组值域，意味着替换值能达到全数组最大可能绝对值。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '替换值必进三元组，且符号总能把乘积翻正',
      lead: '任取三元组 $(x, y, z)$，把 $x$ 替换成 $\\operatorname{sign}(yz) \\cdot 10^5$ 后乘积变为 $10^5 \\cdot |yz| \\ge |xyz|$。因此最优三元组一定包含替换值 $\\pm 10^5$ 和原数组中两个绝对值最大的不同下标元素。',
      bullets: [
        '因为 $n \\ge 3$，选定绝对值最大的两个下标后，总存在第三个下标可供替换为 $\\pm 10^5$，上界 $10^5 \\cdot m_1 \\cdot m_2$ 必然可达。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一趟扫描维护 $m_1 \\ge m_2$，$O(n)$ 时间 $O(1)$ 空间直接出解',
      lead: '线性遍历每个元素 $x$ 取 $|x|$，维护全局最大绝对值 `m1` 与次大绝对值 `m2`，最后以 $64$ 位整数返回 $100000 \\times m_1 \\times m_2$。',
      formula:
        '\\text{ans} = 10^5 \\times m_1 \\times m_2, \\qquad m_1 \\ge m_2 \\text{ 为不同下标的最大、次大绝对值}',
      formulaCaption: '全零或次大绝对值为 $0$（如 `[0, 10, 0]`）时公式自动给出 $0$，无需任何特判。',
      bullets: [
        '最大可能答案 $10^{15}$ 超出 $32$ 位整数，乘法前必须转为 $64$ 位整型。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须使用 $64$ 位整数防溢出',
      detail: '$10^5 \\times 10^5 \\times 10^5 = 10^{15} > 2^{31} - 1$，Go/Java/C++ 必须用 `int64` / `long` / `long long`。',
    },
    {
      label: '更新最大绝对值时别忘了降级旧值',
      detail: '当 $|x| > m_1$ 时应先令 `m2 = m1` 再令 `m1 = |x|`；若写成 `else if` 顺序颠倒会丢失次大值。',
    },
    {
      label: '两数异号时替换值选 $-10^5$',
      detail: '题目允许替换成负数，如 `[-5, 7, 0]` 把 `0` 换成 $-10^5$ 得正乘积 $3{,}500{,}000$。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 `nums`。你必须将其中恰好一个元素替换为 $[-10^5, 10^5]$ 内的任意整数，随后任选三个不同下标元素，返回所能得到的最大乘积。',
    ],
    examples: [
      {
        input: 'nums = [-5, 7, 0]',
        output: '3500000',
        explanation: '将 `0` 替换为 $-10^5$，乘积 $(-5) \\times 7 \\times (-10^5) = 3{,}500{,}000$。',
      },
      {
        input: 'nums = [-4, -2, -1, -3]',
        output: '1200000',
        explanation: '将 `-2` 替换为 $10^5$，乘积 $(-4) \\times (-3) \\times 10^5 = 1{,}200{,}000$。',
      },
      {
        input: 'nums = [0, 10, 0]',
        output: '0',
        explanation: '无论替换哪个元素，剩余数组都含 `0`，次大绝对值为 $0$，最大乘积为 $0$。',
      },
    ],
    constraints: ['$3 \\le \\text{nums.length} \\le 10^5$', '$-10^5 \\le \\text{nums}[i] \\le 10^5$'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '-5,7,0' }],
  presets: [
    { id: 'ex1', label: '例1 [-5,7,0]', inputs: { nums: '-5,7,0' }, expectedReturn: '3500000' },
    { id: 'ex2', label: '例2 [-4,-2,-1,-3]', inputs: { nums: '-4,-2,-1,-3' }, expectedReturn: '1200000' },
    { id: 'ex3', label: '双零 [0,10,0]', inputs: { nums: '0,10,0' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 3 到 14 个范围在 -100000..100000 的整数。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func maxProduct(nums []int) int64 {', 'entry'],
        ['    const limit = 100000', 'initConst'],
        ['    m1, m2 := 0, 0', 'init'],
        ['    for _, x := range nums {', 'loop'],
        ['        if x < 0 { x = -x }', 'abs'],
        ['        if x > m1 {', 'cmp1'],
        ['            m1, m2 = x, m1', 'upd1'],
        ['        } else if x > m2 {', 'cmp2'],
        ['            m2 = x', 'upd2'],
        ['        }', 'endIf'],
        ['    }', 'endLoop'],
        ['    return int64(limit) * int64(m1) * int64(m2)', 'return'],
        ['}', 'close'],
      ],
      ['init', 'upd1', 'upd2', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def maxProduct(self, nums: List[int]) -> int:', 'entry'],
        ['        LIMIT = 10 ** 5', 'initConst'],
        ['        m1 = m2 = 0', 'init'],
        ['        for x in nums:', 'loop'],
        ['            a = abs(x)', 'abs'],
        ['            if a > m1:', 'cmp1'],
        ['                m1, m2 = a, m1', 'upd1'],
        ['            elif a > m2:', 'cmp2'],
        ['                m2 = a', 'upd2'],
        ['        return LIMIT * m1 * m2', 'return'],
      ],
      ['init', 'upd1', 'upd2', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    long long maxProduct(vector<int>& nums) {', 'entry'],
        ['        constexpr long long LIMIT = 100000;', 'initConst'],
        ['        long long m1 = 0, m2 = 0;', 'init'],
        ['        for (int x : nums) {', 'loop'],
        ['            long long a = llabs(x);', 'abs'],
        ['            if (a > m1) { m2 = m1; m1 = a; }', 'upd1'],
        ['            else if (a > m2) { m2 = a; }', 'upd2'],
        ['        }', 'endLoop'],
        ['        return LIMIT * m1 * m2;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['init', 'upd1', 'upd2', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public long maxProduct(int[] nums) {', 'entry'],
        ['        final long LIMIT = 100_000L;', 'initConst'],
        ['        long m1 = 0, m2 = 0;', 'init'],
        ['        for (int x : nums) {', 'loop'],
        ['            long a = Math.abs(x);', 'abs'],
        ['            if (a > m1) { m2 = m1; m1 = a; }', 'upd1'],
        ['            else if (a > m2) { m2 = a; }', 'upd2'],
        ['        }', 'endLoop'],
        ['        return LIMIT * m1 * m2;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['init', 'upd1', 'upd2', 'return']
    ),
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 3, maxLen: 14, minVal: -100000, maxVal: 100000 });
    if (!nums) return [];

    const LIMIT = 100000;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前扫描元素', tone: 'sky' },
      { label: '当前 Top-2 绝对值', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${nums.length}`,
          caption: `传入数组 ${fmtArr(nums)}，寻找绝对值最大与次大的两个元素，再配以 $\\pm 10^5$。`,
          vars: [{ name: 'nums', value: fmtArr(nums), changed: true }],
        },
        {
          equationLabel: '函数入口',
          equationTex: '\\text{ans} = 10^5 \\times m_1 \\times m_2',
          sequence: seqFromNums(nums),
          cards: [metricCard('替换极值', '±100000', 'sky')],
        },
        { legend }
      )
    );

    let m1 = 0;
    let m2 = 0;
    let idx1 = -1;
    let idx2 = -1;

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'm1 = 0, m2 = 0',
          caption: '初始化最大绝对值 `m1 = 0`、次大绝对值 `m2 = 0`。',
          vars: [
            { name: 'm1', value: '0', changed: true, tone: 'emerald' },
            { name: 'm2', value: '0', changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '初始化 Top-2 绝对值',
          equationTex: 'm_1 = 0,\\quad m_2 = 0',
          sequence: seqFromNums(nums),
          cards: [
            metricCard('最大绝对值 m1', '0', 'emerald'),
            metricCard('次大绝对值 m2', '0', 'sky'),
          ],
        },
        { legend }
      )
    );

    for (let i = 0; i < nums.length; i++) {
      const a = Math.abs(nums[i]);
      let lineKey = 'abs';
      let note = `|${nums[i]}| = ${a} 不超过次大值 ${m2}，保持不变`;
      if (a > m1) {
        m2 = m1;
        idx2 = idx1;
        m1 = a;
        idx1 = i;
        lineKey = 'upd1';
        note = `|${nums[i]}| = ${a} 刷新最大绝对值，旧冠军降级为 m2 = ${m2}`;
      } else if (a > m2) {
        m2 = a;
        idx2 = i;
        lineKey = 'upd2';
        note = `|${nums[i]}| = ${a} 刷新次大绝对值 m2 = ${m2}`;
      }

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `i = ${i}`,
            lineKey,
            inlay: `|${nums[i]}|=${a} -> m1=${m1}, m2=${m2}`,
            caption: `扫描 \`nums[${i}] = ${nums[i]}\`：${note}。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: '|x|', value: String(a), changed: true },
              { name: 'm1', value: String(m1), changed: lineKey === 'upd1', tone: 'emerald' },
              { name: 'm2', value: String(m2), changed: lineKey !== 'abs', tone: 'sky' },
            ],
          },
          {
            equationLabel: `扫描下标 ${i}`,
            equationTex: `|${nums[i]}| = ${a} \\implies m_1 = ${m1},\\ m_2 = ${m2}`,
            sequence: seqFromNums(nums, (_, idx) => {
              if (idx === idx1) return { sub: 'm1', tone: 'emerald', pointer: idx === i ? 'i' : undefined };
              if (idx === idx2) return { sub: 'm2', tone: 'emerald', pointer: idx === i ? 'i' : undefined };
              if (idx === i) return { tone: 'sky', pointer: 'i' };
              return {};
            }),
            cards: [
              metricCard('m1 (最大绝对值)', String(m1), 'emerald', idx1 >= 0 ? `nums[${idx1}]=${nums[idx1]}` : undefined),
              metricCard('m2 (次大绝对值)', String(m2), 'sky', idx2 >= 0 ? `nums[${idx2}]=${nums[idx2]}` : undefined),
            ],
          },
          {
            legend,
            badges: [
              { label: 'm1', value: String(m1), tone: 'emerald' },
              { label: 'm2', value: String(m2), tone: 'sky' },
            ],
          }
        )
      );
    }

    const ans = BigInt(LIMIT) * BigInt(m1) * BigInt(m2);
    const ansStr = ans.toString();
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ansStr}`,
          caption: `将剩余任一下标替换为同号极值 $\\pm 10^5$，返回最大三元素乘积 $10^5 \\times ${m1} \\times ${m2} = ${ansStr}$。`,
          vars: [{ name: 'ans', value: ansStr, changed: true, tone: 'emerald' }],
          returnValue: ansStr,
        },
        {
          equationLabel: '返回最大乘积',
          equationTex: `\\text{return } 10^5 \\times ${m1} \\times ${m2} = ${ansStr}`,
          sequence: seqFromNums(nums, (_, idx) =>
            idx === idx1 || idx === idx2 ? { sub: idx === idx1 ? 'm1' : 'm2', tone: 'emerald' } : { sub: '可替换' }
          ),
          cards: [metricCard('最大乘积', ansStr, 'emerald', `100000 × ${m1} × ${m2}`)],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: ansStr, tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3734 大于目标字符串的最小字典序回文排列
// ---------------------------------------------------------------------------
const spec3734: V2ProblemSpec = {
  id: 3734,
  archetype: '最晚突破位回文',
  triggerCue:
    '看到「求 `s` 的回文排列中严格大于 `target` 的字典序最小串」，优先想到**奇偶校验钉死中位 + 两段贪心**：先试前半完全贴合 `T1`（Case B），不成再找前半最晚突破位放大并升序垫底（Case A）。',
  summary:
    '先校验奇频字母数 $\\le 1$ 并将自由度折半到多重集 `half`；若 `half` 恰好能拼出 `target` 前半 `T1` 且整串回文 $> \\text{target}$ 直接返回，否则在 `T1` 上求最晚可放大位置 `best` 构造最小前半 `H`。',
  timeTex: 'O(26n)',
  spaceTex: 'O(26)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举 `s` 的全部回文排列再找 $> \\text{target}$ 的最小者为何超时？',
      lead: '当 $n = 300$ 时，前半多重集的排列数可达 $\\binom{150}{75} \\approx 9.3 \\times 10^{43}$，任何逐个枚举或 `next_permutation` 都完全不可行。',
      bullets: [
        '必须直接按字典序构造出目标回文，而不是枚举搜索。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '回文由前半 $H$ 单调决定，比较自然拆成 Case B 与 Case A',
      lead: '若奇频字母超过 $1$ 个则无回文排列直接返回 `""`；否则中位字符 $\\mu$ 唯一钉死，整串 $P(H) = H + \\mu? + \\text{rev}(H)$ 关于前半 $H$ 严格单调。合法解只有两类：Case B（$H = T_1$，靠中位或镜像胜出）与 Case A（$H > T_1$，取最小大于 $T_1$ 的前半）。',
      bullets: [
        '因为 $P(T_1)$ 严格小于一切 $H > T_1$ 对应的回文，Case B 一旦可行必然全局最优。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '最晚突破位贪心构造最小前半 $H > T_1$',
      lead: '若 Case B 不成，顺扫 $T_1$ 一边消耗 `half` 一边记录存在更大可用字符的最晚下标 `best`（中途断供即停）。重放至 `best` 填入最小大于 $T_1[\\text{best}]$ 的字符，剩余字符升序垫底得到 $H$，再镜像输出。',
      formula:
        'P(H) = H + \\mu? + \\text{rev}(H), \\qquad H = T_1[0..\\text{best}-1] + c_{\\min > T_1[\\text{best}]} + \\text{sort}(\\text{rem})',
      formulaCaption: '突破位越靠右，与 target 共享的前缀越长，字典序越贴近且严格更大。',
      bullets: [
        '每步至多检查 $26$ 个桶，总时间 $O(26n)$、辅助空间 $O(26)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: 'Case B 恰好等于 `target` 不算合法',
      detail: '题目要求**严格大于** `target`，当 `P(T1) == target`（如 `"abba"`）时必须落入 Case A 寻求前半突破。',
    },
    {
      label: '奇数长度必须先比中位再比镜像',
      detail: '在 Case B 下，仅当 $\\mu > \\text{target}[m]$ 或（$\\mu = \\text{target}[m]$ 且 $\\text{rev}(T_1) > T_2$）时才胜出。',
    },
    {
      label: '前缀断供时必须立刻停止向后找 `best`',
      detail: '若位置 $i$ 连 $T_1[i]$ 都无法提供，则更右侧的位置不可能维持完整前缀 $T_1[0..k-1]$，循环必须当即 `break`。',
    },
  ],
  statement: {
    description: [
      '给你两个等长小写字符串 `s` 和 `target`，返回 `s` 的所有回文排列中，字典序**严格大于** `target` 的最小字符串；若不存在返回空串 `""`。',
    ],
    examples: [
      { input: 's = "baba", target = "abba"', output: '"baab"', explanation: '回文排列为 `"abba"` 与 `"baab"`，严格大于 `"abba"` 的最小者为 `"baab"`。' },
      { input: 's = "aac", target = "abb"', output: '"aca"', explanation: '唯一回文排列为 `"aca"`，严格大于 `"abb"`。' },
      { input: 's = "abc", target = "abb"', output: '""', explanation: '奇频字母超过 $1$ 个，不存在回文排列。' },
    ],
    constraints: ['$1 \\le n = s.\\text{length} = \\text{target.length} \\le 300$', '`s` 和 `target` 仅由小写英文字母组成'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-28', placeholder: 'baba' },
    { key: 'target', label: 'target =', widthClass: 'w-28', placeholder: 'abba' },
  ],
  presets: [
    { id: 'ex1', label: 'Case A baba / abba', inputs: { s: 'baba', target: 'abba' }, expectedReturn: '"baab"' },
    { id: 'ex4', label: 'Case B aac / abb', inputs: { s: 'aac', target: 'abb' }, expectedReturn: '"aca"' },
    { id: 'ex3', label: '无回文 abc / abb', inputs: { s: 'abc', target: 'abb' }, expectedReturn: '""' },
  ],
  invalidMessage: '请输入两个等长（长度 1..12）的小写字母串 s 与 target。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func lexPalindromicPermutation(s string, target string) string {', 'entry'],
        ['    n := len(s); var cnt [26]int', 'initCnt'],
        ['    for i := 0; i < n; i++ { cnt[s[i]-\'a\']++ }', 'count'],
        ['    oddCnt, mu := 0, -1', 'oddCheck'],
        ['    for d := 0; d < 26; d++ { if cnt[d]%2 == 1 { oddCnt++; mu = d } }', 'oddLoop'],
        ['    if oddCnt > 1 { return "" }', 'retNoPal'],
        ['    m := n / 2; var half [26]int', 'buildHalf'],
        ['    for d := 0; d < 26; d++ { half[d] = cnt[d] / 2 }', 'fillHalf'],
        ['    if cand, ok := tryCaseB(half, mu, target); ok { return cand }', 'caseB'],
        ['    best := findLatestBreak(half, target[:m])', 'caseAScan'],
        ['    if best == -1 { return "" }', 'retNoBreak'],
        ['    H := buildHalfString(half, target[:m], best)', 'caseABuild'],
        ['    return mirrorPalindrome(H, mu, n%2 == 1)', 'retA'],
        ['}', 'close'],
      ],
      ['retNoPal', 'caseB', 'caseAScan', 'retNoBreak', 'retA']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def lexPalindromicPermutation(self, s: str, target: str) -> str:', 'entry'],
        ['        n = len(s); cnt = [0] * 26', 'initCnt'],
        ['        for ch in s: cnt[ord(ch) - 97] += 1', 'count'],
        ['        odd = [d for d in range(26) if cnt[d] % 2 == 1]', 'oddLoop'],
        ['        if len(odd) > 1: return ""', 'retNoPal'],
        ['        m = n // 2; half = [c // 2 for c in cnt]; mu = odd[0] if n % 2 else -1', 'fillHalf'],
        ['        if can_match(half, target[:m]) and mirror(target[:m], mu) > target:', 'caseB'],
        ['            return mirror(target[:m], mu)', 'retB'],
        ['        best = find_latest_break(half, target[:m])', 'caseAScan'],
        ['        if best == -1: return ""', 'retNoBreak'],
        ['        H = build_half(half, target[:m], best)', 'caseABuild'],
        ['        return mirror(H, mu)', 'retA'],
      ],
      ['retNoPal', 'caseB', 'caseAScan', 'retNoBreak', 'retA']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    string lexPalindromicPermutation(string s, string target) {', 'entry'],
        ['        int n = s.size(); array<int, 26> cnt{};', 'initCnt'],
        ['        for (char c : s) cnt[c - \'a\']++;', 'count'],
        ['        int oddCnt = 0, mu = -1;', 'oddCheck'],
        ['        for (int d = 0; d < 26; d++) if (cnt[d] % 2) { oddCnt++; mu = d; }', 'oddLoop'],
        ['        if (oddCnt > 1) return "";', 'retNoPal'],
        ['        int m = n / 2; array<int, 26> half{};', 'buildHalf'],
        ['        for (int d = 0; d < 26; d++) half[d] = cnt[d] / 2;', 'fillHalf'],
        ['        if (auto res = tryCaseB(half, mu, target); !res.empty()) return res;', 'caseB'],
        ['        int best = findLatestBreak(half, target.substr(0, m));', 'caseAScan'],
        ['        if (best == -1) return "";', 'retNoBreak'],
        ['        string H = buildHalf(half, target.substr(0, m), best);', 'caseABuild'],
        ['        return mirror(H, mu, n % 2 == 1);', 'retA'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['retNoPal', 'caseB', 'caseAScan', 'retNoBreak', 'retA']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public String lexPalindromicPermutation(String s, String target) {', 'entry'],
        ['        int n = s.length(); int[] cnt = new int[26];', 'initCnt'],
        ['        for (int i = 0; i < n; i++) cnt[s.charAt(i) - \'a\']++;', 'count'],
        ['        int oddCnt = 0, mu = -1;', 'oddCheck'],
        ['        for (int d = 0; d < 26; d++) if (cnt[d] % 2 == 1) { oddCnt++; mu = d; }', 'oddLoop'],
        ['        if (oddCnt > 1) return "";', 'retNoPal'],
        ['        int m = n / 2; int[] half = new int[26];', 'buildHalf'],
        ['        for (int d = 0; d < 26; d++) half[d] = cnt[d] / 2;', 'fillHalf'],
        ['        String bRes = tryCaseB(half, mu, target); if (!bRes.isEmpty()) return bRes;', 'caseB'],
        ['        int best = findLatestBreak(half, target.substring(0, m));', 'caseAScan'],
        ['        if (best == -1) return "";', 'retNoBreak'],
        ['        String H = buildHalf(half, target.substring(0, m), best);', 'caseABuild'],
        ['        return mirror(H, mu, n % 2 == 1);', 'retA'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['retNoPal', 'caseB', 'caseAScan', 'retNoBreak', 'retA']
    ),
  ],
  generateTrace(inputs) {
    const s = parseLowerString(inputs.s, { minLen: 1, maxLen: 12 });
    const target = parseLowerString(inputs.target, { minLen: 1, maxLen: 12 });
    if (!s || !target || s.length !== target.length) return [];

    const n = s.length;
    const m = Math.floor(n / 2);
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '前半 / 扫描位', tone: 'sky' },
      { label: '突破位 / 失败原因', tone: 'pink' },
      { label: '合法回文答案', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s="${s}", target="${target}"`,
          caption: `传入 \`s = "${s}"\` 与 \`target = "${target}"\`，求严格大于 \`target\` 的最小回文排列。`,
          vars: [
            { name: 's', value: fmtStr(s), changed: true },
            { name: 'target', value: fmtStr(target), changed: true },
          ],
        },
        {
          equationLabel: '函数入口',
          equationTex: `s = \\text{"${s}"},\\quad \\text{target} = \\text{"${target}"}`,
          sequence: seqFromStr(target, (_, idx) => ({ sub: `t[${idx}]` })),
          cards: [
            metricCard('可用字符 s', s, 'sky'),
            metricCard('目标下界', target, 'neutral'),
          ],
        },
        { legend, badges: [{ label: 'm=n/2', value: String(m), tone: 'neutral' }] }
      )
    );

    const cnt = new Array<number>(26).fill(0);
    for (const ch of s) cnt[ch.charCodeAt(0) - 97]++;
    let oddCnt = 0;
    let mu = -1;
    for (let d = 0; d < 26; d++) {
      if (cnt[d] % 2 === 1) {
        oddCnt++;
        mu = d;
      }
    }

    if (oddCnt > 1) {
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'retNoPal',
            inlay: `oddCnt=${oddCnt} > 1 -> return ""`,
            caption: `统计频次发现有 $${oddCnt} > 1$ 个奇频字母，\`s\` 根本不存在任何回文排列，返回空串 \`""\`。`,
            vars: [
              { name: 'oddCnt', value: String(oddCnt), changed: true, tone: 'pink' },
              { name: 'return', value: '""', changed: true, tone: 'pink' },
            ],
            returnValue: '""',
          },
          {
            equationLabel: '奇偶性判定失败',
            equationTex: `\\text{oddCnt} = ${oddCnt} > 1 \\implies \\text{return } \\text{""}`,
            sequence: seqFromStr(s, (ch) => ({
              sub: `×${cnt[ch.charCodeAt(0) - 97]}`,
              tone: cnt[ch.charCodeAt(0) - 97] % 2 === 1 ? 'pink' : 'neutral',
            })),
            cards: [metricCard('奇频字母数', String(oddCnt), 'pink', '最多允许 1 个')],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: '""', tone: 'pink' }] }
        )
      );
      return frames;
    }

    const half = cnt.map((c) => Math.floor(c / 2));
    const halfDesc = half
      .map((c, d) => (c > 0 ? `${String.fromCharCode(97 + d)}×${c}` : null))
      .filter((x): x is string => x !== null)
      .join(' ');
    const muChar = mu >= 0 ? String.fromCharCode(97 + mu) : '';
    const T1 = target.slice(0, m);
    const T2 = n % 2 === 1 ? target.slice(m + 1) : target.slice(m);
    const tmid = n % 2 === 1 ? target.charCodeAt(m) - 97 : -1;

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '折半多重集',
          lineKey: 'fillHalf',
          inlay: `half={${halfDesc || '空'}}, mu=${muChar || '无'}`,
          caption: `奇频字母检查通过：前半多重集 \`half = {${halfDesc || '空'}}\`${muChar ? `，中位唯一钉死为 \`'${muChar}'\`` : '（偶长度无中位）'}。`,
          vars: [
            { name: 'half', value: halfDesc || '∅', changed: true, tone: 'sky' },
            { name: 'mu', value: muChar ? `'${muChar}'` : 'none', tone: 'pink' },
            { name: 'T1', value: fmtStr(T1) },
          ],
        },
        {
          equationLabel: '问题折半到前半多重集',
          equationTex: `T_1 = \\text{"${T1}"},\\quad \\mu = \\text{"${muChar || '-'}"}`,
          sequence: seqFromStr(target, (_, idx) => ({
            sub: idx < m ? 'T1' : n % 2 === 1 && idx === m ? 'mid' : 'T2',
            tone: idx < m ? 'sky' : n % 2 === 1 && idx === m ? 'pink' : 'neutral',
          })),
          cards: [
            metricCard('前半 half', halfDesc || '∅', 'sky'),
            metricCard('钉死中位 μ', muChar || '无', 'pink'),
          ],
        },
        { legend, badges: [{ label: 'T1', value: T1 || '""', tone: 'sky' }] }
      )
    );

    // Case B
    const remB = [...half];
    let okB = true;
    for (let i = 0; i < T1.length; i++) {
      const d = T1.charCodeAt(i) - 97;
      if (remB[d] === 0) {
        okB = false;
        break;
      }
      remB[d]--;
    }
    const revT1 = Array.from(T1).reverse().join('');
    const candB = T1 + muChar + revT1;
    const winB =
      okB &&
      (n % 2 === 1 ? mu > tmid || (mu === tmid && revT1 > T2) : revT1 > T2);

    if (winB) {
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'caseB',
            inlay: `Case B 胜出 -> "${candB}"`,
            caption: `Case B：\`half\` 恰好拼出 \`T1 = "${T1}"\`，且镜像回文 \`"${candB}" > "${target}"\`，直接返回全局最优解！`,
            vars: [
              { name: 'candB', value: fmtStr(candB), changed: true, tone: 'emerald' },
              { name: 'return', value: fmtStr(candB), changed: true, tone: 'emerald' },
            ],
            returnValue: fmtStr(candB),
          },
          {
            equationLabel: 'Case B 直接命中',
            equationTex: `P(T_1) = \\text{"${candB}"} > \\text{"${target}"} \\implies \\text{return}`,
            sequence: seqFromStr(candB, (_, idx) => ({
              sub: `[${idx}]`,
              tone: 'emerald',
            })),
            cards: [
              metricCard('候选 P(T1)', candB, 'emerald'),
              metricCard('比较结果', `${candB} > ${target}`, 'emerald'),
            ],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: fmtStr(candB), tone: 'emerald' }] }
        )
      );
      return frames;
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: 'Case B 淘汰',
          lineKey: 'caseB',
          inlay: okB ? `"${candB}" <= "${target}"` : `half 无法拼出 T1="${T1}"`,
          caption: okB
            ? `Case B 虽能照抄 \`T1\` 拼出 \`"${candB}"\`，但未严格大于 \`"${target}"\`，转入 Case A 找前半最晚突破位。`
            : `Case B 无法从 \`half\` 完整消耗 \`T1 = "${T1}"\`，转入 Case A 寻找最晚突破位。`,
          vars: [{ name: 'caseB', value: 'fail', changed: true, tone: 'pink' }],
        },
        {
          equationLabel: 'Case B 未胜出，进入 Case A',
          equationTex: okB
            ? `P(T_1) = \\text{"${candB}"} \\le \\text{"${target}"}`
            : `T_1 \\text{ 无法由 half 拼出}`,
          sequence: seqFromStr(target, (_, idx) => ({
            sub: idx < m ? 'T1' : '后段',
            tone: idx < m ? 'sky' : 'neutral',
          })),
          cards: [metricCard('Case B', okB ? `${candB} <= ${target}` : 'T1 断供', 'pink')],
        },
        { legend }
      )
    );

    // Case A scan
    let best = -1;
    const remA = [...half];
    for (let i = 0; i < m; i++) {
      const ti = T1.charCodeAt(i) - 97;
      let hasLarger = false;
      for (let d = ti + 1; d < 26; d++) {
        if (remA[d] > 0) {
          hasLarger = true;
          break;
        }
      }
      if (hasLarger) best = i;
      const canCopy = remA[ti] > 0;

      frames.push(
        makeLinearFrame(
          {
            stage: 'PHASE2',
            stageLabel: `扫描 i = ${i}`,
            lineKey: 'caseAScan',
            inlay: `i=${i}, best=${best}${canCopy ? '' : ' (断供停)'}`,
            caption: hasLarger
              ? `位置 $i = ${i}$ 存在大于 \`'${T1[i]}'\` 的可用字符，更新最晚突破位 \`best = ${i}\`${canCopy ? '，继续照抄' : '，随后前缀断供停止'}。`
              : `位置 $i = ${i}$ 无大于 \`'${T1[i]}'\` 的字符，\`best\` 保持 $${best}$${canCopy ? '，消耗字符继续' : '，且前缀断供停止'}。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'best', value: String(best), changed: hasLarger, tone: best >= 0 ? 'pink' : 'neutral' },
            ],
          },
          {
            equationLabel: `Case A 扫描 T1[${i}]`,
            equationTex: `\\text{best} = ${best}`,
            sequence: seqFromStr(T1, (_, idx) => ({
              sub: `[${idx}]`,
              tone: idx === best ? 'pink' : idx === i ? 'sky' : 'neutral',
              pointer: idx === i ? 'i' : idx === best ? 'best' : undefined,
            })),
            cards: [
              metricCard('当前位', `T1[${i}] = '${T1[i]}'`, 'sky'),
              metricCard('最晚突破位 best', String(best), best >= 0 ? 'pink' : 'neutral'),
            ],
          },
          { legend, badges: [{ label: 'best', value: String(best), tone: 'pink' }] }
        )
      );

      if (!canCopy) break;
      remA[ti]--;
    }

    if (best === -1) {
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'retNoBreak',
            inlay: 'best = -1 -> return ""',
            caption: '不存在任何可突破位置，所有回文排列都不大于 `target`，返回空串 `""`。',
            vars: [{ name: 'return', value: '""', changed: true, tone: 'pink' }],
            returnValue: '""',
          },
          {
            equationLabel: '无更大回文排列',
            equationTex: '\\text{best} = -1 \\implies \\text{return } \\text{""}',
            sequence: seqFromStr(target, () => ({ tone: 'neutral' })),
            cards: [metricCard('最终结果', '""', 'pink', '无解')],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: '""', tone: 'pink' }] }
        )
      );
      return frames;
    }

    const remBuild = [...half];
    for (let i = 0; i < best; i++) remBuild[T1.charCodeAt(i) - 97]--;
    let chosen = T1.charCodeAt(best) - 97 + 1;
    while (remBuild[chosen] === 0) chosen++;
    remBuild[chosen]--;
    let tail = '';
    for (let d = 0; d < 26; d++) {
      tail += String.fromCharCode(97 + d).repeat(remBuild[d]);
    }
    const H = T1.slice(0, best) + String.fromCharCode(97 + chosen) + tail;
    const ans = H + muChar + Array.from(H).reverse().join('');

    frames.push(
      makeLinearFrame(
        {
          stage: 'ITER',
          stageLabel: '构造前半 H',
          lineKey: 'caseABuild',
          inlay: `H = "${H}"`,
          caption: `在突破位 \`best = ${best}\` 填入最小大字符 \`'${String.fromCharCode(97 + chosen)}'\`，其余升序垫底得到前半 \`H = "${H}"\`。`,
          vars: [
            { name: 'best', value: String(best), tone: 'pink' },
            { name: 'c', value: `'${String.fromCharCode(97 + chosen)}'`, changed: true, tone: 'pink' },
            { name: 'H', value: fmtStr(H), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '构造最优前半 H',
          equationTex: `H = \\text{"${T1.slice(0, best)}"} + \\text{'${String.fromCharCode(97 + chosen)}'} + \\text{"${tail}"} = \\text{"${H}"}`,
          sequence: seqFromStr(H, (_, idx) => ({
            sub: idx === best ? '突破' : `[${idx}]`,
            tone: idx === best ? 'pink' : 'sky',
            pointer: idx === best ? 'best' : undefined,
          })),
          cards: [metricCard('前半 H', H, 'sky')],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'retA',
          inlay: `return "${ans}"`,
          caption: `将前半 \`"${H}"\` 镜像补齐，返回严格大于 \`"${target}"\` 的最小回文排列 \`"${ans}"\`。`,
          vars: [{ name: 'ans', value: fmtStr(ans), changed: true, tone: 'emerald' }],
          returnValue: fmtStr(ans),
        },
        {
          equationLabel: '镜像输出答案',
          equationTex: `\\text{return } \\text{"${ans}"}`,
          sequence: seqFromStr(ans, (_, idx) => ({
            sub: `[${idx}]`,
            tone: idx === best || idx === n - 1 - best ? 'pink' : 'emerald',
          })),
          cards: [metricCard('最终回文', ans, 'emerald', `> ${target}`)],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: fmtStr(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3736 最小操作次数使数组元素相等 III
// ---------------------------------------------------------------------------
const spec3736: V2ProblemSpec = {
  id: 3736,
  archetype: '单向极值对齐',
  triggerCue:
    '看到「每次只能把单个元素 $+1$，求使所有元素相等的最少步数」，立刻锁定**单向棘轮目标必为最大值**：答案就是 $\\sum (\\max - a_i) = n \\cdot \\max - \\sum a_i$。',
  summary:
    '由于元素只能增加不能减少，共同目标值至少为初始最大值 `mx`；总代价 $n \\cdot T - \\sum a_i$ 随 $T$ 严格递增，故最优必取 $T = \\text{mx}$，一趟求最大值与总和即可。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每步挑最小值 $+1$ 逐步模拟为什么低效？',
      lead: '逐格模拟每步都要扫描最小值，耗时 $O(\\text{ans} \\cdot n)$；一旦值域扩大就会迅速超时。',
      bullets: [
        '各元素之间互相独立，总步数只取决于最终共同目标值 $T$，与先加谁后加谁无关。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '只能 $+1$ 把可行目标值钉死在 $[\\max, +\\infty)$',
      lead: '任何元素都不能下降，因此共同目标 $T$ 必须满足 $T \\ge \\max(\\text{nums})$；而总代价 $f(T) = n \\cdot T - \\sum a_i$ 斜率为 $n > 0$，严格递增。',
      bullets: [
        '对比 453（只能减 $\\to$ 贴 $\\min$）与 462（可加可减 $\\to$ 中位数），单侧线性代价的极小点永远贴在可行域端点。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一趟扫描求 `mx` 与 `sum`，$O(n)$ 直接套闭式公式',
      lead: '一次遍历同步维护最大值 `mx` 与元素总和 `s`，最后直接返回 `len(nums) * mx - s`。',
      formula:
        '\\text{ans} = \\sum_{i=0}^{n-1} (\\max - a_i) = n \\cdot \\max - \\sum_{i=0}^{n-1} a_i',
      formulaCaption: '无需排序、无需 DP，一遍扫描即可完成全部计算。',
      bullets: [
        '单元素或全相等数组自然给出 `n * mx - n * mx = 0`，无需额外特判。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '切忌套用 462 的中位数结论',
      detail: '462 允许加减双向移动所以取中位数；本题只能 $+1$，任何低于最大值的目标都不可达。',
    },
    {
      label: '与 453 的极值方向区分清楚',
      detail: '453 等价于单元素 $-1$ 故向 $\\min$ 对齐；本题是单元素 $+1$ 故向 $\\max$ 对齐。',
    },
    {
      label: '数值范围扩大时的溢出习惯',
      detail: '本题 $n, \\text{nums}[i] \\le 100$ 答案至多 $9900$，`int` 安全；若值域放宽需转 $64$ 位整型。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 `nums`。每一步操作可将任意单个元素增加 $1$，返回使所有元素相等所需的最小总操作次数。',
    ],
    examples: [
      { input: 'nums = [2, 1, 3]', output: '3', explanation: '统一补到最大值 $3$：$2 \\to 3$ 需 $1$ 步，$1 \\to 3$ 需 $2$ 步，共 $3$ 步。' },
      { input: 'nums = [4, 4, 5]', output: '2', explanation: '两个 $4$ 各加 $1$ 到 $5$，共 $2$ 步。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 100$', '$1 \\le \\text{nums}[i] \\le 100$'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '2,1,3' }],
  presets: [
    { id: 'ex1', label: '例1 [2,1,3]', inputs: { nums: '2,1,3' }, expectedReturn: '3' },
    { id: 'ex2', label: '例2 [4,4,5]', inputs: { nums: '4,4,5' }, expectedReturn: '2' },
    { id: 'edge', label: '全等 [7,7,7]', inputs: { nums: '7,7,7' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1 到 14 个正整数，用逗号分隔，例如 2,1,3。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func minMoves(nums []int) int {', 'entry'],
        ['    mx, s := 0, 0', 'init'],
        ['    for _, x := range nums {', 'loop'],
        ['        if x > mx { mx = x }', 'updMax'],
        ['        s += x', 'accSum'],
        ['    }', 'endLoop'],
        ['    return len(nums)*mx - s', 'return'],
        ['}', 'close'],
      ],
      ['init', 'updMax', 'accSum', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def minMoves(self, nums: List[int]) -> int:', 'entry'],
        ['        mx = s = 0', 'init'],
        ['        for x in nums:', 'loop'],
        ['            if x > mx: mx = x', 'updMax'],
        ['            s += x', 'accSum'],
        ['        return len(nums) * mx - s', 'return'],
      ],
      ['init', 'updMax', 'accSum', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int minMoves(vector<int>& nums) {', 'entry'],
        ['        int mx = 0, s = 0;', 'init'],
        ['        for (int x : nums) {', 'loop'],
        ['            mx = max(mx, x);', 'updMax'],
        ['            s += x;', 'accSum'],
        ['        }', 'endLoop'],
        ['        return (int)nums.size() * mx - s;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['init', 'updMax', 'accSum', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int minMoves(int[] nums) {', 'entry'],
        ['        int mx = 0, s = 0;', 'init'],
        ['        for (int x : nums) {', 'loop'],
        ['            mx = Math.max(mx, x);', 'updMax'],
        ['            s += x;', 'accSum'],
        ['        }', 'endLoop'],
        ['        return nums.length * mx - s;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['init', 'updMax', 'accSum', 'return']
    ),
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 14, minVal: 1, maxVal: 1000 });
    if (!nums) return [];

    const n = nums.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前扫描元素', tone: 'sky' },
      { label: '当前最大值 mx', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 ${fmtArr(nums)}，一趟扫描求出最大值 \`mx\` 与总和 \`s\`，套用 $n \\cdot \\text{mx} - s$。`,
          vars: [{ name: 'nums', value: fmtArr(nums), changed: true }],
        },
        {
          equationLabel: '函数入口',
          equationTex: '\\text{ans} = n \\cdot \\max(\\text{nums}) - \\sum \\text{nums}',
          sequence: seqFromNums(nums),
          cards: [metricCard('元素个数 n', String(n), 'sky')],
        },
        { legend }
      )
    );

    let mx = 0;
    let mxIdx = -1;
    let s = 0;

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'mx = 0, s = 0',
          caption: '初始化最大值 `mx = 0`、总和 `s = 0`。',
          vars: [
            { name: 'mx', value: '0', changed: true, tone: 'emerald' },
            { name: 's', value: '0', changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '初始化变量',
          equationTex: '\\text{mx} = 0,\\quad s = 0',
          sequence: seqFromNums(nums),
          cards: [
            metricCard('最大值 mx', '0', 'emerald'),
            metricCard('元素总和 s', '0', 'sky'),
          ],
        },
        { legend }
      )
    );

    for (let i = 0; i < n; i++) {
      const x = nums[i];
      const beat = x > mx;
      if (beat) {
        mx = x;
        mxIdx = i;
      }
      s += x;

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `i = ${i}`,
            lineKey: beat ? 'updMax' : 'accSum',
            inlay: `x=${x}, mx=${mx}, s=${s}`,
            caption: `扫描 \`nums[${i}] = ${x}\`：${beat ? `刷新 \`mx = ${mx}\`，` : ''}累加总和得 \`s = ${s}\`。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'x', value: String(x) },
              { name: 'mx', value: String(mx), changed: beat, tone: 'emerald' },
              { name: 's', value: String(s), changed: true, tone: 'sky' },
            ],
          },
          {
            equationLabel: `累加下标 ${i}`,
            equationTex: `\\text{mx} = ${mx},\\quad s = ${s}`,
            sequence: seqFromNums(nums, (_, idx) => {
              if (idx === mxIdx) return { sub: 'max', tone: 'emerald', pointer: idx === i ? 'i' : undefined };
              if (idx === i) return { tone: 'sky', pointer: 'i' };
              return {};
            }),
            cards: [
              metricCard('最大值 mx', String(mx), 'emerald'),
              metricCard('总和 s', String(s), 'sky'),
            ],
          },
          {
            legend,
            badges: [
              { label: 'mx', value: String(mx), tone: 'emerald' },
              { label: 's', value: String(s), tone: 'sky' },
            ],
          }
        )
      );
    }

    const ans = n * mx - s;
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `将每个元素补齐到目标值 $${mx}$，总操作次数为 $${n} \\times ${mx} - ${s} = ${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '返回最少操作次数',
          equationTex: `\\text{return } ${n} \\times ${mx} - ${s} = ${ans}`,
          sequence: seqFromNums(nums, (v) => ({
            sub: `+${mx - v}`,
            tone: v === mx ? 'emerald' : 'sky',
          })),
          cards: [
            metricCard('统一目标值', String(mx), 'emerald'),
            metricCard('最少操作次数', String(ans), 'emerald', `${n}×${mx} - ${s}`),
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

export const groupBSpecs: Record<number, V2ProblemSpec> = {
  3517: spec3517,
  3727: spec3727,
  3732: spec3732,
  3734: spec3734,
  3736: spec3736,
};
