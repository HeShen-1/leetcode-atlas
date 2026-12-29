import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import type { LinearChipItem } from '../../../../components/flagships/engines/MathStateStage';
import { fmtArray, invalidFrame, makeMathVisual, parseIntList, parseIntValue } from './helpers.ts';

/* ============================================================================
 * 486. 预测赢家 (Predict the Winner) — Interval Game Minimax DP
 * ============================================================================ */

const CODE_486: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 10, 13],
    lineMap: { entry: 1, init: 5, iter: 10, return: 13 },
    code: `func predictTheWinner(nums []int) bool {
    n := len(nums)
    dp := make([][]int, n)
    for i := range dp {
        dp[i] = make([]int, n); dp[i][i] = nums[i]
    }
    for length := 2; length <= n; length++ {
        for i := 0; i+length <= n; i++ {
            j := i + length - 1
            dp[i][j] = max(nums[i]-dp[i+1][j], nums[j]-dp[i][j-1])
        }
    }
    return dp[0][n-1] >= 0
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 9, 10],
    lineMap: { entry: 1, init: 5, iter: 9, return: 10 },
    code: `def predictTheWinner(nums: list[int]) -> bool:
    n = len(nums)
    dp = [[0] * n for _ in range(n)]
    for i in range(n):
        dp[i][i] = nums[i]
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            dp[i][j] = max(nums[i] - dp[i + 1][j], nums[j] - dp[i][j - 1])
    return dp[0][n - 1] >= 0`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 8, 11],
    lineMap: { entry: 1, init: 4, iter: 8, return: 11 },
    code: `bool predictTheWinner(vector<int>& nums) {
    int n = nums.size();
    vector<vector<int>> dp(n, vector<int>(n, 0));
    for (int i = 0; i < n; ++i) dp[i][i] = nums[i];
    for (int len = 2; len <= n; ++len) {
        for (int i = 0; i + len <= n; ++i) {
            int j = i + len - 1;
            dp[i][j] = max(nums[i] - dp[i + 1][j], nums[j] - dp[i][j - 1]);
        }
    }
    return dp[0][n - 1] >= 0;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [4, 8, 11],
    lineMap: { entry: 1, init: 4, iter: 8, return: 11 },
    code: `public boolean predictTheWinner(int[] nums) {
    int n = nums.length;
    int[][] dp = new int[n][n];
    for (int i = 0; i < n; i++) dp[i][i] = nums[i];
    for (int len = 2; len <= n; len++) {
        for (int i = 0; i + len <= n; i++) {
            int j = i + len - 1;
            dp[i][j] = Math.max(nums[i] - dp[i + 1][j], nums[j] - dp[i][j - 1]);
        }
    }
    return dp[0][n - 1] >= 0;
}`,
  },
];

function generateTrace486(inputs: Record<string, string>): V2TraceFrame[] {
  const nums = parseIntList(inputs.nums ?? '', { minLen: 1, maxLen: 8, minVal: 0, maxVal: 10_000_000 });
  if (!nums) {
    return invalidFrame('请输入 $1 \\le n \\le 8$ 个非负整数（用逗号分隔），例如 `1, 5, 2`。');
  }

  const n = nums.length;
  const dp: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));
  const steps: V2TraceFrame[] = [];

  const buildSeq = (l: number | null, r: number | null, winEnd?: 'left' | 'right'): LinearChipItem[] =>
    nums.map((v, idx) => {
      const inRange = l !== null && r !== null && idx >= l && idx <= r;
      let tone: LinearChipItem['tone'] = inRange ? 'sky' : 'neutral';
      if (l !== null && r !== null) {
        if (winEnd === 'left' && idx === l) tone = 'emerald';
        else if (winEnd === 'right' && idx === r) tone = 'emerald';
      }
      const ptr =
        l === idx && r === idx ? 'l,r' : l === idx ? 'l' : r === idx ? 'r' : undefined;
      return { value: String(v), sub: `i=${idx}`, tone, pointer: ptr };
    });

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `nums = ${fmtArray(nums)}`,
      caption: `读入数组 $\\text{nums} = ${fmtArray(nums)}$（长度 $n = ${n}$），目标求 $\\text{dp}[0][${n - 1}] \\ge 0$ 是否成立。`,
      vars: [
        { name: 'nums', value: fmtArray(nums), changed: true },
        { name: 'n', value: String(n), changed: true },
      ],
    },
    legend: [
      { label: '当前子区间 [l, r]', tone: 'sky' },
      { label: '先手最优端点', tone: 'emerald' },
    ],
    badges: [{ label: 'n', value: String(n), tone: 'neutral' }],
    visual: makeMathVisual('interval-game', {
      equationLabel: '博弈定义',
      equationTex: '\\text{dp}[i][j] = \\max\\bigl(\\text{nums}[i] - \\text{dp}[i+1][j],\\; \\text{nums}[j] - \\text{dp}[i][j-1]\\bigr)',
      sequence: buildSeq(null, null),
      cards: [
        { label: '目标判定', value: `dp[0][${n - 1}] >= 0`, sub: '平局也算玩家 1 赢' },
      ],
    }),
  });

  for (let i = 0; i < n; i++) dp[i][i] = nums[i];
  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '对角线初始化',
      lineKey: 'init',
      inlay: `dp[i][i] = nums[i]`,
      caption: `长度为 $1$ 的子区间只剩一个数，先手直接取走：对所有 $i$ 设 $\\text{dp}[i][i] = \\text{nums}[i]$。`,
      vars: [
        { name: 'diag', value: fmtArray(nums), changed: true, tone: 'sky' },
      ],
    },
    badges: [{ label: 'len', value: '1', tone: 'sky' }],
    visual: makeMathVisual('interval-game', {
      equationLabel: '基线条件',
      equationTex: '\\text{dp}[i][i] = \\text{nums}[i], \\quad 0 \\le i < ' + n,
      sequence: nums.map((v) => ({ value: String(v), sub: `dp=${v}`, tone: 'sky' })),
      cards: nums.slice(0, 6).map((v, idx) => ({
        label: `dp[${idx}][${idx}]`,
        value: String(v),
        tone: 'sky',
      })),
    }),
  });

  for (let len = 2; len <= n; len++) {
    for (let i = 0; i + len <= n; i++) {
      const j = i + len - 1;
      const takeL = nums[i] - dp[i + 1][j];
      const takeR = nums[j] - dp[i][j - 1];
      const best = Math.max(takeL, takeR);
      dp[i][j] = best;
      const winEnd: 'left' | 'right' = takeL >= takeR ? 'left' : 'right';

      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `区间 [${i}, ${j}]`,
          lineKey: 'iter',
          inlay: `dp[${i}][${j}] = max(${takeL}, ${takeR}) = ${best}`,
          caption: `区间 $[${i}, ${j}]$：取左端净差 $${nums[i]} - ${dp[i + 1][j]} = ${takeL}$，取右端净差 $${nums[j]} - ${dp[i][j - 1]} = ${takeR}$，先手选${winEnd === 'left' ? '左端' : '右端'}得 $\\text{dp}[${i}][${j}] = ${best}$。`,
          vars: [
            { name: 'len', value: String(len) },
            { name: '[i, j]', value: `[${i}, ${j}]`, changed: true, tone: 'sky' },
            { name: 'takeLeft', value: String(takeL), tone: winEnd === 'left' ? 'emerald' : 'neutral' },
            { name: 'takeRight', value: String(takeR), tone: winEnd === 'right' ? 'emerald' : 'neutral' },
            { name: `dp[${i}][${j}]`, value: String(best), changed: true, tone: best >= 0 ? 'emerald' : 'pink' },
          ],
        },
        badges: [
          { label: 'len', value: String(len), tone: 'sky' },
          { label: `dp[${i}][${j}]`, value: String(best), tone: best >= 0 ? 'emerald' : 'pink' },
        ],
        visual: makeMathVisual('interval-game', {
          equationLabel: `区间 [${i}, ${j}] 极小化极大`,
          equationTex: `\\text{dp}[${i}][${j}] = \\max(${nums[i]} - (${dp[i + 1][j]}),\\; ${nums[j]} - (${dp[i][j - 1]})) = ${best}`,
          sequence: buildSeq(i, j, winEnd),
          cards: [
            { label: `取左 nums[${i}]`, value: String(takeL), sub: `${nums[i]} - dp[${i + 1}][${j}]`, tone: winEnd === 'left' ? 'emerald' : 'neutral' },
            { label: `取右 nums[${j}]`, value: String(takeR), sub: `${nums[j]} - dp[${i}][${j - 1}]`, tone: winEnd === 'right' ? 'emerald' : 'neutral' },
            { label: `dp[${i}][${j}]`, value: String(best), sub: best >= 0 ? '当前先手不败' : '当前先手落后', tone: best >= 0 ? 'emerald' : 'pink' },
          ],
        }),
      });
    }
  }

  const diff = dp[0][n - 1];
  const ans = diff >= 0;
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ans} (dp[0][${n - 1}] = ${diff})`,
      caption: `全区间最优净分差 $\\text{dp}[0][${n - 1}] = ${diff} ${ans ? '\\ge' : '<'} 0$，玩家 1 ${ans ? '能' : '无法'}获胜，返回 \`${ans}\`。`,
      returnValue: String(ans),
      vars: [
        { name: `dp[0][${n - 1}]`, value: String(diff), tone: ans ? 'emerald' : 'pink' },
        { name: 'return', value: String(ans), changed: true, tone: ans ? 'emerald' : 'pink' },
      ],
    },
    badges: [
      { label: `dp[0][${n - 1}]`, value: String(diff), tone: ans ? 'emerald' : 'pink' },
      { label: 'return', value: String(ans), tone: ans ? 'emerald' : 'pink' },
    ],
    visual: makeMathVisual('interval-game', {
      equationLabel: '最终结论',
      equationTex: `\\text{dp}[0][${n - 1}] = ${diff} ${ans ? '\\ge' : '<'} 0 \\implies \\text{${ans}}`,
      sequence: buildSeq(0, n - 1),
      cards: [
        { label: `dp[0][${n - 1}]`, value: String(diff), sub: '玩家 1 − 玩家 2 净分差', tone: ans ? 'emerald' : 'pink' },
        { label: '返回值', value: String(ans), sub: ans ? '玩家 1 胜或平' : '玩家 2 必胜', tone: ans ? 'emerald' : 'pink' },
      ],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_486: V2ProblemSpec = {
  id: 486,
  archetype: '区间博弈 DP',
  triggerCue: '看到「两人轮流从数组两端取数、双方均最优策略判先手胜负」，优先想到**相对分差区间 DP**，用减号把对手优势翻转为本方劣势。',
  summary: '定义 $\\text{dp}[i][j]$ 为子区间 $[i, j]$ 上当前先手能比对手多拿的最大净分差，按区间长度从小到大递推，最终判断 $\\text{dp}[0][n-1] \\ge 0$。',
  timeTex: 'O(n^2)',
  spaceTex: 'O(n^2)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举每回合选左还是选右为什么是指数级？',
      lead: '每次操作有左右两个分支，直接递归搜索整棵博弈树会产生 $O(2^n)$ 个局面，同时还要追踪玩家 1 和玩家 2 两个分数。',
      bullets: [
        '同一子区间 $[i, j]$ 会被不同取法顺序反复到达，包含大量重叠子问题。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '把「双方各自得分」压缩为单一标量「净分差」',
      lead: '由于零和对抗中一方多得即另一方少得，无需分别记录两位玩家的分数；只定义 $\\text{dp}[i][j]$ 为当前在 $[i, j]$ 上出手的一方能比对手多拿的最大分数差。',
      bullets: [
        '取左端 $\\text{nums}[i]$ 后攻守互换，对手在 $[i+1, j]$ 的最大净优势为 $\\text{dp}[i+1][j]$，因此我方净收益为 $\\text{nums}[i] - \\text{dp}[i+1][j]$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '按区间长度递增填表，减号完成极小化极大翻转',
      lead: '先初始化长度为 $1$ 的对角线 $\\text{dp}[i][i] = \\text{nums}[i]$，再按长度从 $2$ 到 $n$ 递推每个区间 $[i, j]$，在取左端与取右端中取最大值。',
      formula: '\\text{dp}[i][j] = \\max\\bigl(\\text{nums}[i] - \\text{dp}[i+1][j],\\; \\text{nums}[j] - \\text{dp}[i][j-1]\\bigr)',
      formulaCaption: '平局也判定玩家 1 获胜，因此最终条件为 $\\text{dp}[0][n-1] \\ge 0$。',
      bullets: [
        '状态总数 $O(n^2)$，每次转移 $O(1)$，也可滚动压至 $O(n)$ 空间。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '平局算玩家 1 赢',
      detail: '题目规定分数相等时返回 `true`，末尾判定必须是 `dp[0][n-1] >= 0` 而非严格大于 `> 0`。',
    },
    {
      label: '填表顺序必须按长度递增',
      detail: '$\\text{dp}[i][j]$ 依赖左下方的 $\\text{dp}[i+1][j]$ 与左侧的 $\\text{dp}[i][j-1]$；若正序枚举 $i$ 会读取未计算的 $\\text{dp}[i+1][j]$。',
    },
    {
      label: '单元素数组边界',
      detail: '当 $n = 1$ 时长度循环不执行，直接返回 $\\text{dp}[0][0] = \\text{nums}[0] \\ge 0$（恒为 `true`）。',
    },
  ],
  statement: {
    description: [
      '给你一个整数数组 $\\text{nums}$。玩家 1 和玩家 2 轮流从数组的任意一端取走一个数字累加到自己得分中，玩家 1 先手。',
      '假设双方都采取最优策略使自己分数最大化，若玩家 1 的最终得分不少于玩家 2，返回 `true`，否则返回 `false`。',
    ],
    examples: [
      { input: 'nums = [1, 5, 2]', output: 'false', explanation: '无论玩家 1 先选 $1$ 还是 $2$，玩家 2 都能拿到 $5$，玩家 1 最终得 $3$ 分不敌 $5$ 分。' },
      { input: 'nums = [1, 5, 233, 7]', output: 'true', explanation: '玩家 1 先取 $1$，无论玩家 2 取 $5$ 还是 $7$，玩家 1 都能拿到 $233$ 获胜。' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 20$', '$0 \\le \\text{nums}[i] \\le 10^7$'],
  },
  engine: 'interval-game',
  inputFields: [
    { key: 'nums', label: 'nums', widthClass: 'w-44', placeholder: '1, 5, 2', maxLength: 48 },
  ],
  presets: [
    { id: 'ex1', label: '[1, 5, 2]', inputs: { nums: '1, 5, 2' }, expectedReturn: 'false' },
    { id: 'ex2', label: '[1, 5, 233, 7]', inputs: { nums: '1, 5, 233, 7' }, expectedReturn: 'true' },
    { id: 'edge', label: '[5] 单元素', inputs: { nums: '5' }, expectedReturn: 'true' },
  ],
  invalidMessage: '请输入 1 到 8 个非负整数（用逗号分隔）。',
  codeSpecs: CODE_486,
  generateTrace: generateTrace486,
};

/* ============================================================================
 * 877. 石子游戏 (Stone Game) — Parity Coloring O(1) Proof
 * ============================================================================ */

const CODE_877: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [2, 3],
    lineMap: { entry: 1, init: 2, return: 3 },
    code: `func stoneGame(piles []int) bool {
    _ = len(piles) // 偶数堆 + 奇数总和 => 偶/奇下标总和必不等，先手可锁死较大一组
    return true
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [2, 3],
    lineMap: { entry: 1, init: 2, return: 3 },
    code: `def stoneGame(piles: list[int]) -> bool:
    _ = len(piles)  # 偶数堆 + 奇数总和 => 先手可按奇偶下标分组锁死较大一组
    return True`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [2, 3],
    lineMap: { entry: 1, init: 2, return: 3 },
    code: `bool stoneGame(vector<int>& piles) {
    (void)piles.size(); // 偶数堆 + 奇数总和 => 先手可按奇偶下标锁死较大一组
    return true;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [2, 3],
    lineMap: { entry: 1, init: 2, return: 3 },
    code: `public boolean stoneGame(int[] piles) {
    int n = piles.length; // 偶数堆 + 奇数总和 => 先手可按奇偶下标锁死较大一组
    return n > 0;
}`,
  },
];

function generateTrace877(inputs: Record<string, string>): V2TraceFrame[] {
  const piles = parseIntList(inputs.piles ?? '', { minLen: 2, maxLen: 10, minVal: 1, maxVal: 500 });
  if (!piles) {
    return invalidFrame('请输入偶数个正整数（$2 \\le n \\le 10$）且总和为奇数，例如 `5, 3, 4, 5`。');
  }
  const total = piles.reduce((a, b) => a + b, 0);
  if (piles.length % 2 !== 0 || total % 2 === 0) {
    return invalidFrame('本题约束要求堆数 $n$ 为偶数且石子总数为奇数（当前 $n=' + piles.length + '$，总和 $' + total + '$）。');
  }

  let evenSum = 0;
  let oddSum = 0;
  for (let i = 0; i < piles.length; i++) {
    if (i % 2 === 0) evenSum += piles[i];
    else oddSum += piles[i];
  }
  const aliceTakesEven = evenSum > oddSum;

  return [
    {
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n=${piles.length} (偶), sum=${total} (奇)`,
        caption: `读入 $n = ${piles.length}$（偶数）堆石子，总和为 $${total}$（奇数，无平局）。`,
        vars: [
          { name: 'piles', value: fmtArray(piles), changed: true },
          { name: 'n', value: String(piles.length) },
          { name: 'total', value: String(total) },
        ],
      },
      legend: [
        { label: '偶数下标组', tone: 'sky' },
        { label: '奇数下标组', tone: 'pink' },
        { label: 'Alice 必胜组', tone: 'emerald' },
      ],
      badges: [
        { label: 'n', value: `${piles.length} (偶)`, tone: 'sky' },
        { label: 'sum', value: `${total} (奇)`, tone: 'neutral' },
      ],
      visual: makeMathVisual('interval-game', {
        equationLabel: '约束校验',
        equationTex: `n = ${piles.length} \\equiv 0 \\pmod 2, \\qquad \\sum \\text{piles} = ${total} \\equiv 1 \\pmod 2`,
        sequence: piles.map((v, i) => ({
          value: String(v),
          sub: i % 2 === 0 ? `偶[${i}]` : `奇[${i}]`,
          tone: 'neutral',
        })),
        cards: [
          { label: '偶数下标数量', value: String(piles.length / 2) },
          { label: '奇数下标数量', value: String(piles.length / 2) },
        ],
      }),
    },
    {
      debug: {
        stage: 'INIT',
        stageLabel: '奇偶染色分组',
        lineKey: 'init',
        inlay: `evenSum=${evenSum}, oddSum=${oddSum}`,
        caption: `按下标奇偶染色：偶数下标和为 $${evenSum}$，奇数下标和为 $${oddSum}$。因总和为奇数，两者必不等；Alice 首步任选端头即可迫使 Bob 始终只能取${aliceTakesEven ? '奇数' : '偶数'}下标堆。`,
        vars: [
          { name: 'evenSum', value: String(evenSum), changed: true, tone: aliceTakesEven ? 'emerald' : 'sky' },
          { name: 'oddSum', value: String(oddSum), changed: true, tone: !aliceTakesEven ? 'emerald' : 'pink' },
          { name: 'strategy', value: aliceTakesEven ? '锁死偶数下标' : '锁死奇数下标', changed: true, tone: 'emerald' },
        ],
      },
      badges: [
        { label: 'evenSum', value: String(evenSum), tone: aliceTakesEven ? 'emerald' : 'sky' },
        { label: 'oddSum', value: String(oddSum), tone: !aliceTakesEven ? 'emerald' : 'pink' },
      ],
      visual: makeMathVisual('interval-game', {
        equationLabel: '奇偶染色不变量',
        equationTex: `\\sum_{\\text{even}} = ${evenSum} ${aliceTakesEven ? '>' : '<'} \\sum_{\\text{odd}} = ${oddSum} \\implies \\text{Alice 独占${aliceTakesEven ? '偶' : '奇'}下标}`,
        sequence: piles.map((v, i) => {
          const isEven = i % 2 === 0;
          const isWin = isEven === aliceTakesEven;
          return {
            value: String(v),
            sub: isEven ? `偶[${i}]` : `奇[${i}]`,
            tone: isWin ? 'emerald' : isEven ? 'sky' : 'pink',
            pointer:
              i === 0 && aliceTakesEven
                ? '先拿'
                : i === piles.length - 1 && !aliceTakesEven
                  ? '先拿'
                  : undefined,
          };
        }),
        cards: [
          { label: '偶数下标总和', value: String(evenSum), sub: aliceTakesEven ? '较大组 (Alice)' : '较小组 (Bob)', tone: aliceTakesEven ? 'emerald' : 'sky' },
          { label: '奇数下标总和', value: String(oddSum), sub: !aliceTakesEven ? '较大组 (Alice)' : '较小组 (Bob)', tone: !aliceTakesEven ? 'emerald' : 'pink' },
          { label: '净胜分下界', value: `+${Math.abs(evenSum - oddSum)}`, sub: '不依赖后续博弈树', tone: 'emerald' },
        ],
      }),
    },
    {
      debug: {
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: 'return true',
        caption: `Alice 至少可拿 $${Math.max(evenSum, oddSum)}$ 颗石子，严格超过 Bob 的 $${Math.min(evenSum, oddSum)}$ 颗，先手必胜，直接返回 \`true\`。`,
        returnValue: 'true',
        vars: [
          { name: 'Alice >=', value: String(Math.max(evenSum, oddSum)), tone: 'emerald' },
          { name: 'return', value: 'true', changed: true, tone: 'emerald' },
        ],
      },
      badges: [{ label: 'return', value: 'true', tone: 'emerald' }],
      visual: makeMathVisual('interval-game', {
        equationLabel: '结论',
        equationTex: `\\max(${evenSum},\\; ${oddSum}) = ${Math.max(evenSum, oddSum)} > \\frac{${total}}{2} \\implies \\text{true}`,
        sequence: piles.map((v, i) => ({
          value: String(v),
          sub: i % 2 === 0 ? `偶[${i}]` : `奇[${i}]`,
          tone: (i % 2 === 0) === aliceTakesEven ? 'emerald' : 'neutral',
        })),
        cards: [
          { label: 'Alice 必胜保底', value: String(Math.max(evenSum, oddSum)), tone: 'emerald' },
          { label: '返回值', value: 'true', sub: 'O(1) 恒成立', tone: 'emerald' },
        ],
        isReturn: true,
      }),
    },
  ];
}

export const SPEC_877: V2ProblemSpec = {
  id: 877,
  archetype: '博弈不变量与奇偶染色',
  triggerCue: '看到「偶数堆石子、总数为奇数、轮流从两端取整堆」，优先想到**下标奇偶染色不变量**，先手可直接锁死较大一组实现 $O(1)$ 必胜判定。',
  summary: '把下标按奇偶分成两组，偶数长度保证首尾始终异色，奇数总和保证两组总和不等，先手 Alice 总能独占总和更大的一组，故恒返回 `true`。',
  timeTex: 'O(1)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '套用 #486 区间 DP 需要 $O(n^2)$，能否利用额外约束？',
      lead: '直接照搬两端取数的区间 DP 能在 $O(n^2)$ 时间内求出精确分差，但忽略了本题特有的两条强约束：$n$ 为偶数且石子总数为奇数。',
      bullets: [
        '当规则出现高度对称的结构约束时，往往存在直接锁定胜负的博弈不变量。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '下标奇偶染色揭示「先手控色权」',
      lead: '将 $0, 2, \\dots, n-2$ 染为偶色，$1, 3, \\dots, n-1$ 染为奇色。初始两端 $0$ 与 $n-1$ 恰好一偶一奇；Alice 取走任一端后，Bob 面对的两端必为同色，取完后两端又恢复一偶一奇。',
      bullets: [
        'Alice 第一步决定要偶色还是奇色，之后每一步只需顺着 Bob 暴露出的那一端继续取同色即可。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '总和为奇数保证必分胜负，直接返回 `true`',
      lead: '由于全部石子总数为奇数，偶数下标之和与奇数下标之和不可能相等；Alice 只需独占总和较大的一组即严格胜出。',
      formula: '\\max\\Bigl(\\sum_{k=0}^{n/2-1}\\text{piles}[2k],\\; \\sum_{k=0}^{n/2-1}\\text{piles}[2k+1]\\Bigr) > \\frac{1}{2}\\sum_{i=0}^{n-1}\\text{piles}[i]',
      formulaCaption: '无需构建 $O(n^2)$ 表格，恒定 $O(1)$ 返回 `true`。',
      bullets: [
        '若去掉「偶数堆」或「奇数总和」任一条件（如 #486），结论失效，须回到区间 DP。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '切勿把结论误用到奇数长度',
      detail: '如 $[1, 5, 2]$ 长度为 $3$，两端同为偶数下标，先手无法同时控制奇偶分组，实际先手必败。',
    },
    {
      label: '总和为偶数可能出现平局',
      detail: '若两组和相等（如 $[5, 5, 5, 5]$），先手只能保平而非严格获胜；本题靠「总和为奇数」排除了平局。',
    },
  ],
  statement: {
    description: [
      'Alice 和 Bob 轮流从排成一行的偶数堆石子的首端或尾端取走整堆石子，Alice 先手。',
      '已知石子总数为奇数且双方均采取最优策略，判断 Alice 是否必胜。',
    ],
    examples: [
      { input: 'piles = [5, 3, 4, 5]', output: 'true', explanation: '偶数下标和 $5+4=9$ 大于奇数下标和 $3+5=8$，Alice 可先取下标 $0$ 并独占全部偶数堆。' },
      { input: 'piles = [3, 7, 2, 3]', output: 'true', explanation: '奇数下标和 $7+3=10$ 大于偶数下标和 $3+2=5$，Alice 先取末尾即可独占奇数堆。' },
    ],
    constraints: ['$2 \\le \\text{piles.length} \\le 500$', '$\\text{piles.length}$ 为偶数', '$1 \\le \\text{piles}[i] \\le 500$', '$\\sum \\text{piles}[i]$ 为奇数'],
  },
  engine: 'interval-game',
  inputFields: [
    { key: 'piles', label: 'piles', widthClass: 'w-44', placeholder: '5, 3, 4, 5', maxLength: 48 },
  ],
  presets: [
    { id: 'ex1', label: '[5, 3, 4, 5]', inputs: { piles: '5, 3, 4, 5' }, expectedReturn: 'true' },
    { id: 'ex2', label: '[3, 7, 2, 3]', inputs: { piles: '3, 7, 2, 3' }, expectedReturn: 'true' },
    { id: 'edge', label: '[4, 9] 两堆', inputs: { piles: '4, 9' }, expectedReturn: 'true' },
  ],
  invalidMessage: '请输入偶数个正整数（2 到 10 堆）且总和为奇数。',
  codeSpecs: CODE_877,
  generateTrace: generateTrace877,
};

/* ============================================================================
 * 1406. 石子游戏 III (Stone Game III) — Suffix 1D Minimax DP
 * ============================================================================ */

const CODE_1406: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [3, 8, 12, 14],
    lineMap: { entry: 1, init: 3, tryK: 8, commit: 12, return: 14 },
    code: `func stoneGameIII(stoneValue []int) string {
    n := len(stoneValue)
    dp := make([]int, n+1)
    for i := n - 1; i >= 0; i-- {
        best, take := math.MinInt32, 0
        for k := 1; k <= 3 && i+k <= n; k++ {
            take += stoneValue[i+k-1]
            if v := take - dp[i+k]; v > best {
                best = v
            }
        }
        dp[i] = best
    }
    if dp[0] > 0 { return "Alice" }
    if dp[0] < 0 { return "Bob" }
    return "Tie"
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 8, 9, 12],
    lineMap: { entry: 1, init: 3, tryK: 8, commit: 9, return: 12 },
    code: `def stoneGameIII(stoneValue: list[int]) -> str:
    n = len(stoneValue)
    dp = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        best, take = -10**18, 0
        for k in range(1, min(4, n - i + 1)):
            take += stoneValue[i + k - 1]
            best = max(best, take - dp[i + k])
        dp[i] = best
    if dp[0] > 0: return "Alice"
    if dp[0] < 0: return "Bob"
    return "Tie"`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [3, 8, 10, 14],
    lineMap: { entry: 1, init: 3, tryK: 8, commit: 10, return: 14 },
    code: `string stoneGameIII(vector<int>& stoneValue) {
    int n = stoneValue.size();
    vector<int> dp(n + 1, 0);
    for (int i = n - 1; i >= 0; --i) {
        int best = INT_MIN, take = 0;
        for (int k = 1; k <= 3 && i + k <= n; ++k) {
            take += stoneValue[i + k - 1];
            best = max(best, take - dp[i + k]);
        }
        dp[i] = best;
    }
    if (dp[0] > 0) return "Alice";
    if (dp[0] < 0) return "Bob";
    return "Tie";
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 8, 10, 14],
    lineMap: { entry: 1, init: 3, tryK: 8, commit: 10, return: 14 },
    code: `public String stoneGameIII(int[] stoneValue) {
    int n = stoneValue.length;
    int[] dp = new int[n + 1];
    for (int i = n - 1; i >= 0; i--) {
        int best = Integer.MIN_VALUE, take = 0;
        for (int k = 1; k <= 3 && i + k <= n; k++) {
            take += stoneValue[i + k - 1];
            best = Math.max(best, take - dp[i + k]);
        }
        dp[i] = best;
    }
    if (dp[0] > 0) return "Alice";
    if (dp[0] < 0) return "Bob";
    return "Tie";
}`,
  },
];

function generateTrace1406(inputs: Record<string, string>): V2TraceFrame[] {
  const vals = parseIntList(inputs.values ?? '', { minLen: 1, maxLen: 10, minVal: -1000, maxVal: 1000 });
  if (!vals) {
    return invalidFrame('请输入 $1 \\le n \\le 10$ 个整数（范围 $[-1000, 1000]$），例如 `1, 2, 3, 7`。');
  }

  const n = vals.length;
  const dp: (number | null)[] = Array<number | null>(n + 1).fill(null);
  dp[n] = 0;
  const steps: V2TraceFrame[] = [];

  const renderSeq = (activeI: number | null, takeK = 0): LinearChipItem[] =>
    vals.map((v, idx) => {
      let tone: LinearChipItem['tone'] = 'neutral';
      let pointer: string | undefined;
      if (activeI !== null) {
        if (idx >= activeI && idx < activeI + takeK) tone = 'emerald';
        else if (idx === activeI + takeK) tone = 'pink';
        if (idx === activeI) pointer = 'i';
        else if (idx === activeI + takeK) pointer = 'i+k';
      }
      return {
        value: String(v),
        sub: dp[idx] !== null ? `dp=${dp[idx]}` : `idx=${idx}`,
        tone,
        pointer,
      };
    });

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `values = ${fmtArray(vals)}`,
      caption: `读入 $n = ${n}$ 堆石子得分（可正可负），从右向左计算每个后缀先手最大净分差 $\\text{dp}[i]$。`,
      vars: [
        { name: 'stoneValue', value: fmtArray(vals), changed: true },
        { name: 'n', value: String(n) },
      ],
    },
    legend: [
      { label: '本轮取走 k 堆', tone: 'emerald' },
      { label: '对手接手起点 i+k', tone: 'pink' },
    ],
    visual: makeMathVisual('interval-game', {
      equationLabel: '后缀 Minimax 方程',
      equationTex: '\\text{dp}[i] = \\max_{k \\in \\{1,2,3\\}} \\Bigl(\\sum_{t=i}^{i+k-1} \\text{val}[t] - \\text{dp}[i+k]\\Bigr)',
      sequence: renderSeq(null),
      cards: [{ label: '边界', value: `dp[${n}] = 0`, sub: '无剩余石子' }],
    }),
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化边界',
      lineKey: 'init',
      inlay: `dp[${n}] = 0`,
      caption: `分配数组 $\\text{dp}[0..${n}]$，设空后缀边界 $\\text{dp}[${n}] = 0$，准备倒序推演。`,
      vars: [{ name: `dp[${n}]`, value: '0', changed: true, tone: 'sky' }],
    },
    visual: makeMathVisual('interval-game', {
      equationLabel: '初始化',
      equationTex: `\\text{dp}[${n}] = 0`,
      sequence: renderSeq(null),
      cards: [
        { label: `dp[${n}]`, value: '0', tone: 'sky' },
        { label: '扫描方向', value: `${n - 1} → 0`, sub: '倒序后缀 DP' },
      ],
    }),
  });

  for (let i = n - 1; i >= 0; i--) {
    let best = -Infinity;
    let bestK = 1;
    let bestTake = 0;
    let take = 0;
    const cands: { k: number; take: number; diff: number }[] = [];
    for (let k = 1; k <= 3 && i + k <= n; k++) {
      take += vals[i + k - 1];
      const opp = dp[i + k] ?? 0;
      const diff = take - opp;
      cands.push({ k, take, diff });
      if (diff > best) {
        best = diff;
        bestK = k;
        bestTake = take;
      }
    }
    dp[i] = best;
    const oppNext = dp[i + bestK] ?? 0;

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `倒推 i = ${i}`,
        lineKey: 'commit',
        inlay: `k=${bestK}: ${bestTake}-(${oppNext})=${best}`,
        caption: `位置 $i = ${i}$ 枚举取 $1\\sim ${cands.length}$ 堆：${cands.map((c) => `取 $${c.k}$ 堆净差 $${c.diff}$`).join('，')}；最优取 $${bestK}$ 堆，得 $\\text{dp}[${i}] = ${best}$。`,
        vars: [
          { name: 'i', value: String(i), changed: true, tone: 'sky' },
          { name: 'bestK', value: String(bestK), tone: 'emerald' },
          { name: 'take', value: String(bestTake) },
          { name: `dp[${i + bestK}]`, value: String(oppNext), tone: 'pink' },
          { name: `dp[${i}]`, value: String(best), changed: true, tone: best > 0 ? 'emerald' : best < 0 ? 'pink' : 'sky' },
        ],
      },
      badges: [
        { label: 'i', value: String(i), tone: 'sky' },
        { label: `dp[${i}]`, value: String(best), tone: best > 0 ? 'emerald' : best < 0 ? 'pink' : 'neutral' },
      ],
      visual: makeMathVisual('interval-game', {
        equationLabel: `i = ${i} 三选一决策`,
        equationTex: `\\text{dp}[${i}] = \\max\\{${cands.map((c) => `${c.take} - (${dp[i + c.k] ?? 0})`).join(',\\; ')}\\} = ${best}`,
        sequence: renderSeq(i, bestK),
        cards: cands.map((c) => ({
          label: `取前 ${c.k} 堆`,
          value: String(c.diff),
          sub: `拿 ${c.take} − 对手 dp[${i + c.k}]=${dp[i + c.k] ?? 0}`,
          tone: c.k === bestK ? 'emerald' : 'neutral',
        })),
      }),
    });
  }

  const finalDiff = dp[0] ?? 0;
  const winner = finalDiff > 0 ? 'Alice' : finalDiff < 0 ? 'Bob' : 'Tie';
  const ret = `"${winner}"`;

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ret}`,
      caption: `初始局面净分差 $\\text{dp}[0] = ${finalDiff}$，判定结果为 \`${ret}\`。`,
      returnValue: ret,
      vars: [
        { name: 'dp[0]', value: String(finalDiff), tone: finalDiff > 0 ? 'emerald' : finalDiff < 0 ? 'pink' : 'sky' },
        { name: 'return', value: ret, changed: true, tone: 'emerald' },
      ],
    },
    badges: [
      { label: 'dp[0]', value: String(finalDiff), tone: finalDiff > 0 ? 'emerald' : finalDiff < 0 ? 'pink' : 'sky' },
      { label: 'return', value: ret, tone: 'emerald' },
    ],
    visual: makeMathVisual('interval-game', {
      equationLabel: '胜负判定',
      equationTex: `\\text{dp}[0] = ${finalDiff} ${finalDiff > 0 ? '> 0' : finalDiff < 0 ? '< 0' : '= 0'} \\implies \\text{${winner}}`,
      sequence: renderSeq(0, 0),
      cards: [
        { label: 'dp[0] 净分差', value: String(finalDiff), sub: 'Alice − Bob', tone: finalDiff > 0 ? 'emerald' : finalDiff < 0 ? 'pink' : 'sky' },
        { label: '胜者', value: winner, tone: 'emerald' },
      ],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_1406: V2ProblemSpec = {
  id: 1406,
  archetype: '后缀博弈 DP',
  triggerCue: '看到「轮流从头部取前 $1\\sim 3$ 堆且得分可正可负、双方最优判胜负」，优先想到**一维后缀分差 DP**，倒序在常数 $3$ 个步长中取 $\\max$。',
  summary: '设 $\\text{dp}[i]$ 为面对后缀 $[i..n-1]$ 时当前先手的最大净分差，倒序枚举取 $1, 2, 3$ 堆并减去对手在新后缀上的优势，最终按 $\\text{dp}[0]$ 正负判胜负。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每步三叉分支的博弈树为什么不可直接搜索？',
      lead: '数组长度可达 $n \\le 5 \\times 10^4$，每回合最多 $3$ 种取法，朴素递归搜索规模高达 $O(3^n)$，必然超时。',
      bullets: [
        '由于每次只从最左端取走石子，剩余局面永远是一个连续后缀 $\\text{stoneValue}[i..n-1]$，本质上只有 $n+1$ 个不同状态。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '分数可负带来「把负分甩给对手」的战术，贪心失效',
      lead: '若只追求本回合拿高分，可能被迫把后面的正分留给对手或把大负分留给自己；必须把本回合得分与对手后续最优净分差合并权衡。',
      bullets: [
        '取前 $k$ 堆得 $\\text{take}$ 分后攻守互换，对手在 $[i+k..n-1]$ 的最优净分差为 $\\text{dp}[i+k]$，故本方净收益为 $\\text{take} - \\text{dp}[i+k]$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '倒序一维递推：每个位置仅枚举 $k \\in \\{1, 2, 3\\}$',
      lead: '设边界 $\\text{dp}[n] = 0$，从 $i = n-1$ 倒推到 $0$，边累加本轮取分 $\\text{take}$ 边刷新 $\\text{dp}[i]$，线性时间求得初始净分差 $\\text{dp}[0]$。',
      formula: '\\text{dp}[i] = \\max_{1 \\le k \\le 3,\\; i+k \\le n} \\Bigl(\\sum_{t=i}^{i+k-1} \\text{stoneValue}[t] - \\text{dp}[i+k]\\Bigr)',
      formulaCaption: '$\\text{dp}[0] > 0$ 为 Alice 胜，$< 0$ 为 Bob 胜，$= 0$ 为平局。',
      bullets: [
        '因 $\\text{dp}[i]$ 仅依赖后 $3$ 格，还可进一步用 $3$ 个滚动变量将空间压至 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: 'best 必须初始化为极小负数',
      detail: '由于得分可负，最优净分差可能是负数；若把 `best` 初始化为 $0$ 会导致全负数组错算成 $0$。',
    },
    {
      label: '检查边界 $i + k \\le n$',
      detail: '靠近数组末尾时剩余堆数可能不足 $3$ 堆，内层循环必须限制 `i + k <= n` 防止越界。',
    },
  ],
  statement: {
    description: [
      'Alice 和 Bob 轮流从剩余石子头部取走前 $1$、$2$ 或 $3$ 堆石子，每堆得分由 $\\text{stoneValue}$ 给出（可正可负），Alice 先手。',
      '双方均采取最优策略，返回得分更高者 `"Alice"`、`"Bob"` 或平局 `"Tie"`。',
    ],
    examples: [
      { input: 'values = [1, 2, 3, 7]', output: '"Bob"', explanation: 'Alice 最多先拿前三堆得 $6$ 分，Bob 拿最后 $7$ 分获胜。' },
      { input: 'values = [1, 2, 3, -9]', output: '"Alice"', explanation: 'Alice 一次拿走前三堆得 $6$ 分，把 $-9$ 甩给 Bob，净分差 $+15$。' },
      { input: 'values = [1, 2, 3, 6]', output: '"Tie"', explanation: 'Alice 拿前三堆得 $6$ 分，Bob 拿 $6$ 分打平。' },
    ],
    constraints: ['$1 \\le \\text{stoneValue.length} \\le 5 \\times 10^4$', '$-1000 \\le \\text{stoneValue}[i] \\le 1000$'],
  },
  engine: 'interval-game',
  inputFields: [
    { key: 'values', label: 'values', widthClass: 'w-44', placeholder: '1, 2, 3, 7', maxLength: 56 },
  ],
  presets: [
    { id: 'ex1', label: '[1, 2, 3, 7]', inputs: { values: '1, 2, 3, 7' }, expectedReturn: '"Bob"' },
    { id: 'ex2', label: '[1, 2, 3, -9]', inputs: { values: '1, 2, 3, -9' }, expectedReturn: '"Alice"' },
    { id: 'ex3', label: '[1, 2, 3, 6]', inputs: { values: '1, 2, 3, 6' }, expectedReturn: '"Tie"' },
  ],
  invalidMessage: '请输入 1 到 10 个整数（范围 -1000 到 1000）。',
  codeSpecs: CODE_1406,
  generateTrace: generateTrace1406,
};

/* ============================================================================
 * 1510. 石子游戏 IV (Stone Game IV) — Square-Move Boolean ICG DP
 * ============================================================================ */

const CODE_1510: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [2, 6, 11],
    lineMap: { entry: 1, init: 2, win: 6, lose: 4, return: 11 },
    code: `func winnerSquareGame(n int) bool {
    dp := make([]bool, n+1)
    for i := 1; i <= n; i++ {
        for k := 1; k*k <= i; k++ {
            if !dp[i-k*k] {
                dp[i] = true
                break
            }
        }
    }
    return dp[n]
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [2, 7, 10],
    lineMap: { entry: 1, init: 2, win: 7, lose: 4, return: 10 },
    code: `def winnerSquareGame(n: int) -> bool:
    dp = [False] * (n + 1)
    for i in range(1, n + 1):
        k = 1
        while k * k <= i:
            if not dp[i - k * k]:
                dp[i] = True
                break
            k += 1
    return dp[n]`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [2, 6, 11],
    lineMap: { entry: 1, init: 2, win: 6, lose: 4, return: 11 },
    code: `bool winnerSquareGame(int n) {
    vector<bool> dp(n + 1, false);
    for (int i = 1; i <= n; ++i) {
        for (int k = 1; k * k <= i; ++k) {
            if (!dp[i - k * k]) {
                dp[i] = true;
                break;
            }
        }
    }
    return dp[n];
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [2, 6, 11],
    lineMap: { entry: 1, init: 2, win: 6, lose: 4, return: 11 },
    code: `public boolean winnerSquareGame(int n) {
    boolean[] dp = new boolean[n + 1];
    for (int i = 1; i <= n; i++) {
        for (int k = 1; k * k <= i; k++) {
            if (!dp[i - k * k]) {
                dp[i] = true;
                break;
            }
        }
    }
    return dp[n];
}`,
  },
];

function generateTrace1510(inputs: Record<string, string>): V2TraceFrame[] {
  const n = parseIntValue(inputs.n ?? '', 1, 25);
  if (n === null) {
    return invalidFrame('请输入 $1 \\le n \\le 25$ 的正整数，例如 `7`。');
  }

  const dp: boolean[] = Array<boolean>(n + 1).fill(false);
  const computed: boolean[] = Array<boolean>(n + 1).fill(false);
  computed[0] = true;
  const steps: V2TraceFrame[] = [];

  const renderWindow = (activeI: number | null, srcIdx: number | null): LinearChipItem[] => {
    const start = n <= 12 ? 0 : Math.max(0, (activeI ?? n) - 10);
    const end = Math.min(n, start + 12);
    const items: LinearChipItem[] = [];
    for (let idx = start; idx <= end; idx++) {
      let tone: LinearChipItem['tone'] = 'neutral';
      if (computed[idx]) tone = dp[idx] ? 'emerald' : 'pink';
      if (idx === activeI) tone = dp[idx] ? 'emerald' : 'pink';
      if (idx === srcIdx) tone = 'sky';
      items.push({
        value: computed[idx] ? (dp[idx] ? 'W' : 'L') : '?',
        sub: String(idx),
        tone,
        pointer: idx === activeI ? 'i' : idx === srcIdx ? 'i-k^2' : undefined,
      });
    }
    return items;
  };

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `n = ${n}`,
      caption: `判断面对 $n = ${n}$ 颗石子时先手是否必胜，每步只能拿走非零完全平方数 $k^2$ 颗石子。`,
      vars: [{ name: 'n', value: String(n), changed: true }],
    },
    legend: [
      { label: '必胜态 W', tone: 'emerald' },
      { label: '必败态 L', tone: 'pink' },
      { label: '转移目标 i - k^2', tone: 'sky' },
    ],
    visual: makeMathVisual('interval-game', {
      equationLabel: '公平组合博弈转移',
      equationTex: '\\text{dp}[i] = \\bigvee_{1 \\le k,\\; k^2 \\le i} \\neg \\text{dp}[i - k^2]',
      sequence: renderWindow(null, null),
      cards: [{ label: '终点必败态', value: 'dp[0] = false', sub: '无石子可拿即输', tone: 'pink' }],
    }),
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化 dp[0]',
      lineKey: 'init',
      inlay: 'dp[0] = false',
      caption: `创建布尔数组 $\\text{dp}[0..${n}]$，初始 $\\text{dp}[0] = \\text{false}$（面对 $0$ 颗石子无法操作即必败）。`,
      vars: [{ name: 'dp[0]', value: 'false', changed: true, tone: 'pink' }],
    },
    visual: makeMathVisual('interval-game', {
      equationLabel: '边界状态',
      equationTex: '\\text{dp}[0] = \\text{false}',
      sequence: renderWindow(0, null),
      cards: [{ label: 'dp[0]', value: 'false (L)', tone: 'pink' }],
    }),
  });

  for (let i = 1; i <= n; i++) {
    let winK: number | null = null;
    const tried: number[] = [];
    for (let k = 1; k * k <= i; k++) {
      tried.push(k * k);
      if (!dp[i - k * k]) {
        dp[i] = true;
        winK = k;
        break;
      }
    }
    computed[i] = true;
    const shouldEmit = n <= 12 || i <= 5 || i === n || !dp[i];
    if (shouldEmit) {
      if (winK !== null) {
        const sq = winK * winK;
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `i = ${i} 必胜`,
            lineKey: 'win',
            inlay: `拿 ${sq} -> dp[${i - sq}]=false`,
            caption: `面对 $${i}$ 颗石子：拿走 $${winK}^2 = ${sq}$ 颗后剩 $${i - sq}$ 颗，$\\text{dp}[${i - sq}] = \\text{false}$ 为必败态，故 $\\text{dp}[${i}] = \\text{true}$ 并提前退出。`,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: 'sky' },
              { name: 'k^2', value: String(sq), tone: 'emerald' },
              { name: `dp[${i - sq}]`, value: 'false', tone: 'pink' },
              { name: `dp[${i}]`, value: 'true', changed: true, tone: 'emerald' },
            ],
          },
          badges: [
            { label: 'i', value: String(i), tone: 'sky' },
            { label: `dp[${i}]`, value: 'W', tone: 'emerald' },
          ],
          visual: makeMathVisual('interval-game', {
            equationLabel: '找到必胜着法',
            equationTex: `\\text{dp}[${i}] = \\neg \\text{dp}[${i} - ${winK}^2] = \\neg \\text{dp}[${i - sq}] = \\text{true}`,
            sequence: renderWindow(i, i - sq),
            cards: [
              { label: '拿走平方数', value: `${winK}^2 = ${sq}`, tone: 'emerald' },
              { label: '留给对手', value: `${i - sq} (L)`, tone: 'pink' },
              { label: `dp[${i}]`, value: 'true (W)', tone: 'emerald' },
            ],
          }),
        });
      } else {
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `i = ${i} 必败`,
            lineKey: 'lose',
            inlay: `所有平方步均送对手 W`,
            caption: `面对 $${i}$ 颗石子：枚举所有可行平方数 $\\{${tried.join(', ')}\\}$，剩余状态 $\\{${tried.map((sq) => i - sq).join(', ')}\\}$ 全为必胜态，故 $\\text{dp}[${i}] = \\text{false}$。`,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: 'sky' },
              { name: 'moves', value: `{${tried.join(',')}}` },
              { name: `dp[${i}]`, value: 'false', changed: true, tone: 'pink' },
            ],
          },
          badges: [
            { label: 'i', value: String(i), tone: 'sky' },
            { label: `dp[${i}]`, value: 'L', tone: 'pink' },
          ],
          visual: makeMathVisual('interval-game', {
            equationLabel: '无必胜着法',
            equationTex: `\\forall k^2 \\in \\{${tried.join(',')}\\},\\; \\text{dp}[${i} - k^2] = \\text{true} \\implies \\text{dp}[${i}] = \\text{false}`,
            sequence: renderWindow(i, null),
            cards: [
              { label: '尝试平方数', value: tried.join(', '), tone: 'neutral' },
              { label: `dp[${i}]`, value: 'false (L)', sub: '怎么走都送对手赢', tone: 'pink' },
            ],
          }),
        });
      }
    }
  }

  const ans = dp[n];
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `递推完成：$\\text{dp}[${n}] = \\text{${ans}}$，Alice ${ans ? '必胜' : '必败'}。`,
      returnValue: String(ans),
      vars: [
        { name: `dp[${n}]`, value: String(ans), changed: true, tone: ans ? 'emerald' : 'pink' },
      ],
    },
    badges: [{ label: 'return', value: String(ans), tone: ans ? 'emerald' : 'pink' }],
    visual: makeMathVisual('interval-game', {
      equationLabel: '最终胜负',
      equationTex: `\\text{dp}[${n}] = \\text{${ans}}`,
      sequence: renderWindow(n, null),
      cards: [
        { label: `dp[${n}]`, value: ans ? 'true (必胜)' : 'false (必败)', tone: ans ? 'emerald' : 'pink' },
      ],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_1510: V2ProblemSpec = {
  id: 1510,
  archetype: '必胜必败态博弈 DP',
  triggerCue: '看到「轮流拿走任意非零完全平方数颗石子、拿走最后石子者胜」，优先想到**一维布尔博弈 DP**：只要存在一个 $k^2 \\le i$ 能把对手推入必败态，当前态即必胜。',
  summary: '定义 $\\text{dp}[i]$ 表示面对 $i$ 颗石子时当前先手是否必胜，从小到大枚举平方数步长 $k^2 \\le i$，一旦发现 $\\text{dp}[i-k^2] = \\text{false}$ 即标记必胜并早停。',
  timeTex: 'O(n\\sqrt{n})',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '为何既不能贪心拿最大平方数，也不能暴力搜索？',
      lead: '每次拿最大平方数并非最优（例如 $n = 12$ 时拿 $9$ 剩 $3$ 会输，而拿 $4$ 剩 $8$ 也会输，必须穷举合法步长）；直接递归博弈树又是指数级复杂度。',
      bullets: [
        '局面仅由剩余石子数 $i \\in [0, n]$ 决定，共有 $n+1$ 个独立子问题。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '公平组合游戏（ICG）的必胜态与必败态定义',
      lead: '无石子时无法操作，$\\text{dp}[0] = \\text{false}$ 是必败态。对 $i \\ge 1$，只要能一步走到某个必败态 $i - k^2$，当前先手必胜；若所有步长都把对手送进必胜态，则当前态必败。',
      bullets: [
        '与计分博弈不同，本题只判胜负，转移运算从 $\\max$ 简化为逻辑或，且找到第一个反例即可 `break`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '从小到大 $O(n\\sqrt{n})$ 递推所有状态',
      lead: '因为 $i - k^2 < i$，按 $i$ 从 $1$ 到 $n$ 顺序填表即可保证所有依赖状态均已算完；每个 $i$ 最多枚举 $\\lfloor \\sqrt{i} \\rfloor$ 个平方数。',
      formula: '\\text{dp}[0] = \\text{false}, \\qquad \\text{dp}[i] = \\bigvee_{1 \\le k,\\; k^2 \\le i} \\neg\\,\\text{dp}[i - k^2]',
      formulaCaption: '当 $n \\le 10^5$ 时 $\\sum \\sqrt{i} \\approx \\frac{2}{3}n^{3/2} \\approx 2.1 \\times 10^7$，配合早停运行极快。',
      bullets: [
        '所有完全平方数 $i = k^2$ 均一步走到 $0$，必然为必胜态。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '找到必败后继立即 break',
      detail: '内层循环一旦命中 `!dp[i - k*k]` 即可设置 `dp[i] = true` 并跳出，大幅减少无谓枚举。',
    },
    {
      label: '循环条件用 $k^2 \\le i$',
      detail: '用 `k * k <= i`（避免浮点 `sqrt` 精度误差），且 $k$ 从 $1$ 开始（必须拿非零平方数）。',
    },
  ],
  statement: {
    description: [
      'Alice 和 Bob 轮流从一堆共 $n$ 颗石子中拿走任意非零完全平方数颗石子，Alice 先手，无法操作者输。',
      '双方均采取最优策略，判断 Alice 是否必胜。',
    ],
    examples: [
      { input: 'n = 1', output: 'true', explanation: 'Alice 直接拿走 $1^2 = 1$ 颗石子获胜。' },
      { input: 'n = 4', output: 'true', explanation: 'Alice 一步拿走 $2^2 = 4$ 颗石子获胜。' },
      { input: 'n = 7', output: 'false', explanation: '拿 $1$ 剩 $6$、拿 $4$ 剩 $3$，对手在 $6$ 和 $3$ 均必胜，故 Alice 必败。' },
    ],
    constraints: ['$1 \\le n \\le 10^5$'],
  },
  engine: 'interval-game',
  inputFields: [
    { key: 'n', label: 'n', widthClass: 'w-24', placeholder: '7', maxLength: 4 },
  ],
  presets: [
    { id: 'ex1', label: 'n = 1', inputs: { n: '1' }, expectedReturn: 'true' },
    { id: 'ex3', label: 'n = 4', inputs: { n: '4' }, expectedReturn: 'true' },
    { id: 'ex4', label: 'n = 7', inputs: { n: '7' }, expectedReturn: 'false' },
    { id: 'ex5', label: 'n = 17', inputs: { n: '17' }, expectedReturn: 'false' },
  ],
  invalidMessage: '请输入 1 到 25 之间的正整数 n。',
  codeSpecs: CODE_1510,
  generateTrace: generateTrace1510,
};

/* ============================================================================
 * 1563. 石子游戏 V (Stone Game V) — Single-Agent Split Interval DP
 * ============================================================================ */

const CODE_1563: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 14, 22, 25],
    lineMap: { entry: 1, prefix: 4, split: 14, commit: 22, return: 25 },
    code: `func stoneGameV(stoneValue []int) int {
    n := len(stoneValue)
    pre := make([]int, n+1)
    for k, v := range stoneValue { pre[k+1] = pre[k] + v }
    dp := make([][]int, n)
    for i := range dp { dp[i] = make([]int, n) }
    for length := 2; length <= n; length++ {
        for l := 0; l+length <= n; l++ {
            r, best := l+length-1, 0
            for i := l; i < r; i++ {
                left, right := pre[i+1]-pre[l], pre[r+1]-pre[i+1]
                cur := 0
                if left < right {
                    cur = left + dp[l][i]
                } else if left > right {
                    cur = right + dp[i+1][r]
                } else {
                    cur = left + max(dp[l][i], dp[i+1][r])
                }
                if cur > best { best = cur }
            }
            dp[l][r] = best
        }
    }
    return dp[0][n-1]
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [4, 12, 18, 19],
    lineMap: { entry: 1, prefix: 4, split: 12, commit: 18, return: 19 },
    code: `def stoneGameV(stoneValue: list[int]) -> int:
    n = len(stoneValue)
    pre = [0] * (n + 1)
    for k, v in enumerate(stoneValue): pre[k + 1] = pre[k] + v
    dp = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for l in range(n - length + 1):
            r, best = l + length - 1, 0
            for i in range(l, r):
                left, right = pre[i + 1] - pre[l], pre[r + 1] - pre[i + 1]
                if left < right:
                    cur = left + dp[l][i]
                elif left > right:
                    cur = right + dp[i + 1][r]
                else:
                    cur = left + max(dp[l][i], dp[i + 1][r])
                if cur > best: best = cur
            dp[l][r] = best
    return dp[0][n - 1]`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 12, 17, 20],
    lineMap: { entry: 1, prefix: 4, split: 12, commit: 17, return: 20 },
    code: `int stoneGameV(vector<int>& stoneValue) {
    int n = stoneValue.size();
    vector<int> pre(n + 1, 0);
    for (int k = 0; k < n; ++k) pre[k + 1] = pre[k] + stoneValue[k];
    vector<vector<int>> dp(n, vector<int>(n, 0));
    for (int len = 2; len <= n; ++len) {
        for (int l = 0; l + len <= n; ++l) {
            int r = l + len - 1, best = 0;
            for (int i = l; i < r; ++i) {
                int left = pre[i + 1] - pre[l], right = pre[r + 1] - pre[i + 1];
                int cur = 0;
                if (left < right) cur = left + dp[l][i];
                else if (left > right) cur = right + dp[i + 1][r];
                else cur = left + max(dp[l][i], dp[i + 1][r]);
                best = max(best, cur);
            }
            dp[l][r] = best;
        }
    }
    return dp[0][n - 1];
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [4, 12, 17, 20],
    lineMap: { entry: 1, prefix: 4, split: 12, commit: 17, return: 20 },
    code: `public int stoneGameV(int[] stoneValue) {
    int n = stoneValue.length;
    int[] pre = new int[n + 1];
    for (int k = 0; k < n; k++) pre[k + 1] = pre[k] + stoneValue[k];
    int[][] dp = new int[n][n];
    for (int len = 2; len <= n; len++) {
        for (int l = 0; l + len <= n; l++) {
            int r = l + len - 1, best = 0;
            for (int i = l; i < r; i++) {
                int left = pre[i + 1] - pre[l], right = pre[r + 1] - pre[i + 1];
                int cur;
                if (left < right) cur = left + dp[l][i];
                else if (left > right) cur = right + dp[i + 1][r];
                else cur = left + Math.max(dp[l][i], dp[i + 1][r]);
                best = Math.max(best, cur);
            }
            dp[l][r] = best;
        }
    }
    return dp[0][n - 1];
}`,
  },
];

function generateTrace1563(inputs: Record<string, string>): V2TraceFrame[] {
  const vals = parseIntList(inputs.stoneValue ?? '', { minLen: 1, maxLen: 8, minVal: 1, maxVal: 1_000_000 });
  if (!vals) {
    return invalidFrame('请输入 $1 \\le n \\le 8$ 个正整数，例如 `6, 2, 3, 4, 5, 5`。');
  }

  const n = vals.length;
  const pre = Array<number>(n + 1).fill(0);
  for (let k = 0; k < n; k++) pre[k + 1] = pre[k] + vals[k];
  const dp: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));
  const steps: V2TraceFrame[] = [];

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `stoneValue = ${fmtArray(vals)}`,
      caption: `读入 $n = ${n}$ 块石子，Alice 每轮切分两非空行，Bob 丢大留小，求 Alice 最大总得分 $\\text{dp}[0][${n - 1}]$。`,
      vars: [
        { name: 'stoneValue', value: fmtArray(vals), changed: true },
        { name: 'n', value: String(n) },
      ],
    },
    legend: [
      { label: '保留得分侧', tone: 'emerald' },
      { label: 'Bob 丢弃侧', tone: 'pink' },
    ],
    visual: makeMathVisual('interval-game', {
      equationLabel: '单主体区间 DP',
      equationTex: '\\text{dp}[l][r] = \\max_{l \\le i < r} \\bigl(\\text{keepSum} + \\text{dp}[\\text{kept}]\\bigr)',
      sequence: vals.map((v, i) => ({ value: String(v), sub: `i=${i}` })),
      cards: [{ label: '单块终止条件', value: 'dp[i][i] = 0', sub: '只剩 1 块结束游戏' }],
    }),
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '前缀和预处理',
      lineKey: 'prefix',
      inlay: `pre = ${fmtArray(pre)}`,
      caption: `构造前缀和数组 $\\text{pre}$，令任意子区间和可在 $O(1)$ 内算出；全部石子总和为 $${pre[n]}$。`,
      vars: [{ name: 'pre', value: fmtArray(pre), changed: true, tone: 'sky' }],
    },
    visual: makeMathVisual('interval-game', {
      equationLabel: '前缀和查询',
      equationTex: `\\text{sum}(l..r) = \\text{pre}[r+1] - \\text{pre}[l], \\quad \\text{pre}[${n}] = ${pre[n]}`,
      sequence: vals.map((v, i) => ({ value: String(v), sub: `pre=${pre[i + 1]}`, tone: 'sky' })),
      cards: [{ label: '总和 pre[n]', value: String(pre[n]), tone: 'sky' }],
    }),
  });

  for (let len = 2; len <= n; len++) {
    for (let l = 0; l + len <= n; l++) {
      const r = l + len - 1;
      let best = 0;
      let bestI = l;
      let bestLeft = 0;
      let bestRight = 0;
      let keptSide: 'left' | 'right' = 'left';

      for (let i = l; i < r; i++) {
        const left = pre[i + 1] - pre[l];
        const right = pre[r + 1] - pre[i + 1];
        let cur = 0;
        let side: 'left' | 'right' = 'left';
        if (left < right) {
          cur = left + dp[l][i];
          side = 'left';
        } else if (left > right) {
          cur = right + dp[i + 1][r];
          side = 'right';
        } else {
          if (dp[l][i] >= dp[i + 1][r]) {
            cur = left + dp[l][i];
            side = 'left';
          } else {
            cur = right + dp[i + 1][r];
            side = 'right';
          }
        }
        if (cur > best) {
          best = cur;
          bestI = i;
          bestLeft = left;
          bestRight = right;
          keptSide = side;
        }
      }
      dp[l][r] = best;

      const emit = len === n || len === 2 || (l === 0 && len >= n - 2) || n <= 5;
      if (emit) {
        const subVal = keptSide === 'left' ? dp[l][bestI] : dp[bestI + 1][r];
        const gainVal = keptSide === 'left' ? bestLeft : bestRight;
        const eqNote =
          bestLeft === bestRight
            ? '左右相等，Alice 任选更优侧'
            : bestLeft < bestRight
              ? '左和更小，Bob 丢右留左'
              : '右和更小，Bob 丢左留右';
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `区间 [${l}, ${r}]`,
            lineKey: 'commit',
            inlay: `cut=${bestI}: ${gainVal}+${subVal}=${best}`,
            caption: `区间 $[${l}, ${r}]$ 最优切点 $i = ${bestI}$：左和 $${bestLeft}$、右和 $${bestRight}$（${eqNote}），得 $\\text{dp}[${l}][${r}] = ${gainVal} + ${subVal} = ${best}$。`,
            vars: [
              { name: '[l, r]', value: `[${l}, ${r}]`, changed: true, tone: 'sky' },
              { name: 'bestCut', value: `${l}..${bestI} | ${bestI + 1}..${r}`, tone: 'sky' },
              { name: 'left / right', value: `${bestLeft} / ${bestRight}` },
              { name: `dp[${l}][${r}]`, value: String(best), changed: true, tone: 'emerald' },
            ],
          },
          badges: [
            { label: '[l, r]', value: `[${l}, ${r}]`, tone: 'sky' },
            { label: 'dp', value: String(best), tone: 'emerald' },
          ],
          visual: makeMathVisual('interval-game', {
            equationLabel: `区间 [${l}, ${r}] 最优切分`,
            equationTex: `\\text{dp}[${l}][${r}] = ${gainVal} + \\text{dp}[${keptSide === 'left' ? `${l}][${bestI}` : `${bestI + 1}][${r}`}] = ${gainVal} + ${subVal} = ${best}`,
            sequence: vals.map((v, idx) => {
              let tone: LinearChipItem['tone'] = 'neutral';
              if (idx >= l && idx <= bestI) tone = keptSide === 'left' ? 'emerald' : 'pink';
              else if (idx >= bestI + 1 && idx <= r) tone = keptSide === 'right' ? 'emerald' : 'pink';
              return {
                value: String(v),
                sub: `i=${idx}`,
                tone,
                pointer: idx === bestI ? 'cut' : undefined,
              };
            }),
            cards: [
              { label: `左行 [${l}..${bestI}]`, value: String(bestLeft), sub: `子最优 ${dp[l][bestI]}`, tone: keptSide === 'left' ? 'emerald' : 'pink' },
              { label: `右行 [${bestI + 1}..${r}]`, value: String(bestRight), sub: `子最优 ${dp[bestI + 1][r]}`, tone: keptSide === 'right' ? 'emerald' : 'pink' },
              { label: `dp[${l}][${r}]`, value: String(best), sub: eqNote, tone: 'emerald' },
            ],
          }),
        });
      }
    }
  }

  const ans = dp[0][n - 1];
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `全部区间推导完毕，Alice 在 $[0, ${n - 1}]$ 最多可得 $${ans}$ 分。`,
      returnValue: String(ans),
      vars: [{ name: `dp[0][${n - 1}]`, value: String(ans), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: String(ans), tone: 'emerald' }],
    visual: makeMathVisual('interval-game', {
      equationLabel: '最终答案',
      equationTex: `\\text{Answer} = \\text{dp}[0][${n - 1}] = ${ans}`,
      sequence: vals.map((v, idx) => ({ value: String(v), sub: `i=${idx}`, tone: 'emerald' })),
      cards: [{ label: 'Alice 最高总分', value: String(ans), tone: 'emerald' }],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_1563: V2ProblemSpec = {
  id: 1563,
  archetype: '区间切分 DP',
  triggerCue: '看到「切分一行石子成两非空行、对手机械丢大留小且相等由先手选」，优先想到**无对手翻转的区间 DP**，枚举分割点并分三分支累加得分。',
  summary: '预处理前缀和 $O(1)$ 查询区间和，按区间长度递增计算 $\\text{dp}[l][r]$，枚举切点 $i$ 比较左右两半之和，按丢大留小（相等取两半最优）递推。',
  timeTex: 'O(n^3)',
  spaceTex: 'O(n^2)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '为何不能每轮贪心切最接近对半的位置？',
      lead: '本轮拿到更高得分可能进入后续得分极低的子区间（如 $[3,9,2,10,5,9]$ 贪心得 $17$ 而最优为 $19$）；必须考虑切分后留存子区间的未来收益。',
      bullets: [
        '直接递归枚举所有切法树会重复求解大量相同区间 $[l, r]$。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: 'Bob 无决策自由，无需 minimax 减号翻转',
      lead: '每一轮只有 Alice 在做选择，Bob 的「丢大留小」是确定性规则，因此状态只需直接记录 Alice 在区间 $[l, r]$ 上能获得的最大总分 $\\text{dp}[l][r]$。',
      bullets: [
        '利用前缀和数组 $\\text{pre}$ 可在 $O(1)$ 时间内求出左段和 $L$ 与右段和 $R$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '三分支区间 DP：千万别漏掉「左右相等任选」分支',
      lead: '单块石子 $\\text{dp}[i][i] = 0$。对长度 $\\ge 2$ 的区间 $[l, r]$，枚举切点 $i \\in [l, r-1]$，根据 $L$ 与 $R$ 的大小关系分三种情况转移并取最大值。',
      formula: '\\text{dp}[l][r] = \\max_{l \\le i < r}\\begin{cases} L + \\text{dp}[l][i] & L < R \\\\ R + \\text{dp}[i+1][r] & L > R \\\\ L + \\max(\\text{dp}[l][i],\\, \\text{dp}[i+1][r]) & L = R \\end{cases}',
      formulaCaption: '状态数 $O(n^2)$，每状态枚举 $O(n)$ 个切点，总复杂度 $O(n^3)$，$n \\le 500$ 稳过。',
      bullets: [
        '左右相等时两半都可能拥有更高的未来得分，取 $\\max$ 是全等数组（如 `[7,7,7,7,7,7,7]`）取对答案的关键。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '遗漏 $L = R$ 任选分支',
      detail: '若把 `left == right` 随手归入 `left <= right`，在左右元素不对称但和相等时会错过另一侧更高的子区间得分。',
    },
    {
      label: '单块石子得分为 0',
      detail: '剩 $1$ 块石子时游戏直接结束，因此 $n = 1$ 时答案为 $0$ 而非 $\\text{stoneValue}[0]$。',
    },
  ],
  statement: {
    description: [
      'Alice 每轮将当前石子行切分为两个非空行，Bob 丢弃总和较大的那一行并将保留行的总和加给 Alice；若两行总和相等，Alice 可任选保留哪一行。',
      '只剩一块石子时游戏结束，返回 Alice 能获得的最大总分。',
    ],
    examples: [
      { input: 'stoneValue = [6, 2, 3, 4, 5, 5]', output: '18', explanation: '依次切 $[6,2,3]|[4,5,5]$ 得 $11$、$[6]|[2,3]$ 得 $5$、$[2]|[3]$ 得 $2$，共 $18$ 分。' },
      { input: 'stoneValue = [7, 7, 7, 7, 7, 7, 7]', output: '28', explanation: '每次尽量留较大子段，最终可得 $28$ 分。' },
      { input: 'stoneValue = [4]', output: '0', explanation: '只剩一块石子，游戏直接结束。' },
    ],
    constraints: ['$1 \\le \\text{stoneValue.length} \\le 500$', '$1 \\le \\text{stoneValue}[i] \\le 10^6$'],
  },
  engine: 'interval-game',
  inputFields: [
    { key: 'stoneValue', label: 'stoneValue', widthClass: 'w-48', placeholder: '6, 2, 3, 4, 5, 5', maxLength: 56 },
  ],
  presets: [
    { id: 'ex1', label: '[6,2,3,4,5,5]', inputs: { stoneValue: '6, 2, 3, 4, 5, 5' }, expectedReturn: '18' },
    { id: 'ex2', label: '[7]*7 全等', inputs: { stoneValue: '7, 7, 7, 7, 7, 7, 7' }, expectedReturn: '28' },
    { id: 'ex3', label: '[4] 单块', inputs: { stoneValue: '4' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1 到 8 个正整数（用逗号分隔）。',
  codeSpecs: CODE_1563,
  generateTrace: generateTrace1563,
};

/* ============================================================================
 * 1872. 石子游戏 VIII (Stone Game VIII) — Prefix Sum + Reverse Rolling Max
 * ============================================================================ */

const CODE_1872: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 6, 9, 13],
    lineMap: { entry: 1, prefix: 5, init: 6, iter: 9, return: 13 },
    code: `func stoneGameVIII(stones []int) int {
    n := len(stones)
    pre := make([]int, n)
    pre[0] = stones[0]
    for i := 1; i < n; i++ { pre[i] = pre[i-1] + stones[i] }
    best := pre[n-1]
    for i := n - 2; i >= 1; i-- {
        dpi := best
        if v := pre[i] - dpi; v > best {
            best = v
        }
    }
    return best
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 6, 9, 10],
    lineMap: { entry: 1, prefix: 5, init: 6, iter: 9, return: 10 },
    code: `def stoneGameVIII(stones: list[int]) -> int:
    n = len(stones)
    pre = [0] * n
    pre[0] = stones[0]
    for i in range(1, n): pre[i] = pre[i - 1] + stones[i]
    best = pre[-1]
    for i in range(n - 2, 0, -1):
        dp_i = best
        best = max(best, pre[i] - dp_i)
    return best`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 6, 9, 11],
    lineMap: { entry: 1, prefix: 5, init: 6, iter: 9, return: 11 },
    code: `int stoneGameVIII(vector<int>& stones) {
    int n = stones.size();
    vector<int> pre(n);
    pre[0] = stones[0];
    for (int i = 1; i < n; ++i) pre[i] = pre[i - 1] + stones[i];
    int best = pre[n - 1];
    for (int i = n - 2; i >= 1; --i) {
        int dpi = best;
        best = max(best, pre[i] - dpi);
    }
    return best;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 6, 9, 11],
    lineMap: { entry: 1, prefix: 5, init: 6, iter: 9, return: 11 },
    code: `public int stoneGameVIII(int[] stones) {
    int n = stones.length;
    int[] pre = new int[n];
    pre[0] = stones[0];
    for (int i = 1; i < n; i++) pre[i] = pre[i - 1] + stones[i];
    int best = pre[n - 1];
    for (int i = n - 2; i >= 1; i--) {
        int dpI = best;
        best = Math.max(best, pre[i] - dpI);
    }
    return best;
}`,
  },
];

function generateTrace1872(inputs: Record<string, string>): V2TraceFrame[] {
  const stones = parseIntList(inputs.stones ?? '', { minLen: 2, maxLen: 10, minVal: -10000, maxVal: 10000 });
  if (!stones) {
    return invalidFrame('请输入 $2 \\le n \\le 10$ 个整数（范围 $[-10000, 10000]$），例如 `-1, 2, -3, 4, -5`。');
  }

  const n = stones.length;
  const pre = Array<number>(n).fill(0);
  pre[0] = stones[0];
  for (let i = 1; i < n; i++) pre[i] = pre[i - 1] + stones[i];
  const steps: V2TraceFrame[] = [];

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '函数入口',
      lineKey: 'entry',
      inlay: `stones = ${fmtArray(stones)}`,
      caption: `读入 $n = ${n}$ 颗石子；每次把最左 $x > 1$ 颗合并成前缀和放回最左，因此局面只由前缀右边界下标决定。`,
      vars: [
        { name: 'stones', value: fmtArray(stones), changed: true },
        { name: 'n', value: String(n) },
      ],
    },
    legend: [
      { label: '当前倒推位置 i', tone: 'sky' },
      { label: '刷新滚动最优 best', tone: 'emerald' },
    ],
    visual: makeMathVisual('interval-game', {
      equationLabel: '前缀压缩 + 滚动最优',
      equationTex: '\\text{dp}[i] = \\max_{j > i}(\\text{pre}[j] - \\text{dp}[j]), \\quad \\text{best} \\leftarrow \\max(\\text{best},\\; \\text{pre}[i] - \\text{dp}[i])',
      sequence: stones.map((v, i) => ({ value: String(v), sub: `i=${i}` })),
      cards: [{ label: '操作限制', value: 'x >= 2', sub: '至少跳到 j >= 1' }],
    }),
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '前缀和数组',
      lineKey: 'prefix',
      inlay: `pre = ${fmtArray(pre)}`,
      caption: `预处理前缀和 $\\text{pre} = ${fmtArray(pre)}$；跳到任意下标 $j$ 得分恒为 $\\text{pre}[j]$。`,
      vars: [{ name: 'pre', value: fmtArray(pre), changed: true, tone: 'sky' }],
    },
    visual: makeMathVisual('interval-game', {
      equationLabel: '前缀和预处理',
      equationTex: `\\text{pre} = ${fmtArray(pre)}`,
      sequence: pre.map((p, i) => ({ value: String(p), sub: `s=${stones[i]}`, tone: i >= 1 ? 'sky' : 'neutral' })),
      cards: [{ label: `pre[${n - 1}]`, value: String(pre[n - 1]), sub: '一次全拿得分', tone: 'sky' }],
    }),
  });

  let best = pre[n - 1];
  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化滚动最大值',
      lineKey: 'init',
      inlay: `best = pre[${n - 1}] = ${best}`,
      caption: `终点 $j = ${n - 1}$ 无法继续操作（$\\text{dp}[${n - 1}] = 0$），设初始滚动最优 $\\text{best} = \\text{pre}[${n - 1}] - 0 = ${best}$。`,
      vars: [{ name: 'best', value: String(best), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'best', value: String(best), tone: 'emerald' }],
    visual: makeMathVisual('interval-game', {
      equationLabel: '初始候选 j = n-1',
      equationTex: `\\text{best} = \\text{pre}[${n - 1}] - \\text{dp}[${n - 1}] = ${best}`,
      sequence: pre.map((p, i) => ({
        value: String(p),
        sub: `i=${i}`,
        tone: i === n - 1 ? 'emerald' : 'neutral',
        pointer: i === n - 1 ? 'j' : undefined,
      })),
      cards: [{ label: 'best', value: String(best), tone: 'emerald' }],
    }),
  });

  for (let i = n - 2; i >= 1; i--) {
    const dpi = best;
    const cand = pre[i] - dpi;
    const improved = cand > best;
    if (improved) best = cand;

    steps.push({
      debug: {
        stage: 'ITER',
        stageLabel: `倒推 i = ${i}`,
        lineKey: 'iter',
        inlay: `dp[${i}]=${dpi}, cand=${cand} -> best=${best}`,
        caption: `位置 $i = ${i}$：$\\text{dp}[${i}] = \\text{best} = ${dpi}$，并入候选 $\\text{pre}[${i}] - \\text{dp}[${i}] = ${pre[i]} - (${dpi}) = ${cand}$，${improved ? `刷新 $\\text{best} = ${best}$` : `未超过当前 $\\text{best} = ${best}$`}。`,
        vars: [
          { name: 'i', value: String(i), changed: true, tone: 'sky' },
          { name: `dp[${i}]`, value: String(dpi) },
          { name: 'pre[i]-dp[i]', value: String(cand), tone: improved ? 'emerald' : 'neutral' },
          { name: 'best', value: String(best), changed: improved, tone: 'emerald' },
        ],
      },
      badges: [
        { label: 'i', value: String(i), tone: 'sky' },
        { label: 'best', value: String(best), tone: 'emerald' },
      ],
      visual: makeMathVisual('interval-game', {
        equationLabel: `并入候选 j = ${i}`,
        equationTex: `\\text{best} = \\max(${dpi},\\; ${pre[i]} - (${dpi})) = ${best}`,
        sequence: pre.map((p, idx) => ({
          value: String(p),
          sub: `i=${idx}`,
          tone: idx === i ? (improved ? 'emerald' : 'sky') : idx > i ? 'neutral' : 'neutral',
          pointer: idx === i ? 'i' : undefined,
        })),
        cards: [
          { label: `dp[${i}]`, value: String(dpi), sub: '等于更新前 best' },
          { label: `候选 pre[${i}]-dp[${i}]`, value: String(cand), tone: improved ? 'emerald' : 'neutral' },
          { label: '当前 best', value: String(best), tone: 'emerald' },
        ],
      }),
    });
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return ${best}`,
      caption: `倒序扫描结束，初始局面最优分差 $\\text{dp}[0] = \\text{best} = ${best}$。`,
      returnValue: String(best),
      vars: [{ name: 'best (dp[0])', value: String(best), changed: true, tone: 'emerald' }],
    },
    badges: [{ label: 'return', value: String(best), tone: 'emerald' }],
    visual: makeMathVisual('interval-game', {
      equationLabel: '最终结果',
      equationTex: `\\text{dp}[0] = \\text{best} = ${best}`,
      sequence: pre.map((p, idx) => ({
        value: String(p),
        sub: `i=${idx}`,
        tone: idx === 0 ? 'neutral' : 'sky',
      })),
      cards: [{ label: 'Alice − Bob 最优分差', value: String(best), tone: 'emerald' }],
      isReturn: true,
    }),
  });

  return steps;
}

export const SPEC_1872: V2ProblemSpec = {
  id: 1872,
  archetype: '前缀和压缩 + 滚动博弈 DP',
  triggerCue: '看到「每次移除最左 $x > 1$ 颗石子并放回其总和作为最左石子、求最优分差」，优先想到**前缀和压缩局面 + 倒序滚动最大值**，$O(n)$ 求解。',
  summary: '合并最左若干石子不改变任何后缀的前缀和，因此每次操作等价于从 $i$ 跳到 $j > i$ 获得 $\\text{pre}[j]$ 分；倒序用单变量 $\\text{best}$ 维护后缀最大值 $\\max_{j>i}(\\text{pre}[j] - \\text{dp}[j])$。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每次改写最左石子看似状态爆炸，真实局面有几种？',
      lead: '直接模拟数组合并看似会产生指数级不同数组；但归纳可知，最左合并石子的值永远等于原数组的前缀和 $\\text{pre}[i]$，其余石子原封不动。',
      bullets: [
        '整个局面完全由唯一整数下标 $i \\in [0, n-1]$ 决定，操作即从 $i$ 跳到任意 $j > i$ 并获得 $\\text{pre}[j]$ 分。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '直接枚举跳点 $j > i$ 为什么仍会超时？',
      lead: '定义 $\\text{dp}[i] = \\max_{j > i}(\\text{pre}[j] - \\text{dp}[j])$，在 $n \\le 10^5$ 下逐个枚举 $j$ 需要 $O(n^2)$ 时间。',
      bullets: [
        '观察发现 $\\text{dp}[i]$ 仅仅是后缀集合 $\\{\\text{pre}[j] - \\text{dp}[j] \\mid j > i\\}$ 的最大值，与 $i$ 自身毫无耦合。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '倒序扫描 + 单变量滚动维护后缀最大值',
      lead: '初始设 $\\text{best} = \\text{pre}[n-1] - \\text{dp}[n-1] = \\text{pre}[n-1]$，从 $i = n-2$ 倒序至 $1$：先令 $\\text{dp}[i] = \\text{best}$，再用 $\\text{pre}[i] - \\text{dp}[i]$ 刷新 $\\text{best}$，循环结束即得 $\\text{dp}[0]$。',
      formula: '\\text{dp}[i] = \\text{best}, \\qquad \\text{best} \\leftarrow \\max\\bigl(\\text{best},\\; \\text{pre}[i] - \\text{dp}[i]\\bigr)',
      formulaCaption: '每步 $O(1)$ 更新，总时间复杂度降至 $O(n)$。',
      bullets: [
        '注意循环只到 $i = 1$ 而不到 $i = 0$，因为每次必须至少取 $x \\ge 2$ 颗石子（不能原地停在 $j = 0$）。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '循环终点是 $i \\ge 1$ 而非 $i \\ge 0$',
      detail: '题目要求 $x > 1$，首步至少取前 $2$ 颗（对应 $j \\ge 1$），因此 $\\text{pre}[0]$ 绝不能作为候选并入 `best`。',
    },
    {
      label: '最终分差可为负数',
      detail: '当 $n = 2$ 且两数皆负（如 `[-10, -12]`）时必须全拿，结果为 `-22`；切勿将 `best` 初始化为 $0$。',
    },
  ],
  statement: {
    description: [
      'Alice 和 Bob 轮流操作一行 $n$ 颗石子（Alice 先手）。当石子数大于 $1$ 时，玩家选择 $x > 1$ 移除最左 $x$ 颗石子，获得其总和得分，并将一颗等于该总和的新石子放回最左侧。',
      '只剩一颗石子时游戏结束，返回双方最优策略下（Alice 得分 − Bob 得分）的最大值。',
    ],
    examples: [
      { input: 'stones = [-1, 2, -3, 4, -5]', output: '5', explanation: 'Alice 取前 $4$ 颗得 $2$ 分并留 $[2, -5]$，Bob 被迫全拿得 $-3$ 分，分差 $2 - (-3) = 5$。' },
      { input: 'stones = [7, -6, 5, 10, 5, -2, -6]', output: '13', explanation: 'Alice 一次拿走全部石子得 $13$ 分，游戏立即结束。' },
      { input: 'stones = [-10, -12]', output: '-22', explanation: '只能一次拿完两颗石子，分差为 $-22$。' },
    ],
    constraints: ['$2 \\le \\text{stones.length} \\le 10^5$', '$-10^4 \\le \\text{stones}[i] \\le 10^4$'],
  },
  engine: 'interval-game',
  inputFields: [
    { key: 'stones', label: 'stones', widthClass: 'w-48', placeholder: '-1, 2, -3, 4, -5', maxLength: 56 },
  ],
  presets: [
    { id: 'ex1', label: '[-1,2,-3,4,-5]', inputs: { stones: '-1, 2, -3, 4, -5' }, expectedReturn: '5' },
    { id: 'ex2', label: '[7,-6,5,10,5,-2,-6]', inputs: { stones: '7, -6, 5, 10, 5, -2, -6' }, expectedReturn: '13' },
    { id: 'ex3', label: '[-10, -12]', inputs: { stones: '-10, -12' }, expectedReturn: '-22' },
  ],
  invalidMessage: '请输入 2 到 10 个整数（用逗号分隔）。',
  codeSpecs: CODE_1872,
  generateTrace: generateTrace1872,
};

export const GAME_SPECS: V2ProblemSpec[] = [
  SPEC_486,
  SPEC_877,
  SPEC_1406,
  SPEC_1510,
  SPEC_1563,
  SPEC_1872,
];
