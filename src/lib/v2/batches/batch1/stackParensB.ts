import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import {
  invalidFrame,
  isValidBalancedParens,
  parseIntList,
  parseIntScalar,
  stackFrame,
} from './helpers.ts';

/* ============================================================================
 * #1021 删除最外层的括号 (stack)
 * ========================================================================== */

const CODE_SPECS_1021: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 7, 12, 17],
    lineMap: { entry: 1, init: 2, onOpen: 6, onClose: 11, return: 17 },
    code: `func removeOuterParentheses(s string) string {
    res := make([]byte, 0, len(s))
    depth := 0
    for i := 0; i < len(s); i++ {
        if s[i] == '(' {
            if depth > 0 { res = append(res, '(') }
            depth++
        } else {
            depth--
            if depth > 0 { res = append(res, ')') }
        }
    }
    return string(res)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [4, 6, 10, 12],
    lineMap: { entry: 2, init: 3, onOpen: 6, onClose: 10, return: 12 },
    code: `class Solution:
    def removeOuterParentheses(self, s: str) -> str:
        res, depth = [], 0
        for c in s:
            if c == '(':
                if depth > 0: res.append(c)
                depth += 1
            else:
                depth -= 1
                if depth > 0: res.append(c)
        return ''.join(res)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 8, 12, 15],
    lineMap: { entry: 3, init: 4, onOpen: 8, onClose: 12, return: 15 },
    code: `class Solution {
public:
    string removeOuterParentheses(const string& s) {
        string res;
        int depth = 0;
        for (char c : s) {
            if (c == '(') {
                if (depth > 0) res.push_back(c);
                ++depth;
            } else {
                --depth;
                if (depth > 0) res.push_back(c);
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
    breakpoints: [5, 7, 11, 14],
    lineMap: { entry: 2, init: 3, onOpen: 7, onClose: 11, return: 14 },
    code: `class Solution {
    public String removeOuterParentheses(String s) {
        StringBuilder res = new StringBuilder();
        int depth = 0;
        for (char c : s.toCharArray()) {
            if (c == '(') {
                if (depth > 0) res.append(c);
                ++depth;
            } else {
                --depth;
                if (depth > 0) res.append(c);
            }
        }
        return res.toString();
    }
}`,
  },
];

// Align exact Go/Python return lines for #1021
CODE_SPECS_1021[0].breakpoints = [4, 6, 10, 13];
CODE_SPECS_1021[0].lineMap = { entry: 1, init: 2, onOpen: 6, onClose: 10, return: 13 };
CODE_SPECS_1021[1].breakpoints = [4, 6, 10, 11];
CODE_SPECS_1021[1].lineMap = { entry: 2, init: 3, onOpen: 6, onClose: 10, return: 11 };

const LEGEND_1021: V2TraceFrame['legend'] = [
  { label: '内层括号（保留）', tone: 'sky' },
  { label: '深度 0 外壳（剥除）', tone: 'pink' },
  { label: '去壳结果', tone: 'emerald' },
];

export const SPEC_1021: V2ProblemSpec = {
  id: 1021,
  archetype: '原语深度边界裁剪',
  triggerCue: '看到「原语化分解有效括号串并删除每个原语的最外层括号」，优先想到**深度计数器流式裁剪**：只跳过贴着深度 $0$ 水面的 `(` 与 `)`，其余一律保留。',
  summary: '维护嵌套深度 `depth`：遇 `(` 在自增前判 `depth > 0` 保留，遇 `)` 在自减后判 `depth > 0` 保留，一遍扫描完成去壳。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '先切出所有原语子串再去头去尾为什么多余？',
      lead: '按题意先找平衡度归零点切分原语 $P_1, P_2, \\dots, P_k$，再对每个原语切片 `P[1:-1]` 拼接，虽然是 $O(n)$，但需要维护切片起点和额外中间缓冲。',
      bullets: [
        '每个原语的「最外层」其实在扫描经过它的瞬间就已经唯一确定。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '最外层括号就是「贴着深度 $0$ 水面」的括号',
      lead: '将每个原语视作深度折线的一座山峰：`(` 从深度 $0$ 起跳到 $1$ 是山脚左壳，`)` 从深度 $1$ 落回 $0$ 是山脚右壳，所有处于更深层（深度 $\\ge 1$）的括号都位于原语内部。',
      bullets: [
        '因此无需切分原语，只要在进入或离开深度 $0$ 的瞬间跳过该字符即可。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '非对称判定时机：左括号先判后加，右括号先减后判',
      lead: '遍历字符：若为 `(`，当 `depth > 0` 时写入结果，再令 `depth++`；若为 `)`，先令 `depth--`，当 `depth > 0` 时写入结果。',
      formula: '\\text{keep}(s[i]) \\iff \\bigl(s[i]=\\text{"("} \\land d > 0\\bigr) \\;\\lor\\; \\bigl(s[i]=\\text{")"} \\land d - 1 > 0\\bigr)',
      formulaCaption: '两种分支都等价于判定「该括号是否完全浸在深度 $\\ge 1$ 的水面之下」。',
      bullets: [
        '使用可变缓冲区（`[]byte` / `StringBuilder`）拼接，避免 $O(n^2)$ 字符串反复拷贝。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '左右括号判 `depth > 0` 的时机写反',
      detail: '左括号必须先判再 `++`，右括号必须先 `--` 再判；颠倒任意一边都会把外壳留下来或误删内层。',
    },
    {
      label: '循环内用不可变字符串直接 `+=`',
      detail: '在 $n \\le 10^5$ 规模下，Java `String +=` 或 Go `string +=` 会退化到 $O(n^2)$，必须使用切片/缓冲。',
    },
    {
      label: '误把空结果当异常处理',
      detail: '如 `"()()"` 剥去两个原语外壳后结果为 `""`，这是合法输出，切勿做多余特判。',
    },
  ],
  statement: {
    description: [
      '有效括号字符串按不可再分原则进行**原语化分解** $s = P_1 + P_2 + \\dots + P_k$。',
      '删除分解中每个原语字符串的最外层括号，返回拼接后的字符串。',
    ],
    examples: [
      { input: 's = "(()())(())"', output: '"()()()"', explanation: '原语 `"(()())"` 与 `"(())"` 去壳后分别为 `"()()"` 与 `"()"`。' },
      { input: 's = "()()"', output: '""', explanation: '每个原语均为 `"()"`，去掉最外层后全为空串。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 10^5$', '$s$ 为有效括号字符串，仅含 `(` 与 `)`'],
  },
  engine: 'stack',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-40', placeholder: '(()())(())', maxLength: 16 },
  ],
  presets: [
    { id: 'ex1', label: '"(()())(())"', inputs: { s: '(()())(())' }, expectedReturn: '"()()()"' },
    { id: 'ex3', label: '"()()"', inputs: { s: '()()' }, expectedReturn: '""' },
    { id: 'edge', label: '"((()))"', inputs: { s: '((()))' }, expectedReturn: '"(())"' },
  ],
  invalidMessage: '请输入 2~16 个字符的有效括号串（仅含 ()）。',
  codeSpecs: CODE_SPECS_1021,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 2 || s.length > 16 || !isValidBalancedParens(s)) {
      return invalidFrame('请输入长度 $2 \\sim 16$ 的有效平衡括号串（仅含 `(` 和 `)`）。');
    }
    const frames: V2TraceFrame[] = [];
    const st: number[] = [];
    let depth = 0;
    let res = '';

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入有效括号串 "${s}"，准备依据深度边界剥除每个原语的最外层括号。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true, tone: 'sky' }],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_1021, badges: [{ label: 'depth', value: '0', tone: 'sky' }, { label: 'res', value: '""', tone: 'emerald' }] }
      )
    );

    frames.push(
      stackFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'depth = 0, res = ""',
          caption: '初始化深度计数器 `depth = 0` 与结果缓冲区 `res = ""`。',
          vars: [
            { name: 'depth', value: '0', changed: true },
            { name: 'res', value: '""', changed: true },
          ],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_1021, badges: [{ label: 'depth', value: '0', tone: 'sky' }, { label: 'res', value: '""', tone: 'emerald' }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') {
        const keep = depth > 0;
        if (keep) res += '(';
        depth++;
        st.push(i);
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: keep ? '保留内层 (' : '剥除外壳 (',
              lineKey: 'onOpen',
              inlay: keep ? `depth=${depth - 1}>0 → 保留 '('` : `depth=0 → 剥除原语左壳`,
              caption: keep
                ? `遇 $s[${i}] = \\text{'('}$ 时原深度 $${depth - 1} > 0$，属内层括号**保留**，深度升至 $${depth}$。`
                : `遇 $s[${i}] = \\text{'('}$ 时原深度为 $0$，是原语最外层左壳**直接跳过**，深度升至 $1$。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'depth', value: String(depth), changed: true, tone: 'sky' },
                { name: 'res', value: `"${res}"`, changed: keep, tone: keep ? 'emerald' : 'neutral' },
              ],
            },
            { s, activeIdx: i, stack: st, boundaryIdx: keep ? -1 : i },
            {
              legend: LEGEND_1021,
              badges: [
                { label: 'depth', value: String(depth), tone: 'sky' },
                { label: 'res', value: `"${res}"`, tone: 'emerald' },
              ],
            }
          )
        );
      } else {
        depth--;
        const popped = st.pop()!;
        const keep = depth > 0;
        if (keep) res += ')';
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: keep ? '保留内层 )' : '剥除外壳 )',
              lineKey: 'onClose',
              inlay: keep ? `减后 depth=${depth}>0 → 保留 ')'` : `减后 depth=0 → 剥除原语右壳`,
              caption: keep
                ? `遇 $s[${i}] = \\text{')'}$，先减深度至 $${depth} > 0$，闭合内层括号**保留**。`
                : `遇 $s[${i}] = \\text{')'}$，先减深度落回 $0$，是原语最外层右壳**直接跳过**。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'depth', value: String(depth), changed: true, tone: keep ? 'sky' : 'pink' },
                { name: 'res', value: `"${res}"`, changed: keep, tone: keep ? 'emerald' : 'neutral' },
              ],
            },
            {
              s,
              activeIdx: i,
              stack: st,
              poppedIdx: popped,
              boundaryIdx: keep ? -1 : i,
              activeSpan: keep ? [popped, i] : null,
            },
            {
              legend: LEGEND_1021,
              badges: [
                { label: 'depth', value: String(depth), tone: 'sky' },
                { label: 'res', value: `"${res}"`, tone: 'emerald' },
              ],
            }
          )
        );
      }
    }

    const retVal = JSON.stringify(res);
    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${retVal}`,
          caption: `扫描完成，剥去全部原语最外层括号后得到 \`${retVal}\`。`,
          vars: [{ name: 'res', value: retVal, changed: true, tone: 'emerald' }],
          returnValue: retVal,
        },
        {
          s: res.length > 0 ? res : s,
          activeIdx: res.length > 0 ? res.length : s.length,
          stack: [],
          activeSpan: res.length > 0 ? [0, res.length - 1] : null,
          isReturn: true,
        },
        { legend: LEGEND_1021, badges: [{ label: '最终结果', value: retVal, tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #1111 有效括号的嵌套深度 (stack)
 * ========================================================================== */

const CODE_SPECS_1111: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 6, 10, 14],
    lineMap: { entry: 1, init: 2, onOpen: 6, onClose: 10, return: 14 },
    code: `func maxDepthAfterSplit(seq string) []int {
    ans := make([]int, len(seq))
    depth := 0
    for i, c := range seq {
        if c == '(' {
            ans[i] = depth & 1
            depth++
        } else {
            depth--
            ans[i] = depth & 1
        }
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [4, 6, 10, 11],
    lineMap: { entry: 2, init: 3, onOpen: 6, onClose: 10, return: 11 },
    code: `class Solution:
    def maxDepthAfterSplit(self, seq: str) -> list[int]:
        ans, depth = [], 0
        for c in seq:
            if c == '(':
                ans.append(depth & 1)
                depth += 1
            else:
                depth -= 1
                ans.append(depth & 1)
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 8, 12, 15],
    lineMap: { entry: 3, init: 4, onOpen: 8, onClose: 12, return: 15 },
    code: `class Solution {
public:
    vector<int> maxDepthAfterSplit(const string& seq) {
        vector<int> ans(seq.size());
        int depth = 0;
        for (int i = 0; i < (int)seq.size(); ++i) {
            if (seq[i] == '(') {
                ans[i] = depth & 1;
                ++depth;
            } else {
                --depth;
                ans[i] = depth & 1;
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
    breakpoints: [5, 7, 11, 14],
    lineMap: { entry: 2, init: 3, onOpen: 7, onClose: 11, return: 14 },
    code: `class Solution {
    public int[] maxDepthAfterSplit(String seq) {
        int[] ans = new int[seq.length()];
        int depth = 0;
        for (int i = 0; i < seq.length(); i++) {
            if (seq.charAt(i) == '(') {
                ans[i] = depth & 1;
                ++depth;
            } else {
                --depth;
                ans[i] = depth & 1;
            }
        }
        return ans;
    }
}`,
  },
];

// Align Go return line for #1111
CODE_SPECS_1111[0].breakpoints = [4, 6, 10, 13];
CODE_SPECS_1111[0].lineMap = { entry: 1, init: 2, onOpen: 6, onClose: 10, return: 13 };

const LEGEND_1111: V2TraceFrame['legend'] = [
  { label: '奇数层 → 组 A (0)', tone: 'sky' },
  { label: '偶数层 → 组 B (1)', tone: 'pink' },
  { label: '配对同组落位', tone: 'emerald' },
];

export const SPEC_1111: V2ProblemSpec = {
  id: 1111,
  archetype: '层奇偶均衡拆分',
  triggerCue: '看到「把有效括号串拆成两个不相交有效子序列且最小化较大嵌套深度」，优先想到**前缀平衡度下界 $\\lceil D/2 \\rceil$ + 按层奇偶分流**，让配对两端同组并把深度精准对折。',
  summary: '遇 `(` 先取 `depth & 1` 分组再 `depth++`，遇 `)` 先 `depth--` 回到基线再取 `depth & 1`，保证每对括号同组且最大深度压至下界 $\\lceil D/2 \\rceil$。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '先求最大深度 $D$ 再找深度超 $\\lceil D/2 \\rceil$ 的括号为什么易错？',
      lead: '按阈值切分虽也可行，但需要先遍历一遍求 $D$；如果按字符下标奇偶随手分流，更会把同一对括号拆进不同组导致子序列非法。',
      bullets: [
        '合法拆分的核心要求是：两组各自的前缀平衡度恒非负且结尾归零。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '前缀平衡度恒等式锁死理论下界 $\\lceil D/2 \\rceil$',
      lead: '由于每个字符恰好归入 $A$ 或 $B$，任意前缀必有 $u(x) + v(x) = f(x)$。在原串峰值处 $f(x^*) = D$，故 $\\max(\\text{depth}(A), \\text{depth}(B)) \\ge \\lceil D/2 \\rceil$。',
      bullets: [
        '只要把完整的嵌套层按奇偶交替分给 $A$（$0$）和 $B$（$1$），两组深度分别恰好为 $\\lceil D/2 \\rceil$ 与 $\\lfloor D/2 \\rfloor$，精准取等。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '配对两端共享基线深度：`(` 先取奇偶后加，`)` 先减后取奇偶',
      lead: '第 $L$ 层括号对的 `(` 读入前与 `)` 读入后计数器均为 $L - 1$，因此统一赋值 `depth & 1` 即可一步扫描保证整对同组且深度对折。',
      formula: 'u(x) + v(x) = f(x) \\implies \\min \\max\\bigl(\\text{depth}(A),\\, \\text{depth}(B)\\bigr) = \\left\\lceil \\frac{D}{2} \\right\\rceil',
      formulaCaption: '无需预先求 $D$，一遍 $O(n)$ 扫描即可在线输出最优 $0/1$ 编码。',
      bullets: [
        '空串也是合法有效括号串，当 $D = 1$ 时全部分给组 $A$（全 $0$）完全合法。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '`)` 处先取值再 `depth--`',
      detail: '顺序写反会把配对的 `(` 与 `)` 分到不同组，如 `"(()())"` 会分出非法子序列 `"())"`。',
    },
    {
      label: '按原串下标 `i & 1` 分流',
      detail: '如 `"()"` 下标 $0, 1$ 奇偶不同会被拆成 `"("` 和 `")"`，必须按嵌套深度而非下标奇偶分流。',
    },
    {
      label: '执着于和示例输出逐位一致',
      detail: '只要拆分后 $A, B$ 均有效且最大深度等于 $\\lceil D/2 \\rceil$ 均判正确，答案不唯一。',
    },
  ],
  statement: {
    description: [
      '给你一个有效括号字符串 `seq`，将其拆分成两个不相交的有效括号子序列 $A$ 和 $B$，使得 $\\max(\\text{depth}(A), \\text{depth}(B))$ 最小。',
      '返回长度与 `seq` 相同的数组 `answer`，`0` 表示归入 $A$，`1` 表示归入 $B$。',
    ],
    examples: [
      { input: 'seq = "(()())"', output: '[0, 1, 1, 1, 1, 0]', explanation: '第 $1$ 层归 $A$、两个第 $2$ 层归 $B$，最大深度从 $2$ 压至 $1$。' },
      { input: 'seq = "()(())()"', output: '[0, 0, 0, 1, 1, 0, 0, 0]', explanation: '原串最大深度 $2$，按层奇偶拆分后两组最大深度均为 $1$。' },
    ],
    constraints: ['$1 < \\text{seq.length} \\le 10^4$', '`seq` 保证是有效括号字符串'],
  },
  engine: 'stack',
  inputFields: [
    { key: 'seq', label: 'seq =', widthClass: 'w-40', placeholder: '(()())', maxLength: 14 },
  ],
  presets: [
    { id: 'ex1', label: '"(()())"', inputs: { seq: '(()())' }, expectedReturn: '[0, 1, 1, 1, 1, 0]' },
    { id: 'ex2', label: '"()(())()"', inputs: { seq: '()(())()' }, expectedReturn: '[0, 0, 0, 1, 1, 0, 0, 0]' },
    { id: 'edge', label: '"((()))"', inputs: { seq: '((()))' }, expectedReturn: '[0, 1, 0, 0, 1, 0]' },
  ],
  invalidMessage: '请输入 2~14 个字符的有效平衡括号串（仅含 ()）。',
  codeSpecs: CODE_SPECS_1111,
  generateTrace(inputs) {
    const seq = (inputs.seq ?? '').trim();
    if (seq.length < 2 || seq.length > 14 || !isValidBalancedParens(seq)) {
      return invalidFrame('请输入长度 $2 \\sim 14$ 的有效平衡括号串（仅含 `(` 和 `)`）。');
    }
    const frames: V2TraceFrame[] = [];
    const st: number[] = [];
    const ans: number[] = [];
    let depth = 0;

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `seq = "${seq}"`,
          caption: `传入有效括号串 "${seq}"，按嵌套层奇偶分配到组 A (0) 与组 B (1)，使最大深度对折。`,
          vars: [{ name: 'seq', value: `"${seq}"`, changed: true, tone: 'sky' }],
        },
        { s: seq, activeIdx: -1, stack: [] },
        { legend: LEGEND_1111, badges: [{ label: 'depth', value: '0', tone: 'sky' }] }
      )
    );

    frames.push(
      stackFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'depth = 0, ans = []',
          caption: '初始化深度 `depth = 0` 与结果数组 `ans`。',
          vars: [
            { name: 'depth', value: '0', changed: true },
            { name: 'ans', value: '[]', changed: true },
          ],
        },
        { s: seq, activeIdx: -1, stack: [] },
        { legend: LEGEND_1111, badges: [{ label: 'depth', value: '0', tone: 'sky' }] }
      )
    );

    for (let i = 0; i < seq.length; i++) {
      if (seq[i] === '(') {
        const g = depth & 1;
        ans.push(g);
        depth++;
        st.push(i);
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: `分配组 ${g === 0 ? 'A(0)' : 'B(1)'}`,
              lineKey: 'onOpen',
              inlay: `第 ${depth} 层 '(' → ans[${i}] = ${g}`,
              caption: `遇 \`(\`：先按基线深度 $${depth - 1}$ 奇偶归入组 **${g === 0 ? 'A (0)' : 'B (1)'}**，再令深度升至 $${depth}$。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'ans[i]', value: String(g), changed: true, tone: g === 0 ? 'sky' : 'pink' },
                { name: 'depth', value: String(depth), changed: true },
              ],
            },
            { s: seq, activeIdx: i, stack: st, boundaryIdx: g === 1 ? i : -1 },
            {
              legend: LEGEND_1111,
              badges: [
                { label: '层深', value: String(depth), tone: 'sky' },
                { label: '分组', value: g === 0 ? 'A (0)' : 'B (1)', tone: g === 0 ? 'sky' : 'pink' },
              ],
            }
          )
        );
      } else {
        depth--;
        const popped = st.pop()!;
        const g = depth & 1;
        ans.push(g);
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: `闭合组 ${g === 0 ? 'A(0)' : 'B(1)'}`,
              lineKey: 'onClose',
              inlay: `回基线 ${depth} → ans[${i}] = ${g} (同 s[${popped}])`,
              caption: `遇 \`)\`：先减深度回基线 $${depth}$，取奇偶归入组 **${g === 0 ? 'A (0)' : 'B (1)'}**，与配对的 $s[${popped}]$ 严格同组。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'depth', value: String(depth), changed: true },
                { name: 'ans[i]', value: String(g), changed: true, tone: 'emerald' },
              ],
            },
            { s: seq, activeIdx: i, stack: st, poppedIdx: popped, activeSpan: [popped, i] },
            {
              legend: LEGEND_1111,
              badges: [
                { label: '基线', value: String(depth), tone: 'sky' },
                { label: '分组', value: g === 0 ? 'A (0)' : 'B (1)', tone: 'emerald' },
              ],
            }
          )
        );
      }
    }

    const retVal = `[${ans.join(', ')}]`;
    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${retVal}`,
          caption: `拆分完成，输出最优分组编码 \`${retVal}\`。`,
          vars: [{ name: 'ans', value: retVal, changed: true, tone: 'emerald' }],
          returnValue: retVal,
        },
        { s: seq, activeIdx: seq.length, stack: [], activeSpan: [0, seq.length - 1], isReturn: true },
        { legend: LEGEND_1111, badges: [{ label: '结果', value: retVal, tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #1541 平衡括号字符串的最少插入次数 (stack)
 * ========================================================================== */

const CODE_SPECS_1541: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 7, 13, 18],
    lineMap: { entry: 1, init: 2, oddSettle: 6, addLeft: 9, consumeRight: 11, underflow: 13, return: 18 },
    code: `func minInsertions(s string) int {
    need, ans := 0, 0
    for _, c := range s {
        if c == '(' {
            if need%2 == 1 {
                ans++
                need--
            }
            need += 2
        } else {
            need--
            if need < 0 {
                ans++
                need = 1
            }
        }
    }
    return ans + need
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 7, 12, 15],
    lineMap: { entry: 2, init: 3, oddSettle: 7, addLeft: 9, consumeRight: 11, underflow: 13, return: 15 },
    code: `class Solution:
    def minInsertions(self, s: str) -> int:
        need = ans = 0
        for c in s:
            if c == '(':
                if need % 2 == 1:
                    ans += 1
                    need -= 1
                need += 2
            else:
                need -= 1
                if need < 0:
                    ans += 1
                    need = 1
        return ans + need`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 8, 13, 18],
    lineMap: { entry: 3, init: 4, oddSettle: 8, addLeft: 10, consumeRight: 12, underflow: 14, return: 18 },
    code: `class Solution {
public:
    int minInsertions(const string& s) {
        int need = 0, ans = 0;
        for (char c : s) {
            if (c == '(') {
                if (need % 2 == 1) {
                    ++ans; --need;
                }
                need += 2;
            } else {
                --need;
                if (need < 0) {
                    ++ans; need = 1;
                }
            }
        }
        return ans + need;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 7, 12, 17],
    lineMap: { entry: 2, init: 3, oddSettle: 7, addLeft: 9, consumeRight: 11, underflow: 13, return: 17 },
    code: `class Solution {
    public int minInsertions(String s) {
        int need = 0, ans = 0;
        for (char c : s.toCharArray()) {
            if (c == '(') {
                if (need % 2 == 1) {
                    ans++; need--;
                }
                need += 2;
            } else {
                need--;
                if (need < 0) {
                    ans++; need = 1;
                }
            }
        }
        return ans + need;
    }
}`,
  },
];

const LEGEND_1541: V2TraceFrame['legend'] = [
  { label: '待还右括号欠账 need', tone: 'sky' },
  { label: '奇数清算/穿底插补', tone: 'pink' },
  { label: '消费欠账', tone: 'emerald' },
];

export const SPEC_1541: V2ProblemSpec = {
  id: 1541,
  archetype: '1:2 粘性欠账清算',
  triggerCue: '看到「每个 `(` 必须匹配两个**连续**的 `))`、求最少插入次数」，优先想到**右括号欠账计数 `need` + 遇 `(` 时奇数欠账当场清算**。',
  summary: '用 `need` 记录还欠的 `)` 数量：遇 `(` 若 `need` 为奇数必须当场补 `)` 清算半份粘性账，再 `need += 2`；遇 `)` 减 $1$ 若穿底则补 `(` 并置 `need = 1`。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '照搬 #921 把 1:1 改成 1:2 最后统一结账为什么错？',
      lead: '反例 `")()))"`：第二个字符 `(` 挡在前面只还了一半的 `)` 右侧，后面的 `)` 无法穿越 `(` 去凑连续的 `))`，如果不即时清算就会少算插入次数。',
      bullets: [
        '相比 #921，本题的两个 `)` 必须相邻，赋予了奇数欠账「位置粘性」。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '两个被迫即时插入时机：穿底补 `(`，奇数遇 `(` 补 `)`',
      lead: '维护 `need` 表示当前共欠多少个 `)`：当 `)` 让 `need` 跌为 $-1$ 时，左侧无账可还，必须前补 $1$ 个 `(`（承接后 `need` 变为 $1$）；当 `(` 到来且 `need` 为奇数时，前方的半份账已被挡住，必须当场补 $1$ 个 `)` 闭合（`ans++`, `need--`）。',
      bullets: [
        '其余未清偿的偶数欠账留到末尾逐份补 `)`，总花费即为 `ans + need`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '两个变量一次扫描，精准命中理论下界',
      lead: '遇 `(`：若 `need % 2 == 1` 则 `ans++`, `need--`，随后 `need += 2`；遇 `)`：`need--`，若 `need < 0` 则 `ans++`, `need = 1`；最终返回 `ans + need`。',
      formula: '\\text{Ans} = \\text{ans}_{\\text{inline}} + \\text{need}_{\\text{end}}, \\qquad (\\text{need} \\bmod 2 = 1 \\text{ at } \\text{"("}) \\implies \\text{ans}\\mathrel{+}=1',
      formulaCaption: '每笔即时插入都由无法代偿的死字符逼出，因而贪心严格最优。',
      bullets: [
        '时间复杂度 $O(n)$，空间复杂度 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '漏掉遇 `(` 时的奇数清算',
      detail: '没有 `if (need % 2 == 1)` 检查时，`"()("` 会误答 $2$（正解 $3$），`")()))"` 会误答 $1$（正解 $4$）。',
    },
    {
      label: '穿底补 `(` 后把 `need` 误置为 $0$',
      detail: '新补的 `(` 本身欠 $2$ 个 `)`，被当前穿底的 `)` 抵掉 $1$ 个后还欠 $1$ 个，故 `need` 必须置 $1$。',
    },
    {
      label: '仅用官方样例测试',
      detail: '官方示例容易漏测奇偶清算边界，务必用 `"()("`（3）与 `")()))"`（4）交叉验证。',
    },
  ],
  statement: {
    description: [
      '给你一个括号字符串 $s$，仅含 `(` 和 `)`。一个字符串平衡当且仅当每个 `(` 都对应其后**两个连续**的 `))`。',
      '你可以在任意位置插入 `(` 或 `)`，返回让 $s$ 平衡的最少插入次数。',
    ],
    examples: [
      { input: 's = "(()))"', output: '1', explanation: '在结尾补一个 `)` 变成 `"(())))"`。' },
      { input: 's = "))())("', output: '3', explanation: '开头补 `(` 匹配前两个 `)`，结尾补 `))` 匹配最后的 `(`。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 10^5$', '$s$ 只包含 `(` 和 `)`'],
  },
  engine: 'stack',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: '(()))', maxLength: 14 },
  ],
  presets: [
    { id: 'ex1', label: '"(()))"', inputs: { s: '(()))' }, expectedReturn: '1' },
    { id: 'ex3', label: '"))())("', inputs: { s: '))())(' }, expectedReturn: '3' },
    { id: 'edge', label: '")()))"', inputs: { s: ')()))' }, expectedReturn: '4' },
  ],
  invalidMessage: '请输入 1~14 个仅含 () 的字符。',
  codeSpecs: CODE_SPECS_1541,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 1 || s.length > 14 || !/^[()]+$/.test(s)) {
      return invalidFrame('请输入 $1 \\sim 14$ 个仅含 `(` 和 `)` 的字符串。');
    }
    const frames: V2TraceFrame[] = [];
    const openSt: number[] = [];
    let need = 0;
    let ans = 0;

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入括号串 "${s}"（1 个 \`(\` 需匹配 2 个连续 \`))\`），维护右括号欠账 \`need\` 与已插入数 \`ans\`。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true, tone: 'sky' }],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_1541, badges: [{ label: 'need', value: '0', tone: 'sky' }, { label: 'ans', value: '0', tone: 'pink' }] }
      )
    );

    frames.push(
      stackFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'need = 0, ans = 0',
          caption: '初始化欠账 `need = 0` 与即时插入数 `ans = 0`。',
          vars: [
            { name: 'need', value: '0', changed: true },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_1541, badges: [{ label: 'need', value: '0', tone: 'sky' }, { label: 'ans', value: '0', tone: 'pink' }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') {
        if (need % 2 === 1) {
          ans++;
          need--;
          if (openSt.length > 0) openSt.pop();
          frames.push(
            stackFrame(
              {
                stage: 'ITER',
                stageLabel: '奇数即时清算',
                lineKey: 'oddSettle',
                inlay: `need 为奇数 → 当场补 ')' (ans=${ans}, need=${need})`,
                caption: `遇 $s[${i}] = \\text{'('}$ 时欠账为奇数，前面落单 \`)\` 被挡住，必须当场补 $1$ 个 \`)\` 清算半份粘性账！`,
                vars: [
                  { name: 'i', value: String(i), changed: true, tone: 'pink' },
                  { name: 'ans', value: String(ans), changed: true, tone: 'pink' },
                  { name: 'need', value: String(need), changed: true, tone: 'pink' },
                ],
              },
              { s, activeIdx: i, stack: openSt, boundaryIdx: i },
              { legend: LEGEND_1541, badges: [{ label: 'need', value: String(need), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'pink' }] }
            )
          );
        }
        need += 2;
        openSt.push(i);
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: '左括号入账',
              lineKey: 'addLeft',
              inlay: `s[${i}]='(' → need += 2 (${need})`,
              caption: `读入 $s[${i}] = \\text{'('}$，新欠 $2$ 个连续右括号，$\\text{need} = ${need}$。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'need', value: String(need), changed: true, tone: 'sky' },
                { name: 'ans', value: String(ans) },
              ],
            },
            { s, activeIdx: i, stack: openSt },
            { legend: LEGEND_1541, badges: [{ label: 'need', value: String(need), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'pink' }] }
          )
        );
      } else {
        need--;
        if (need < 0) {
          ans++;
          need = 1;
          frames.push(
            stackFrame(
              {
                stage: 'ITER',
                stageLabel: '穿底补 (',
                lineKey: 'underflow',
                inlay: `need=-1<0 → 补 '(' 并置 need=1 (ans=${ans})`,
                caption: `读到 $s[${i}] = \\text{')'}$ 时欠账穿底，必须前补 $1$ 个 \`(\` 承接，抵消 $1$ 份后还欠 $\\text{need} = 1$！`,
                vars: [
                  { name: 'i', value: String(i), changed: true, tone: 'pink' },
                  { name: 'ans', value: String(ans), changed: true, tone: 'pink' },
                  { name: 'need', value: '1', changed: true, tone: 'sky' },
                ],
              },
              { s, activeIdx: i, stack: openSt, boundaryIdx: i },
              { legend: LEGEND_1541, badges: [{ label: 'need', value: '1', tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'pink' }] }
            )
          );
        } else {
          let popped: number | null = null;
          if (need % 2 === 0 && openSt.length > 0) popped = openSt.pop()!;
          frames.push(
            stackFrame(
              {
                stage: 'ITER',
                stageLabel: '偿还欠账',
                lineKey: 'consumeRight',
                inlay: `s[${i}]=')' → need = ${need}`,
                caption: `读到 $s[${i}] = \\text{')'}$，偿还 $1$ 份右括号欠账，剩余 $\\text{need} = ${need}$。`,
                vars: [
                  { name: 'i', value: String(i), changed: true, tone: 'sky' },
                  { name: 'need', value: String(need), changed: true, tone: 'emerald' },
                  { name: 'ans', value: String(ans) },
                ],
              },
              { s, activeIdx: i, stack: openSt, poppedIdx: popped, activeSpan: popped !== null ? [popped, i] : null },
              { legend: LEGEND_1541, badges: [{ label: 'need', value: String(need), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'pink' }] }
            )
          );
        }
      }
    }

    const total = ans + need;
    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ans(${ans}) + need(${need}) = ${total}`,
          caption: `扫描完成：途中即时插入 $${ans}$ 次，尾部补齐剩余欠账 $${need}$ 个 \`)\`，最少共需插入 $${total}$ 次。`,
          vars: [
            { name: 'ans', value: String(ans), tone: 'pink' },
            { name: 'need', value: String(need), tone: 'sky' },
            { name: 'total', value: String(total), changed: true, tone: 'emerald' },
          ],
          returnValue: String(total),
        },
        { s, activeIdx: s.length, stack: openSt, isReturn: true },
        { legend: LEGEND_1541, badges: [{ label: '最少插入', value: String(total), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #1614 括号的最大嵌套深度 (stack)
 * ========================================================================== */

const CODE_SPECS_1614: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 7, 10, 14],
    lineMap: { entry: 1, init: 2, onOpen: 6, onClose: 10, skip: 4, return: 14 },
    code: `func maxDepth(s string) int {
    ans, depth := 0, 0
    for _, c := range s {
        if c == '(' {
            depth++
            if depth > ans { ans = depth }
        } else if c == ')' {
            depth--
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
    lineMap: { entry: 2, init: 3, onOpen: 7, onClose: 9, skip: 4, return: 10 },
    code: `class Solution:
    def maxDepth(self, s: str) -> int:
        ans = depth = 0
        for c in s:
            if c == '(':
                depth += 1
                ans = max(ans, depth)
            elif c == ')':
                depth -= 1
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 8, 10, 13],
    lineMap: { entry: 3, init: 4, onOpen: 8, onClose: 10, skip: 5, return: 13 },
    code: `class Solution {
public:
    int maxDepth(const string& s) {
        int ans = 0, depth = 0;
        for (char c : s) {
            if (c == '(') {
                ++depth;
                ans = max(ans, depth);
            } else if (c == ')') {
                --depth;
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
    lineMap: { entry: 2, init: 3, onOpen: 7, onClose: 9, skip: 4, return: 12 },
    code: `class Solution {
    public int maxDepth(String s) {
        int ans = 0, depth = 0;
        for (char c : s.toCharArray()) {
            if (c == '(') {
                ++depth;
                ans = Math.max(ans, depth);
            } else if (c == ')') {
                --depth;
            }
        }
        return ans;
    }
}`,
  },
];

// Align Go lines for #1614
CODE_SPECS_1614[0].breakpoints = [4, 6, 8, 11];
CODE_SPECS_1614[0].lineMap = { entry: 1, init: 2, onOpen: 6, onClose: 8, skip: 3, return: 11 };

const LEGEND_1614: V2TraceFrame['legend'] = [
  { label: '当前未闭合括号栈', tone: 'sky' },
  { label: '非括号字符跳过', tone: 'pink' },
  { label: '刷新最大深度峰值', tone: 'emerald' },
];

export const SPEC_1614: V2ProblemSpec = {
  id: 1614,
  archetype: '深度峰值单计数器',
  triggerCue: '看到「在保证合法的含运算符括号表达式中求最大嵌套深度」，优先想到**忽略非括号字符 + 单计数器取峰值**：遇 `(` 先加 $1$ 再刷新最大值，遇 `)` 减 $1$。',
  summary: '有效单括号串的嵌套深度等价于扫描时栈的最大高度，直接用 `depth` 计数并在 `(` 上升沿更新 `ans` 即可 $O(1)$ 空间求解。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '真的去解析算术表达式树或建显式栈为什么大材小用？',
      lead: '字符串里的数字与 `+ - * /` 完全不参与深度计算；即便只把 `(` 压栈、`)` 弹栈，因为栈里全是同一种字符，保存整个栈也多占了 $O(n)$ 空间。',
      bullets: [
        '表达式求值纯属题面干扰项，唯一有意义的信号只有 `(` 与 `)`。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '某位置的嵌套深度 = 左侧尚未闭合的 `(` 数量',
      lead: '令前缀深度 $f(i) = \\#\\text{"("} - \\#\\text{")"}$。由于输入保证有效，$f$ 是一条恒非负且回归 $0$ 的折线，其最高峰值必然出现在某个 `(` 刚被读入的上升沿瞬间。',
      bullets: [
        '遇 `)` 只会让深度下降，遇数字/运算符深度不变，因此只在 `(` 处刷新最大值即可。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '两变量线性扫描：先加深，再刷新峰值',
      lead: '维护当前深度 `depth` 与历史峰值 `ans`：遇 `(` 执行 `depth++` 并 `ans = max(ans, depth)`；遇 `)` 执行 `depth--`；其余字符跳过。',
      formula: '\\text{MaxDepth}(s) = \\max_{0 \\le i < n} \\bigl(\\#\\text{"("}_{0..i} - \\#\\text{")"}_{0..i}\\bigr)',
      formulaCaption: '单种有效括号下，栈高与平衡度计数器完全等价。',
      bullets: [
        '时间复杂度 $O(n)$，额外空间严格 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '先更新 `ans` 再 `depth++`',
      detail: '峰值出现在新 `(` 进入之后，写反会让最终结果少 $1$。',
    },
    {
      label: '把并列括号误算成累加深度',
      detail: '`"()()()"` 是三座高度为 $1$ 的并列山峰，最大嵌套深度为 $1$ 而非 $3$。',
    },
    {
      label: '误处理无括号表达式',
      detail: '如 `"1+2"` 不含任何括号，循环不触发加深分支，正确返回 $0$。',
    },
  ],
  statement: {
    description: [
      '给定有效括号字符串 $s$（可能包含数字与四则运算符），返回 $s$ 的最大括号嵌套深度。',
    ],
    examples: [
      { input: 's = "(1+(2*3)+((8)/4))+1"', output: '3', explanation: '数字 `8` 位于 $3$ 层嵌套括号之内。' },
      { input: 's = "(1)+((2))+(((3)))"', output: '3' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 100$', '$s$ 为有效括号字符串，含数字、运算符与 `(`、`)`'],
  },
  engine: 'stack',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-48', placeholder: '(1+(2*3)+((8)/4))+1', maxLength: 20 },
  ],
  presets: [
    { id: 'ex1', label: '"(1+(2*3)+((8)/4))+1"', inputs: { s: '(1+(2*3)+((8)/4))+1' }, expectedReturn: '3' },
    { id: 'ex2', label: '"(1)+((2))+(((3)))"', inputs: { s: '(1)+((2))+(((3)))' }, expectedReturn: '3' },
    { id: 'edge', label: '"1+2"', inputs: { s: '1+2' }, expectedReturn: '0' },
  ],
  invalidMessage: '请输入 1~20 个字符的有效括号表达式。',
  codeSpecs: CODE_SPECS_1614,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 1 || s.length > 20 || !/^[0-9+\-*/()]+$/.test(s)) {
      return invalidFrame('请输入 $1 \\sim 20$ 个仅含数字、`+-*/` 与有效括号的表达式。');
    }
    let chk = 0;
    for (const c of s) {
      if (c === '(') chk++;
      else if (c === ')') {
        chk--;
        if (chk < 0) return invalidFrame('输入的括号序列不合法，请确保括号成对平衡。');
      }
    }
    if (chk !== 0) return invalidFrame('输入的括号序列未完全闭合，请检查括号配对。');

    const frames: V2TraceFrame[] = [];
    const st: number[] = [];
    let depth = 0;
    let ans = 0;
    let peakSpan: [number, number] | null = null;

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入有效括号表达式 "${s}"，扫描括号上升沿统计最大嵌套深度。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true, tone: 'sky' }],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_1614, badges: [{ label: 'depth', value: '0', tone: 'sky' }, { label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    frames.push(
      stackFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'ans = 0, depth = 0',
          caption: '初始化当前深度 `depth = 0` 与历史峰值 `ans = 0`。',
          vars: [
            { name: 'depth', value: '0', changed: true },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_1614, badges: [{ label: 'depth', value: '0', tone: 'sky' }, { label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '(') {
        depth++;
        st.push(i);
        const improved = depth > ans;
        if (improved) {
          ans = depth;
          peakSpan = [st[0], i];
        }
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: improved ? '刷新峰值' : '加深一层',
              lineKey: 'onOpen',
              inlay: `s[${i}]='(' → depth=${depth}${improved ? ' (新峰值!)' : ''}`,
              caption: improved
                ? `遇 $s[${i}] = \\text{'('}$，深度增至 $${depth}$，刷新最大嵌套深度 $\\text{ans} = ${ans}$！`
                : `遇 $s[${i}] = \\text{'('}$，深度增至 $${depth} \\le ${ans}$，保持原峰值。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'depth', value: String(depth), changed: true, tone: 'sky' },
                { name: 'ans', value: String(ans), changed: improved, tone: 'emerald' },
              ],
            },
            { s, activeIdx: i, stack: st, activeSpan: improved ? [st[0], i] : null },
            { legend: LEGEND_1614, badges: [{ label: 'depth', value: String(depth), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      } else if (c === ')') {
        depth--;
        const popped = st.pop()!;
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: '退出一层',
              lineKey: 'onClose',
              inlay: `s[${i}]=')' → depth=${depth}`,
              caption: `遇 $s[${i}] = \\text{')'}$，闭合位置 $${popped}$ 的左括号，深度降至 $${depth}$。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'depth', value: String(depth), changed: true, tone: 'sky' },
                { name: 'ans', value: String(ans) },
              ],
            },
            { s, activeIdx: i, stack: st, poppedIdx: popped },
            { legend: LEGEND_1614, badges: [{ label: 'depth', value: String(depth), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      } else if (s.length <= 8) {
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: '忽略非括号',
              lineKey: 'skip',
              inlay: `s[${i}]='${c}' 非括号跳过`,
              caption: `字符 $s[${i}] = \\text{'${c}'}$ 不是括号，不改变嵌套深度（当前 $\\text{depth} = ${depth}$）。`,
              vars: [
                { name: 'i', value: String(i), changed: true },
                { name: 'depth', value: String(depth) },
                { name: 'ans', value: String(ans) },
              ],
            },
            { s, activeIdx: i, stack: st },
            { legend: LEGEND_1614, badges: [{ label: 'depth', value: String(depth), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      }
    }

    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `扫描完成，括号最大嵌套深度为 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        { s, activeIdx: s.length, stack: [], activeSpan: peakSpan, isReturn: true },
        { legend: LEGEND_1614, badges: [{ label: '最大深度', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #3561 移除相邻字符 (stack)
 * ========================================================================== */

const CODE_SPECS_3561: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 9, 13, 16],
    lineMap: { entry: 1, init: 2, popAdj: 10, push: 14, return: 16 },
    code: `func resultingString(s string) string {
    st := make([]byte, 0, len(s))
    for i := 0; i < len(s); i++ {
        c := s[i]
        if n := len(st); n > 0 {
            d := int(st[n-1]) - int(c)
            if d < 0 { d = -d }
            if d == 1 || d == 25 {
                st = st[:n-1]
                continue
            }
        }
        st = append(st, c)
    }
    return string(st)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 6, 8, 9],
    lineMap: { entry: 2, init: 3, popAdj: 6, push: 8, return: 9 },
    code: `class Solution:
    def resultingString(self, s: str) -> str:
        st = []
        for c in s:
            if st and abs(ord(st[-1]) - ord(c)) in (1, 25):
                st.pop()
            else:
                st.append(c)
        return ''.join(st)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 9, 13, 15],
    lineMap: { entry: 3, init: 4, popAdj: 9, push: 13, return: 15 },
    code: `class Solution {
public:
    string resultingString(const string& s) {
        string st;
        for (char c : s) {
            if (!st.empty()) {
                int d = abs(st.back() - c);
                if (d == 1 || d == 25) {
                    st.pop_back();
                    continue;
                }
            }
            st.push_back(c);
        }
        return st;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 9, 13, 15],
    lineMap: { entry: 2, init: 3, popAdj: 9, push: 13, return: 15 },
    code: `class Solution {
    public String resultingString(String s) {
        StringBuilder st = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            int top = st.length() - 1;
            if (top >= 0) {
                int d = Math.abs(st.charAt(top) - c);
                if (d == 1 || d == 25) {
                    st.deleteCharAt(top);
                    continue;
                }
            }
            st.append(c);
        }
        return st.toString();
    }
}`,
  },
];

// Exact line alignments for #3561
CODE_SPECS_3561[0].breakpoints = [4, 9, 13, 15];
CODE_SPECS_3561[0].lineMap = { entry: 1, init: 2, popAdj: 9, push: 13, return: 15 };
CODE_SPECS_3561[3].breakpoints = [5, 10, 14, 16];
CODE_SPECS_3561[3].lineMap = { entry: 2, init: 3, popAdj: 10, push: 14, return: 16 };

const LEGEND_3561: V2TraceFrame['legend'] = [
  { label: '栈内幸存字符', tone: 'sky' },
  { label: '相邻对消去', tone: 'emerald' },
  { label: '循环相邻 (a↔z)', tone: 'pink' },
];

export const SPEC_3561: V2ProblemSpec = {
  id: 3561,
  archetype: '循环字母表相邻消去栈',
  triggerCue: '看到「反复删除最左边一对循环字母表连续的相邻字符（含 `a` 与 `z`）」，优先想到**单调前沿幸存栈**：栈顶与当前字符 ASCII 差为 $1$ 或 $25$ 即弹出对消。',
  summary: '从左到右扫描并维护无相邻可删对的幸存字符栈：若当前字符与栈顶满足 $|a - b| \\in \\{1, 25\\}$ 则立即弹栈对消，否则入栈。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每轮找最左相邻对再切片搬移为什么超时？',
      lead: '对于 $n \\le 10^5$ 的 `"abab...ab"`，每轮在头部删掉一对后整串左移，需执行 $n/2$ 轮，时间退化为 $O(n^2)$。',
      bullets: [
        '注意删除顺序不可乱：`"abc"` 先删 `ab` 得 `"c"`，先删 `bc` 得 `"a"`，算法必须严格等价于「最左优先」。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '幸存前缀中永无相邻可删对，最左可删对必在栈顶前沿诞生',
      lead: '从左往右维护不含可删对的幸存栈。新字符 `c` 到达时，若它与栈顶相邻，这对恰好就是整个剩余串中**最靠左**的可删对，立即弹出对消后幸存栈不变量依然成立。',
      bullets: [
        '循环字母表里 `a` 与 `z` 相邻，其 ASCII 绝对差恰好为 $25$，与普通相邻差 $1$ 合并为 $|\\text{ord}(x) - \\text{ord}(y)| \\in \\{1, 25\\}$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '栈前沿一次扫描：$O(n)$ 精准复现最左优先重写',
      lead: '遍历每个字符 `c`：若栈非空且 `abs(top - c)` 为 $1$ 或 $25$ 则弹栈；否则压入 `c`。遍历结束栈底到栈顶即为最终串。',
      formula: '\\text{Adjacent}(x, y) \\iff |\\text{ord}(x) - \\text{ord}(y)| \\in \\{1,\\, 25\\}',
      formulaCaption: '每个字符至多入栈一次、出栈一次，总时间 $O(n)$。',
      bullets: [
        'Java 用 `StringBuilder`、C++ 用 `string`、Go 用 `[]byte` 直接充当栈，返回零额外拷贝。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '漏判循环边界 `a` 与 `z`',
      detail: '只写 `abs(d) == 1` 会把 `"zadb"` 原样输出，必须同时判断 `d == 25`。',
    },
    {
      label: '忘记取绝对值处理逆序相邻',
      detail: '`"dc"` 或 `"ba"` 同样算字母表连续，差值必须取绝对值。',
    },
    {
      label: '空栈时未判空直接取栈顶',
      detail: '首字符或全部消空后的下一个字符面对空栈，必须先校验 `len(st) > 0`。',
    },
  ],
  statement: {
    description: [
      '给你一个由小写英文字母组成的字符串 $s$。反复移除其中**最左边**的一对在循环字母表中连续的相邻字符（含 `a` 与 `z`），并将剩余字符左移填补空隙。',
      '当无法再执行操作时，返回最终的字符串。',
    ],
    examples: [
      { input: 's = "abc"', output: '"c"', explanation: '最左可删对是 `"ab"`，移除后剩 `"c"`。' },
      { input: 's = "adcb"', output: '""', explanation: '先删 `"dc"` 剩 `"ab"`，再删 `"ab"` 剩 `""`。' },
      { input: 's = "zadb"', output: '"db"', explanation: '`z` 与 `a` 循环相邻，删去 `"za"` 后剩 `"db"`。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 10^5$', '$s$ 仅由小写英文字母组成'],
  },
  engine: 'stack',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: 'zadb', maxLength: 14 },
  ],
  presets: [
    { id: 'ex1', label: '"abc"', inputs: { s: 'abc' }, expectedReturn: '"c"' },
    { id: 'ex2', label: '"adcb"', inputs: { s: 'adcb' }, expectedReturn: '""' },
    { id: 'ex3', label: '"zadb"', inputs: { s: 'zadb' }, expectedReturn: '"db"' },
  ],
  invalidMessage: '请输入 1~14 个小写英文字母。',
  codeSpecs: CODE_SPECS_3561,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 1 || s.length > 14 || !/^[a-z]+$/.test(s)) {
      return invalidFrame('请输入 $1 \\sim 14$ 个小写英文字母。');
    }
    const frames: V2TraceFrame[] = [];
    const st: number[] = [];
    const curStr = () => st.map((idx) => s[idx]).join('');

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入字符串 "${s}"，用栈维护无相邻可删对的幸存字符前沿（含 \`a\`↔\`z\` 循环相邻）。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true, tone: 'sky' }],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_3561, badges: [{ label: '幸存串', value: '""', tone: 'sky' }] }
      )
    );

    frames.push(
      stackFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'st = []',
          caption: '初始化空栈 `st`，准备从左到右扫描并即时对消相邻字符。',
          vars: [{ name: 'st', value: '""', changed: true }],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_3561, badges: [{ label: '幸存串', value: '""', tone: 'sky' }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (st.length > 0) {
        const topIdx = st[st.length - 1];
        const d = Math.abs(s.charCodeAt(topIdx) - s.charCodeAt(i));
        if (d === 1 || d === 25) {
          st.pop();
          const isWrap = d === 25;
          frames.push(
            stackFrame(
              {
                stage: 'ITER',
                stageLabel: isWrap ? '循环对消' : '相邻对消',
                lineKey: 'popAdj',
                inlay: `|'${s[topIdx]}' - '${c}'| = ${d} → pop '${s[topIdx]}'`,
                caption: `当前字符 $s[${i}] = \\text{'${c}'}$ 与栈顶 $s[${topIdx}] = \\text{'${s[topIdx]}'}$ 字母表差为 $${d}$${
                  isWrap ? '（循环相邻！）' : ''
                }，立即弹栈对消！`,
                vars: [
                  { name: 'i', value: String(i), changed: true, tone: 'sky' },
                  { name: 'diff', value: String(d), changed: true, tone: isWrap ? 'pink' : 'emerald' },
                  { name: 'st', value: `"${curStr()}"`, changed: true, tone: 'emerald' },
                ],
              },
              { s, activeIdx: i, stack: st, poppedIdx: topIdx, activeSpan: [topIdx, i] },
              { legend: LEGEND_3561, badges: [{ label: '幸存串', value: `"${curStr()}"`, tone: 'emerald' }] }
            )
          );
          continue;
        }
      }
      st.push(i);
      frames.push(
        stackFrame(
          {
            stage: 'ITER',
            stageLabel: '字符入栈',
            lineKey: 'push',
            inlay: `push '${c}' → st="${curStr()}"`,
            caption: `当前字符 $s[${i}] = \\text{'${c}'}$ 与栈顶不相邻，压入幸存栈。`,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: 'sky' },
              { name: 'c', value: `'${c}'`, tone: 'sky' },
              { name: 'st', value: `"${curStr()}"`, changed: true, tone: 'sky' },
            ],
          },
          { s, activeIdx: i, stack: st },
          { legend: LEGEND_3561, badges: [{ label: '幸存串', value: `"${curStr()}"`, tone: 'sky' }] }
        )
      );
    }

    const ans = curStr();
    const retVal = JSON.stringify(ans);
    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${retVal}`,
          caption: `扫描完成，无法继续对消，返回最终幸存字符串 \`${retVal}\`。`,
          vars: [{ name: 'st', value: retVal, changed: true, tone: 'emerald' }],
          returnValue: retVal,
        },
        {
          s: ans.length > 0 ? ans : s,
          activeIdx: ans.length > 0 ? ans.length : s.length,
          stack: st,
          activeSpan: ans.length > 0 ? [0, ans.length - 1] : null,
          isReturn: true,
        },
        { legend: LEGEND_3561, badges: [{ label: '最终串', value: retVal, tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #3420 统计 K 次操作以内得到非递减子数组的数目 (monotonic-stack)
 * ========================================================================== */

const CODE_SPECS_3420: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 11, 18, 25],
    lineMap: { entry: 1, init: 3, mergeBlock: 11, pushHead: 15, shrinkRight: 18, addCount: 23, return: 25 },
    code: `func countNonDecreasingSubarrays(nums []int, k int) int64 {
    n := len(nums)
    var ans, cost int64
    dq := make([]int, 0, n)
    j := n - 1
    for i := n - 1; i >= 0; i-- {
        num := nums[i]
        for len(dq) > 0 && nums[dq[len(dq)-1]] < num {
            l := dq[len(dq)-1]; dq = dq[:len(dq)-1]
            r := j + 1; if len(dq) > 0 { r = dq[len(dq)-1] }
            cost += int64(r-l) * int64(num-nums[l])
        }
        dq = append(dq, i)
        for cost > int64(k) {
            cost -= int64(nums[dq[0]] - nums[j])
            if dq[0] == j { dq = dq[1:] }
            j--
        }
        ans += int64(j - i + 1)
    }
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [6, 11, 15, 20],
    lineMap: { entry: 2, init: 3, mergeBlock: 11, pushHead: 12, shrinkRight: 15, addCount: 19, return: 20 },
    code: `class Solution:
    def countNonDecreasingSubarrays(self, nums: list[int], k: int) -> int:
        n = len(nums)
        ans = cost = 0
        dq = deque()
        j = n - 1
        for i in range(n - 1, -1, -1):
            num = nums[i]
            while dq and nums[dq[-1]] < num:
                l = dq.pop()
                r = dq[-1] if dq else j + 1
                cost += (r - l) * (num - nums[l])
            dq.append(i)
            while cost > k:
                cost -= nums[dq[0]] - nums[j]
                if dq[0] == j: dq.popleft()
                j -= 1
            ans += j - i + 1
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 13, 17, 23],
    lineMap: { entry: 3, init: 4, mergeBlock: 13, pushHead: 15, shrinkRight: 17, addCount: 21, return: 23 },
    code: `class Solution {
public:
    long long countNonDecreasingSubarrays(const vector<int>& nums, int k) {
        int n = nums.size(), j = n - 1;
        long long ans = 0, cost = 0;
        deque<int> dq;
        for (int i = n - 1; i >= 0; --i) {
            int num = nums[i];
            while (!dq.empty() && nums[dq.back()] < num) {
                int l = dq.back(); dq.pop_back();
                int r = dq.empty() ? j + 1 : dq.back();
                cost += 1LL * (r - l) * (num - nums[l]);
            }
            dq.push_back(i);
            while (cost > k) {
                cost -= nums[dq.front()] - nums[j];
                if (dq.front() == j) dq.pop_front();
                --j;
            }
            ans += j - i + 1;
        }
        return ans;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [6, 12, 16, 22],
    lineMap: { entry: 2, init: 3, mergeBlock: 12, pushHead: 14, shrinkRight: 16, addCount: 20, return: 22 },
    code: `class Solution {
    public long countNonDecreasingSubarrays(int[] nums, int k) {
        int n = nums.length, j = n - 1;
        long ans = 0, cost = 0;
        Deque<Integer> dq = new ArrayDeque<>();
        for (int i = n - 1; i >= 0; i--) {
            int num = nums[i];
            while (!dq.isEmpty() && nums[dq.peekLast()] < num) {
                int l = dq.pollLast();
                int r = dq.isEmpty() ? j + 1 : dq.peekLast();
                cost += (long) (r - l) * (num - nums[l]);
            }
            dq.addLast(i);
            while (cost > k) {
                cost -= nums[dq.peekFirst()] - nums[j];
                if (dq.peekFirst() == j) dq.pollFirst();
                j--;
            }
            ans += j - i + 1;
        }
        return ans;
    }
}`,
  },
];

// Exact line alignments for #3420
CODE_SPECS_3420[0].breakpoints = [6, 11, 15, 21];
CODE_SPECS_3420[0].lineMap = { entry: 1, init: 3, mergeBlock: 11, pushHead: 13, shrinkRight: 15, addCount: 19, return: 21 };
CODE_SPECS_3420[1].breakpoints = [7, 12, 15, 19];
CODE_SPECS_3420[1].lineMap = { entry: 2, init: 4, mergeBlock: 12, pushHead: 13, shrinkRight: 15, addCount: 18, return: 19 };
CODE_SPECS_3420[2].breakpoints = [7, 12, 16, 22];
CODE_SPECS_3420[2].lineMap = { entry: 3, init: 4, mergeBlock: 12, pushHead: 14, shrinkRight: 16, addCount: 20, return: 22 };
CODE_SPECS_3420[3].breakpoints = [6, 11, 15, 21];
CODE_SPECS_3420[3].lineMap = { entry: 2, init: 3, mergeBlock: 11, pushHead: 13, shrinkRight: 15, addCount: 19, return: 21 };

const LEGEND_3420: V2TraceFrame['legend'] = [
  { label: '单调块管辖区 [l, r)', tone: 'sky' },
  { label: '右端收缩/边界', tone: 'pink' },
  { label: '弹出合并块', tone: 'emerald' },
];

export const SPEC_3420: V2ProblemSpec = {
  id: 3420,
  archetype: '逆向双指针 + 单调队列块合并',
  triggerCue: '看到「每次操作把任意元素 $+1$，求至多 $k$ 次操作可变为非递减的子数组数目」，优先想到**前缀最大值抬升代价 + 逆向双指针 + 单调队列块合并**。',
  summary: '左端点 $i$ 从右往左推进并合并左侧较矮块抬升至 $\\text{nums}[i]$，代价超 $k$ 时从队首对应右端 $j$ 退款收缩，$O(n)$ 累加 $j - i + 1$。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举每个子数组逐格累加前缀最大值差值为什么超时？',
      lead: '操作只能 $+1$，子数组 $[l, r]$ 变非递减的最小代价是 $\\sum_{p=l}^{r}(\\max_{l\\le q\\le p} a_q - a_p)$。逐子数组计算需 $O(n^2)$，在 $n \\le 10^5$ 下必然超时。',
      bullets: [
        '若正向滑窗左缩，弹出左侧最大值会让身后一整段被压平的区域重新分裂，无法均摊 $O(1)$。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '逆向枚举左端点 $i$：左扩并块走队尾，右缩退款走队首',
      lead: '代价对区间扩张单调递增，因此 $i$ 从 $n-1$ 左移时，最远合法右端点 $j$ 单调左移。用单调队列记录窗口内前缀最大值分块的块头下标（队首最大在右，队尾最小在左）。',
      bullets: [
        '新并入的 $a_i$ 只需在队尾弹出所有比它小的块 $l$ 并整体抬高 $(r - l)(a_i - a_l)$；右端收缩时位置 $j$ 恒归队首块管辖，直接退款 $a_{\\text{front}} - a_j$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '双端各司其职，$O(n)$ 精准统计所有合法子数组',
      lead: '左端点 $i$ 每一步完成「队尾合块 + 队首守预算 $cost \\le k$」后，以 $i$ 为左端点的合法右端点恰为 $[i, j]$，累加 $j - i + 1$。',
      formula: '\\text{cost}(l, r) = \\sum_{p=l}^{r}\\Bigl(\\max_{l\\le q\\le p} a_q - a_p\\Bigr), \\qquad \\text{Ans} = \\sum_{i=0}^{n-1}\\bigl(j(i) - i + 1\\bigr)',
      formulaCaption: '每个下标至多入队、出队各一次，且 $j$ 只向左单向移动，总时间严格 $O(n)$。',
      bullets: [
        '代价可达 $10^{14}$、答案可达 $5 \\times 10^9$，计算与累加必须使用 $64$ 位整型。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '顺向滑窗导致块分裂退化',
      detail: '必须逆向让 $i$ 从 $n-1$ 到 $0$ 扫描，才能让左端合并在队尾、右端退款在队首均摊 $O(1)$。',
    },
    {
      label: '被弹出块的右边界 $r$ 取错',
      detail: '队尾弹出 $l$ 后，该块覆盖 $[l, r)$ 的右边界是弹出后的新队尾（若队列空则为 $j + 1$）。',
    },
    {
      label: '乘法与累加未升 $64$ 位整型',
      detail: '在 C++/Java/Go 中 `(r - l) * (num - nums[l])` 和 `cost`/`ans` 均需 64 位整数防溢出。',
    },
  ],
  statement: {
    description: [
      '给你一个长度为 $n$ 的数组 `nums` 和一个整数 $k$。每次操作可以将子数组内任意元素加 $1$，每个子数组独立计算。',
      '返回至多 $k$ 次操作以内可以变为非递减的子数组数目。',
    ],
    examples: [
      { input: 'nums = [6, 3, 1, 2, 4, 4], k = 7', output: '17', explanation: '全部 $21$ 个子数组中仅 $4$ 个以 $6$ 开头的长子数组代价超过 $7$。' },
      { input: 'nums = [6, 3, 1, 3, 6], k = 4', output: '12' },
    ],
    constraints: ['$1 \\le \\text{nums.length} \\le 10^5$', '$1 \\le \\text{nums}[i], k \\le 10^9$'],
  },
  engine: 'monotonic-stack',
  inputFields: [
    { key: 'nums', label: 'nums =', widthClass: 'w-44', placeholder: '6, 3, 1, 2, 4, 4', maxLength: 40 },
    { key: 'k', label: 'k =', widthClass: 'w-16', placeholder: '7', maxLength: 5 },
  ],
  presets: [
    { id: 'ex1', label: '[6,3,1,2,4,4], k=7', inputs: { nums: '6, 3, 1, 2, 4, 4', k: '7' }, expectedReturn: '17' },
    { id: 'ex2', label: '[6,3,1,3,6], k=4', inputs: { nums: '6, 3, 1, 3, 6', k: '4' }, expectedReturn: '12' },
    { id: 'edge', label: '[5,4,3,2], k=1', inputs: { nums: '5, 4, 3, 2', k: '1' }, expectedReturn: '7' },
  ],
  invalidMessage: '请输入 1~8 个正整数（1~999）与非负预算 k（0~9999）。',
  codeSpecs: CODE_SPECS_3420,
  generateTrace(inputs) {
    const nums = parseIntList(inputs.nums ?? '', 1, 8, 1, 999);
    const k = parseIntScalar(inputs.k ?? '', 0, 9999);
    if (!nums || k === null) {
      return invalidFrame('请输入 $1 \\sim 8$ 个正整数及预算 $k \\in [0, 9999]$。');
    }
    const n = nums.length;
    const frames: V2TraceFrame[] = [];
    const dq: number[] = [];
    let j = n - 1;
    let cost = 0;
    let ans = 0;

    const makeFrame = (
      debug: V2TraceFrame['debug'],
      vis: {
        pass: 'init' | 'max' | 'min' | 'return';
        scanIndex: number;
        poppedIdx?: number | null;
        leftBound?: number | null;
        rightBound?: number | null;
        spanCount?: number | null;
        delta?: number | null;
      }
    ): V2TraceFrame => ({
      debug,
      visual: {
        engine: 'monotonic-stack',
        props: {
          nums,
          pass: vis.pass,
          scanIndex: vis.scanIndex,
          stack: [...dq],
          poppedIdx: vis.poppedIdx ?? null,
          leftBound: vis.leftBound ?? null,
          rightBound: vis.rightBound ?? null,
          spanCount: vis.spanCount ?? null,
          delta: vis.delta ?? null,
        },
      },
      legend: LEGEND_3420,
      badges: [
        { label: '窗口右端 j', value: String(j), tone: 'sky' },
        { label: 'cost / k', value: `${cost} / ${k}`, tone: cost > k ? 'pink' : 'sky' },
        { label: 'ans', value: String(ans), tone: 'emerald' },
      ],
    });

    frames.push(
      makeFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `nums = [${nums.join(', ')}], k = ${k}`,
          caption: `传入数组 $[${nums.join(', ')}]$ 与预算 $k = ${k}$，逆向维护单调块队列统计合法非递减子数组数目。`,
          vars: [
            { name: 'n', value: String(n) },
            { name: 'k', value: String(k), changed: true, tone: 'sky' },
          ],
        },
        { pass: 'init', scanIndex: -1 }
      )
    );

    frames.push(
      makeFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: `j = ${j}, cost = 0, ans = 0, dq = []`,
          caption: `初始化右端点 $j = ${j}$、当前代价 $\\text{cost} = 0$ 与空单调队列 \`dq\`，左端点 $i$ 将从右往左扫描。`,
          vars: [
            { name: 'j', value: String(j), changed: true },
            { name: 'cost', value: '0', changed: true },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        { pass: 'init', scanIndex: n - 1 }
      )
    );

    for (let i = n - 1; i >= 0; i--) {
      const num = nums[i];
      while (dq.length > 0 && nums[dq[dq.length - 1]] < num) {
        const l = dq.pop()!;
        const r = dq.length > 0 ? dq[dq.length - 1] : j + 1;
        const len = r - l;
        const delta = len * (num - nums[l]);
        cost += delta;
        frames.push(
          makeFrame(
            {
              stage: 'ITER',
              stageLabel: '队尾合块抬升',
              lineKey: 'mergeBlock',
              inlay: `块 [${l},${r - 1}] 抬高 (${num}-${nums[l]})×${len} = +${delta}`,
              caption: `并入 $\\text{nums}[${i}] = ${num}$：弹出较矮块头 $l = ${l}$（值 $${nums[l]}$，管辖 $[${l}, ${r})$ 长 $${len}$），整块抬升至 $${num}$，代价增加 $${delta}$ 达 $\\text{cost} = ${cost}$。`,
              vars: [
                { name: 'i', value: String(i), tone: 'sky' },
                { name: 'l..r', value: `[${l}, ${r})`, changed: true, tone: 'emerald' },
                { name: 'delta', value: `+${delta}`, changed: true, tone: 'pink' },
                { name: 'cost', value: String(cost), changed: true, tone: cost > k ? 'pink' : 'sky' },
              ],
            },
            {
              pass: 'max',
              scanIndex: i,
              poppedIdx: l,
              leftBound: l - 1,
              rightBound: r,
              spanCount: len,
              delta,
            }
          )
        );
      }

      dq.push(i);
      frames.push(
        makeFrame(
          {
            stage: 'ITER',
            stageLabel: '新块头入队',
            lineKey: 'pushHead',
            inlay: `dq.push(${i}) → nums[${i}]=${num}`,
            caption: `将新左端点 $i = ${i}$（值 $${num}$）压入单调队列尾部，作为左侧新块头。`,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: 'sky' },
              { name: 'dq', value: `[${dq.join(', ')}]`, changed: true, tone: 'sky' },
              { name: 'cost', value: String(cost) },
            ],
          },
          { pass: 'max', scanIndex: i }
        )
      );

      while (cost > k) {
        const frontHead = dq[0];
        const refund = nums[frontHead] - nums[j];
        cost -= refund;
        const poppedFront = frontHead === j;
        if (poppedFront) dq.shift();
        const oldJ = j;
        j--;
        frames.push(
          makeFrame(
            {
              stage: 'ITER',
              stageLabel: '超预算右缩',
              lineKey: 'shrinkRight',
              inlay: `cost>${k} → 移出 j=${oldJ} 退款 ${refund}, cost=${cost}`,
              caption: `代价超预算 $k = ${k}$：右端 $j = ${oldJ}$ 归队首块头 $${frontHead}$ 管辖，移出退款 $${nums[frontHead]} - ${nums[oldJ]} = ${refund}$${
                poppedFront ? ' 并弹出耗尽队首' : ''
              }，$j$ 左移至 $${j}$。`,
              vars: [
                { name: 'j', value: String(j), changed: true, tone: 'pink' },
                { name: 'refund', value: `-${refund}`, changed: true, tone: 'emerald' },
                { name: 'cost', value: String(cost), changed: true, tone: cost > k ? 'pink' : 'emerald' },
              ],
            },
            { pass: 'min', scanIndex: oldJ }
          )
        );
      }

      const add = j - i + 1;
      ans += add;
      frames.push(
        makeFrame(
          {
            stage: 'ITER',
            stageLabel: `累加 i=${i}`,
            lineKey: 'addCount',
            inlay: `合法窗口 [${i}, ${j}] → ans += ${add} (${ans})`,
            caption: `以 $i = ${i}$ 为左端点的最远合法右端点为 $j = ${j}$（$\\text{cost} = ${cost} \\le ${k}$），贡献 $${add}$ 个子数组，累计 $\\text{ans} = ${ans}$。`,
            vars: [
              { name: 'i..j', value: `[${i}, ${j}]`, changed: true, tone: 'emerald' },
              { name: '+count', value: `+${add}`, changed: true, tone: 'emerald' },
              { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
            ],
          },
          { pass: 'max', scanIndex: i }
        )
      );
    }

    frames.push(
      makeFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `逆向单调队列扫描结束，共有 $${ans}$ 个子数组可在至多 $${k}$ 次操作内变为非递减。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        { pass: 'return', scanIndex: 0 }
      )
    );

    return frames;
  },
};

export const STACK_PARENS_B_SPECS: V2ProblemSpec[] = [
  SPEC_1021,
  SPEC_1111,
  SPEC_1541,
  SPEC_1614,
  SPEC_3561,
  SPEC_3420,
];
