import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  fmtIntArr,
  mathFrame,
  parseIntList,
  parseIntStrict,
} from './shared.ts';

// ---------------------------------------------------------------------------
// #2996. 大于等于顺序前缀和的最小缺失整数
// ---------------------------------------------------------------------------
const spec2996: V2ProblemSpec = {
  id: 2996,
  archetype: '前缀扫描 + 哈希集合查缺',
  triggerCue: '看到「先求满足连续递推的最长前缀和，再找大于等于它的最小缺失整数」，优先想到**单趟累加顺序前缀 + 哈希集合 $O(1)$ 递增探缺**。',
  summary: '从下标 $0$ 贪心累加满足 $\\text{nums}[i] = \\text{nums}[i-1] + 1$ 的最长顺序前缀和 $\\text{seqSum}$，再把全部元素放入哈希集合，从 $\\text{seqSum}$ 起每次加 $1$ 直到不在集合中。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '求出前缀和后每次线性扫描数组检查是否出现',
      lead: '算出顺序前缀和 $\\text{seqSum}$ 后，每递增一次候选 $x$ 都重新遍历整个数组判存在，最坏需要 $O(n^2)$ 比较。',
      bullets: [
        '候选 $x$ 最多连续命中 $n$ 次，把「$x \\in \\text{nums}$」降到 $O(1)$ 即可线性完成。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '顺序前缀必须从下标 $0$ 连续生长，遇断点即停',
      lead: '本题问的是前缀而非任意连续子数组：只需从 $i = 1$ 开始检查 $\\text{nums}[i] = \\text{nums}[i-1] + 1$，一旦断开立即 `break`。',
      bullets: [
        '随后将 $\\text{nums}$ 全部载入哈希集合 `seen`，成员查询降为均摊 $O(1)$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '从 $\\text{seqSum}$ 自身起逐 $+1$ 探测第一个缺口',
      lead: '注意条件是「大于等于」，因此先测 `seqSum` 本身；只要 `seen[seqSum]` 为真就执行 `seqSum++`，首次未命中即最小缺失整数。',
      formula: '\\text{ans} = \\min\\{\\,x \\ge \\text{seqSum} \\mid x \\notin \\text{nums}\\,\\}, \\qquad \\text{seqSum} = \\sum_{t=0}^{L-1} \\text{nums}[t]',
      formulaCaption: '前缀扫描 $O(n)$ + 建集 $O(n)$ + 至多 $n+1$ 次哈希探缺，整体严格 $O(n)$。',
      bullets: [
        '时间复杂度 $O(n)$，哈希集合空间复杂度 $O(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '顺序前缀遇断点必须立刻 `break`',
      detail: '若继续扫描后续元素，会把非前缀的连续片段错误并入 `seqSum`。',
    },
    {
      label: '条件包含「等于」',
      detail: '若 `seqSum` 本身就缺失（如 `[1,2,3,2,5]` 中 `seqSum = 6`），直接返回 `6`，不要提前加 $1$。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $0$ 开始的整数数组 $\\text{nums}$。若前缀 $\\text{nums}[0..i]$ 满足对所有 $1 \\le j \\le i$ 均有 $\\text{nums}[j] = \\text{nums}[j-1] + 1$，则称其为顺序前缀（单个元素 $\\text{nums}[0]$ 也算）。',
      '请你返回 $\\text{nums}$ 中未出现过的最小整数 $x$，满足 $x$ 大于等于最长顺序前缀的和。',
    ],
    examples: [
      { input: 'nums = [1,2,3,2,5]', output: '6', explanation: '最长顺序前缀 `[1,2,3]` 和为 $6$，$6$ 不在数组中。' },
      { input: 'nums = [3,4,5,1,12,14,13]', output: '15', explanation: '最长顺序前缀 `[3,4,5]` 和为 $12$；$12,13,14$ 均存在，最小缺失为 $15$。' },
    ],
    constraints: ['$1 \\le |\\text{nums}| \\le 50$', '$1 \\le \\text{nums}[i] \\le 50$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '1, 2, 3, 2, 5', maxLength: 48 },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,3,2,5] -> 6', inputs: { nums: '1, 2, 3, 2, 5' }, expectedReturn: '6' },
    { id: 'ex2', label: '[3,4,5,1,12,14,13] -> 15', inputs: { nums: '3, 4, 5, 1, 12, 14, 13' }, expectedReturn: '15' },
    { id: 'edge', label: '[37] 单元素 -> 38', inputs: { nums: '37' }, expectedReturn: '38' },
  ],
  invalidMessage: '请输入 1 到 12 个范围在 1 到 50 之间的正整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 10, 14, 17],
      lineMap: { entry: 1, init: 2, extend: 5, stop: 7, buildSet: 12, probe: 15, ret: 17 },
      code: `func missingInteger(nums []int) int {
    seqSum := nums[0]
    for i := 1; i < len(nums); i++ {
        if nums[i] == nums[i-1]+1 {
            seqSum += nums[i]
        } else {
            break
        }
    }
    seen := make(map[int]bool, len(nums))
    for _, x := range nums {
        seen[x] = true
    }
    for seen[seqSum] {
        seqSum++
    }
    return seqSum
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [5, 8, 10, 11],
      lineMap: { entry: 2, init: 3, extend: 6, stop: 7, buildSet: 8, probe: 10, ret: 11 },
      code: `class Solution:
    def missingInteger(self, nums: List[int]) -> int:
        seq_sum = nums[0]
        for i in range(1, len(nums)):
            if nums[i] == nums[i - 1] + 1:
                seq_sum += nums[i]
            else: break
        seen = set(nums)
        while seq_sum in seen:
            seq_sum += 1
        return seq_sum`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [6, 9, 10, 11],
      lineMap: { entry: 3, init: 4, extend: 6, stop: 7, buildSet: 9, probe: 10, ret: 11 },
      code: `class Solution {
public:
    int missingInteger(vector<int>& nums) {
        int seqSum = nums[0];
        for (int i = 1; i < (int)nums.size(); ++i) {
            if (nums[i] == nums[i - 1] + 1) seqSum += nums[i];
            else break;
        }
        unordered_set<int> seen(nums.begin(), nums.end());
        while (seen.count(seqSum)) ++seqSum;
        return seqSum;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [5, 9, 10, 11],
      lineMap: { entry: 2, init: 3, extend: 5, stop: 6, buildSet: 9, probe: 10, ret: 11 },
      code: `class Solution {
    public int missingInteger(int[] nums) {
        int seqSum = nums[0];
        for (int i = 1; i < nums.length; i++) {
            if (nums[i] == nums[i - 1] + 1) seqSum += nums[i];
            else break;
        }
        Set<Integer> seen = new HashSet<>();
        for (int x : nums) seen.add(x);
        while (seen.contains(seqSum)) seqSum++;
        return seqSum;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums ?? '', { minLen: 1, maxLen: 12, minVal: 1, maxVal: 50 });
    if (!nums) return [];

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '最长顺序前缀', tone: 'emerald' },
      { label: '当前检查/断点', tone: 'pink' },
      { label: '哈希探缺候选', tone: 'sky' },
    ];

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `nums = ${fmtIntArr(nums)}`,
          caption: `传入数组 $${fmtIntArr(nums)}$，先求从下标 $0$ 出发的最长顺序前缀和。`,
          vars: [{ name: 'nums', value: fmtIntArr(nums), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '两阶段求解目标',
          equationTex: '\\text{ans} = \\min\\{x \\ge \\text{seqSum} : x \\notin \\text{nums}\\}',
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `[${idx}]` })),
          cards: [{ label: '数组长度 n', value: String(nums.length) }],
        },
        { legend, badges: [{ label: 'n', value: String(nums.length) }] }
      )
    );

    let seqSum = nums[0];
    let prefixLen = 1;
    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: `seqSum = ${seqSum}`,
          caption: `单元素 $\\text{nums}[0] = ${seqSum}$ 天然构成长度 $1$ 的顺序前缀，初始化 $\\text{seqSum} = ${seqSum}$。`,
          vars: [{ name: 'seqSum', value: String(seqSum), changed: true, tone: 'emerald' }],
        },
        {
          equationLabel: '顺序前缀起点',
          equationTex: `\\text{seqSum} = \\text{nums}[0] = ${seqSum}`,
          sequence: nums.map((v, idx) => ({
            value: String(v),
            sub: `[${idx}]`,
            tone: idx === 0 ? 'emerald' : 'neutral',
            pointer: idx === 0 ? 'L=1' : undefined,
          })),
          cards: [{ label: 'seqSum', value: String(seqSum), tone: 'emerald' }],
        },
        { legend, badges: [{ label: 'seqSum', value: String(seqSum), tone: 'emerald' }] }
      )
    );

    for (let i = 1; i < nums.length; i++) {
      if (nums[i] === nums[i - 1] + 1) {
        seqSum += nums[i];
        prefixLen = i + 1;
        frames.push(
          mathFrame(
            {
              stage: 'PHASE1',
              stageLabel: `扩展 [${i}]`,
              lineKey: 'extend',
              inlay: `seqSum += ${nums[i]} -> ${seqSum}`,
              caption: `$\\text{nums}[${i}] = ${nums[i]} = ${nums[i - 1]} + 1$，顺序前缀延展至下标 $${i}$，累加得 $\\text{seqSum} = ${seqSum}$。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'emerald' },
                { name: 'seqSum', value: String(seqSum), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: '顺序前缀继续生长',
              equationTex: `\\text{nums}[${i}] = \\text{nums}[${i - 1}] + 1 \\implies \\text{seqSum} = ${seqSum}`,
              sequence: nums.map((v, idx) => ({
                value: String(v),
                sub: `[${idx}]`,
                tone: idx < prefixLen ? 'emerald' : 'neutral',
                pointer: idx === i ? `i=${i}` : undefined,
              })),
              cards: [
                { label: '顺序前缀', value: fmtIntArr(nums.slice(0, prefixLen)), tone: 'emerald' },
                { label: 'seqSum', value: String(seqSum), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'L', value: String(prefixLen), tone: 'emerald' }, { label: 'seqSum', value: String(seqSum), tone: 'emerald' }] }
          )
        );
      } else {
        frames.push(
          mathFrame(
            {
              stage: 'PHASE1',
              stageLabel: `断点 [${i}]`,
              lineKey: 'stop',
              inlay: `${nums[i]} != ${nums[i - 1] + 1}, break`,
              caption: `$\\text{nums}[${i}] = ${nums[i]} \\ne ${nums[i - 1]} + 1$，顺序前缀在此断开，锁定 $\\text{seqSum} = ${seqSum}$。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'pink' },
                { name: 'seqSum', value: String(seqSum), tone: 'emerald' },
              ],
            },
            {
              equationLabel: '遇到断点停止扩展',
              equationTex: `\\text{nums}[${i}] = ${nums[i]} \\ne ${nums[i - 1] + 1} \\implies \\text{break}`,
              sequence: nums.map((v, idx) => ({
                value: String(v),
                sub: `[${idx}]`,
                tone: idx < prefixLen ? 'emerald' : idx === i ? 'pink' : 'neutral',
                pointer: idx === i ? 'break' : undefined,
              })),
              cards: [
                { label: '最长顺序前缀', value: fmtIntArr(nums.slice(0, prefixLen)), tone: 'emerald' },
                { label: '锁定 seqSum', value: String(seqSum), tone: 'sky' },
              ],
            },
            { legend, badges: [{ label: 'seqSum', value: String(seqSum), tone: 'sky' }] }
          )
        );
        break;
      }
    }

    const seen = new Set(nums);
    const setStr = `{${Array.from(seen).sort((a, b) => a - b).join(', ')}}`;
    frames.push(
      mathFrame(
        {
          stage: 'PHASE2',
          stageLabel: '建哈希集',
          lineKey: 'buildSet',
          inlay: `|seen| = ${seen.size}`,
          caption: `将数组全部元素载入哈希集合 $\\text{seen} = ${setStr}$，从 $${seqSum}$ 开始 $O(1)$ 查缺。`,
          vars: [
            { name: 'seen', value: setStr, changed: true },
            { name: 'seqSum', value: String(seqSum), tone: 'sky' },
          ],
        },
        {
          equationLabel: '构建存在性集合',
          equationTex: `\\text{seen} = \\{${Array.from(seen).sort((a, b) => a - b).join(', ')}\\}`,
          sequence: nums.map((v, idx) => ({
            value: String(v),
            sub: `[${idx}]`,
            tone: idx < prefixLen ? 'emerald' : 'neutral',
          })),
          cards: [
            { label: '哈希集合 seen', value: setStr, tone: 'sky' },
            { label: '起始探针', value: String(seqSum), tone: 'sky' },
          ],
        },
        { legend, badges: [{ label: 'probe', value: String(seqSum), tone: 'sky' }] }
      )
    );

    while (seen.has(seqSum)) {
      const prev = seqSum;
      seqSum += 1;
      frames.push(
        mathFrame(
          {
            stage: 'PHASE2',
            stageLabel: `已存在 ${prev}`,
            lineKey: 'probe',
            inlay: `${prev} in seen -> ${seqSum}`,
            caption: `探针 $${prev} \\in \\text{seen}$ 已出现过，递增探针为 $${seqSum}$ 继续查询。`,
            vars: [
              { name: 'checked', value: `${prev} (存在)`, tone: 'pink' },
              { name: 'seqSum', value: String(seqSum), changed: true, tone: 'sky' },
            ],
          },
          {
            equationLabel: '命中已存在值，继续 +1',
            equationTex: `${prev} \\in \\text{seen} \\implies \\text{seqSum} \\leftarrow ${seqSum}`,
            sequence: nums.map((v, idx) => ({
              value: String(v),
              sub: `[${idx}]`,
              tone: v === prev ? 'pink' : idx < prefixLen ? 'emerald' : 'neutral',
              pointer: v === prev ? '存在' : undefined,
            })),
            cards: [
              { label: '已查值', value: `${prev} ∈ seen`, tone: 'pink' },
              { label: '新探针', value: String(seqSum), tone: 'sky' },
            ],
          },
          { legend, badges: [{ label: 'probe', value: String(seqSum), tone: 'sky' }] }
        )
      );
    }

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${seqSum}`,
          caption: `$${seqSum} \\notin \\text{seen}$，找到大于等于顺序前缀和的最小缺失整数 $${seqSum}$！`,
          vars: [{ name: 'ans', value: String(seqSum), changed: true, tone: 'emerald' }],
          returnValue: String(seqSum),
        },
        {
          equationLabel: '找到最小缺失整数',
          equationTex: `${seqSum} \\notin \\text{seen} \\implies \\text{return } ${seqSum}`,
          sequence: nums.map((v, idx) => ({
            value: String(v),
            sub: `[${idx}]`,
            tone: idx < prefixLen ? 'emerald' : 'neutral',
          })),
          cards: [
            { label: '哈希集合 seen', value: setStr },
            { label: '返回结果', value: String(seqSum), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(seqSum), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3471. 找出最大的几近缺失整数 (Find the Largest Almost Missing Integer)
// ---------------------------------------------------------------------------
const spec3471: V2ProblemSpec = {
  id: 3471,
  archetype: '频次哈希 + k 三分类',
  triggerCue: '看到「找恰好只被一个大小为 $k$ 的子数组覆盖的最大值」，优先想到**分析下标被窗口覆盖次数 + 按 $k=1$、$k=n$、$1<k<n$ 三分类查频次表**。',
  summary: '统计全局频次 $\\text{cnt}$：$k=1$ 取频次为 $1$ 的最大值；$k=n$ 直接取全数组最大值；$1 < k < n$ 时仅首尾两端可能独占窗口，检查两端的频次是否为 $1$ 取大者。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举所有长度为 $k$ 的子数组去重后统计每值覆盖窗口数',
      lead: '共有 $n - k + 1$ 个定长窗口，逐窗口建集合累加每个值的出现窗口数需要 $O(n \\cdot k)$ 时间，其实完全不必枚举窗口。',
      bullets: [
        '把视角从「枚举值」切换到「每个下标被几个窗口覆盖」，候选瞬间坍缩。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '当 $1 < k < n$ 时，所有内部下标至少被 $2$ 个窗口覆盖',
      lead: '下标 $i$ 被包含于 $W(i) = \\min(i, n-k) - \\max(0, i-k+1) + 1$ 个长度为 $k$ 的窗口。当 $1 < k < n$ 时，只有首元素 $i=0$ 与尾元素 $i=n-1$ 满足 $W(i) = 1$。',
      bullets: [
        '但若首尾值在数组其他位置也出现过，包含该值的窗口总数就会 $\\ge 2$，因此还必须要求其全局频次 $\\text{cnt}[x] = 1$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '一次频次统计 + 按 $k$ 三分类，$O(n)$ 直接出答案',
      lead: '单趟建好频次表 `cnt` 后分类：$k=1$ 返回 $\\max\\{x : \\text{cnt}[x]=1\\}$；$k=n$ 返回 $\\max(\\text{nums})$；其余情形只检验 `nums[0]` 与 `nums[n-1]` 是否唯一出现。',
      formula: '\\text{ans} = \\begin{cases} \\max\\{x \\mid \\text{cnt}[x]=1\\}, & k = 1 \\\\ \\max(\\text{nums}), & k = n \\\\ \\max\\bigl(f(\\text{nums}[0]),\\, f(\\text{nums}[n-1])\\bigr), & 1 < k < n \\end{cases}',
      formulaCaption: '其中 $f(x) = x$ 若 $\\text{cnt}[x] = 1$ 否则 $-1$；无需任何滑动窗口模拟。',
      bullets: [
        '时间复杂度 $O(n)$，空间复杂度 $O(C)$（值域 $0 \\dots 50$ 为常数）。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '端点值不能在别处重复',
      detail: '如示例 2 `[3,9,7,2,1,7], k=4` 中尾元素 `7` 在下标 $2$ 也出现过，被 $3$ 个窗口覆盖，不满足唯一性，只能选首元素 `3`。',
    },
    {
      label: '注意值可以是 $0$',
      detail: '当 $k=n$ 且 `nums = [0, 0]` 时答案是 $0$ 而非 $-1$，缺失标志必须用 `-1`。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 $\\text{nums}$ 和整数 $k$。如果整数 $x$ 恰好仅出现在 $\\text{nums}$ 中的一个大小为 $k$ 的连续子数组中，则称 $x$ 是几近缺失整数。',
      '返回最大的几近缺失整数；如果不存在，返回 $-1$。',
    ],
    examples: [
      { input: 'nums = [3,9,2,1,7], k = 3', output: '7', explanation: '两端 `3` 与 `7` 均只出现一次，最大为 `7`。' },
      { input: 'nums = [3,9,7,2,1,7], k = 4', output: '3', explanation: '`7` 出现两次被淘汰，仅首端 `3` 合法。' },
      { input: 'nums = [0,0], k = 1', output: '-1', explanation: '无出现一次的元素。' },
    ],
    constraints: ['$1 \\le |\\text{nums}| \\le 50$', '$0 \\le \\text{nums}[i] \\le 50$', '$1 \\le k \\le |\\text{nums}|$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '3, 9, 2, 1, 7', maxLength: 40 },
    { key: 'k', label: 'k =', widthClass: 'w-14', placeholder: '3', maxLength: 3 },
  ],
  presets: [
    { id: 'ex1', label: '[3,9,2,1,7], k=3 -> 7', inputs: { nums: '3, 9, 2, 1, 7', k: '3' }, expectedReturn: '7' },
    { id: 'ex2', label: '[3,9,7,2,1,7], k=4 -> 3', inputs: { nums: '3, 9, 7, 2, 1, 7', k: '4' }, expectedReturn: '3' },
    { id: 'ex3', label: '[0,0], k=1 -> -1', inputs: { nums: '0, 0', k: '1' }, expectedReturn: '-1' },
  ],
  invalidMessage: '请输入 1 到 10 个范围在 0 到 50 的整数 nums，以及 1 <= k <= len(nums)。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 6, 12, 17],
      lineMap: { entry: 1, init: 2, count: 3, caseOne: 6, caseFull: 12, caseMid: 17 },
      code: `func largestInteger(nums []int, k int) int {
    n, cnt := len(nums), make(map[int]int)
    for _, x := range nums { cnt[x]++ }
    if k == 1 {
        ans := -1
        for x, c := range cnt { if c == 1 && x > ans { ans = x } }
        return ans
    }
    if k == n {
        ans := nums[0]
        for _, x := range nums { if x > ans { ans = x } }
        return ans
    }
    ans := -1
    if cnt[nums[0]] == 1 && nums[0] > ans { ans = nums[0] }
    if cnt[nums[n-1]] == 1 && nums[n-1] > ans { ans = nums[n-1] }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 6, 8, 10],
      lineMap: { entry: 2, init: 3, count: 4, caseOne: 6, caseFull: 8, caseMid: 10 },
      code: `class Solution:
    def largestInteger(self, nums: List[int], k: int) -> int:
        n = len(nums)
        cnt = Counter(nums)
        if k == 1:
            return max((x for x, v in cnt.items() if v == 1), default=-1)
        if k == n:
            return max(nums)
        ok = lambda x: x if cnt[x] == 1 else -1
        return max(ok(nums[0]), ok(nums[n - 1]))`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 7, 11, 14],
      lineMap: { entry: 3, init: 4, count: 5, caseOne: 8, caseFull: 11, caseMid: 14 },
      code: `class Solution {
public:
    int largestInteger(vector<int>& nums, int k) {
        int n = nums.size(), cnt[51] = {0};
        for (int x : nums) ++cnt[x];
        if (k == 1) {
            for (int x = 50; x >= 0; --x)
                if (cnt[x] == 1) return x;
            return -1;
        }
        if (k == n) return *max_element(nums.begin(), nums.end());
        int a = cnt[nums[0]] == 1 ? nums[0] : -1;
        int b = cnt[nums[n - 1]] == 1 ? nums[n - 1] : -1;
        return max(a, b);
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 7, 10, 13],
      lineMap: { entry: 2, init: 3, count: 4, caseOne: 7, caseFull: 10, caseMid: 13 },
      code: `class Solution {
    public int largestInteger(int[] nums, int k) {
        int n = nums.length; int[] cnt = new int[51];
        for (int x : nums) cnt[x]++;
        if (k == 1) {
            for (int x = 50; x >= 0; x--)
                if (cnt[x] == 1) return x;
            return -1;
        }
        if (k == n) return Arrays.stream(nums).max().getAsInt();
        int a = cnt[nums[0]] == 1 ? nums[0] : -1;
        int b = cnt[nums[n - 1]] == 1 ? nums[n - 1] : -1;
        return Math.max(a, b);
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums ?? '', { minLen: 1, maxLen: 10, minVal: 0, maxVal: 50 });
    if (!nums) return [];
    const k = parseIntStrict(inputs.k ?? '', 1, nums.length);
    if (k === null) return [];

    const n = nums.length;
    const frames: V2TraceFrame[] = [];
    const cnt = new Map<number, number>();
    const legend: V2TraceFrame['legend'] = [
      { label: '候选合法元素', tone: 'emerald' },
      { label: '重复或内点淘汰', tone: 'pink' },
      { label: '统计扫描', tone: 'sky' },
    ];

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}, k = ${k}`,
          caption: `传入数组 $${fmtIntArr(nums)}$ 与窗口大小 $k = ${k}$，先建频次表再按 $k$ 三分类。`,
          vars: [
            { name: 'nums', value: fmtIntArr(nums), changed: true, tone: 'sky' },
            { name: 'k', value: String(k), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '窗口覆盖分析',
          equationTex: `n = ${n}, \\quad k = ${k}, \\quad \\text{窗口总数} = ${n - k + 1}`,
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `[${idx}]` })),
          cards: [
            { label: '窗口大小 k', value: String(k), tone: 'sky' },
            { label: '窗口数量', value: String(n - k + 1) },
          ],
        },
        { legend, badges: [{ label: 'n', value: String(n) }, { label: 'k', value: String(k), tone: 'sky' }] }
      )
    );

    for (const x of nums) cnt.set(x, (cnt.get(x) ?? 0) + 1);
    const cntStr = Array.from(cnt.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([v, c]) => `${v}:×${c}`)
      .join('  ');

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '频次统计',
          lineKey: 'count',
          inlay: cntStr,
          caption: `单趟统计各数值出现次数：\`${cntStr}\`。`,
          vars: [{ name: 'cnt', value: cntStr, changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '全局频次哈希表',
          equationTex: `\\text{cnt} = \\{${Array.from(cnt.entries()).map(([v, c]) => `${v}\\to ${c}`).join(', ')}\\}`,
          sequence: nums.map((v) => ({
            value: String(v),
            sub: `×${cnt.get(v)}`,
            tone: cnt.get(v) === 1 ? 'sky' : 'pink',
          })),
          cards: [{ label: '频次表 cnt', value: cntStr, tone: 'sky' }],
        },
        { legend, badges: [{ label: 'k', value: String(k), tone: 'sky' }] }
      )
    );

    if (k === 1) {
      let ans = -1;
      for (const [x, c] of cnt.entries()) {
        if (c === 1 && x > ans) ans = x;
      }
      frames.push(
        mathFrame(
          {
            stage: 'RETURN',
            stageLabel: '分支 k=1',
            lineKey: 'caseOne',
            inlay: `k == 1 -> return ${ans}`,
            caption: `$k = 1$ 时每个单元素即一个窗口，取频次恰为 $1$ 的最大值，返回 $${ans}$。`,
            vars: [{ name: 'ans', value: String(ans), changed: true, tone: ans >= 0 ? 'emerald' : 'pink' }],
            returnValue: String(ans),
          },
          {
            equationLabel: '分支一：k = 1（全局唯一最大）',
            equationTex: `k = 1 \\implies \\max\\{x : \\text{cnt}[x]=1\\} = ${ans}`,
            sequence: nums.map((v) => ({
              value: String(v),
              sub: `×${cnt.get(v)}`,
              tone: v === ans ? 'emerald' : cnt.get(v) === 1 ? 'sky' : 'pink',
              pointer: v === ans ? 'ans' : undefined,
            })),
            cards: [
              { label: '分支', value: 'k == 1', tone: 'sky' },
              { label: '返回结果', value: String(ans), tone: ans >= 0 ? 'emerald' : 'pink' },
            ],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: String(ans), tone: ans >= 0 ? 'emerald' : 'pink' }] }
        )
      );
      return frames;
    }

    if (k === n) {
      const ans = Math.max(...nums);
      frames.push(
        mathFrame(
          {
            stage: 'RETURN',
            stageLabel: '分支 k=n',
            lineKey: 'caseFull',
            inlay: `k == n -> return ${ans}`,
            caption: `$k = n = ${n}$ 时全数组构成唯一窗口，所有元素均只被 $1$ 个窗口覆盖，返回最大值 $${ans}$。`,
            vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
            returnValue: String(ans),
          },
          {
            equationLabel: '分支二：k = n（全局最大）',
            equationTex: `k = n \\implies \\max(\\text{nums}) = ${ans}`,
            sequence: nums.map((v, idx) => ({
              value: String(v),
              sub: `[${idx}]`,
              tone: v === ans ? 'emerald' : 'sky',
              pointer: v === ans ? 'max' : undefined,
            })),
            cards: [
              { label: '分支', value: 'k == n', tone: 'emerald' },
              { label: '返回结果', value: String(ans), tone: 'emerald' },
            ],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
        )
      );
      return frames;
    }

    const leftOk = cnt.get(nums[0]) === 1 ? nums[0] : -1;
    const rightOk = cnt.get(nums[n - 1]) === 1 ? nums[n - 1] : -1;
    const ans = Math.max(leftOk, rightOk);

    frames.push(
      mathFrame(
        {
          stage: 'ITER',
          stageLabel: '校验端点',
          lineKey: 'caseMid',
          inlay: `left=${leftOk}, right=${rightOk}`,
          caption: `$1 < k = ${k} < n$，中间元素均被至少 $2$ 个窗口覆盖；仅检验首端 $\\text{nums}[0]=${nums[0]}$（频次 $${cnt.get(nums[0])}$）与尾端 $\\text{nums}[${n - 1}]=${nums[n - 1]}$（频次 $${cnt.get(nums[n - 1])}$）。`,
          vars: [
            { name: 'leftOk', value: String(leftOk), changed: true, tone: leftOk >= 0 ? 'emerald' : 'pink' },
            { name: 'rightOk', value: String(rightOk), changed: true, tone: rightOk >= 0 ? 'emerald' : 'pink' },
          ],
        },
        {
          equationLabel: '分支三：仅首尾端点可独占窗口',
          equationTex: `f(\\text{nums}[0]) = ${leftOk}, \\quad f(\\text{nums}[${n - 1}]) = ${rightOk}`,
          sequence: nums.map((v, idx) => {
            const isEnd = idx === 0 || idx === n - 1;
            const valid = isEnd && cnt.get(v) === 1;
            return {
              value: String(v),
              sub: isEnd ? `×${cnt.get(v)}` : '内点≥2窗',
              tone: valid ? 'emerald' : 'pink',
              pointer: idx === 0 ? '首' : idx === n - 1 ? '尾' : undefined,
            };
          }),
          cards: [
            { label: '首端 nums[0]', value: `${nums[0]} (×${cnt.get(nums[0])})`, tone: leftOk >= 0 ? 'emerald' : 'pink' },
            { label: '尾端 nums[n-1]', value: `${nums[n - 1]} (×${cnt.get(nums[n - 1])})`, tone: rightOk >= 0 ? 'emerald' : 'pink' },
          ],
        },
        { legend, badges: [{ label: 'left', value: String(leftOk) }, { label: 'right', value: String(rightOk) }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'caseMid',
          inlay: `return ${ans}`,
          caption: `取两端合法候选的最大值 $\\max(${leftOk}, ${rightOk}) = ${ans}$ 返回。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: ans >= 0 ? 'emerald' : 'pink' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '端点取大返回',
          equationTex: `\\max(${leftOk}, ${rightOk}) = ${ans}`,
          sequence: nums.map((v, idx) => ({
            value: String(v),
            sub: `[${idx}]`,
            tone: (idx === 0 || idx === n - 1) && v === ans && cnt.get(v) === 1 ? 'emerald' : 'neutral',
          })),
          cards: [{ label: '返回结果', value: String(ans), tone: ans >= 0 ? 'emerald' : 'pink' }],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: ans >= 0 ? 'emerald' : 'pink' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3483. 不同三位偶数的数目 (Unique 3-Digit Even Numbers)
// ---------------------------------------------------------------------------
const spec3483: V2ProblemSpec = {
  id: 3483,
  archetype: '数字频次桶 + 值域反向枚举',
  triggerCue: '看到「用有限数字多重集拼互异三位偶数」，优先想到**统计 $0 \\dots 9$ 频次桶并反向枚举全部 $450$ 个三位偶数候选**，从结构上免除哈希去重。',
  summary: '用长度为 $10$ 的频次数组统计 `digits` 中各数字存量，反向遍历 $v = 100, 102, \\dots, 998$ 逐一检验三数位需求是否均不超过存量，天然无重且无前导零。',
  timeTex: 'O(n + 450)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '三重循环枚举下标三元组 $(i, j, k)$ 为什么还需要额外去重？',
      lead: '不同下标组合可能拼出同一个数字（如 `[0,2,2]` 中两个 `2` 互换位置都会拼出 `202`），必须再套一层哈希集合去重，且要手动过滤前导零与奇数尾。',
      bullets: [
        '枚举输入排列时，去重与合法性校验耦合在一起，复杂度随 $n^3$ 增长。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '答案空间极小且规整：三位偶数拢共只有 $450$ 个',
      lead: '反过来枚举目标数值 $v \\in \\{100, 102, \\dots, 998\\}$，每个候选天然无前导零、天然是偶数、天然互不相同。',
      bullets: [
        '只需把 `digits` 压成长度 $10$ 的计数桶 `cnt[0..9]`，判断能否拼出 $v$ 仅需检查三个数位的多重集包含关系。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '「枚举答案验可行」消灭去重，常数空间秒解',
      lead: '将每个候选 $v$ 拆成百位 $a$、十位 $b$、个位 $c$，验证需求次数 $\\text{need}[d] \\le \\text{cnt}[d]$ 即可计数加 $1$。',
      formula: '\\text{ans} = \\sum_{v \\in \\{100, 102, \\dots, 998\\}} \\mathbb{I}\\Bigl[\\forall d \\in [0, 9],\\; \\text{need}_v[d] \\le \\text{cnt}[d]\\Bigr]',
      formulaCaption: '完全脱离 $n$ 的三次方增长，空间固定为 $10$ 格计数桶。',
      bullets: [
        '时间复杂度 $O(n + 450)$，空间复杂度 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '重复数字的次数上限',
      detail: '若候选如 `220` 需要两个 `2`，必须比较需求次数 `need[2] = 2 <= cnt[2]`，不能只检查 `cnt[2] > 0`。',
    },
    {
      label: '不能有前导零',
      detail: '反向枚举从 $100$ 开始到 $998$ 结束、步长为 $2$，天然排除了前导零与所有奇数。',
    },
  ],
  statement: {
    description: [
      '给你一个数字数组 $\\text{digits}$（每个元素为 $0 \\dots 9$），你需要从中选择三个不同下标的数字组成一个三位偶数。',
      '请返回可以组成的互不相同的三位偶数的数量（不能包含前导零）。',
    ],
    examples: [
      { input: 'digits = [1,2,3,4]', output: '12' },
      { input: 'digits = [0,2,2]', output: '2', explanation: '可拼出 `202` 与 `220`。' },
      { input: 'digits = [1,3,5]', output: '0', explanation: '无偶数数字可作个位。' },
    ],
    constraints: ['$3 \\le |\\text{digits}| \\le 10$', '$0 \\le \\text{digits}[i] \\le 9$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'digits', label: 'digits =', widthClass: 'w-44', placeholder: '1, 2, 3, 4', maxLength: 36 },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,3,4] -> 12', inputs: { digits: '1, 2, 3, 4' }, expectedReturn: '12' },
    { id: 'ex2', label: '[0,2,2] -> 2', inputs: { digits: '0, 2, 2' }, expectedReturn: '2' },
    { id: 'ex3', label: '[6,6,6] -> 1', inputs: { digits: '6, 6, 6' }, expectedReturn: '1' },
    { id: 'ex4', label: '[1,3,5] 全奇 -> 0', inputs: { digits: '1, 3, 5' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 3 到 10 个范围在 0 到 9 之间的整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 5, 9, 13],
      lineMap: { entry: 1, init: 2, count: 3, enumCand: 5, check: 9, ret: 13 },
      code: `func totalNumbers(digits []int) int {
    var cnt [10]int
    for _, d := range digits { cnt[d]++ }
    ans := 0
    for v := 100; v <= 998; v += 2 {
        a, b, c := v/100, v/10%10, v%10
        cnt[a]--; cnt[b]--; cnt[c]--
        if cnt[a] >= 0 && cnt[b] >= 0 && cnt[c] >= 0 {
            ans++
        }
        cnt[a]++; cnt[b]++; cnt[c]++
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 6, 10, 12],
      lineMap: { entry: 2, init: 3, count: 4, enumCand: 6, check: 10, ret: 12 },
      code: `class Solution:
    def totalNumbers(self, digits: List[int]) -> int:
        cnt = [0] * 10
        for d in digits: cnt[d] += 1
        ans = 0
        for v in range(100, 999, 2):
            a, b, c = v // 100, v // 10 % 10, v % 10
            cnt[a] -= 1; cnt[b] -= 1; cnt[c] -= 1
            if cnt[a] >= 0 and cnt[b] >= 0 and cnt[c] >= 0:
                ans += 1
            cnt[a] += 1; cnt[b] += 1; cnt[c] += 1
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 6, 10, 13],
      lineMap: { entry: 3, init: 4, count: 5, enumCand: 6, check: 10, ret: 13 },
      code: `class Solution {
public:
    int totalNumbers(vector<int>& digits) {
        int cnt[10] = {0}, ans = 0;
        for (int d : digits) cnt[d]++;
        for (int v = 100; v <= 998; v += 2) {
            int a = v / 100, b = v / 10 % 10, c = v % 10;
            cnt[a]--; cnt[b]--; cnt[c]--;
            if (cnt[a] >= 0 && cnt[b] >= 0 && cnt[c] >= 0)
                ans++;
            cnt[a]++; cnt[b]++; cnt[c]++;
        }
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 5, 9, 12],
      lineMap: { entry: 2, init: 3, count: 4, enumCand: 5, check: 9, ret: 12 },
      code: `class Solution {
    public int totalNumbers(int[] digits) {
        int[] cnt = new int[10]; int ans = 0;
        for (int d : digits) cnt[d]++;
        for (int v = 100; v <= 998; v += 2) {
            int a = v / 100, b = v / 10 % 10, c = v % 10;
            cnt[a]--; cnt[b]--; cnt[c]--;
            if (cnt[a] >= 0 && cnt[b] >= 0 && cnt[c] >= 0)
                ans++;
            cnt[a]++; cnt[b]++; cnt[c]++;
        }
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const digits = parseIntList(inputs.digits ?? '', { minLen: 3, maxLen: 10, minVal: 0, maxVal: 9 });
    if (!digits) return [];

    const frames: V2TraceFrame[] = [];
    const cnt = new Array<number>(10).fill(0);
    for (const d of digits) cnt[d]++;
    const legend: V2TraceFrame['legend'] = [
      { label: '有存量数字桶', tone: 'sky' },
      { label: '候选校验通过', tone: 'emerald' },
      { label: '存量不足淘汰', tone: 'pink' },
    ];

    const bucketSeq = (hiDigits: number[] = [], tone: 'emerald' | 'pink' = 'emerald') =>
      cnt.map((c, d) => ({
        value: String(c),
        sub: `d=${d}`,
        tone: (hiDigits.includes(d) ? tone : c > 0 ? 'sky' : 'neutral') as 'neutral' | 'sky' | 'pink' | 'emerald',
        pointer: hiDigits.includes(d) ? String(d) : undefined,
      }));

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `digits = ${fmtIntArr(digits)}`,
          caption: `传入数字数组 $${fmtIntArr(digits)}$，统计 $0 \\dots 9$ 存量后反向检验 $450$ 个三位偶数候选。`,
          vars: [{ name: 'digits', value: fmtIntArr(digits), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '反向枚举值域',
          equationTex: 'v \\in \\{100, 102, \\dots, 998\\} \\quad (450\\text{ 个候选})',
          sequence: digits.map((d, idx) => ({ value: String(d), sub: `[${idx}]`, tone: 'sky' })),
          cards: [{ label: '输入数字数', value: String(digits.length) }],
        },
        { legend, badges: [{ label: 'n', value: String(digits.length) }] }
      )
    );

    const cntLabel = cnt
      .map((c, d) => (c > 0 ? `${d}:×${c}` : ''))
      .filter(Boolean)
      .join('  ');

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '频次桶',
          lineKey: 'count',
          inlay: cntLabel,
          caption: `统计数字存量桶 $\\text{cnt}[0..9]$：\`${cntLabel}\`。`,
          vars: [{ name: 'cnt', value: cntLabel, changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '10 格数字存量桶',
          equationTex: `\\text{cnt} = \\{${cnt.map((c, d) => (c > 0 ? `${d}\\to${c}` : '')).filter(Boolean).join(', ')}\\}`,
          sequence: bucketSeq(),
          cards: [
            { label: '非空数字桶', value: cntLabel, tone: 'sky' },
            { label: 'ans', value: '0' },
          ],
        },
        { legend, badges: [{ label: 'ans', value: '0' }] }
      )
    );

    const matched: number[] = [];
    let firstFail: number | null = null;
    for (let v = 100; v <= 998; v += 2) {
      const a = Math.floor(v / 100);
      const b = Math.floor(v / 10) % 10;
      const c = v % 10;
      cnt[a]--;
      cnt[b]--;
      cnt[c]--;
      const ok = cnt[a] >= 0 && cnt[b] >= 0 && cnt[c] >= 0;
      cnt[a]++;
      cnt[b]++;
      cnt[c]++;
      if (ok) {
        matched.push(v);
      } else if (firstFail === null) {
        firstFail = v;
      }
    }

    if (firstFail !== null) {
      const a = Math.floor(firstFail / 100);
      const b = Math.floor(firstFail / 10) % 10;
      const c = firstFail % 10;
      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `淘汰 ${firstFail}`,
            lineKey: 'enumCand',
            inlay: `v = ${firstFail} 存量不足`,
            caption: `示例校验 $v = ${firstFail}$（数位 $[${a}, ${b}, ${c}]$）：扣除后某数字桶变为负数，存量不足跳过。`,
            vars: [
              { name: 'v', value: String(firstFail), changed: true, tone: 'pink' },
              { name: 'ok', value: 'false', tone: 'pink' },
            ],
          },
          {
            equationLabel: `校验候选 v = ${firstFail}`,
            equationTex: `v = ${firstFail} \\implies [${a},${b},${c}] \\not\\subseteq \\text{cnt}`,
            sequence: bucketSeq([a, b, c], 'pink'),
            cards: [
              { label: '当前候选 v', value: String(firstFail), sub: '存量不足', tone: 'pink' },
              { label: '已命中数', value: '0' },
            ],
          },
          { legend, badges: [{ label: 'v', value: String(firstFail), tone: 'pink' }] }
        )
      );
    }

    const sampleShow = matched.slice(0, 6);
    for (let idx = 0; idx < sampleShow.length; idx++) {
      const v = sampleShow[idx];
      const a = Math.floor(v / 100);
      const b = Math.floor(v / 10) % 10;
      const c = v % 10;
      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `命中 ${v}`,
            lineKey: 'check',
            inlay: `v = ${v} 合法 -> ans = ${idx + 1}`,
            caption: `候选 $v = ${v}$（数位 $[${a}, ${b}, ${c}]$）满足存量约束，$\\text{ans}$ 增至 $${idx + 1}$。`,
            vars: [
              { name: 'v', value: String(v), changed: true, tone: 'emerald' },
              { name: 'ans', value: String(idx + 1), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: `命中合法三位偶数 ${v}`,
            equationTex: `v = ${v} \\implies [${a},${b},${c}] \\subseteq \\text{cnt}, \\quad \\text{ans} = ${idx + 1}`,
            sequence: bucketSeq([a, b, c], 'emerald'),
            cards: [
              { label: '当前命中', value: String(v), tone: 'emerald' },
              { label: '已收集', value: matched.slice(0, idx + 1).join(', ') },
              { label: '累计 ans', value: String(idx + 1), tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'v', value: String(v), tone: 'emerald' }, { label: 'ans', value: String(idx + 1), tone: 'emerald' }] }
        )
      );
    }

    if (matched.length > sampleShow.length) {
      const lastV = matched[matched.length - 1];
      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `扫描完毕`,
            lineKey: 'check',
            inlay: `共命中 ${matched.length} 个（末项 ${lastV}）`,
            caption: `继续枚举至 $998$，其余命中含末项 $${lastV}$，累计合法三位偶数共 $${matched.length}$ 个。`,
            vars: [
              { name: 'lastHit', value: String(lastV), tone: 'emerald' },
              { name: 'ans', value: String(matched.length), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: '450 候选扫描完成',
            equationTex: `\\text{matched} = [${matched.slice(0, 6).join(', ')}, \\dots, ${lastV}]`,
            sequence: bucketSeq(),
            cards: [
              { label: '总命中数', value: String(matched.length), tone: 'emerald' },
              { label: '最大命中', value: String(lastV), tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'ans', value: String(matched.length), tone: 'emerald' }] }
        )
      );
    }

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${matched.length}`,
          caption: `全部 $450$ 个候选检验完毕，天然无重复，返回总数 $${matched.length}$。`,
          vars: [{ name: 'ans', value: String(matched.length), changed: true, tone: matched.length > 0 ? 'emerald' : 'pink' }],
          returnValue: String(matched.length),
        },
        {
          equationLabel: '最终计数',
          equationTex: `\\text{ans} = ${matched.length}`,
          sequence: bucketSeq(),
          cards: [
            { label: '合法样例', value: matched.length ? matched.slice(0, 8).join(', ') + (matched.length > 8 ? '…' : '') : '无' },
            { label: '返回结果', value: String(matched.length), tone: matched.length > 0 ? 'emerald' : 'pink' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(matched.length), tone: matched.length > 0 ? 'emerald' : 'pink' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3545. 不同字符数量最多为 K 时的最少删除数
// ---------------------------------------------------------------------------
const spec3545: V2ProblemSpec = {
  id: 3545,
  archetype: '频次统计 + 贪心排序删小',
  triggerCue: '看到「删最少字符使剩余不同字符种数不超过 $k$」，优先想到**统计字符频次后升序排序，贪心删光频次最小的 $d - k$ 种字符**。',
  summary: '消除一种字符的代价等于其全部出现次数；统计 $d$ 种出现字符的频次并升序排列，若 $d > k$ 则累加最小的 $d - k$ 个正频次即可。',
  timeTex: 'O(n + \\Sigma \\log \\Sigma)',
  spaceTex: 'O(\\Sigma)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举保留哪 $k$ 种字符的组合为什么多余？',
      lead: '每种字符只有「全部保留」或「全部删光」两种最优决策（删一半仍占一种字符，纯属浪费），枚举 $\\binom{d}{k}$ 种保留子集会做大量重复比较。',
      bullets: [
        '只要需要把种类数从 $d$ 降到 $k$，就必须完整删光至少 $d - k$ 种字符。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '交换论证：删高频保低频一定劣于删低频保高频',
      lead: '若某方案删光了频次较大的字母 $x$ 而保留频次较小的字母 $y$，把两者决策互换后剩余种类数不变，但总删除数严格减少。',
      bullets: [
        '因此最优方案唯一贪心准则：按频次升序排列，只删最轻的 $d - k$ 种字符。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '频次桶计数 + 排序累加最小的 $\\max(0, d - k)$ 个正频次',
      lead: '单趟统计每种出现字母的频次并升序排列；若 $d \\le k$ 无需删除返回 $0$，否则累加前 $d - k$ 个最小频次之和。',
      formula: '\\text{ans} = \\sum_{i=0}^{\\max(0,\\, d - k) - 1} f_{(i)}, \\qquad f_{(0)} \\le f_{(1)} \\le \\dots \\le f_{(d-1)}',
      formulaCaption: '字母表大小 $|\\Sigma| = 26$ 为常数，整体时间复杂度 $O(n)$。',
      bullets: [
        '时间复杂度 $O(n + \\Sigma \\log \\Sigma) = O(n)$，空间复杂度 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '累加的是字符出现次数而非种类数',
      detail: '$d - k$ 只是要消除的种类数，例如 `"yyyzz", k=1` 消除 $1$ 种字符 `z` 需要删除 $2$ 个字符。',
    },
    {
      label: '排序 26 桶时跳过零频次',
      detail: '若对整个长度为 $26$ 的数组排序，未出现的字母会排在最前面（频次为 $0$），求和必须从下标 $26 - d$ 开始而非 $0$。',
    },
  ],
  statement: {
    description: [
      '给你一个只含小写英文字母的字符串 $s$ 和整数 $k$。你可以删除 $s$ 中的任意字符，使余下字符串的不同字符数量至多为 $k$。',
      '返回所需删除的最少字符数。',
    ],
    examples: [
      { input: 's = "abc", k = 2', output: '1' },
      { input: 's = "aabb", k = 2', output: '0' },
      { input: 's = "yyyzz", k = 1', output: '2' },
    ],
    constraints: ['$1 \\le |s| \\le 16$', '$1 \\le k \\le 16$', '$s$ 仅含小写英文字母'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: 'yyyzz', maxLength: 16 },
    { key: 'k', label: 'k =', widthClass: 'w-14', placeholder: '1', maxLength: 2 },
  ],
  presets: [
    { id: 'ex1', label: 'abc, k=2 -> 1', inputs: { s: 'abc', k: '2' }, expectedReturn: '1' },
    { id: 'ex2', label: 'aabb, k=2 -> 0', inputs: { s: 'aabb', k: '2' }, expectedReturn: '0' },
    { id: 'ex3', label: 'yyyzz, k=1 -> 2', inputs: { s: 'yyyzz', k: '1' }, expectedReturn: '2' },
  ],
  invalidMessage: '请输入 1 到 16 位小写字母字符串 s，以及 1 到 16 之间的整数 k。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [5, 8, 11, 13],
      lineMap: { entry: 1, init: 2, count: 4, sort: 8, accum: 11, ret: 13 },
      code: `func minDeletion(s string, k int) int {
    var count [26]int
    distinct := 0
    for i := 0; i < len(s); i++ {
        if count[s[i]-'a'] == 0 { distinct++ }
        count[s[i]-'a']++
    }
    sort.Ints(count[:])
    deletions := 0
    for i := 26 - distinct; i < 26-k; i++ {
        deletions += count[i]
    }
    return deletions
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 6, 7],
      lineMap: { entry: 2, init: 3, count: 3, sort: 4, accum: 6, ret: 7 },
      code: `class Solution:
    def minDeletion(self, s: str, k: int) -> int:
        cnt = Counter(s)
        freqs = sorted(cnt.values())
        remove = max(0, len(freqs) - k)
        deletions = sum(freqs[:remove])
        return deletions`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 6, 9, 10],
      lineMap: { entry: 3, init: 4, count: 5, sort: 6, accum: 9, ret: 10 },
      code: `class Solution {
public:
    int minDeletion(string s, int k) {
        array<int, 26> count{}; int distinct = 0;
        for (char ch : s) if (count[ch - 'a']++ == 0) ++distinct;
        sort(count.begin(), count.end());
        int deletions = 0;
        for (int i = 26 - distinct; i < 26 - k; ++i)
            deletions += count[i];
        return deletions;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 6, 9, 10],
      lineMap: { entry: 2, init: 3, count: 4, sort: 6, accum: 9, ret: 10 },
      code: `class Solution {
    public int minDeletion(String s, int k) {
        int[] count = new int[26]; int distinct = 0;
        for (int i = 0; i < s.length(); i++)
            if (count[s.charAt(i) - 'a']++ == 0) distinct++;
        Arrays.sort(count);
        int deletions = 0;
        for (int i = 26 - distinct; i < 26 - k; i++)
            deletions += count[i];
        return deletions;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    const k = parseIntStrict(inputs.k ?? '', 1, 16);
    if (!/^[a-z]{1,16}$/.test(s) || k === null) return [];

    const frames: V2TraceFrame[] = [];
    const freqMap = new Map<string, number>();
    for (const ch of s) freqMap.set(ch, (freqMap.get(ch) ?? 0) + 1);
    const entries = Array.from(freqMap.entries()).sort((a, b) => (a[1] !== b[1] ? a[1] - b[1] : a[0].localeCompare(b[0])));
    const d = entries.length;
    const toRemove = Math.max(0, d - k);
    const legend: V2TraceFrame['legend'] = [
      { label: '贪心删光（低频）', tone: 'pink' },
      { label: '完整保留（高频）', tone: 'emerald' },
      { label: '统计频次', tone: 'sky' },
    ];

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}", k = ${k}`,
          caption: `传入字符串 $s = \\text{"${s}"}$ 与上限 $k = ${k}$，先统计各字符出现频次。`,
          vars: [
            { name: 's', value: `"${s}"`, changed: true, tone: 'sky' },
            { name: 'k', value: String(k), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '字符种类上限',
          equationTex: `|s| = ${s.length}, \\quad k = ${k}`,
          sequence: s.split('').map((ch, idx) => ({ value: ch, sub: `[${idx}]` })),
          cards: [{ label: '允许最多不同字符', value: String(k), tone: 'sky' }],
        },
        { legend, badges: [{ label: 'k', value: String(k), tone: 'sky' }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '频次统计',
          lineKey: 'count',
          inlay: `distinct = ${d}`,
          caption: `统计完成，共有 $d = ${d}$ 种不同字符：\`${entries.map(([c, f]) => `${c}:${f}`).join(' ')}\`。`,
          vars: [
            { name: 'distinct', value: String(d), changed: true, tone: 'sky' },
            { name: 'needRemove', value: `${toRemove} 种`, changed: true, tone: toRemove > 0 ? 'pink' : 'emerald' },
          ],
        },
        {
          equationLabel: '统计正频次',
          equationTex: `d = ${d}, \\quad \\max(0, d - k) = ${toRemove}`,
          sequence: entries.map(([ch, f]) => ({ value: String(f), sub: `'${ch}'`, tone: 'sky' })),
          cards: [
            { label: '不同字符数 d', value: String(d), tone: 'sky' },
            { label: '需删种类 d-k', value: String(toRemove), tone: toRemove > 0 ? 'pink' : 'emerald' },
          ],
        },
        { legend, badges: [{ label: 'd', value: String(d) }, { label: 'toRemove', value: String(toRemove), tone: toRemove > 0 ? 'pink' : 'emerald' }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'PHASE1',
          stageLabel: '频次升序',
          lineKey: 'sort',
          inlay: `sorted = [${entries.map(([, f]) => f).join(', ')}]`,
          caption: `按频次升序排列各字符；前 $${toRemove}$ 种标记为待删光，后 $${Math.min(d, k)}$ 种完整保留。`,
          vars: [{ name: 'sorted', value: `[${entries.map(([c, f]) => `${c}:${f}`).join(', ')}]`, changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '升序频次划分',
          equationTex: `f = [${entries.map(([, f]) => f).join(', ')}]`,
          sequence: entries.map(([ch, f], idx) => ({
            value: String(f),
            sub: `'${ch}'`,
            tone: idx < toRemove ? 'pink' : 'emerald',
            pointer: idx < toRemove ? '删' : '留',
          })),
          cards: [
            { label: '删光种类', value: toRemove ? entries.slice(0, toRemove).map(([c]) => `'${c}'`).join(', ') : '无', tone: toRemove ? 'pink' : 'emerald' },
            { label: '保留种类', value: entries.slice(toRemove).map(([c]) => `'${c}'`).join(', '), tone: 'emerald' },
          ],
        },
        { legend, badges: [{ label: 'toRemove', value: String(toRemove), tone: toRemove ? 'pink' : 'emerald' }] }
      )
    );

    let deletions = 0;
    for (let i = 0; i < toRemove; i++) {
      const [ch, f] = entries[i];
      deletions += f;
      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `删 '${ch}'`,
            lineKey: 'accum',
            inlay: `deletions += ${f} -> ${deletions}`,
            caption: `删光字符 $\\text{'${ch}'}$ 的全部 $${f}$ 次出现，累计删除数 $\\text{deletions} = ${deletions}$。`,
            vars: [
              { name: 'char', value: `'${ch}' (×${f})`, changed: true, tone: 'pink' },
              { name: 'deletions', value: String(deletions), changed: true, tone: 'pink' },
            ],
          },
          {
            equationLabel: `累加删除成本 '${ch}'`,
            equationTex: `\\text{deletions} \\leftarrow \\text{deletions} + ${f} = ${deletions}`,
            sequence: entries.map(([c, freq], idx) => ({
              value: String(freq),
              sub: `'${c}'`,
              tone: idx <= i ? 'pink' : idx < toRemove ? 'sky' : 'emerald',
              pointer: idx === i ? `+${f}` : undefined,
            })),
            cards: [
              { label: '本次删光', value: `'${ch}' × ${f}`, tone: 'pink' },
              { label: '累计删除', value: String(deletions), tone: 'pink' },
            ],
          },
          { legend, badges: [{ label: 'deletions', value: String(deletions), tone: 'pink' }] }
        )
      );
    }

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${deletions}`,
          caption: toRemove === 0
            ? `原串仅有 $d = ${d} \\le k = ${k}$ 种字符，无需删除，直接返回 $0$。`
            : `已删光频次最小的 $${toRemove}$ 种字符，最少需删除 $${deletions}$ 个字符。`,
          vars: [{ name: 'deletions', value: String(deletions), changed: true, tone: 'emerald' }],
          returnValue: String(deletions),
        },
        {
          equationLabel: '最少删除字符数',
          equationTex: `\\text{deletions} = ${deletions}`,
          sequence: entries.map(([c, freq], idx) => ({
            value: String(freq),
            sub: `'${c}'`,
            tone: idx < toRemove ? 'pink' : 'emerald',
          })),
          cards: [
            { label: '剩余种类', value: String(Math.min(d, k)), tone: 'emerald' },
            { label: '返回结果', value: String(deletions), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(deletions), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3551. 数位和排序需要的最小交换次数 (Minimum Swaps to Sort by Digit Sum)
// ---------------------------------------------------------------------------
function digitSum3551(x: number): number {
  let s = 0;
  let cur = x;
  while (cur > 0) {
    s += cur % 10;
    cur = Math.floor(cur / 10);
  }
  return s;
}

const spec3551: V2ProblemSpec = {
  id: 3551,
  archetype: '双关键字排序 + 置换环计数',
  triggerCue: '看到「互异数组按自定义规则排好序所需的最少任意交换次数」，优先想到**排序建立目标位置映射 + 分解置换环求 $n - c$**。',
  summary: '按双关键字 $(\\text{digitSum}(x), x)$ 排序确定每个元素的唯一目标下标 $\\pi(i)$，再遍历置换图统计不相交环数 $c$，最小交换次数恒为 $n - c$。',
  timeTex: 'O(n \\log n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '把任意交换当成状态图做最短路搜索为什么超时？',
      lead: '数组长度 $n \\le 10^5$，全排列状态数为 $n!$，直接搜索交换路径完全不可行；甚至连真实模拟选择排序也会达到 $O(n^2)$。',
      bullets: [
        '数组元素互不相同意味着每个元素的最终位置是唯一确定的，映射关系是一个严格的双射置换 $\\pi$。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '置换环分解：每个长度为 $k$ 的环恰好需要 $k - 1$ 次交换',
      lead: '一次交换最多让置换的环数加 $1$（拆开同一个环内的两点），而目标有序状态恰好有 $n$ 个长度为 $1$ 的自环。',
      bullets: [
        '对任意环每次把一个元素送到最终位置即可缩环 $1$ 格，因此 $n - c$ 既是下界又必然可达。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '按 $(\\text{digitSum}, \\text{val})$ 排下标建置换，线性数环返回 $n - c$',
      lead: '对下标 $0 \\dots n-1$ 按双关键字排序得 `order`，反写出目标映射 `target[order[p]] = p`，再用 `visited` 沿环游走数出总环数 `cycles`，直接返回 $n - \\text{cycles}$。',
      formula: '\\pi(\\text{order}[p]) = p, \\qquad \\text{minSwaps} = \\sum_{r=1}^{c} (k_r - 1) = n - c',
      formulaCaption: '无需真正修改原数组，省去值到当前下标的动态同步开销。',
      bullets: [
        '排序主导时间复杂度 $O(n \\log n)$，置换与访问标记空间 $O(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '数位和相同时必须按原值升序',
      detail: '次关键字漏写会导致如 `[18,43,34,16]` 中数位和同为 $7$ 的元素排错位，进而算错环数。',
    },
    {
      label: '自环也计入环数 $c$',
      detail: '已经处于最终位置的元素构成长度为 $1$ 的自环，$k - 1 = 0$ 次交换，循环中统一计数 `cycles++` 即可。',
    },
  ],
  statement: {
    description: [
      '给你一个由互不相同正整数组成的数组 $\\text{nums}$，需要按每个数的数位和升序排列（数位和相等时按数值升序）。',
      '返回将 $\\text{nums}$ 排成目标顺序所需的最小任意两位置交换次数。',
    ],
    examples: [
      { input: 'nums = [37,100]', output: '1', explanation: '数位和 $[10, 1]$，目标 `[100, 37]`，交换 $1$ 次。' },
      { input: 'nums = [22,14,33,7]', output: '0', explanation: '数位和 $[4,5,6,7]$ 已有序。' },
      { input: 'nums = [18,43,34,16]', output: '2', explanation: '目标 `[16,34,43,18]`，分解为两个 $2$-环，共 $4 - 2 = 2$ 次交换。' },
    ],
    constraints: ['$1 \\le |\\text{nums}| \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^9$', '元素互不相同'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '18, 43, 34, 16', maxLength: 56 },
  ],
  presets: [
    { id: 'ex1', label: '[37,100] -> 1', inputs: { nums: '37, 100' }, expectedReturn: '1' },
    { id: 'ex2', label: '[22,14,33,7] -> 0', inputs: { nums: '22, 14, 33, 7' }, expectedReturn: '0' },
    { id: 'ex3', label: '[18,43,34,16] -> 2', inputs: { nums: '18, 43, 34, 16' }, expectedReturn: '2' },
  ],
  invalidMessage: '请输入 1 到 8 个互不相同的正整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [8, 13, 18, 22],
      lineMap: { entry: 1, init: 3, sort: 8, mapPerm: 13, cycle: 18, ret: 22 },
      code: `func minSwaps(nums []int) int {
    n := len(nums)
    ds, order := make([]int, n), make([]int, n)
    for i, x := range nums {
        order[i] = i
        for ; x > 0; x /= 10 { ds[i] += x % 10 }
    }
    sort.Slice(order, func(a, b int) bool {
        if ds[order[a]] != ds[order[b]] { return ds[order[a]] < ds[order[b]] }
        return nums[order[a]] < nums[order[b]]
    })
    target := make([]int, n)
    for p, old := range order { target[old] = p }
    visited, cycles := make([]bool, n), 0
    for i := 0; i < n; i++ {
        if visited[i] { continue }
        cycles++
        for j := i; !visited[j]; j = target[j] {
            visited[j] = true
        }
    }
    return n - cycles
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 7, 11, 14],
      lineMap: { entry: 2, init: 3, sort: 4, mapPerm: 6, cycle: 11, ret: 14 },
      code: `class Solution:
    def minSwaps(self, nums: List[int]) -> int:
        n = len(nums)
        order = sorted(range(n), key=lambda i: (sum(map(int, str(nums[i]))), nums[i]))
        target = [0] * n
        for p, old in enumerate(order): target[old] = p
        visited, cycles = [False] * n, 0
        for i in range(n):
            if visited[i]: continue
            cycles += 1
            j = i
            while not visited[j]:
                visited[j] = True; j = target[j]
        return n - cycles`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [9, 13, 18, 20],
      lineMap: { entry: 3, init: 4, sort: 9, mapPerm: 13, cycle: 18, ret: 20 },
      code: `class Solution {
public:
    int minSwaps(vector<int>& nums) {
        int n = nums.size(); vector<int> ds(n), order(n);
        for (int i = 0; i < n; ++i) {
            order[i] = i;
            for (int x = nums[i]; x > 0; x /= 10) ds[i] += x % 10;
        }
        sort(order.begin(), order.end(), [&](int a, int b) {
            return ds[a] != ds[b] ? ds[a] < ds[b] : nums[a] < nums[b];
        });
        vector<int> target(n);
        for (int p = 0; p < n; ++p) target[order[p]] = p;
        vector<char> visited(n, 0); int cycles = 0;
        for (int i = 0; i < n; ++i) {
            if (visited[i]) continue;
            ++cycles;
            for (int j = i; !visited[j]; j = target[j]) visited[j] = 1;
        }
        return n - cycles;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [8, 10, 15, 17],
      lineMap: { entry: 2, init: 3, sort: 8, mapPerm: 10, cycle: 15, ret: 17 },
      code: `class Solution {
    public int minSwaps(int[] nums) {
        int n = nums.length; int[] ds = new int[n]; Integer[] order = new Integer[n];
        for (int i = 0; i < n; i++) {
            order[i] = i;
            for (int x = nums[i]; x > 0; x /= 10) ds[i] += x % 10;
        }
        Arrays.sort(order, (a, b) -> ds[a] != ds[b] ? ds[a] - ds[b] : nums[a] - nums[b]);
        int[] target = new int[n];
        for (int p = 0; p < n; p++) target[order[p]] = p;
        boolean[] visited = new boolean[n]; int cycles = 0;
        for (int i = 0; i < n; i++) {
            if (visited[i]) continue;
            cycles++;
            for (int j = i; !visited[j]; j = target[j]) visited[j] = true;
        }
        return n - cycles;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums ?? '', { minLen: 1, maxLen: 8, minVal: 1, maxVal: 1_000_000_000, unique: true });
    if (!nums) return [];

    const n = nums.length;
    const ds = nums.map(digitSum3551);
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => (ds[a] !== ds[b] ? ds[a] - ds[b] : nums[a] - nums[b]));
    const target = new Array<number>(n).fill(0);
    for (let p = 0; p < n; p++) target[order[p]] = p;

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前遍历置换环', tone: 'sky' },
      { label: '已完成置换环', tone: 'emerald' },
    ];

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `nums = ${fmtIntArr(nums)}`,
          caption: `传入互异数组 $${fmtIntArr(nums)}$，先计算各数位和并按 $(\\text{ds}, \\text{val})$ 排定目标位置。`,
          vars: [{ name: 'nums', value: fmtIntArr(nums), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '计算双关键字 (数位和, 值)',
          equationTex: `\\text{ds} = ${fmtIntArr(ds)}`,
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `ds=${ds[idx]}` })),
          cards: [{ label: '元素个数 n', value: String(n) }],
        },
        { legend, badges: [{ label: 'n', value: String(n) }] }
      )
    );

    const sortedVals = order.map((old) => nums[old]);
    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '双键排序',
          lineKey: 'sort',
          inlay: `sorted = ${fmtIntArr(sortedVals)}`,
          caption: `按 $(\\text{数位和}, \\text{值})$ 升序排得目标序列 $${fmtIntArr(sortedVals)}$，原下标顺序 $\\text{order} = ${fmtIntArr(order)}$。`,
          vars: [
            { name: 'sorted', value: fmtIntArr(sortedVals), changed: true, tone: 'sky' },
            { name: 'order', value: fmtIntArr(order), changed: true },
          ],
        },
        {
          equationLabel: '双关键字排序结果',
          equationTex: `\\text{sorted} = ${fmtIntArr(sortedVals)}`,
          sequence: sortedVals.map((v, p) => ({
            value: String(v),
            sub: `ds=${ds[order[p]]} ←[${order[p]}]`,
            tone: 'sky' as const,
          })),
          cards: [{ label: '目标顺序', value: fmtIntArr(sortedVals), tone: 'sky' }],
        },
        { legend, badges: [{ label: 'n', value: String(n) }] }
      )
    );

    const permText = target.map((to, from) => `${from}→${to}`).join(', ');
    frames.push(
      mathFrame(
        {
          stage: 'PHASE1',
          stageLabel: '建置换映射',
          lineKey: 'mapPerm',
          inlay: `π: ${permText}`,
          caption: `反转 $\\text{order}$ 得置换映射 $\\pi[i] = \\text{target}[i]$（原位置 $i$ 应去往最终位置 $\\pi(i)$）。`,
          vars: [{ name: 'target', value: fmtIntArr(target), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '原位置 → 目标位置映射',
          equationTex: `\\pi: ${target.map((to, from) => `${from} \\to ${to}`).join(',\\; ')}`,
          sequence: nums.map((v, idx) => ({
            value: String(v),
            sub: `[${idx}]→[${target[idx]}]`,
            tone: target[idx] === idx ? 'emerald' : 'sky',
          })),
          cards: [{ label: '置换表 target', value: permText, tone: 'sky' }],
        },
        { legend, badges: [{ label: 'n', value: String(n) }] }
      )
    );

    const visited = new Array<boolean>(n).fill(false);
    let cycles = 0;
    const cycleLogs: string[] = [];

    for (let i = 0; i < n; i++) {
      if (visited[i]) continue;
      cycles++;
      const nodes: number[] = [];
      let j = i;
      while (!visited[j]) {
        visited[j] = true;
        nodes.push(j);
        j = target[j];
      }
      const cycStr = `(${nodes.join('→')})`;
      cycleLogs.push(cycStr);
      const nodeSet = new Set(nodes);

      frames.push(
        mathFrame(
          {
            stage: 'PHASE2',
            stageLabel: `第 ${cycles} 个环`,
            lineKey: 'cycle',
            inlay: `cycle #${cycles}: ${cycStr} (需 ${nodes.length - 1} 次交换)`,
            caption: `从下标 $${i}$ 沿 $\\pi$ 游走发现第 $${cycles}$ 个置换环 $${cycStr}$（长度 $${nodes.length}$，需 $${nodes.length - 1}$ 次交换）。`,
            vars: [
              { name: 'cycle', value: cycStr, changed: true, tone: 'sky' },
              { name: 'cycles', value: String(cycles), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: `置换环 #${cycles}（长度 ${nodes.length}）`,
            equationTex: `${nodes.join(' \\to ')} \\to ${nodes[0]} \\quad (\\text{交换数 } ${nodes.length - 1})`,
            sequence: nums.map((v, idx) => ({
              value: String(v),
              sub: `[${idx}]→[${target[idx]}]`,
              tone: nodeSet.has(idx) ? 'sky' : visited[idx] ? 'emerald' : 'neutral',
              pointer: nodeSet.has(idx) ? `C${cycles}` : undefined,
            })),
            cards: [
              { label: '当前环', value: cycStr, sub: `环长 ${nodes.length}，贡献 ${nodes.length - 1} 次交换`, tone: 'sky' },
              { label: '已数环数 c', value: String(cycles), tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'cycles', value: String(cycles), tone: 'emerald' }] }
        )
      );
    }

    const ans = n - cycles;
    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${n} - ${cycles} = ${ans}`,
          caption: `共分解出 $c = ${cycles}$ 个不相交置换环（${cycleLogs.join(' ')}），最小交换次数为 $n - c = ${n} - ${cycles} = ${ans}$。`,
          vars: [
            { name: 'cycles', value: String(cycles), tone: 'emerald' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          returnValue: String(ans),
        },
        {
          equationLabel: '置换环公式收尾',
          equationTex: `\\text{minSwaps} = n - c = ${n} - ${cycles} = ${ans}`,
          sequence: sortedVals.map((v, p) => ({ value: String(v), sub: `[${p}]`, tone: 'emerald' })),
          cards: [
            { label: '环分解', value: cycleLogs.join(' '), sub: `共 ${cycles} 个环` },
            { label: '最小交换次数', value: String(ans), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

export const part3Specs: Record<number, V2ProblemSpec> = {
  2996: spec2996,
  3471: spec3471,
  3483: spec3483,
  3545: spec3545,
  3551: spec3551,
};
