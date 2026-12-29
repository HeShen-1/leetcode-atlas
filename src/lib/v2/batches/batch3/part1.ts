import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { LinearChipItem } from '../../../../components/flagships/engines/MathStateStage';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import { formatArray, makeLinearFrame, parseIntArray, parseSingleInt } from './helpers.ts';

// ---------------------------------------------------------------------------
// #27 移除元素
// ---------------------------------------------------------------------------
const CODE_27: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 5, 9],
    lineMap: {
      entry: 1,
      init: 2,
      loop: 3,
      check: 4,
      write: 5,
      incSlow: 6,
      return: 9,
    },
    code: `func removeElement(nums []int, val int) int {
    slow := 0
    for fast := 0; fast < len(nums); fast++ {
        if nums[fast] != val {
            nums[slow] = nums[fast]
            slow++
        }
    }
    return slow
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 6, 8],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      check: 5,
      write: 6,
      incSlow: 7,
      return: 8,
    },
    code: `class Solution:
    def removeElement(self, nums: List[int], val: int) -> int:
        slow = 0
        for fast in range(len(nums)):
            if nums[fast] != val:
                nums[slow] = nums[fast]
                slow += 1
        return slow`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 7, 11],
    lineMap: {
      entry: 3,
      init: 4,
      loop: 5,
      check: 6,
      write: 7,
      incSlow: 8,
      return: 11,
    },
    code: `class Solution {
public:
    int removeElement(vector<int>& nums, int val) {
        int slow = 0;
        for (int fast = 0; fast < (int)nums.size(); ++fast) {
            if (nums[fast] != val) {
                nums[slow] = nums[fast];
                ++slow;
            }
        }
        return slow;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 6, 10],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      check: 5,
      write: 6,
      incSlow: 7,
      return: 10,
    },
    code: `class Solution {
    public int removeElement(int[] nums, int val) {
        int slow = 0;
        for (int fast = 0; fast < nums.length; fast++) {
            if (nums[fast] != val) {
                nums[slow] = nums[fast];
                slow++;
            }
        }
        return slow;
    }
}`,
  },
];

const SPEC_27: V2ProblemSpec = {
  id: 27,
  archetype: '快慢双指针原地压缩',
  triggerCue: '看到「原地移除数组中等于 $\\text{val}$ 的元素并返回新长度 $k$」，优先想到**快慢双指针读写分工**：`fast` 扫描筛选，`slow` 紧凑写入有效前缀 $[0, \\text{slow})$。',
  summary: '维护循环不变量「$[0, \\text{slow})$ 恰好保存已扫描区间 $[0, \\text{fast})$ 中所有不等于 $\\text{val}$ 的元素」，遇有效元素即覆盖写入并推进写指针。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每次删除就把后缀整体前移为什么低效？',
      lead: '连续内存无法凭空抠掉中间格子，每逢 $\\text{nums}[i] = \\text{val}$ 就将后面元素左移一格，最坏情况下需搬运 $\\frac{n(n-1)}{2}$ 次，时间复杂度退化为 $O(n^2)$。',
      bullets: [
        '同一保留元素后面每多一个 $\\text{val}$，就要被重复向左挪动一次。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '原地移除的本质是将保留元素一次性压缩到前缀',
      lead: '评测机只检查前 $k$ 个位置的内容，前缀之后的残留值无关紧要。只要记录下一个可写空位 $\\text{slow}$，每个保留元素从读位置 $\\text{fast}$ 搬到 $\\text{slow}$ 至多只需写入一次。',
      bullets: [
        '当 $\\text{slow} < \\text{fast}$ 时，$\\text{nums}[\\text{slow}]$ 要么本身是待删的 $\\text{val}$，要么早已被复制到更靠前的位置，直接覆盖绝不丢数据。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '快读慢写循环不变量：$[0, \\text{slow})$ 恒为已确认保留区',
      lead: '读指针 $\\text{fast}$ 从 $0$ 扫到 $n-1$：若 $\\text{nums}[\\text{fast}] \\ne \\text{val}$，先执行 $\\text{nums}[\\text{slow}] = \\text{nums}[\\text{fast}]$ 再令 $\\text{slow}$ 加 $1$；相等则跳过。循环结束返回 $\\text{slow}$。',
      formula: '\\text{nums}[\\text{fast}] \\neq \\text{val} \\implies \\text{nums}[\\text{slow}] \\leftarrow \\text{nums}[\\text{fast}],\\; \\text{slow} \\leftarrow \\text{slow} + 1',
      formulaCaption: '循环终止时 $[0, \\text{slow})$ 恰好包含全部保留元素且维持原相对顺序。',
      bullets: [
        '每个元素只读一次、至多写一次，时间 $O(n)$，原地额外空间 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须先写入再递增 $\\text{slow}$',
      detail: '$\\text{slow}$ 指向保留区右侧第一个空位；若先 `slow++` 再写入，会在下标 $0$ 留下未确认脏数据且返回长度多 $1$。',
    },
    {
      label: '空数组与全等于 $\\text{val}$',
      detail: '输入为空或全部元素都等于 $\\text{val}$ 时，写入分支一次也不执行，返回 $\\text{slow} = 0$，无需额外特判。',
    },
    {
      label: '无需截断物理数组',
      detail: '函数只需修改前 $k$ 个元素并返回 $k$，保留区之外的后缀残留值不参与评测。',
    },
  ],
  statement: {
    description: [
      '给你一个数组 $\\text{nums}$ 和一个值 $\\text{val}$，你需要**原地**移除所有数值等于 $\\text{val}$ 的元素，然后返回 $\\text{nums}$ 中与 $\\text{val}$ 不同的元素的数量 $k$。',
      '要求修改 $\\text{nums}$ 使前 $k$ 个元素包含所有不等于 $\\text{val}$ 的元素，其余元素不重要。',
    ],
    examples: [
      { input: 'nums = [3, 2, 2, 3], val = 3', output: '2 (前缀 [2, 2])', explanation: '移除两个 $3$ 后，前 $2$ 个元素均为 $2$，返回 $k = 2$。' },
      { input: 'nums = [0, 1, 2, 2, 3, 0, 4, 2], val = 2', output: '5 (前缀 [0, 1, 3, 0, 4])', explanation: '移除三个 $2$ 后，保留 $5$ 个元素压缩至前缀。' },
    ],
    constraints: ['$0 \\le \\text{nums.length} \\le 100$', '$0 \\le \\text{nums}[i] \\le 50$', '$0 \\le \\text{val} \\le 100$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '3, 2, 2, 3', maxLength: 50 },
    { key: 'val', label: 'val =', widthClass: 'w-16', placeholder: '3', maxLength: 6 },
  ],
  presets: [
    { id: 'ex1', label: '[3,2,2,3], 3', inputs: { nums: '3, 2, 2, 3', val: '3' }, expectedReturn: '2' },
    { id: 'ex2', label: '[0,1,2,2,3,0,4,2], 2', inputs: { nums: '0, 1, 2, 2, 3, 0, 4, 2', val: '2' }, expectedReturn: '5' },
    { id: 'edge', label: '[3,3,3], 3', inputs: { nums: '3, 3, 3', val: '3' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1~12 个整数（逗号分隔）以及待移除目标值 val。',
  codeSpecs: CODE_27,
  generateTrace(inputs) {
    const parsedNums = parseIntArray(inputs.nums ?? '', { minLen: 1, maxLen: 12, minVal: 0, maxVal: 100 });
    const val = parseSingleInt(inputs.val ?? '', { min: 0, max: 100 });
    if (!parsedNums || val === null) return [];

    const nums = [...parsedNums];
    const n = nums.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '已保留 [0, slow)', tone: 'emerald' },
      { label: '当前读位 fast', tone: 'sky' },
      { label: '跳过等于 val', tone: 'pink' },
    ];

    const buildSeq = (slow: number, fast: number, skipFast = false, done = false): LinearChipItem[] =>
      nums.map((v, idx) => {
        let tone: LinearChipItem['tone'] = 'neutral';
        if (idx < slow) tone = 'emerald';
        if (!done && idx === fast) tone = skipFast ? 'pink' : 'sky';
        let pointer: string | undefined;
        if (!done) {
          if (idx === slow && idx === fast) pointer = 's,f';
          else if (idx === slow) pointer = 'slow';
          else if (idx === fast) pointer = 'fast';
        }
        return { value: String(v), sub: `[${idx}]`, tone, pointer };
      });

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}, val = ${val}`,
          caption: `传入数组 $${formatArray(nums)}$ 与目标值 $\\text{val} = ${val}$，准备快慢双指针原地压缩。`,
          vars: [
            { name: 'n', value: String(n) },
            { name: 'val', value: String(val), changed: true, tone: 'pink' },
          ],
        },
        {
          equationLabel: '不变量',
          equationTex: '[0, slow) \\text{ 仅含 } \\ne val',
          sequence: buildSeq(0, -1),
          cards: [
            { label: '目标 val', value: String(val), tone: 'pink' },
            { label: '数组长度 n', value: String(n) },
          ],
        },
        { legend, badges: [{ label: 'val', value: String(val), tone: 'pink' }] }
      )
    );

    let slow = 0;
    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'slow = 0',
          caption: '初始化写指针 $\\text{slow} = 0$，此时已确认保留前缀 $[0, 0)$ 为空。',
          vars: [
            { name: 'slow', value: '0', changed: true, tone: 'emerald' },
            { name: 'val', value: String(val) },
          ],
        },
        {
          equationLabel: '初始化',
          equationTex: 'slow = 0,\\quad fast = 0',
          sequence: buildSeq(0, 0),
          cards: [
            { label: 'slow (写位)', value: '0', tone: 'emerald' },
            { label: '保留前缀', value: '[]' },
          ],
        },
        { legend, badges: [{ label: 'slow', value: '0', tone: 'emerald' }] }
      )
    );

    for (let fast = 0; fast < n; fast++) {
      const cur = nums[fast];
      if (cur !== val) {
        nums[slow] = cur;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `保留 [${fast}]`,
              lineKey: 'write',
              inlay: `nums[${slow}] = ${cur}`,
              caption: `$\\text{nums}[${fast}] = ${cur} \\ne ${val}$，保留该元素并覆盖写入空位 $\\text{nums}[${slow}]$。`,
              vars: [
                { name: 'fast', value: String(fast), tone: 'sky' },
                { name: 'nums[fast]', value: String(cur), tone: 'sky' },
                { name: 'slow', value: String(slow), tone: 'emerald' },
              ],
            },
            {
              equationLabel: '覆盖写入',
              equationTex: `nums[${slow}] \\leftarrow nums[${fast}] = ${cur}`,
              sequence: buildSeq(slow, fast, false),
              cards: [
                { label: 'fast', value: String(fast), sub: `值 ${cur}`, tone: 'sky' },
                { label: 'slow', value: String(slow), sub: '刚写入', tone: 'emerald' },
                { label: '保留区', value: formatArray(nums.slice(0, slow + 1)), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'slow', value: String(slow), tone: 'emerald' }, { label: 'fast', value: String(fast), tone: 'sky' }] }
          )
        );

        slow++;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: '推进 slow',
              lineKey: 'incSlow',
              inlay: `slow = ${slow}`,
              caption: `推进写指针 $\\text{slow} = ${slow}$，保留区扩张为 $[0, ${slow})$，内容为 $${formatArray(nums.slice(0, slow))}$。`,
              vars: [
                { name: 'fast', value: String(fast) },
                { name: 'slow', value: String(slow), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: '扩张保留区',
              equationTex: `slow \\leftarrow ${slow},\\quad k = ${slow}`,
              sequence: buildSeq(slow, fast, false),
              cards: [
                { label: 'slow', value: String(slow), tone: 'emerald' },
                { label: '保留区', value: formatArray(nums.slice(0, slow)), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'slow', value: String(slow), tone: 'emerald' }, { label: 'fast', value: String(fast), tone: 'sky' }] }
          )
        );
      } else {
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `跳过 [${fast}]`,
              lineKey: 'check',
              inlay: `nums[${fast}] == ${val} 跳过`,
              caption: `$\\text{nums}[${fast}] = ${cur}$ 等于目标值 $${val}$，写指针 $\\text{slow} = ${slow}$ 原地不动，直接跳过。`,
              vars: [
                { name: 'fast', value: String(fast), changed: true, tone: 'pink' },
                { name: 'nums[fast]', value: String(cur), tone: 'pink' },
                { name: 'slow', value: String(slow) },
              ],
            },
            {
              equationLabel: '命中删除',
              equationTex: `nums[${fast}] = ${val} \\implies slow \\text{ 不动}`,
              sequence: buildSeq(slow, fast, true),
              cards: [
                { label: 'fast', value: String(fast), sub: `等于 ${val}`, tone: 'pink' },
                { label: 'slow', value: String(slow), tone: 'emerald' },
                { label: '保留区', value: formatArray(nums.slice(0, slow)) },
              ],
            },
            { legend, badges: [{ label: 'slow', value: String(slow), tone: 'emerald' }, { label: 'fast', value: String(fast), tone: 'pink' }] }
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
          inlay: `return ${slow}`,
          caption: `扫描完毕，前 $${slow}$ 个元素 $${formatArray(nums.slice(0, slow))}$ 为全部保留结果，返回 $k = ${slow}$。`,
          vars: [
            { name: 'slow (k)', value: String(slow), changed: true, tone: 'emerald' },
            { name: 'prefix', value: formatArray(nums.slice(0, slow)), tone: 'emerald' },
          ],
          returnValue: String(slow),
        },
        {
          equationLabel: '最终结果',
          equationTex: `k = ${slow},\\quad nums[0..${slow}) = ${formatArray(nums.slice(0, slow))}`,
          sequence: buildSeq(slow, n, false, true),
          cards: [
            { label: '返回长度 k', value: String(slow), tone: 'emerald' },
            { label: '有效前缀', value: formatArray(nums.slice(0, slow)), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'k', value: String(slow), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #453 最小操作次数使数组元素相等
// ---------------------------------------------------------------------------
const CODE_453: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 8, 10],
    lineMap: {
      entry: 1,
      init: 2,
      loop: 4,
      updateMin: 6,
      addSum: 8,
      return: 10,
    },
    code: `func minMoves(nums []int) int {
    mn := nums[0]
    total := 0
    for _, x := range nums {
        if x < mn {
            mn = x
        }
        total += x
    }
    return total - len(nums)*mn
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 7, 8],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      updateMin: 6,
      addSum: 7,
      return: 8,
    },
    code: `class Solution:
    def minMoves(self, nums: List[int]) -> int:
        mn, total = nums[0], 0
        for x in nums:
            if x < mn:
                mn = x
            total += x
        return total - len(nums) * mn`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 7, 9],
    lineMap: {
      entry: 3,
      init: 4,
      loop: 5,
      updateMin: 6,
      addSum: 7,
      return: 9,
    },
    code: `class Solution {
public:
    int minMoves(vector<int>& nums) {
        long long mn = nums[0], total = 0;
        for (int x : nums) {
            if (x < mn) mn = x;
            total += x;
        }
        return (int)(total - (long long)nums.size() * mn);
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 6, 8],
    lineMap: {
      entry: 2,
      init: 3,
      loop: 4,
      updateMin: 5,
      addSum: 6,
      return: 8,
    },
    code: `class Solution {
    public int minMoves(int[] nums) {
        long mn = nums[0], total = 0;
        for (int x : nums) {
            if (x < mn) mn = x;
            total += x;
        }
        return (int)(total - (long)nums.length * mn);
    }
}`,
  },
];

const SPEC_453: V2ProblemSpec = {
  id: 453,
  archetype: '逆向等价变换',
  triggerCue: '看到「每次给 $n-1$ 个元素各加 $1$，求使全部元素相等的最少操作次数」，优先想到**相对高度等价变换**：给 $n-1$ 个加 $1$ 等价于给剩下 $1$ 个减 $1$，答案即所有元素高出最小值之差的总和。',
  summary: '相对差值在全体同加 $1$ 下不变，因此每次操作等价于将某个元素减 $1$；最优共同目标必为初始最小值 $\\min$，一次遍历求总和与最小值即可算出 $\\sum \\text{nums}[i] - n \\cdot \\min$。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '逐轮选 $n-1$ 个元素加 $1$ 模拟为什么不可行？',
      lead: '数组长度 $n \\le 10^5$、元素差值可达 $2 \\times 10^9$，总操作数可达 $10^{14}$ 级别，逐轮找最大值给其余加 $1$ 必然严重超时。',
      bullets: [
        '正向选择哪 $n-1$ 个元素同时变动，状态分支过多，抓不住守恒量。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '全体加 $1$ 不改变相等性：把「$n-1$ 个 $+1$」反转为「$1$ 个 $-1$」',
      lead: '把一次操作拆成「全体 $n$ 个元素都 $+1$」再「选 $1$ 个元素 $-1$」。第一步不改变任何元素之间的相对差值，所以操作严格等价于每次将单个元素减 $1$。',
      bullets: [
        '只能减不能加时，所有元素最终共同值 $t$ 必须满足 $t \\le \\min(\\text{nums})$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '全部削平到 $\\min$ 步数最少，一趟求和即得闭式解',
      lead: '共同值 $t$ 越大总步数 $\\sum(\\text{nums}[i] - t)$ 越小，故唯一最优目标是 $t = \\min(\\text{nums})$。一趟遍历同时维护最小值 `mn` 与总和 `total`，直接返回 `total - n * mn`。',
      formula: '\\text{ans} = \\sum_{i=0}^{n-1} \\bigl(\\text{nums}[i] - \\min(\\text{nums})\\bigr) = \\text{total} - n \\cdot \\min(\\text{nums})',
      formulaCaption: '每个元素超出最小值的高度恰好等于它需要被单独减 $1$ 的次数。',
      bullets: [
        '单趟扫描时间 $O(n)$，仅维护两个标量，额外空间 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '中间总和溢出 $32$ 位整型',
      detail: '题目仅保证最终答案在 $32$ 位内，但 $\\sum \\text{nums}[i]$ 可达 $10^{14}$，Java/C++ 必须用 $64$ 位整型累加并在最后强转。',
    },
    {
      label: '不要把目标错想成最大值',
      detail: '等价操作是单点减 $1$ 而非加 $1$，目标钉死在最小值 $\\min$；负数元素不影响公式成立。',
    },
    {
      label: '单元素与全相等数组',
      detail: '当 $n = 1$ 或所有元素相等时，$\\text{total} = n \\cdot \\text{mn}$，公式自然给出 $0$。',
    },
  ],
  statement: {
    description: [
      '给你一个长度为 $n$ 的整数数组 $\\text{nums}$，每次操作将会使 $n - 1$ 个元素增加 $1$。',
      '返回让数组所有元素相等所需的最小操作次数。',
    ],
    examples: [
      { input: 'nums = [1, 2, 3]', output: '3', explanation: '等价于将 $2$ 减 $1$ 次、将 $3$ 减 $2$ 次至最小值 $1$，共 $0 + 1 + 2 = 3$ 次。' },
      { input: 'nums = [1, 1, 1]', output: '0', explanation: '所有元素本已相等，无需操作。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$-10^9 \\le \\text{nums}[i] \\le 10^9$', '答案保证符合 $32$ 位整数范围'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '1, 2, 3', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,3]', inputs: { nums: '1, 2, 3' }, expectedReturn: '3' },
    { id: 'ex2', label: '[1,1,1]', inputs: { nums: '1, 1, 1' }, expectedReturn: '0' },
    { id: 'neg', label: '[-2,0,3,1]', inputs: { nums: '-2, 0, 3, 1' }, expectedReturn: '10' },
  ],
  invalidMessage: '请输入 1~12 个整数（逗号分隔）。',
  codeSpecs: CODE_453,
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums ?? '', { minLen: 1, maxLen: 12, minVal: -10000, maxVal: 10000 });
    if (!nums) return [];

    const n = nums.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前最小值 mn', tone: 'emerald' },
      { label: '当前扫描元素', tone: 'sky' },
    ];

    let mn = nums[0];
    let minIdx = 0;
    let total = 0;

    const buildSeq = (curIdx: number, showDelta = false): LinearChipItem[] =>
      nums.map((v, idx) => {
        const isMin = idx === minIdx;
        const isCur = idx === curIdx;
        const tone: LinearChipItem['tone'] = isCur ? 'sky' : isMin ? 'emerald' : 'neutral';
        return {
          value: String(v),
          sub: showDelta ? `-${v - mn}` : `[${idx}]`,
          tone,
          pointer: isCur ? 'i' : isMin && curIdx >= 0 ? 'min' : undefined,
        };
      });

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 $${formatArray(nums)}$，等价转化为单点减 $1$ 削平至最小值。`,
          vars: [{ name: 'n', value: String(n) }],
        },
        {
          equationLabel: '等价转化',
          equationTex: 'n-1 \\text{ 个 } +1 \\iff 1 \\text{ 个 } -1',
          sequence: buildSeq(-1),
          cards: [{ label: '数组长度 n', value: String(n) }],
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
          inlay: `mn = ${mn}, total = 0`,
          caption: `初始化最小值 $\\text{mn} = \\text{nums}[0] = ${mn}$，总和 $\\text{total} = 0$。`,
          vars: [
            { name: 'mn', value: String(mn), changed: true, tone: 'emerald' },
            { name: 'total', value: '0', changed: true },
          ],
        },
        {
          equationLabel: '初始化',
          equationTex: `mn = ${mn},\\quad total = 0`,
          sequence: buildSeq(-1),
          cards: [
            { label: 'mn', value: String(mn), tone: 'emerald' },
            { label: 'total', value: '0' },
          ],
        },
        { legend, badges: [{ label: 'mn', value: String(mn), tone: 'emerald' }, { label: 'total', value: '0' }] }
      )
    );

    for (let i = 0; i < n; i++) {
      const x = nums[i];
      if (x < mn) {
        mn = x;
        minIdx = i;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `新最小 [${i}]`,
              lineKey: 'updateMin',
              inlay: `mn = ${mn}`,
              caption: `扫描 $i = ${i}$，$x = ${x}$ 小于旧最小值，更新基准 $\\text{mn} = ${mn}$。`,
              vars: [
                { name: 'i', value: String(i), tone: 'sky' },
                { name: 'x', value: String(x), tone: 'sky' },
                { name: 'mn', value: String(mn), changed: true, tone: 'emerald' },
                { name: 'total', value: String(total) },
              ],
            },
            {
              equationLabel: '刷新基准',
              equationTex: `mn \\leftarrow \\min(mn, ${x}) = ${mn}`,
              sequence: buildSeq(i),
              cards: [
                { label: '当前 x', value: String(x), tone: 'sky' },
                { label: 'mn', value: String(mn), tone: 'emerald' },
                { label: 'total', value: String(total) },
              ],
            },
            { legend, badges: [{ label: 'mn', value: String(mn), tone: 'emerald' }, { label: 'total', value: String(total) }] }
          )
        );
      }
      total += x;
      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `累加 [${i}]`,
            lineKey: 'addSum',
            inlay: `total = ${total}`,
            caption: `将 $\\text{nums}[${i}] = ${x}$ 并入总和，$\\text{total} = ${total}$，当前最小值 $\\text{mn} = ${mn}$。`,
            vars: [
              { name: 'i', value: String(i) },
              { name: 'x', value: String(x), tone: 'sky' },
              { name: 'mn', value: String(mn), tone: 'emerald' },
              { name: 'total', value: String(total), changed: true, tone: 'sky' },
            ],
          },
          {
            equationLabel: '滚动求和',
            equationTex: `total \\leftarrow ${total - x} + (${x}) = ${total}`,
            sequence: buildSeq(i),
            cards: [
              { label: '当前 x', value: String(x), tone: 'sky' },
              { label: 'mn', value: String(mn), tone: 'emerald' },
              { label: 'total', value: String(total), tone: 'sky' },
            ],
          },
          { legend, badges: [{ label: 'mn', value: String(mn), tone: 'emerald' }, { label: 'total', value: String(total), tone: 'sky' }] }
        )
      );
    }

    const ans = total - n * mn;
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `所有元素削平至基准 $${mn}$ 共需 $${total} - ${n} \\times (${mn}) = ${ans}$ 次操作。`,
          vars: [
            { name: 'total', value: String(total) },
            { name: 'mn', value: String(mn), tone: 'emerald' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          returnValue: String(ans),
        },
        {
          equationLabel: '闭式结果',
          equationTex: `ans = ${total} - ${n} \\times (${mn}) = ${ans}`,
          sequence: buildSeq(-1, true),
          cards: [
            { label: 'total', value: String(total) },
            { label: 'n · mn', value: String(n * mn), tone: 'emerald' },
            { label: '最小操作数', value: String(ans), tone: 'emerald' },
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
// #462 最小操作次数使数组元素相等 II
// ---------------------------------------------------------------------------
const CODE_462: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [2, 3, 10, 12],
    lineMap: {
      entry: 1,
      sort: 2,
      median: 3,
      loop: 5,
      addDiff: 10,
      return: 12,
    },
    code: `func minMoves2(nums []int) int {
    sort.Ints(nums)
    med := nums[len(nums)/2]
    ans := 0
    for _, x := range nums {
        d := x - med
        if d < 0 {
            d = -d
        }
        ans += d
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 4, 7, 8],
    lineMap: {
      entry: 2,
      sort: 3,
      median: 4,
      loop: 6,
      addDiff: 7,
      return: 8,
    },
    code: `class Solution:
    def minMoves2(self, nums: List[int]) -> int:
        nums.sort()
        med = nums[len(nums) // 2]
        ans = 0
        for x in nums:
            ans += abs(x - med)
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 5, 8, 10],
    lineMap: {
      entry: 3,
      sort: 4,
      median: 5,
      loop: 7,
      addDiff: 8,
      return: 10,
    },
    code: `class Solution {
public:
    int minMoves2(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        long long med = nums[nums.size() / 2];
        long long ans = 0;
        for (int x : nums) {
            ans += llabs(x - med);
        }
        return (int)ans;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 4, 7, 9],
    lineMap: {
      entry: 2,
      sort: 3,
      median: 4,
      loop: 6,
      addDiff: 7,
      return: 9,
    },
    code: `class Solution {
    public int minMoves2(int[] nums) {
        Arrays.sort(nums);
        long med = nums[nums.length / 2];
        long ans = 0;
        for (int x : nums) {
            ans += Math.abs(x - med);
        }
        return (int)ans;
    }
}`,
  },
];

const SPEC_462: V2ProblemSpec = {
  id: 462,
  archetype: '中位数绝对偏差最小化',
  triggerCue: '看到「每次可使单个元素 $+1$ 或 $-1$，求所有元素相等的最少操作数」，优先想到**排序取中位数**：$L_1$ 绝对距离之和在中位数处取得全局最小值。',
  summary: '排序后任取一对首尾元素 $(a_i, a_{n-1-i})$，目标值落入该区间内时代价恒达下界 $a_{n-1-i}-a_i$；所有嵌套区间的交点恰好是中位数 $a_{\\lfloor n/2 \\rfloor}$。',
  timeTex: 'O(n \\log n)',
  spaceTex: 'O(\\log n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举共同目标值 $t$ 为什么既慢又容易误用平均数？',
      lead: '值域跨度高达 $2 \\times 10^9$，穷举候选目标 $t$ 必然超时；而直觉取平均数在存在离群大值时会被拉偏，反而增加总步数。',
      bullets: [
        '例如 $[1, 1, 10]$ 取均值 $4$ 需要 $12$ 步，取中位数 $1$ 只需 $9$ 步。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '首尾配对嵌套区间：只要 $t$ 在区间内，该对代价取到下界',
      lead: '将数组排序为 $a_0 \\le a_1 \\le \\dots \\le a_{n-1}$。对任意对称配对 $(a_i, a_{n-1-i})$，只要 $t \\in [a_i, a_{n-1-i}]$，距离和恒为 $a_{n-1-i} - a_i$；一旦越出区间就会多走冤枉路。',
      bullets: [
        '这些区间层层嵌套，最内层交集正是中位数位置，可同时让每一对都取到理论下界。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '排序锁中位数 $\\text{med} = a_{\\lfloor n/2 \\rfloor}$，累加 $|x - \\text{med}|$',
      lead: '奇数长度唯一锁定中间元素，偶数长度中间两数闭区间内任意值代价完全相同，因此统一取 $\\text{med} = a_{\\lfloor n/2 \\rfloor}$ 并累加所有 $|x - \\text{med}|$。',
      formula: '\\text{med} = a_{\\lfloor n/2 \\rfloor}, \\qquad \\text{ans} = \\sum_{i=0}^{n-1} |a_i - \\text{med}|',
      formulaCaption: '若用快速选择（如 C++ `nth_element`）定位第 $\\lfloor n/2 \\rfloor$ 小元素，平均时间可进一步降至 $O(n)$。',
      bullets: [
        '与 #453 对照：单向操作（线性代价）锁边界极值，双向操作（$V$ 形绝对值代价）锁中位数。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '误把目标写成平均数',
      detail: '平均数最小化平方误差 $L_2$，中位数才最小化绝对误差 $L_1$；离群值会拉偏均值但几乎不动中位数。',
    },
    {
      label: '单步差值逼近 $32$ 位上限',
      detail: '当元素跨越 $-10^9$ 到 $10^9$ 时，$|x - \\text{med}|$ 可达 $2 \\times 10^9$，Java/C++ 累加应使用 $64$ 位整型。',
    },
    {
      label: '偶数长度不必纠结左右中位数',
      detail: '对于偶数长度 $2m$，区间 $[a_{m-1}, a_m]$ 内任意整数总代价完全相等，直接取 $a_m$ 即可。',
    },
  ],
  statement: {
    description: [
      '给你一个长度为 $n$ 的整数数组 $\\text{nums}$，返回使所有数组元素相等需要的最小操作数。',
      '在一次操作中，你可以使数组中的一个元素加 $1$ 或者减 $1$。',
    ],
    examples: [
      { input: 'nums = [1, 2, 3]', output: '2', explanation: '中位数为 $2$，操作 $[1,2,3] \\to [2,2,2]$ 共需 $|1-2| + |2-2| + |3-2| = 2$ 次。' },
      { input: 'nums = [1, 10, 2, 9]', output: '16', explanation: '排序为 $[1, 2, 9, 10]$，取中位数 $9$，距离和为 $8 + 7 + 0 + 1 = 16$。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$-10^9 \\le \\text{nums}[i] \\le 10^9$', '答案保证符合 $32$ 位整数范围'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '1, 10, 2, 9', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,3]', inputs: { nums: '1, 2, 3' }, expectedReturn: '2' },
    { id: 'ex2', label: '[1,10,2,9]', inputs: { nums: '1, 10, 2, 9' }, expectedReturn: '16' },
    { id: 'outlier', label: '[1,1,10]', inputs: { nums: '1, 1, 10' }, expectedReturn: '9' },
  ],
  invalidMessage: '请输入 1~12 个整数（逗号分隔）。',
  codeSpecs: CODE_462,
  generateTrace(inputs) {
    const raw = parseIntArray(inputs.nums ?? '', { minLen: 1, maxLen: 12, minVal: -10000, maxVal: 10000 });
    if (!raw) return [];

    const n = raw.length;
    const sorted = [...raw].sort((a, b) => a - b);
    const medIdx = Math.floor(n / 2);
    const med = sorted[medIdx];
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '中位数目标 med', tone: 'emerald' },
      { label: '当前计算 |x - med|', tone: 'sky' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 $${formatArray(raw)}$，先排序以定位 $L_1$ 距离最优目标——中位数。`,
          vars: [{ name: 'n', value: String(n) }],
        },
        {
          equationLabel: '目标函数',
          equationTex: '\\min_t \\sum |a_i - t|',
          sequence: raw.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'neutral' })),
          cards: [{ label: '数组长度 n', value: String(n) }],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '排序',
          lineKey: 'sort',
          inlay: `sorted = ${formatArray(sorted)}`,
          caption: `升序排序得到 $${formatArray(sorted)}$，首尾配对区间层层嵌套。`,
          vars: [{ name: 'sorted', value: formatArray(sorted), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '升序排列',
          equationTex: 'a_0 \\le a_1 \\le \\dots \\le a_{n-1}',
          sequence: sorted.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'sky' })),
          cards: [{ label: '排序结果', value: formatArray(sorted), tone: 'sky' }],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '定中位数',
          lineKey: 'median',
          inlay: `med = a[${medIdx}] = ${med}`,
          caption: `锁定中位数下标 $\\lfloor ${n}/2 \\rfloor = ${medIdx}$，目标值 $\\text{med} = ${med}$，累计代价 $\\text{ans} = 0$。`,
          vars: [
            { name: 'med', value: String(med), changed: true, tone: 'emerald' },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        {
          equationLabel: '中位数目标',
          equationTex: `med = a[${medIdx}] = ${med}`,
          sequence: sorted.map((v, idx) => ({
            value: String(v),
            sub: `[${idx}]`,
            tone: idx === medIdx ? 'emerald' : 'neutral',
            pointer: idx === medIdx ? 'med' : undefined,
          })),
          cards: [
            { label: 'med', value: String(med), sub: `下标 ${medIdx}`, tone: 'emerald' },
            { label: 'ans', value: '0' },
          ],
        },
        { legend, badges: [{ label: 'med', value: String(med), tone: 'emerald' }, { label: 'ans', value: '0' }] }
      )
    );

    let ans = 0;
    for (let i = 0; i < n; i++) {
      const x = sorted[i];
      const d = Math.abs(x - med);
      ans += d;
      frames.push(
        makeLinearFrame(
          {
            stage: 'PHASE2',
            stageLabel: `累加 [${i}]`,
            lineKey: 'addDiff',
            inlay: `|${x} - ${med}| = ${d}, ans = ${ans}`,
            caption: `元素 $a[${i}] = ${x}$ 到中位数 $${med}$ 的距离为 $|${x} - (${med})| = ${d}$，总操作数增至 $${ans}$。`,
            vars: [
              { name: 'i', value: String(i), tone: 'sky' },
              { name: 'x', value: String(x), tone: 'sky' },
              { name: '|x - med|', value: String(d), changed: true, tone: 'sky' },
              { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            ],
          },
          {
            equationLabel: '累加偏差',
            equationTex: `ans \\leftarrow ${ans - d} + |${x} - ${med}| = ${ans}`,
            sequence: sorted.map((v, idx) => ({
              value: String(v),
              sub: idx <= i ? `+${Math.abs(v - med)}` : `[${idx}]`,
              tone: idx === i ? 'sky' : idx === medIdx ? 'emerald' : 'neutral',
              pointer: idx === i ? (idx === medIdx ? 'i,med' : 'i') : idx === medIdx ? 'med' : undefined,
            })),
            cards: [
              { label: '当前差值', value: String(d), sub: `|${x} - ${med}|`, tone: 'sky' },
              { label: 'med', value: String(med), tone: 'emerald' },
              { label: 'ans', value: String(ans), tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: 'med', value: String(med), tone: 'emerald' }, { label: 'ans', value: String(ans), tone: 'sky' }] }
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
          caption: `全部元素向中位数 $${med}$ 靠拢共需 $${ans}$ 次 $\\pm 1$ 操作，返回 $${ans}$。`,
          vars: [
            { name: 'med', value: String(med), tone: 'emerald' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终结果',
          equationTex: `ans = \\sum |a_i - ${med}| = ${ans}`,
          sequence: sorted.map((v, idx) => ({
            value: String(v),
            sub: `|Δ|=${Math.abs(v - med)}`,
            tone: idx === medIdx ? 'emerald' : 'neutral',
            pointer: idx === medIdx ? 'med' : undefined,
          })),
          cards: [
            { label: '中位数 med', value: String(med), tone: 'emerald' },
            { label: '最小操作数', value: String(ans), tone: 'emerald' },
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
// #628 三个数的最大乘积
// ---------------------------------------------------------------------------
const CODE_628: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [2, 4, 5, 6],
    lineMap: {
      entry: 1,
      sort: 2,
      candA: 4,
      candB: 5,
      return: 6,
    },
    code: `func maximumProduct(nums []int) int {
    sort.Ints(nums)
    n := len(nums)
    candA := nums[n-1] * nums[n-2] * nums[n-3]
    candB := nums[0] * nums[1] * nums[n-1]
    return max(candA, candB)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 5, 6, 7],
    lineMap: {
      entry: 2,
      sort: 3,
      candA: 5,
      candB: 6,
      return: 7,
    },
    code: `class Solution:
    def maximumProduct(self, nums: List[int]) -> int:
        nums.sort()
        n = len(nums)
        cand_a = nums[n - 1] * nums[n - 2] * nums[n - 3]
        cand_b = nums[0] * nums[1] * nums[n - 1]
        return max(cand_a, cand_b)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 6, 7, 8],
    lineMap: {
      entry: 3,
      sort: 4,
      candA: 6,
      candB: 7,
      return: 8,
    },
    code: `class Solution {
public:
    int maximumProduct(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        int n = nums.size();
        int candA = nums[n - 1] * nums[n - 2] * nums[n - 3];
        int candB = nums[0] * nums[1] * nums[n - 1];
        return max(candA, candB);
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 5, 6, 7],
    lineMap: {
      entry: 2,
      sort: 3,
      candA: 5,
      candB: 6,
      return: 7,
    },
    code: `class Solution {
    public int maximumProduct(int[] nums) {
        Arrays.sort(nums);
        int n = nums.length;
        int candA = nums[n - 1] * nums[n - 2] * nums[n - 3];
        int candB = nums[0] * nums[1] * nums[n - 1];
        return Math.max(candA, candB);
    }
}`,
  },
];

const SPEC_628: V2ProblemSpec = {
  id: 628,
  archetype: '两端极值候选',
  triggerCue: '看到「含负数的整型数组中任选三个数求最大乘积」，优先想到**排序后比较两端两种极值候选**：最大三数之积与「两最小负 $\\times$ 一最大正」。',
  summary: '负数成对相乘会翻转符号得正，排序后最大三数乘积只可能出自「后三个最大数」或「前两个最小数配最后一个最大数」。',
  timeTex: 'O(n \\log n)',
  spaceTex: 'O(\\log n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举全部三元组 $(i, j, k)$ 为什么超时？',
      lead: '数组长度可达 $n \\le 10^4$，三重循环遍历 $\\binom{n}{3}$ 组三元组的复杂度为 $O(n^3)$，远超时间限制。',
      bullets: [
        '而如果只取最大的三个数，遇到两个绝对值很大的负数（如 $[-4, -3, 1, 2]$）就会遗漏 $(-4)(-3)\\cdot 2 = 24$。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '按正负号分类讨论，最优因子全部被推到排序两端',
      lead: '升序排序后，最大数 $a_{n-1}$ 永远值得入选。其余两数要么同取大端 $a_{n-2}, a_{n-3}$（全正或全负时均为最优），要么利用「负负得正」取最小端 $a_0, a_1$。',
      bullets: [
        '中间元素既不够大又不够负，不可能打败两端极值组合。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '仅比较两个端点候选乘积，取较大值直接返回',
      lead: '排序后直接算出候选 A $= a_{n-1} a_{n-2} a_{n-3}$ 与候选 B $= a_0 a_1 a_{n-1}$，返回 $\\max(A, B)$。若单趟扫描只维护前三小与前二小，可进一步做到 $O(n)$ 时间、$O(1)$ 空间。',
      formula: '\\text{ans} = \\max\\bigl(a_{n-1} a_{n-2} a_{n-3},\\; a_0 a_1 a_{n-1}\\bigr)',
      formulaCaption: '值域在 $[-1000, 1000]$ 内，最大乘积 $10^9$ 不会溢出 $32$ 位整型。',
      bullets: [
        '全为负数时（如 $[-3, -2, -1]$），候选 A 与候选 B 自动涵盖最优解 $-6$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '忽略「两负一正」反超三最大',
      detail: '只要存在两个绝对值很大的负数和一个正数，负负得正乘以最大正数往往远超后三个数之积。',
    },
    {
      label: '全负数组切勿取最小三个',
      detail: '全负数组乘积仍为负，需要绝对值尽可能小（即数值尽可能大），恰好由候选 A 覆盖。',
    },
    {
      label: '至少三个元素的约束',
      detail: '题目保证 $n \\ge 3$，当 $n = 3$ 时候选 A 与候选 B 选中相同三个元素，不会越界。',
    },
  ],
  statement: {
    description: [
      '给你一个整型数组 $\\text{nums}$，在数组中找出由三个数组成的最大乘积，并输出这个乘积。',
    ],
    examples: [
      { input: 'nums = [1, 2, 3, 4]', output: '24', explanation: '三个最大数 $2 \\times 3 \\times 4 = 24$。' },
      { input: 'nums = [-4, -3, 1, 2]', output: '24', explanation: '两个最小负数配最大正数 $(-4) \\times (-3) \\times 2 = 24$ 胜过 $(-3) \\times 1 \\times 2 = -6$。' },
    ],
    constraints: ['$3 \\le \\text{nums.length} \\le 10^4$', '$-1000 \\le \\text{nums}[i] \\le 1000$'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '-4, -3, 1, 2', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,3,4]', inputs: { nums: '1, 2, 3, 4' }, expectedReturn: '24' },
    { id: 'neg2', label: '[-4,-3,1,2]', inputs: { nums: '-4, -3, 1, 2' }, expectedReturn: '24' },
    { id: 'allneg', label: '[-1,-2,-3]', inputs: { nums: '-1, -2, -3' }, expectedReturn: '-6' },
  ],
  invalidMessage: '请输入 3~12 个整数（范围为 -1000~1000，逗号分隔）。',
  codeSpecs: CODE_628,
  generateTrace(inputs) {
    const raw = parseIntArray(inputs.nums ?? '', { minLen: 3, maxLen: 12, minVal: -1000, maxVal: 1000 });
    if (!raw) return [];

    const n = raw.length;
    const a = [...raw].sort((x, y) => x - y);
    const candA = a[n - 1] * a[n - 2] * a[n - 3];
    const candB = a[0] * a[1] * a[n - 1];
    const ans = Math.max(candA, candB);
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '候选 A（三最大）', tone: 'sky' },
      { label: '候选 B（两最小 × 最大）', tone: 'pink' },
      { label: '胜出组合', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 $${formatArray(raw)}$，准备排序后对比两端两种极值三元组。`,
          vars: [{ name: 'n', value: String(n) }],
        },
        {
          equationLabel: '候选公式',
          equationTex: '\\max(a_{n-1}a_{n-2}a_{n-3},\\; a_0 a_1 a_{n-1})',
          sequence: raw.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'neutral' })),
          cards: [{ label: '元素个数 n', value: String(n) }],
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
          caption: `升序排好得到 $${formatArray(a)}$，极小值聚在左端、极大值聚在右端。`,
          vars: [{ name: 'nums', value: formatArray(a), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '端点极值就位',
          equationTex: `a_0=${a[0]},\\; a_1=${a[1]},\\; \\dots,\\; a_{n-1}=${a[n - 1]}`,
          sequence: a.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'neutral' })),
          cards: [
            { label: '左端两小', value: `${a[0]}, ${a[1]}` },
            { label: '右端三大', value: `${a[n - 3]}, ${a[n - 2]}, ${a[n - 1]}` },
          ],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '候选 A',
          lineKey: 'candA',
          inlay: `candA = ${candA}`,
          caption: `计算候选 A（三个最大数）：$(${a[n - 3]}) \\times (${a[n - 2]}) \\times (${a[n - 1]}) = ${candA}$。`,
          vars: [
            { name: 'candA', value: String(candA), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '候选 A：三最大',
          equationTex: `candA = (${a[n - 3]}) \\times (${a[n - 2]}) \\times (${a[n - 1]}) = ${candA}`,
          sequence: a.map((v, idx) => ({
            value: String(v),
            sub: `[${idx}]`,
            tone: idx >= n - 3 ? 'sky' : 'neutral',
            pointer: idx >= n - 3 ? 'A' : undefined,
          })),
          cards: [
            { label: 'candA', value: String(candA), sub: '三最大之积', tone: 'sky' },
          ],
        },
        { legend, badges: [{ label: 'candA', value: String(candA), tone: 'sky' }] }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE2',
          stageLabel: '候选 B',
          lineKey: 'candB',
          inlay: `candB = ${candB}`,
          caption: `计算候选 B（两最小数 $\\times$ 最大数）：$(${a[0]}) \\times (${a[1]}) \\times (${a[n - 1]}) = ${candB}$。`,
          vars: [
            { name: 'candA', value: String(candA) },
            { name: 'candB', value: String(candB), changed: true, tone: 'pink' },
          ],
        },
        {
          equationLabel: '候选 B：两负一正',
          equationTex: `candB = (${a[0]}) \\times (${a[1]}) \\times (${a[n - 1]}) = ${candB}`,
          sequence: a.map((v, idx) => ({
            value: String(v),
            sub: `[${idx}]`,
            tone: idx === 0 || idx === 1 || idx === n - 1 ? 'pink' : 'neutral',
            pointer: idx === 0 || idx === 1 || idx === n - 1 ? 'B' : undefined,
          })),
          cards: [
            { label: 'candA', value: String(candA), tone: 'sky' },
            { label: 'candB', value: String(candB), sub: '两小 × 最大', tone: 'pink' },
          ],
        },
        { legend, badges: [{ label: 'candA', value: String(candA), tone: 'sky' }, { label: 'candB', value: String(candB), tone: 'pink' }] }
      )
    );

    const aWins = candA >= candB;
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `比较候选 A ($${candA}$) 与候选 B ($${candB}$)，${aWins ? '候选 A' : '候选 B'} 胜出，返回最大乘积 $${ans}$。`,
          vars: [
            { name: 'candA', value: String(candA), tone: aWins ? 'emerald' : 'neutral' },
            { name: 'candB', value: String(candB), tone: !aWins ? 'emerald' : 'neutral' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终结果',
          equationTex: `\\max(${candA},\\; ${candB}) = ${ans}`,
          sequence: a.map((v, idx) => {
            const win = aWins ? idx >= n - 3 : idx === 0 || idx === 1 || idx === n - 1;
            return {
              value: String(v),
              sub: `[${idx}]`,
              tone: win ? 'emerald' : 'neutral',
              pointer: win ? '选' : undefined,
            };
          }),
          cards: [
            { label: 'candA', value: String(candA), tone: aWins ? 'emerald' : 'neutral' },
            { label: 'candB', value: String(candB), tone: !aWins ? 'emerald' : 'neutral' },
            { label: '最大乘积', value: String(ans), tone: 'emerald' },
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
// #977 有序数组的平方
// ---------------------------------------------------------------------------
const CODE_977: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [6, 8, 11, 15],
    lineMap: {
      entry: 1,
      init: 3,
      loop: 5,
      compare: 6,
      pickLeft: 8,
      pickRight: 11,
      return: 15,
    },
    code: `func sortedSquares(nums []int) []int {
    n := len(nums)
    res := make([]int, n)
    l, r := 0, n-1
    for pos := n - 1; pos >= 0; pos-- {
        a, b := nums[l]*nums[l], nums[r]*nums[r]
        if a > b {
            res[pos] = a
            l++
        } else {
            res[pos] = b
            r--
        }
    }
    return res
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [6, 8, 11, 13],
    lineMap: {
      entry: 2,
      init: 4,
      loop: 5,
      compare: 6,
      pickLeft: 8,
      pickRight: 11,
      return: 13,
    },
    code: `class Solution:
    def sortedSquares(self, nums: List[int]) -> List[int]:
        n = len(nums)
        res, l, r = [0] * n, 0, n - 1
        for pos in range(n - 1, -1, -1):
            a, b = nums[l] * nums[l], nums[r] * nums[r]
            if a > b:
                res[pos] = a
                l += 1
            else:
                res[pos] = b
                r -= 1
        return res`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 9, 12, 16],
    lineMap: {
      entry: 3,
      init: 5,
      loop: 6,
      compare: 7,
      pickLeft: 9,
      pickRight: 12,
      return: 16,
    },
    code: `class Solution {
public:
    vector<int> sortedSquares(vector<int>& nums) {
        int n = nums.size();
        vector<int> res(n);
        for (int l = 0, r = n - 1, pos = n - 1; pos >= 0; --pos) {
            int a = nums[l] * nums[l], b = nums[r] * nums[r];
            if (a > b) {
                res[pos] = a;
                ++l;
            } else {
                res[pos] = b;
                --r;
            }
        }
        return res;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [6, 8, 11, 15],
    lineMap: {
      entry: 2,
      init: 4,
      loop: 5,
      compare: 6,
      pickLeft: 8,
      pickRight: 11,
      return: 15,
    },
    code: `class Solution {
    public int[] sortedSquares(int[] nums) {
        int n = nums.length;
        int[] res = new int[n];
        for (int l = 0, r = n - 1, pos = n - 1; pos >= 0; pos--) {
            int a = nums[l] * nums[l], b = nums[r] * nums[r];
            if (a > b) {
                res[pos] = a;
                l++;
            } else {
                res[pos] = b;
                r--;
            }
        }
        return res;
    }
}`,
  },
];

const SPEC_977: V2ProblemSpec = {
  id: 977,
  archetype: '首尾双指针反向归并',
  triggerCue: '看到「含负数的非递减有序数组求每个元素的平方并保持有序」，优先想到**首尾双指针反向归并**：平方呈山谷形，当前最大平方必落在左右两端。',
  summary: '非递减数组平方后先减后增，左右两端必然包揽剩余区间的最大平方值；双指针从两端向中间夹逼，将较大平方从结果数组末尾倒序填入即可 $O(n)$ 归并。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '先逐个平方再整体排序浪费了什么条件？',
      lead: '直接对每个元素平方后调用排序需要 $O(n \\log n)$ 时间，完全忽略了输入数组原本已经按非递减排列的强结构信息。',
      bullets: [
        '题目进阶明确要求设计 $O(n)$ 线性算法。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '平方把有序数组弯成「山谷」，最大平方永远在两端',
      lead: '负数越靠左绝对值越大，非负数越靠右绝对值越大。因此在任意剩余区间 $[l, r]$ 中，最大平方值只可能来自左端 $\\text{nums}[l]^2$ 或右端 $\\text{nums}[r]^2$。',
      bullets: [
        '正向归并还得先找正负分界再反转负数段，而从大到小倒序填答案可以省去全部边界判断。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '相向双指针逐轮摘取两端最大平方，倒序写入结果数组',
      lead: '令 $l = 0, r = n - 1$，写指针 $\\text{pos}$ 从 $n - 1$ 递减至 $0$。每轮比较 $a = \\text{nums}[l]^2$ 与 $b = \\text{nums}[r]^2$，大者写入 $\\text{res}[\\text{pos}]$ 并收缩对应端点。',
      formula: '\\text{res}[\\text{pos}] = \\max\\bigl(\\text{nums}[l]^2,\\; \\text{nums}[r]^2\\bigr), \\qquad \\text{pos} = n-1 \\to 0',
      formulaCaption: '每步恰有一个端点向内收缩一格，共执行 $n$ 轮，时间严格 $O(n)$。',
      bullets: [
        '全负、全非负或含对称重复元素均由同一套逻辑自然处理。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须从右向左倒序填充',
      detail: '两端只能保证给出剩余最大值而非最小值，因此 $\\text{pos}$ 必须从 $n-1$ 递减到 $0$，若从 $0$ 正填会得到降序结果。',
    },
    {
      label: '输入数组必须非递减',
      detail: '两端取最值依赖原数组单调有序；输入无序时该贪心不成立。',
    },
    {
      label: '平方值范围评估',
      detail: '元素绝对值不超过 $10^4$，平方最大为 $10^8$，落在 $32$ 位整型安全范围内。',
    },
  ],
  statement: {
    description: [
      '给你一个按**非递减顺序**排序的整数数组 $\\text{nums}$，返回每个数字的平方组成的新数组，要求也按非递减顺序排序。',
    ],
    examples: [
      { input: 'nums = [-4, -1, 0, 3, 10]', output: '[0, 1, 9, 16, 100]', explanation: '平方后为 $[16, 1, 0, 9, 100]$，两端依次归并倒填入 $[0, 1, 9, 16, 100]$。' },
      { input: 'nums = [-7, -3, 2, 3, 11]', output: '[4, 9, 9, 49, 121]', explanation: '负端 $-7, -3$ 与正端 $11, 3, 2$ 从两端摘最大平方填入末尾。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^4$', '$-10^4 \\le \\text{nums}[i] \\le 10^4$', '$\\text{nums}$ 已按非递减顺序排序'],
  },
  engine: 'array-linear',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '-4, -1, 0, 3, 10', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '[-4,-1,0,3,10]', inputs: { nums: '-4, -1, 0, 3, 10' }, expectedReturn: '[0, 1, 9, 16, 100]' },
    { id: 'ex2', label: '[-7,-3,2,3,11]', inputs: { nums: '-7, -3, 2, 3, 11' }, expectedReturn: '[4, 9, 9, 49, 121]' },
    { id: 'allneg', label: '[-5,-3,-1]', inputs: { nums: '-5, -3, -1' }, expectedReturn: '[1, 9, 25]' },
  ],
  invalidMessage: '请输入 1~10 个按非递减排序的整数（逗号分隔）。',
  codeSpecs: CODE_977,
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums ?? '', {
      minLen: 1,
      maxLen: 10,
      minVal: -10000,
      maxVal: 10000,
      nonDecreasing: true,
    });
    if (!nums) return [];

    const n = nums.length;
    const res: (number | string)[] = Array(n).fill('_');
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '左端 l', tone: 'sky' },
      { label: '右端 r', tone: 'pink' },
      { label: '已归位', tone: 'emerald' },
    ];

    let l = 0;
    let r = n - 1;

    const buildSeq = (winSide?: 'l' | 'r'): LinearChipItem[] =>
      nums.map((v, idx) => {
        let tone: LinearChipItem['tone'] = 'neutral';
        if (idx < l || idx > r) tone = 'emerald';
        else if (idx === l && idx === r) tone = 'sky';
        else if (idx === l) tone = winSide === 'l' ? 'emerald' : 'sky';
        else if (idx === r) tone = winSide === 'r' ? 'emerald' : 'pink';
        let pointer: string | undefined;
        if (l <= r) {
          if (idx === l && idx === r) pointer = 'l,r';
          else if (idx === l) pointer = 'l';
          else if (idx === r) pointer = 'r';
        }
        return { value: String(v), sub: `x^2=${v * v}`, tone, pointer };
      });

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入非递减数组 $${formatArray(nums)}$，两端平方最大，准备相向双指针倒序归并。`,
          vars: [{ name: 'n', value: String(n) }],
        },
        {
          equationLabel: '山谷结构',
          equationTex: '\\max_{i \\in [l,r]} nums[i]^2 = \\max(nums[l]^2, nums[r]^2)',
          sequence: buildSeq(),
          cards: [{ label: 'res', value: formatArray(res) }],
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
          inlay: `l = 0, r = ${r}, pos = ${n - 1}`,
          caption: `初始化双指针 $l = 0, r = ${r}$，结果数组从末尾 $\\text{pos} = ${n - 1}$ 倒着填写。`,
          vars: [
            { name: 'l', value: '0', changed: true, tone: 'sky' },
            { name: 'r', value: String(r), changed: true, tone: 'pink' },
            { name: 'res', value: formatArray(res), changed: true },
          ],
        },
        {
          equationLabel: '初始化指针',
          equationTex: `l = 0,\\quad r = ${r},\\quad pos = ${n - 1}`,
          sequence: buildSeq(),
          cards: [
            { label: 'l', value: '0', tone: 'sky' },
            { label: 'r', value: String(r), tone: 'pink' },
            { label: 'res', value: formatArray(res) },
          ],
        },
        { legend, badges: [{ label: 'l', value: '0', tone: 'sky' }, { label: 'r', value: String(r), tone: 'pink' }] }
      )
    );

    for (let pos = n - 1; pos >= 0; pos--) {
      const a = nums[l] * nums[l];
      const b = nums[r] * nums[r];
      if (a > b) {
        res[pos] = a;
        const oldL = l;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `填 res[${pos}]`,
              lineKey: 'pickLeft',
              inlay: `${a} > ${b} => res[${pos}] = ${a}, l++`,
              caption: `左端平方 $${nums[oldL]}^2 = ${a}$ 大于右端 $${nums[r]}^2 = ${b}$，将 $${a}$ 填入 $\\text{res}[${pos}]$ 并右移 $l$。`,
              vars: [
                { name: 'l', value: String(oldL), tone: 'sky' },
                { name: 'r', value: String(r), tone: 'pink' },
                { name: 'pos', value: String(pos), tone: 'emerald' },
                { name: 'res', value: formatArray(res), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: '选左端写入',
              equationTex: `${a} > ${b} \\implies res[${pos}] = ${a},\\; l \\leftarrow ${oldL + 1}`,
              sequence: buildSeq('l'),
              cards: [
                { label: '左平方 a', value: String(a), tone: 'emerald' },
                { label: '右平方 b', value: String(b), tone: 'pink' },
                { label: 'res', value: formatArray(res), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'pos', value: String(pos), tone: 'emerald' }, { label: 'l', value: String(oldL), tone: 'sky' }, { label: 'r', value: String(r), tone: 'pink' }] }
          )
        );
        l++;
      } else {
        res[pos] = b;
        const oldR = r;
        frames.push(
          makeLinearFrame(
            {
              stage: 'ITER',
              stageLabel: `填 res[${pos}]`,
              lineKey: 'pickRight',
              inlay: `${b} >= ${a} => res[${pos}] = ${b}, r--`,
              caption: `右端平方 $${nums[oldR]}^2 = ${b} \\ge ${a}$，将 $${b}$ 填入 $\\text{res}[${pos}]$ 并左移 $r$。`,
              vars: [
                { name: 'l', value: String(l), tone: 'sky' },
                { name: 'r', value: String(oldR), tone: 'pink' },
                { name: 'pos', value: String(pos), tone: 'emerald' },
                { name: 'res', value: formatArray(res), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: '选右端写入',
              equationTex: `${b} \\ge ${a} \\implies res[${pos}] = ${b},\\; r \\leftarrow ${oldR - 1}`,
              sequence: buildSeq('r'),
              cards: [
                { label: '左平方 a', value: String(a), tone: 'sky' },
                { label: '右平方 b', value: String(b), tone: 'emerald' },
                { label: 'res', value: formatArray(res), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'pos', value: String(pos), tone: 'emerald' }, { label: 'l', value: String(l), tone: 'sky' }, { label: 'r', value: String(oldR), tone: 'pink' }] }
          )
        );
        r--;
      }
    }

    const retStr = formatArray(res);
    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${retStr}`,
          caption: `归并完成，返回非递减平方数组 $${retStr}$。`,
          vars: [{ name: 'res', value: retStr, changed: true, tone: 'emerald' }],
          returnValue: retStr,
        },
        {
          equationLabel: '最终结果',
          equationTex: `res = ${retStr}`,
          sequence: (res as number[]).map((v, idx) => ({
            value: String(v),
            sub: `[${idx}]`,
            tone: 'emerald',
          })),
          cards: [{ label: '有序平方数组', value: retStr, tone: 'emerald' }],
          isReturn: true,
        },
        { legend, badges: [{ label: 'len', value: String(n), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

export const PART1_SPECS: V2ProblemSpec[] = [SPEC_27, SPEC_453, SPEC_462, SPEC_628, SPEC_977];
