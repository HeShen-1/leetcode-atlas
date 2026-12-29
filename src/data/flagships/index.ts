import type { FlagshipId } from '../../lib/types';

export interface FlagshipStepContent {
  number: '01' | '02' | '03';
  tag: string;
  title: string;
  lead: string;
  bullets: string[];
  formula?: string;
  formulaCaption?: string;
}

export interface FlagshipMeta {
  id: FlagshipId;
  archetype: string;
  triggerCue: string;
  summary: string;
  timeTex: string;
  spaceTex: string;
  ladder: [FlagshipStepContent, FlagshipStepContent, FlagshipStepContent];
  pitfalls: { label: string; detail: string }[];
  statement: {
    description: string[];
    examples: { input: string; output: string; explanation?: string }[];
    constraints: string[];
  };
}

export const FLAGSHIPS: Record<FlagshipId, FlagshipMeta> = {
  1: {
    id: 1,
    archetype: '哈希互补查找',
    triggerCue: '看到「无序数组中找两个元素之和等于目标值」，优先想到**边遍历边查补数哈希表**，将 $O(n^2)$ 枚举降为 $O(n)$ 一次扫描。',
    summary: '用哈希表 $\\text{seen}$ 记录已遍历元素的值与下标，当前遍历到 $x$ 时只需 $O(1)$ 查询补数 $\\text{target} - x$ 是否已出现。',
    timeTex: 'O(n)',
    spaceTex: 'O(n)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '两层循环枚举下标对 $(i, j)$ 为什么低效？',
        lead: '数组长度可达 $n \\le 10^4$，双重循环需检查 $\\frac{n(n-1)}{2}$ 对元素，时间复杂度为 $O(n^2)$。',
        bullets: [
          '每次固定 $\\text{nums}[i]$ 后，内层循环都在重复线性扫描其余元素，没有复用已经看过的数值信息。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '把「配对枚举」转化为「$O(1)$ 查补数」',
        lead: '固定当前元素 $\\text{nums}[i]$ 后，能与它凑出 $\\text{target}$ 的另一半唯一确定为 $\\text{need} = \\text{target} - \\text{nums}[i]$。如果之前已经见过 $\\text{need}$，立刻就能配对返回。',
        bullets: [
          '用哈希表 $\\text{seen}$ 保存「数值 $\\to$ 下标」的映射，即可将内层 $O(n)$ 查找压缩到平均 $O(1)$。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '单遍扫描：先查补数，未命中再入表',
        lead: '遍历下标 $i$ 时，先检查 $\\text{need} = \\text{target} - \\text{nums}[i]$ 是否在 $\\text{seen}$ 中；若存在直接返回 $[\\text{seen}[\\text{need}], i]$，否则将 $\\text{seen}[\\text{nums}[i]] = i$ 存入表后继续。',
        formula: '\\text{need} = \\text{target} - \\text{nums}[i], \\qquad \\text{need} \\in \\text{seen} \\implies \\text{return } \\bigl[\\text{seen}[\\text{need}],\\, i\\bigr]',
        formulaCaption: '先查后写天然保证不会将同一个下标 $i$ 复用两次，且恰好在遇到答案第二个数时立即结束。',
        bullets: [
          '最多扫描每个元素一次，时间复杂度 $O(n)$，哈希表空间复杂度 $O(n)$。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '必须先查后写',
        detail: '若先将 $\\text{nums}[i]$ 写入 $\\text{seen}$ 再查补数，当 $2 \\times \\text{nums}[i] = \\text{target}$ 时会误把同一个元素匹配给自己。',
      },
      {
        label: '重复数值如何处理',
        detail: '若答案由两个相同数值构成（如 $[3, 3]$ 与 $\\text{target} = 6$），遍历到第二个 $3$ 时会先命中第一个 $3$ 并直接返回，不会被覆盖。',
      },
      {
        label: '返回下标而非元素值',
        detail: '题目要求返回下标数组 $[j, i]$，哈希表的 value 存的必须是下标而不是出现次数。',
      },
    ],
    statement: {
      description: [
        '给定一个整数数组 $\\text{nums}$ 和一个整数目标值 $\\text{target}$，请你在该数组中找出和为目标值 $\\text{target}$ 的那两个整数，并返回它们的数组下标。',
        '你可以假设每种输入只会对应一个答案，并且同一个元素不能在答案里重复出现。',
      ],
      examples: [
        { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]', explanation: '因为 $\\text{nums}[0] + \\text{nums}[1] = 2 + 7 = 9$，返回 $[0, 1]$。' },
        { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]', explanation: '遍历到下标 $2$（值 $4$）时，在表中查到补数 $2$ 位于下标 $1$。' },
      ],
      constraints: ['$2 \\le \\text{nums.length} \\le 10^4$', '$-10^9 \\le \\text{nums}[i], \\text{target} \\le 10^9$', '只会存在一个有效答案'],
    },
  },
  3: {
    id: 3,
    archetype: '滑动窗口',
    triggerCue: '看到「不含重复字符的最长连续子串」，优先想到**双指针滑动窗口 + 上次出现下标**，发现冲突立即将左边界跳到 $\\max(\\text{left}, p + 1)$。',
    summary: '右指针逐格扩张，用哈希表记录字符上次出现下标 $p$，遇重复字符时左边界跳跃收缩，保持窗口 $[\\text{left}, \\text{right}]$ 内始终无重复。',
    timeTex: 'O(n)',
    spaceTex: 'O(\\min(n, |\\Sigma|))',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '枚举所有起止区间 $[l, r]$ 为什么存在大量重复？',
        lead: '字符串长度可达 $n \\le 5 \\times 10^4$，枚举所有子串并校验字符唯一性需要 $O(n^2)$ 甚至 $O(n^3)$ 时间，必然超时。',
        bullets: [
          '当 $[l, r]$ 已经出现重复字符时，任何更长区间 $[l, r+k]$ 都不可能合法，继续向右扩展毫无意义。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '冲突发生时，左边界至少要跨过上次出现位置 $p$',
        lead: '设窗口 $[\\text{left}, r-1]$ 无重复字符。新加入 $s[r]$ 时，若它上次出现在下标 $p \\ge \\text{left}$，则窗口内已有重复，必须把左边界直接移到 $p + 1$，舍弃粉色冲突段 $[\\text{left}, p]$。',
        bullets: [
          '若 $p < \\text{left}$，说明旧字符早已滑出当前窗口，不构成冲突，左边界保持不动。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '左右指针单调右移，$O(n)$ 维护最大无重复窗口',
        lead: '维护字典 $\\text{last}[c]$ 记录字符 $c$ 最近一次出现的下标。右指针 $r$ 从 $0$ 扫到 $n-1$，遇窗口内重复就将 $\\text{left}$ 跳至 $p + 1$，随后更新 $\\text{last}[s[r]] = r$ 并以 $r - \\text{left} + 1$ 刷新答案。',
        formula: '\\text{left} = \\max\\bigl(\\text{left},\\, \\text{last}[s[r]] + 1\\bigr), \\qquad \\text{ans} = \\max_{0 \\le r < n} (r - \\text{left} + 1)',
        formulaCaption: '两指针均只向右移动不回头，每个字符至多被访问一次。',
        bullets: [
          '跳跃式更新无需逐步收缩，代码简洁且严格保持窗口无重复不变量。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '$\\text{left}$ 严禁向左回退',
        detail: '如 `"abba"` 遍历到末尾的 `a` 时，上次出现位置 $p = 0 < \\text{left} = 2$；必须校验 $p \\ge \\text{left}$ 或取 $\\max(\\text{left}, p + 1)$，不能直接赋值 $p + 1$。',
      },
      {
        label: '先判断冲突再更新 $\\text{last}$',
        detail: '若先写入 $\\text{last}[s[r]] = r$，会覆盖掉旧下标 $p$，导致无法识别窗口内冲突。',
      },
      {
        label: '空串与全同字符边界',
        detail: '输入为空串时循环不执行，直接返回 $0$；全相同字符（如 `"aaaa"`）每步窗口长度恒为 $1$。',
      },
    ],
    statement: {
      description: [
        '给定一个字符串 $s$，请你找出其中不含有重复字符的最长连续子串的长度。',
      ],
      examples: [
        { input: 's = "abcabcbb"', output: '3', explanation: '无重复字符的最长子串是 `"abc"`，长度为 $3$。' },
        { input: 's = "pwwkew"', output: '3', explanation: '无重复字符的最长子串是 `"wke"`，长度为 $3$（注意 `"pwke"` 是子序列而非子串）。' },
      ],
      constraints: ['$0 \\le s.\\text{length} \\le 5 \\times 10^4$', '$s$ 由英文字母、数字、符号和空格组成'],
    },
  },
  1658: {
    id: 1658,
    archetype: '逆向滑动窗口',
    triggerCue: '看到「只能从正整数数组两端移除元素使和等于 $x$、求最少移除次数」，优先想到**正难则反**：等价于求中间和为 $\\text{total} - x$ 的最长连续子数组。',
    summary: '把两端移除转化为中间保留和为 $\\text{target} = \\text{total} - x$ 的最长连续子数组；因元素全为正数，窗口和单调变化，滑动窗口 $O(n)$ 求解。',
    timeTex: 'O(n)',
    spaceTex: 'O(1)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '同时从左右两端枚举移除方案为什么棘手？',
        lead: '每步都可以选最左或最右元素，若做递归搜索是指数级；即便枚举前缀长度 $a$ 与后缀长度 $b$，在 $n \\le 10^5$ 下 $O(n^2)$ 枚举也会超时。',
        bullets: [
          '两端操作彼此牵制，很难直接用单向指针刻画「最优选择哪一端」。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '正难则反：两端移除之和 $= x$ $\\iff$ 中间保留之和 $= \\text{total} - x$',
        lead: '无论从两端怎么删，最终留在数组里的必然是一段**连续的中间子数组** $[\\text{left}, \\text{right}]$。总和减去两端删掉的 $x$，中间保留段的和必然恰好等于 $\\text{target} = \\text{total} - x$。',
        bullets: [
          '想让两端移除的元素个数最少，等价于让中间保留的连续子数组长度 $\\text{maxLen}$ 最大，最终答案为 $n - \\text{maxLen}$。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '正数单调性保证 $O(n)$ 滑动窗口一次求解',
        lead: '因为 $\\text{nums}[i] \\ge 1$ 全为正整数，右扩一定让窗口和增大，左缩一定让窗口和减小。右指针每加入一个元素，只要当前窗口和大于 $\\text{target}$ 就持续右移左指针，相等时更新最长保留长度。',
        formula: '\\text{target} = \\sum_{k=0}^{n-1}\\text{nums}[k] - x, \\qquad \\text{ans} = n - \\max\\Bigl\\{r - l + 1 \\;\\Big|\\; \\sum_{k=l}^{r}\\text{nums}[k] = \\text{target}\\Bigr\\}',
        formulaCaption: '当 $\\text{target} < 0$ 时说明全部元素之和也不足 $x$，可直接返回 $-1$。',
        bullets: [
          '粉色区域表示两端被移除的元素，天蓝色区域表示中间保留的连续窗口，互补关系一目了然。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '$\\text{maxLen}$ 必须初始化为 $-1$',
        detail: '若初始化为 $0$，在 $\\text{target} = 0$（需全移除，合法空窗口长度为 $0$）时无法区分「保留 $0$ 个」与「无解」。初始化为 $-1$ 可彻底避免混淆。',
      },
      {
        label: '先特判 $\\text{target} < 0$',
        detail: '当数组总和小于 $x$ 时，$\\text{target} < 0$，内层缩窗循环若不设边界会越界；开局直接返回 $-1$ 最安全。',
      },
      {
        label: '正数约束是前提',
        detail: '滑动窗口能单调收缩依赖于 $\\text{nums}[i] > 0$；若数组含负数则窗口和不再单调，需改用前缀和 + 哈希表。',
      },
    ],
    statement: {
      description: [
        '给你一个正整数数组 $\\text{nums}$ 和一个整数 $x$。每一次操作时，你应当移除数组 $\\text{nums}$ 最左边或最右边的元素，然后从 $x$ 中减去该元素的值。',
        '如果可以将 $x$ 恰好减到 $0$，返回最小操作数；否则，返回 $-1$。',
      ],
      examples: [
        { input: 'nums = [1, 1, 4, 2, 3], x = 5', output: '2', explanation: '移除末尾的 $2$ 和 $3$（中间保留 $[1, 1, 4]$，和为 $11 - 5 = 6$），最少操作 $2$ 次。' },
        { input: 'nums = [3, 2, 20, 1, 1, 3], x = 10', output: '5', explanation: '移除前 $2$ 个与后 $3$ 个元素（中间保留 $[20]$，和为 $30 - 10 = 20$），共 $5$ 次。' },
      ],
      constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^4$', '$1 \\le x \\le 10^9$'],
    },
  },
  32: {
    id: 32,
    archetype: '下标栈与哨兵',
    triggerCue: '看到「仅含左右括号的字符串求最长有效连续括号子串」，优先想到**下标栈 + 哨兵栈底**，始终用栈顶保存上一个未匹配右括号的下标。',
    summary: '栈内保存字符下标并预先压入哨兵 $-1$：遇左括号入栈，遇右括号先弹栈，栈空则以当前下标更新哨兵，否则用 $i - \\text{stack.top}()$ 更新最大长度。',
    timeTex: 'O(n)',
    spaceTex: 'O(n)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '逐段枚举子串检验括号合法性为什么超时？',
        lead: '字符串长度可达 $n \\le 3 \\times 10^4$，枚举每个起止区间并验证匹配需要 $O(n^3)$（优化后仍为 $O(n^2)$），无法通过大数据量。',
        bullets: [
          '如果栈里只存字符 `(` 与 `)`，匹配弹出后无法直接得知相邻有效段合并后的总长度。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '有效括号长度取决于「上一个尚未匹配的边界下标」',
        lead: '只要在栈底永远保留「最后一个没有被匹配的右括号下标」（开局设为哨兵 $-1$），每当遇到一个能成功匹配的 `)` 并弹出配对的 `(` 后，新的栈顶正好就是当前连续有效段的左开边界。',
        bullets: [
          '若弹出后栈变为空，说明刚才弹出的其实是旧哨兵——当前 `)` 无人可配，它自然成为新的 Pink 断层哨兵压入栈底。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '单栈一次扫描：压左弹右，差值即长度',
        lead: "初始令 $\\text{stack} = [-1]$。遍历 $i \\in [0, n-1]$：若 $s[i] = \\text{'('}$ 则压入下标 $i$；若 $s[i] = \\text{')'}$ 则先弹栈，栈空则压入 $i$ 更新断层边界，非空则用 $i - \\text{stack}[\\text{top}]$ 更新答案。",
        formula: '\\text{len}(i) = i - \\text{stack}[\\text{top}], \\qquad \\text{stack}_0 = [-1]',
        formulaCaption: '区间 $(\\text{stack}[\\text{top}],\\, i]$ 内的所有括号全部已两两抵消，且长度恰好覆盖相邻拼接段（如 `()()`）。',
        bullets: [
          '每个下标至多入栈一次、出栈一次，时间与空间复杂度均为 $O(n)$。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '忘记初始化哨兵 $-1$',
        detail: '若栈初始为空，面对 `"()"` 时在 $i = 1$ 弹出 `0` 后栈会变空，无法算出 $1 - (-1) = 2$。',
      },
      {
        label: '遇 `)` 必须先弹栈再判空',
        detail: '先弹出栈顶后，若栈为空说明刚才弹掉的是旧哨兵而非 `(`，此时必须把当前下标 $i$ 压回栈作为新哨兵，绝不能计算长度。',
      },
      {
        label: '区分有效子串与总配对数',
        detail: '如 `"()(()"` 中两段有效括号被下标 $2$ 的未匹配 `(` 隔开，栈顶停在 `2` 处，正确结果为 $2$ 而非 $4$。',
      },
    ],
    statement: {
      description: [
        '给你一个只包含 `\'(\'` 和 `\')\'` 的字符串，找出最长有效（格式正确且连续）括号子串的长度。',
      ],
      examples: [
        { input: 's = "(()"', output: '2', explanation: '最长有效括号子串是 `"()"`，长度为 $2$。' },
        { input: 's = ")()())"', output: '4', explanation: '最长有效括号子串是 `"()()"`，由下标 $1 \\sim 4$ 组成，长度为 $4$。' },
      ],
      constraints: ['$0 \\le s.\\text{length} \\le 3 \\times 10^4$', '$s[i]$ 为 `\'(\'` 或 `\')\'`'],
    },
  },
  704: {
    id: 704,
    archetype: '二分搜索空间',
    triggerCue: '看到「升序无重复数组中查找目标值并返回下标」，优先想到**闭区间二分查找**，每轮用中点比较把搜索空间 $[l, r]$ 严格折半。',
    summary: '维护闭区间 $[\\text{left}, \\text{right}]$ 的循环不变量，每步计算防溢出中点 $\\text{mid}$ 并依据大小关系直接淘汰半边区间，在 $O(\\log n)$ 内定位目标或确认不存在。',
    timeTex: 'O(\\log n)',
    spaceTex: 'O(1)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '从左到右线性扫描浪费了什么信息？',
        lead: '逐个比对元素的时间复杂度为 $O(n)$，最坏情况下需要检查全部 $n$ 个元素，完全没有利用「数组按升序严格递增」这一强结构条件。',
        bullets: [
          '在有序数组中，任何一次比较都能给出方向信息，而不仅仅是「相等或不相等」。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '一次中点比较，直接排除一整半候选空间',
        lead: '取当前闭区间 $[\\text{left}, \\text{right}]$ 的中点 $\\text{mid}$：若 $\\text{nums}[\\text{mid}] < \\text{target}$，则左侧 $[\\text{left}, \\text{mid}]$ 全部小于目标，可整段排除；反之右侧 $[\\text{mid}, \\text{right}]$ 全部大于目标，也可整段排除。',
        bullets: [
          '每次比较都将搜索范围减半，粉色淘汰区不会再被访问。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '闭区间循环不变量：$[\\text{left}, \\text{right}]$ 始终包含所有可能解',
        lead: '令循环条件为 $\\text{left} \\le \\text{right}$，中点取 $\\text{mid} = \\text{left} + \\lfloor(\\text{right} - \\text{left}) / 2\\rfloor$。命中立即返回 $\\text{mid}$；否则严格缩至 $\\text{mid} + 1$ 或 $\\text{mid} - 1$，当区间变空（$\\text{left} > \\text{right}$）时返回 $-1$。',
        formula: '\\text{mid} = \\text{left} + \\left\\lfloor\\frac{\\text{right} - \\text{left}}{2}\\right\\rfloor, \\qquad T(n) = T\\!\\left(\\frac{n}{2}\\right) + O(1) = O(\\log n)',
        formulaCaption: '区间长度每次至少减半，即使 $n = 10^4$ 也至多只需 $14$ 次比较。',
        bullets: [
          '只使用三个整型下标指针，额外空间复杂度严格为 $O(1)$。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '闭区间必须写 $\\text{left} \\le \\text{right}$',
        detail: '当 $\\text{left} = \\text{right}$ 时闭区间 $[\\text{left}, \\text{right}]$ 仍含 $1$ 个合法候选元素；若漏写等号，单元素命中场景会直接错失答案。',
      },
      {
        label: '边界更新必须跳过 $\\text{mid}$',
        detail: '$\\text{mid}$ 已经比较过且不等于 $\\text{target}$，下一轮必须收缩为 $\\text{mid} + 1$ 或 $\\text{mid} - 1$，否则在区间长度为 $1$ 或 $2$ 时会陷入死循环。',
      },
      {
        label: '防加法溢出写法',
        detail: '在 C++/Java/Go 中推荐写 $\\text{left} + (\\text{right} - \\text{left}) / 2$，避免 $\\text{left} + \\text{right}$ 超出 $32$ 位整型上限。',
      },
    ],
    statement: {
      description: [
        '给定一个 $n$ 个元素有序的（升序）整型数组 $\\text{nums}$ 和一个目标值 $\\text{target}$，写一个函数搜索 $\\text{nums}$ 中的 $\\text{target}$，如果目标值存在返回下标，否则返回 $-1$。',
      ],
      examples: [
        { input: 'nums = [-1, 0, 3, 5, 9, 12], target = 9', output: '4', explanation: '$9$ 出现在 $\\text{nums}$ 中且下标为 $4$。' },
        { input: 'nums = [-1, 0, 3, 5, 9, 12], target = 2', output: '-1', explanation: '$2$ 不存在于 $\\text{nums}$ 中，因此返回 $-1$。' },
      ],
      constraints: ['$1 \\le \\text{nums.length} \\le 10^4$', '$-10^4 < \\text{nums}[i], \\text{target} < 10^4$', '$\\text{nums}$ 中的所有元素是不重复的且按升序排列'],
    },
  },
  2262: {
    id: 2262,
    archetype: '线性贡献递推',
    triggerCue: '看到「所有连续子串的不同字符统计之和」，优先想到**固定右端点算新增贡献**，只维护每个字符上次出现位置 $p$。',
    summary: '用上次出现位置 $p$ 把左端点一刀切为 $+0$ 冲突区与 $+1$ 增益区，$O(n)$ 求出所有子串引力之和。',
    timeTex: 'O(n)',
    spaceTex: 'O(1)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '逐个枚举所有子串 $[l, r]$ 为什么会超时？',
        lead: '字符串长度可达 $n \\le 10^5$，非空连续子串总数高达 $\\frac{n(n+1)}{2} \\approx 5 \\times 10^9$。两层循环枚举左右端点并维护字符集合，时间复杂度为 $O(n^2)$，必然超时。',
        bullets: [
          '相邻子串共享绝大部分前缀，重复统计同一批字符导致大量冗余计算。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '固定右端点 $r$，观察新字符 $s[r]$ 的增量划分',
        lead: '设所有以 $r-1$ 结尾的子串引力和为 $F(r-1)$。将这些子串整体向右延伸一格接上 $s[r]$，并补上单字符子串 $s[r..r]$，记 $p = \\text{last}[s[r]]$ 为上次出现下标（未出现取 $-1$）。',
        bullets: [
          '左端点 $l \\in [0, p]$：旧子串已经包含 $s[r]$，延伸后引力变化为 $+0$（粉色冲突区）。',
          '左端点 $l \\in (p, r]$：旧子串不含 $s[r]$，这 $r - p$ 个子串的引力各自 $+1$（天蓝增益区）。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '一次减法 $r - p$ 合并整段左端点的增量',
        lead: '无需枚举左端点。每个右端点只需 $O(1)$ 查表得到 $p$，立即递推 $F(r)$ 并累加到总答案；由于每个子串都有唯一右端点，总和不重不漏。',
        formula: 'F(r) = F(r - 1) + \\bigl(r - \\text{last}[s[r]]\\bigr), \\qquad \\text{Answer} = \\sum_{r=0}^{n-1} F(r)',
        formulaCaption: '首次出现时 $\\text{last}[s[r]] = -1$，单字符子串 $s[r..r]$ 已自动包含在左端点 $l = r$ 的增益内。',
        bullets: [
          '仅维护长度为 $26$ 的数组 $\\text{last}$ 与两个标量，额外空间严格 $O(1)$。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '先查后写与哨兵 $-1$',
        detail: '先读取旧位置 $p = \\text{last}[\\text{slot}]$ 计算 $r - p$，再写回 $\\text{last}[\\text{slot}] = r$；未出现时哨兵 $-1$ 恰好给出 $r - (-1) = r + 1$。',
      },
      {
        label: '区分当前和与总答案',
        detail: '$\\text{ending}$ 只记录以当前右端点 $r$ 结尾的引力和，每轮必须累加进 $\\text{total}$。',
      },
      {
        label: '$64$ 位整数防溢出',
        detail: '当 $n = 10^5$ 时答案可达 $1.3 \\times 10^{11}$，超过 $32$ 位有符号整型上限，需使用 $64$ 位整数累加。',
      },
    ],
    statement: {
      description: [
        '一个字符串的「引力」定义为其中不同字符的个数。给定字符串 $s$，返回所有非空连续子串的引力总和。',
        '相同文本出现在不同区间时，分别计入答案。',
      ],
      examples: [
        { input: 's = "abbca"', output: '28', explanation: '长度 $1 \\sim 5$ 的子串引力和依次为 $5 + 7 + 7 + 6 + 3 = 28$。' },
        { input: 's = "code"', output: '20', explanation: '四个字符互不相同，总和为 $4\\times 1 + 3\\times 2 + 2\\times 3 + 1\\times 4 = 20$。' },
      ],
      constraints: ['$1 \\le s.\\text{length} \\le 10^5$', '$s$ 仅由小写英文字母组成'],
    },
  },
  1254: {
    id: 1254,
    archetype: '二维网格波前洪泛',
    triggerCue: '看到「二维网格中不触碰边界的连通块计数」，优先想到**先从四条边界淹没淘汰，再统计剩余内部连通块**。',
    summary: '逆否转化为「不触边即封闭」：先沿四边洪泛排除所有触边陆地，再统计内部剩余连通块。',
    timeTex: 'O(mn)',
    spaceTex: 'O(mn)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '直接验证“四周完全被 $1$ 包围”为什么容易出错？',
        lead: '网格中的 $0$ 连通块可以呈任意蜿蜒或嵌套形态，很难靠局部轮廓判断封闭性；本题中 $0$ 表示陆地、$1$ 表示水域，与常见岛屿题语义相反。',
        bullets: [
          '单遍递归若用逻辑与 `&&` 短路，可能在发现触边后提前返回，遗漏同一连通块其余格子的访问标记。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '逆否转化：一座岛不封闭，当且仅当它触及矩阵边界',
        lead: '只要一个 $0$ 连通块内至少有一个格子位于四条外边界上，它就无法被 $1$ 完全包围。先从四边出发把所有触边连通块整体淹没，剩余的 $0$ 必然全部封闭。',
        bullets: [
          '两阶段拆分彻底解耦「排除不合法块」与「计数封闭岛」，消除状态回传与短路陷阱。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '两阶段波前洪泛：先清边界，再数内部',
        lead: '每个格子至多入队一次、被翻转一次。先沿四条边界执行波前扩散淹没所有触边陆地，再遍历内部区域，每遇到一个未访问的 $0$ 即计数加一并淹没整岛。',
        formula: '\\text{ClosedIslands} = \\#\\bigl\\{\\text{0-components in } G \\setminus \\text{Flood}(\\partial G)\\bigr\\}',
        formulaCaption: '$\\partial G$ 表示矩阵四条外边界上的陆地格，$\\text{Flood}(\\partial G)$ 为从边界四向可达的全部陆地集合。',
        bullets: [
          '第一阶段（粉色）：从四条边界淹没所有触边陆地；第二阶段（天蓝至翠绿）：逐一发现并确认内部封闭岛。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '$0$ 与 $1$ 的语义',
        detail: '本题 $0$ 代表陆地、$1$ 代表水域，淹没陆地对应将 $\\text{grid}[r][c]$ 由 $0$ 改为 $1$。',
      },
      {
        label: '入队前立即标记',
        detail: '将相邻陆地 $(nr, nc)$ 压入队列前必须立即置为 $1$，防止同一格被多个邻居重复入队。',
      },
      {
        label: '单行单列与嵌套岛',
        detail: '当 $m = 1$ 或 $n = 1$ 时所有格子都贴边，答案恒为 $0$；被一圈 $1$ 隔开的内外两个 $0$ 区域互不连通，分别计为独立封闭岛。',
      },
    ],
    statement: {
      description: [
        '二维矩阵 $\\text{grid}$ 由 $0$（土地）和 $1$（水）组成。岛是由最大四方向连通的 $0$ 组成的区域，封闭岛是指完全由 $1$ 包围的岛。',
        '请返回封闭岛屿的数目。',
      ],
      examples: [
        { input: '5×8 示例网格', output: '2', explanation: '右侧贴边长条陆地触边被排除，内部有 $2$ 座完全被 $1$ 包围的封闭岛。' },
        { input: '[[0,0,1,0,0],[0,1,0,1,0],[0,1,1,1,0]]', output: '1', explanation: '四周贴边的 $0$ 均不封闭，仅正中央单格 $0$ 被 $1$ 完全包围。' },
      ],
      constraints: ['$1 \\le m, n \\le 100$', '$\\text{grid}[i][j] \\in \\{0, 1\\}$'],
    },
  },
  1140: {
    id: 1140,
    archetype: '区间博弈二维 DP',
    triggerCue: '看到「双人轮流从头取 $1 \\sim 2M$ 堆、双方最优求先手最大得分」，优先想到**后缀和化简零和博弈**：$\\text{dp}[i][M] = \\text{suffix}[i] - \\min_{1 \\le x \\le 2M} \\text{dp}[i+x][\\max(M, x)]$。',
    summary: '用「后缀和减去对手最优」消解零和博弈，倒序填写 $\\text{dp}[i][M]$ 求出先手最高得分。',
    timeTex: 'O(n^3)',
    spaceTex: 'O(n^2)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '为什么仅凭当前下标 $i$ 无法确定状态？',
        lead: '每回合允许拿走前 $x \\in [1, 2M]$ 堆，且下一轮上限会动态更新为 $\\max(M, x)$。同样面对剩余区间 $[i, n-1]$，不同的 $M$ 对应不同的可选步数。',
        bullets: [
          '直接展开博弈树搜索，分支因子随 $M$ 增长，最坏时间复杂度呈指数级。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '用二维状态 $(i, M)$ 配合零和转化消解对抗',
        lead: '剩余区间 $[i, n-1]$ 的总石子数为固定值 $\\text{suffix}[i]$。我方拿走前 $x$ 堆后，对手将在 $(i+x, \\max(M, x))$ 下拿到最优值 $\\text{dp}[i+x][\\max(M, x)]$，其余石子全部归我方。',
        bullets: [
          '零和博弈中「最大化我方总得分」完全等价于「最小化对手在剩余子问题中的最优得分」。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '倒序填表 $\\text{dp}[i][M]$：一把拿光剪枝 + 最优转移',
        lead: '按 $i$ 从 $n-1$ 倒推至 $0$，确保所有更靠右的子状态均已就绪。若 $i + 2M \\ge n$ 可直接取走剩余全部石子，否则枚举 $x \\in [1, 2M]$ 取最大值，答案为 $\\text{dp}[0][1]$。',
        formula: '\\text{dp}[i][M] = \\begin{cases} \\text{suffix}[i], & i + 2M \\ge n \\\\[4pt] \\text{suffix}[i] - \\displaystyle\\min_{1 \\le x \\le 2M} \\text{dp}\\bigl[i+x\\bigr]\\bigl[\\max(M, x)\\bigr], & i + 2M < n \\end{cases}',
        formulaCaption: '其中 $\\text{suffix}[i] = \\sum_{k=i}^{n-1} \\text{piles}[k]$ 可预先 $O(n)$ 倒序算出。',
        bullets: [
          '状态总数 $O(n^2)$，单状态转移 $O(n)$，整体时间复杂度 $O(n^3)$，在 $n \\le 100$ 下轻松通过。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '$M$ 只能单调不减',
        detail: '下一轮参数必须是 $\\max(M, x)$ 而非直接赋值为 $x$；若当前 $M$ 较大而本步只取 $1$ 堆，$M$ 仍保持不变。',
      },
      {
        label: '全拿剪枝 $i + 2M \\ge n$',
        detail: '由于每堆石子数均为正整数，一旦当前步数足以拿光剩余石子，直接全拿必为最优。',
      },
      {
        label: '外层下标必须倒序',
        detail: '$\\text{dp}[i][M]$ 依赖行号更大的状态 $\\text{dp}[i+x][\\cdot]$，因此 $i$ 必须从 $n-1$ 递减至 $0$。',
      },
    ],
    statement: {
      description: [
        'Alice 和 Bob 轮流从一排正整数石子堆 $\\text{piles}$ 的最前端取石子，Alice 先手，初始 $M = 1$。',
        '每回合当前玩家可拿走剩下的前 $X$ 堆（$1 \\le X \\le 2M$），随后令 $M = \\max(M, X)$。两人都发挥最佳水平，返回 Alice 能得到的最大石子总数。',
      ],
      examples: [
        { input: 'piles = [2, 7, 9, 4, 4]', output: '10', explanation: 'Alice 先拿 $1$ 堆（$2$），Bob 拿 $2$ 堆（$7,9$），Alice 拿剩余 $2$ 堆（$4,4$），共得 $10$ 颗。' },
        { input: 'piles = [1, 2, 3, 4, 5, 100]', output: '104', explanation: 'Alice 开局拿 $1$ 堆迫使 Bob 无法触及 $100$，最终获得 $104$ 颗。' },
      ],
      constraints: ['$1 \\le \\text{piles.length} \\le 100$', '$1 \\le \\text{piles}[i] \\le 10^4$'],
    },
  },
};

export const FLAGSHIP_LIST: FlagshipMeta[] = [
  FLAGSHIPS[1],
  FLAGSHIPS[3],
  FLAGSHIPS[1658],
  FLAGSHIPS[32],
  FLAGSHIPS[704],
  FLAGSHIPS[2262],
  FLAGSHIPS[1254],
  FLAGSHIPS[1140],
];
