import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  invalidFrame,
  parseIntList,
  parseIntScalar,
  parseLogPairs,
  slidingFrame,
} from './helpers.ts';

/* ============================================================================
 * #395 至少有 K 个重复字符的最长子串 (sliding-window)
 * ========================================================================== */

const CODE_SPECS_395: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [3, 9, 13, 18, 22],
    lineMap: { entry: 1, initTarget: 3, expand: 9, shrink: 13, updateAns: 18, return: 22 },
    code: `func longestSubstring(s string, k int) int {
    ans := 0
    for t := 1; t <= 26; t++ {
        cnt := [26]int{}
        left, distinct, ok := 0, 0, 0
        for right := 0; right < len(s); right++ {
            c := s[right] - 'a'
            if cnt[c] == 0 { distinct++ }
            cnt[c]++
            if cnt[c] == k { ok++ }
            for distinct > t {
                l := s[left] - 'a'
                if cnt[l] == k { ok-- }
                cnt[l]--
                if cnt[l] == 0 { distinct-- }
                left++
            }
            if distinct == t && ok == t {
                ans = max(ans, right-left+1)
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
    breakpoints: [4, 9, 13, 18, 20],
    lineMap: { entry: 2, initTarget: 4, expand: 9, shrink: 13, updateAns: 18, return: 20 },
    code: `class Solution:
    def longestSubstring(self, s: str, k: int) -> int:
        ans = 0
        for t in range(1, 27):
            cnt = [0] * 26
            left = distinct = ok = 0
            for right, ch in enumerate(s):
                c = ord(ch) - 97
                if cnt[c] == 0: distinct += 1
                cnt[c] += 1
                if cnt[c] == k: ok += 1
                while distinct > t:
                    l = ord(s[left]) - 97
                    if cnt[l] == k: ok -= 1
                    cnt[l] -= 1
                    if cnt[l] == 0: distinct -= 1
                    left += 1
                if distinct == t and ok == t:
                    ans = max(ans, right - left + 1)
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 10, 14, 19, 24],
    lineMap: { entry: 3, initTarget: 5, expand: 10, shrink: 14, updateAns: 19, return: 24 },
    code: `class Solution {
public:
    int longestSubstring(const string& s, int k) {
        int ans = 0;
        for (int t = 1; t <= 26; ++t) {
            int cnt[26] = {0}, left = 0, distinct = 0, ok = 0;
            for (int right = 0; right < (int)s.size(); ++right) {
                int c = s[right] - 'a';
                if (cnt[c] == 0) ++distinct;
                if (++cnt[c] == k) ++ok;
                while (distinct > t) {
                    int l = s[left++] - 'a';
                    if (cnt[l] == k) --ok;
                    if (--cnt[l] == 0) --distinct;
                }
                if (distinct == t && ok == t) {
                    ans = max(ans, right - left + 1);
                }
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
    breakpoints: [4, 9, 13, 18, 23],
    lineMap: { entry: 2, initTarget: 4, expand: 9, shrink: 13, updateAns: 18, return: 23 },
    code: `class Solution {
    public int longestSubstring(String s, int k) {
        int ans = 0;
        for (int t = 1; t <= 26; t++) {
            int[] cnt = new int[26];
            int left = 0, distinct = 0, ok = 0;
            for (int right = 0; right < s.length(); right++) {
                int c = s.charAt(right) - 'a';
                if (cnt[c] == 0) distinct++;
                if (++cnt[c] == k) ok++;
                while (distinct > t) {
                    int l = s.charAt(left++) - 'a';
                    if (cnt[l] == k) ok--;
                    if (--cnt[l] == 0) distinct--;
                }
                if (distinct == t && ok == t) {
                    ans = Math.max(ans, right - left + 1);
                }
            }
        }
        return ans;
    }
}`,
  },
];

// Align exact lines for #395
CODE_SPECS_395[0].breakpoints = [3, 9, 13, 19, 23];
CODE_SPECS_395[0].lineMap = { entry: 1, initTarget: 3, expand: 9, shrink: 14, updateAns: 19, return: 23 };
CODE_SPECS_395[1].breakpoints = [4, 10, 15, 19, 20];
CODE_SPECS_395[1].lineMap = { entry: 2, initTarget: 4, expand: 10, shrink: 15, updateAns: 19, return: 20 };
CODE_SPECS_395[2].breakpoints = [5, 10, 14, 17, 21];
CODE_SPECS_395[2].lineMap = { entry: 3, initTarget: 5, expand: 10, shrink: 14, updateAns: 17, return: 21 };
CODE_SPECS_395[3].breakpoints = [4, 10, 14, 17, 21];
CODE_SPECS_395[3].lineMap = { entry: 2, initTarget: 4, expand: 10, shrink: 14, updateAns: 17, return: 21 };

const LEGEND_395: V2TraceFrame['legend'] = [
  { label: '种类数 ≤ t 活跃窗', tone: 'sky' },
  { label: '种类超 t 收缩', tone: 'pink' },
  { label: '所有字符均 ≥ k 命中', tone: 'emerald' },
];

export const SPEC_395: V2ProblemSpec = {
  id: 395,
  archetype: '枚举字符种类数滑动窗口',
  triggerCue: '看到「子串中**每个**字符至少出现 $k$ 次且字符集仅为 $26$ 个小写字母」，优先想到**枚举窗口内允许的不同字符种类数 $t \\in [1, 26]$**，将非单调条件转化为标准单调滑动窗口。',
  summary: '外层枚举目标字符种类数 $t \\in [1, 26]$，内层用滑窗约束窗口内不同字符数 $\\le t$，并维护达标字符数 `ok`，当 `distinct == ok == t` 时更新最长长度。',
  timeTex: 'O(|\\Sigma| \\cdot n)',
  spaceTex: 'O(|\\Sigma|)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '为什么不能直接套用「不合法就收缩左端」的普通滑窗？',
      lead: '「频次至多 $k$」随扩张单调恶化，而「频次至少 $k$」**不单调**：当前窗口某个字符仅出现 $1$ 次看似非法，但继续右扩后它可能凑满 $k$ 次变成合法，因此无法决定何时收缩左边界。',
      bullets: [
        '如果枚举所有起止区间统计频次，复杂度为 $O(n^2)$，在 $n \\le 10^4$ 下过慢。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '固定窗口内的字符种类数上限 $t$，人工造出单调性',
      lead: '小写字母总数只有 $|\\Sigma| = 26$。若额外限定窗口内不同字符数至多为 $t$，则「种类数 $> t$」随右扩只增、随左缩只减，单调性立刻恢复！',
      bullets: [
        '在满足 `distinct <= t` 的滑窗内，只需顺带维护满足频次 $\\ge k$ 的字符种类数 `ok`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '枚举 $t = 1 \\dots 26$：当且仅当 `distinct == ok == t` 时合法',
      lead: '右扩字符 $c$ 时在 `cnt[c]` 从 $0 \\to 1$ 令 `distinct++`，从 $k-1 \\to k$ 令 `ok++`；当 `distinct > t` 时持续左缩并反向维护两个计数器；每次满足 `distinct == t && ok == t` 刷新答案。',
      formula: '\\text{Ans} = \\max_{1 \\le t \\le 26} \\max\\Bigl\\{r - l + 1 \\;\\Big|\\; \\text{distinct}(l, r) = \\text{ok}_k(l, r) = t\\Bigr\\}',
      formulaCaption: '每个 $t$ 扫描一次 $O(n)$，总时间严格 $O(26n)$，额外空间 $O(26)$；亦可用按总频次 $< k$ 字符分治求解。',
      bullets: [
        '只需枚举到串中实际出现的不同字符总数即可，常数极小。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '`ok` 计数器的增减触发点写错',
      detail: '必须在 `cnt[c]` 恰好跨过 $k$ 的那一刻更新：入窗后 `cnt[c] == k` 时 `ok++`，出窗前 `cnt[l] == k` 时 `ok--`。',
    },
    {
      label: '漏判 `k > s.length` 或全不达标',
      detail: '当所有字符均达不到 $k$ 次时，`ok == t` 永不成立，`ans` 保持初始值 $0$ 正确返回。',
    },
    {
      label: '混淆「至多 $k$」与「至少 $k$」模板',
      detail: '「至多 $k$」（#2958）单遍滑窗即可；「至少 $k$」（本题）必须靠枚举种类数或分治恢复单调性。',
    },
  ],
  statement: {
    description: [
      '给你一个字符串 $s$ 和一个整数 $k$，找出 $s$ 中最长子串的长度，要求该子串中每一个字符出现次数都不少于 $k$。',
      '如果不存在这样的子字符串，返回 $0$。',
    ],
    examples: [
      { input: 's = "aaabb", k = 3', output: '3', explanation: '最长子串为 `"aaa"`，其中 `a` 重复了 $3$ 次。' },
      { input: 's = "ababbc", k = 2', output: '5', explanation: '最长子串为 `"ababb"`，`a` 出现 $2$ 次、`b` 出现 $3$ 次。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 10^4$', '$s$ 仅由小写英文字母组成', '$1 \\le k \\le 10^5$'],
  },
  engine: 'sliding-window',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-32', placeholder: 'ababbc', maxLength: 12 },
    { key: 'k', label: 'k =', widthClass: 'w-14', placeholder: '2', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: '"aaabb", k=3', inputs: { s: 'aaabb', k: '3' }, expectedReturn: '3' },
    { id: 'ex2', label: '"ababbc", k=2', inputs: { s: 'ababbc', k: '2' }, expectedReturn: '5' },
    { id: 'edge', label: '"abcde", k=2', inputs: { s: 'abcde', k: '2' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1~12 个小写字母及正整数 k（1~12）。',
  codeSpecs: CODE_SPECS_395,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    const k = parseIntScalar(inputs.k ?? '', 1, 12);
    if (s.length < 1 || s.length > 12 || !/^[a-z]+$/.test(s) || k === null) {
      return invalidFrame('请输入 $1 \\sim 12$ 个小写字母以及整数 $k \\in [1, 12]$。');
    }
    const items = s.split('');
    const frames: V2TraceFrame[] = [];
    const totalUnique = new Set(items).size;
    let ans = 0;
    let bestRange: [number, number] | null = null;
    const MAX_FRAMES = 68;

    frames.push(
      slidingFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}", k = ${k} (总种类=${totalUnique})`,
          caption: `传入 "${s}" 与 $k = ${k}$：依次枚举窗口内允许的字符种类上限 $t = 1 \\dots ${totalUnique}$ 运行滑动窗口。`,
          vars: [
            { name: 's', value: `"${s}"`, changed: true, tone: 'sky' },
            { name: 'k', value: String(k), tone: 'sky' },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_395, badges: [{ label: 'k', value: String(k), tone: 'sky' }, { label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    for (let t = 1; t <= totalUnique; t++) {
      const cnt = new Array<number>(26).fill(0);
      let left = 0;
      let distinct = 0;
      let ok = 0;

      if (frames.length < MAX_FRAMES) {
        frames.push(
          slidingFrame(
            {
              stage: 'INIT',
              stageLabel: `枚举 t = ${t}`,
              lineKey: 'initTarget',
              inlay: `目标种类 t = ${t}，重置滑窗`,
              caption: `开始第 $${t}$ 轮滑窗：限定窗口内至多含 $t = ${t}$ 种不同字符，要求全部字符频次 $\\ge ${k}$。`,
              vars: [
                { name: 't', value: String(t), changed: true, tone: 'sky' },
                { name: 'distinct/ok', value: '0/0' },
                { name: 'ans', value: String(ans) },
              ],
            },
            { items, left: 0, right: -1, windowTone: 'sky' },
            { legend: LEGEND_395, badges: [{ label: '目标 t', value: String(t), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      }

      for (let right = 0; right < s.length; right++) {
        const c = s.charCodeAt(right) - 97;
        if (cnt[c] === 0) distinct++;
        cnt[c]++;
        if (cnt[c] === k) ok++;

        if (distinct > t) {
          while (distinct > t) {
            const l = s.charCodeAt(left) - 97;
            if (cnt[l] === k) ok--;
            cnt[l]--;
            if (cnt[l] === 0) distinct--;
            left++;
          }
          if (frames.length < MAX_FRAMES) {
            frames.push(
              slidingFrame(
                {
                  stage: 'ITER',
                  stageLabel: `t=${t} 收缩`,
                  lineKey: 'shrink',
                  inlay: `种类超 ${t} → left 缩至 ${left}`,
                  caption: `右扩 $s[${right}] = \\text{'${s[right]}'}$ 后字符种类超出 $t = ${t}$，左指针收缩至 $\\text{left} = ${left}$ 恢复至多 $${t}$ 种。`,
                  vars: [
                    { name: 't', value: String(t) },
                    { name: 'window', value: `[${left}, ${right}]`, changed: true, tone: 'pink' },
                    { name: 'distinct/ok', value: `${distinct}/${ok}`, changed: true },
                  ],
                },
                { items, left, right, windowTone: 'pink' },
                {
                  legend: LEGEND_395,
                  badges: [
                    { label: '目标 t', value: String(t), tone: 'sky' },
                    { label: 'ok/distinct', value: `${ok}/${distinct}`, tone: 'pink' },
                    { label: 'ans', value: String(ans), tone: 'emerald' },
                  ],
                }
              )
            );
          }
        } else if (frames.length < MAX_FRAMES && !(distinct === t && ok === t)) {
          frames.push(
            slidingFrame(
              {
                stage: 'ITER',
                stageLabel: `t=${t} 扩张`,
                lineKey: 'expand',
                inlay: `入窗 '${s[right]}' → distinct=${distinct}, ok=${ok}`,
                caption: `右端纳入 $s[${right}] = \\text{'${s[right]}'}$（频次 $${cnt[c]}$），当前种类 $${distinct}$、达标 $${ok}$。`,
                vars: [
                  { name: 't', value: String(t) },
                  { name: 'window', value: `[${left}, ${right}]`, changed: true, tone: 'sky' },
                  { name: 'distinct/ok', value: `${distinct}/${ok}`, changed: true },
                ],
              },
              { items, left, right, windowTone: 'sky' },
              {
                legend: LEGEND_395,
                badges: [
                  { label: '目标 t', value: String(t), tone: 'sky' },
                  { label: 'ok/distinct', value: `${ok}/${distinct}`, tone: 'sky' },
                  { label: 'ans', value: String(ans), tone: 'emerald' },
                ],
              }
            )
          );
        }

        if (distinct === t && ok === t) {
          const len = right - left + 1;
          const improved = len > ans;
          if (improved) {
            ans = len;
            bestRange = [left, right];
          }
          if (frames.length < MAX_FRAMES || improved) {
            frames.push(
              slidingFrame(
                {
                  stage: 'ITER',
                  stageLabel: improved ? '刷新最长' : '合法命中',
                  lineKey: 'updateAns',
                  inlay: `distinct==ok==${t} → len=${len}${improved ? ' (新最优!)' : ''}`,
                  caption: `窗口 $[${left}, ${right}]$ 内全部 $${t}$ 种字符频次均 $\\ge ${k}$，长度 $${len}$${
                    improved ? `，刷新最优解 $\\text{ans} = ${ans}$！` : `，保持最优 $\\text{ans} = ${ans}$。`
                  }`,
                  vars: [
                    { name: 't', value: String(t) },
                    { name: 'window', value: `[${left}, ${right}]`, changed: true, tone: 'emerald' },
                    { name: 'ans', value: String(ans), changed: improved, tone: 'emerald' },
                  ],
                },
                { items, left, right, windowTone: 'emerald' },
                {
                  legend: LEGEND_395,
                  badges: [
                    { label: '目标 t', value: String(t), tone: 'sky' },
                    { label: 'ok/distinct', value: `${ok}/${distinct}`, tone: 'emerald' },
                    { label: 'ans', value: String(ans), tone: 'emerald' },
                  ],
                }
              )
            );
          }
        }
      }
    }

    frames.push(
      slidingFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption:
            ans > 0 && bestRange
              ? `全部种类上限枚举完成，最长合法子串为 \`"${s.slice(bestRange[0], bestRange[1] + 1)}"\`，长度 $${ans}$。`
              : `全部种类上限枚举完成，不存在每个字符至少出现 $${k}$ 次的子串，返回 $0$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          items,
          left: bestRange ? bestRange[0] : 0,
          right: bestRange ? bestRange[1] : -1,
          windowTone: 'emerald',
          isReturn: true,
        },
        { legend: LEGEND_395, badges: [{ label: '最长长度', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #1477 找两个和为目标值且不重叠的子数组 (sliding-window)
 * ========================================================================== */

const CODE_SPECS_1477: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [6, 9, 13, 19],
    lineMap: { entry: 1, init: 3, expand: 8, shrink: 10, hitPair: 15, return: 22 },
    code: `func minSumOfLengths(arr []int, target int) int {
    n, inf := len(arr), 1<<30
    dp := make([]int, n+1)
    for i := range dp { dp[i] = inf }
    ans, left, s := inf, 0, 0
    for right := 0; right < n; right++ {
        s += arr[right]
        for s > target {
            s -= arr[left]
            left++
        }
        dp[right+1] = dp[right]
        if s == target {
            cur := right - left + 1
            dp[right+1] = min(dp[right+1], cur)
            if dp[left] < inf {
                ans = min(ans, dp[left]+cur)
            }
        }
    }
    if ans >= inf { return -1 }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [6, 8, 12, 17],
    lineMap: { entry: 2, init: 4, expand: 7, shrink: 9, hitPair: 14, return: 17 },
    code: `class Solution:
    def minSumOfLengths(self, arr: list[int], target: int) -> int:
        n, INF = len(arr), 10**9
        dp = [INF] * (n + 1)
        ans, left, s = INF, 0, 0
        for right, x in enumerate(arr):
            s += x
            while s > target:
                s -= arr[left]
                left += 1
            dp[right + 1] = dp[right]
            if s == target:
                cur = right - left + 1
                dp[right + 1] = min(dp[right + 1], cur)
                if dp[left] < INF:
                    ans = min(ans, dp[left] + cur)
        return -1 if ans >= INF else ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 10, 14, 21],
    lineMap: { entry: 3, init: 5, expand: 8, shrink: 10, hitPair: 16, return: 21 },
    code: `class Solution {
public:
    int minSumOfLengths(const vector<int>& arr, int target) {
        int n = arr.size(), INF = INT_MAX / 2;
        vector<int> dp(n + 1, INF);
        int ans = INF, left = 0, s = 0;
        for (int right = 0; right < n; ++right) {
            s += arr[right];
            while (s > target) {
                s -= arr[left++];
            }
            dp[right + 1] = dp[right];
            if (s == target) {
                int cur = right - left + 1;
                dp[right + 1] = min(dp[right + 1], cur);
                if (dp[left] < INF) {
                    ans = min(ans, dp[left] + cur);
                }
            }
        }
        return ans >= INF ? -1 : ans;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [6, 9, 13, 20],
    lineMap: { entry: 2, init: 4, expand: 8, shrink: 10, hitPair: 16, return: 21 },
    code: `class Solution {
    public int minSumOfLengths(int[] arr, int target) {
        int n = arr.length, INF = Integer.MAX_VALUE / 2;
        int[] dp = new int[n + 1];
        Arrays.fill(dp, INF);
        int ans = INF, left = 0, s = 0;
        for (int right = 0; right < n; right++) {
            s += arr[right];
            while (s > target) {
                s -= arr[left++];
            }
            dp[right + 1] = dp[right];
            if (s == target) {
                int cur = right - left + 1;
                dp[right + 1] = Math.min(dp[right + 1], cur);
                if (dp[left] < INF) {
                    ans = Math.min(ans, dp[left] + cur);
                }
            }
        }
        return ans >= INF ? -1 : ans;
    }
}`,
  },
];

// Align exact Go expand/shrink/hitPair lines for #1477
CODE_SPECS_1477[0].lineMap = { entry: 1, init: 3, expand: 7, shrink: 9, hitPair: 16, return: 22 };
CODE_SPECS_1477[1].lineMap = { entry: 2, init: 4, expand: 7, shrink: 9, hitPair: 16, return: 17 };
CODE_SPECS_1477[2].lineMap = { entry: 3, init: 5, expand: 8, shrink: 10, hitPair: 17, return: 21 };
CODE_SPECS_1477[3].lineMap = { entry: 2, init: 4, expand: 8, shrink: 10, hitPair: 17, return: 21 };

const LEGEND_1477: V2TraceFrame['legend'] = [
  { label: '当前滑动窗口', tone: 'sky' },
  { label: '和超 target 收缩', tone: 'pink' },
  { label: '命中 target / 配对 dp[left]', tone: 'emerald' },
];

export const SPEC_1477: V2ProblemSpec = {
  id: 1477,
  archetype: '滑动窗口 + 前缀最短 DP 配对',
  triggerCue: '看到「正整数数组中找**两个互不重叠**且和均为 `target` 的子数组、求最小长度和」，优先想到**单调滑窗锁定命中区间 + 一维前缀最短数组 `dp[left]` 直接配对**。',
  summary: '利用元素全正单调性滑窗找出每个右端点的唯一命中窗口 `[left, right]`，用 `dp[i]` 维护前 $i$ 个元素的最短命中长度，命中时直接以 `dp[left] + cur` 配对取最小。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '先贪心选出全局最短的命中子数组为什么会错？',
      lead: '反例 `arr = [1,1,2,2,1,1], target = 4`：全局最短命中是正中间的 `[2,2]`（长 $2$），但它同时与 `[1,1,2]`、`[2,1,1]` 重叠，选了它就无解；放弃它反而能配出长度和 $3 + 3 = 6$。',
      bullets: [
        '局部最短可能挡住两侧更优搭配，必须覆盖所有分割点。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '元素全正保证滑窗单调，前缀数组 `dp[left]` 天然隔离重叠',
      lead: '因为 `arr[i] >= 1`，固定右端点时窗口和随左端右移严格递减，滑窗可在 $O(n)$ 内找出所有和恰好等于 `target` 的窗口 `[left, right]`。',
      bullets: [
        '只要额外维护 `dp[i]` = 前 $i$ 个元素（下标 $0 \\dots i-1$）中最短命中长度，当前窗口 `[left, right]` 左侧的所有合法搭配已浓缩在 `dp[left]` 中。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一趟扫描同时维护滑窗、前缀最优与双段配对',
      lead: '每轮右扩并收缩至 `s <= target`，先继承 `dp[right+1] = dp[right]`；若 `s == target`，令 `cur = right - left + 1`，更新 `dp[right+1] = min(dp[right+1], cur)`，并以 `dp[left] + cur` 刷新 `ans`。',
      formula: 'dp[r+1] = \\min\\bigl(dp[r],\\; r - l + 1\\bigr), \\qquad \\text{ans} = \\min\\bigl(\\text{ans},\\; dp[l] + (r - l + 1)\\bigr)',
      formulaCaption: '配对查询的是 `dp[l]` 而非 `dp[r+1]`，天然保证两段区间下标严格满足 $r_1 < l \\le r$ 互不重叠。',
      bullets: [
        '若最终 `ans` 仍为无穷大哨兵则返回 $-1$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '无穷大哨兵直接取 `INT_MAX` 导致加法溢出',
      detail: '若 `dp[left]` 为 `INT_MAX`，计算 `dp[left] + cur` 会溢出成负数；应取 `INT_MAX / 2` 或先判 `dp[left] < INF`。',
    },
    {
      label: '配对误查 `dp[right]` 导致重叠',
      detail: '必须查当前窗口左边界之前的 `dp[left]`，才能保证第一段完全落在 `[0, left - 1]` 内。',
    },
    {
      label: '忽略唯一命中区间导致的无解',
      detail: '当数组只有一个子数组和为 `target` 时，`dp[left]` 恒为 $\\infty$，最终必须返回 $-1$。',
    },
  ],
  statement: {
    description: [
      '给你一个正整数数组 `arr` 和一个整数 `target`，找出两个**互不重叠**的子数组且它们的和都等于 `target`。',
      '返回满足要求的两个子数组长度和的最小值；若不存在则返回 $-1$。',
    ],
    examples: [
      { input: 'arr = [3, 2, 2, 4, 3], target = 3', output: '2', explanation: '选首尾两个 `[3]`，长度和为 $1 + 1 = 2$。' },
      { input: 'arr = [4, 3, 2, 6, 2, 3, 4], target = 6', output: '-1', explanation: '只有一个和为 $6$ 的子数组 `[6]`，无法凑成两段。' },
    ],
    constraints: ['$1 \\le \\text{arr.length} \\le 10^5$', '$1 \\le \\text{arr}[i] \\le 1000$', '$1 \\le \\text{target} \\le 10^8$'],
  },
  engine: 'sliding-window',
  inputFields: [
    { key: 'arr', label: 'arr =', widthClass: 'w-44', placeholder: '3, 2, 2, 4, 3', maxLength: 40 },
    { key: 'target', label: 'target =', widthClass: 'w-16', placeholder: '3', maxLength: 5 },
  ],
  presets: [
    { id: 'ex1', label: '[3,2,2,4,3], t=3', inputs: { arr: '3, 2, 2, 4, 3', target: '3' }, expectedReturn: '2' },
    { id: 'ex3', label: '[4,3,2,6,2,3,4], t=6', inputs: { arr: '4, 3, 2, 6, 2, 3, 4', target: '6' }, expectedReturn: '-1' },
    { id: 'edge', label: '[1,1,2,2,1,1], t=4', inputs: { arr: '1, 1, 2, 2, 1, 1', target: '4' }, expectedReturn: '6' },
  ],
  invalidMessage: '请输入 1~10 个正整数（1~999）与正目标值 target。',
  codeSpecs: CODE_SPECS_1477,
  generateTrace(inputs) {
    const arr = parseIntList(inputs.arr ?? '', 1, 10, 1, 999);
    const target = parseIntScalar(inputs.target ?? '', 1, 9999);
    if (!arr || target === null) {
      return invalidFrame('请输入 $1 \\sim 10$ 个正整数以及正目标值 `target`。');
    }
    const n = arr.length;
    const INF = 1e9;
    const items = arr.map(String);
    const dp = new Array<number>(n + 1).fill(INF);
    const frames: V2TraceFrame[] = [];
    let ans = INF;
    let left = 0;
    let sum = 0;
    let bestWindow: [number, number] | null = null;
    const fmtInf = (v: number) => (v >= INF ? '∞' : String(v));

    frames.push(
      slidingFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `arr = [${arr.join(', ')}], target = ${target}`,
          caption: `传入正整数数组 $[${arr.join(', ')}]$ 与 $\\text{target} = ${target}$，滑窗找命中段并用 \`dp[left]\` 配对。`,
          vars: [
            { name: 'n', value: String(n) },
            { name: 'target', value: String(target), changed: true, tone: 'sky' },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_1477, badges: [{ label: 'sum', value: '0', tone: 'sky' }, { label: 'ans', value: '∞', tone: 'emerald' }] }
      )
    );

    frames.push(
      slidingFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'dp = [∞...], left = 0, sum = 0, ans = ∞',
          caption: '初始化前缀最短数组 `dp` 全为 $\\infty$，准备单趟滑窗扫描。',
          vars: [
            { name: 'left', value: '0', changed: true },
            { name: 'sum', value: '0', changed: true },
            { name: 'ans', value: '∞', changed: true },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_1477, badges: [{ label: 'sum', value: '0', tone: 'sky' }, { label: 'ans', value: '∞', tone: 'emerald' }] }
      )
    );

    for (let right = 0; right < n; right++) {
      sum += arr[right];
      if (sum > target) {
        while (sum > target) {
          sum -= arr[left];
          left++;
        }
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: '超标收缩',
              lineKey: 'shrink',
              inlay: `加入 ${arr[right]} 后超 target → left 缩至 ${left}, sum=${sum}`,
              caption: `纳入 $\\text{arr}[${right}] = ${arr[right]}$ 后窗口和超过 $${target}$，左指针收缩至 $\\text{left} = ${left}$，窗口和降至 $${sum}$。`,
              vars: [
                { name: 'window', value: left <= right ? `[${left}, ${right}]` : '空', changed: true, tone: 'pink' },
                { name: 'sum', value: String(sum), changed: true, tone: 'pink' },
                { name: 'ans', value: fmtInf(ans) },
              ],
            },
            { items, left, right, windowTone: 'pink' },
            { legend: LEGEND_1477, badges: [{ label: 'sum', value: String(sum), tone: 'pink' }, { label: 'ans', value: fmtInf(ans), tone: 'emerald' }] }
          )
        );
      } else if (sum !== target) {
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: '右端扩张',
              lineKey: 'expand',
              inlay: `sum += arr[${right}](${arr[right]}) = ${sum}`,
              caption: `右指针扩张纳入 $\\text{arr}[${right}] = ${arr[right]}$，当前窗口 $[${left}, ${right}]$ 和为 $${sum} < ${target}$。`,
              vars: [
                { name: 'window', value: `[${left}, ${right}]`, changed: true, tone: 'sky' },
                { name: 'sum', value: String(sum), changed: true, tone: 'sky' },
                { name: 'dp[r+1]', value: fmtInf(dp[right]) },
              ],
            },
            { items, left, right, windowTone: 'sky' },
            { legend: LEGEND_1477, badges: [{ label: 'sum', value: String(sum), tone: 'sky' }, { label: 'ans', value: fmtInf(ans), tone: 'emerald' }] }
          )
        );
      }

      dp[right + 1] = dp[right];
      if (sum === target) {
        const cur = right - left + 1;
        dp[right + 1] = Math.min(dp[right + 1], cur);
        const prevBest = dp[left];
        const paired = prevBest < INF;
        const improved = paired && prevBest + cur < ans;
        if (improved) {
          ans = prevBest + cur;
          bestWindow = [left, right];
        }
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: paired ? '命中并配对' : '命中记录',
              lineKey: 'hitPair',
              inlay: paired
                ? `命中长 ${cur} + dp[${left}](${prevBest}) = ${prevBest + cur}`
                : `命中 [${left},${right}] 长 ${cur}，左侧尚无历史命中`,
              caption: paired
                ? `窗口 $[${left}, ${right}]$ 命中 $\\text{target} = ${target}$（长 $${cur}$），与左侧不重叠最优 $\\text{dp}[${left}] = ${prevBest}$ 配对得总长 $${prevBest + cur}$${
                    improved ? `，刷新最优 $\\text{ans} = ${ans}$！` : '。'
                  }`
                : `窗口 $[${left}, ${right}]$ 命中 $\\text{target} = ${target}$（长 $${cur}$），更新 $\\text{dp}[${right + 1}] = ${dp[right + 1]}$，左侧尚无前序命中可配对。`,
              vars: [
                { name: 'cur', value: String(cur), changed: true, tone: 'emerald' },
                { name: `dp[${left}]`, value: fmtInf(prevBest), tone: paired ? 'emerald' : 'neutral' },
                { name: 'ans', value: fmtInf(ans), changed: improved, tone: 'emerald' },
              ],
            },
            { items, left, right, windowTone: 'emerald' },
            {
              legend: LEGEND_1477,
              badges: [
                { label: `dp[${left}]`, value: fmtInf(prevBest), tone: 'sky' },
                { label: 'ans', value: fmtInf(ans), tone: 'emerald' },
              ],
            }
          )
        );
      }
    }

    const ret = ans >= INF ? -1 : ans;
    frames.push(
      slidingFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ret}`,
          caption:
            ret === -1
              ? `遍历完成，未能找到两段互不重叠且和为 $${target}$ 的子数组，返回 $-1$。`
              : `遍历完成，两段互不重叠目标子数组的最小总长度为 $${ret}$。`,
          vars: [{ name: 'ans', value: String(ret), changed: true, tone: ret === -1 ? 'pink' : 'emerald' }],
          returnValue: String(ret),
        },
        {
          items,
          left: bestWindow ? bestWindow[0] : 0,
          right: bestWindow ? bestWindow[1] : -1,
          windowTone: ret === -1 ? 'pink' : 'emerald',
          isReturn: true,
        },
        { legend: LEGEND_1477, badges: [{ label: '最终答案', value: String(ret), tone: ret === -1 ? 'pink' : 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #2747 统计没有收到请求的服务器数目 (sliding-window)
 * ========================================================================== */

const CODE_SPECS_2747: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [2, 10, 15, 22, 24],
    lineMap: { entry: 1, sortOffline: 2, enterLog: 11, leaveLog: 17, writeAns: 22, return: 24 },
    code: `func countServers(n int, logs [][]int, x int, queries []int) []int {
    sort.Slice(logs, func(i, j int) bool { return logs[i][1] < logs[j][1] })
    order := make([]int, len(queries))
    for i := range order { order[i] = i }
    sort.Slice(order, func(a, b int) bool { return queries[order[a]] < queries[order[b]] })
    cnt, ans := make([]int, n+1), make([]int, len(queries))
    left, right, active := 0, 0, 0
    for _, i := range order {
        q := queries[i]
        for right < len(logs) && logs[right][1] <= q {
            id := logs[right][0]; cnt[id]++
            if cnt[id] == 1 { active++ }
            right++
        }
        for left < right && logs[left][1] < q-x {
            id := logs[left][0]; cnt[id]--
            if cnt[id] == 0 { active-- }
            left++
        }
        ans[i] = n - active
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 9, 14, 18, 19],
    lineMap: { entry: 2, sortOffline: 3, enterLog: 10, leaveLog: 15, writeAns: 18, return: 19 },
    code: `class Solution:
    def countServers(self, n: int, logs: list[list[int]], x: int, queries: list[int]) -> list[int]:
        logs.sort(key=lambda t: t[1])
        order = sorted(range(len(queries)), key=lambda i: queries[i])
        cnt, ans = [0] * (n + 1), [0] * len(queries)
        left = right = active = 0
        for i in order:
            q = queries[i]
            while right < len(logs) and logs[right][1] <= q:
                sid = logs[right][0]; cnt[sid] += 1
                if cnt[sid] == 1: active += 1
                right += 1
            while left < right and logs[left][1] < q - x:
                sid = logs[left][0]; cnt[sid] -= 1
                if cnt[sid] == 0: active -= 1
                left += 1
            ans[i] = n - active
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 12, 16, 20, 22],
    lineMap: { entry: 3, sortOffline: 4, enterLog: 13, leaveLog: 17, writeAns: 20, return: 22 },
    code: `class Solution {
public:
    vector<int> countServers(int n, vector<vector<int>>& logs, int x, vector<int>& queries) {
        sort(logs.begin(), logs.end(), [](auto& a, auto& b) { return a[1] < b[1]; });
        int m = queries.size();
        vector<int> order(m), cnt(n + 1), ans(m);
        iota(order.begin(), order.end(), 0);
        sort(order.begin(), order.end(), [&](int a, int b) { return queries[a] < queries[b]; });
        int left = 0, right = 0, active = 0;
        for (int i : order) {
            int q = queries[i];
            while (right < (int)logs.size() && logs[right][1] <= q) {
                if (++cnt[logs[right++][0]] == 1) ++active;
            }
            while (left < right && logs[left][1] < q - x) {
                if (--cnt[logs[left++][0]] == 0) --active;
            }
            ans[i] = n - active;
        }
        return ans;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 11, 15, 19, 21],
    lineMap: { entry: 2, sortOffline: 3, enterLog: 12, leaveLog: 16, writeAns: 19, return: 21 },
    code: `class Solution {
    public int[] countServers(int n, int[][] logs, int x, int[] queries) {
        Arrays.sort(logs, (a, b) -> a[1] - b[1]);
        int m = queries.length;
        Integer[] order = new Integer[m];
        for (int i = 0; i < m; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> queries[a] - queries[b]);
        int[] cnt = new int[n + 1], ans = new int[m];
        int left = 0, right = 0, active = 0;
        for (int i : order) {
            int q = queries[i];
            while (right < logs.length && logs[right][1] <= q) {
                if (++cnt[logs[right++][0]] == 1) active++;
            }
            while (left < right && logs[left][1] < q - x) {
                if (--cnt[logs[left++][0]] == 0) active--;
            }
            ans[i] = n - active;
        }
        return ans;
    }
}`,
  },
];

// Align exact lines for #2747
CODE_SPECS_2747[0].breakpoints = [2, 10, 15, 20, 22];
CODE_SPECS_2747[0].lineMap = { entry: 1, sortOffline: 2, enterLog: 11, leaveLog: 16, writeAns: 20, return: 22 };
CODE_SPECS_2747[1].breakpoints = [3, 9, 13, 17, 18];
CODE_SPECS_2747[1].lineMap = { entry: 2, sortOffline: 3, enterLog: 10, leaveLog: 14, writeAns: 17, return: 18 };
CODE_SPECS_2747[2].breakpoints = [4, 12, 15, 18, 20];
CODE_SPECS_2747[2].lineMap = { entry: 3, sortOffline: 4, enterLog: 13, leaveLog: 16, writeAns: 18, return: 20 };
CODE_SPECS_2747[3].breakpoints = [3, 12, 15, 18, 20];
CODE_SPECS_2747[3].lineMap = { entry: 2, sortOffline: 3, enterLog: 13, leaveLog: 16, writeAns: 18, return: 20 };

const LEGEND_2747: V2TraceFrame['legend'] = [
  { label: '窗口内日志 [q-x, q]', tone: 'sky' },
  { label: '过期出窗 (< q-x)', tone: 'pink' },
  { label: '写入离线查询答案', tone: 'emerald' },
];

export const SPEC_2747: V2ProblemSpec = {
  id: 2747,
  archetype: '离线排序 + 时间轴滑动窗口',
  triggerCue: '看到「多组查询统计固定跨度闭区间 $[q - x, q]$ 内未收到请求的服务器数」，优先想到**日志与查询下标双排序（离线化）+ 滑动窗口计数 `cnt[id]` 与 `active`**。',
  summary: '按时间升序排列日志与查询下标，使查询区间 $[q - x, q]$ 两端点单调右移；滑动窗口维护各服务器日志条数与活跃数 `active`，按原下标写回 `n - active`。',
  timeTex: 'O(L\\log L + Q\\log Q)',
  spaceTex: 'O(n + Q)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每个查询独立遍历日志或二分统计为什么会超时？',
      lead: '日志条数 $L$ 与查询数 $Q$ 均达 $10^5$，逐查询扫描需 $O(Q \\cdot L) = 10^{10}$；即便先二分定位时间段，统计该段内不同 `server_id` 个数最坏仍需线性扫完整个窗口。',
      bullets: [
        '相邻查询的时间区间往往大量重叠，重复统计造成巨大浪费。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '把查询离线排序，主动构造出「双指针不回头」的单调性',
      lead: '若将 `logs` 按时间排序、同时按 `queries[i]` 升序排列**查询下标**，则随着查询推进，右界 $q$ 与左界 $q - x$ 同时单调不减，每条日志至多入窗一次、出窗一次。',
      bullets: [
        '同一服务器在窗内可能有多条日志，必须维护频次 `cnt[id]`：从 $0 \\to 1$ 令 `active++`，从 $1 \\to 0$ 令 `active--`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '闭区间边界 `<= q` 入窗、`< q - x` 出窗，按原下标写回答案',
      lead: '按升序查询下标 `i` 处理 `q = queries[i]`：右指针纳入所有 `time <= q`，左指针移出所有 `time < q - x`，随后写回 `ans[i] = n - active`。',
      formula: '\\text{ans}[i] = n - \\bigl|\\{\\text{sid} \\mid \\exists (\\text{sid}, t) \\in \\text{logs},\\; q_i - x \\le t \\le q_i\\}\\bigr|',
      formulaCaption: '排序复杂度 $O(L\\log L + Q\\log Q)$，滑窗扫描均摊严格线性 $O(L + Q)$。',
      bullets: [
        '只排序查询下标而不直接打乱输出顺序，保证结果严格对齐原查询次序。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '闭区间开闭符号写反',
      detail: '入窗必须含等号 `time <= q`，出窗必须严格小于 `time < q - x`，否则恰好落在端点的日志会被误判。',
    },
    {
      label: '用集合直接增删 `server_id`',
      detail: '同一服务器窗内有 $2$ 条日志时，第 $1$ 条出窗若直接从集合删掉该 id，会误删仍在窗内的第 $2$ 条；必须用计数数组 `cnt[id]`。',
    },
    {
      label: '忘记按原查询下标写回答案',
      detail: '离线排序改变了处理顺序，答案必须写入 `ans[origIdx]` 而非按循环序号追加。',
    },
  ],
  statement: {
    description: [
      '给你服务器总数 $n$、日志列表 `logs`（`[server_id, time]`）、时间窗口跨度 $x$ 及查询数组 `queries`。',
      '返回与 `queries` 等长的数组 `arr`，其中 `arr[i]` 表示闭区间 $[\\text{queries}[i] - x,\\, \\text{queries}[i]]$ 内**没有**收到请求的服务器数目。',
    ],
    examples: [
      { input: 'n = 3, logs = [[1,3],[2,6],[1,5]], x = 5, queries = [10, 11]', output: '[1, 2]', explanation: '区间 $[5,10]$ 活跃服务器为 $\\{1,2\\}$ 剩 $1$ 台；$[6,11]$ 仅剩 $\\{2\\}$ 故未收到请求为 $2$ 台。' },
      { input: 'n = 3, logs = [[2,4],[2,1],[1,2],[3,1]], x = 2, queries = [3, 4]', output: '[0, 1]' },
    ],
    constraints: ['$1 \\le n, L, Q \\le 10^5$', '$1 \\le \\text{logs}[i][0] \\le n$', '$1 \\le x < \\text{queries}[i] \\le 10^6$'],
  },
  engine: 'sliding-window',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-14', placeholder: '3', maxLength: 2 },
    { key: 'logs', label: 'logs =', widthClass: 'w-44', placeholder: '1:3, 2:6, 1:5', maxLength: 50 },
    { key: 'x', label: 'x =', widthClass: 'w-14', placeholder: '5', maxLength: 3 },
    { key: 'queries', label: 'q =', widthClass: 'w-28', placeholder: '10, 11', maxLength: 24 },
  ],
  presets: [
    { id: 'ex1', label: 'Ex1 [10,11]', inputs: { n: '3', logs: '1:3, 2:6, 1:5', x: '5', queries: '10, 11' }, expectedReturn: '[1, 2]' },
    { id: 'ex2', label: 'Ex2 [3,4]', inputs: { n: '3', logs: '2:4, 2:1, 1:2, 3:1', x: '2', queries: '3, 4' }, expectedReturn: '[0, 1]' },
    { id: 'edge', label: '乱序查询 [8,3]', inputs: { n: '3', logs: '1:2, 1:4', x: '1', queries: '8, 3' }, expectedReturn: '[3, 2]' },
  ],
  invalidMessage: '请按格式输入：n(1~9)，logs 如 "1:3, 2:6"（最多 8 条），正整数 x，以及 queries（1~5 个）。',
  codeSpecs: CODE_SPECS_2747,
  generateTrace(inputs) {
    const n = parseIntScalar(inputs.n ?? '', 1, 9);
    const x = parseIntScalar(inputs.x ?? '', 1, 999);
    const queries = parseIntList(inputs.queries ?? '', 1, 5, 1, 9999);
    if (n === null || x === null || !queries) {
      return invalidFrame('请检查输入：`n` ∈ [1,9]，`x` ≥ 1，`queries` 为 1~5 个正整数。');
    }
    const rawLogs = parseLogPairs(inputs.logs ?? '', n, 1, 8);
    if (!rawLogs) {
      return invalidFrame('请用 `id:time` 逗号分隔格式输入 1~8 条日志（如 `1:3, 2:6, 1:5`），且 `1 <= id <= n`。');
    }

    const sortedLogs = [...rawLogs].sort((a, b) => a[1] - b[1]);
    const items = sortedLogs.map(([sid, t]) => `S${sid}@${t}`);
    const order = queries.map((_, i) => i).sort((a, b) => queries[a] - queries[b]);
    const cnt = new Array<number>(n + 1).fill(0);
    const ans = new Array<number>(queries.length).fill(0);
    const frames: V2TraceFrame[] = [];
    let left = 0;
    let right = 0;
    let active = 0;

    frames.push(
      slidingFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n=${n}, x=${x}, |logs|=${sortedLogs.length}, queries=[${queries.join(',')}]`,
          caption: `共 $${n}$ 台服务器、$${sortedLogs.length}$ 条日志与跨度 $x = ${x}$，先将日志与查询下标双排序后执行时间轴滑窗。`,
          vars: [
            { name: 'n / x', value: `${n} / ${x}`, tone: 'sky' },
            { name: 'queries', value: `[${queries.join(', ')}]` },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_2747, badges: [{ label: 'active', value: '0', tone: 'sky' }, { label: '静默', value: String(n), tone: 'emerald' }] }
      )
    );

    frames.push(
      slidingFrame(
        {
          stage: 'INIT',
          stageLabel: '离线排序',
          lineKey: 'sortOffline',
          inlay: `order = [${order.join(', ')}] (按 q 升序)`,
          caption: `日志按时间升序排列为 [${items.join(', ')}]，查询按时间升序处理下标序列 $[${order.join(', ')}]$。`,
          vars: [
            { name: 'order', value: `[${order.join(', ')}]`, changed: true, tone: 'sky' },
            { name: 'left/right', value: '0/0' },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_2747, badges: [{ label: 'active', value: '0', tone: 'sky' }, { label: '静默', value: String(n), tone: 'emerald' }] }
      )
    );

    for (const origIdx of order) {
      const q = queries[origIdx];
      const loTime = q - x;
      while (right < sortedLogs.length && sortedLogs[right][1] <= q) {
        const [sid, t] = sortedLogs[right];
        cnt[sid]++;
        if (cnt[sid] === 1) active++;
        right++;
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: `q=${q} 入窗`,
              lineKey: 'enterLog',
              inlay: `S${sid}@${t} ≤ ${q} 入窗 → active=${active}`,
              caption: `处理查询 $q = ${q}$（区间 $[${loTime}, ${q}]$）：日志 \`S${sid}@${t}\` 满足 $t \\le ${q}$ 入窗，活跃服务器数 $\\text{active} = ${active}$。`,
              vars: [
                { name: 'q / [q-x,q]', value: `${q} / [${loTime}, ${q}]`, tone: 'sky' },
                { name: `cnt[S${sid}]`, value: String(cnt[sid]), changed: true, tone: 'sky' },
                { name: 'active', value: String(active), changed: cnt[sid] === 1, tone: 'sky' },
              ],
            },
            { items, left, right: right - 1, windowTone: 'sky' },
            { legend: LEGEND_2747, badges: [{ label: '区间', value: `[${loTime}, ${q}]`, tone: 'sky' }, { label: 'active', value: String(active), tone: 'sky' }] }
          )
        );
      }

      while (left < right && sortedLogs[left][1] < loTime) {
        const [sid, t] = sortedLogs[left];
        cnt[sid]--;
        if (cnt[sid] === 0) active--;
        left++;
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: `q=${q} 出窗`,
              lineKey: 'leaveLog',
              inlay: `S${sid}@${t} < ${loTime} 过期出窗 → active=${active}`,
              caption: `日志 \`S${sid}@${t}\` 满足 $t < ${loTime}$ 已过期出窗，$\\text{cnt}[S${sid}] = ${cnt[sid]}$，活跃服务器数 $\\text{active} = ${active}$。`,
              vars: [
                { name: 'q / [q-x,q]', value: `${q} / [${loTime}, ${q}]`, tone: 'pink' },
                { name: `cnt[S${sid}]`, value: String(cnt[sid]), changed: true, tone: 'pink' },
                { name: 'active', value: String(active), changed: cnt[sid] === 0, tone: 'pink' },
              ],
            },
            { items, left, right: right - 1, windowTone: 'pink' },
            { legend: LEGEND_2747, badges: [{ label: '区间', value: `[${loTime}, ${q}]`, tone: 'pink' }, { label: 'active', value: String(active), tone: 'pink' }] }
          )
        );
      }

      ans[origIdx] = n - active;
      frames.push(
        slidingFrame(
          {
            stage: 'ITER',
            stageLabel: `写回 ans[${origIdx}]`,
            lineKey: 'writeAns',
            inlay: `ans[${origIdx}] = ${n} - ${active} = ${ans[origIdx]}`,
            caption: `区间 $[${loTime}, ${q}]$ 内共有 $${active}$ 台活跃服务器，向原查询下标 $${origIdx}$ 写回静默数 $\\text{ans}[${origIdx}] = ${n} - ${active} = ${ans[origIdx]}$。`,
            vars: [
              { name: 'origIdx', value: String(origIdx), tone: 'emerald' },
              { name: 'active', value: String(active) },
              { name: `ans[${origIdx}]`, value: String(ans[origIdx]), changed: true, tone: 'emerald' },
            ],
          },
          { items, left, right: right - 1, windowTone: 'emerald' },
          { legend: LEGEND_2747, badges: [{ label: '区间', value: `[${loTime}, ${q}]`, tone: 'emerald' }, { label: `ans[${origIdx}]`, value: String(ans[origIdx]), tone: 'emerald' }] }
        )
      );
    }

    const retVal = `[${ans.join(', ')}]`;
    frames.push(
      slidingFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${retVal}`,
          caption: `所有离线查询均已按原下标写回，返回结果 \`${retVal}\`。`,
          vars: [{ name: 'ans', value: retVal, changed: true, tone: 'emerald' }],
          returnValue: retVal,
        },
        { items, left, right: right - 1, windowTone: 'emerald', isReturn: true },
        { legend: LEGEND_2747, badges: [{ label: '最终结果', value: retVal, tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #2904 最短且字典序最小的美丽子字符串 (sliding-window)
 * ========================================================================== */

const CODE_SPECS_2904: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 7, 11, 15, 20],
    lineMap: { entry: 1, init: 2, expand: 5, shrinkOver: 7, trimZero: 12, updateAns: 16, return: 20 },
    code: `func shortestBeautifulSubstring(s string, k int) string {
    ans := ""
    cnt, left := 0, 0
    for right := 0; right < len(s); right++ {
        cnt += int(s[right] - '0')
        for cnt > k {
            cnt -= int(s[left] - '0')
            left++
        }
        if cnt == k && s[right] == '1' {
            for s[left] == '0' {
                left++
            }
            cand := s[left : right+1]
            if ans == "" || len(cand) < len(ans) || (len(cand) == len(ans) && cand < ans) {
                ans = cand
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
    breakpoints: [5, 7, 11, 14, 15],
    lineMap: { entry: 2, init: 3, expand: 6, shrinkOver: 8, trimZero: 12, updateAns: 15, return: 16 },
    code: `class Solution:
    def shortestBeautifulSubstring(self, s: str, k: int) -> str:
        ans = ""
        cnt = left = 0
        for right, ch in enumerate(s):
            cnt += ch == '1'
            while cnt > k:
                cnt -= s[left] == '1'
                left += 1
            if cnt == k and ch == '1':
                while s[left] == '0':
                    left += 1
                cand = s[left:right + 1]
                if not ans or len(cand) < len(ans) or (len(cand) == len(ans) and cand < ans):
                    ans = cand
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 9, 13, 17, 21],
    lineMap: { entry: 3, init: 4, expand: 7, shrinkOver: 9, trimZero: 12, updateAns: 16, return: 20 },
    code: `class Solution {
public:
    string shortestBeautifulSubstring(const string& s, int k) {
        string ans;
        int cnt = 0, left = 0;
        for (int right = 0; right < (int)s.size(); ++right) {
            cnt += s[right] - '0';
            while (cnt > k) {
                cnt -= s[left++] - '0';
            }
            if (cnt == k && s[right] == '1') {
                while (s[left] == '0') ++left;
                string cand = s.substr(left, right - left + 1);
                if (ans.empty() || cand.size() < ans.size() ||
                    (cand.size() == ans.size() && cand < ans)) {
                    ans = cand;
                }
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
    breakpoints: [5, 8, 12, 16, 20],
    lineMap: { entry: 2, init: 3, expand: 7, shrinkOver: 9, trimZero: 12, updateAns: 16, return: 20 },
    code: `class Solution {
    public String shortestBeautifulSubstring(String s, int k) {
        String ans = "";
        int cnt = 0, left = 0;
        for (int right = 0; right < s.length(); right++) {
            char ch = s.charAt(right);
            cnt += ch - '0';
            while (cnt > k) {
                cnt -= s.charAt(left++) - '0';
            }
            if (cnt == k && ch == '1') {
                while (s.charAt(left) == '0') left++;
                String cand = s.substring(left, right + 1);
                if (ans.isEmpty() || cand.length() < ans.length() ||
                    (cand.length() == ans.length() && cand.compareTo(ans) < 0)) {
                    ans = cand;
                }
            }
        }
        return ans;
    }
}`,
  },
];

// Align exact breakpoints for #2904
CODE_SPECS_2904[1].breakpoints = [5, 8, 12, 15, 16];
CODE_SPECS_2904[2].breakpoints = [6, 9, 12, 16, 20];
CODE_SPECS_2904[3].breakpoints = [5, 9, 12, 16, 20];

const LEGEND_2904: V2TraceFrame['legend'] = [
  { label: '当前计数窗口 (≤ k 个 1)', tone: 'sky' },
  { label: '超 k 或跳过前导 0', tone: 'pink' },
  { label: '最短字典序候选', tone: 'emerald' },
];

export const SPEC_2904: V2ProblemSpec = {
  id: 2904,
  archetype: '最短双关键字滑动窗口',
  triggerCue: '看到「二进制串中恰含 $k$ 个 `1`、长度最短且字典序最小的子串」，优先想到**最短候选必以 `1` 起止 + 滑窗维护 $\\le k$ 个 `1` 并在命中时去前导 `0` 比较**。',
  summary: '滑窗保证窗口内 `1` 的个数不超过 $k$，每当凑齐 $k$ 个 `1` 且右端为 `1` 时将左端推进到下一个 `1` 去除前导 `0`，再按 `(长度, 字典序)` 双关键字更新最优解。',
  timeTex: 'O(n^2)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举所有起止区间统计 `1` 的个数有什么结构冗余？',
      lead: '任何以 `0` 开头或以 `0` 结尾的美丽子串，去掉边界 `0` 后 `1` 的个数不变且长度更短，绝对不可能是最短候选。',
      bullets: [
        '因此真正值得比较的候选只剩「起止皆为 `1`、恰好含 $k$ 个 `1`」的至多 $n$ 段。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '滑窗锁定第 $k$ 个 `1`，左端推去前导 `0` 不重不漏',
      lead: '右指针逐位扩张统计窗口内 `1` 的个数 `cnt`：一旦 `cnt > k` 就右移 `left` 吐出最左边的 `1`；当 `cnt == k` 且 `s[right] == \'1\'` 时，持续跳过前导 `0` 让 `s[left] == \'1\'`，立刻得到以 `right` 结尾的唯一最短候选。',
      bullets: [
        '被跳过的前导 `0` 对任何更靠右的终点也只会徒增长度，因此 `left` 单向推进绝不遗漏。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '双关键字比较：第一关键字长度，第二关键字字典序',
      lead: '取出候选 `cand = s[left..right]`，若 `ans` 为空、或 `len(cand) < len(ans)`、或等长且 `cand < ans`，则刷新 `ans = cand`。',
      formula: '\\text{cand} \\prec \\text{ans} \\iff |\\text{cand}| < |\\text{ans}| \\;\\lor\\; \\bigl(|\\text{cand}| = |\\text{ans}| \\land \\text{cand} <_{\\text{lex}} \\text{ans}\\bigr)',
      formulaCaption: '指针移动均摊 $O(n)$，至多 $O(n)$ 次等长字符串比较，总复杂度最坏 $O(n^2)$，在 $n \\le 100$ 下极快。',
      bullets: [
        '若全串 `1` 的个数不足 $k$，始终不触发命中分支，直接返回空串 `""`。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '直接比较字典序而忽略长度优先',
      detail: '例如 `"00001"` 字典序小于 `"11"`，但题目首要要求长度最短，必须先比长度再比字典序。',
    },
    {
      label: '命中时忘记跳过前导 `0`',
      detail: '当 `cnt == k` 时窗口左端可能停在 `0` 上，必须用 `while s[left] == \'0\'` 推到第一个 `1` 才是最短候选。',
    },
    {
      label: '右端为 `0` 时重复比较',
      detail: '只有 `s[right] == \'1\'` 才可能产生新的最短候选，以 `0` 结尾的区间一定严格长于上一步。',
    },
  ],
  statement: {
    description: [
      '给你一个二进制字符串 $s$ 和一个正整数 $k$。如果子字符串中 `1` 的个数恰好等于 $k$，称其为**美丽子字符串**。',
      '返回长度最短且字典序最小的美丽子字符串；若不存在，返回空字符串 `""`。',
    ],
    examples: [
      { input: 's = "100011001", k = 3', output: '"11001"', explanation: '最短长度为 $5$ 的美丽子串仅有 `"11001"`。' },
      { input: 's = "1011", k = 2', output: '"11"', explanation: '最短美丽子串为 `"11"`。' },
      { input: 's = "000", k = 1', output: '""', explanation: '不含 `1`，返回空串。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 100$', '$1 \\le k \\le s.\\text{length}$'],
  },
  engine: 'sliding-window',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: '100011001', maxLength: 14 },
    { key: 'k', label: 'k =', widthClass: 'w-14', placeholder: '3', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: '"100011001", k=3', inputs: { s: '100011001', k: '3' }, expectedReturn: '"11001"' },
    { id: 'ex2', label: '"1011", k=2', inputs: { s: '1011', k: '2' }, expectedReturn: '"11"' },
    { id: 'ex3', label: '"000", k=1', inputs: { s: '000', k: '1' }, expectedReturn: '""' },
  ],
  invalidMessage: '请输入 1~14 位二进制串（仅含 0/1）及正整数 k（1~14）。',
  codeSpecs: CODE_SPECS_2904,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    const k = parseIntScalar(inputs.k ?? '', 1, 14);
    if (s.length < 1 || s.length > 14 || !/^[01]+$/.test(s) || k === null) {
      return invalidFrame('请输入 $1 \\sim 14$ 位二进制串（仅含 `0`/`1`）以及正整数 $k$。');
    }
    const items = s.split('');
    const frames: V2TraceFrame[] = [];
    let ans = '';
    let bestRange: [number, number] | null = null;
    let cnt = 0;
    let left = 0;

    frames.push(
      slidingFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}", k = ${k}`,
          caption: `传入二进制串 "${s}" 与 $k = ${k}$，滑窗锁定含恰好 $${k}$ 个 \`1\` 且首尾为 \`1\` 的最短字典序最小子串。`,
          vars: [
            { name: 's', value: `"${s}"`, changed: true, tone: 'sky' },
            { name: 'k', value: String(k), tone: 'sky' },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_2904, badges: [{ label: 'cnt(1)', value: '0', tone: 'sky' }, { label: 'ans', value: '""', tone: 'emerald' }] }
      )
    );

    frames.push(
      slidingFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'ans = "", cnt = 0, left = 0',
          caption: '初始化最优串 `ans = ""`、窗口内 `1` 的个数 `cnt = 0` 与左边界 `left = 0`。',
          vars: [
            { name: 'cnt', value: '0', changed: true },
            { name: 'left', value: '0', changed: true },
            { name: 'ans', value: '""', changed: true },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_2904, badges: [{ label: 'cnt(1)', value: '0', tone: 'sky' }, { label: 'ans', value: '""', tone: 'emerald' }] }
      )
    );

    for (let right = 0; right < s.length; right++) {
      const ch = s[right];
      if (ch === '1') cnt++;

      if (cnt > k) {
        while (cnt > k) {
          if (s[left] === '1') cnt--;
          left++;
        }
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: '超 k 收缩',
              lineKey: 'shrinkOver',
              inlay: `cnt>${k} → 收缩 left 至 ${left}, cnt=${cnt}`,
              caption: `纳入 $s[${right}] = \\text{'1'}$ 后窗内 \`1\` 的个数超出 $${k}$，左指针收缩至 $${left}$ 恢复 $\\text{cnt} = ${cnt}$。`,
              vars: [
                { name: 'window', value: `[${left}, ${right}]`, changed: true, tone: 'pink' },
                { name: 'cnt', value: String(cnt), changed: true, tone: 'pink' },
                { name: 'ans', value: `"${ans}"` },
              ],
            },
            { items, left, right, windowTone: 'pink' },
            { legend: LEGEND_2904, badges: [{ label: 'cnt(1)', value: String(cnt), tone: 'pink' }, { label: 'ans', value: `"${ans}"`, tone: 'emerald' }] }
          )
        );
      } else if (!(cnt === k && ch === '1')) {
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: '右端扩张',
              lineKey: 'expand',
              inlay: `s[${right}]='${ch}' → cnt=${cnt}`,
              caption: `右指针纳入 $s[${right}] = \\text{'${ch}'}$，当前窗口 $[${left}, ${right}]$ 含 $${cnt}$ 个 \`1\`。`,
              vars: [
                { name: 'window', value: `[${left}, ${right}]`, changed: true, tone: 'sky' },
                { name: 'cnt', value: String(cnt), changed: ch === '1', tone: 'sky' },
                { name: 'ans', value: `"${ans}"` },
              ],
            },
            { items, left, right, windowTone: 'sky' },
            { legend: LEGEND_2904, badges: [{ label: 'cnt(1)', value: String(cnt), tone: 'sky' }, { label: 'ans', value: `"${ans}"`, tone: 'emerald' }] }
          )
        );
      }

      if (cnt === k && ch === '1') {
        const oldLeft = left;
        while (s[left] === '0') left++;
        if (left !== oldLeft) {
          frames.push(
            slidingFrame(
              {
                stage: 'ITER',
                stageLabel: '去前导 0',
                lineKey: 'trimZero',
                inlay: `跳过前导 '0' → left: ${oldLeft} → ${left}`,
                caption: `凑齐 $${k}$ 个 \`1\`，把左端前导 \`0\` 全部跳过推进至 $s[${left}] = \\text{'1'}$ 以获得最短候选。`,
                vars: [
                  { name: 'left', value: String(left), changed: true, tone: 'pink' },
                  { name: 'right', value: String(right) },
                  { name: 'cand', value: `"${s.slice(left, right + 1)}"`, tone: 'sky' },
                ],
              },
              { items, left, right, windowTone: 'pink' },
              { legend: LEGEND_2904, badges: [{ label: 'cnt(1)', value: String(cnt), tone: 'sky' }, { label: 'ans', value: `"${ans}"`, tone: 'emerald' }] }
            )
          );
        }

        const cand = s.slice(left, right + 1);
        const better =
          ans === '' ||
          cand.length < ans.length ||
          (cand.length === ans.length && cand < ans);
        if (better) {
          ans = cand;
          bestRange = [left, right];
        }
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: better ? '刷新最优' : '候选比较',
              lineKey: 'updateAns',
              inlay: `cand="${cand}" (长${cand.length})${better ? ' → 新最优!' : ' 不优于当前'}`,
              caption: better
                ? `提取最短候选 \`"${cand}"\`（长度 $${cand.length}$），按「先长度后字典序」胜出，刷新 $\\text{ans} = \\text{"${ans}"}$！`
                : `提取候选 \`"${cand}"\`（长度 $${cand.length}$），不优于当前最优 \`"${ans}"\`，保持不变。`,
              vars: [
                { name: 'cand', value: `"${cand}"`, changed: true, tone: better ? 'emerald' : 'neutral' },
                { name: 'ans', value: `"${ans}"`, changed: better, tone: 'emerald' },
              ],
            },
            { items, left, right, windowTone: 'emerald' },
            { legend: LEGEND_2904, badges: [{ label: 'cnt(1)', value: String(cnt), tone: 'emerald' }, { label: 'ans', value: `"${ans}"`, tone: 'emerald' }] }
          )
        );
      }
    }

    const retVal = JSON.stringify(ans);
    frames.push(
      slidingFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${retVal}`,
          caption:
            ans.length > 0
              ? `扫描完成，最短且字典序最小的美丽子串为 \`${retVal}\`（长度 $${ans.length}$）。`
              : `扫描完成，串中 \`1\` 的总数不足 $${k}$，不存在美丽子串，返回 \`""\`。`,
          vars: [{ name: 'ans', value: retVal, changed: true, tone: ans ? 'emerald' : 'pink' }],
          returnValue: retVal,
        },
        {
          items,
          left: bestRange ? bestRange[0] : 0,
          right: bestRange ? bestRange[1] : -1,
          windowTone: ans ? 'emerald' : 'pink',
          isReturn: true,
        },
        { legend: LEGEND_2904, badges: [{ label: '最终结果', value: retVal, tone: ans ? 'emerald' : 'pink' }] }
      )
    );

    return frames;
  },
};

export const SLIDING_WINDOW_A_SPECS: V2ProblemSpec[] = [
  SPEC_395,
  SPEC_1477,
  SPEC_2747,
  SPEC_2904,
];
