import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  fmtIntArr,
  mathFrame,
  parseIntList,
  parseIntStrict,
} from './shared.ts';

// ---------------------------------------------------------------------------
// #3718. 缺失的最小倍数 (Smallest Missing Multiple of K)
// ---------------------------------------------------------------------------
const spec3718: V2ProblemSpec = {
  id: 3718,
  archetype: '哈希集合 + 倍数探缺',
  triggerCue: '看到「找不在数组中的最小正 $k$ 倍数」，优先想到**哈希集合 $O(1)$ 判存 + 从 $k$ 起以步长 $k$ 递增探缺**，由鸽笼原理至多 $n+1$ 步必终止。',
  summary: '将 $\\text{nums}$ 载入哈希集合 $\\text{seen}$，从 $m = k$ 开始按 $+k$ 步进探测，首次满足 $m \\notin \\text{seen}$ 的倍数即为答案。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每枚举一个倍数都线性扫一遍数组为什么低效？',
      lead: '从 $m = k$ 起步进测试时，若每次都在长度为 $n$ 的数组里线性查找 $m$，最坏走 $n+1$ 轮，时间复杂度退化为 $O(n^2)$。',
      bullets: [
        '所有非 $k$ 的倍数都是噪声，真正的瓶颈只在于重复执行成员查询「$m \\in \\text{nums}$」。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '鸽笼原理保证答案不超过 $(n+1)k$',
      lead: '数组仅有 $n$ 个元素，至多占满前 $n$ 个正倍数 $k, 2k, \\dots, nk$；因此在 $k, 2k, \\dots, (n+1)k$ 这 $n+1$ 个候选中必存在缺失。',
      bullets: [
        '只要用哈希集合把单次存在性查询降到均摊 $O(1)$，循环轮数就有严格线性上界 $n+1$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '建集合 + 以步长 $k$ 探缺，严格 $O(n)$ 终止',
      lead: '先建 `seen = set(nums)`，令 `m = k`；只要 `seen[m]` 为真就令 `m += k`，跳出循环时返回 `m`。',
      formula: '\\text{ans} = k \\cdot \\min\\{\\,t \\ge 1 \\mid t \\cdot k \\notin \\text{nums}\\,\\} \\le (n + 1)k',
      formulaCaption: '复杂度完全取决于元素个数 $n$ 而与值域上限无关。',
      bullets: [
        '时间复杂度 $O(n)$，空间复杂度 $O(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '答案可以大于数组值域上限',
      detail: '例如 `nums = [100], k = 100` 时答案是 `200`，不可把枚举上限错误写死在 $100$。',
    },
    {
      label: '要求正整数倍数',
      detail: '$0$ 不是正整数倍数，探针必须从 $m = k$ 开始而非 $0$。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 $\\text{nums}$ 和一个正整数 $k$，请返回从 $\\text{nums}$ 中缺失的、最小的正整数 $k$ 的倍数。',
    ],
    examples: [
      { input: 'nums = [8,2,3,4,6], k = 2', output: '10', explanation: '$2,4,6,8$ 均存在，最小缺失的 $2$ 的倍数为 $10$。' },
      { input: 'nums = [1,4,7,10,15], k = 5', output: '5', explanation: '$5$ 本身就不在数组中。' },
    ],
    constraints: ['$1 \\le |\\text{nums}| \\le 100$', '$1 \\le \\text{nums}[i], k \\le 100$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '8, 2, 3, 4, 6', maxLength: 48 },
    { key: 'k', label: 'k =', widthClass: 'w-14', placeholder: '2', maxLength: 3 },
  ],
  presets: [
    { id: 'ex1', label: '[8,2,3,4,6], k=2 -> 10', inputs: { nums: '8, 2, 3, 4, 6', k: '2' }, expectedReturn: '10' },
    { id: 'ex2', label: '[1,4,7,10,15], k=5 -> 5', inputs: { nums: '1, 4, 7, 10, 15', k: '5' }, expectedReturn: '5' },
    { id: 'edge', label: '[3,6,9], k=3 -> 12 (满槽)', inputs: { nums: '3, 6, 9', k: '3' }, expectedReturn: '12' },
  ],
  invalidMessage: '请输入 1 到 12 个范围在 1 到 100 的正整数 nums，以及 1 到 100 的正整数 k。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 6, 8],
      lineMap: { entry: 1, init: 2, build: 3, probe: 6, ret: 8 },
      code: `func missingMultiple(nums []int, k int) int {
    seen := make(map[int]bool, len(nums))
    for _, x := range nums { seen[x] = true }
    m := k
    for seen[m] {
        m += k
    }
    return m
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 6, 7],
      lineMap: { entry: 2, init: 3, build: 3, probe: 6, ret: 7 },
      code: `class Solution:
    def missingMultiple(self, nums: List[int], k: int) -> int:
        seen = set(nums)
        m = k
        while m in seen:
            m += k
        return m`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [4, 6, 7],
      lineMap: { entry: 3, init: 4, build: 4, probe: 6, ret: 7 },
      code: `class Solution {
public:
    int missingMultiple(vector<int>& nums, int k) {
        unordered_set<int> seen(nums.begin(), nums.end());
        int m = k;
        while (seen.count(m)) m += k;
        return m;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 6, 7],
      lineMap: { entry: 2, init: 3, build: 4, probe: 6, ret: 7 },
      code: `class Solution {
    public int missingMultiple(int[] nums, int k) {
        Set<Integer> seen = new HashSet<>();
        for (int x : nums) seen.add(x);
        int m = k;
        while (seen.contains(m)) m += k;
        return m;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums ?? '', { minLen: 1, maxLen: 12, minVal: 1, maxVal: 100 });
    const k = parseIntStrict(inputs.k ?? '', 1, 100);
    if (!nums || k === null) return [];

    const frames: V2TraceFrame[] = [];
    const seen = new Set(nums);
    const setStr = `{${Array.from(seen).sort((a, b) => a - b).join(', ')}}`;
    const legend: V2TraceFrame['legend'] = [
      { label: '已存在于集合的倍数', tone: 'pink' },
      { label: '首个缺失倍数（答案）', tone: 'emerald' },
      { label: 'k 的倍数元素', tone: 'sky' },
    ];

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `nums = ${fmtIntArr(nums)}, k = ${k}`,
          caption: `传入数组 $${fmtIntArr(nums)}$ 与步长 $k = ${k}$，寻找最小缺失正倍数。`,
          vars: [
            { name: 'nums', value: fmtIntArr(nums), changed: true, tone: 'sky' },
            { name: 'k', value: String(k), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '候选倍数序列',
          equationTex: `m \\in \\{${k}, ${2 * k}, ${3 * k}, \\dots, ${(nums.length + 1) * k}\\}`,
          sequence: nums.map((v) => ({
            value: String(v),
            sub: v % k === 0 ? `${v / k}k` : '非倍数',
            tone: v % k === 0 ? 'sky' : 'neutral',
          })),
          cards: [
            { label: '步长 k', value: String(k), tone: 'sky' },
            { label: '鸽笼上界', value: String((nums.length + 1) * k) },
          ],
        },
        { legend, badges: [{ label: 'k', value: String(k), tone: 'sky' }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '建哈希集',
          lineKey: 'build',
          inlay: `seen = ${setStr}, m = ${k}`,
          caption: `将全部元素存入哈希集合 $\\text{seen} = ${setStr}$，初始化探针 $m = ${k}$。`,
          vars: [
            { name: 'seen', value: setStr, changed: true },
            { name: 'm', value: String(k), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '初始化 O(1) 成员集合',
          equationTex: `m = ${k}, \\quad \\text{seen} = \\{${Array.from(seen).sort((a, b) => a - b).join(', ')}\\}`,
          sequence: nums.map((v, idx) => ({
            value: String(v),
            sub: `[${idx}]`,
            tone: v % k === 0 ? 'sky' : 'neutral',
          })),
          cards: [
            { label: 'seen 集合', value: setStr, tone: 'sky' },
            { label: '当前倍数 m', value: String(k), tone: 'sky' },
          ],
        },
        { legend, badges: [{ label: 'm', value: String(k), tone: 'sky' }] }
      )
    );

    let m = k;
    const probed: number[] = [];
    while (seen.has(m)) {
      const hit = m;
      probed.push(hit);
      m += k;
      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `存在 ${hit}`,
            lineKey: 'probe',
            inlay: `${hit} in seen -> m = ${m}`,
            caption: `倍数 $${hit} \\in \\text{seen}$ 已出现，步进 $+${k}$ 将探针推进至 $m = ${m}$。`,
            vars: [
              { name: 'hit', value: String(hit), tone: 'pink' },
              { name: 'm', value: String(m), changed: true, tone: 'sky' },
            ],
          },
          {
            equationLabel: '命中已存在倍数，步进 +k',
            equationTex: `${hit} \\in \\text{seen} \\implies m \\leftarrow ${hit} + ${k} = ${m}`,
            sequence: [...probed, m].map((v, idx, arr) => ({
              value: String(v),
              sub: `${v / k}k`,
              tone: idx === arr.length - 1 ? 'sky' : 'pink',
              pointer: idx === arr.length - 1 ? 'm' : '存在',
            })),
            cards: [
              { label: '已测存在', value: probed.join(', '), tone: 'pink' },
              { label: '下一候选 m', value: String(m), tone: 'sky' },
            ],
          },
          { legend, badges: [{ label: 'm', value: String(m), tone: 'sky' }] }
        )
      );
    }

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${m}`,
          caption: `$${m} \\notin \\text{seen}$，找到缺失的最小 $${k}$ 倍数 $${m}$！`,
          vars: [{ name: 'm', value: String(m), changed: true, tone: 'emerald' }],
          returnValue: String(m),
        },
        {
          equationLabel: '找到最小缺失倍数',
          equationTex: `${m} \\notin \\text{seen} \\implies \\text{return } ${m}`,
          sequence: [...probed, m].map((v, idx, arr) => ({
            value: String(v),
            sub: `${v / k}k`,
            tone: idx === arr.length - 1 ? 'emerald' : 'pink',
            pointer: idx === arr.length - 1 ? '缺失!' : '存在',
          })),
          cards: [
            { label: 'seen 集合', value: setStr },
            { label: '返回结果', value: String(m), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(m), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3720. 大于目标字符串的最小字典序排列
// ---------------------------------------------------------------------------
const spec3720: V2ProblemSpec = {
  id: 3720,
  archetype: '26 桶计数 + 最晚突破位贪心',
  triggerCue: '看到「用字符串 $s$ 的字符重排，构造严格大于 $\\text{target}$ 的最小字典序串」，优先想到**26 桶计数正扫最长可照抄前缀 + 倒扫寻找最晚突破位**。',
  summary: '先用 26 桶统计 $s$ 字符存量，正扫尽量照抄 $\\text{target}$ 前缀；再从最右可行位倒扫回退归还字符，找到首个存在大于 $\\text{target}[j]$ 字符的突破位，其余字符升序垫底。',
  timeTex: 'O(n |\\Sigma|)',
  spaceTex: 'O(|\\Sigma|)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举全部排列或反复求 `next_permutation` 为什么超时？',
      lead: '字符串长度 $n \\le 300$，排列总数高达 $O(n!)$，即使跳过重复字符也会轻松超过 $10^{80}$，必须直接按位构造。',
      bullets: [
        '等长字符串比较字典序只看第一个不同位置（称为突破位 $j$）。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '突破位越靠右，构造出的排列字典序越小',
      lead: '若在位置 $j$ 突破（前缀 $[0..j-1]$ 完全照抄 $\\text{target}$，第 $j$ 位填最小的大于 $\\text{target}[j]$ 的可用字符，后缀升序铺底），则突破位 $j$ 越晚，前缀贴合越长，整体字典序严格越小。',
      bullets: [
        '前缀能否照抄具有单调性：从左往右消耗 26 桶频次，一旦某字符存量为 $0$ 便无法再往右照抄。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '正扫求最长可抄前缀 `jForm`，倒扫归还找最晚突破位',
      lead: '正扫消耗得最长可照抄长度 `jForm`；若 `jForm == n` 先归还 `target[n-1]`（避免等于而非严格大于）；随后倒扫 $j$，查是否存在 $> \\text{target}[j]$ 的剩余字符，首个命中处立刻拼出唯一最优解。',
      formula: 'C_j = \\text{target}[0..j-1] + \\min\\{c \\in \\text{rem} : c > \\text{target}[j]\\} + \\text{sort}\\!\\uparrow(\\text{rest})',
      formulaCaption: '每步至多扫描 $26$ 个字母桶，总时间 $O(26n)$、空间 $O(26)$。',
      bullets: [
        '若倒扫回下标 $0$ 仍找不到可用大字符，说明 $s$ 的最大排列仍 $\\le \\text{target}$，返回空串 `""`。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须「严格」大于',
      detail: '当 `jForm == n` 时（如示例 3 `s = "baba", target = "bbaa"`），全照抄只得到等于 `target` 的串，必须先归还 `target[n-1]` 再从 `n-1` 倒扫。',
    },
    {
      label: '回退时别漏归还字符',
      detail: '位置 $j$ 无法突破而左移至 $j-1$ 前，务必将此前照抄消耗掉的 `target[j-1]` 还回频次桶 `freq`。',
    },
  ],
  statement: {
    description: [
      '给你两个长度均为 $n$ 且仅由小写英文字母组成的字符串 $s$ 和 $\\text{target}$。',
      '返回 $s$ 的字典序最小且严格大于 $\\text{target}$ 的排列；如果不存在，返回空字符串 `""`。',
    ],
    examples: [
      { input: 's = "abc", target = "bba"', output: '"bca"' },
      { input: 's = "leet", target = "code"', output: '"eelt"' },
      { input: 's = "baba", target = "bbaa"', output: '""' },
    ],
    constraints: ['$1 \\le |s| = |\\text{target}| \\le 300$', '仅包含小写英文字母'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-28', placeholder: 'abc', maxLength: 10 },
    { key: 'target', label: 'target =', widthClass: 'w-28', placeholder: 'bba', maxLength: 10 },
  ],
  presets: [
    { id: 'ex1', label: 'abc > bba -> "bca"', inputs: { s: 'abc', target: 'bba' }, expectedReturn: '"bca"' },
    { id: 'ex2', label: 'leet > code -> "eelt"', inputs: { s: 'leet', target: 'code' }, expectedReturn: '"eelt"' },
    { id: 'ex3', label: 'baba > bbaa -> ""', inputs: { s: 'baba', target: 'bbaa' }, expectedReturn: '""' },
    { id: 'edge', label: 'abc > abc -> "acb"', inputs: { s: 'abc', target: 'abc' }, expectedReturn: '"acb"' },
  ],
  invalidMessage: '请输入等长（1..10）且仅包含小写英文字母的字符串 s 与 target。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [6, 10, 14, 20, 26],
      lineMap: { entry: 1, init: 3, forward: 6, refundFull: 10, backTry: 12, buildAns: 20, refund: 23, retEmpty: 26 },
      code: `func lexGreaterPermutation(s string, target string) string {
    n := len(s)
    var freq [26]int
    for i := 0; i < n; i++ { freq[s[i]-'a']++ }
    jForm := 0
    for jForm < n && freq[target[jForm]-'a'] > 0 {
        freq[target[jForm]-'a']--
        jForm++
    }
    if jForm == n { freq[target[n-1]-'a']++ }
    for j := min(jForm, n-1); j >= 0; j-- {
        c := int(target[j]-'a') + 1
        for c < 26 && freq[c] == 0 { c++ }
        if c < 26 {
            freq[c]--
            ans := append([]byte(target[:j]), byte('a'+c))
            for d := 0; d < 26; d++ {
                for k := 0; k < freq[d]; k++ { ans = append(ans, byte('a'+d)) }
            }
            return string(ans)
        }
        if j > 0 {
            freq[target[j-1]-'a']++
        }
    }
    return ""
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [6, 10, 14, 18],
      lineMap: { entry: 2, init: 4, forward: 7, refundFull: 10, backTry: 12, buildAns: 16, refund: 17, retEmpty: 18 },
      code: `class Solution:
    def lexGreaterPermutation(self, s: str, target: str) -> str:
        n = len(s)
        freq = [0] * 26
        for ch in s: freq[ord(ch) - 97] += 1
        j_form = 0
        while j_form < n and freq[ord(target[j_form]) - 97]:
            freq[ord(target[j_form]) - 97] -= 1
            j_form += 1
        if j_form == n: freq[ord(target[n - 1]) - 97] += 1
        for j in range(min(j_form, n - 1), -1, -1):
            c = ord(target[j]) - 96
            while c < 26 and freq[c] == 0: c += 1
            if c < 26:
                freq[c] -= 1
                return target[:j] + chr(97 + c) + ''.join(chr(97 + d) * freq[d] for d in range(26))
            if j > 0: freq[ord(target[j - 1]) - 97] += 1
        return ""`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [8, 11, 15, 19, 23],
      lineMap: { entry: 3, init: 5, forward: 8, refundFull: 11, backTry: 13, buildAns: 19, refund: 21, retEmpty: 23 },
      code: `class Solution {
public:
    string lexGreaterPermutation(string s, string target) {
        int n = s.size();
        array<int, 26> freq{};
        for (char ch : s) freq[ch - 'a']++;
        int jForm = 0;
        while (jForm < n && freq[target[jForm] - 'a'] > 0) {
            freq[target[jForm] - 'a']--; jForm++;
        }
        if (jForm == n) freq[target[n - 1] - 'a']++;
        for (int j = min(jForm, n - 1); j >= 0; --j) {
            int c = target[j] - 'a' + 1;
            while (c < 26 && freq[c] == 0) ++c;
            if (c < 26) {
                freq[c]--;
                string ans = target.substr(0, j) + char('a' + c);
                for (int d = 0; d < 26; ++d) ans += string(freq[d], 'a' + d);
                return ans;
            }
            if (j > 0) freq[target[j - 1] - 'a']++;
        }
        return "";
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [7, 10, 14, 18, 22],
      lineMap: { entry: 2, init: 4, forward: 7, refundFull: 10, backTry: 12, buildAns: 18, refund: 20, retEmpty: 22 },
      code: `class Solution {
    public String lexGreaterPermutation(String s, String target) {
        int n = s.length();
        int[] freq = new int[26];
        for (int i = 0; i < n; i++) freq[s.charAt(i) - 'a']++;
        int jForm = 0;
        while (jForm < n && freq[target.charAt(jForm) - 'a'] > 0) {
            freq[target.charAt(jForm) - 'a']--; jForm++;
        }
        if (jForm == n) freq[target.charAt(n - 1) - 'a']++;
        for (int j = Math.min(jForm, n - 1); j >= 0; j--) {
            int c = target.charAt(j) - 'a' + 1;
            while (c < 26 && freq[c] == 0) c++;
            if (c < 26) {
                freq[c]--;
                StringBuilder sb = new StringBuilder(target.substring(0, j)).append((char) ('a' + c));
                for (int d = 0; d < 26; d++) sb.append(String.valueOf((char) ('a' + d)).repeat(freq[d]));
                return sb.toString();
            }
            if (j > 0) freq[target.charAt(j - 1) - 'a']++;
        }
        return "";
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    const target = (inputs.target ?? '').trim();
    if (!/^[a-z]{1,10}$/.test(s) || !/^[a-z]{1,10}$/.test(target) || s.length !== target.length) return [];

    const n = s.length;
    const freq = new Array<number>(26).fill(0);
    for (const ch of s) freq[ch.charCodeAt(0) - 97]++;

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '照抄 target 前缀', tone: 'sky' },
      { label: '最晚突破位 & 答案', tone: 'emerald' },
      { label: '无法突破/回退', tone: 'pink' },
    ];

    const poolStr = () => {
      const items: string[] = [];
      for (let d = 0; d < 26; d++) {
        if (freq[d] > 0) items.push(`${String.fromCharCode(97 + d)}×${freq[d]}`);
      }
      return items.length ? items.join(' ') : '空';
    };

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}", target = "${target}"`,
          caption: `传入源串 $s = \\text{"${s}"}$ 与目标串 $\\text{target} = \\text{"${target}"}$，构造严格大于 $\\text{target}$ 的最小排列。`,
          vars: [
            { name: 's', value: `"${s}"`, changed: true, tone: 'sky' },
            { name: 'target', value: `"${target}"`, changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '构造目标',
          equationTex: `\\min\\{\\,p \\in \\text{Perm}(\\text{"${s}"}) \\mid p > \\text{"${target}"}\\,\\}`,
          sequence: target.split('').map((ch, idx) => ({ value: ch, sub: `t[${idx}]` })),
          cards: [
            { label: '可用字符池', value: poolStr(), tone: 'sky' },
            { label: '目标串 target', value: `"${target}"` },
          ],
        },
        { legend, badges: [{ label: 'n', value: String(n) }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '统计词频',
          lineKey: 'init',
          inlay: `freq = {${poolStr()}}`,
          caption: `将源串 $s$ 统计为 26 桶字符存量 \`${poolStr()}\`，准备正扫尽量照抄 $\\text{target}$ 前缀。`,
          vars: [{ name: 'freq', value: poolStr(), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '26 桶字符存量',
          equationTex: `\\text{pool}(s) = \\{${poolStr()}\\}`,
          sequence: target.split('').map((ch, idx) => ({ value: ch, sub: `t[${idx}]` })),
          cards: [{ label: '剩余字符池', value: poolStr(), tone: 'sky' }],
        },
        { legend, badges: [{ label: 'jForm', value: '0' }] }
      )
    );

    let jForm = 0;
    while (jForm < n && freq[target.charCodeAt(jForm) - 97] > 0) {
      freq[target.charCodeAt(jForm) - 97]--;
      jForm++;
    }

    frames.push(
      mathFrame(
        {
          stage: 'PHASE1',
          stageLabel: '正扫照抄',
          lineKey: 'forward',
          inlay: `jForm = ${jForm} (照抄 "${target.slice(0, jForm)}")`,
          caption:
            jForm > 0
              ? `正扫最多可照抄前缀 $\\text{"${target.slice(0, jForm)}"}$（长度 $\\text{jForm} = ${jForm}$），剩余字符池为 \`${poolStr()}\`。`
              : `首位 $\\text{'${target[0]}'}$ 在字符池中缺货，最长可照抄长度 $\\text{jForm} = 0$，只能在下标 $0$ 突破。`,
          vars: [
            { name: 'jForm', value: String(jForm), changed: true, tone: 'sky' },
            { name: 'pool', value: poolStr(), changed: true },
          ],
        },
        {
          equationLabel: '阶段一：最长可照抄前缀',
          equationTex: `\\text{jForm} = ${jForm}, \\quad \\text{copied} = \\text{"${target.slice(0, jForm)}"}`,
          sequence: target.split('').map((ch, idx) => ({
            value: ch,
            sub: `t[${idx}]`,
            tone: idx < jForm ? 'sky' : idx === jForm ? 'pink' : 'neutral',
            pointer: idx === jForm ? '断点' : undefined,
          })),
          cards: [
            { label: '已照抄前缀', value: `"${target.slice(0, jForm)}"`, tone: 'sky' },
            { label: '剩余字符池', value: poolStr() },
          ],
        },
        { legend, badges: [{ label: 'jForm', value: String(jForm), tone: 'sky' }] }
      )
    );

    if (jForm === n) {
      freq[target.charCodeAt(n - 1) - 97]++;
      frames.push(
        mathFrame(
          {
            stage: 'PHASE2',
            stageLabel: '满抄归还',
            lineKey: 'refundFull',
            inlay: `jForm == n -> 归还 '${target[n - 1]}'`,
            caption: `整个 $\\text{target}$ 均可照抄，但要求严格大于，先将末位 $\\text{'${target[n - 1]}'}$ 归还字符池，从 $j = ${n - 1}$ 倒扫。`,
            vars: [
              { name: 'refund', value: `'${target[n - 1]}'`, changed: true, tone: 'pink' },
              { name: 'pool', value: poolStr(), changed: true },
            ],
          },
          {
            equationLabel: '归还末位以求严格大于',
            equationTex: `\\text{jForm} = n \\implies \\text{freq}[\\text{'${target[n - 1]}'}] \\mathrel{+}= 1`,
            sequence: target.split('').map((ch, idx) => ({
              value: ch,
              sub: `t[${idx}]`,
              tone: idx < n - 1 ? 'sky' : 'pink',
              pointer: idx === n - 1 ? '归还' : undefined,
            })),
            cards: [{ label: '剩余字符池', value: poolStr(), tone: 'sky' }],
          },
          { legend, badges: [{ label: 'j', value: String(n - 1), tone: 'sky' }] }
        )
      );
    }

    for (let j = Math.min(jForm, n - 1); j >= 0; j--) {
      let c = target.charCodeAt(j) - 97 + 1;
      while (c < 26 && freq[c] === 0) c++;
      if (c < 26) {
        const pivotChar = String.fromCharCode(97 + c);
        freq[c]--;
        let rest = '';
        for (let d = 0; d < 26; d++) {
          rest += String.fromCharCode(97 + d).repeat(freq[d]);
        }
        const ans = target.slice(0, j) + pivotChar + rest;
        const retStr = `"${ans}"`;

        frames.push(
          mathFrame(
            {
              stage: 'RETURN',
              stageLabel: `突破 j=${j}`,
              lineKey: 'buildAns',
              inlay: `return "${ans}"`,
              caption: `在最晚突破位 $j = ${j}$ 找到最小放大字符 $\\text{'${pivotChar}'} > \\text{'${target[j]}'}$，其余字符升序铺底得 $\\text{"${ans}"}$！`,
              vars: [
                { name: 'j', value: String(j), changed: true, tone: 'emerald' },
                { name: 'pivot', value: `'${pivotChar}'`, changed: true, tone: 'emerald' },
                { name: 'ans', value: retStr, changed: true, tone: 'emerald' },
              ],
              returnValue: retStr,
            },
            {
              equationLabel: `在最晚突破位 j=${j} 构造最优解`,
              equationTex: `\\text{"${target.slice(0, j)}"} + \\text{'${pivotChar}'} + \\text{"${rest}"} = \\text{"${ans}"}`,
              sequence: ans.split('').map((ch, idx) => ({
                value: ch,
                sub: `[${idx}]`,
                tone: idx < j ? 'sky' : idx === j ? 'emerald' : 'neutral',
                pointer: idx === j ? '突破' : undefined,
              })),
              cards: [
                { label: '最晚突破位', value: `j = ${j} ('${target[j]}' → '${pivotChar}')`, tone: 'emerald' },
                { label: '升序垫底后缀', value: `"${rest}"` },
                { label: '返回结果', value: retStr, tone: 'emerald' },
              ],
              isReturn: true,
            },
            { legend, badges: [{ label: 'j', value: String(j), tone: 'emerald' }, { label: 'return', value: retStr, tone: 'emerald' }] }
          )
        );
        return frames;
      }

      if (j > 0) {
        const backChar = target[j - 1];
        freq[backChar.charCodeAt(0) - 97]++;
        frames.push(
          mathFrame(
            {
              stage: 'PHASE2',
              stageLabel: `回退 j=${j}`,
              lineKey: 'refund',
              inlay: `无 > '${target[j]}', 归还 '${backChar}'`,
              caption: `位置 $j = ${j}$ 的剩余字符均 $\\le \\text{'${target[j]}'}$，无法突破；将 $\\text{target}[${j - 1}] = \\text{'${backChar}'}$ 归还字符池并左移。`,
              vars: [
                { name: 'j', value: String(j), changed: true, tone: 'pink' },
                { name: 'refund', value: `'${backChar}'`, changed: true },
                { name: 'pool', value: poolStr(), changed: true },
              ],
            },
            {
              equationLabel: `位置 j=${j} 无法突破，归还左移`,
              equationTex: `\\nexists c > \\text{'${target[j]}'} \\implies \\text{refund } \\text{'${backChar}'}`,
              sequence: target.split('').map((ch, idx) => ({
                value: ch,
                sub: `t[${idx}]`,
                tone: idx < j - 1 ? 'sky' : idx === j || idx === j - 1 ? 'pink' : 'neutral',
                pointer: idx === j ? '无大字符' : undefined,
              })),
              cards: [{ label: '归还后字符池', value: poolStr(), tone: 'pink' }],
            },
            { legend, badges: [{ label: 'j', value: String(j), tone: 'pink' }] }
          )
        );
      }
    }

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'retEmpty',
          inlay: 'return ""',
          caption: `倒扫至下标 $0$ 仍无任何可行突破位，说明 $s$ 的最大排列仍 $\\le \\text{target}$，返回空串 \`""\`。`,
          vars: [{ name: 'return', value: '""', changed: true, tone: 'pink' }],
          returnValue: '""',
        },
        {
          equationLabel: '无严格更大排列',
          equationTex: '\\max\\text{Perm}(s) \\le \\text{target} \\implies \\text{""}',
          sequence: target.split('').map((ch, idx) => ({ value: ch, sub: `t[${idx}]`, tone: 'pink' })),
          cards: [
            { label: '字符池', value: poolStr() },
            { label: '返回结果', value: '""', tone: 'pink' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: '""', tone: 'pink' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3731. 找出缺失的元素 (Find Missing Elements)
// ---------------------------------------------------------------------------
const spec3731: V2ProblemSpec = {
  id: 3731,
  archetype: '哈希集合 + 值域升序扫描',
  triggerCue: '看到「数组包含区间首尾极值且互异，求区间内全部缺失元素并按升序返回」，优先想到**单趟求极值建哈希集合 + 从 $\\min$ 到 $\\max$ 升序扫缺免排序**。',
  summary: '一趟扫描同步算出 $\\text{lo} = \\min(\\text{nums})$、$\\text{hi} = \\max(\\text{nums})$ 并写入哈希集合 $\\text{seen}$，随后从 $\\text{lo}$ 到 $\\text{hi}$ 升序枚举，不在集合中的整数天然有序收集。',
  timeTex: 'O(n + (\\text{hi} - \\text{lo}))',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '先对数组排序再逐段补齐相邻间隙',
      lead: '将数组排序后扫描相邻元素的差值即可填出缺失值，但排序引入 $O(n \\log n)$ 比较开销。',
      bullets: [
        '题目明确告诉我们该范围的最小值与最大值都保留在数组中，直接锁定完整闭区间 $[\\text{lo}, \\text{hi}]$。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '按值域 $[\\text{lo}, \\text{hi}]$ 从小到大枚举，省去排序',
      lead: '只要能在 $O(1)$ 时间内判断整数 $x$ 是否出现在 $\\text{nums}$ 中，从 $\\text{lo}$ 递增扫描至 $\\text{hi}$ 即可直接产出升序结果。',
      bullets: [
        '把元素全部装入哈希集合（或长度 $101$ 的布尔桶），成员查询均摊 $O(1)$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一趟求最值建集合 + 值域升序扫缺',
      lead: '单趟遍历更新 `lo`、`hi` 与 `seen[v] = true`；再枚举 `x` 从 `lo` 到 `hi`，凡 `!seen[x]` 即追加到 `res`。',
      formula: '\\text{res} = \\bigl[\\,x \\in [\\min(\\text{nums}),\\, \\max(\\text{nums})] \\mid x \\notin \\text{seen}\\,\\bigr]',
      formulaCaption: '遍历顺序即最终升序，无需额外排序；区间无空隙时自然返回空数组 `[]`。',
      bullets: [
        '时间复杂度 $O(n + (\\text{hi} - \\text{lo}))$，空间复杂度 $O(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '极值边界均包含在内',
      detail: '范围是闭区间 $[\\text{lo}, \\text{hi}]$；虽然两端点一定存在于 `nums` 中，写 `lo..hi` 更清晰且无需特判长度 $2$。',
    },
    {
      label: '无缺失时返回空列表',
      detail: '如 `[7, 8, 6, 9]` 区间连续无空隙，需返回 `[]`。',
    },
  ],
  statement: {
    description: [
      '给你一个由互不相同整数组成的数组 $\\text{nums}$，它原本包含某个连续范围内的所有整数，但现在可能缺失了部分整数（该范围的最小值和最大值仍在数组中）。',
      '请按升序返回该范围内缺失的所有整数；若无缺失则返回空列表。',
    ],
    examples: [
      { input: 'nums = [1,4,2,5]', output: '[3]' },
      { input: 'nums = [7,8,6,9]', output: '[]' },
      { input: 'nums = [5,1]', output: '[2,3,4]' },
    ],
    constraints: ['$2 \\le |\\text{nums}| \\le 100$', '$1 \\le \\text{nums}[i] \\le 100$', '元素互不相同'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '1, 4, 2, 5', maxLength: 40 },
  ],
  presets: [
    { id: 'ex1', label: '[1,4,2,5] -> [3]', inputs: { nums: '1, 4, 2, 5' }, expectedReturn: '[3]' },
    { id: 'ex2', label: '[7,8,6,9] -> []', inputs: { nums: '7, 8, 6, 9' }, expectedReturn: '[]' },
    { id: 'ex3', label: '[5,1] -> [2,3,4]', inputs: { nums: '5, 1' }, expectedReturn: '[2, 3, 4]' },
  ],
  invalidMessage: '请输入 2 到 10 个互不相同的整数（范围 1..100，极差不超过 15 以便展示）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [6, 10, 14],
      lineMap: { entry: 1, init: 2, build: 6, scan: 10, miss: 11, ret: 14 },
      code: `func findMissingElements(nums []int) []int {
    lo, hi, seen := nums[0], nums[0], make(map[int]bool, len(nums))
    for _, v := range nums {
        if v < lo { lo = v }
        if v > hi { hi = v }
        seen[v] = true
    }
    res := []int{}
    for x := lo; x <= hi; x++ {
        if !seen[x] {
            res = append(res, x)
        }
    }
    return res
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 7, 8],
      lineMap: { entry: 2, init: 3, build: 4, scan: 6, miss: 7, ret: 8 },
      code: `class Solution:
    def findMissingElements(self, nums: List[int]) -> List[int]:
        lo, hi = min(nums), max(nums)
        seen = set(nums)
        res = []
        for x in range(lo, hi + 1):
            if x not in seen: res.append(x)
        return res`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [8, 12, 13],
      lineMap: { entry: 3, init: 4, build: 8, scan: 11, miss: 12, ret: 13 },
      code: `class Solution {
public:
    vector<int> findMissingElements(vector<int>& nums) {
        int lo = nums[0], hi = nums[0];
        unordered_set<int> seen;
        for (int v : nums) {
            lo = min(lo, v); hi = max(hi, v);
            seen.insert(v);
        }
        vector<int> res;
        for (int x = lo; x <= hi; ++x)
            if (!seen.count(x)) res.push_back(x);
        return res;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [7, 11, 12],
      lineMap: { entry: 2, init: 3, build: 7, scan: 10, miss: 11, ret: 12 },
      code: `class Solution {
    public List<Integer> findMissingElements(int[] nums) {
        int lo = nums[0], hi = nums[0];
        Set<Integer> seen = new HashSet<>();
        for (int v : nums) {
            lo = Math.min(lo, v); hi = Math.max(hi, v);
            seen.add(v);
        }
        List<Integer> res = new ArrayList<>();
        for (int x = lo; x <= hi; x++)
            if (!seen.contains(x)) res.add(x);
        return res;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums ?? '', { minLen: 2, maxLen: 10, minVal: 1, maxVal: 100, unique: true });
    if (!nums) return [];
    const lo = Math.min(...nums);
    const hi = Math.max(...nums);
    if (hi - lo > 15) return [];

    const seen = new Set(nums);
    const range = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '已存在于 nums', tone: 'sky' },
      { label: '缺失元素（收集）', tone: 'emerald' },
    ];

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `nums = ${fmtIntArr(nums)}`,
          caption: `传入互异数组 $${fmtIntArr(nums)}$，准备求最值锁定区间 $[\\text{lo}, \\text{hi}]$ 并建集合查缺。`,
          vars: [{ name: 'nums', value: fmtIntArr(nums), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '锁定应有闭区间',
          equationTex: `\\text{nums} = ${fmtIntArr(nums)}`,
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `[${idx}]` })),
          cards: [{ label: '数组长度 n', value: String(nums.length) }],
        },
        { legend, badges: [{ label: 'n', value: String(nums.length) }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '极值与集合',
          lineKey: 'build',
          inlay: `lo=${lo}, hi=${hi}, |seen|=${seen.size}`,
          caption: `单趟扫描锁得闭区间 $[${lo}, ${hi}]$，同时建好哈希集合 $\\text{seen}$。`,
          vars: [
            { name: 'lo', value: String(lo), changed: true, tone: 'sky' },
            { name: 'hi', value: String(hi), changed: true, tone: 'sky' },
            { name: 'seen', value: `{${Array.from(seen).sort((a, b) => a - b).join(', ')}}`, changed: true },
          ],
        },
        {
          equationLabel: '锁定完整区间并建集',
          equationTex: `[\\text{lo}, \\text{hi}] = [${lo}, ${hi}]`,
          sequence: range.map((x) => ({
            value: String(x),
            sub: seen.has(x) ? '在' : '?',
            tone: seen.has(x) ? 'sky' : 'neutral',
          })),
          cards: [
            { label: '闭区间 [lo, hi]', value: `[${lo}, ${hi}]`, tone: 'sky' },
            { label: '缺失收集 res', value: '[]' },
          ],
        },
        { legend, badges: [{ label: 'range', value: `[${lo}..${hi}]`, tone: 'sky' }] }
      )
    );

    const res: number[] = [];
    for (const x of range) {
      const missing = !seen.has(x);
      if (missing) res.push(x);
      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `查 x=${x}`,
            lineKey: missing ? 'miss' : 'scan',
            inlay: missing ? `${x} 缺失 -> append` : `${x} 存在`,
            caption: missing
              ? `$x = ${x} \\notin \\text{seen}$，确认为缺失元素，按升序追加得 $\\text{res} = ${fmtIntArr(res)}$。`
              : `$x = ${x} \\in \\text{seen}$，已存在，继续检查下一个整数。`,
            vars: [
              { name: 'x', value: String(x), changed: true, tone: missing ? 'emerald' : 'sky' },
              { name: 'res', value: fmtIntArr(res), changed: missing, tone: 'emerald' },
            ],
          },
          {
            equationLabel: missing ? `发现缺失元素 ${x}` : `元素 ${x} 已存在`,
            equationTex: missing ? `${x} \\notin \\text{seen} \\implies \\text{res.push}(${x})` : `${x} \\in \\text{seen}`,
            sequence: range.map((v) => ({
              value: String(v),
              sub: v <= x ? (seen.has(v) ? '存在' : '缺失') : '待查',
              tone: v === x ? (missing ? 'emerald' : 'sky') : v < x ? (seen.has(v) ? 'sky' : 'emerald') : 'neutral',
              pointer: v === x ? `x=${x}` : undefined,
            })),
            cards: [
              { label: '当前扫描 x', value: String(x), sub: missing ? '缺失!' : '存在', tone: missing ? 'emerald' : 'sky' },
              { label: '累计 res', value: fmtIntArr(res), tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'x', value: String(x), tone: missing ? 'emerald' : 'sky' }, { label: '|res|', value: String(res.length) }] }
        )
      );
    }

    const retStr = fmtIntArr(res);
    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${retStr}`,
          caption: `区间 $[${lo}, ${hi}]$ 升序扫描完毕，返回天然有序的缺失列表 $${retStr}$。`,
          vars: [{ name: 'res', value: retStr, changed: true, tone: 'emerald' }],
          returnValue: retStr,
        },
        {
          equationLabel: '升序缺失列表',
          equationTex: `\\text{res} = ${retStr}`,
          sequence: range.map((v) => ({
            value: String(v),
            sub: seen.has(v) ? '存在' : '缺失',
            tone: seen.has(v) ? 'sky' : 'emerald',
          })),
          cards: [
            { label: '缺失个数', value: String(res.length), tone: 'emerald' },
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
// #3842. 切换打开灯泡 (Toggle Light Bulbs)
// ---------------------------------------------------------------------------
const spec3842: V2ProblemSpec = {
  id: 3842,
  archetype: '奇偶异或翻转桶',
  triggerCue: '看到「初始全关、反复按编号切换开关并升序返回最终亮灯编号」，优先想到**异或自反性奇偶翻转 + 小值域 $1 \\dots 100$ 布尔桶免排序扫描**。',
  summary: '每次切换等价于对状态取反 `on[b] = !on[b]`（连续两次自动抵消），利用编号限定在 $1 \\dots 100$ 的特性，最后从 $1$ 扫到 $100$ 天然产出升序结果。',
  timeTex: 'O(n + U)',
  spaceTex: 'O(U)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '用哈希集合反复增删再排序输出',
      lead: '维护一个哈希集合 `on`：遇到编号在集合里就删掉，不在就加入；结束后将剩余元素取出排序，耗时 $O(n + k \\log k)$。',
      bullets: [
        '当编号值域扩展到 $10^9$ 时，哈希集合 + 排序是最稳妥的通用解。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '异或自反律 + 小值域 $[1, 100]$ 彻底消灭排序与哈希开销',
      lead: '同一盏灯切换两次回到原样，最终是否亮起只取决于出现次数的奇偶性；且编号严格落在 $[1, 100]$，开长度 $101$ 的布尔数组即可直接按编号索引。',
      bullets: [
        '按编号 $1 \\to 100$ 顺序收集 `on[i] == true`，结果天然严格升序，零排序成本。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '定长布尔桶原地取反 + 升序收集亮灯编号',
      lead: '遍历 `bulbs` 执行 `on[b] = !on[b]`，随后从 `1` 到 `100` 扫一遍，把仍为 `true` 的编号追加到答案列表。',
      formula: '\\text{on}[x] = \\text{count}(x) \\bmod 2, \\qquad \\text{ans} = \\bigl[\\,i \\in [1, 100] \\mid \\text{on}[i] = \\text{true}\\,\\bigr]',
      formulaCaption: '栈上 $101$ 字节常数空间，零哈希冲突、零排序。',
      bullets: [
        '时间复杂度 $O(n + U)$（$U = 100$），空间复杂度 $O(U) = O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '1-indexed 数组长度必须开 $101$',
      detail: '灯泡编号含 $100$，布尔数组必须声明为 `on[101]`，若只开 `100` 会在 `b = 100` 时越界。',
    },
    {
      label: '奇数次重复亮、偶数次全灭',
      detail: '同一编号可能交错出现 $3$ 次或 $5$ 次，必须完整取反而非只判是否重复。',
    },
  ],
  statement: {
    description: [
      '有 $100$ 个初始全关闭的电灯泡（编号 $1 \\dots 100$），给定整数数组 $\\text{bulbs}$。',
      '依次切换每个 $\\text{bulbs}[i]$ 号灯泡的开关状态（关变开、开变关），按升序返回最终处于打开状态的灯泡编号列表。',
    ],
    examples: [
      { input: 'bulbs = [10,30,20,10]', output: '[20,30]', explanation: '$10$ 被切换两次回到关闭，$20, 30$ 各切换一次保持打开。' },
      { input: 'bulbs = [100,100]', output: '[]', explanation: '$100$ 切换两次后关闭，无亮灯。' },
    ],
    constraints: ['$1 \\le |\\text{bulbs}| \\le 100$', '$1 \\le \\text{bulbs}[i] \\le 100$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'bulbs', label: 'bulbs =', widthClass: 'w-48', placeholder: '10, 30, 20, 10', maxLength: 52 },
  ],
  presets: [
    { id: 'ex1', label: '[10,30,20,10] -> [20,30]', inputs: { bulbs: '10, 30, 20, 10' }, expectedReturn: '[20, 30]' },
    { id: 'ex2', label: '[100,100] -> []', inputs: { bulbs: '100, 100' }, expectedReturn: '[]' },
    { id: 'edge', label: '[5,5,5,2,8,2] -> [5,8]', inputs: { bulbs: '5, 5, 5, 2, 8, 2' }, expectedReturn: '[5, 8]' },
  ],
  invalidMessage: '请输入 1 到 12 个范围在 1 到 100 之间的灯泡编号。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 8, 12],
      lineMap: { entry: 1, init: 2, toggle: 4, collect: 8, ret: 12 },
      code: `func toggleLightBulbs(bulbs []int) []int {
    var on [101]bool
    for _, b := range bulbs {
        on[b] = !on[b]
    }
    ans := []int{}
    for i := 1; i <= 100; i++ {
        if on[i] {
            ans = append(ans, i)
        }
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [5, 8, 9],
      lineMap: { entry: 2, init: 3, toggle: 5, collect: 8, ret: 9 },
      code: `class Solution:
    def toggleLightBulbs(self, bulbs: List[int]) -> List[int]:
        on = [False] * 101
        for b in bulbs:
            on[b] = not on[b]
        ans = []
        for i in range(1, 101):
            if on[i]: ans.append(i)
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 8, 9],
      lineMap: { entry: 3, init: 4, toggle: 5, collect: 8, ret: 9 },
      code: `class Solution {
public:
    vector<int> toggleLightBulbs(vector<int>& bulbs) {
        bool on[101] = {};
        for (int b : bulbs) on[b] = !on[b];
        vector<int> ans;
        for (int i = 1; i <= 100; ++i)
            if (on[i]) ans.push_back(i);
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 7, 8],
      lineMap: { entry: 2, init: 3, toggle: 4, collect: 7, ret: 8 },
      code: `class Solution {
    public List<Integer> toggleLightBulbs(List<Integer> bulbs) {
        boolean[] on = new boolean[101];
        for (int b : bulbs) on[b] = !on[b];
        List<Integer> ans = new ArrayList<>();
        for (int i = 1; i <= 100; i++)
            if (on[i]) ans.add(i);
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const bulbs = parseIntList(inputs.bulbs ?? '', { minLen: 1, maxLen: 12, minVal: 1, maxVal: 100 });
    if (!bulbs) return [];

    const frames: V2TraceFrame[] = [];
    const onSet = new Set<number>();
    const legend: V2TraceFrame['legend'] = [
      { label: '翻转点亮 (ON)', tone: 'emerald' },
      { label: '翻转熄灭 (OFF)', tone: 'pink' },
    ];

    const onList = () => Array.from(onSet).sort((a, b) => a - b);

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `bulbs = ${fmtIntArr(bulbs)}`,
          caption: `传入 $${bulbs.length}$ 次灯泡切换序列 $${fmtIntArr(bulbs)}$，所有灯泡初始为关闭状态。`,
          vars: [{ name: 'bulbs', value: fmtIntArr(bulbs), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '异或奇偶自反性',
          equationTex: '\\text{on}[b] \\leftarrow \\neg \\text{on}[b]',
          sequence: bulbs.map((b, idx) => ({ value: String(b), sub: `op[${idx}]` })),
          cards: [{ label: '当前亮灯', value: '[]', sub: '初始全关' }],
        },
        { legend, badges: [{ label: 'on', value: '0' }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'on = [false]*101',
          caption: '初始化定长布尔数组 `on[1..100]` 全为 `false`，准备逐次原地翻转。',
          vars: [{ name: 'on', value: 'all false', changed: true }],
        },
        {
          equationLabel: '初始化 1..100 布尔桶',
          equationTex: '\\forall i \\in [1, 100],\\; \\text{on}[i] = \\text{false}',
          sequence: bulbs.map((b, idx) => ({ value: String(b), sub: `op[${idx}]` })),
          cards: [{ label: '亮灯集合', value: '{}' }],
        },
        { legend, badges: [{ label: 'on', value: '0' }] }
      )
    );

    for (let i = 0; i < bulbs.length; i++) {
      const b = bulbs[i];
      const turnedOn = !onSet.has(b);
      if (turnedOn) onSet.add(b);
      else onSet.delete(b);
      const curOn = onList();

      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `切换 #${b}`,
            lineKey: 'toggle',
            inlay: `on[${b}] = ${turnedOn}`,
            caption: `操作 $${i}$：将第 $${b}$ 号灯泡从「${turnedOn ? '关' : '开'}」翻转为「${turnedOn ? '开' : '关'}」，当前亮灯集合为 $${fmtIntArr(curOn)}$。`,
            vars: [
              { name: 'b', value: String(b), changed: true, tone: turnedOn ? 'emerald' : 'pink' },
              { name: `on[${b}]`, value: String(turnedOn), changed: true, tone: turnedOn ? 'emerald' : 'pink' },
              { name: '亮灯', value: fmtIntArr(curOn), changed: true },
            ],
          },
          {
            equationLabel: turnedOn ? `点亮 #${b} 号灯泡` : `熄灭 #${b} 号灯泡`,
            equationTex: `\\text{on}[${b}] \\leftarrow \\text{${turnedOn}}`,
            sequence: bulbs.map((v, idx) => ({
              value: String(v),
              sub: `op[${idx}]`,
              tone: idx === i ? (turnedOn ? 'emerald' : 'pink') : idx < i ? (onSet.has(v) ? 'emerald' : 'neutral') : 'neutral',
              pointer: idx === i ? (turnedOn ? 'ON' : 'OFF') : undefined,
            })),
            cards: [
              { label: '本次翻转', value: `#${b} → ${turnedOn ? 'ON' : 'OFF'}`, tone: turnedOn ? 'emerald' : 'pink' },
              { label: '当前亮灯（升序）', value: fmtIntArr(curOn), sub: `${curOn.length} 盏`, tone: curOn.length ? 'emerald' : 'neutral' },
            ],
          },
          { legend, badges: [{ label: `#${b}`, value: turnedOn ? 'ON' : 'OFF', tone: turnedOn ? 'emerald' : 'pink' }, { label: '亮灯数', value: String(curOn.length) }] }
        )
      );
    }

    const ans = onList();
    const retStr = fmtIntArr(ans);
    frames.push(
      mathFrame(
        {
          stage: 'PHASE2',
          stageLabel: '升序收集',
          lineKey: 'collect',
          inlay: `scan 1..100 -> ${retStr}`,
          caption: `从 $1$ 到 $100$ 升序扫描布尔桶 \`on\`，天然有序收集所有亮灯编号：$${retStr}$。`,
          vars: [{ name: 'ans', value: retStr, changed: true, tone: 'emerald' }],
        },
        {
          equationLabel: '1..100 升序免排序收集',
          equationTex: `\\{i \\in [1, 100] : \\text{on}[i]\\} = ${retStr}`,
          sequence: ans.length
            ? ans.map((v) => ({ value: String(v), sub: 'ON', tone: 'emerald' as const }))
            : [{ value: '∅', sub: '全灭', tone: 'neutral' as const }],
          cards: [{ label: '收集结果', value: retStr, tone: 'emerald' }],
        },
        { legend, badges: [{ label: '亮灯数', value: String(ans.length), tone: 'emerald' }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${retStr}`,
          caption: `返回最终升序亮灯列表 $${retStr}$。`,
          vars: [{ name: 'ans', value: retStr, changed: true, tone: 'emerald' }],
          returnValue: retStr,
        },
        {
          equationLabel: '最终亮灯编号',
          equationTex: `\\text{ans} = ${retStr}`,
          sequence: ans.length
            ? ans.map((v) => ({ value: String(v), sub: 'ON', tone: 'emerald' as const }))
            : [{ value: '∅', sub: '无亮灯', tone: 'neutral' as const }],
          cards: [
            { label: '最终亮灯数', value: String(ans.length), tone: 'emerald' },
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

export const part4Specs: Record<number, V2ProblemSpec> = {
  3718: spec3718,
  3720: spec3720,
  3731: spec3731,
  3842: spec3842,
};
