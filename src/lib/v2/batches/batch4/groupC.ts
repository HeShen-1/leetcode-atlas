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
// #3738 替换至多一个元素后最长非递减子数组
// ---------------------------------------------------------------------------
const spec3738: V2ProblemSpec = {
  id: 3738,
  archetype: '前后缀桥接',
  triggerCue:
    '看到「至多替换一个元素为任意整数，求最长非递减连续子数组」，优先想到**前后缀分解**：预计算 `pref[i]` 与 `suff[i]`，枚举替换点 `i` 判断能否用 `nums[i-1] <= nums[i+1]` 桥接左右两段。',
  summary:
    '正反两趟算出以每个位置结尾/开头的最长非递减段 `pref` 与 `suff`；枚举替换位置 `i`，若两侧满足 `nums[i-1] <= nums[i+1]` 可桥接为 `pref[i-1] + 1 + suff[i+1]`，否则单侧延长 $+1$。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举替换位置 $i$ 再整数组重扫非递减段为什么超时？',
      lead: '若对每个下标 $i$ 尝试改动后再 $O(n)$ 扫最长非递减子数组，总时间 $O(n^2)$，在 $n \\le 10^5$ 下必然超时。',
      bullets: [
        '修改下标 $i$ 只影响紧邻的两条边 $(i-1, i)$ 与 $(i, i+1)$，左右两侧原本的非递减段长度完全不变。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '替换值任选 $\\implies$ 能否桥接只取决于 `nums[i-1] <= nums[i+1]`',
      lead: '把 `nums[i]` 替换为新值 $X$，使其同时衔接左侧与右侧需满足 $\\text{nums}[i-1] \\le X \\le \\text{nums}[i+1]$。因为 $X$ 可以是任意整数，合法 $X$ 存在当且仅当 $\\text{nums}[i-1] \\le \\text{nums}[i+1]$。',
      bullets: [
        '桥接失败时，仍可将 $X$ 选得足够大接在左段尾部（得 `pref[i-1] + 1`），或选得足够小接在右段头部（得 `1 + suff[i+1]`）。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '前后缀预处理 + 枚举替换位，$O(n)$ 覆盖所有桥接与延伸情形',
      lead: '先正向求 `pref[i]`、反向求 `suff[i]`，答案初值为 $\\max(\\text{pref})$；再枚举 $i = 0 \\dots n-1$，按能否桥接取最大候选长度。',
      formula:
        '\\text{cand}(i) = \\begin{cases}\\text{pref}[i-1] + 1 + \\text{suff}[i+1], & 0 < i < n-1 \\land a_{i-1} \\le a_{i+1} \\\\ \\max(\\text{pref}[i-1],\\, \\text{suff}[i+1]) + 1, & \\text{otherwise}\\end{cases}',
      formulaCaption: '端点处缺失的一侧记为 $0$，单侧公式自然涵盖端点替换与不替换基线。',
      bullets: [
        '三次线性扫描合计 $O(n)$ 时间、$O(n)$ 空间，思路清晰无状态耦合陷阱。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '非递减允许相等（`>=` / `<=`）',
      detail: '与严格递增不同，相邻相等元素属于同一非递减段；桥接条件也是 `nums[i-1] <= nums[i+1]`。',
    },
    {
      label: '不可用朴素双状态 DP 误把尾端虚拟值继续延伸',
      detail: '若把「在 $i$ 处刚替换」的虚拟尾值当作普通值继续往后接，会在 `[1, 2, 3, 1, 2]` 上错算出 $5$ 而非 $4$；前后缀分解彻底避开该坑。',
    },
    {
      label: '单元素数组直接返回 $1$',
      detail: '当 $n = 1$ 时没有左右邻位，前置特判或令缺失侧为 $0$ 均可返回 $1$。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 `nums`，最多可以将其中一个元素替换为任意整数。返回操作后所能得到的最长**非递减**连续子数组的长度。',
    ],
    examples: [
      {
        input: 'nums = [1, 2, 3, 1, 2]',
        output: '4',
        explanation: '将 `nums[3] = 1` 替换为 `3`，得到 `[1, 2, 3, 3, 2]`，最长非递减子数组 `[1, 2, 3, 3]` 长度为 $4$。',
      },
      {
        input: 'nums = [2, 2, 2, 2, 2]',
        output: '5',
        explanation: '原数组本身全非递减，无需替换即得长度 $5$。',
      },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$-10^9 \\le \\text{nums}[i] \\le 10^9$'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '1,2,3,1,2' }],
  presets: [
    { id: 'ex1', label: '例1 [1,2,3,1,2]', inputs: { nums: '1,2,3,1,2' }, expectedReturn: '4' },
    { id: 'ex2', label: '全等 [2,2,2,2,2]', inputs: { nums: '2,2,2,2,2' }, expectedReturn: '5' },
    { id: 'bridge', label: '桥接 [1,5,2,3,4]', inputs: { nums: '1,5,2,3,4' }, expectedReturn: '5' },
  ],
  invalidMessage: '请输入 1 到 14 个整数，用逗号分隔，例如 1,2,3,1,2。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func maxNonDecreasingLength(nums []int) int {', 'entry'],
        ['    n := len(nums); if n == 1 { return 1 }', 'base'],
        ['    pref, suff := make([]int, n), make([]int, n)', 'init'],
        ['    pref[0] = 1; for i := 1; i < n; i++ { if nums[i] >= nums[i-1] { pref[i] = pref[i-1] + 1 } else { pref[i] = 1 } }', 'prefLoop'],
        ['    suff[n-1] = 1; for i := n - 2; i >= 0; i-- { if nums[i] <= nums[i+1] { suff[i] = suff[i+1] + 1 } else { suff[i] = 1 } }', 'suffLoop'],
        ['    ans := slices.Max(pref)', 'initAns'],
        ['    for i := 0; i < n; i++ {', 'loop'],
        ['        left, right := 0, 0; if i > 0 { left = pref[i-1] }; if i < n-1 { right = suff[i+1] }', 'lr'],
        ['        if i > 0 && i < n-1 && nums[i-1] <= nums[i+1] { ans = max(ans, left+1+right) }', 'bridge'],
        ['        else { ans = max(ans, max(left+1, right+1)) }', 'side'],
        ['    }', 'endLoop'],
        ['    return ans', 'return'],
        ['}', 'close'],
      ],
      ['prefLoop', 'suffLoop', 'bridge', 'side', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def maxNonDecreasingLength(self, nums: List[int]) -> int:', 'entry'],
        ['        n = len(nums)', 'base'],
        ['        if n == 1: return 1', 'baseRet'],
        ['        pref, suff = [1] * n, [1] * n', 'init'],
        ['        for i in range(1, n): pref[i] = pref[i - 1] + 1 if nums[i] >= nums[i - 1] else 1', 'prefLoop'],
        ['        for i in range(n - 2, -1, -1): suff[i] = suff[i + 1] + 1 if nums[i] <= nums[i + 1] else 1', 'suffLoop'],
        ['        ans = max(pref)', 'initAns'],
        ['        for i in range(n):', 'loop'],
        ['            left = pref[i - 1] if i > 0 else 0; right = suff[i + 1] if i < n - 1 else 0', 'lr'],
        ['            if 0 < i < n - 1 and nums[i - 1] <= nums[i + 1]: ans = max(ans, left + 1 + right)', 'bridge'],
        ['            else: ans = max(ans, left + 1, right + 1)', 'side'],
        ['        return ans', 'return'],
      ],
      ['prefLoop', 'suffLoop', 'bridge', 'side', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int maxNonDecreasingLength(vector<int>& nums) {', 'entry'],
        ['        int n = nums.size(); if (n == 1) return 1;', 'base'],
        ['        vector<int> pref(n, 1), suff(n, 1);', 'init'],
        ['        for (int i = 1; i < n; ++i) pref[i] = nums[i] >= nums[i - 1] ? pref[i - 1] + 1 : 1;', 'prefLoop'],
        ['        for (int i = n - 2; i >= 0; --i) suff[i] = nums[i] <= nums[i + 1] ? suff[i + 1] + 1 : 1;', 'suffLoop'],
        ['        int ans = *max_element(pref.begin(), pref.end());', 'initAns'],
        ['        for (int i = 0; i < n; ++i) {', 'loop'],
        ['            int left = i > 0 ? pref[i - 1] : 0, right = i < n - 1 ? suff[i + 1] : 0;', 'lr'],
        ['            if (i > 0 && i < n - 1 && nums[i - 1] <= nums[i + 1]) ans = max(ans, left + 1 + right);', 'bridge'],
        ['            else ans = max({ans, left + 1, right + 1});', 'side'],
        ['        }', 'endLoop'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['prefLoop', 'suffLoop', 'bridge', 'side', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int maxNonDecreasingLength(int[] nums) {', 'entry'],
        ['        int n = nums.length; if (n == 1) return 1;', 'base'],
        ['        int[] pref = new int[n], suff = new int[n]; pref[0] = suff[n - 1] = 1;', 'init'],
        ['        for (int i = 1; i < n; i++) pref[i] = nums[i] >= nums[i - 1] ? pref[i - 1] + 1 : 1;', 'prefLoop'],
        ['        for (int i = n - 2; i >= 0; i--) suff[i] = nums[i] <= nums[i + 1] ? suff[i + 1] + 1 : 1;', 'suffLoop'],
        ['        int ans = 0; for (int x : pref) ans = Math.max(ans, x);', 'initAns'],
        ['        for (int i = 0; i < n; i++) {', 'loop'],
        ['            int left = i > 0 ? pref[i - 1] : 0, right = i < n - 1 ? suff[i + 1] : 0;', 'lr'],
        ['            if (i > 0 && i < n - 1 && nums[i - 1] <= nums[i + 1]) ans = Math.max(ans, left + 1 + right);', 'bridge'],
        ['            else ans = Math.max(ans, Math.max(left + 1, right + 1));', 'side'],
        ['        }', 'endLoop'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['prefLoop', 'suffLoop', 'bridge', 'side', 'return']
    ),
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 14 });
    if (!nums) return [];

    const n = nums.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '可衔接段', tone: 'sky' },
      { label: '枚举替换位置 i', tone: 'pink' },
      { label: '最优子数组', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 ${fmtArr(nums)}，求替换至多 $1$ 个元素后的最长非递减子数组长度。`,
          vars: [{ name: 'nums', value: fmtArr(nums), changed: true }],
        },
        {
          equationLabel: '函数入口',
          equationTex: `n = ${n}`,
          sequence: seqFromNums(nums),
          cards: [metricCard('数组长度', String(n), 'sky')],
        },
        { legend }
      )
    );

    if (n === 1) {
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'base',
            inlay: 'return 1',
            caption: '单元素数组直接返回 $1$。',
            vars: [{ name: 'return', value: '1', changed: true, tone: 'emerald' }],
            returnValue: '1',
          },
          {
            equationLabel: '单元素直接返回',
            equationTex: '\\text{return } 1',
            sequence: seqFromNums(nums, () => ({ tone: 'emerald' })),
            cards: [metricCard('最终答案', '1', 'emerald')],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: '1', tone: 'emerald' }] }
        )
      );
      return frames;
    }

    const pref = new Array<number>(n).fill(1);
    for (let i = 1; i < n; i++) pref[i] = nums[i] >= nums[i - 1] ? pref[i - 1] + 1 : 1;
    const suff = new Array<number>(n).fill(1);
    for (let i = n - 2; i >= 0; i--) suff[i] = nums[i] <= nums[i + 1] ? suff[i + 1] + 1 : 1;

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '计算 pref',
          lineKey: 'prefLoop',
          inlay: `pref = ${fmtArr(pref)}`,
          caption: `正向扫描计算以每个下标结尾的最长非递减段 $\\text{pref} = ${fmtArr(pref)}$。`,
          vars: [{ name: 'pref', value: fmtArr(pref), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '前缀非递减段 pref',
          equationTex: `\\text{pref} = ${fmtArr(pref)}`,
          sequence: seqFromNums(nums, (_, idx) => ({ sub: `P=${pref[idx]}`, tone: 'sky' })),
          cards: [metricCard('pref', fmtArr(pref), 'sky')],
        },
        { legend }
      )
    );

    let ans = Math.max(...pref);
    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE2',
          stageLabel: '计算 suff',
          lineKey: 'suffLoop',
          inlay: `suff = ${fmtArr(suff)}, ans = ${ans}`,
          caption: `反向扫描计算以每个下标开头的最长非递减段 $\\text{suff} = ${fmtArr(suff)}$，不替换基线 $\\text{ans} = ${ans}$。`,
          vars: [
            { name: 'suff', value: fmtArr(suff), changed: true, tone: 'sky' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
        },
        {
          equationLabel: '后缀非递减段 suff',
          equationTex: `\\text{suff} = ${fmtArr(suff)},\\quad \\text{基线 ans} = ${ans}`,
          sequence: seqFromNums(nums, (_, idx) => ({ sub: `${pref[idx]}/${suff[idx]}` })),
          cards: [
            metricCard('pref', fmtArr(pref), 'neutral'),
            metricCard('suff', fmtArr(suff), 'sky'),
            metricCard('基线 ans', String(ans), 'emerald'),
          ],
        },
        { legend, badges: [{ label: 'ans', value: String(ans), tone: 'emerald' }] }
      )
    );

    let bestSpan: [number, number] = [0, ans - 1];
    for (let i = 0; i < n; i++) {
      if (pref[i] === ans) {
        bestSpan = [i - ans + 1, i];
        break;
      }
    }

    for (let i = 0; i < n; i++) {
      const left = i > 0 ? pref[i - 1] : 0;
      const right = i < n - 1 ? suff[i + 1] : 0;
      const canBridge = i > 0 && i < n - 1 && nums[i - 1] <= nums[i + 1];
      const cand = canBridge ? left + 1 + right : Math.max(left + 1, right + 1);
      const improved = cand > ans;
      if (improved) {
        ans = cand;
        if (canBridge) bestSpan = [i - left, i + right];
        else if (left >= right) bestSpan = [i - left, i];
        else bestSpan = [i, i + right];
      }

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `替 i = ${i}`,
            lineKey: canBridge ? 'bridge' : 'side',
            inlay: canBridge
              ? `桥接 ${left}+1+${right}=${cand}`
              : `单侧 max(${left}+1,${right}+1)=${cand}`,
            caption: canBridge
              ? `枚举替换 \`nums[${i}]\`：两侧满足 $${nums[i - 1]} \\le ${nums[i + 1]}$，可桥接得 $${left} + 1 + ${right} = ${cand}$，\`ans = ${ans}\`。`
              : `枚举替换 \`nums[${i}]\`：无法双侧桥接，单侧延伸得 $\\max(${left} + 1, ${right} + 1) = ${cand}$，\`ans = ${ans}\`。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'left', value: String(left) },
              { name: 'right', value: String(right) },
              { name: 'cand', value: String(cand), changed: true, tone: canBridge ? 'emerald' : 'sky' },
              { name: 'ans', value: String(ans), changed: improved, tone: 'emerald' },
            ],
          },
          {
            equationLabel: canBridge ? `下标 ${i} 桥接成功` : `下标 ${i} 单侧延伸`,
            equationTex: canBridge
              ? `${nums[i - 1]} \\le ${nums[i + 1]} \\implies ${left} + 1 + ${right} = ${cand}`
              : `\\max(${left} + 1,\\ ${right} + 1) = ${cand}`,
            sequence: seqFromNums(nums, (_, idx) => {
              if (idx === i) return { sub: '替换', tone: 'pink', pointer: 'i' };
              if (canBridge && idx >= i - left && idx <= i + right) return { sub: `${pref[idx]}/${suff[idx]}`, tone: 'emerald' };
              if (!canBridge && ((left >= right && idx >= i - left && idx < i) || (right > left && idx > i && idx <= i + right))) {
                return { sub: `${pref[idx]}/${suff[idx]}`, tone: 'sky' };
              }
              return { sub: `${pref[idx]}/${suff[idx]}` };
            }),
            cards: [
              metricCard('左侧 pref[i-1]', String(left), 'sky'),
              metricCard('右侧 suff[i+1]', String(right), 'sky'),
              metricCard('全局最优 ans', String(ans), 'emerald'),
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
          caption: `枚举完所有替换位，最长非递减子数组长度为 $${ans}$（如覆盖区间 $[${bestSpan[0]}, ${bestSpan[1]}]$）。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '返回答案',
          equationTex: `\\text{return } ${ans}`,
          sequence: seqFromNums(nums, (_, idx) =>
            idx >= bestSpan[0] && idx <= bestSpan[1] ? { tone: 'emerald' } : {}
          ),
          cards: [metricCard('最长长度', String(ans), 'emerald', `区间 [${bestSpan[0]}..${bestSpan[1]}]`)],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3863 将一个字符串排序的最小操作次数
// ---------------------------------------------------------------------------
const spec3863: V2ProblemSpec = {
  id: 3863,
  archetype: '端点锚定分类',
  triggerCue:
    '看到「每次只能排序真子串（不能选整串），求把字符串排成升序的最少次数」，立刻想到**端点锚定分类讨论**：按全局最小 `mn` 与最大 `mx` 的位置，答案只可能是 $0, 1, 2, 3, -1$。',
  summary:
    '一次扫描判定是否已有序并求出 `mn, mx`：已有序返 $0$；首为 `mn` 或尾为 `mx` 返 $1$；`mn` 在真前缀或 `mx` 在真后缀返 $2$；否则 `n == 2` 返 `-1`、`n >= 3` 返 $3$。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '用 BFS 搜索所有真子串排序转移为什么不可行？',
      lead: '字符串长度可达 $n \\le 10^5$，状态空间是指数级排列数，不可能建图搜索；必须找清操作下界并直接构造最优方案。',
      bullets: [
        '关键限制是「不能排序整个字符串」，导致每次操作至少留下首位或末位不动。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '首尾端点是锚点：`mn` 与 `mx` 的落点决定了全部操作下界',
      lead: '记全局最小字符 `mn`、最大字符 `mx`。若最后一步操作使全串有序，未动的那一端必须已经到位，因此 $1$ 步可达当且仅当 `s[0] == mn` 或 `s[n-1] == mx`；$2$ 步可达当且仅当 `mn` 出现在真前缀 `[0..n-2]` 或 `mx` 出现在真后缀 `[1..n-1]`。',
      bullets: [
        '若 `mn` 只在末位且 `mx` 只在首位，任何 $1$ 步真子串都无法把 `mn` 拉到首位或把 `mx` 推到末位。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '五类完备分流，$O(n)$ 一次扫描直达精确答案',
      lead: '排除 $0, 1, 2$ 后必为「`mn` 钉死末位且 `mx` 钉死首位」：$n = 2$ 时无长度 $\\ge 2$ 的真子串故无解返回 `-1`；$n \\ge 3$ 时依次排序 `[0..n-2] -> [1..n-1] -> [0..n-2]` 恰需 $3$ 步完成。',
      formula:
        '\\text{ans} = \\begin{cases}0, & \\text{sorted} \\\\ 1, & s[0]=\\text{mn} \\lor s[n-1]=\\text{mx} \\\\ 2, & \\text{mn}\\in s[0..n-2] \\lor \\text{mx}\\in s[1..n-1] \\\\ -1, & n=2 \\\\ 3, & n\\ge 3\\end{cases}',
      formulaCaption: '每类分支均有对应真子串构造与紧致下界证明，线性扫描即最优。',
      bullets: [
        '只需常数个布尔变量与字符变量，时间 $O(n)$、空间 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须先判断是否已有序',
      detail: '例如 `"abc"` 满足 `s[0] == mn`，若不先判有序会错返回 $1$ 而非 $0$。',
    },
    {
      label: '判 $2$ 步时必须限定真前缀与真后缀',
      detail: '必须查 `mn` 是否在 `[0..n-2]`（不含末位）和 `mx` 是否在 `[1..n-1]`（不含首位），否则把 `mn` 在末位也误判成 $2$ 步。',
    },
    {
      label: '`-1` 只会在 `n == 2` 且逆序时出现',
      detail: '只要 $n \\ge 3$ 必然有至多 $3$ 步的构造，不要漏掉 `n == 2` 与 `n >= 3` 的分叉。',
    },
  ],
  statement: {
    description: [
      '给你一个由小写英文字母组成的字符串 `s`。每次操作可选择 `s` 的任意**真子串**（不能是整个字符串）并按非降序排序。',
      '返回使 `s` 变为非降序所需的最小操作次数；若无法做到返回 `-1`。',
    ],
    examples: [
      { input: 's = "dog"', output: '1', explanation: '首位 `d` 已是最小字符，排序真子串 `"og"` 即得 `"dgo"`。' },
      { input: 's = "card"', output: '2', explanation: '排序 `"car"` 得 `"acrd"`，再排序 `"rd"` 得 `"acdr"`。' },
      { input: 's = "gf"', output: '-1', explanation: '长为 $2$ 的逆序串不存在长度 $\\ge 2$ 的真子串，无法排序。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 10^5$', '`s` 仅由小写英文字母组成'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 's', label: 's =', widthClass: 'w-36', placeholder: 'card' }],
  presets: [
    { id: 'ex1', label: '1步 "dog"', inputs: { s: 'dog' }, expectedReturn: '1' },
    { id: 'ex2', label: '2步 "card"', inputs: { s: 'card' }, expectedReturn: '2' },
    { id: 'ex3', label: '无解 "gf"', inputs: { s: 'gf' }, expectedReturn: '-1' },
  ],
  invalidMessage: '请输入长度 1 到 14 的小写字母串，例如 dog 或 card。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func minOperationsToSort(s string) int {', 'entry'],
        ['    n := len(s); mn, mx, sorted := byte(\'z\'), byte(\'a\'), true', 'init'],
        ['    for i := 0; i < n; i++ {', 'scanLoop'],
        ['        if s[i] < mn { mn = s[i] }; if s[i] > mx { mx = s[i] }', 'scanMinMax'],
        ['        if i > 0 && s[i-1] > s[i] { sorted = false }', 'scanSorted'],
        ['    }', 'endScan'],
        ['    if sorted { return 0 }', 'ret0'],
        ['    if s[0] == mn || s[n-1] == mx { return 1 }', 'ret1'],
        ['    mnPre, mxSuf := false, false', 'initCheck2'],
        ['    for i := 0; i < n; i++ { if i <= n-2 && s[i] == mn { mnPre = true }; if i >= 1 && s[i] == mx { mxSuf = true } }', 'scan2'],
        ['    if mnPre || mxSuf { return 2 }', 'ret2'],
        ['    if n == 2 { return -1 }', 'retNeg'],
        ['    return 3', 'ret3'],
        ['}', 'close'],
      ],
      ['ret0', 'ret1', 'ret2', 'retNeg', 'ret3']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def minOperationsToSort(self, s: str) -> int:', 'entry'],
        ['        n, mn, mx, sorted_ok = len(s), "z", "a", True', 'init'],
        ['        for i, c in enumerate(s):', 'scanLoop'],
        ['            mn = min(mn, c); mx = max(mx, c)', 'scanMinMax'],
        ['            if i > 0 and s[i - 1] > c: sorted_ok = False', 'scanSorted'],
        ['        if sorted_ok: return 0', 'ret0'],
        ['        if s[0] == mn or s[-1] == mx: return 1', 'ret1'],
        ['        mn_pre = mn in s[:-1]; mx_suf = mx in s[1:]', 'scan2'],
        ['        if mn_pre or mx_suf: return 2', 'ret2'],
        ['        if n == 2: return -1', 'retNeg'],
        ['        return 3', 'ret3'],
      ],
      ['ret0', 'ret1', 'ret2', 'retNeg', 'ret3']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int minOperationsToSort(string s) {', 'entry'],
        ['        int n = s.size(); char mn = \'z\', mx = \'a\'; bool sorted = true;', 'init'],
        ['        for (int i = 0; i < n; i++) {', 'scanLoop'],
        ['            mn = min(mn, s[i]); mx = max(mx, s[i]);', 'scanMinMax'],
        ['            if (i > 0 && s[i - 1] > s[i]) sorted = false;', 'scanSorted'],
        ['        }', 'endScan'],
        ['        if (sorted) return 0;', 'ret0'],
        ['        if (s[0] == mn || s[n - 1] == mx) return 1;', 'ret1'],
        ['        bool mnPre = false, mxSuf = false;', 'initCheck2'],
        ['        for (int i = 0; i < n; i++) { if (i <= n - 2 && s[i] == mn) mnPre = true; if (i >= 1 && s[i] == mx) mxSuf = true; }', 'scan2'],
        ['        if (mnPre || mxSuf) return 2;', 'ret2'],
        ['        if (n == 2) return -1;', 'retNeg'],
        ['        return 3;', 'ret3'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['ret0', 'ret1', 'ret2', 'retNeg', 'ret3']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int minOperationsToSort(String s) {', 'entry'],
        ['        int n = s.length(); char mn = \'z\', mx = \'a\'; boolean sorted = true;', 'init'],
        ['        for (int i = 0; i < n; i++) {', 'scanLoop'],
        ['            char c = s.charAt(i); if (c < mn) mn = c; if (c > mx) mx = c;', 'scanMinMax'],
        ['            if (i > 0 && s.charAt(i - 1) > c) sorted = false;', 'scanSorted'],
        ['        }', 'endScan'],
        ['        if (sorted) return 0;', 'ret0'],
        ['        if (s.charAt(0) == mn || s.charAt(n - 1) == mx) return 1;', 'ret1'],
        ['        boolean mnPre = false, mxSuf = false;', 'initCheck2'],
        ['        for (int i = 0; i < n; i++) { if (i <= n - 2 && s.charAt(i) == mn) mnPre = true; if (i >= 1 && s.charAt(i) == mx) mxSuf = true; }', 'scan2'],
        ['        if (mnPre || mxSuf) return 2;', 'ret2'],
        ['        if (n == 2) return -1;', 'retNeg'],
        ['        return 3;', 'ret3'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['ret0', 'ret1', 'ret2', 'retNeg', 'ret3']
    ),
  ],
  generateTrace(inputs) {
    const s = parseLowerString(inputs.s, { minLen: 1, maxLen: 14 });
    if (!s) return [];

    const n = s.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '全局最小 mn', tone: 'emerald' },
      { label: '全局最大 mx', tone: 'pink' },
      { label: '检查端点/区间', tone: 'sky' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入字符串 \`"${s}"\`（长 $${n}$），通过全局极值 \`mn\`、\`mx\` 的锚点位置分类求最少真子串排序次数。`,
          vars: [{ name: 's', value: fmtStr(s), changed: true }],
        },
        {
          equationLabel: '函数入口',
          equationTex: `s = \\text{"${s}"},\\quad n = ${n}`,
          sequence: seqFromStr(s),
          cards: [metricCard('字符串长度', String(n), 'sky')],
        },
        { legend }
      )
    );

    let mn = 'z';
    let mx = 'a';
    let sorted = true;
    for (let i = 0; i < n; i++) {
      if (s[i] < mn) mn = s[i];
      if (s[i] > mx) mx = s[i];
      if (i > 0 && s[i - 1] > s[i]) sorted = false;
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '扫描极值',
          lineKey: 'scanSorted',
          inlay: `mn='${mn}', mx='${mx}', sorted=${sorted}`,
          caption: `一趟扫描得：全局最小 \`mn = '${mn}'\`、全局最大 \`mx = '${mx}'\`、是否已有序 \`sorted = ${sorted}\`。`,
          vars: [
            { name: 'mn', value: `'${mn}'`, changed: true, tone: 'emerald' },
            { name: 'mx', value: `'${mx}'`, changed: true, tone: 'pink' },
            { name: 'sorted', value: String(sorted), changed: true },
          ],
        },
        {
          equationLabel: '扫描极值与有序性',
          equationTex: `\\text{mn} = \\text{'${mn}'},\\quad \\text{mx} = \\text{'${mx}'},\\quad \\text{sorted} = ${sorted}`,
          sequence: seqFromStr(s, (ch, idx) => ({
            sub: ch === mn ? 'mn' : ch === mx ? 'mx' : `[${idx}]`,
            tone: ch === mn ? 'emerald' : ch === mx ? 'pink' : 'neutral',
          })),
          cards: [
            metricCard('全局最小 mn', `'${mn}'`, 'emerald'),
            metricCard('全局最大 mx', `'${mx}'`, 'pink'),
            metricCard('已有序', String(sorted), sorted ? 'emerald' : 'neutral'),
          ],
        },
        { legend }
      )
    );

    if (sorted) {
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'ret0',
            inlay: 'return 0',
            caption: '字符串已经非降序，需要 $0$ 次操作。',
            vars: [{ name: 'return', value: '0', changed: true, tone: 'emerald' }],
            returnValue: '0',
          },
          {
            equationLabel: '情况 0：已有序',
            equationTex: '\\text{sorted} = \\text{true} \\implies \\text{return } 0',
            sequence: seqFromStr(s, () => ({ tone: 'emerald' })),
            cards: [metricCard('最少操作次数', '0', 'emerald')],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: '0', tone: 'emerald' }] }
        )
      );
      return frames;
    }

    if (s[0] === mn || s[n - 1] === mx) {
      const anchor = s[0] === mn ? `s[0]='${mn}'` : `s[${n - 1}]='${mx}'`;
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'ret1',
            inlay: `${anchor} -> return 1`,
            caption: `端点已就位（\`${anchor}\`），只需对另一侧长度 $n - 1$ 的真子串排序一次即全串有序，返回 $1$。`,
            vars: [{ name: 'return', value: '1', changed: true, tone: 'emerald' }],
            returnValue: '1',
          },
          {
            equationLabel: '情况 1：端点已锚定',
            equationTex: `${s[0] === mn ? 's[0] = \\text{mn}' : `s[${n - 1}] = \\text{mx}`} \\implies \\text{return } 1`,
            sequence: seqFromStr(s, (_, idx) => {
              if (s[0] === mn && idx === 0) return { sub: '已到位', tone: 'emerald', pointer: '锚' };
              if (s[0] !== mn && idx === n - 1) return { sub: '已到位', tone: 'emerald', pointer: '锚' };
              return { sub: '1步排序', tone: 'sky' };
            }),
            cards: [metricCard('最少操作次数', '1', 'emerald', anchor)],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: '1', tone: 'emerald' }] }
        )
      );
      return frames;
    }

    const mnPre = s.slice(0, n - 1).includes(mn);
    const mxSuf = s.slice(1).includes(mx);

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE2',
          stageLabel: '检查真前后缀',
          lineKey: 'scan2',
          inlay: `mnPre=${mnPre}, mxSuf=${mxSuf}`,
          caption: `检查 \`mn\` 是否在真前缀 \`[0..${n - 2}]\`（${mnPre}）与 \`mx\` 是否在真后缀 \`[1..${n - 1}]\`（${mxSuf}）。`,
          vars: [
            { name: 'mnPre', value: String(mnPre), changed: true, tone: mnPre ? 'emerald' : 'neutral' },
            { name: 'mxSuf', value: String(mxSuf), changed: true, tone: mxSuf ? 'emerald' : 'neutral' },
          ],
        },
        {
          equationLabel: '判定能否 2 步完成',
          equationTex: `\\text{mnPre} = ${mnPre},\\quad \\text{mxSuf} = ${mxSuf}`,
          sequence: seqFromStr(s, (ch, idx) => ({
            sub: ch === mn ? 'mn' : ch === mx ? 'mx' : `[${idx}]`,
            tone: ch === mn ? 'emerald' : ch === mx ? 'pink' : 'sky',
          })),
          cards: [
            metricCard('mn 在真前缀', String(mnPre), mnPre ? 'emerald' : 'pink'),
            metricCard('mx 在真后缀', String(mxSuf), mxSuf ? 'emerald' : 'pink'),
          ],
        },
        { legend }
      )
    );

    if (mnPre || mxSuf) {
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'ret2',
            inlay: 'return 2',
            caption: `${mnPre ? '先把真前缀排序将 `mn` 顶到首位，再排序 `[1..n-1]`' : '先把真后缀排序将 `mx` 沉到末位，再排序 `[0..n-2]`'}，恰好 $2$ 步有序。`,
            vars: [{ name: 'return', value: '2', changed: true, tone: 'emerald' }],
            returnValue: '2',
          },
          {
            equationLabel: '情况 2：两步有序',
            equationTex: '\\text{mnPre} \\lor \\text{mxSuf} \\implies \\text{return } 2',
            sequence: seqFromStr(s, (ch) => ({ tone: ch === mn || ch === mx ? 'emerald' : 'sky' })),
            cards: [metricCard('最少操作次数', '2', 'emerald')],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: '2', tone: 'emerald' }] }
        )
      );
      return frames;
    }

    if (n === 2) {
      frames.push(
        makeLinearFrame(
          {
            stage: 'RETURN',
            stageLabel: '返回',
            lineKey: 'retNeg',
            inlay: 'n == 2 -> return -1',
            caption: '`n = 2` 且逆序，任何真子串长度只有 $1$，无法交换两字符，返回 `-1`。',
            vars: [{ name: 'return', value: '-1', changed: true, tone: 'pink' }],
            returnValue: '-1',
          },
          {
            equationLabel: '情况 -1：长度为 2 且逆序',
            equationTex: 'n = 2 \\land s[0] > s[1] \\implies \\text{return } -1',
            sequence: seqFromStr(s, () => ({ tone: 'pink' })),
            cards: [metricCard('最少操作次数', '-1', 'pink', '无合法真子串可改序')],
            isReturn: true,
          },
          { legend, badges: [{ label: 'return', value: '-1', tone: 'pink' }] }
        )
      );
      return frames;
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret3',
          inlay: 'return 3',
          caption: '`mn` 只在末位且 `mx` 只在首位，且 $n \\ge 3$：依次排 `[0..n-2] -> [1..n-1] -> [0..n-2]` 恰需 $3$ 步。',
          vars: [{ name: 'return', value: '3', changed: true, tone: 'emerald' }],
          returnValue: '3',
        },
        {
          equationLabel: '情况 3：三步构造',
          equationTex: `[0..${n - 2}] \\to [1..${n - 1}] \\to [0..${n - 2}] \\implies \\text{return } 3`,
          sequence: seqFromStr(s, (_, idx) => ({
            sub: idx === 0 ? 'mx钉死' : idx === n - 1 ? 'mn钉死' : `[${idx}]`,
            tone: idx === 0 || idx === n - 1 ? 'pink' : 'emerald',
          })),
          cards: [metricCard('最少操作次数', '3', 'emerald', '三步真子串排序')],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: '3', tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3872 替换最多一个元素后的最长等差子数组
// ---------------------------------------------------------------------------
const spec3872: V2ProblemSpec = {
  id: 3872,
  archetype: '等差游程桥接',
  triggerCue:
    '看到「至多替换一个元素为任意整数，求最长等差连续子数组」，优先想到**前后缀等差游程 `L / R` + 替换位三类枚举**：内部桥接要求邻居差为偶数且左右公差恰好等于 $d = (a_{i+1}-a_{i-1})/2$。',
  summary:
    '线性预处理以各位置结尾/开头的最长等差段 `L` 与 `R`；枚举替换点 `i` 合并三类候选：不替换、作端点延 $+1$、以及内部偶差公差匹配桥接 `left + 1 + right`。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举起止区间 $[l, r]$ 与替换点 $p$ 为何超时？',
      lead: '三层枚举起点、终点与替换位并检验等差需要 $O(n^3)$ 时间；即便枚举替换点后扫描也需 $O(n^2)$，无法通过 $n \\le 10^5$。',
      bullets: [
        '除替换位外，左右两侧各自都是一段原本就连续的等差子数组（游程）。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '内部替换的新值被两侧唯一钉死，必须过奇偶与公差两道关',
      lead: '当替换位 `i` 位于等差段内部时，新值 $v$ 满足 $v - a_{i-1} = a_{i+1} - v = d$，故 $a_{i+1} - a_{i-1}$ 必为偶数且 $d = (a_{i+1} - a_{i-1})/2$。左侧只有当 $a_{i-1} - a_{i-2} = d$ 时才能接上整段 `L[i-1]`，否则仅贡献 $1$ 个元素；右侧对称。',
      bullets: [
        '对比 3738（非递减允许区间内任意取值），等差将桥接值收紧到唯一整数点。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '预处理 `L / R` 等差游程，枚举每个替换位 $O(1)$ 取三类最大',
      lead: '正向求 `L[i]`、反向求 `R[i]`；初值 `ans = max(L)`，枚举替换位 `i` 依次考察端点延伸 `L[i-1]+1`、`R[i+1]+1` 以及内部偶差桥接 `left + 1 + right`。',
      formula:
        '2d = a_{i+1} - a_{i-1}, \\qquad \\text{left} = \\begin{cases}L[i-1], & a_{i-1}-a_{i-2}=d \\\\ 1, & \\text{otherwise}\\end{cases}',
      formulaCaption: '三类候选（不替换、端点替换、内部桥接）全集覆盖所有合法方案且自然 $\\le n$。',
      bullets: [
        '两趟预处理加一趟枚举，总时间 $O(n)$、空间 $O(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '不能直接把 `L[i-1]` 与 `R[i+1]` 相加',
      detail: '必须校验左侧紧邻公差 `nums[i-1] - nums[i-2] == d` 与右侧 `nums[i+2] - nums[i+1] == d`，公差不同时该侧只能贡献 $1$。',
    },
    {
      label: '邻居差为奇数时不能桥接',
      detail: '题目要求替换为整数，若 `nums[i+1] - nums[i-1]` 是奇数则居中值不是整数，只能走端点延伸候选。',
    },
    {
      label: '别漏掉把替换位当端点的候选',
      detail: '例如 `[1, 2, 6, 7]` 把首元素 `1` 改为 `-2` 接在 `[2, 6]` 前端得长度 $3$，需要 `L[i-1] + 1` 与 `R[i+1] + 1` 覆盖。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 `nums`，最多可以将其中一个元素替换为任意整数。返回操作后能够选出的最长**等差连续子数组**的长度。',
    ],
    examples: [
      {
        input: 'nums = [9, 7, 5, 10, 1]',
        output: '5',
        explanation: '将 `nums[3] = 10` 替换为 `3`，整段 `[9, 7, 5, 3, 1]` 构成公差 $-2$ 的等差数组，长度 $5$。',
      },
      {
        input: 'nums = [1, 2, 6, 7]',
        output: '3',
        explanation: '将 `nums[0] = 1` 替换为 `-2`，子数组 `[-2, 2, 6]` 等差，长度 $3$。',
      },
    ],
    constraints: ['$4 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^5$'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 'nums', label: 'nums =', widthClass: 'w-48', placeholder: '9,7,5,10,1' }],
  presets: [
    { id: 'ex1', label: '例1 [9,7,5,10,1]', inputs: { nums: '9,7,5,10,1' }, expectedReturn: '5' },
    { id: 'ex2', label: '例2 [1,2,6,7]', inputs: { nums: '1,2,6,7' }, expectedReturn: '3' },
    { id: 'edge', label: '原等差 [1,3,5,7]', inputs: { nums: '1,3,5,7' }, expectedReturn: '4' },
  ],
  invalidMessage: '请输入 4 到 14 个整数，用逗号分隔，例如 9,7,5,10,1。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func longestArithmetic(nums []int) int {', 'entry'],
        ['    n := len(nums); if n <= 2 { return n }', 'base'],
        ['    L, R := make([]int, n), make([]int, n); L[0], L[1] = 1, 2', 'initL'],
        ['    for i := 2; i < n; i++ { if nums[i]-nums[i-1] == nums[i-1]-nums[i-2] { L[i] = L[i-1] + 1 } else { L[i] = 2 } }', 'loopL'],
        ['    R[n-1], R[n-2] = 1, 2; for i := n - 3; i >= 0; i-- { if nums[i+1]-nums[i] == nums[i+2]-nums[i+1] { R[i] = R[i+1] + 1 } else { R[i] = 2 } }', 'loopR'],
        ['    ans := slices.Max(L)', 'initAns'],
        ['    for i := 0; i < n; i++ {', 'loop'],
        ['        if i >= 1 { ans = max(ans, L[i-1]+1) }; if i+1 < n { ans = max(ans, R[i+1]+1) }', 'edgeCand'],
        ['        if 1 <= i && i <= n-2 && (nums[i+1]-nums[i-1])%2 == 0 {', 'evenCheck'],
        ['            d := (nums[i+1] - nums[i-1]) / 2; left, right := 1, 1', 'calcD'],
        ['            if i >= 2 && nums[i-1]-nums[i-2] == d { left = L[i-1] }', 'checkLeft'],
        ['            if i+2 < n && nums[i+2]-nums[i+1] == d { right = R[i+1] }', 'checkRight'],
        ['            ans = max(ans, left+1+right)', 'bridge'],
        ['        }', 'endEven'],
        ['    }', 'endLoop'],
        ['    return ans', 'return'],
        ['}', 'close'],
      ],
      ['loopL', 'loopR', 'edgeCand', 'bridge', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def longestArithmetic(self, nums: List[int]) -> int:', 'entry'],
        ['        n = len(nums)', 'base'],
        ['        if n <= 2: return n', 'baseRet'],
        ['        L, R = [1] * n, [1] * n; L[1] = R[n - 2] = 2', 'initL'],
        ['        for i in range(2, n): L[i] = L[i - 1] + 1 if nums[i] - nums[i - 1] == nums[i - 1] - nums[i - 2] else 2', 'loopL'],
        ['        for i in range(n - 3, -1, -1): R[i] = R[i + 1] + 1 if nums[i + 1] - nums[i] == nums[i + 2] - nums[i + 1] else 2', 'loopR'],
        ['        ans = max(L)', 'initAns'],
        ['        for i in range(n):', 'loop'],
        ['            if i >= 1: ans = max(ans, L[i - 1] + 1)', 'edgeCand'],
        ['            if i + 1 < n: ans = max(ans, R[i + 1] + 1)', 'edgeRight'],
        ['            if 1 <= i <= n - 2 and (nums[i + 1] - nums[i - 1]) % 2 == 0:', 'evenCheck'],
        ['                d = (nums[i + 1] - nums[i - 1]) // 2', 'calcD'],
        ['                left = L[i - 1] if i >= 2 and nums[i - 1] - nums[i - 2] == d else 1', 'checkLeft'],
        ['                right = R[i + 1] if i + 2 < n and nums[i + 2] - nums[i + 1] == d else 1', 'checkRight'],
        ['                ans = max(ans, left + 1 + right)', 'bridge'],
        ['        return ans', 'return'],
      ],
      ['loopL', 'loopR', 'edgeCand', 'bridge', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int longestArithmetic(vector<int>& nums) {', 'entry'],
        ['        int n = nums.size(); if (n <= 2) return n;', 'base'],
        ['        vector<int> L(n, 1), R(n, 1); L[1] = R[n - 2] = 2;', 'initL'],
        ['        for (int i = 2; i < n; i++) L[i] = (nums[i] - nums[i - 1] == nums[i - 1] - nums[i - 2]) ? L[i - 1] + 1 : 2;', 'loopL'],
        ['        for (int i = n - 3; i >= 0; i--) R[i] = (nums[i + 1] - nums[i] == nums[i + 2] - nums[i + 1]) ? R[i + 1] + 1 : 2;', 'loopR'],
        ['        int ans = *max_element(L.begin(), L.end());', 'initAns'],
        ['        for (int i = 0; i < n; i++) {', 'loop'],
        ['            if (i >= 1) ans = max(ans, L[i - 1] + 1); if (i + 1 < n) ans = max(ans, R[i + 1] + 1);', 'edgeCand'],
        ['            if (1 <= i && i <= n - 2 && (nums[i + 1] - nums[i - 1]) % 2 == 0) {', 'evenCheck'],
        ['                int d = (nums[i + 1] - nums[i - 1]) / 2;', 'calcD'],
        ['                int left = (i >= 2 && nums[i - 1] - nums[i - 2] == d) ? L[i - 1] : 1;', 'checkLeft'],
        ['                int right = (i + 2 < n && nums[i + 2] - nums[i + 1] == d) ? R[i + 1] : 1;', 'checkRight'],
        ['                ans = max(ans, left + 1 + right);', 'bridge'],
        ['            }', 'endEven'],
        ['        }', 'endLoop'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['loopL', 'loopR', 'edgeCand', 'bridge', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int longestArithmetic(int[] nums) {', 'entry'],
        ['        int n = nums.length; if (n <= 2) return n;', 'base'],
        ['        int[] L = new int[n], R = new int[n]; L[0] = R[n - 1] = 1; L[1] = R[n - 2] = 2;', 'initL'],
        ['        for (int i = 2; i < n; i++) L[i] = (nums[i] - nums[i - 1] == nums[i - 1] - nums[i - 2]) ? L[i - 1] + 1 : 2;', 'loopL'],
        ['        for (int i = n - 3; i >= 0; i--) R[i] = (nums[i + 1] - nums[i] == nums[i + 2] - nums[i + 1]) ? R[i + 1] + 1 : 2;', 'loopR'],
        ['        int ans = 0; for (int x : L) ans = Math.max(ans, x);', 'initAns'],
        ['        for (int i = 0; i < n; i++) {', 'loop'],
        ['            if (i >= 1) ans = Math.max(ans, L[i - 1] + 1); if (i + 1 < n) ans = Math.max(ans, R[i + 1] + 1);', 'edgeCand'],
        ['            if (1 <= i && i <= n - 2 && (nums[i + 1] - nums[i - 1]) % 2 == 0) {', 'evenCheck'],
        ['                int d = (nums[i + 1] - nums[i - 1]) / 2;', 'calcD'],
        ['                int left = (i >= 2 && nums[i - 1] - nums[i - 2] == d) ? L[i - 1] : 1;', 'checkLeft'],
        ['                int right = (i + 2 < n && nums[i + 2] - nums[i + 1] == d) ? R[i + 1] : 1;', 'checkRight'],
        ['                ans = Math.max(ans, left + 1 + right);', 'bridge'],
        ['            }', 'endEven'],
        ['        }', 'endLoop'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['loopL', 'loopR', 'edgeCand', 'bridge', 'return']
    ),
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 3, maxLen: 14, minVal: -100000, maxVal: 100000 });
    if (!nums) return [];

    const n = nums.length;
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '延伸候选', tone: 'sky' },
      { label: '枚举替换位 i', tone: 'pink' },
      { label: '桥接 / 最优等差段', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 ${fmtArr(nums)}，预处理前后缀等差游程 \`L / R\` 后枚举替换位置。`,
          vars: [{ name: 'nums', value: fmtArr(nums), changed: true }],
        },
        {
          equationLabel: '函数入口',
          equationTex: `n = ${n},\\quad 2d = a_{i+1} - a_{i-1}`,
          sequence: seqFromNums(nums),
          cards: [metricCard('数组长度', String(n), 'sky')],
        },
        { legend }
      )
    );

    const L = new Array<number>(n).fill(1);
    L[1] = 2;
    for (let i = 2; i < n; i++) {
      L[i] = nums[i] - nums[i - 1] === nums[i - 1] - nums[i - 2] ? L[i - 1] + 1 : 2;
    }
    const R = new Array<number>(n).fill(1);
    R[n - 2] = 2;
    for (let i = n - 3; i >= 0; i--) {
      R[i] = nums[i + 1] - nums[i] === nums[i + 2] - nums[i + 1] ? R[i + 1] + 1 : 2;
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'PHASE1',
          stageLabel: '计算 L / R',
          lineKey: 'loopR',
          inlay: `L=${fmtArr(L)}, R=${fmtArr(R)}`,
          caption: `求得以各位置结尾的等差游程 $\\text{L} = ${fmtArr(L)}$ 与开头的等差游程 $\\text{R} = ${fmtArr(R)}$。`,
          vars: [
            { name: 'L', value: fmtArr(L), changed: true, tone: 'sky' },
            { name: 'R', value: fmtArr(R), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '前后缀等差游程',
          equationTex: `L = ${fmtArr(L)},\\quad R = ${fmtArr(R)}`,
          sequence: seqFromNums(nums, (_, idx) => ({ sub: `${L[idx]}/${R[idx]}`, tone: 'sky' })),
          cards: [
            metricCard('L (左游程)', fmtArr(L), 'sky'),
            metricCard('R (右游程)', fmtArr(R), 'sky'),
          ],
        },
        { legend }
      )
    );

    let ans = Math.max(...L);
    let bestSpan: [number, number] = [0, ans - 1];
    for (let i = 0; i < n; i++) {
      if (L[i] === ans) {
        bestSpan = [i - ans + 1, i];
        break;
      }
    }

    for (let i = 0; i < n; i++) {
      const endLeft = i >= 1 ? L[i - 1] + 1 : 1;
      const endRight = i + 1 < n ? R[i + 1] + 1 : 1;
      let localBest = Math.max(endLeft, endRight);
      let bridged = false;
      let dVal: number | null = null;
      let leftLen = 1;
      let rightLen = 1;

      if (i >= 1 && i <= n - 2 && (nums[i + 1] - nums[i - 1]) % 2 === 0) {
        dVal = (nums[i + 1] - nums[i - 1]) / 2;
        leftLen = i >= 2 && nums[i - 1] - nums[i - 2] === dVal ? L[i - 1] : 1;
        rightLen = i + 2 < n && nums[i + 2] - nums[i + 1] === dVal ? R[i + 1] : 1;
        if (leftLen + 1 + rightLen >= localBest) {
          localBest = leftLen + 1 + rightLen;
          bridged = true;
        }
      }

      const improved = localBest > ans;
      if (improved) {
        ans = localBest;
        if (bridged) bestSpan = [i - leftLen, i + rightLen];
        else if (endLeft >= endRight) bestSpan = [i - (endLeft - 1), i];
        else bestSpan = [i, i + (endRight - 1)];
      }

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `替 i = ${i}`,
            lineKey: bridged ? 'bridge' : 'edgeCand',
            inlay: bridged
              ? `d=${dVal}, 桥接 ${leftLen}+1+${rightLen}=${localBest}`
              : `端点延伸 ${localBest}`,
            caption: bridged
              ? `替换 \`nums[${i}]\` 为 $${nums[i - 1] + dVal!}$（公差 $d = ${dVal}$）：左接 $${leftLen}$、右接 $${rightLen}$，桥接总长 $${localBest}$，\`ans = ${ans}\`。`
              : `替换 \`nums[${i}]\` 作端点延伸得 $${localBest}$（${i >= 1 && i <= n - 2 && dVal === null ? '两侧差为奇数无法桥接' : '端点候选不劣于内部桥接'}），\`ans = ${ans}\`。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'd', value: dVal !== null ? String(dVal) : '奇差' },
              { name: 'cand', value: String(localBest), changed: true, tone: bridged ? 'emerald' : 'sky' },
              { name: 'ans', value: String(ans), changed: improved, tone: 'emerald' },
            ],
          },
          {
            equationLabel: bridged ? `下标 ${i} 桥接 d = ${dVal}` : `下标 ${i} 端点候选`,
            equationTex: bridged
              ? `d = ${dVal} \\implies ${leftLen} + 1 + ${rightLen} = ${localBest}`
              : `\\max(L[${i}-1]+1,\\ R[${i}+1]+1) = ${localBest}`,
            sequence: seqFromNums(nums, (_, idx) => {
              if (idx === i) return { sub: bridged ? `→${nums[i - 1] + dVal!}` : '替换', tone: 'pink', pointer: 'i' };
              if (bridged && idx >= i - leftLen && idx <= i + rightLen) return { sub: `${L[idx]}/${R[idx]}`, tone: 'emerald' };
              return { sub: `${L[idx]}/${R[idx]}` };
            }),
            cards: [
              metricCard('本位最优', String(localBest), bridged ? 'emerald' : 'sky'),
              metricCard('公差 d', dVal !== null ? String(dVal) : '不可整除', 'neutral'),
              metricCard('全局 ans', String(ans), 'emerald'),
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
          caption: `枚举完毕，替换至多一个元素后的最长等差子数组长度为 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '返回答案',
          equationTex: `\\text{return } ${ans}`,
          sequence: seqFromNums(nums, (_, idx) =>
            idx >= bestSpan[0] && idx <= bestSpan[1] ? { tone: 'emerald' } : {}
          ),
          cards: [metricCard('最长等差长度', String(ans), 'emerald', `区间 [${bestSpan[0]}..${bestSpan[1]}]`)],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3884 双端字符匹配
// ---------------------------------------------------------------------------
const spec3884: V2ProblemSpec = {
  id: 3884,
  archetype: '镜像对撞双指针',
  triggerCue:
    '看到「求最小下标 $i$ 使 $s[i] == s[n - i - 1]$」，立刻识别**条件关于中心对称**：对撞双指针只扫左半 $i \\in [0, \\lfloor (n-1)/2 \\rfloor]$，首命中即返回。',
  summary:
    '镜像条件关于中心对称，右半下标永远大于其左半镜像；从 $i = 0$ 扫至中心 $\\lfloor (n-1)/2 \\rfloor$，遇首个 `s[i] == s[n-i-1]` 立即返回，奇数长度中心自反必有解。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '把下标从 $0$ 扫到 $n - 1$ 全部检查一遍为什么多做了一半工作？',
      lead: '全量扫描虽也是 $O(n)$，但当 $i > n - i - 1$ 时比较的仍是前面已经查过的同一对镜像字符，且右半下标必然更劣。',
      bullets: [
        '如果左半所有镜像对都不等，右半同样不可能突然相等。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '奇偶长度的本质差异在于中心自反位',
      lead: '当 $n$ 为奇数时，中心下标 $c = (n-1)/2$ 满足 $c = n - c - 1$，因此 $s[c] == s[c]$ 恒成立，奇数长度串永远不会返回 `-1`；只有偶数长度串才可能无解。',
      bullets: [
        '循环上界必须写成 `i <= (n - 1) / 2`（含中心），否则奇数串会漏掉兜底的中心位。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '对撞收拢只扫左半，$O(n/2)$ 比较直达最小命中下标',
      lead: '令左指针 $i$ 从 $0$ 增至 $\\lfloor (n-1)/2 \\rfloor$，隐式右指针 $j = n - i - 1$ 对称收缩；首次满足 `s[i] == s[j]` 直接返回 `i`，否则返回 `-1`。',
      formula:
        'i \\in \\bigl[0,\\, \\lfloor (n-1)/2 \\rfloor\\bigr], \\qquad s[i] = s[n - i - 1] \\implies \\text{return } i',
      formulaCaption: '本题是回文判定的松弛版：回文要求全部镜像对相等，本题只需找到第一对。',
      bullets: [
        '时间复杂度 $O(n)$（比较次数减半），额外空间 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '循环上界切勿写成 `i < n / 2`',
      detail: '对奇数长度串如 `"abc"`（$n = 3$），`n / 2 = 1` 会漏检中心下标 `1` 而错误返回 `-1`。',
    },
    {
      label: '偶数长度串确实可能返回 `-1`',
      detail: '偶数串没有自反中心位，如 `"abcdab"` 三对镜像均不等，必须返回 `-1`。',
    },
    {
      label: '单字符 `n = 1` 自动命中 $0$',
      detail: '上界 `(1 - 1) / 2 = 0` 会检查 `s[0] == s[0]` 并立即返回 `0`，无需特判。',
    },
  ],
  statement: {
    description: [
      '给你一个长度为 `n` 的小写英文字母字符串 `s`，返回最小的下标 `i`，使得 `s[i] == s[n - i - 1]`；如果不存在返回 `-1`。',
    ],
    examples: [
      { input: 's = "abcacbd"', output: '1', explanation: '`s[0]=a != s[6]=d`，而 `s[1]=b == s[5]=b`，返回 $1$。' },
      { input: 's = "abc"', output: '1', explanation: '中心下标 $1$ 与自身配对，`s[1] == s[1]`，返回 $1$。' },
      { input: 's = "abcdab"', output: '-1', explanation: '三对镜像位置字符均不相同，返回 `-1`。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 100$', '`s` 仅包含小写英文字母'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 's', label: 's =', widthClass: 'w-36', placeholder: 'abcacbd' }],
  presets: [
    { id: 'ex1', label: '例1 "abcacbd"', inputs: { s: 'abcacbd' }, expectedReturn: '1' },
    { id: 'ex2', label: '奇数中心 "abc"', inputs: { s: 'abc' }, expectedReturn: '1' },
    { id: 'ex3', label: '无解 "abcdab"', inputs: { s: 'abcdab' }, expectedReturn: '-1' },
  ],
  invalidMessage: '请输入长度 1 到 14 的小写字母串，例如 abcacbd。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func firstMatchingChar(s string) int {', 'entry'],
        ['    n := len(s)', 'init'],
        ['    for i := 0; i <= (n-1)/2; i++ {', 'loop'],
        ['        j := n - i - 1', 'mirror'],
        ['        if s[i] == s[j] { return i }', 'check'],
        ['    }', 'endLoop'],
        ['    return -1', 'retNone'],
        ['}', 'close'],
      ],
      ['init', 'check', 'retNone']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def firstMatchingChar(self, s: str) -> int:', 'entry'],
        ['        n = len(s)', 'init'],
        ['        for i in range((n + 1) // 2):', 'loop'],
        ['            j = n - i - 1', 'mirror'],
        ['            if s[i] == s[j]: return i', 'check'],
        ['        return -1', 'retNone'],
      ],
      ['init', 'check', 'retNone']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int firstMatchingChar(string s) {', 'entry'],
        ['        int n = s.size();', 'init'],
        ['        for (int i = 0; i <= (n - 1) / 2; i++) {', 'loop'],
        ['            int j = n - i - 1;', 'mirror'],
        ['            if (s[i] == s[j]) return i;', 'check'],
        ['        }', 'endLoop'],
        ['        return -1;', 'retNone'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['init', 'check', 'retNone']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int firstMatchingChar(String s) {', 'entry'],
        ['        int n = s.length();', 'init'],
        ['        for (int i = 0; i <= (n - 1) / 2; i++) {', 'loop'],
        ['            int j = n - i - 1;', 'mirror'],
        ['            if (s.charAt(i) == s.charAt(j)) return i;', 'check'],
        ['        }', 'endLoop'],
        ['        return -1;', 'retNone'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['init', 'check', 'retNone']
    ),
  ],
  generateTrace(inputs) {
    const s = parseLowerString(inputs.s, { minLen: 1, maxLen: 14 });
    if (!s) return [];

    const n = s.length;
    const limit = Math.floor((n - 1) / 2);
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前镜像对 (i, j)', tone: 'sky' },
      { label: '镜像不相等', tone: 'pink' },
      { label: '首个命中镜像对', tone: 'emerald' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入字符串 \`"${s}"\`（长 $${n}$），只扫左半 $i \\in [0, ${limit}]$ 寻找首个满足 $s[i] = s[n - i - 1]$ 的下标。`,
          vars: [
            { name: 's', value: fmtStr(s), changed: true },
            { name: 'n', value: String(n) },
          ],
        },
        {
          equationLabel: '函数入口',
          equationTex: `i \\in [0,\\ ${limit}],\\quad j = ${n - 1} - i`,
          sequence: seqFromStr(s),
          cards: [metricCard('扫描上界 (n-1)/2', String(limit), 'sky')],
        },
        { legend }
      )
    );

    for (let i = 0; i <= limit; i++) {
      const j = n - i - 1;
      const match = s[i] === s[j];
      frames.push(
        makeLinearFrame(
          {
            stage: match ? 'RETURN' : 'ITER',
            stageLabel: match ? '返回' : `i = ${i}`,
            lineKey: 'check',
            inlay: `s[${i}]='${s[i]}' ${match ? '==' : '!='} s[${j}]='${s[j]}'`,
            caption: match
              ? `镜像位 \`s[${i}] = '${s[i]}'\` 与 \`s[${j}] = '${s[j]}'\` 相等${i === j ? '（奇数中心自反命中）' : ''}，立即返回最小下标 $${i}$。`
              : `镜像位 \`s[${i}] = '${s[i]}'\` 与 \`s[${j}] = '${s[j]}'\` 不等，双指针继续向中心收拢。`,
            vars: [
              { name: 'i', value: String(i), changed: true },
              { name: 'j', value: String(j), changed: true },
              { name: 's[i]', value: `'${s[i]}'` },
              { name: 's[j]', value: `'${s[j]}'` },
            ],
            ...(match ? { returnValue: String(i) } : {}),
          },
          {
            equationLabel: match ? '首个镜像匹配成功' : `比较镜像对 (${i}, ${j})`,
            equationTex: `s[${i}] = \\text{'${s[i]}'} ${match ? '=' : '\\ne'} s[${j}] = \\text{'${s[j]}'}${match ? ` \\implies \\text{return } ${i}` : ''}`,
            sequence: seqFromStr(s, (_, idx) => {
              if (idx === i && idx === j) return { tone: 'emerald', pointer: 'i=j' };
              if (idx === i) return { tone: match ? 'emerald' : 'pink', pointer: 'i' };
              if (idx === j) return { tone: match ? 'emerald' : 'pink', pointer: 'j' };
              return {};
            }),
            cards: [
              metricCard(`s[${i}]`, `'${s[i]}'`, match ? 'emerald' : 'pink'),
              metricCard(`s[${j}]`, `'${s[j]}'`, match ? 'emerald' : 'pink'),
            ],
            isReturn: match,
          },
          { legend, badges: [{ label: match ? 'return' : 'i,j', value: match ? String(i) : `${i},${j}`, tone: match ? 'emerald' : 'pink' }] }
        )
      );
      if (match) return frames;
    }

    frames.push(
      makeLinearFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'retNone',
          inlay: 'return -1',
          caption: '左半所有镜像对均不相等（偶数长度无中心自反位），返回 `-1`。',
          vars: [{ name: 'return', value: '-1', changed: true, tone: 'pink' }],
          returnValue: '-1',
        },
        {
          equationLabel: '无匹配镜像位',
          equationTex: '\\text{return } -1',
          sequence: seqFromStr(s, () => ({ tone: 'neutral' })),
          cards: [metricCard('最终结果', '-1', 'pink', '偶数串无对称相等')],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: '-1', tone: 'pink' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #3886 可排序整数求和
// ---------------------------------------------------------------------------
const spec3886: V2ProblemSpec = {
  id: 3886,
  archetype: '因数分块环形判定',
  triggerCue:
    '看到「按 $n$ 的因数 $k$ 等长分块、每块独立循环移位使整数组非递减」，立刻锁定**终态必为 `sorted(nums)`**：每块只需同时满足「多重集等于目标段」且「环形下降点 $\\le 1$」。',
  summary:
    '预计算全局排序数组 `s = sorted(nums)`，枚举 $n$ 的每个因数 $k$；逐块检查「块内排序等于 `s` 对应段」且「含首尾环绕边的下降次数 $\\le 1$」，全块通过则累加 $k$。',
  timeTex: 'O(n \\log n \\cdot d(n))',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '对每块枚举全部 $k$ 种旋转并与排序段逐一比对为何超时？',
      lead: '当 $k = n$ 时单块就需要枚举 $n$ 次旋转、每次 $O(n)$ 比较，时间退化到 $O(n^2 \\cdot d(n))$，在 $n = 10^5$ 下必然超时。',
      bullets: [
        '块内循环移动既不跨块也不增删元素，因此操作后的最终非递减数组唯一固定为 `s = sorted(nums)`。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '一块能循环转成有序 $\\iff$ 多重集对得上且环形下降点 $\\le 1$',
      lead: '把长度为 $k$ 的块首尾相接成环，任意一次旋转都等价于切断 $k$ 条相邻边中的一条。要使展开后非递减，剩余 $k - 1$ 条边都不能下降，因此环上满足 `b[j] > b[(j+1) % k]` 的下降边至多有 $1$ 条；再配合 `sorted(b) == s[i..i+k)` 即可充要判定。',
      bullets: [
        '两个条件缺一不可：缺多重集会放过跨块错位，缺环形下降点（尤其是首尾边 `b[k-1] > b[0]`）会误放 `[1, 3, 2]`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '枚举因数 $k$ 逐块检验早退，$O(n \\log n \\cdot d(n))$ 高效求和',
      lead: '预处理 `s = sorted(nums)`，对每个整除 $n$ 的 $k$ 分块验证多重集相等与环形下降点数 $\\le 1$；任何一块失败即提前终止该因数，全部通过则 `ans += k`。',
      formula:
        '\\forall \\text{块 } b:\\quad \\text{sorted}(b) = s[i..i+k) \\;\\land\\; \\sum_{j=0}^{k-1} \\bigl[b[j] > b[(j+1)\\bmod k]\\bigr] \\le 1',
      formulaCaption: '$n \\le 10^5$ 时因数个数 $d(n) \\le 128$，配合失败早退实测毫秒级完成。',
      bullets: [
        '数组已有序时全部因数均通过，答案即为因数和 $\\sigma(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '别漏掉首尾环绕边 `b[k-1] > b[0]`',
      detail: '例如 `[1, 3, 2]` 线性看只有 `3 > 2` 一处下降，加上环绕边 `2 > 1` 共 $2$ 处下降，任何旋转都无法有序。',
    },
    {
      label: '多重集相等不可省略',
      detail: '块内即使本身升序（环形下降点 $\\le 1$），若块与块之间元素归属错位（如 `[4, 5, 1, 2]` 分 $k=2$）仍不可排序。',
    },
    {
      label: '只统计 $n$ 的正因数',
      detail: '必须保证 `n % k == 0`，且 $k = 1$ 时可排序等价于原数组本身已经非递减。',
    },
  ],
  statement: {
    description: [
      '给你一个长度为 `n` 的整数数组 `nums`。若正整数 `k` 整除 `n`，且将 `nums` 划分为若干长度为 `k` 的连续块后，独立循环移位每块能使整数组变为非递减，则称 `k` 为**可排序整数**。',
      '返回所有可排序整数 `k` 之和。',
    ],
    examples: [
      { input: 'nums = [3, 1, 2]', output: '3', explanation: '因数 $1$ 无法排序，因数 $3$ 左移一次得 `[1, 2, 3]`，和为 $3$。' },
      { input: 'nums = [7, 6, 5]', output: '0', explanation: '因数 $1$ 与 $3$ 均无法经循环移位变为非递减，返回 $0$。' },
      { input: 'nums = [5, 8]', output: '3', explanation: '原数组已有序，因数 $1$ 和 $2$ 均可排序，和为 $1 + 2 = 3$。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^5$'],
  },
  engine: 'array-linear',
  inputFields: [{ key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '3,1,2' }],
  presets: [
    { id: 'ex1', label: '例1 [3,1,2]', inputs: { nums: '3,1,2' }, expectedReturn: '3' },
    { id: 'ex2', label: '例2 [7,6,5]', inputs: { nums: '7,6,5' }, expectedReturn: '0' },
    { id: 'ex3', label: '有序 [5,8]', inputs: { nums: '5,8' }, expectedReturn: '3' },
  ],
  invalidMessage: '请输入 1 到 12 个正整数，用逗号分隔，例如 3,1,2。',
  codeSpecs: [
    buildLangSpec(
      'go',
      'solution.go',
      'GO',
      [
        ['func sortableIntegers(nums []int) int {', 'entry'],
        ['    n := len(nums); s := append([]int(nil), nums...); sort.Ints(s)', 'initSort'],
        ['    ans := 0', 'initAns'],
        ['    for k := 1; k <= n; k++ {', 'kLoop'],
        ['        if n%k != 0 { continue }', 'divCheck'],
        ['        ok := true', 'kStart'],
        ['        for i := 0; i < n && ok; i += k {', 'blkLoop'],
        ['            if !sameMultiset(nums[i:i+k], s[i:i+k]) || cyclicDesc(nums[i:i+k]) > 1 { ok = false }', 'blkCheck'],
        ['        }', 'endBlk'],
        ['        if ok { ans += k }', 'addK'],
        ['    }', 'endK'],
        ['    return ans', 'return'],
        ['}', 'close'],
      ],
      ['initSort', 'blkCheck', 'addK', 'return']
    ),
    buildLangSpec(
      'python',
      'solution.py',
      'PY',
      [
        'class Solution:',
        ['    def sortableIntegers(self, nums: List[int]) -> int:', 'entry'],
        ['        n, s, ans = len(nums), sorted(nums), 0', 'initSort'],
        ['        for k in range(1, n + 1):', 'kLoop'],
        ['            if n % k != 0: continue', 'divCheck'],
        ['            ok = True', 'kStart'],
        ['            for i in range(0, n, k):', 'blkLoop'],
        ['                blk = nums[i:i + k]', 'blkSlice'],
        ['                if sorted(blk) != s[i:i + k] or sum(blk[j] > blk[(j + 1) % k] for j in range(k)) > 1: ok = False; break', 'blkCheck'],
        ['            if ok: ans += k', 'addK'],
        ['        return ans', 'return'],
      ],
      ['initSort', 'blkCheck', 'addK', 'return']
    ),
    buildLangSpec(
      'cpp',
      'solution.cpp',
      'C++',
      [
        'class Solution {',
        'public:',
        ['    int sortableIntegers(vector<int>& nums) {', 'entry'],
        ['        int n = nums.size(); vector<int> s = nums; sort(s.begin(), s.end());', 'initSort'],
        ['        int ans = 0;', 'initAns'],
        ['        for (int k = 1; k <= n; k++) {', 'kLoop'],
        ['            if (n % k) continue;', 'divCheck'],
        ['            bool ok = true;', 'kStart'],
        ['            for (int i = 0; i < n && ok; i += k) {', 'blkLoop'],
        ['                if (!sameMultiset(nums, s, i, k) || cyclicDesc(nums, i, k) > 1) ok = false;', 'blkCheck'],
        ['            }', 'endBlk'],
        ['            if (ok) ans += k;', 'addK'],
        ['        }', 'endK'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '};',
      ],
      ['initSort', 'blkCheck', 'addK', 'return']
    ),
    buildLangSpec(
      'java',
      'Solution.java',
      'JAVA',
      [
        'class Solution {',
        ['    public int sortableIntegers(int[] nums) {', 'entry'],
        ['        int n = nums.length; int[] s = nums.clone(); Arrays.sort(s);', 'initSort'],
        ['        int ans = 0;', 'initAns'],
        ['        for (int k = 1; k <= n; k++) {', 'kLoop'],
        ['            if (n % k != 0) continue;', 'divCheck'],
        ['            boolean ok = true;', 'kStart'],
        ['            for (int i = 0; i < n && ok; i += k) {', 'blkLoop'],
        ['                if (!sameMultiset(nums, s, i, k) || cyclicDesc(nums, i, k) > 1) ok = false;', 'blkCheck'],
        ['            }', 'endBlk'],
        ['            if (ok) ans += k;', 'addK'],
        ['        }', 'endK'],
        ['        return ans;', 'return'],
        ['    }', 'closeFn'],
        '}',
      ],
      ['initSort', 'blkCheck', 'addK', 'return']
    ),
  ],
  generateTrace(inputs) {
    const nums = parseIntArray(inputs.nums, { minLen: 1, maxLen: 12, minVal: 1, maxVal: 100000 });
    if (!nums) return [];

    const n = nums.length;
    const sorted = [...nums].sort((a, b) => a - b);
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '检验通过的块/因数', tone: 'emerald' },
      { label: '检验失败（多重集/下降点>1）', tone: 'pink' },
      { label: '目标排序序列', tone: 'sky' },
    ];

    frames.push(
      makeLinearFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}`,
          caption: `传入数组 ${fmtArr(nums)}，枚举 $n = ${n}$ 的全部因数 $k$ 并检验分块循环可排序性。`,
          vars: [{ name: 'nums', value: fmtArr(nums), changed: true }],
        },
        {
          equationLabel: '函数入口',
          equationTex: `n = ${n},\\quad \\text{目标终态 } s = \\text{sorted}(\\text{nums})`,
          sequence: seqFromNums(nums),
          cards: [metricCard('数组长度 n', String(n), 'sky')],
        },
        { legend }
      )
    );

    frames.push(
      makeLinearFrame(
        {
          stage: 'INIT',
          stageLabel: '预排序终态',
          lineKey: 'initSort',
          inlay: `s = ${fmtArr(sorted)}`,
          caption: `预计算唯一合法终态 $s = ${fmtArr(sorted)}$，初始化累加器 \`ans = 0\`。`,
          vars: [
            { name: 's', value: fmtArr(sorted), changed: true, tone: 'sky' },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        {
          equationLabel: '锁定唯一终态 s',
          equationTex: `s = ${fmtArr(sorted)}`,
          sequence: seqFromNums(sorted, () => ({ sub: '目标', tone: 'sky' })),
          cards: [
            metricCard('终态 s', fmtArr(sorted), 'sky'),
            metricCard('累计 ans', '0', 'emerald'),
          ],
        },
        { legend }
      )
    );

    let ans = 0;
    const passedKs: number[] = [];

    for (let k = 1; k <= n; k++) {
      if (n % k !== 0) continue;
      let ok = true;
      let failReason = '';
      let failStart = -1;

      for (let i = 0; i < n; i += k) {
        const blk = nums.slice(i, i + k);
        const blkSorted = [...blk].sort((a, b) => a - b);
        const target = sorted.slice(i, i + k);
        const sameSet = blkSorted.every((v, idx) => v === target[idx]);
        let desc = 0;
        for (let j = 0; j < k; j++) {
          if (blk[j] > blk[(j + 1) % k]) desc++;
        }
        if (!sameSet || desc > 1) {
          ok = false;
          failStart = i;
          failReason = !sameSet ? `块 [${i}..${i + k - 1}] 多重集与目标段不等` : `块 [${i}..${i + k - 1}] 环形下降点 = ${desc} > 1`;
          break;
        }
      }

      if (ok) {
        ans += k;
        passedKs.push(k);
      }

      frames.push(
        makeLinearFrame(
          {
            stage: 'ITER',
            stageLabel: `因数 k = ${k}`,
            lineKey: ok ? 'addK' : 'blkCheck',
            inlay: ok ? `k=${k} 通过 -> ans=${ans}` : `k=${k} 失败 (${failReason})`,
            caption: ok
              ? `检查因数 $k = ${k}$（共 $${n / k}$ 块）：每块多重集匹配且环形下降点 $\\le 1$，累加得 \`ans = ${ans}\`。`
              : `检查因数 $k = ${k}$ 失败：${failReason}，跳过该因数。`,
            vars: [
              { name: 'k', value: String(k), changed: true },
              { name: 'ok', value: String(ok), changed: true, tone: ok ? 'emerald' : 'pink' },
              { name: 'ans', value: String(ans), changed: ok, tone: 'emerald' },
            ],
          },
          {
            equationLabel: `检验因数 k = ${k}`,
            equationTex: ok
              ? `k = ${k}\\ \\text{可排序} \\implies \\text{ans} \\mathrel{+}= ${k} = ${ans}`
              : `k = ${k}\\ \\text{不可排序}`,
            sequence: seqFromNums(nums, (_, idx) => {
              const blkId = Math.floor(idx / k);
              if (!ok && idx >= failStart && idx < failStart + k) {
                return { sub: `块${blkId}✗`, tone: 'pink', pointer: idx === failStart ? '错块' : undefined };
              }
              return { sub: `块${blkId}`, tone: ok ? 'emerald' : 'neutral' };
            }),
            cards: [
              metricCard('当前因数 k', String(k), ok ? 'emerald' : 'pink', ok ? '全部块通过' : failReason),
              metricCard('已通过因数', fmtArr(passedKs), 'emerald'),
              metricCard('累计 ans', String(ans), 'emerald'),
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
          caption: `全部因数检验完毕，可排序整数为 ${fmtArr(passedKs)}，总和为 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '返回可排序整数和',
          equationTex: `\\text{return } ${ans}`,
          sequence: seqFromNums(nums, () => ({ tone: ans > 0 ? 'emerald' : 'pink' })),
          cards: [
            metricCard('可排序因数集合', fmtArr(passedKs), ans > 0 ? 'emerald' : 'pink'),
            metricCard('最终总和', String(ans), ans > 0 ? 'emerald' : 'pink'),
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: ans > 0 ? 'emerald' : 'pink' }] }
      )
    );

    return frames;
  },
};

export const groupCSpecs: Record<number, V2ProblemSpec> = {
  3738: spec3738,
  3863: spec3863,
  3872: spec3872,
  3884: spec3884,
  3886: spec3886,
};
