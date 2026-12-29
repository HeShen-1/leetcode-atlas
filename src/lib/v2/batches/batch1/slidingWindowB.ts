import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import { invalidFrame, parseIntList, parseIntScalar, slidingFrame } from './helpers.ts';

/* ============================================================================
 * #2958 最多 K 个重复元素的最长子数组 (sliding-window)
 * ========================================================================== */

const CODE_SPECS_2958: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 7, 10, 13],
    lineMap: { entry: 1, init: 2, expand: 5, shrink: 7, updateAns: 10, return: 13 },
    code: `func maxSubarrayLength(nums []int, k int) int {
    cnt := map[int]int{}
    left, ans := 0, 0
    for right, x := range nums {
        cnt[x]++
        for cnt[x] > k {
            cnt[nums[left]]--
            left++
        }
        ans = max(ans, right-left+1)
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 7, 10, 11],
    lineMap: { entry: 2, init: 3, expand: 6, shrink: 8, updateAns: 10, return: 11 },
    code: `class Solution:
    def maxSubarrayLength(self, nums: list[int], k: int) -> int:
        cnt = {}
        left = ans = 0
        for right, x in enumerate(nums):
            cnt[x] = cnt.get(x, 0) + 1
            while cnt[x] > k:
                cnt[nums[left]] -= 1
                left += 1
            ans = max(ans, right - left + 1)
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 9, 13, 15],
    lineMap: { entry: 3, init: 4, expand: 8, shrink: 10, updateAns: 13, return: 15 },
    code: `class Solution {
public:
    int maxSubarrayLength(const vector<int>& nums, int k) {
        unordered_map<int, int> cnt;
        int left = 0, ans = 0;
        for (int right = 0; right < (int)nums.size(); ++right) {
            int x = nums[right];
            cnt[x]++;
            while (cnt[x] > k) {
                cnt[nums[left++]]--;
            }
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
    breakpoints: [5, 8, 12, 14],
    lineMap: { entry: 2, init: 3, expand: 7, shrink: 9, updateAns: 12, return: 14 },
    code: `class Solution {
    public int maxSubarrayLength(int[] nums, int k) {
        Map<Integer, Integer> cnt = new HashMap<>();
        int left = 0, ans = 0;
        for (int right = 0; right < nums.length; right++) {
            int x = nums[right];
            cnt.merge(x, 1, Integer::sum);
            while (cnt.get(x) > k) {
                cnt.merge(nums[left++], -1, Integer::sum);
            }
            ans = Math.max(ans, right - left + 1);
        }
        return ans;
    }
}`,
  },
];

// Align exact Go/C++/Java return lines for #2958
CODE_SPECS_2958[0].breakpoints = [4, 7, 10, 12];
CODE_SPECS_2958[0].lineMap = { entry: 1, init: 2, expand: 5, shrink: 7, updateAns: 10, return: 12 };
CODE_SPECS_2958[2].breakpoints = [6, 10, 12, 14];
CODE_SPECS_2958[2].lineMap = { entry: 3, init: 4, expand: 8, shrink: 10, updateAns: 12, return: 14 };
CODE_SPECS_2958[3].breakpoints = [5, 9, 11, 13];
CODE_SPECS_2958[3].lineMap = { entry: 2, init: 3, expand: 7, shrink: 9, updateAns: 11, return: 13 };

const LEGEND_2958: V2TraceFrame['legend'] = [
  { label: '合法窗口 (频次 ≤ k)', tone: 'sky' },
  { label: '频次超 k 收缩', tone: 'pink' },
  { label: '刷新最长长度', tone: 'emerald' },
];

export const SPEC_2958: V2ProblemSpec = {
  id: 2958,
  archetype: '频次上界单调滑动窗口',
  triggerCue: '看到「所有元素出现频次均 $\\le k$ 的最长连续子数组」，优先想到**哈希频次表 + 同向滑动窗口**：右扩后只需检查刚入窗的 $x$ 是否超 $k$，超标即左缩直至恢复合法。',
  summary: '维护窗口 `[left, right]` 内各元素频次 `cnt[x]`：右端纳入 $x$ 后仅 $x$ 可能越界，持续右移 `left` 直到 `cnt[x] <= k`，再以窗口长度刷新最大值。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举起止区间逐段统计元素频次为什么超时？',
      lead: '数组长度可达 $n \\le 10^5$，两层循环枚举所有连续子数组需 $O(n^2)$，必然超时。',
      bullets: [
        '一旦区间 $[l, r]$ 内某元素频次已经超过 $k$，继续向右扩张只会更非法，毫无必要。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '「频次 $\\le k$」具备完美单调性，且仅新入窗元素可能越界',
      lead: '扩张前窗口 $[\\text{left}, \\text{right}-1]$ 内全部元素频次均 $\\le k$。加入 $x = \\text{nums}[\\text{right}]$ 后，唯一可能大于 $k$ 的频次只有 `cnt[x]`，因此内层循环只盯 `cnt[x] > k` 即可。',
      bullets: [
        '每步收缩把 `nums[left]` 频次减 $1$，一旦 `cnt[x]` 降回 $k$，整窗立即重新合法。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '标准「破坏即收缩」滑窗模板：$O(n)$ 维护最长好子数组',
      lead: '右指针 $r$ 从 $0$ 扫到 $n-1$ 执行 `cnt[x]++`；只要 `cnt[x] > k` 就执行 `cnt[nums[left]]--` 并 `left++`；恢复合法后用 `right - left + 1` 更新 `ans`。',
      formula: '\\text{Invariant: } \\forall v \\in \\text{nums}[l..r],\\; \\text{cnt}[v] \\le k, \\qquad \\text{ans} = \\max_{r} (r - l + 1)',
      formulaCaption: '每个元素至多进窗一次、出窗一次，时间与哈希空间均为 $O(n)$。',
      bullets: [
        '本题是 #3（$k=1$）与 #3090（$k=2$）的一般化模板，也是 #395（「至少 $k$」）的对偶参照。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '元素值域达 $10^9$ 不能开定长数组',
      detail: '与小写字母题不同，`nums[i]` 高达 $10^9$，必须使用哈希表记录频次而非定长桶。',
    },
    {
      label: '收缩时误把 `cnt[x]` 减 $1$ 而不是 `cnt[nums[left]]`',
      detail: '移出窗口的是左端元素 `nums[left]`，只有移出到等于 `x` 的那个位置时 `cnt[x]` 才会下降。',
    },
    {
      label: '在收缩完成前就更新答案',
      detail: '必须在 `while (cnt[x] > k)` 结束、窗口重新满足不变量后再用 `right - left + 1` 刷新 `ans`。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 `nums` 和一个整数 $k$。如果子数组中所有元素的出现次数都小于等于 $k$，则称其为**好**子数组。',
      '返回 `nums` 中最长好子数组的长度。',
    ],
    examples: [
      { input: 'nums = [1, 2, 3, 1, 2, 3, 1, 2], k = 2', output: '6', explanation: '最长好子数组如 `[1,2,3,1,2,3]`，长度为 $6$。' },
      { input: 'nums = [1, 2, 1, 2, 1, 2, 1, 2], k = 1', output: '2' },
      { input: 'nums = [5, 5, 5, 5, 5, 5, 5], k = 4', output: '4' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^9$', '$1 \\le k \\le \\text{nums.length}$'],
  },
  engine: 'sliding-window',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '1, 2, 3, 1, 2, 3, 1, 2', maxLength: 40 },
    { key: 'k', label: 'k =', widthClass: 'w-14', placeholder: '2', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,3,1,2,3,1,2], k=2', inputs: { nums: '1, 2, 3, 1, 2, 3, 1, 2', k: '2' }, expectedReturn: '6' },
    { id: 'ex2', label: '[1,2,1,2,1,2,1,2], k=1', inputs: { nums: '1, 2, 1, 2, 1, 2, 1, 2', k: '1' }, expectedReturn: '2' },
    { id: 'ex3', label: '[5,5,5,5,5,5,5], k=4', inputs: { nums: '5, 5, 5, 5, 5, 5, 5', k: '4' }, expectedReturn: '4' },
  ],
  invalidMessage: '请输入 1~10 个正整数与正整数 k（1~10）。',
  codeSpecs: CODE_SPECS_2958,
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums ?? '', 1, 10, 1, 999);
    const k = parseIntScalar(inputs.k ?? '', 1, 10);
    if (!nums || k === null) {
      return invalidFrame('请输入 $1 \\sim 10$ 个正整数以及 $k \\in [1, 10]$。');
    }
    const items = nums.map(String);
    const cnt = new Map<number, number>();
    const frames: V2TraceFrame[] = [];
    let left = 0;
    let ans = 0;
    let bestRange: [number, number] | null = null;

    frames.push(
      slidingFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `nums = [${nums.join(', ')}], k = ${k}`,
          caption: `传入数组 $[${nums.join(', ')}]$ 与频次上限 $k = ${k}$，滑窗维护每个元素频次 $\\le ${k}$。`,
          vars: [
            { name: 'n', value: String(nums.length) },
            { name: 'k', value: String(k), changed: true, tone: 'sky' },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_2958, badges: [{ label: 'k', value: String(k), tone: 'sky' }, { label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    frames.push(
      slidingFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'cnt = {}, left = 0, ans = 0',
          caption: '初始化频次哈希表 `cnt`、左指针 `left = 0` 与最优长度 `ans = 0`。',
          vars: [
            { name: 'left', value: '0', changed: true },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_2958, badges: [{ label: 'k', value: String(k), tone: 'sky' }, { label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    for (let right = 0; right < nums.length; right++) {
      const x = nums[right];
      const nextCnt = (cnt.get(x) ?? 0) + 1;
      cnt.set(x, nextCnt);

      if (nextCnt > k) {
        let collisionIdx: number | null = null;
        for (let p = left; p < right; p++) {
          if (nums[p] === x) {
            collisionIdx = p;
            break;
          }
        }
        while ((cnt.get(x) ?? 0) > k) {
          const lv = nums[left];
          cnt.set(lv, (cnt.get(lv) ?? 0) - 1);
          left++;
        }
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: '超标收缩',
              lineKey: 'shrink',
              inlay: `cnt[${x}]>${k} → left 缩至 ${left}`,
              caption: `右端加入 $\\text{nums}[${right}] = ${x}$ 后频次达 $${nextCnt} > ${k}$，持续右移左指针至 $\\text{left} = ${left}$ 使 $\\text{cnt}[${x}]$ 回到 $${k}$。`,
              vars: [
                { name: 'x', value: String(x), tone: 'pink' },
                { name: 'left', value: String(left), changed: true, tone: 'pink' },
                { name: 'window', value: `[${left}, ${right}]`, changed: true, tone: 'pink' },
                { name: 'ans', value: String(ans) },
              ],
            },
            { items, left, right, collisionFrom: collisionIdx, windowTone: 'pink' },
            { legend: LEGEND_2958, badges: [{ label: `cnt[${x}]`, value: String(cnt.get(x)), tone: 'pink' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      }

      const len = right - left + 1;
      const improved = len > ans;
      if (improved) {
        ans = len;
        bestRange = [left, right];
      }
      frames.push(
        slidingFrame(
          {
            stage: 'ITER',
            stageLabel: improved ? '刷新最长' : '合法窗口',
            lineKey: 'updateAns',
            inlay: `window [${left},${right}] 长 ${len}${improved ? ' → 新最优!' : ''}`,
            caption: improved
              ? `窗口 $[${left}, ${right}]$ 所有元素频次均 $\\le ${k}$，长度 $${len}$ 刷新最长记录 $\\text{ans} = ${ans}$！`
              : `窗口 $[${left}, ${right}]$ 合法，长度 $${len} \\le ${ans}$，保持原最优。`,
            vars: [
              { name: 'window', value: `[${left}, ${right}]`, changed: true, tone: improved ? 'emerald' : 'sky' },
              { name: `cnt[${x}]`, value: String(cnt.get(x)), changed: true },
              { name: 'ans', value: String(ans), changed: improved, tone: 'emerald' },
            ],
          },
          { items, left, right, windowTone: improved ? 'emerald' : 'sky' },
          { legend: LEGEND_2958, badges: [{ label: '窗长', value: String(len), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
        )
      );
    }

    frames.push(
      slidingFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `遍历结束，每个元素最多出现 $${k}$ 次的最长好子数组长度为 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          items,
          left: bestRange ? bestRange[0] : 0,
          right: bestRange ? bestRange[1] : nums.length - 1,
          windowTone: 'emerald',
          isReturn: true,
        },
        { legend: LEGEND_2958, badges: [{ label: '最长长度', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #3090 每个字符最多出现两次的最长子字符串 (sliding-window)
 * ========================================================================== */

const CODE_SPECS_3090: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 6, 10, 12],
    lineMap: { entry: 1, init: 2, expand: 5, shrink: 7, updateAns: 10, return: 12 },
    code: `func maximumLengthSubstring(s string) int {
    cnt := [26]int{}
    left, ans := 0, 0
    for right := 0; right < len(s); right++ {
        cnt[s[right]-'a']++
        for cnt[s[right]-'a'] > 2 {
            cnt[s[left]-'a']--
            left++
        }
        ans = max(ans, right-left+1)
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 7, 10, 11],
    lineMap: { entry: 2, init: 3, expand: 6, shrink: 8, updateAns: 10, return: 11 },
    code: `class Solution:
    def maximumLengthSubstring(self, s: str) -> int:
        cnt = [0] * 26
        left = ans = 0
        for right, ch in enumerate(s):
            idx = ord(ch) - 97; cnt[idx] += 1
            while cnt[idx] > 2:
                cnt[ord(s[left]) - 97] -= 1
                left += 1
            ans = max(ans, right - left + 1)
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 9, 12, 14],
    lineMap: { entry: 3, init: 4, expand: 7, shrink: 9, updateAns: 11, return: 13 },
    code: `class Solution {
public:
    int maximumLengthSubstring(const string& s) {
        int cnt[26] = {0}, left = 0, ans = 0;
        for (int right = 0; right < (int)s.size(); ++right) {
            int c = s[right] - 'a';
            cnt[c]++;
            while (cnt[c] > 2) {
                cnt[s[left++] - 'a']--;
            }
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
    breakpoints: [5, 8, 11, 13],
    lineMap: { entry: 2, init: 3, expand: 7, shrink: 9, updateAns: 11, return: 13 },
    code: `class Solution {
    public int maximumLengthSubstring(String s) {
        int[] cnt = new int[26];
        int left = 0, ans = 0;
        for (int right = 0; right < s.length(); right++) {
            int c = s.charAt(right) - 'a';
            cnt[c]++;
            while (cnt[c] > 2) {
                cnt[s.charAt(left++) - 'a']--;
            }
            ans = Math.max(ans, right - left + 1);
        }
        return ans;
    }
}`,
  },
];

// Align exact breakpoints for #3090
CODE_SPECS_3090[2].breakpoints = [6, 9, 11, 13];
CODE_SPECS_3090[3].breakpoints = [5, 9, 11, 13];

const LEGEND_3090: V2TraceFrame['legend'] = [
  { label: '合法窗口 (每字符 ≤ 2 次)', tone: 'sky' },
  { label: '出现第 3 次触发收缩', tone: 'pink' },
  { label: '刷新最长子串', tone: 'emerald' },
];

export const SPEC_3090: V2ProblemSpec = {
  id: 3090,
  archetype: '定界字符频次滑动窗口',
  triggerCue: '看到「小写字母串中每个字符最多出现 $2$ 次的最长子串」，优先想到**定长 $26$ 计数数组 + 滑动窗口**：当新字符计数升至 $3$ 时收缩左边界回 $2$。',
  summary: '利用字符集固定 $26$ 的特点开定长数组 `cnt[26]`，右扩后若当前字符频次超过 $2$ 则持续收缩左端直至回到 $2$，实时更新最长窗口。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举所有子串逐一统计字符频次有什么冗余？',
      lead: '双重循环枚举左右端点并检查字符是否超两次需要 $O(n^2)$，完全忽略了窗口右移时绝大部分字符计数可以直接复用。',
      bullets: [
        '一旦窗口内某字符已出现 $3$ 次，继续右扩绝不可能变合法。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '频次上限为常数 $2$，新字符是唯一可能越界的目标',
      lead: '扩张前窗口内所有字符均满足 `cnt[c] <= 2`。右端加入 `s[right]` 后只有它的计数可能变成 $3$，只需右移 `left` 吐出字符直到它的计数降回 $2$。',
      bullets: [
        '由于输入只含 $26$ 个小写字母，用 `[26]int` 替代哈希表可把空间压至严格 $O(1)$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '固定字符集滑窗：$O(n)$ 时间、$O(1)$ 空间一次求出最长',
      lead: '右指针从 $0$ 扫到 $n-1$ 累加 `cnt[s[right]-a]`；若 `> 2` 则循环扣减 `cnt[s[left++]-a]`；每轮在合法态下更新 `ans = max(ans, right - left + 1)`。',
      formula: '\\forall c \\in \\Sigma,\\; \\text{cnt}_{[l, r]}[c] \\le 2, \\qquad \\text{ans} = \\max_{0 \\le r < n}(r - l + 1)',
      formulaCaption: '与 #3（上限 $1$）、#2958（上限 $k$）共享完全一致的「破坏即收缩」滑动窗口骨架。',
      bullets: [
        '每个字符至多入窗一次、出窗一次，总操作步数不超过 $2n$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '收缩条件误写成 `if` 而非 `while`',
      detail: '左端第一个移出的字符未必就是越界字符本身，必须用循环一直缩到越界字符频次回到 $2$。',
    },
    {
      label: '全相同字符边界如 `"aaaa"`',
      detail: '窗口长度每达到 $3$ 立刻收缩回 $2$，最终稳定返回 $2$。',
    },
    {
      label: '忘记在收缩后再更新 `ans`',
      detail: '若在 `cnt[c] == 3` 时提前记录长度，会把非法长度多算 $1$。',
    },
  ],
  statement: {
    description: [
      '给你一个字符串 $s$，找出满足每个字符最多出现两次的最长子字符串，并返回该子字符串的最大长度。',
    ],
    examples: [
      { input: 's = "bcbbbcba"', output: '4', explanation: '例如 `"bcba"` 长度为 $4$，每个字符至多出现两次。' },
      { input: 's = "aaaa"', output: '2', explanation: '最长满足条件的子串为 `"aa"`，长度为 $2$。' },
    ],
    constraints: ['$2 \\le s.\\text{length} \\le 100$', '$s$ 仅由小写英文字母组成'],
  },
  engine: 'sliding-window',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: 'bcbbbcba', maxLength: 14 },
  ],
  presets: [
    { id: 'ex1', label: '"bcbbbcba"', inputs: { s: 'bcbbbcba' }, expectedReturn: '4' },
    { id: 'ex2', label: '"aaaa"', inputs: { s: 'aaaa' }, expectedReturn: '2' },
    { id: 'edge', label: '"abcabc"', inputs: { s: 'abcabc' }, expectedReturn: '6' },
  ],
  invalidMessage: '请输入 2~14 个小写英文字母。',
  codeSpecs: CODE_SPECS_3090,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 2 || s.length > 14 || !/^[a-z]+$/.test(s)) {
      return invalidFrame('请输入 $2 \\sim 14$ 个小写英文字母。');
    }
    const items = s.split('');
    const cnt = new Array<number>(26).fill(0);
    const frames: V2TraceFrame[] = [];
    let left = 0;
    let ans = 0;
    let bestRange: [number, number] | null = null;

    frames.push(
      slidingFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入字符串 "${s}"，维护窗口内每个字符最多出现 $2$ 次的最长子串。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true, tone: 'sky' }],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_3090, badges: [{ label: '上限', value: '2', tone: 'sky' }, { label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    frames.push(
      slidingFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'cnt[26] = 0, left = 0, ans = 0',
          caption: '初始化 $26$ 位字符频次数组 `cnt`、左指针 `left = 0` 与答案 `ans = 0`。',
          vars: [
            { name: 'left', value: '0', changed: true },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_3090, badges: [{ label: '上限', value: '2', tone: 'sky' }, { label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    for (let right = 0; right < s.length; right++) {
      const ch = s[right];
      const idx = s.charCodeAt(right) - 97;
      cnt[idx]++;

      if (cnt[idx] > 2) {
        let firstDup: number | null = null;
        for (let p = left; p < right; p++) {
          if (s[p] === ch) {
            firstDup = p;
            break;
          }
        }
        while (cnt[idx] > 2) {
          cnt[s.charCodeAt(left) - 97]--;
          left++;
        }
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: '频次超 2 收缩',
              lineKey: 'shrink',
              inlay: `'${ch}' 出现第 3 次 → left 缩至 ${left}`,
              caption: `纳入 $s[${right}] = \\text{'${ch}'}$ 后该字符在窗内出现第 $3$ 次，右移左指针至 $\\text{left} = ${left}$ 使其降回 $2$ 次。`,
              vars: [
                { name: 'ch', value: `'${ch}'`, tone: 'pink' },
                { name: 'left', value: String(left), changed: true, tone: 'pink' },
                { name: 'window', value: `[${left}, ${right}]`, changed: true, tone: 'pink' },
              ],
            },
            { items, left, right, collisionFrom: firstDup, windowTone: 'pink' },
            { legend: LEGEND_3090, badges: [{ label: `cnt['${ch}']`, value: String(cnt[idx]), tone: 'pink' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      }

      const len = right - left + 1;
      const improved = len > ans;
      if (improved) {
        ans = len;
        bestRange = [left, right];
      }
      frames.push(
        slidingFrame(
          {
            stage: 'ITER',
            stageLabel: improved ? '刷新最长' : '合法窗口',
            lineKey: 'updateAns',
            inlay: `window "${s.slice(left, right + 1)}" (长 ${len})${improved ? ' → 新最优!' : ''}`,
            caption: improved
              ? `窗口 \`"${s.slice(left, right + 1)}"\` 内各字符均 $\\le 2$ 次，长度 $${len}$ 刷新最长记录 $\\text{ans} = ${ans}$！`
              : `窗口 \`"${s.slice(left, right + 1)}"\` 合法，长度 $${len} \\le ${ans}$，保持原最优。`,
            vars: [
              { name: 'window', value: `[${left}, ${right}]`, changed: true, tone: improved ? 'emerald' : 'sky' },
              { name: `cnt['${ch}']`, value: String(cnt[idx]), changed: true },
              { name: 'ans', value: String(ans), changed: improved, tone: 'emerald' },
            ],
          },
          { items, left, right, windowTone: improved ? 'emerald' : 'sky' },
          { legend: LEGEND_3090, badges: [{ label: '窗长', value: String(len), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
        )
      );
    }

    frames.push(
      slidingFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `扫描完成，每个字符最多出现两次的最长子串长度为 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          items,
          left: bestRange ? bestRange[0] : 0,
          right: bestRange ? bestRange[1] : s.length - 1,
          windowTone: 'emerald',
          isReturn: true,
        },
        { legend: LEGEND_3090, badges: [{ label: '最长长度', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #3364 最小正和子数组 (sliding-window)
 * ========================================================================== */

const CODE_SPECS_3364: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [3, 8, 12, 17],
    lineMap: { entry: 1, buildPrefix: 3, evalWindow: 11, updateBest: 12, return: 17 },
    code: `func minimumSumSubarray(nums []int, l int, r int) int {
    n := len(nums)
    prefix := make([]int, n+1)
    for i, x := range nums { prefix[i+1] = prefix[i] + x }
    ans := math.MaxInt
    for i := 0; i+l <= n; i++ {
        hi := min(i+r, n)
        for j := i + l; j <= hi; j++ {
            s := prefix[j] - prefix[i]
            if s > 0 && s < ans {
                ans = s
            }
        }
    }
    if ans == math.MaxInt { return -1 }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [4, 7, 10, 12],
    lineMap: { entry: 2, buildPrefix: 4, evalWindow: 9, updateBest: 11, return: 12 },
    code: `class Solution:
    def minimumSumSubarray(self, nums: list[int], l: int, r: int) -> int:
        n = len(nums)
        prefix = [0] * (n + 1)
        for i, x in enumerate(nums):
            prefix[i + 1] = prefix[i] + x
        ans = float('inf')
        for i in range(n - l + 1):
            for j in range(i + l, min(i + r, n) + 1):
                s = prefix[j] - prefix[i]
                if 0 < s < ans:
                    ans = s
        return -1 if ans == float('inf') else ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 9, 12, 16],
    lineMap: { entry: 3, buildPrefix: 5, evalWindow: 10, updateBest: 12, return: 16 },
    code: `class Solution {
public:
    int minimumSumSubarray(const vector<int>& nums, int l, int r) {
        int n = nums.size();
        vector<int> prefix(n + 1, 0);
        for (int i = 0; i < n; ++i) prefix[i + 1] = prefix[i] + nums[i];
        int ans = INT_MAX;
        for (int i = 0; i + l <= n; ++i) {
            for (int j = i + l; j <= min(i + r, n); ++j) {
                int s = prefix[j] - prefix[i];
                if (s > 0 && s < ans) {
                    ans = s;
                }
            }
        }
        return ans == INT_MAX ? -1 : ans;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [4, 8, 11, 15],
    lineMap: { entry: 2, buildPrefix: 4, evalWindow: 9, updateBest: 11, return: 15 },
    code: `class Solution {
    public int minimumSumSubarray(List<Integer> nums, int l, int r) {
        int n = nums.size();
        int[] prefix = new int[n + 1];
        for (int i = 0; i < n; i++) prefix[i + 1] = prefix[i] + nums.get(i);
        int ans = Integer.MAX_VALUE;
        for (int i = 0; i + l <= n; i++) {
            for (int j = i + l; j <= Math.min(i + r, n); j++) {
                int s = prefix[j] - prefix[i];
                if (s > 0 && s < ans) {
                    ans = s;
                }
            }
        }
        return ans == Integer.MAX_VALUE ? -1 : ans;
    }
}`,
  },
];

// Align exact lines for #3364
CODE_SPECS_3364[0].breakpoints = [3, 9, 11, 16];
CODE_SPECS_3364[0].lineMap = { entry: 1, buildPrefix: 4, evalWindow: 9, updateBest: 11, return: 16 };
CODE_SPECS_3364[1].breakpoints = [5, 10, 12, 13];
CODE_SPECS_3364[1].lineMap = { entry: 2, buildPrefix: 5, evalWindow: 10, updateBest: 12, return: 13 };
CODE_SPECS_3364[2].breakpoints = [6, 10, 12, 16];
CODE_SPECS_3364[2].lineMap = { entry: 3, buildPrefix: 6, evalWindow: 10, updateBest: 12, return: 16 };
CODE_SPECS_3364[3].breakpoints = [5, 9, 11, 15];
CODE_SPECS_3364[3].lineMap = { entry: 2, buildPrefix: 5, evalWindow: 9, updateBest: 11, return: 15 };

const LEGEND_3364: V2TraceFrame['legend'] = [
  { label: '长度 ∈ [l, r] 正和窗口', tone: 'sky' },
  { label: '非正和 (≤ 0) 跳过', tone: 'pink' },
  { label: '刷新最小正和', tone: 'emerald' },
];

export const SPEC_3364: V2ProblemSpec = {
  id: 3364,
  archetype: '定长范围前缀和窗口枚举',
  triggerCue: '看到「含负数的数组中找长度在 $[l, r]$ 内且和严格大于 $0$ 的最小子数组和（$n \\le 100$）」，优先想到**负数破坏滑窗单调性 $\\implies$ 前缀和 $O(1)$ 算区间和 + 枚举长度在 $[l, r]$ 的全部窗口**。',
  summary: '预计算前缀和数组 `prefix[0..n]`，枚举所有满足 $l \\le j - i \\le r$ 的区间窗口 $[i, j - 1]$，以 $O(1)$ 减法求区间和并维护严格大于 $0$ 的最小值。',
  timeTex: 'O(n(r - l + 1))',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '为什么不能直接照搬 #209 的同向双指针滑窗？',
      lead: '本题同时有三处让普通滑窗失效：元素**可以为负**导致窗口和不单调；长度被**双侧夹在 $[l, r]$** 内；且目标是最小正和而非最短长度。',
      bullets: [
        '数据范围 $n \\le 100$，合法候选区间总数至多 $n(r - l + 1) \\le 10^4$ 个，切忌过度设计。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '用前缀和把每个定长窗口求和从 $O(n)$ 降为 $O(1)$',
      lead: '构造 `prefix[k]` 表示前 $k$ 个元素之和，则任意子数组 `nums[i..j-1]` 的区间和只需一次减法 `prefix[j] - prefix[i]` 即可读取。',
      bullets: [
        '若未来数据扩大到 $n \\le 10^5$，可在滑窗 $[j - r, j - l]$ 上用有序集合二分查询 $< \\text{prefix}[j]$ 的最大前驱做到 $O(n \\log n)$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '前缀和 + 双界窗口枚举：严格筛选 $0 < s < \\text{ans}$',
      lead: '外层枚举起点 $i \\in [0, n - l]$，内层枚举终点 $j \\in [i + l, \\min(i + r, n)]$，计算 `s = prefix[j] - prefix[i]`；仅当 `s > 0` 且更小时更新 `ans`，无解返回 $-1$。',
      formula: '\\text{ans} = \\min\\Bigl\\{\\text{prefix}[j] - \\text{prefix}[i] > 0 \\;\\Big|\\; 0 \\le i \\le n - l,\\; i + l \\le j \\le \\min(i + r, n)\\Bigr\\}',
      formulaCaption: '和恰好等于 $0$ 不属于正和，必须严格大于 $0$；哨兵初始化为 $+\\infty$。',
      bullets: [
        '总操作不超过 $10^4$ 次减法，简洁且零边界隐患。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '把和为 $0$ 误判为正和',
      detail: '例如 `[1000, -1000]` 和为 $0$ 不是正数，条件必须是严格大于 `s > 0`。',
    },
    {
      label: '内层终点忘记与 $n$ 取 `min` 导致越界',
      detail: '靠近数组末尾时 `i + r` 可能超过 $n$，必须限定 `j <= min(i + r, n)`。',
    },
    {
      label: '哨兵误初始化为 $0$ 或 $-1$',
      detail: '最小正和 $\\ge 1$，哨兵必须取无穷大（如 `INT_MAX`），结束后未更新再转为 $-1$。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 `nums`（可能含负数）和两个整数 $l, r$。找出长度在 $[l, r]$ 之间且元素和严格大于 $0$ 的子数组的**最小**和。',
      '如果不存在满足条件的子数组，返回 $-1$。',
    ],
    examples: [
      { input: 'nums = [3, -2, 1, 4], l = 2, r = 3', output: '1', explanation: '子数组 `[3, -2]` 长度为 $2$，和为 $1$，是所有正和中最小的。' },
      { input: 'nums = [-2, 2, -3, 1], l = 2, r = 3', output: '-1', explanation: '不存在长度在 $[2, 3]$ 且和大于 $0$ 的子数组。' },
      { input: 'nums = [1, 2, 3, 4], l = 2, r = 4', output: '3' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 100$', '$1 \\le l \\le r \\le \\text{nums.length}$', '$-1000 \\le \\text{nums}[i] \\le 1000$'],
  },
  engine: 'sliding-window',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-40', placeholder: '3, -2, 1, 4', maxLength: 40 },
    { key: 'l', label: 'l =', widthClass: 'w-12', placeholder: '2', maxLength: 2 },
    { key: 'r', label: 'r =', widthClass: 'w-12', placeholder: '3', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: '[3,-2,1,4], [2,3]', inputs: { nums: '3, -2, 1, 4', l: '2', r: '3' }, expectedReturn: '1' },
    { id: 'ex2', label: '[-2,2,-3,1], [2,3]', inputs: { nums: '-2, 2, -3, 1', l: '2', r: '3' }, expectedReturn: '-1' },
    { id: 'ex3', label: '[1,2,3,4], [2,4]', inputs: { nums: '1, 2, 3, 4', l: '2', r: '4' }, expectedReturn: '3' },
  ],
  invalidMessage: '请输入 1~8 个整数（-999~999）及满足 1 <= l <= r <= n 的范围。',
  codeSpecs: CODE_SPECS_3364,
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums ?? '', 1, 8, -999, 999);
    if (!nums) return invalidFrame('请输入 $1 \\sim 8$ 个整数（允许负数）。');
    const n = nums.length;
    const l = parseIntScalar(inputs.l ?? '', 1, n);
    const r = parseIntScalar(inputs.r ?? '', 1, n);
    if (l === null || r === null || l > r) {
      return invalidFrame(`请确保长度范围满足 $1 \\le l \\le r \\le ${n}$。`);
    }

    const items = nums.map(String);
    const prefix = new Array<number>(n + 1).fill(0);
    for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i] + nums[i];
    const frames: V2TraceFrame[] = [];
    let ans = Infinity;
    let bestRange: [number, number] | null = null;
    const fmtAns = () => (ans === Infinity ? '∞' : String(ans));

    frames.push(
      slidingFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `nums = [${nums.join(', ')}], l = ${l}, r = ${r}`,
          caption: `传入数组 $[${nums.join(', ')}]$ 与长度区间 $[${l}, ${r}]$，准备预计算前缀和并评估每个候选窗口。`,
          vars: [
            { name: 'n', value: String(n) },
            { name: '[l, r]', value: `[${l}, ${r}]`, changed: true, tone: 'sky' },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_3364, badges: [{ label: '长度范围', value: `[${l}, ${r}]`, tone: 'sky' }, { label: 'ans', value: '∞', tone: 'emerald' }] }
      )
    );

    frames.push(
      slidingFrame(
        {
          stage: 'INIT',
          stageLabel: '构造前缀和',
          lineKey: 'buildPrefix',
          inlay: `prefix = [${prefix.join(', ')}]`,
          caption: `构造前缀和数组 $\\text{prefix} = [${prefix.join(', ')}]$，任意区间 $[i, j-1]$ 的和可 $O(1)$ 算得。`,
          vars: [
            { name: 'prefix', value: `[${prefix.join(', ')}]`, changed: true, tone: 'sky' },
            { name: 'ans', value: '∞', changed: true },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_3364, badges: [{ label: '长度范围', value: `[${l}, ${r}]`, tone: 'sky' }, { label: 'ans', value: '∞', tone: 'emerald' }] }
      )
    );

    for (let i = 0; i + l <= n; i++) {
      const hi = Math.min(i + r, n);
      for (let j = i + l; j <= hi; j++) {
        const s = prefix[j] - prefix[i];
        const winR = j - 1;
        const improved = s > 0 && s < ans;
        if (improved) {
          ans = s;
          bestRange = [i, winR];
        }
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: improved ? '刷新最小正和' : s > 0 ? '正和候选' : '非正和跳过',
              lineKey: improved ? 'updateBest' : 'evalWindow',
              inlay: `[${i},${winR}] sum = ${prefix[j]} - (${prefix[i]}) = ${s}`,
              caption: improved
                ? `窗口 $[${i}, ${winR}]$（长 $${j - i}$）和为 $${s} > 0$，刷新最小正和 $\\text{ans} = ${ans}$！`
                : s > 0
                  ? `窗口 $[${i}, ${winR}]$（长 $${j - i}$）和为 $${s} \\ge ${ans}$，保持原最优。`
                  : `窗口 $[${i}, ${winR}]$（长 $${j - i}$）和为 $${s} \\le 0$，不满足严格大于 $0$，跳过。`,
              vars: [
                { name: 'window', value: `[${i}, ${winR}]`, changed: true, tone: improved ? 'emerald' : s > 0 ? 'sky' : 'pink' },
                { name: 'sum', value: String(s), changed: true, tone: improved ? 'emerald' : s > 0 ? 'sky' : 'pink' },
                { name: 'ans', value: fmtAns(), changed: improved, tone: 'emerald' },
              ],
            },
            { items, left: i, right: winR, windowTone: improved ? 'emerald' : s > 0 ? 'sky' : 'pink' },
            {
              legend: LEGEND_3364,
              badges: [
                { label: '窗口和', value: String(s), tone: improved ? 'emerald' : s > 0 ? 'sky' : 'pink' },
                { label: 'ans', value: fmtAns(), tone: 'emerald' },
              ],
            }
          )
        );
      }
    }

    const ret = ans === Infinity ? -1 : ans;
    frames.push(
      slidingFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ret}`,
          caption:
            ret === -1
              ? `全部长度在 $[${l}, ${r}]$ 内的窗口均无正和，返回 $-1$。`
              : `枚举完成，长度在 $[${l}, ${r}]$ 内的最小正和子数组和为 $${ret}$。`,
          vars: [{ name: 'ans', value: String(ret), changed: true, tone: ret === -1 ? 'pink' : 'emerald' }],
          returnValue: String(ret),
        },
        {
          items,
          left: bestRange ? bestRange[0] : 0,
          right: bestRange ? bestRange[1] : -1,
          windowTone: ret === -1 ? 'pink' : 'emerald',
          isReturn: true,
        },
        { legend: LEGEND_3364, badges: [{ label: '最终答案', value: String(ret), tone: ret === -1 ? 'pink' : 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #3411 最长乘积等价子数组 (sliding-window)
 * ========================================================================== */

const CODE_SPECS_3411: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [3, 12, 16, 19],
    lineMap: { entry: 1, buildMasks: 3, shrinkConflict: 12, expandMask: 16, return: 19 },
    code: `func maxLength(nums []int) int {
    n := len(nums)
    pm := make([]int, n)
    for i, x := range nums {
        m := 0
        if x%2 == 0 { m |= 1 }; if x%3 == 0 { m |= 2 }
        if x%5 == 0 { m |= 4 }; if x%7 == 0 { m |= 8 }
        pm[i] = m
    }
    best, window, left := 0, 0, 0
    for right := 0; right < n; right++ {
        for window&pm[right] != 0 {
            window ^= pm[left]
            left++
        }
        window |= pm[right]
        best = max(best, right-left+1)
    }
    return max(2, best)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [4, 10, 14, 16],
    lineMap: { entry: 2, buildMasks: 4, shrinkConflict: 11, expandMask: 14, return: 16 },
    code: `class Solution:
    def maxLength(self, nums: list[int]) -> int:
        pm = []
        for x in nums:
            m = 0
            for p, b in ((2, 1), (3, 2), (5, 4), (7, 8)):
                if x % p == 0: m |= b
            pm.append(m)
        best = window = left = 0
        for right, m in enumerate(pm):
            while window & m:
                window ^= pm[left]
                left += 1
            window |= m
            best = max(best, right - left + 1)
        return max(2, best)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 13, 17, 20],
    lineMap: { entry: 3, buildMasks: 5, shrinkConflict: 13, expandMask: 16, return: 19 },
    code: `class Solution {
public:
    int maxLength(const vector<int>& nums) {
        int n = nums.size();
        vector<int> pm(n);
        for (int i = 0; i < n; ++i) {
            int x = nums[i], m = 0;
            if (x % 2 == 0) m |= 1; if (x % 3 == 0) m |= 2;
            if (x % 5 == 0) m |= 4; if (x % 7 == 0) m |= 8;
            pm[i] = m;
        }
        int best = 0, window = 0;
        for (int right = 0, left = 0; right < n; ++right) {
            while (window & pm[right]) {
                window ^= pm[left++];
            }
            window |= pm[right];
            best = max(best, right - left + 1);
        }
        return max(2, best);
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [4, 13, 16, 19],
    lineMap: { entry: 2, buildMasks: 4, shrinkConflict: 13, expandMask: 16, return: 19 },
    code: `class Solution {
    public int maxLength(int[] nums) {
        int n = nums.length;
        int[] pm = new int[n];
        for (int i = 0; i < n; i++) {
            int x = nums[i], m = 0;
            if (x % 2 == 0) m |= 1; if (x % 3 == 0) m |= 2;
            if (x % 5 == 0) m |= 4; if (x % 7 == 0) m |= 8;
            pm[i] = m;
        }
        int best = 0, window = 0;
        for (int right = 0, left = 0; right < n; right++) {
            while ((window & pm[right]) != 0) {
                window ^= pm[left++];
            }
            window |= pm[right];
            best = Math.max(best, right - left + 1);
        }
        return Math.max(2, best);
    }
}`,
  },
];

// Align exact C++ lines for #3411
CODE_SPECS_3411[2].breakpoints = [5, 14, 17, 20];
CODE_SPECS_3411[2].lineMap = { entry: 3, buildMasks: 5, shrinkConflict: 14, expandMask: 17, return: 20 };

const LEGEND_3411: V2TraceFrame['legend'] = [
  { label: '两两互质窗口', tone: 'sky' },
  { label: '质因子冲突收缩', tone: 'pink' },
  { label: '刷新最长互质段', tone: 'emerald' },
];

function primeMask10(x: number): number {
  let m = 0;
  if (x % 2 === 0) m |= 1;
  if (x % 3 === 0) m |= 2;
  if (x % 5 === 0) m |= 4;
  if (x % 7 === 0) m |= 8;
  return m;
}

function fmtPrimeMask(m: number): string {
  const primes: number[] = [];
  if (m & 1) primes.push(2);
  if (m & 2) primes.push(3);
  if (m & 4) primes.push(5);
  if (m & 8) primes.push(7);
  return primes.length > 0 ? `{${primes.join(',')}}` : '∅';
}

export const SPEC_3411: V2ProblemSpec = {
  id: 3411,
  archetype: '质数位掩码滑动窗口',
  triggerCue: '看到「值域 $1 \\sim 10$ 正整数数组求满足 $\\text{prod} = \\text{lcm} \\cdot \\gcd$ 的最长子数组」，优先想到**质因子指数分解**：长度 $2$ 恒成立，长度 $\\ge 3$ 等价于两两互质，用 $4$ 位质数掩码 `{2,3,5,7}` 滑窗求解。',
  summary: '将 $1 \\sim 10$ 压缩为质数 `{2,3,5,7}` 的 $4$ 位掩码，用滑窗维护窗口内无重复质因子的最长互质段 `best`，最终返回 `max(2, best)`。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '直接按定义累乘 `prod` 对比 `lcm * gcd` 有什么隐患？',
      lead: '暴力枚举区间需要 $O(n^2 \\log C)$，且子数组乘积在 $n = 100$ 时最高可达 $10^{100}$，在 Go/C++/Java 中连 $64$ 位整型都会瞬间溢出。',
      bullets: [
        '与其硬算大数乘积，不如直接把等式拆解到每个质数的指数维度上。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '按长度分类：长 $2$ 恒成立，长 $\\ge 3$ 当且仅当两两互质',
      lead: '对任意两个正整数，$\\text{lcm}(a,b)\\cdot\\gcd(a,b) = a\\cdot b$ 恒成立；而对长度 $\\ge 3$ 的子数组，每个质数的指数满足 $\\sum e_i = \\min e_i + \\max e_i$ 当且仅当该质数至多出现在 $1$ 个元素中，即元素**两两互质**。',
      bullets: [
        '由于 $1 \\le \\text{nums}[i] \\le 10$，只涉及 $4$ 个质数 $\\{2, 3, 5, 7\\}$，可用 $4$ 位二进制掩码表示每个元素，$1$ 的掩码为 $0$ 永不冲突。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '按位与判冲突 + 按位异或出窗，返回 $\\max(2, \\text{best})$',
      lead: '维护窗口质数集合掩码 `window`：若 `window & pm[right] != 0` 说明存在公共质因子，循环用 `window ^= pm[left++]` 移出左端直至无冲突，再 `window |= pm[right]` 并刷新最长互质窗长；最终与保底答案 $2$ 取较大值。',
      formula: 'L \\ge 3: \\text{prod} = \\text{lcm} \\cdot \\gcd \\iff \\forall i \\neq j,\\; \\gcd(a_i, a_j) = 1, \\qquad \\text{Ans} = \\max(2,\\, \\text{best})',
      formulaCaption: '窗口内每个质因子至多出现一次，因此按位异或 `^=` 恰好精确移除左端元素的质因子位。',
      bullets: [
        '彻底规避乘积溢出，且时间复杂度直接降至严格线性 $O(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '忘记保底 `max(2, best)`',
      detail: '例如 `[6, 6, 6]` 中最长两两互质子数组长度仅为 $1$，但任何长度为 $2$ 的子数组都满足乘积等价，答案必须是 $2$。',
    },
    {
      label: '把元素 $1$ 当成冲突质数处理',
      detail: '$1$ 不含任何质因子，掩码为 $0$，与任何窗口按位与恒为 $0$，可以无限拉长互质窗口。',
    },
    {
      label: '忽视合数占多位质数掩码',
      detail: '如 $6 = 2 \\times 3$ 掩码同时占第 $0, 1$ 位，会同时与 $2, 3, 4, 8, 9, 10$ 冲突。',
    },
  ],
  statement: {
    description: [
      '给你一个由正整数组成的数组 `nums`。如果子数组满足 $\\text{prod}(\\text{arr}) = \\text{lcm}(\\text{arr}) \\times \\gcd(\\text{arr})$，称其为**乘积等价数组**。',
      '返回 `nums` 中最长乘积等价子数组的长度。',
    ],
    examples: [
      { input: 'nums = [1, 2, 1, 2, 1, 1, 1]', output: '5', explanation: '最长乘积等价子数组是 `[1, 2, 1, 1, 1]`，长度为 $5$。' },
      { input: 'nums = [2, 3, 4, 5, 6]', output: '3', explanation: '最长乘积等价子数组是 `[3, 4, 5]`，两两互质长度为 $3$。' },
    ],
    constraints: ['$2 \\le \\text{nums.length} \\le 100$', '$1 \\le \\text{nums}[i] \\le 10$'],
  },
  engine: 'sliding-window',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '1, 2, 1, 2, 1, 1, 1', maxLength: 36 },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,1,2,1,1,1]', inputs: { nums: '1, 2, 1, 2, 1, 1, 1' }, expectedReturn: '5' },
    { id: 'ex2', label: '[2,3,4,5,6]', inputs: { nums: '2, 3, 4, 5, 6' }, expectedReturn: '3' },
    { id: 'edge', label: '[6,6,6]', inputs: { nums: '6, 6, 6' }, expectedReturn: '2' },
  ],
  invalidMessage: '请输入 2~10 个 1~10 之间的正整数。',
  codeSpecs: CODE_SPECS_3411,
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums ?? '', 2, 10, 1, 10);
    if (!nums) return invalidFrame('请输入 $2 \\sim 10$ 个在 $1 \\sim 10$ 范围内的正整数。');
    const items = nums.map(String);
    const pm = nums.map(primeMask10);
    const frames: V2TraceFrame[] = [];
    let best = 0;
    let bestRange: [number, number] | null = null;
    let winMask = 0;
    let left = 0;

    frames.push(
      slidingFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `nums = [${nums.join(', ')}]`,
          caption: `传入值域 $1 \\sim 10$ 数组 $[${nums.join(', ')}]$，将每个元素压缩为 $4$ 位质数掩码 $\\{2,3,5,7\\}$ 后滑窗求最长两两互质段。`,
          vars: [{ name: 'nums', value: `[${nums.join(', ')}]`, changed: true, tone: 'sky' }],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_3411, badges: [{ label: '窗质数', value: '∅', tone: 'sky' }, { label: 'best', value: '0', tone: 'emerald' }] }
      )
    );

    frames.push(
      slidingFrame(
        {
          stage: 'INIT',
          stageLabel: '质数掩码预处理',
          lineKey: 'buildMasks',
          inlay: `pm = [${pm.map(fmtPrimeMask).join(', ')}]`,
          caption: `预处理质数掩码：${nums.map((v, i) => `${v}\\to${fmtPrimeMask(pm[i])}`).join('，')}。`,
          vars: [
            { name: 'window', value: '∅', changed: true },
            { name: 'best', value: '0', changed: true },
          ],
        },
        { items, left: 0, right: -1, windowTone: 'sky' },
        { legend: LEGEND_3411, badges: [{ label: '窗质数', value: '∅', tone: 'sky' }, { label: 'best', value: '0', tone: 'emerald' }] }
      )
    );

    for (let right = 0; right < nums.length; right++) {
      const m = pm[right];
      if ((winMask & m) !== 0) {
        let conflictIdx: number | null = null;
        for (let p = left; p < right; p++) {
          if ((pm[p] & m) !== 0) {
            conflictIdx = p;
            break;
          }
        }
        const shared = fmtPrimeMask(winMask & m);
        while ((winMask & m) !== 0) {
          winMask ^= pm[left];
          left++;
        }
        frames.push(
          slidingFrame(
            {
              stage: 'ITER',
              stageLabel: '质因子冲突收缩',
              lineKey: 'shrinkConflict',
              inlay: `nums[${right}]=${nums[right]} 与窗共享质数 ${shared} → left 缩至 ${left}`,
              caption: `新元素 $\\text{nums}[${right}] = ${nums[right]}$（质数 ${fmtPrimeMask(m)}）与当前窗口共享质因子 ${shared}，异或移出左端直至 $\\text{left} = ${left}$。`,
              vars: [
                { name: 'conflict', value: shared, changed: true, tone: 'pink' },
                { name: 'left', value: String(left), changed: true, tone: 'pink' },
                { name: 'window', value: fmtPrimeMask(winMask), changed: true, tone: 'pink' },
              ],
            },
            { items, left, right, collisionFrom: conflictIdx, windowTone: 'pink' },
            { legend: LEGEND_3411, badges: [{ label: '窗质数', value: fmtPrimeMask(winMask), tone: 'pink' }, { label: 'best', value: String(best), tone: 'emerald' }] }
          )
        );
      }

      winMask |= m;
      const len = right - left + 1;
      const improved = len > best;
      if (improved) {
        best = len;
        bestRange = [left, right];
      }
      frames.push(
        slidingFrame(
          {
            stage: 'ITER',
            stageLabel: improved ? '刷新最长互质' : '并入掩码',
            lineKey: 'expandMask',
            inlay: `window |= ${fmtPrimeMask(m)} → ${fmtPrimeMask(winMask)}, len=${len}`,
            caption: improved
              ? `并入 $\\text{nums}[${right}] = ${nums[right]}$，窗口 $[${left}, ${right}]$ 两两互质（质数集 ${fmtPrimeMask(winMask)}），长度 $${len}$ 刷新 $\\text{best} = ${best}$！`
              : `并入 $\\text{nums}[${right}] = ${nums[right]}$，窗口 $[${left}, ${right}]$ 长度 $${len} \\le ${best}$。`,
            vars: [
              { name: 'window', value: fmtPrimeMask(winMask), changed: true, tone: improved ? 'emerald' : 'sky' },
              { name: 'len', value: String(len), changed: true },
              { name: 'best', value: String(best), changed: improved, tone: 'emerald' },
            ],
          },
          { items, left, right, windowTone: improved ? 'emerald' : 'sky' },
          { legend: LEGEND_3411, badges: [{ label: '窗质数', value: fmtPrimeMask(winMask), tone: 'sky' }, { label: 'best', value: String(best), tone: 'emerald' }] }
        )
      );
    }

    const ans = Math.max(2, best);
    frames.push(
      slidingFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return max(2, ${best}) = ${ans}`,
          caption:
            best >= 2
              ? `扫描完成，最长两两互质窗口长度为 $${best}$，返回 $\\max(2, ${best}) = ${ans}$。`
              : `扫描完成，最长两两互质窗口仅长 $${best}$，由长度 $2$ 恒成立性质保底返回 $\\max(2, ${best}) = 2$。`,
          vars: [
            { name: 'best', value: String(best) },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          returnValue: String(ans),
        },
        {
          items,
          left: best >= 2 && bestRange ? bestRange[0] : 0,
          right: best >= 2 && bestRange ? bestRange[1] : 1,
          windowTone: 'emerald',
          isReturn: true,
        },
        { legend: LEGEND_3411, badges: [{ label: '最终答案', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

export const SLIDING_WINDOW_B_SPECS: V2ProblemSpec[] = [
  SPEC_2958,
  SPEC_3090,
  SPEC_3364,
  SPEC_3411,
];
