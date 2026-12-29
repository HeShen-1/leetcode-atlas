import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  fmtIntArr,
  fmtStrArr,
  mathFrame,
  parseIntList,
  parseIntPairs,
  parseIntStrict,
} from './shared.ts';

// ---------------------------------------------------------------------------
// #1386. 安排电影院座位 (Cinema Seat Allocation)
// ---------------------------------------------------------------------------
const MASK_L = 0b011110; // seats 2..5 (bits 1..4)
const MASK_M = MASK_L << 2; // seats 4..7 (bits 3..6)
const MASK_R = MASK_L << 4; // seats 6..9 (bits 5..8)

function seatMaskToBits(mask: number): string {
  // Display seats 1..10 left-to-right (bit 0 .. bit 9)
  let out = '';
  for (let c = 1; c <= 10; c++) {
    out += (mask >> (c - 1)) & 1 ? '1' : '0';
  }
  return out;
}

const spec1386: V2ProblemSpec = {
  id: 1386,
  archetype: '哈希分组 + 位掩码',
  triggerCue: '看到「行数高达 $10^9$ 但仅稀疏行有预约、每行 $10$ 列固定格局判座」，优先想到**哈希表按行压缩位掩码 + 未出现行直接乘 $2$**。',
  summary: '忽略无法参与 $4$ 连座的 $1, 10$ 号边缘座，用哈希表将有预约的行压为位掩码；全空行直接贡献 $2$，有预约行用 $L/M/R$ 三个位掩码 $O(1)$ 判定贡献 $2/1/0$。',
  timeTex: 'O(m)',
  spaceTex: 'O(m)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '开 $n \\times 10$ 布尔矩阵逐行枚举为什么不可行？',
      lead: '行数可达 $n \\le 10^9$，开数组或遍历 $1 \\dots n$ 都会直接爆内存并超时，但预约总数 $m \\le 10^4$ 极其稀疏。',
      bullets: [
        '绝大多数行完全没有被预约，每一空行天然可以放入左右两个 $4$ 人家庭。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '一行内合法 $4$ 人摆法只有左、中、右三种',
      lead: '过道位于 $3|4$ 与 $7|8$，不允许 $3+1$ 拆分，因此 $1, 10$ 号座位永远无法参与任何家庭；合法摆法只剩 $L=[2..5]$、$M=[4..7]$、$R=[6..9]$。',
      bullets: [
        '用哈希表 `rows[r]` 仅记录出现过预约的行，并用比特位 `1 << (c - 1)` 压缩 $2 \\dots 9$ 号座的占用状态。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '空行直接计 $2(n - |\\text{rows}|)$，有预约行按掩码 $O(1)$ 判 $2/1/0$',
      lead: '对哈希表中每行掩码 `mask`，与三个区掩码按位与为 $0$ 即表示该区全空：$L$ 与 $R$ 均空加 $2$，否则 $L/M/R$ 任一空加 $1$，全被占加 $0$。',
      formula: '\\text{ans} = 2(n - |\\text{rows}|) + \\sum_{r \\in \\text{rows}} \\begin{cases} 2, & L \\land R \\\\ 1, & \\neg(L \\land R) \\land (L \\lor M \\lor R) \\\\ 0, & \\text{else} \\end{cases}',
      formulaCaption: '三个掩码平移 $2$ 位派生：$\\texttt{MASK}_L = \\texttt{0b11110}$，$\texttt{MASK}_M = \\texttt{MASK}_L \\ll 2$，$\texttt{MASK}_R = \\texttt{MASK}_L \\ll 4$。',
      bullets: [
        '时间与空间复杂度均只与预约数 $m$ 成正比，完全脱离 $n = 10^9$ 的规模。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '忽略 $1$ 号与 $10$ 号边缘座',
      detail: '若把 $1$ 或 $10$ 号座写入 `rows`，会让原本等价于全空的行被错误地从 `n - len(rows)` 中扣掉，不过随后按 `L && R` 仍会加回 $2$；直接过滤 `2 <= c <= 9` 更省哈希表空间。',
    },
    {
      label: '空行数量可能极大',
      detail: '当 $n = 10^9$ 时 $2n = 2 \\times 10^9$ 接近 $32$ 位有符号整数上限，C++/Java 中间计算建议用 64 位整数。',
    },
  ],
  statement: {
    description: [
      '电影院有 $n$ 行座位（$1 \\dots n$），每行 $10$ 个座位（$1 \\dots 10$），过道位于 $3|4$ 与 $7|8$ 之间。',
      '给定已预约座位列表 $\\text{reservedSeats}$，返回最多能安排多少个 $4$ 人家庭（同排连续 $4$ 座，或跨过道 $2+2$ 拆分，不允许 $3+1$）。',
    ],
    examples: [
      { input: 'n = 3, reservedSeats = [[1,2],[1,3],[1,8],[2,6],[3,1],[3,10]]', output: '4', explanation: '第 $1$ 行可放 $M$，第 $2$ 行可放 $L$，第 $3$ 行边缘座不影响可放 $L, R$，共 $1+1+2=4$。' },
      { input: 'n = 2, reservedSeats = [[2,1],[1,8],[2,6]]', output: '2' },
    ],
    constraints: ['$1 \\le n \\le 10^9$', '$1 \\le |\\text{reservedSeats}| \\le \\min(10n, 10^4)$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-20', placeholder: '3', maxLength: 10 },
    { key: 'seats', label: '预约(行:列) =', widthClass: 'w-60', placeholder: '1:2, 1:3, 1:8, 2:6, 3:1, 3:10', maxLength: 120 },
  ],
  presets: [
    { id: 'ex1', label: '官方示例 1 (n=3)', inputs: { n: '3', seats: '1:2, 1:3, 1:8, 2:6, 3:1, 3:10' }, expectedReturn: '4' },
    { id: 'ex2', label: '官方示例 2 (n=2)', inputs: { n: '2', seats: '2:1, 1:8, 2:6' }, expectedReturn: '2' },
    { id: 'ex3', label: '官方示例 3 (n=4)', inputs: { n: '4', seats: '4:3, 1:4, 4:6, 1:7' }, expectedReturn: '4' },
  ],
  invalidMessage: '请输入行总数 n（1..1000000000）与若干「行:列」预约对（列 1..10，行 1..n）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [7, 11, 14, 20],
      lineMap: { entry: 1, init: 5, group: 8, emptyRows: 11, evalRow: 14, ret: 20 },
      code: `func maxNumberOfFamilies(n int, reservedSeats [][]int) int {
    maskL := 0b11110
    maskM := maskL << 2
    maskR := maskL << 4
    rows := make(map[int]int)
    for _, seat := range reservedSeats {
        if seat[1] >= 2 && seat[1] <= 9 {
            rows[seat[0]] |= 1 << (seat[1] - 1)
        }
    }
    ans := (n - len(rows)) * 2
    for _, mask := range rows {
        L, R, M := mask&maskL == 0, mask&maskR == 0, mask&maskM == 0
        if L && R {
            ans += 2
        } else if L || R || M {
            ans += 1
        }
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [9, 10, 15, 17],
      lineMap: { entry: 2, init: 6, group: 9, emptyRows: 10, evalRow: 15, ret: 17 },
      code: `class Solution:
    def maxNumberOfFamilies(self, n: int, reservedSeats: List[List[int]]) -> int:
        MASK_L = 0b11110
        MASK_M = MASK_L << 2
        MASK_R = MASK_L << 4
        rows = {}
        for r, c in reservedSeats:
            if 2 <= c <= 9:
                rows[r] = rows.get(r, 0) | (1 << (c - 1))
        ans = (n - len(rows)) * 2
        for mask in rows.values():
            L = (mask & MASK_L) == 0
            R = (mask & MASK_R) == 0
            M = (mask & MASK_M) == 0
            if L and R: ans += 2
            elif L or R or M: ans += 1
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [9, 11, 16, 19],
      lineMap: { entry: 3, init: 6, group: 9, emptyRows: 11, evalRow: 16, ret: 19 },
      code: `class Solution {
public:
    int maxNumberOfFamilies(int n, vector<vector<int>>& reservedSeats) {
        constexpr int MASK_L = 0b11110;
        constexpr int MASK_M = MASK_L << 2, MASK_R = MASK_L << 4;
        unordered_map<int, int> rows;
        for (auto& s : reservedSeats) {
            if (s[1] >= 2 && s[1] <= 9)
                rows[s[0]] |= 1 << (s[1] - 1);
        }
        long long ans = (long long)(n - rows.size()) * 2;
        for (auto& [r, mask] : rows) {
            bool L = (mask & MASK_L) == 0;
            bool R = (mask & MASK_R) == 0;
            bool M = (mask & MASK_M) == 0;
            if (L && R) ans += 2;
            else if (L || R || M) ans += 1;
        }
        return (int)ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [7, 9, 14, 17],
      lineMap: { entry: 2, init: 4, group: 7, emptyRows: 9, evalRow: 14, ret: 17 },
      code: `class Solution {
    public int maxNumberOfFamilies(int n, int[][] reservedSeats) {
        final int MASK_L = 0b11110, MASK_M = MASK_L << 2, MASK_R = MASK_L << 4;
        Map<Integer, Integer> rows = new HashMap<>();
        for (int[] s : reservedSeats) {
            if (s[1] >= 2 && s[1] <= 9)
                rows.merge(s[0], 1 << (s[1] - 1), (a, b) -> a | b);
        }
        int ans = (n - rows.size()) * 2;
        for (int mask : rows.values()) {
            boolean L = (mask & MASK_L) == 0;
            boolean R = (mask & MASK_R) == 0;
            boolean M = (mask & MASK_M) == 0;
            if (L && R) ans += 2;
            else if (L || R || M) ans += 1;
        }
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const n = parseIntStrict(inputs.n ?? '', 1, 1_000_000_000);
    if (n === null) return [];
    const pairs = parseIntPairs(inputs.seats ?? '', {
      minPairs: 1,
      maxPairs: 16,
      minA: 1,
      maxA: n,
      minB: 1,
      maxB: 10,
    });
    if (!pairs) return [];

    const frames: V2TraceFrame[] = [];
    const rows = new Map<number, number>();
    const legend: V2TraceFrame['legend'] = [
      { label: '已预约座位 (1)', tone: 'pink' },
      { label: '可用家庭区', tone: 'emerald' },
      { label: '当前处理行', tone: 'sky' },
    ];

    const buildBitRows = (activeRow?: number) => {
      const sorted = Array.from(rows.entries()).sort((a, b) => a[0] - b[0]);
      return sorted.slice(0, 5).map(([r, mask]) => {
        const hl: number[] = [];
        for (let c = 1; c <= 10; c++) {
          if ((mask >> (c - 1)) & 1) hl.push(c - 1);
        }
        return {
          label: `Row ${r}`,
          bits: seatMaskToBits(mask),
          highlightIndices: hl,
          tone: (r === activeRow ? 'pink' : 'sky') as 'pink' | 'sky',
          note: `mask=${mask}`,
        };
      });
    };

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n}, m = ${pairs.length}`,
          caption: `共 $${n}$ 排座位，收到 $${pairs.length}$ 条预约记录；仅对涉及 $2 \\dots 9$ 号座的行建位掩码。`,
          vars: [
            { name: 'n', value: String(n), changed: true, tone: 'sky' },
            { name: 'm', value: String(pairs.length), changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '三大合法区掩码 (列 1..10)',
          equationTex: 'L=[2..5],\\quad M=[4..7],\\quad R=[6..9]',
          bitRows: [
            { label: 'MASK_L', bits: seatMaskToBits(MASK_L), highlightIndices: [1, 2, 3, 4], tone: 'emerald', note: '2-5' },
            { label: 'MASK_M', bits: seatMaskToBits(MASK_M), highlightIndices: [3, 4, 5, 6], tone: 'sky', note: '4-7' },
            { label: 'MASK_R', bits: seatMaskToBits(MASK_R), highlightIndices: [5, 6, 7, 8], tone: 'emerald', note: '6-9' },
          ],
          cards: [
            { label: '总行数 n', value: String(n) },
            { label: '预约条数 m', value: String(pairs.length) },
          ],
        },
        { legend, badges: [{ label: 'n', value: String(n) }, { label: 'm', value: String(pairs.length) }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'rows = {}',
          caption: '初始化稀疏哈希表 $\\text{rows}$（行号 $\\to$ 占用掩码），准备按行聚合预约。',
          vars: [{ name: 'rows', value: '{}', changed: true }],
        },
        {
          equationLabel: '初始化行掩码表',
          equationTex: '\\text{rows} = \\varnothing',
          cards: [
            { label: 'rows 行数', value: '0' },
            { label: 'ans', value: '0' },
          ],
        },
        { legend, badges: [{ label: '|rows|', value: '0' }] }
      )
    );

    for (let i = 0; i < pairs.length; i++) {
      const [r, c] = pairs[i];
      const ignored = c < 2 || c > 9;
      if (!ignored) {
        rows.set(r, (rows.get(r) ?? 0) | (1 << (c - 1)));
      }
      frames.push(
        mathFrame(
          {
            stage: 'PHASE1',
            stageLabel: `预约 [${r},${c}]`,
            lineKey: 'group',
            inlay: ignored ? `col ${c} 边缘座忽略` : `rows[${r}] |= 1<<${c - 1}`,
            caption: ignored
              ? `预约 $(${r}, ${c})$ 位于 $1/10$ 号边缘座，不影响任何 $4$ 人家庭摆法，直接忽略。`
              : `预约 $(${r}, ${c})$ 落入核心列 $2 \\dots 9$，置位 $\\text{rows}[${r}]$ 第 $${c - 1}$ 比特。`,
            vars: [
              { name: 'seat', value: `[${r}, ${c}]`, changed: true, tone: ignored ? 'neutral' : 'pink' },
              { name: '|rows|', value: String(rows.size), changed: !ignored },
            ],
          },
          {
            equationLabel: ignored ? '忽略边缘座' : '更新行位掩码',
            equationTex: ignored
              ? `c = ${c} \\notin [2, 9] \\implies \\text{ignore}`
              : `\\text{rows}[${r}] \\leftarrow \\text{rows}[${r}] \\mid (1 \\ll ${c - 1})`,
            bitRows: buildBitRows(ignored ? undefined : r),
            cards: [
              { label: '当前预约', value: `Row ${r}, Col ${c}`, tone: ignored ? 'neutral' : 'pink' },
              { label: '受影响行数', value: String(rows.size), tone: 'sky' },
            ],
          },
          { legend, badges: [{ label: 'seat', value: `(${r},${c})`, tone: ignored ? 'neutral' : 'pink' }, { label: '|rows|', value: String(rows.size) }] }
        )
      );
    }

    const emptyRows = n - rows.size;
    let ans = emptyRows * 2;
    frames.push(
      mathFrame(
        {
          stage: 'PHASE2',
          stageLabel: '空行汇总',
          lineKey: 'emptyRows',
          inlay: `ans = (${n} - ${rows.size}) * 2 = ${ans}`,
          caption: `其余 $${emptyRows}$ 行无有效预约，每行可放 $L$ 与 $R$ 两个家庭，先计入 $\\text{ans} = ${ans}$。`,
          vars: [
            { name: 'emptyRows', value: String(emptyRows), changed: true, tone: 'emerald' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
        },
        {
          equationLabel: '全空行批量结算',
          equationTex: `\\text{ans} = (${n} - ${rows.size}) \\times 2 = ${ans}`,
          bitRows: buildBitRows(),
          cards: [
            { label: '空行数', value: String(emptyRows), sub: '每行 +2', tone: 'emerald' },
            { label: '累计 ans', value: String(ans), tone: 'emerald' },
          ],
        },
        { legend, badges: [{ label: 'empty', value: String(emptyRows), tone: 'emerald' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
      )
    );

    const sortedRows = Array.from(rows.entries()).sort((a, b) => a[0] - b[0]);
    for (const [r, mask] of sortedRows) {
      const L = (mask & MASK_L) === 0;
      const R = (mask & MASK_R) === 0;
      const M = (mask & MASK_M) === 0;
      const add = L && R ? 2 : L || R || M ? 1 : 0;
      ans += add;
      const picked = L && R ? 'L + R' : L ? 'L' : R ? 'R' : M ? 'M' : '无可用区';
      frames.push(
        mathFrame(
          {
            stage: 'PHASE2',
            stageLabel: `判行 #${r}`,
            lineKey: 'evalRow',
            inlay: `Row ${r}: +${add} (${picked})`,
            caption: `检查第 $${r}$ 行：$L=${L}, M=${M}, R=${R}$，可安排 $${add}$ 个家庭（${picked}），$\\text{ans} = ${ans}$。`,
            vars: [
              { name: 'row', value: String(r), changed: true, tone: 'sky' },
              { name: 'add', value: `+${add}`, changed: true, tone: add > 0 ? 'emerald' : 'pink' },
              { name: 'ans', value: String(ans), changed: add > 0, tone: 'emerald' },
            ],
          },
          {
            equationLabel: `第 ${r} 行按位判定`,
            equationTex: `L=${L ? 1 : 0},\\; M=${M ? 1 : 0},\\; R=${R ? 1 : 0} \\implies +${add}`,
            bitRows: buildBitRows(r),
            cards: [
              { label: `Row ${r} 方案`, value: picked, sub: `+${add} 家庭`, tone: add > 0 ? 'emerald' : 'pink' },
              { label: '累计 ans', value: String(ans), tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: `Row ${r}`, value: `+${add}`, tone: add > 0 ? 'emerald' : 'pink' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
        )
      );
    }

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${ans}`,
          caption: `所有稀疏行判定结束，最多可安排 $${ans}$ 个 $4$ 人家庭。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终安排数',
          equationTex: `\\text{ans} = ${ans}`,
          bitRows: buildBitRows(),
          cards: [
            { label: '总行数 n', value: String(n) },
            { label: '最多家庭数', value: String(ans), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #1520. 最多的不重叠子字符串 (Maximum Number of Non-Overlapping Substrings)
// ---------------------------------------------------------------------------
const spec1520: V2ProblemSpec = {
  id: 1520,
  archetype: '字符极值哈希 + 闭包贪心',
  triggerCue: '看到「选最多互不重叠子串，且包含某字符就必须包含其全部出现」，优先想到**记录每字符首尾下标 + 扩张至多 $26$ 个字符闭包 + 按右端点贪心选择**。',
  summary: '预处理每个字母的 $\\text{first}[c]$ 与 $\\text{last}[c]$，从各字符区间滚雪球扩张出至多 $26$ 个合法闭包，再按右端点升序执行经典活动选择贪心。',
  timeTex: 'O(\\Sigma^2 n)',
  spaceTex: 'O(\\Sigma)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举所有 $O(n^2)$ 子串再做区间调度 DP 为什么超时？',
      lead: '字符串长度 $n \\le 10^5$，子串总数可达 $5 \\times 10^9$，逐一校验字符完整性并 DP 远超时限。',
      bullets: [
        '条件 2 具有传递性：含字符 $c$ 就必须覆盖 $[\\text{first}[c], \\text{last}[c]]$，区间内新遇到的字符 $d$ 又迫使区间继续扩张。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '所有合法极小子串只能是至多 $26$ 个字符闭包',
      lead: '记 $\\text{cl}(c)$ 为包含字符 $c$ 的最小合法区间。任意合法子串必然是若干不相交闭包的并，拆开只会让数量更多、总长不变，因此候选区间瞬间坍缩到至多 $26$ 个。',
      bullets: [
        '更进一步，任意两个字符闭包要么不相交、要么真包含，绝不会交叉重叠（否则交叉段内字符必使两者互相吞并）。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '不交叉闭包族上按右端点贪心，同时最优数量与总长',
      lead: '将至多 $26$ 个闭包按右端点升序排列，维护 `curEnd = -1`，只要 `l > curEnd` 就选入答案并更新 `curEnd = r`。内层小闭包总是早于包含它的外层大闭包结束，从而一举兼顾「数量最多」与「总长最短」。',
      formula: '\\text{cl}(c) = \\text{fixpoint}\\bigl([\\text{first}[c], \\text{last}[c]]\\bigr), \\qquad l > \\text{curEnd} \\implies \\text{pick } s[l..r]',
      formulaCaption: '小写字母集 $|\\Sigma| = 26$ 为常数，总时间复杂度为线性 $O(n)$。',
      bullets: [
        '相同闭包在按右端点排序后相邻，第二次遇到时 $l \\le \\text{curEnd}$ 自然跳过。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '左端外扩必须回头重扫',
      detail: '求闭包时若发现 `first[d] < l`，更新 `l = first[d]` 后必须把扫描指针重置回新左端，以免漏掉新纳入左段里的字符。',
    },
    {
      label: '排序主关键字是右端点',
      detail: '若按左端点排序会先选到外层大闭包（如 `"abba"` 挡住内部的 `"bb"`），必须按右端点升序贪心。',
    },
  ],
  statement: {
    description: [
      '给你一个只包含小写字母的字符串 $s$，请找出最多数目的非空子字符串，满足两两互不重叠，且若子串包含字符 $c$，则 $s$ 中所有的 $c$ 都在该子串内。',
      '若有多种方案达到最多数量，返回总长度最小的唯一解（顺序任意）。',
    ],
    examples: [
      { input: 's = "adefaddaccc"', output: '["e","f","ccc"]', explanation: '最多可选 $3$ 个互不重叠的合法子串。' },
      { input: 's = "abbaccd"', output: '["bb","cc","d"]', explanation: '相比 `["abba","cc","d"]` 总长度更短。' },
    ],
    constraints: ['$1 \\le |s| \\le 10^5$', '$s$ 仅含小写英文字母'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-40', placeholder: 'adefaddaccc', maxLength: 16 },
  ],
  presets: [
    { id: 'ex1', label: 'adefaddaccc', inputs: { s: 'adefaddaccc' }, expectedReturn: '["e", "f", "ccc"]' },
    { id: 'ex2', label: 'abbaccd', inputs: { s: 'abbaccd' }, expectedReturn: '["bb", "cc", "d"]' },
    { id: 'edge', label: 'abab (整串纠缠)', inputs: { s: 'abab' }, expectedReturn: '["abab"]' },
  ],
  invalidMessage: '请输入仅含小写字母且长度在 1 到 16 之间的字符串 s。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [7, 11, 19, 24],
      lineMap: { entry: 1, init: 3, bounds: 7, closure: 11, sort: 13, pick: 19, ret: 24 },
      code: `func maxNumOfSubstrings(s string) []string {
    var first, last [26]int
    for i := range first { first[i] = -1 }
    for i := 0; i < len(s); i++ {
        c := s[i] - 'a'
        if first[c] == -1 { first[c] = i }
        last[c] = i
    }
    var cands [][2]int
    for c := 0; c < 26; c++ {
        if first[c] != -1 { cands = append(cands, closureOf(s, &first, &last, c)) }
    }
    sort.Slice(cands, func(a, b int) bool {
        if cands[a][1] != cands[b][1] { return cands[a][1] < cands[b][1] }
        return cands[a][0] < cands[b][0]
    })
    ans, curEnd := []string{}, -1
    for _, iv := range cands {
        if iv[0] > curEnd {
            ans = append(ans, s[iv[0]:iv[1]+1])
            curEnd = iv[1]
        }
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [6, 8, 14, 18],
      lineMap: { entry: 2, init: 3, bounds: 6, closure: 8, sort: 14, pick: 17, ret: 18 },
      code: `class Solution:
    def maxNumOfSubstrings(self, s: str) -> List[str]:
        first, last = {}, {}
        for i, ch in enumerate(s):
            if ch not in first: first[ch] = i
            last[ch] = i
        def closure(c):
            l, r, i = first[c], last[c], first[c]
            while i <= r:
                if first[s[i]] < l: l = i = first[s[i]]; continue
                if last[s[i]] > r: r = last[s[i]]
                i += 1
            return (l, r)
        cands = sorted({closure(c) for c in first}, key=lambda t: (t[1], t[0]))
        ans, cur_end = [], -1
        for l, r in cands:
            if l > cur_end: ans.append(s[l:r + 1]); cur_end = r
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [7, 12, 18, 19],
      lineMap: { entry: 3, init: 4, bounds: 7, closure: 12, sort: 13, pick: 18, ret: 19 },
      code: `class Solution {
public:
    vector<string> maxNumOfSubstrings(string s) {
        array<int, 26> first, last; first.fill(-1);
        for (int i = 0; i < (int)s.size(); ++i) {
            int c = s[i] - 'a';
            if (first[c] == -1) first[c] = i;
            last[c] = i;
        }
        vector<pair<int, int>> cands;
        for (int c = 0; c < 26; ++c)
            if (first[c] != -1) cands.push_back(closureOf(s, first, last, c));
        sort(cands.begin(), cands.end(), [](auto& a, auto& b) {
            return a.second != b.second ? a.second < b.second : a.first < b.first;
        });
        vector<string> ans; int curEnd = -1;
        for (auto& [l, r] : cands)
            if (l > curEnd) { ans.push_back(s.substr(l, r - l + 1)); curEnd = r; }
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [7, 11, 15, 17],
      lineMap: { entry: 2, init: 3, bounds: 7, closure: 11, sort: 12, pick: 15, ret: 17 },
      code: `class Solution {
    public List<String> maxNumOfSubstrings(String s) {
        int[] first = new int[26], last = new int[26];
        Arrays.fill(first, -1);
        for (int i = 0; i < s.length(); i++) {
            int c = s.charAt(i) - 'a';
            if (first[c] == -1) first[c] = i;
            last[c] = i;
        }
        List<int[]> cands = new ArrayList<>();
        for (int c = 0; c < 26; c++) if (first[c] != -1) cands.add(closureOf(s, first, last, c));
        cands.sort((a, b) -> a[1] != b[1] ? a[1] - b[1] : a[0] - b[0]);
        List<String> ans = new ArrayList<>(); int curEnd = -1;
        for (int[] iv : cands) {
            if (iv[0] > curEnd) { ans.add(s.substring(iv[0], iv[1] + 1)); curEnd = iv[1]; }
        }
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (!/^[a-z]{1,16}$/.test(s)) return [];

    const frames: V2TraceFrame[] = [];
    const first = new Map<string, number>();
    const last = new Map<string, number>();
    const legend: V2TraceFrame['legend'] = [
      { label: '当前闭包区间', tone: 'sky' },
      { label: '已选不重叠子串', tone: 'emerald' },
      { label: '重叠跳过', tone: 'pink' },
    ];

    const charSeq = (l = -1, r = -1, tone: 'sky' | 'emerald' | 'pink' = 'sky', pickedRanges: [number, number][] = []) =>
      s.split('').map((ch, idx) => {
        const inActive = idx >= l && idx <= r;
        const inPicked = pickedRanges.some(([pl, pr]) => idx >= pl && idx <= pr);
        return {
          value: ch,
          sub: `[${idx}]`,
          tone: (inActive ? tone : inPicked ? 'emerald' : 'neutral') as 'neutral' | 'sky' | 'pink' | 'emerald',
          pointer: idx === l ? 'l' : idx === r ? 'r' : undefined,
        };
      });

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}" (n=${s.length})`,
          caption: `传入字符串 $s = \\text{"${s}"}$，先统计各字符首尾位置，再求字符闭包并贪心选区。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '输入字符串',
          equationTex: `s = \\text{"${s}"}, \\quad n = ${s.length}`,
          sequence: charSeq(),
          cards: [{ label: '长度 n', value: String(s.length) }],
        },
        { legend, badges: [{ label: 'n', value: String(s.length) }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (!first.has(ch)) first.set(ch, i);
      last.set(ch, i);
    }

    const boundsSummary = Array.from(first.keys())
      .map((c) => `${c}:[${first.get(c)},${last.get(c)}]`)
      .join('  ');

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '首尾表',
          lineKey: 'bounds',
          inlay: `${first.size} 种字符`,
          caption: `单趟扫描记录 $${first.size}$ 种出现字符的首次/末次下标表 $\\text{first}/\\text{last}$。`,
          vars: [
            { name: 'distinct', value: String(first.size), changed: true, tone: 'sky' },
            { name: 'bounds', value: boundsSummary, changed: true },
          ],
        },
        {
          equationLabel: '预处理首尾下标哈希表',
          equationTex: `\\text{first}[c] = \\min\\{i : s[i]=c\\}, \\quad \\text{last}[c] = \\max\\{i : s[i]=c\\}`,
          sequence: charSeq(),
          cards: [
            { label: '出现字符数', value: String(first.size), tone: 'sky' },
            { label: '首尾区间表', value: boundsSummary },
          ],
        },
        { legend, badges: [{ label: 'distinct', value: String(first.size), tone: 'sky' }] }
      )
    );

    const uniqMap = new Map<string, [number, number]>();
    for (const ch of first.keys()) {
      let l = first.get(ch)!;
      let r = last.get(ch)!;
      let i = l;
      while (i <= r) {
        const d = s[i];
        if (first.get(d)! < l) {
          l = first.get(d)!;
          i = l;
          continue;
        }
        if (last.get(d)! > r) {
          r = last.get(d)!;
        }
        i++;
      }
      const key = `${l},${r}`;
      uniqMap.set(key, [l, r]);

      frames.push(
        mathFrame(
          {
            stage: 'PHASE1',
            stageLabel: `闭包(${ch})`,
            lineKey: 'closure',
            inlay: `cl('${ch}') = [${l}, ${r}]`,
            caption: `从字符 $\\text{'${ch}'}$ 初始区间 $[${first.get(ch)}, ${last.get(ch)}]$ 滚雪球扩张至不动点 $[${l}, ${r}]$（子串 $\\text{"${s.slice(l, r + 1)}"}$）。`,
            vars: [
              { name: 'ch', value: `'${ch}'`, changed: true, tone: 'sky' },
              { name: 'cl(ch)', value: `[${l}, ${r}]`, changed: true, tone: 'sky' },
              { name: 'substr', value: `"${s.slice(l, r + 1)}"`, tone: 'sky' },
            ],
          },
          {
            equationLabel: `求字符 '${ch}' 的闭包`,
            equationTex: `\\text{cl}(\\text{'${ch}'}) = [${l}, ${r}] \\;(\\text{"${s.slice(l, r + 1)}"})`,
            sequence: charSeq(l, r, 'sky'),
            cards: [
              { label: '初始区间', value: `[${first.get(ch)}, ${last.get(ch)}]` },
              { label: '闭包不动点', value: `[${l}, ${r}]`, sub: `"${s.slice(l, r + 1)}"`, tone: 'sky' },
              { label: '去重候选数', value: String(uniqMap.size) },
            ],
          },
          { legend, badges: [{ label: `cl(${ch})`, value: `[${l},${r}]`, tone: 'sky' }] }
        )
      );
    }

    const cands = Array.from(uniqMap.values()).sort((a, b) => (a[1] !== b[1] ? a[1] - b[1] : a[0] - b[0]));
    const candLabel = cands.map(([l, r]) => `[${l},${r}]`).join(', ');
    frames.push(
      mathFrame(
        {
          stage: 'PHASE2',
          stageLabel: '右端排序',
          lineKey: 'sort',
          inlay: `${cands.length} 个闭包按 r 升序`,
          caption: `将 $${cands.length}$ 个去重闭包按右端点升序排列：$${candLabel}$，准备执行活动选择贪心。`,
          vars: [{ name: 'cands', value: candLabel, changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '按右端点排序候选闭包',
          equationTex: `\\text{cands} = [${candLabel}]`,
          sequence: charSeq(),
          cards: [
            { label: '排序后候选', value: candLabel, tone: 'sky' },
            { label: 'curEnd', value: '-1' },
          ],
        },
        { legend, badges: [{ label: '|cands|', value: String(cands.length) }, { label: 'curEnd', value: '-1' }] }
      )
    );

    const ans: string[] = [];
    const pickedRanges: [number, number][] = [];
    let curEnd = -1;
    for (const [l, r] of cands) {
      const sub = s.slice(l, r + 1);
      if (l > curEnd) {
        ans.push(sub);
        pickedRanges.push([l, r]);
        curEnd = r;
        frames.push(
          mathFrame(
            {
              stage: 'PHASE2',
              stageLabel: `选中 "${sub}"`,
              lineKey: 'pick',
              inlay: `${l} > prevEnd -> pick "${sub}"`,
              caption: `闭包 $[${l}, ${r}]$（$\\text{"${sub}"}$）左端 $l = ${l}$ 大于前序右端，选中并更新 $\\text{curEnd} = ${r}$。`,
              vars: [
                { name: 'iv', value: `[${l}, ${r}]`, changed: true, tone: 'emerald' },
                { name: 'curEnd', value: String(curEnd), changed: true, tone: 'emerald' },
                { name: 'ans', value: fmtStrArr(ans), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: '贪心选中不重叠闭包',
              equationTex: `l = ${l} > \\text{curEnd} \\implies \\text{pick } \\text{"${sub}"},\\; \\text{curEnd} \\leftarrow ${r}`,
              sequence: charSeq(l, r, 'emerald', pickedRanges),
              cards: [
                { label: '选中子串', value: `"${sub}"`, sub: `[${l}, ${r}]`, tone: 'emerald' },
                { label: 'curEnd', value: String(curEnd), tone: 'emerald' },
                { label: '当前 ans', value: fmtStrArr(ans) },
              ],
            },
            { legend, badges: [{ label: 'curEnd', value: String(curEnd), tone: 'emerald' }, { label: '|ans|', value: String(ans.length), tone: 'emerald' }] }
          )
        );
      } else {
        frames.push(
          mathFrame(
            {
              stage: 'PHASE2',
              stageLabel: `跳过 "${sub}"`,
              lineKey: 'pick',
              inlay: `${l} <= ${curEnd} 重叠跳过`,
              caption: `闭包 $[${l}, ${r}]$（$\\text{"${sub}"}$）满足 $l = ${l} \\le \\text{curEnd} = ${curEnd}$，与已选重叠，跳过。`,
              vars: [
                { name: 'iv', value: `[${l}, ${r}]`, changed: true, tone: 'pink' },
                { name: 'curEnd', value: String(curEnd) },
              ],
            },
            {
              equationLabel: '重叠区间跳过',
              equationTex: `l = ${l} \\le \\text{curEnd} = ${curEnd} \\implies \\text{skip}`,
              sequence: charSeq(l, r, 'pink', pickedRanges),
              cards: [
                { label: '跳过子串', value: `"${sub}"`, sub: `[${l}, ${r}]`, tone: 'pink' },
                { label: 'curEnd', value: String(curEnd) },
                { label: '当前 ans', value: fmtStrArr(ans) },
              ],
            },
            { legend, badges: [{ label: 'curEnd', value: String(curEnd) }, { label: '|ans|', value: String(ans.length) }] }
          )
        );
      }
    }

    const retStr = fmtStrArr(ans);
    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${retStr}`,
          caption: `贪心选择完毕，共选出 $${ans.length}$ 个最短总长不重叠子串：$${retStr}$。`,
          vars: [{ name: 'ans', value: retStr, changed: true, tone: 'emerald' }],
          returnValue: retStr,
        },
        {
          equationLabel: '最优不重叠子串集',
          equationTex: `\\text{ans} = ${retStr}`,
          sequence: charSeq(-1, -1, 'emerald', pickedRanges),
          cards: [
            { label: '子串数目', value: String(ans.length), tone: 'emerald' },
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
// #2295. 替换数组中的元素 (Replace Elements in an Array)
// ---------------------------------------------------------------------------
const spec2295: V2ProblemSpec = {
  id: 2295,
  archetype: '反向索引哈希账本',
  triggerCue: '看到「数组元素互不相同，高频按值定位并原地替换」，优先想到**「值 $\\to$ 下标」反向索引哈希表**，把单次查找从 $O(n)$ 压至 $O(1)$。',
  summary: '利用元素互不相同的性质预先建立 $\\text{pos}[\\text{val}] = i$ 反向索引；每条操作 $(old, new)$ 查出下标 $i$，原地改写数组并同步删旧键写新键。',
  timeTex: 'O(n + m)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每次操作都线性扫描数组找 $old$ 为什么超时？',
      lead: '数组长度 $n \\le 10^5$、操作数 $m \\le 10^5$，每次线性查找位置再原地赋值，总耗时 $O(n \\cdot m) = 10^{10}$ 必然超时。',
      bullets: [
        '替换动作本身只要 $O(1)$，真正的性能瓶颈完全在于「按值找下标」。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '「元素互不相同」保证了值与下标是一一双射',
      lead: '因为任意时刻数组中的值都互不相同，每个值只对应唯一一个下标，且操作保证 $old$ 必在数组中、$new$ 必不在数组中。',
      bullets: [
        '注意不能把操作离线折叠成静态 `{old: final}` 映射，因为同一个值可能被换出后再换回不同槽位。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '在线维护 `pos[val] = idx`，三步 $O(1)$ 同步账本',
      lead: '先建表 `pos[nums[i]] = i`；随后对每条 `[old, new]` 执行：查 `i = pos[old]`、删 `delete(pos, old)`、写 `nums[i] = new` 与 `pos[new] = i`。',
      formula: 'i = \\text{pos}[\\text{old}], \\quad \\text{nums}[i] \\leftarrow \\text{new}, \\quad \\text{pos}[\\text{new}] \\leftarrow i',
      formulaCaption: '即查即删旧键让哈希表始终与数组当前状态严格双射，空间恒为 $O(n)$。',
      bullets: [
        '总时间复杂度 $O(n + m)$，空间复杂度 $O(n)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '值可能去而复返',
      detail: '如示例 2 中 `1` 被换成 `3` 后又被 `[2, 1]` 换回数组新位置，因此必须在线维护反向索引，不能用静态历史集合。',
    },
    {
      label: '同步删除旧键',
      detail: '删除 `pos[old]` 能保证哈希表规模恒为 $n$，且语义上始终精确对应当前仍在数组中的元素。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $0$ 开始、包含 $n$ 个互不相同正整数的数组 $\\text{nums}$。',
      '依次执行 $m$ 个操作，第 $i$ 个操作将数组中存在的 $\\text{operations}[i][0]$ 替换为尚不存在的 $\\text{operations}[i][1]$，返回最终数组。',
    ],
    examples: [
      { input: 'nums = [1,2,4,6], operations = [[1,3],[4,7],[6,1]]', output: '[3,2,7,1]' },
      { input: 'nums = [1,2], operations = [[1,3],[2,1],[3,2]]', output: '[2,1]' },
    ],
    constraints: ['$1 \\le n, m \\le 10^5$', '$1 \\le \\text{nums}[i], \\text{ops}[i][0], \\text{ops}[i][1] \\le 10^6$', '元素始终互不相同'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-32', placeholder: '1, 2, 4, 6', maxLength: 40 },
    { key: 'ops', label: 'ops (旧->新) =', widthClass: 'w-48', placeholder: '1->3, 4->7, 6->1', maxLength: 80 },
  ],
  presets: [
    { id: 'ex1', label: '官方示例 1', inputs: { nums: '1, 2, 4, 6', ops: '1->3, 4->7, 6->1' }, expectedReturn: '[3, 2, 7, 1]' },
    { id: 'ex2', label: '去而复返 (示例 2)', inputs: { nums: '1, 2', ops: '1->3, 2->1, 3->2' }, expectedReturn: '[2, 1]' },
    { id: 'edge', label: '同值两次作源', inputs: { nums: '1, 3', ops: '1->2, 3->1, 1->5' }, expectedReturn: '[2, 5]' },
  ],
  invalidMessage: '请输入互不相同的 nums（1..10 个正整数）及合法的替换对 old->new（old 必在当前数组中，new 必不在）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 7, 9, 12],
      lineMap: { entry: 1, init: 2, build: 4, lookup: 7, apply: 9, ret: 12 },
      code: `func arrayChange(nums []int, operations [][]int) []int {
    pos := make(map[int]int, len(nums))
    for i, v := range nums {
        pos[v] = i
    }
    for _, op := range operations {
        i := pos[op[0]]
        delete(pos, op[0])
        nums[i] = op[1]
        pos[op[1]] = i
    }
    return nums
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 6, 8],
      lineMap: { entry: 2, init: 3, build: 3, lookup: 5, apply: 6, ret: 8 },
      code: `class Solution:
    def arrayChange(self, nums: List[int], operations: List[List[int]]) -> List[int]:
        pos = {v: i for i, v in enumerate(nums)}
        for old, new in operations:
            i = pos.pop(old)
            nums[i] = new
            pos[new] = i
        return nums`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 7, 9, 12],
      lineMap: { entry: 3, init: 4, build: 5, lookup: 7, apply: 9, ret: 12 },
      code: `class Solution {
public:
    vector<int> arrayChange(vector<int>& nums, vector<vector<int>>& operations) {
        unordered_map<int, int> pos;
        for (int i = 0; i < (int)nums.size(); ++i) pos[nums[i]] = i;
        for (auto& op : operations) {
            int i = pos[op[0]];
            pos.erase(op[0]);
            nums[i] = op[1];
            pos[op[1]] = i;
        }
        return nums;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 6, 7, 10],
      lineMap: { entry: 2, init: 3, build: 4, lookup: 6, apply: 7, ret: 10 },
      code: `class Solution {
    public int[] arrayChange(int[] nums, int[][] operations) {
        Map<Integer, Integer> pos = new HashMap<>();
        for (int i = 0; i < nums.length; i++) pos.put(nums[i], i);
        for (int[] op : operations) {
            int i = pos.remove(op[0]);
            nums[i] = op[1];
            pos.put(op[1], i);
        }
        return nums;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const numsInit = parseIntList(inputs.nums ?? '', { minLen: 1, maxLen: 10, minVal: 1, maxVal: 1_000_000, unique: true });
    const ops = parseIntPairs(inputs.ops ?? '', { minPairs: 1, maxPairs: 12, minA: 1, maxA: 1_000_000, minB: 1, maxB: 1_000_000 });
    if (!numsInit || !ops) return [];

    // Pre-validate online preconditions (old in nums, new not in nums)
    const testSet = new Set(numsInit);
    for (const [oldV, newV] of ops) {
      if (!testSet.has(oldV) || testSet.has(newV)) return [];
      testSet.delete(oldV);
      testSet.add(newV);
    }

    const nums = [...numsInit];
    const pos = new Map<number, number>();
    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: 'O(1) 定位目标槽位', tone: 'sky' },
      { label: '已写入新值', tone: 'emerald' },
    ];

    const posPreview = () =>
      Array.from(pos.entries())
        .sort((a, b) => a[1] - b[1])
        .map(([v, i]) => `${v}→[${i}]`)
        .join('  ');

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${nums.length}, m = ${ops.length}`,
          caption: `传入互异数组 $\\text{nums} = ${fmtIntArr(nums)}$ 与 $${ops.length}$ 条替换操作，准备建立反向索引。`,
          vars: [
            { name: 'nums', value: fmtIntArr(nums), changed: true, tone: 'sky' },
            { name: 'm', value: String(ops.length) },
          ],
        },
        {
          equationLabel: '初始数组',
          equationTex: `\\text{nums} = ${fmtIntArr(nums)}, \\quad m = ${ops.length}`,
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `[${idx}]` })),
          cards: [{ label: '操作数 m', value: String(ops.length) }],
        },
        { legend, badges: [{ label: 'n', value: String(nums.length) }, { label: 'm', value: String(ops.length) }] }
      )
    );

    for (let i = 0; i < nums.length; i++) pos.set(nums[i], i);
    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '建反向索引',
          lineKey: 'build',
          inlay: `pos = {${posPreview()}}`,
          caption: `一次性建好「值 $\\to$ 下标」哈希账本 $\\text{pos}$，后续每条替换只需 $O(1)$ 查改。`,
          vars: [{ name: 'pos', value: posPreview(), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '构建值到下标映射',
          equationTex: '\\forall i,\\; \\text{pos}[\\text{nums}[i]] = i',
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'sky' })),
          cards: [{ label: 'pos 账本', value: posPreview(), tone: 'sky' }],
        },
        { legend, badges: [{ label: '|pos|', value: String(pos.size), tone: 'sky' }] }
      )
    );

    for (let k = 0; k < ops.length; k++) {
      const [oldV, newV] = ops[k];
      const idx = pos.get(oldV)!;

      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `定位 #${k + 1}`,
            lineKey: 'lookup',
            inlay: `pos[${oldV}] = ${idx}`,
            caption: `操作 #${k + 1}（$${oldV} \\to ${newV}$）：查哈希表 $\\text{pos}[${oldV}] = ${idx}$，直接定位槽位 $[${idx}]$ 并删除旧键 $${oldV}$。`,
            vars: [
              { name: 'op', value: `${oldV} -> ${newV}`, changed: true, tone: 'sky' },
              { name: 'i', value: String(idx), changed: true, tone: 'sky' },
            ],
          },
          {
            equationLabel: `操作 #${k + 1}：O(1) 定位`,
            equationTex: `i = \\text{pos}[${oldV}] = ${idx}`,
            sequence: nums.map((v, i) => ({
              value: String(v),
              sub: `[${i}]`,
              tone: i === idx ? 'sky' : 'neutral',
              pointer: i === idx ? `i=${idx}` : undefined,
            })),
            cards: [
              { label: '当前操作', value: `${oldV} → ${newV}`, tone: 'sky' },
              { label: 'pos 账本', value: posPreview() },
            ],
          },
          { legend, badges: [{ label: 'op', value: `${oldV}→${newV}`, tone: 'sky' }, { label: 'i', value: String(idx), tone: 'sky' }] }
        )
      );

      pos.delete(oldV);
      nums[idx] = newV;
      pos.set(newV, idx);

      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `改写 #${k + 1}`,
            lineKey: 'apply',
            inlay: `nums[${idx}] = ${newV}, pos[${newV}] = ${idx}`,
            caption: `原地将 $\\text{nums}[${idx}]$ 改写为 $${newV}$，并让 $\\text{pos}[${newV}] = ${idx}$ 接管该槽位。`,
            vars: [
              { name: `nums[${idx}]`, value: String(newV), changed: true, tone: 'emerald' },
              { name: 'pos', value: posPreview(), changed: true },
            ],
          },
          {
            equationLabel: `操作 #${k + 1}：写入并同步账本`,
            equationTex: `\\text{nums}[${idx}] \\leftarrow ${newV}, \\quad \\text{pos}[${newV}] \\leftarrow ${idx}`,
            sequence: nums.map((v, i) => ({
              value: String(v),
              sub: `[${i}]`,
              tone: i === idx ? 'emerald' : 'neutral',
              pointer: i === idx ? `new=${newV}` : undefined,
            })),
            cards: [
              { label: '当前 nums', value: fmtIntArr(nums), tone: 'emerald' },
              { label: 'pos 账本', value: posPreview(), tone: 'emerald' },
            ],
          },
          { legend, badges: [{ label: `nums[${idx}]`, value: String(newV), tone: 'emerald' }] }
        )
      );
    }

    const retStr = fmtIntArr(nums);
    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${retStr}`,
          caption: `全部 $${ops.length}$ 次替换完成，返回最终数组 $${retStr}$。`,
          vars: [{ name: 'nums', value: retStr, changed: true, tone: 'emerald' }],
          returnValue: retStr,
        },
        {
          equationLabel: '最终数组',
          equationTex: `\\text{nums} = ${retStr}`,
          sequence: nums.map((v, i) => ({ value: String(v), sub: `[${i}]`, tone: 'emerald' })),
          cards: [
            { label: '最终 pos', value: posPreview() },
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
// #2301. 替换字符后匹配 (Match Substring After Replacement)
// ---------------------------------------------------------------------------
function parseCharMappings2301(raw: string): [string, string][] | null {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const parts = trimmed.split(/[,，;]+/).map((s) => s.trim()).filter(Boolean);
  if (parts.length > 20) return null;
  const out: [string, string][] = [];
  for (const part of parts) {
    const m = part.match(/^([A-Za-z0-9])\s*(?:->|:)\s*([A-Za-z0-9])$/);
    if (!m || m[1] === m[2]) return null;
    out.push([m[1], m[2]]);
  }
  return out;
}

const spec2301: V2ProblemSpec = {
  id: 2301,
  archetype: '映射矩阵 + 滑动对齐匹配',
  triggerCue: '看到「允许将模式串字符按给定单向表至多替换一次以匹配主串子串」，优先想到**预处理 $O(1)$ 字符允许映射表 + 枚举子串起点失配早停**。',
  summary: '预处理布尔映射表 `can[a][b]`（自身匹配与单向 `old -> new`），再枚举主串每个长度为 $|\\text{sub}|$ 的起点逐位查表，失配即早停。',
  timeTex: 'O(L + (n - m + 1)m)',
  spaceTex: 'O(|\\Sigma|^2)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每次比较字符时遍历 `mappings` 查能否替换',
      lead: '若在逐位比较时线性扫描长度为 $L \\le 1000$ 的 `mappings`，最坏复杂度飙升至 $O(n \\cdot m \\cdot L)$，必然超时。',
      bullets: [
        '每个字符替换彼此独立且每位置至多替换一次，不存在链式传递闭包，也不允许反向替换。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '用哈希集合 / $128 \\times 128$ 布尔矩阵把字符匹配压到 $O(1)$',
      lead: '字符集仅包含大小写字母与数字（ASCII 码 $< 128$）。预处理 `can[a][b] = true` 表示 `sub` 中的 `a` 可以匹配 `s` 中的 `b`（含 `a == b` 不替换情形）。',
      bullets: [
        '映射表只需构造一次，总开销 $O(|\\Sigma| + L)$，彻底消除内层查找。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '枚举子串起点 + 查表失配早停',
      lead: '对每个起点 $i \\in [0, n - m]$，逐位检查 `can[sub[j]][s[i+j]]`；一旦失配立即 `break` 换下一个起点，全部 $m$ 位通过即返回 `true`。',
      formula: '\\text{match}(i) \\iff \\forall j \\in [0, m-1],\\; \\text{can}\\bigl[\\text{sub}[j]\\bigr]\\bigl[s[i+j]\\bigr] = \\text{true}',
      formulaCaption: '当 $n \\le 5000$ 时最坏判定数仅约 $6.25 \\times 10^6$，配合失配早停实际极快。',
      bullets: [
        '时间复杂度 $O(L + (n - m + 1)m)$，空间复杂度 $O(|\\Sigma|^2)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '映射是单向的',
      detail: '`mappings` 仅允许将 `sub` 中的 `old` 换成 `new`（如示例 2 中 `o -> 0` 不能让 `sub` 中的 `0` 变回 `o`）。',
    },
    {
      label: '禁止链式替换',
      detail: '每个字符至多被替换一次，有 `t -> 7` 与 `7 -> x` 时 `t` 仍不能匹配 `x`，切勿对映射表求传递闭包。',
    },
    {
      label: '补上自身恒等匹配',
      detail: '不替换任何字符也合法，必须初始化 `can[c][c] = true`。',
    },
  ],
  statement: {
    description: [
      '给你两个字符串 $s$ 和 $\\text{sub}$，以及二维字符数组 $\\text{mappings}$（每项 $[\\text{old}_i, \\text{new}_i]$ 表示可将 $\\text{sub}$ 中任意个 $\\text{old}_i$ 替换为 $\\text{new}_i$，且每个位置至多替换一次）。',
      '如果替换 $0$ 个或若干个字符后能使 $\\text{sub}$ 成为 $s$ 的连续子串，返回 `true`，否则返回 `false`。',
    ],
    examples: [
      { input: 's = "fool3e7bar", sub = "leet", mappings = [["e","3"],["t","7"],["t","8"]]', output: 'true', explanation: '将 `"leet"` 替换为 `"l3e7"`，匹配 $s[3..6]$。' },
      { input: 's = "fooleetbar", sub = "f00l", mappings = [["o","0"]]', output: 'false', explanation: '替换单向，无法将 `0` 替回 `o`。' },
    ],
    constraints: ['$1 \\le |\\text{sub}| \\le |s| \\le 5000$', '$0 \\le |\\text{mappings}| \\le 1000$', '字符仅含大小写英文字母和数字'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-32', placeholder: 'fool3e7bar', maxLength: 16 },
    { key: 'sub', label: 'sub =', widthClass: 'w-24', placeholder: 'leet', maxLength: 10 },
    { key: 'mappings', label: '映射(a->b) =', widthClass: 'w-44', placeholder: 'e->3, t->7, t->8', maxLength: 80 },
  ],
  presets: [
    { id: 'ex1', label: '官方示例 1 (true)', inputs: { s: 'fool3e7bar', sub: 'leet', mappings: 'e->3, t->7, t->8' }, expectedReturn: 'true' },
    { id: 'ex2', label: '单向限制 (false)', inputs: { s: 'fooleetbar', sub: 'f00l', mappings: 'o->0' }, expectedReturn: 'false' },
    { id: 'ex3', label: '官方示例 3 (true)', inputs: { s: 'Fool33tbaR', sub: 'leetd', mappings: 'e->3, t->7, t->8, d->b, p->b' }, expectedReturn: 'true' },
  ],
  invalidMessage: '请输入字母/数字串 s（1..16）、sub（1..len(s)）及形如 e->3, t->7 的单向映射（可为空）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [5, 8, 12, 15],
      lineMap: { entry: 1, init: 3, build: 5, align: 6, mismatch: 8, hit: 12, retFalse: 15 },
      code: `func matchReplacement(s string, sub string, mappings [][]byte) bool {
    n, m := len(s), len(sub)
    var can [128][128]bool
    for a := 0; a < 128; a++ { can[a][a] = true }
    for _, mp := range mappings { can[mp[0]][mp[1]] = true }
    for i := 0; i+m <= n; i++ {
        j := 0
        for j < m && can[sub[j]][s[i+j]] {
            j++
        }
        if j == m {
            return true
        }
    }
    return false
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [5, 8, 10, 11],
      lineMap: { entry: 2, init: 3, build: 4, align: 6, mismatch: 8, hit: 10, retFalse: 11 },
      code: `class Solution:
    def matchReplacement(self, s: str, sub: str, mappings: List[List[str]]) -> bool:
        can = {(c, c) for c in sub}
        for old, new in mappings: can.add((old, new))
        n, m = len(s), len(sub)
        for i in range(n - m + 1):
            for j in range(m):
                if (sub[j], s[i + j]) not in can: break
            else:
                return True
        return False`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [7, 10, 11, 13],
      lineMap: { entry: 3, init: 5, build: 7, align: 8, mismatch: 10, hit: 11, retFalse: 13 },
      code: `class Solution {
public:
    bool matchReplacement(string s, string sub, vector<vector<char>>& mappings) {
        int n = s.size(), m = sub.size();
        bool can[128][128] = {};
        for (int a = 0; a < 128; ++a) can[a][a] = true;
        for (auto& mp : mappings) can[(unsigned char)mp[0]][(unsigned char)mp[1]] = true;
        for (int i = 0; i + m <= n; ++i) {
            int j = 0;
            while (j < m && can[(unsigned char)sub[j]][(unsigned char)s[i + j]]) ++j;
            if (j == m) return true;
        }
        return false;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [6, 9, 10, 12],
      lineMap: { entry: 2, init: 4, build: 6, align: 7, mismatch: 9, hit: 10, retFalse: 12 },
      code: `class Solution {
    public boolean matchReplacement(String s, String sub, char[][] mappings) {
        int n = s.length(), m = sub.length();
        boolean[][] can = new boolean[128][128];
        for (int a = 0; a < 128; a++) can[a][a] = true;
        for (char[] mp : mappings) can[mp[0]][mp[1]] = true;
        for (int i = 0; i + m <= n; i++) {
            int j = 0;
            while (j < m && can[sub.charAt(j)][s.charAt(i + j)]) j++;
            if (j == m) return true;
        }
        return false;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    const sub = (inputs.sub ?? '').trim();
    if (!/^[A-Za-z0-9]{1,16}$/.test(s) || !/^[A-Za-z0-9]{1,10}$/.test(sub) || sub.length > s.length) return [];
    const mappings = parseCharMappings2301(inputs.mappings ?? '');
    if (mappings === null) return [];

    const can = new Map<string, Set<string>>();
    for (const ch of sub) {
      if (!can.has(ch)) can.set(ch, new Set([ch]));
    }
    for (const [o, nw] of mappings) {
      if (!can.has(o)) can.set(o, new Set([o]));
      can.get(o)!.add(nw);
    }

    const canMatch = (a: string, b: string) => a === b || (can.get(a)?.has(b) ?? false);
    const mapText = mappings.length ? mappings.map(([a, b]) => `${a}→${b}`).join(', ') : '无映射（仅精确匹配）';

    const frames: V2TraceFrame[] = [];
    const legend: V2TraceFrame['legend'] = [
      { label: '当前对齐窗口', tone: 'sky' },
      { label: '逐位匹配成功', tone: 'emerald' },
      { label: '失配早停位置', tone: 'pink' },
    ];

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `|s|=${s.length}, |sub|=${sub.length}`,
          caption: `传入主串 $s = \\text{"${s}"}$、模式串 $\\text{sub} = \\text{"${sub}"}$ 与 $${mappings.length}$ 条单向映射规则。`,
          vars: [
            { name: 's', value: `"${s}"`, changed: true, tone: 'sky' },
            { name: 'sub', value: `"${sub}"`, changed: true, tone: 'sky' },
          ],
        },
        {
          equationLabel: '模式匹配输入',
          equationTex: `|s| = ${s.length}, \\quad |\\text{sub}| = ${sub.length}, \\quad L = ${mappings.length}`,
          sequence: s.split('').map((ch, idx) => ({ value: ch, sub: `[${idx}]` })),
          cards: [
            { label: '模式串 sub', value: `"${sub}"`, tone: 'sky' },
            { label: '单向映射', value: mapText },
          ],
        },
        { legend, badges: [{ label: '|s|', value: String(s.length) }, { label: '|sub|', value: String(sub.length) }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '建映射表',
          lineKey: 'build',
          inlay: `can = id ∪ {${mappings.length} rules}`,
          caption: `构建单向允许表 $\\text{can}$：每个字符允许保持自身，并录入 $${mappings.length}$ 条 \`old -> new\` 单向边。`,
          vars: [{ name: 'mappings', value: mapText, changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '预处理 O(1) 字符允许表',
          equationTex: '\\text{can}[a][b] \\iff (a = b) \\lor (a \\to b \\in \\text{mappings})',
          sequence: sub.split('').map((ch) => ({
            value: ch,
            sub: `{${Array.from(can.get(ch) ?? [ch]).join(',')}}`,
            tone: 'sky' as const,
          })),
          cards: [{ label: '单向规则', value: mapText, tone: 'sky' }],
        },
        { legend, badges: [{ label: 'rules', value: String(mappings.length), tone: 'sky' }] }
      )
    );

    const n = s.length;
    const m = sub.length;
    for (let i = 0; i + m <= n; i++) {
      let j = 0;
      while (j < m && canMatch(sub[j], s[i + j])) j++;
      const matched = j === m;

      const seq = s.split('').map((ch, idx) => {
        if (idx >= i && idx < i + m) {
          const offset = idx - i;
          const ok = offset < j;
          const fail = !matched && offset === j;
          return {
            value: ch,
            sub: `sub[${offset}]=${sub[offset]}`,
            tone: (fail ? 'pink' : ok ? 'emerald' : 'sky') as 'pink' | 'emerald' | 'sky',
            pointer: idx === i ? `i=${i}` : fail ? `失配` : undefined,
          };
        }
        return { value: ch, sub: `[${idx}]`, tone: 'neutral' as const };
      });

      if (matched) {
        frames.push(
          mathFrame(
            {
              stage: 'RETURN',
              stageLabel: '匹配成功',
              lineKey: 'hit',
              inlay: `i = ${i}: "${s.slice(i, i + m)}" -> true`,
              caption: `起点 $i = ${i}$ 对齐子串 $\\text{"${s.slice(i, i + m)}"}$ 全部 $${m}$ 位查表通过，立即返回 \`true\`！`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'emerald' },
                { name: 'window', value: `"${s.slice(i, i + m)}"`, tone: 'emerald' },
                { name: 'return', value: 'true', changed: true, tone: 'emerald' },
              ],
              returnValue: 'true',
            },
            {
              equationLabel: `起点 i=${i} 完全匹配`,
              equationTex: `\\text{"${sub}"} \\xrightarrow{\\text{can}} \\text{"${s.slice(i, i + m)}"} \\implies \\text{true}`,
              sequence: seq,
              cards: [
                { label: '命中起点', value: `i = ${i}`, tone: 'emerald' },
                { label: '匹配子串', value: `"${s.slice(i, i + m)}"`, tone: 'emerald' },
                { label: '返回结果', value: 'true', tone: 'emerald' },
              ],
              isReturn: true,
            },
            { legend, badges: [{ label: 'i', value: String(i), tone: 'emerald' }, { label: 'return', value: 'true', tone: 'emerald' }] }
          )
        );
        return frames;
      }

      frames.push(
        mathFrame(
          {
            stage: 'ITER',
            stageLabel: `起点 i=${i}`,
            lineKey: 'mismatch',
            inlay: `j=${j}: '${sub[j]}' !-> '${s[i + j]}'`,
            caption: `起点 $i = ${i}$ 在偏移 $j = ${j}$ 处失配：$\\text{can}[\\text{'${sub[j]}'}][\\text{'${s[i + j]}'}] = \\text{false}$，立即早停滑向下一位。`,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: 'sky' },
              { name: 'j', value: String(j), changed: true, tone: 'pink' },
              { name: 'fail', value: `'${sub[j]}' !=> '${s[i + j]}'`, tone: 'pink' },
            ],
          },
          {
            equationLabel: `起点 i=${i} 失配早停`,
            equationTex: `\\text{can}[\\text{'${sub[j]}'}][\\text{'${s[i + j]}'}] = \\text{false} \\implies \\text{break}`,
            sequence: seq,
            cards: [
              { label: '当前窗口', value: `"${s.slice(i, i + m)}"`, sub: `i = ${i}` },
              { label: '失配对', value: `'${sub[j]}' ↛ '${s[i + j]}'`, sub: `j = ${j}`, tone: 'pink' },
            ],
          },
          { legend, badges: [{ label: 'i', value: String(i), tone: 'sky' }, { label: 'break@j', value: String(j), tone: 'pink' }] }
        )
      );
    }

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'retFalse',
          inlay: 'return false',
          caption: `所有 $${n - m + 1}$ 个子串起点均失配，无法通过单次单向替换匹配，返回 \`false\`。`,
          vars: [{ name: 'return', value: 'false', changed: true, tone: 'pink' }],
          returnValue: 'false',
        },
        {
          equationLabel: '全部起点失配',
          equationTex: '\\forall i \\in [0, n-m],\\; \\neg\\text{match}(i) \\implies \\text{false}',
          sequence: s.split('').map((ch, idx) => ({ value: ch, sub: `[${idx}]`, tone: 'neutral' })),
          cards: [
            { label: '尝试起点数', value: String(n - m + 1) },
            { label: '返回结果', value: 'false', tone: 'pink' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: 'false', tone: 'pink' }] }
      )
    );

    return frames;
  },
};

// ---------------------------------------------------------------------------
// #2913. 子数组不同元素数目的平方和 I (Subarrays Distinct Element Sum of Squares I)
// ---------------------------------------------------------------------------
const spec2913: V2ProblemSpec = {
  id: 2913,
  archetype: '固定左端 + 增量频次计数',
  triggerCue: '看到「小规模数组（$n \\le 100$）求所有子数组不同元素数的平方和」，优先想到**固定左端点 + 右端点扩张增量维护哈希/频次表**，将 $O(n^3)$ 压到 $O(n^2)$。',
  summary: '外层固定左端点 $i$，内层右端点 $j$ 逐格右扩并用频次数组 $O(1)$ 判定新元素是否首次入窗，实时更新不同计数 $d$ 并累加 $d^2$。',
  timeTex: 'O(n^2)',
  spaceTex: 'O(C)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '对每个子数组重建集合数不同元素数为什么重复劳动？',
      lead: '枚举所有 $\\frac{n(n+1)}{2}$ 个子数组并对每段重新扫描建集合，需要 $O(n^3)$ 时间；相邻子数组 $[i, j-1]$ 与 $[i, j]$ 明明只差一个元素。',
      bullets: [
        '丢弃前一个子数组的统计结果再从头数一遍，浪费了区间的嵌套包含关系。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '右端点右移一格，不同元素数 $d$ 至多加 $1$',
      lead: '固定左端点 $i$，用频次表 `freq` 记录当前窗口 $[i, j-1]$ 中各值出现次数。新纳入 `nums[j]` 时，仅当 `freq[nums[j]] == 0` 才将 $d$ 加 $1$。',
      bullets: [
        '题目值域限定 $1 \\le \\text{nums}[i] \\le 100$，长度为 $101$ 的频次数组即可充当零冲突哈希表。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '增量维护 $d$，每步 $O(1)$ 累加 $d^2$',
      lead: '内层每扩张一步即得子数组 $[i, j]$ 的精确不同计数 $d$，直接累加 `ans += d * d`；内层结束后清零该轮频次，进入下一个左端点。',
      formula: '\\text{ans} = \\sum_{i=0}^{n-1} \\sum_{j=i}^{n-1} d(i, j)^2, \\qquad d(i, j) = d(i, j-1) + \\mathbb{I}\\bigl[\\text{freq}[\\text{nums}[j]] = 0\\bigr]',
      formulaCaption: '若规模升至 $n \\le 10^5$（LC 2916），则需按右端点用线段树维护 $(f+1)^2 - f^2 = 2f + 1$。',
      bullets: [
        '时间复杂度 $O(n^2)$，空间复杂度 $O(C) = O(1)$（值域 $C = 101$）。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '换左端点时必须清空频次',
      detail: '若忘记在下一轮左端点 $i$ 开始前重置 `freq` 与 $d = 0$，会残留上一轮的频次导致新面孔被误判为老元素。',
    },
    {
      label: '累加的是 $d^2$ 而非 $d$',
      detail: '每个子数组对答案的贡献是不同元素数目的平方，切勿漏乘。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $0$ 开始的整数数组 $\\text{nums}$。定义子数组 $\\text{nums}[i..j]$ 的不同计数为该子数组中不同值的数目。',
      '请你返回 $\\text{nums}$ 中所有非空连续子数组的不同计数的平方和。',
    ],
    examples: [
      { input: 'nums = [1,2,1]', output: '15', explanation: '六个子数组的不同计数分别为 $1,1,1,2,2,2$，平方和为 $15$。' },
      { input: 'nums = [2,2]', output: '3', explanation: '三个子数组不同计数皆为 $1$，平方和为 $3$。' },
    ],
    constraints: ['$1 \\le |\\text{nums}| \\le 100$', '$1 \\le \\text{nums}[i] \\le 100$'],
  },
  engine: 'hash-lookup',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-40', placeholder: '1, 2, 1', maxLength: 32 },
  ],
  presets: [
    { id: 'ex1', label: '[1,2,1] (ans=15)', inputs: { nums: '1, 2, 1' }, expectedReturn: '15' },
    { id: 'ex2', label: '[2,2] (ans=3)', inputs: { nums: '2, 2' }, expectedReturn: '3' },
    { id: 'edge', label: '[1,2,3] 全互异 (ans=20)', inputs: { nums: '1, 2, 3' }, expectedReturn: '20' },
  ],
  invalidMessage: '请输入 1 到 6 个范围在 1 到 100 之间的正整数。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 7, 10, 13],
      lineMap: { entry: 1, init: 2, newLeft: 4, expand: 7, addSq: 10, ret: 13 },
      code: `func sumCounts(nums []int) int {
    n, ans := len(nums), 0
    for i := 0; i < n; i++ {
        seen, d := make(map[int]bool), 0
        for j := i; j < n; j++ {
            if !seen[nums[j]] {
                seen[nums[j]] = true
                d++
            }
            ans += d * d
        }
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 7, 9, 10],
      lineMap: { entry: 2, init: 3, newLeft: 5, expand: 7, addSq: 9, ret: 10 },
      code: `class Solution:
    def sumCounts(self, nums: List[int]) -> int:
        n, ans = len(nums), 0
        for i in range(n):
            seen = set()
            for j in range(i, n):
                seen.add(nums[j])
                d = len(seen)
                ans += d * d
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 8, 10, 13],
      lineMap: { entry: 3, init: 4, newLeft: 6, expand: 8, addSq: 10, ret: 13 },
      code: `class Solution {
public:
    int sumCounts(vector<int>& nums) {
        int n = nums.size(), ans = 0;
        for (int i = 0; i < n; ++i) {
            unordered_set<int> seen;
            for (int j = i; j < n; ++j) {
                seen.insert(nums[j]);
                int d = seen.size();
                ans += d * d;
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
      breakpoints: [4, 7, 9, 12],
      lineMap: { entry: 2, init: 3, newLeft: 5, expand: 7, addSq: 9, ret: 12 },
      code: `class Solution {
    public int sumCounts(int[] nums) {
        int n = nums.length, ans = 0;
        for (int i = 0; i < n; i++) {
            Set<Integer> seen = new HashSet<>();
            for (int j = i; j < n; j++) {
                seen.add(nums[j]);
                int d = seen.size();
                ans += d * d;
            }
        }
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums ?? '', { minLen: 1, maxLen: 6, minVal: 1, maxVal: 100 });
    if (!nums) return [];

    const frames: V2TraceFrame[] = [];
    const n = nums.length;
    let ans = 0;
    const legend: V2TraceFrame['legend'] = [
      { label: '当前子数组 [i..j]', tone: 'sky' },
      { label: '发现新元素 (d+1)', tone: 'emerald' },
    ];

    frames.push(
      mathFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `nums = ${fmtIntArr(nums)}`,
          caption: `传入数组 $${fmtIntArr(nums)}$（共 $${(n * (n + 1)) / 2}$ 个子数组），固定左端点增量累加 $d^2$。`,
          vars: [{ name: 'nums', value: fmtIntArr(nums), changed: true, tone: 'sky' }],
        },
        {
          equationLabel: '子数组平方和目标',
          equationTex: `\\text{ans} = \\sum_{0 \\le i \\le j < ${n}} d(i, j)^2`,
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `[${idx}]` })),
          cards: [
            { label: '子数组总数', value: String((n * (n + 1)) / 2) },
            { label: 'ans', value: '0' },
          ],
        },
        { legend, badges: [{ label: 'n', value: String(n) }, { label: 'ans', value: '0' }] }
      )
    );

    frames.push(
      mathFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'ans = 0',
          caption: '初始化总平方和 `ans = 0`，准备外层枚举每个左端点 $i$。',
          vars: [{ name: 'ans', value: '0', changed: true }],
        },
        {
          equationLabel: '初始化累加器',
          equationTex: '\\text{ans} = 0',
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `[${idx}]` })),
          cards: [{ label: '累计 ans', value: '0' }],
        },
        { legend, badges: [{ label: 'ans', value: '0' }] }
      )
    );

    for (let i = 0; i < n; i++) {
      const seen = new Set<number>();
      for (let j = i; j < n; j++) {
        const x = nums[j];
        const isNew = !seen.has(x);
        seen.add(x);
        const d = seen.size;
        ans += d * d;

        frames.push(
          mathFrame(
            {
              stage: 'ITER',
              stageLabel: `[${i}..${j}]`,
              lineKey: 'addSq',
              inlay: `d=${d}, ans+=${d * d} -> ${ans}`,
              caption: `子数组 $[${i}..${j}] = ${fmtIntArr(nums.slice(i, j + 1))}$：纳入 $${x}$（${isNew ? '新元素，$d$ 增至' : '重复元素，$d$ 保持'} $${d}$），累加 $${d}^2 = ${d * d}$，得 $\\text{ans} = ${ans}$。`,
              vars: [
                { name: '[i..j]', value: `[${i}..${j}]`, changed: true, tone: 'sky' },
                { name: 'seen', value: `{${Array.from(seen).join(', ')}}`, changed: isNew },
                { name: 'd', value: String(d), changed: isNew, tone: isNew ? 'emerald' : 'sky' },
                { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
              ],
            },
            {
              equationLabel: `子数组 [${i}..${j}] 贡献`,
              equationTex: `d(${i}, ${j}) = ${d} \\implies \\text{ans} \\leftarrow \\text{ans} + ${d}^2 = ${ans}`,
              sequence: nums.map((v, idx) => ({
                value: String(v),
                sub: `[${idx}]`,
                tone: idx === j && isNew ? 'emerald' : idx >= i && idx <= j ? 'sky' : 'neutral',
                pointer: idx === i && idx === j ? 'i=j' : idx === i ? `i=${i}` : idx === j ? `j=${j}` : undefined,
              })),
              cards: [
                { label: '窗口集合 seen', value: `{${Array.from(seen).join(', ')}}`, sub: `d = ${d}`, tone: isNew ? 'emerald' : 'sky' },
                { label: '本次贡献 d^2', value: `+${d * d}`, tone: 'emerald' },
                { label: '累计 ans', value: String(ans), tone: 'emerald' },
              ],
            },
            { legend, badges: [{ label: 'd', value: String(d), tone: isNew ? 'emerald' : 'sky' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      }
    }

    frames.push(
      mathFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'ret',
          inlay: `return ${ans}`,
          caption: `所有 $${(n * (n + 1)) / 2}$ 个子数组统计完毕，返回不同计数平方和 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        {
          equationLabel: '最终平方和',
          equationTex: `\\text{ans} = ${ans}`,
          sequence: nums.map((v, idx) => ({ value: String(v), sub: `[${idx}]`, tone: 'emerald' })),
          cards: [
            { label: '子数组总数', value: String((n * (n + 1)) / 2) },
            { label: '返回结果', value: String(ans), tone: 'emerald' },
          ],
          isReturn: true,
        },
        { legend, badges: [{ label: 'return', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

export const part2Specs: Record<number, V2ProblemSpec> = {
  1386: spec1386,
  1520: spec1520,
  2295: spec2295,
  2301: spec2301,
  2913: spec2913,
};
