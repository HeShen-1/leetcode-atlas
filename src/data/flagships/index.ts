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
  209: {
    id: 209,
    archetype: '滑动窗口',
    triggerCue: '看到「正整数数组中寻找和 $\\ge \\text{target}$ 的最短连续子数组」，优先想到**双指针滑动窗口**：右扩至达标，再持续左缩逼近最短长度。',
    summary: '利用正数前缀单调递增性质，右指针扩张蓄和至 $\\text{sum} \\ge \\text{target}$，随即内层循环不断右移左指针收缩窗口并刷新最短长度。',
    timeTex: 'O(n)',
    spaceTex: 'O(1)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '两层循环枚举所有连续子数组 $[l, r]$ 为什么慢？',
        lead: '数组长度可达 $n \\le 10^5$，枚举左右端点并累加区间和需要 $O(n^2)$ 时间，在大规模输入下必然超时。',
        bullets: [
          '当 $[l, r]$ 的和已经达到 $\\text{target}$ 时，固定左端点继续向右扩大 $[l, r+k]$ 只会更长，毫无意义。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '正数单调性让左右指针均无需回头',
        lead: '因为所有元素 $\\text{nums}[i] \\ge 1$，一旦 $[\\text{left}, \\text{right}]$ 满足 $\\text{sum} \\ge \\text{target}$，记录长度后即可放心把 $\\text{left}$ 右移一步尝试更短区间；后续更大的 $\\text{right}$ 也不再需要已经淘汰的旧 $\\text{left}$。',
        bullets: [
          '每个元素至多进入窗口一次、离开窗口一次，均摊时间严格线性。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '外扩内缩模板：达标即记录并立刻收缩',
        lead: '右指针 $r$ 从 $0$ 遍历到 $n-1$ 累加 $\\text{sum}$；只要 $\\text{sum} \\ge \\text{target}$，就用 $r - l + 1$ 刷新最小长度并减去 $\\text{nums}[l]$、右移 $l$。若全程未达标则返回 $0$。',
        formula: '\\text{ans} = \\min\\Bigl\\{r - l + 1 \\;\\Big|\\; \\sum_{k=l}^{r}\\text{nums}[k] \\ge \\text{target}\\Bigr\\}',
        formulaCaption: '两指针总移动次数不超过 $2n$，时间 $O(n)$，空间 $O(1)$。',
        bullets: [
          '与 #3 / #1658 共享同一套滑动窗口骨架，区别仅在「何时触发左边界收缩」。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '无解时必须返回 $0$',
        detail: '初始哨兵设为 $\\text{ans} = n + 1$；循环结束后若 $\\text{ans} > n$ 说明全部元素之和仍小于 $\\text{target}$，返回 $0$。',
      },
      {
        label: '内层必须是 `while` 而非 `if`',
        detail: '当加入一个极大的 $\\text{nums}[r]$ 时，可能需要连续移除多个左端元素才能逼近真正最短的合法窗口。',
      },
      {
        label: '仅适用于正整数数组',
        detail: '若数组包含负数，缩窗未必减和，需改用前缀和 + 单调队列（见 #862）。',
      },
    ],
    statement: {
      description: [
        '给定一个含有 $n$ 个正整数的数组 $\\text{nums}$ 和一个正整数 $\\text{target}$。',
        '找出该数组中满足其总和大于等于 $\\text{target}$ 的长度最小的连续子数组，并返回其长度；如果不存在符合条件的子数组，返回 $0$。',
      ],
      examples: [
        { input: 'target = 7, nums = [2, 3, 1, 2, 4, 3]', output: '2', explanation: '子数组 $[4, 3]$ 是该条件下长度最小的子数组。' },
        { input: 'target = 4, nums = [1, 4, 4]', output: '1', explanation: '单个元素 $[4]$ 即可满足总和 $\\ge 4$。' },
      ],
      constraints: ['$1 \\le \\text{target} \\le 10^9$', '$1 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i] \\le 10^4$'],
    },
  },
  2104: {
    id: 2104,
    archetype: '单调栈贡献',
    triggerCue: '看到「所有连续子数组的最大值与最小值之差的总和」，优先想到**拆分极值贡献 + 两次单调栈**：用弹出时机锁定管辖区间 $(L, R)$。',
    summary: '把范围和拆成「所有子数组最大值之和 $-$ 所有子数组最小值之和」，两次单调栈在元素 $k$ 弹出时一次性结算 $a_k \\cdot (k - L) \\cdot (R - k)$。',
    timeTex: 'O(n)',
    spaceTex: 'O(n)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '枚举每个子数组滚动更新最值为什么不够优雅？',
        lead: '两层循环固定左端点并向右维护当前 $\\max$ 与 $\\min$，复杂度为 $O(n^2)$。虽能勉强通过 $n \\le 1000$，却没有抓住单调栈的线性贡献本质。',
        bullets: [
          '相邻子数组共享同一个最大值或最小值，反复累加同一极值存在大量冗余。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '拆成两笔账：最大值总和 $-$ 最小值总和',
        lead: '由于 $\\sum (\\max - \\min) = \\sum \\max - \\sum \\min$，只需分别统计每个下标 $k$ 作为多少段子数组的最大值（与最小值）。设左侧最近严格更大下标为 $L$，右侧最近大于等于下标为 $R$，则合法区间共有 $(k - L)(R - k)$ 段。',
        bullets: [
          '一侧严格不等、另一侧允许相等，保证含重复极值的子数组被唯一归属，不重不漏。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '单调栈在「弹出瞬间」同时拿到左右边界 $L$ 与 $R$',
        lead: '以最大值贡献为例：维护单调递减下标栈。当 $a_i \\ge a_{\\text{top}}$（或到达末尾哨兵 $i = n$）弹出 $k$ 时，当前扫描位置 $i$ 就是右边界 $R$，弹出后的新栈顶就是左边界 $L$（栈空为 $-1$），直接累加 $a_k \\cdot (k-L)(i-k)$。',
        formula: '\\text{Ans} = \\sum_{k=0}^{n-1} a_k (k - L_{\\max})(R_{\\max} - k) - \\sum_{k=0}^{n-1} a_k (k - L_{\\min})(R_{\\min} - k)',
        formulaCaption: '每个下标入栈一次、出栈一次，两遍单调栈总时间严格 $O(n)$。',
        bullets: [
          '乘法前务必转为 $64$ 位整型，避免大数值与区间数量相乘溢出。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '等值归属防重复计数',
        detail: '最大值栈弹出条件写 `nums[top] <= nums[i]`，最小值栈写 `nums[top] >= nums[i]`，统一将相等极值归给更靠右的下标。',
      },
      {
        label: '末尾哨兵 $i = n$ 清栈',
        detail: '循环必须跑到 $i = n$ 强制弹出栈内残留元素，否则右侧没有更大/更小元素的下标永远不会被结算。',
      },
      {
        label: '乘法前扩 $64$ 位整数',
        detail: '元素绝对值可达 $10^9$，单边极值和可达 $10^{15}$ 量级，必须在乘法前强转 `int64` / `long long` / `long`。',
      },
    ],
    statement: {
      description: [
        '给你一个整数数组 $\\text{nums}$。子数组的**范围**是子数组中最大元素和最小元素的差值。',
        '返回 $\\text{nums}$ 中**所有**非空连续子数组范围的**和**。',
      ],
      examples: [
        { input: 'nums = [1, 2, 3]', output: '4', explanation: '长度为 $2$ 的两段区间各贡献 $1$，整段 $[1,2,3]$ 贡献 $2$，总计 $4$。' },
        { input: 'nums = [4, -2, -3, 4, 1]', output: '59', explanation: '所有子数组最大值之和减去最小值之和等于 $59$。' },
      ],
      constraints: ['$1 \\le \\text{nums.length} \\le 1000$', '$-10^9 \\le \\text{nums}[i] \\le 10^9$'],
    },
  },
  115: {
    id: 115,
    archetype: '二维序列 DP',
    triggerCue: '看到「在字符串 $s$ 的子序列中统计目标串 $t$ 出现的次数」，优先想到**双串前缀二维 DP**：字符不等只能跳过，相等则叠加「跳过 $+$ 匹配」两条转移。',
    summary: '定义 $\\text{dp}[i][j]$ 为 $s[0..i-1]$ 中包含 $t[0..j-1]$ 作为子序列的方案数，按当前末尾字符是否相等进行二维状态转移。',
    timeTex: 'O(mn)',
    spaceTex: 'O(mn)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '枚举 $s$ 的所有子序列为什么不可行？',
        lead: '长度为 $m$ 的字符串共有 $2^m$ 个子序列，当 $m \\le 1000$ 时指数级枚举完全不可接受。',
        bullets: [
          '不同选法在前缀匹配到相同位置 $(i, j)$ 后，后续子问题完全一致，存在大量重叠子问题。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '面向末尾字符 $s[i-1]$ 做「选或不选」二元决策',
        lead: '计算 $\\text{dp}[i][j]$ 时，考察是否使用 $s[i-1]$ 来匹配 $t[j-1]$：无论字符是否相等，都可以放弃 $s[i-1]$，方案数为上方 $\\text{dp}[i-1][j]$；仅当 $s[i-1] = t[j-1]$ 时，才额外获得左上角 $\\text{dp}[i-1][j-1]$ 种匹配方案。',
        bullets: [
          '粉色向下箭头代表跳过 $s[i-1]$，翠绿斜向箭头代表消耗一对相等字符。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '边界 $\\text{dp}[i][0] = 1$ 与二维填表',
        lead: '空目标串 $t = \\text{""}$ 在任意 $s$ 前缀中都有恰好 $1$ 种出现方式（全部跳过），故第 $0$ 列全为 $1$；非空目标串在空源串中方案数为 $0$。逐行填表后返回右下角 $\\text{dp}[m][n]$。',
        formula: '\\text{dp}[i][j] = \\begin{cases} \\text{dp}[i-1][j] + \\text{dp}[i-1][j-1], & s[i-1] = t[j-1] \\\\[4pt] \\text{dp}[i-1][j], & s[i-1] \\neq t[j-1] \\end{cases}',
        formulaCaption: '当 $j > i$ 时源前缀比目标前缀短，方案数恒为 $0$。',
        bullets: [
          '若压缩为一维滚动数组，内层 $j$ 必须从 $n$ 倒序遍历至 $1$ 以防覆盖 $\\text{dp}[i-1][j-1]$。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '混淆第 $0$ 行与第 $0$ 列初始化',
        detail: '$\\text{dp}[i][0] = 1$（空 $t$ 恒有 $1$ 种空选），而 $\\text{dp}[0][j] = 0$（$j \\ge 1$，空 $s$ 凑不出非空 $t$），注意 $\\text{dp}[0][0] = 1$。',
      },
      {
        label: '中间状态可能超出 $32$ 位有符号整型',
        detail: '即便题目保证最终答案在 $32$ 位整型内，某些不可达最终态的中间格可能暂时溢出，C++ 推荐 `unsigned long long` / Java 用 `long`。',
      },
      {
        label: '字符下标偏移 $1$ 位',
        detail: 'DP 维度为 $(m+1)\\times(n+1)$，格子 $(i, j)$ 对应的末尾字符是 $s[i-1]$ 与 $t[j-1]$。',
      },
    ],
    statement: {
      description: [
        '给你两个字符串 $s$ 和 $t$，统计并返回在 $s$ 的**子序列**中 $t$ 出现的个数。',
        '题目数据保证答案符合 $32$ 位带符号整数范围。',
      ],
      examples: [
        { input: 's = "rabbbit", t = "rabbit"', output: '3', explanation: '可以从中间三个 `b` 中任意删去一个，共 $3$ 种不同下标组合。' },
        { input: 's = "babgbag", t = "bag"', output: '5', explanation: '在 `"babgbag"` 中共有 $5$ 种方式选出子序列 `"bag"`。' },
      ],
      constraints: ['$1 \\le s.\\text{length}, t.\\text{length} \\le 1000$', '$s$ 和 $t$ 由英文字母组成'],
    },
  },
  1202: {
    id: 1202,
    archetype: '并查集连通分量',
    triggerCue: '看到「给定若干可任意多次互换的下标对、求字典序最小结果」，优先想到**交换可传递 $\\implies$ 并查集划分连通分量 + 组内排序回填**。',
    summary: '把每个可交换下标对视作无向边，用并查集将互相可达的下标聚为连通分量；同一分量内字符可任意重排，分别升序排序写回即得全局最小字典序。',
    timeTex: 'O((n+m)\\alpha(n) + n\\log n)',
    spaceTex: 'O(n)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '直接在字符串上做局部贪心交换或 BFS 状态搜索为什么不行？',
        lead: '字符串长度可达 $n \\le 10^5$，两两交换可能经过多步中转才能把小字符搬到前面；若把整个字符串作为图状态做 BFS，状态数高达 $n!$，瞬间爆炸。',
        bullets: [
          '真正需要关注的不是具体交换步骤，而是「哪些下标之间可以互相传递字符」。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '交换关系具有传递性：连通分量内字符可以任意排列',
        lead: '若下标 $a$ 可与 $b$ 换、$b$ 可与 $c$ 换，则 $a, b, c$ 三者所在连通分量支持任意置换（任意排列都可由相邻/生成树换位复合而成），而不同连通分量之间绝对无法跨越交换。',
        bullets: [
          '因此全局最优等价于：把每个连通分量的字符单独升序排好，再依次填回该分量的递增下标。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '两阶段流水线：并查集建分量 $\\to$ 组内排序回填',
        lead: '阶段 1 遍历所有 $\\text{pairs}$ 执行路径压缩的 `union(u, v)`；阶段 2 按 `find(i)` 将下标分组（天然保持下标递增），取出对应字符升序排序后按原下标写回结果数组。',
        formula: '\\forall C \\in \\text{Components}(V, E), \\quad \\text{res}[C_k] = \\text{sort}\\bigl(\\{s[i] \\mid i \\in C\\}\\bigr)_k',
        formulaCaption: '每个下标只属于一个连通分量，总排序代价不超过 $O(n \\log n)$。',
        bullets: [
          '若没有任何边（$\\text{pairs}$ 为空），每个下标自成单点分量，直接返回原串。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '分组前必须再调用 `find(i)`',
        detail: '仅靠合并过程中的路径压缩无法保证所有节点都直接指向最终根，分组时必须以 `find(i)` 而非 `parent[i]` 作为哈希键。',
      },
      {
        label: '保持下标顺序递增',
        detail: '按 $i = 0 \\dots n-1$ 顺序追加进 `groups[find(i)]`，每个分量的下标列表天然升序，无需额外对下标排序。',
      },
      {
        label: '字符排序与字符串不可变性',
        detail: '在 Go/Python/Java 中不要在循环内反复拼接字符串，应写入字节/字符数组后一次性构造返回。',
      },
    ],
    statement: {
      description: [
        '给你一个字符串 $s$，以及该字符串中的一些「索引对」数组 $\\text{pairs}$，其中 $\\text{pairs}[i] = [a, b]$ 表示字符串中的两个索引（编号从 $0$ 开始）。',
        '你可以**任意多次**交换在 $\\text{pairs}$ 中任意一对索引处的字符，返回在经过若干次交换后，$s$ 可以变成的按字典序最小的字符串。',
      ],
      examples: [
        { input: 's = "dcab", pairs = [[0,3],[1,2]]', output: '"bacd"', explanation: '分量 $[0,3]$ 的 `d,b` 排成 `b,d`，分量 $[1,2]$ 的 `c,a` 排成 `a,c`，拼成 `"bacd"`。' },
        { input: 's = "dcab", pairs = [[0,3],[1,2],[0,2]]', output: '"abcd"', explanation: '全部 $4$ 个下标连通成一个分量，整体升序排为 `"abcd"`。' },
      ],
      constraints: ['$1 \\le s.\\text{length} \\le 10^5$', '$0 \\le \\text{pairs.length} \\le 10^5$', '$s$ 中只含有小写英文字母'],
    },
  },
  3530: {
    id: 3530,
    archetype: 'DAG 拓扑状压 DP',
    triggerCue: '看到「$n \\le 22$ 的有向无环图求所有合法拓扑排序中位置加权利润最大值」，优先想到**前置依赖位掩码 $\\text{pre}[v]$ + 状态压缩 DP**。',
    summary: '用位掩码 $\\text{mask}$ 表示已安排节点集合，仅当 $(\\text{mask} \\mathbin{\\&} \\text{pre}[u]) = \\text{pre}[u]$ 时节点 $u$ 解锁，结合当前 $1$-indexed 位置乘数刷表求最大利润。',
    timeTex: 'O(n \\cdot 2^n)',
    spaceTex: 'O(2^n)',
    ladder: [
      {
        number: '01',
        tag: '暴力直觉',
        title: '为什么贪心选当前得分最小的解锁节点会出错？',
        lead: '直觉上想把高分节点留到后面拿大乘数，但有时把某个较高分节点早点排掉，能解锁藏在它后面的超高分节点，让后者拿到更大的位置乘数。',
        bullets: [
          '直接回溯枚举全部合法拓扑序在无边时高达 $n!$，而 $22!$ 远超计算极限。',
        ],
      },
      {
        number: '02',
        tag: '定位瓶颈',
        title: '相同已排集合 $\\text{mask}$ 具有无后效性',
        lead: '一旦确定「已经安排了哪些节点」（即集合 $\\text{mask}$），接下来处于第 $\\text{pos} = |\\text{mask}| + 1$ 位，哪些剩余节点已解锁也完全由 $\\text{mask}$ 决定，与之前的具体排列顺序无关。',
        bullets: [
          '把每个节点 $v$ 的全部直接前驱压缩为一个整数掩码 $\\text{pre}[v]$，即可 $O(1)$ 位运算判断是否解锁。',
        ],
      },
      {
        number: '03',
        tag: '核心洞察',
        title: '前置掩码解锁判定 + 刷表状压 DP',
        lead: '初始化 $\\text{dp}[0] = 0$，其余状态为 $-1$（不可达剪枝）。从小到大枚举 $\\text{mask}$，跳过 $\\text{dp}[\\text{mask}] < 0$；对每个未选且满足 $(\\text{mask} \\mathbin{\\&} \\text{pre}[u]) = \\text{pre}[u]$ 的节点 $u$，向 $\\text{mask} \\mid 2^u$ 转移并加上 $\\text{pos} \\cdot \\text{score}[u]$。',
        formula: '\\text{dp}[\\text{mask} \\mid 2^u] = \\max\\Bigl(\\text{dp}[\\text{mask} \\mid 2^u],\\; \\text{dp}[\\text{mask}] + (|\\text{mask}| + 1) \\cdot \\text{score}[u]\\Bigr)',
        formulaCaption: '仅当 $u \\notin \\text{mask}$ 且 $(\\text{mask} \\mathbin{\\&} \\text{pre}[u]) = \\text{pre}[u]$ 时允许转移；最终答案为 $\\text{dp}[2^n - 1]$。',
        bullets: [
          '若原图无任何边，所有排列均合法，由排序不等式直接升序排 $\\text{score}$ 即可 $O(n\\log n)$ 得出答案。',
        ],
      },
    ],
    pitfalls: [
      {
        label: '位置编号从 $1$ 开始',
        detail: '第 $1$ 个处理的节点乘数为 $1$ 而非 $0$，因此 $\\text{pos} = \\text{popcount}(\\text{mask}) + 1$。',
      },
      {
        label: '跳过不可达掩码',
        detail: '并非所有 $2^n$ 个子集都是合法拓扑前缀，必须将未达状态初始化为 $-1$ 并在枚举时跳过 `dp[mask] < 0`，否则会产生非法前置转移。',
      },
      {
        label: '位运算优先级括号',
        detail: '在 Go/C++/Java 中 `==` 优先级高于 `&`，务必写成 `(mask & pre[u]) == pre[u]`。',
      },
    ],
    statement: {
      description: [
        '给你一个由 $n$ 个节点组成的有向无环图（DAG），边 $\\text{edges}[i] = [u_i, v_i]$ 表示 $u_i$ 必须在 $v_i$ 之前处理，每个节点有得分 $\\text{score}[i]$。',
        '以有效拓扑排序处理所有节点，第 $k$ 个（从 $1$ 开始）处理的节点贡献 $k \\times \\text{score}[u]$ 的利润。返回所有合法拓扑排序中能获得的最大总利润。',
      ],
      examples: [
        { input: 'n = 3, edges = [[0,1],[0,2]], score = [1,6,3]', output: '25', explanation: '最优拓扑序 $[0, 2, 1]$，利润为 $1\\times 1 + 3\\times 2 + 6\\times 3 = 25$。' },
        { input: 'n = 2, edges = [[0,1]], score = [2,3]', output: '8', explanation: '唯一拓扑序 $[0, 1]$，利润为 $2\\times 1 + 3\\times 2 = 8$。' },
      ],
      constraints: ['$1 \\le n = \\text{score.length} \\le 22$', '$1 \\le \\text{score}[i] \\le 10^5$', '输入图保证为无重边 DAG'],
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
  FLAGSHIPS[209],
  FLAGSHIPS[1658],
  FLAGSHIPS[32],
  FLAGSHIPS[2104],
  FLAGSHIPS[704],
  FLAGSHIPS[115],
  FLAGSHIPS[1202],
  FLAGSHIPS[3530],
  FLAGSHIPS[2262],
  FLAGSHIPS[1254],
  FLAGSHIPS[1140],
];
