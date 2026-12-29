import type { LanguageSourceSpec } from '../../../../components/debugger/types';
import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import { invalidFrame, isValidBalancedParens, parseIntScalar, stackFrame } from './helpers.ts';

/* ============================================================================
 * #20 有效的括号 (stack)
 * ========================================================================== */

const CODE_SPECS_20: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [2, 8, 12, 17],
    lineMap: { entry: 1, oddFail: 3, init: 5, push: 15, checkMismatch: 10, pop: 13, return: 18 },
    code: `func isValid(s string) bool {
    if len(s)%2 == 1 {
        return false
    }
    pairs := map[byte]byte{')': '(', ']': '[', '}': '{'}
    stack := []byte{}
    for i := 0; i < len(s); i++ {
        c := s[i]
        if open, ok := pairs[c]; ok {
            if len(stack) == 0 || stack[len(stack)-1] != open {
                return false
            }
            stack = stack[:len(stack)-1]
        } else {
            stack = append(stack, c)
        }
    }
    return len(stack) == 0
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [3, 8, 11, 13],
    lineMap: { entry: 2, oddFail: 4, init: 5, push: 12, checkMismatch: 9, pop: 10, return: 13 },
    code: `class Solution:
    def isValid(self, s: str) -> bool:
        if len(s) % 2 == 1:
            return False
        pairs = {')': '(', ']': '[', '}': '{'}
        stack = []
        for c in s:
            if c in pairs:
                if not stack or stack[-1] != pairs[c]:
                    return False
                stack.pop()
            else:
                stack.append(c)
        return not stack`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [4, 9, 13, 18],
    lineMap: { entry: 3, oddFail: 4, init: 5, push: 15, checkMismatch: 10, pop: 13, return: 18 },
    code: `class Solution {
public:
    bool isValid(const string& s) {
        if (s.size() % 2 == 1) return false;
        unordered_map<char, char> pairs{{')', '('}, {']', '['}, {'}', '{'}};
        vector<char> st;
        for (char c : s) {
            if (pairs.count(c)) {
                if (st.empty() || st.back() != pairs[c]) {
                    return false;
                }
                st.pop_back();
            } else {
                st.push_back(c);
            }
        }
        return st.empty();
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [3, 8, 12, 17],
    lineMap: { entry: 2, oddFail: 3, init: 4, push: 14, checkMismatch: 9, pop: 12, return: 17 },
    code: `class Solution {
    public boolean isValid(String s) {
        if (s.length() % 2 == 1) return false;
        Map<Character, Character> pairs = Map.of(')', '(', ']', '[', '}', '{');
        Deque<Character> st = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (pairs.containsKey(c)) {
                if (st.isEmpty() || st.peek() != pairs.get(c)) {
                    return false;
                }
                st.pop();
            } else {
                st.push(c);
            }
        }
        return st.isEmpty();
    }
}`,
  },
];

// Exact line alignments for #20
CODE_SPECS_20[1].lineMap = { entry: 2, oddFail: 4, init: 5, checkMismatch: 10, pop: 11, push: 13, return: 14 };
CODE_SPECS_20[2].lineMap = { entry: 3, oddFail: 4, init: 5, checkMismatch: 10, pop: 12, push: 14, return: 17 };
CODE_SPECS_20[3].lineMap = { entry: 2, oddFail: 3, init: 4, checkMismatch: 9, pop: 11, push: 13, return: 16 };

const LEGEND_20: V2TraceFrame['legend'] = [
  { label: '待闭合左括号', tone: 'sky' },
  { label: '冲突/越界位置', tone: 'pink' },
  { label: '成功配对', tone: 'emerald' },
];

export const SPEC_20: V2ProblemSpec = {
  id: 20,
  archetype: '多类型括号栈匹配',
  triggerCue: '看到「含 `()[]{}` 三种括号的字符串判定配对与嵌套顺序」，优先想到**显式栈（后进先出）**：右括号必须立刻闭合栈顶最近的未闭合左括号。',
  summary: '左括号入栈等待配对，右括号核对栈顶是否为同类左括号并弹栈；全程无冲突且结尾栈空则合法。',
  timeTex: 'O(n)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '反复替换消去 `"()"` / `"[]"` / `"{}"` 为什么太慢？',
      lead: '字符串长度可达 $n \\le 10^4$，纯嵌套串如 `"((...))"` 每轮只能消去最内层一对，重建整串需要 $O(n^2)$ 时间。',
      bullets: [
        '单靠计数也行不通：`"([)]"` 中圆括号与方括号各自计数平衡，却因交叉嵌套而非法。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '正确顺序的本质是「最近未闭合的左括号最先闭合」',
      lead: '每当读到一个右括号时，它唯一合法的配对对象就是左侧**最近尚未闭合**的左括号。这种后进先出（LIFO）语义恰好由栈刻画。',
      bullets: [
        '另外，合法括号串长度必为偶数，奇数长度可在入口 $O(1)$ 剪枝返回 `false`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '右括号查表核对栈顶，一遍扫描完成判定',
      lead: '建立映射 $\\text{pairs} = \\{\\text{")"}:\\text{"("},\\, \\text{"]"}:\\text{"["},\\, \\text{"}"}:\\text{"{"}\\}$。遍历字符：左括号入栈；右括号先判空再比对栈顶，匹配则弹出，否则立即返回 `false`；扫描结束返回栈是否为空。',
      formula: '\\text{Valid}(s) \\iff \\forall\\text{ 右括号 } c,\\; \\text{stack.top}() = \\text{pairs}[c] \\;\\land\\; \\text{stack}_{\\text{end}} = \\varnothing',
      formulaCaption: '每个字符至多入栈一次、出栈一次，时间与空间复杂度均为 $O(n)$。',
      bullets: [
        '判空与类型比对缺一不可，遍历结束后也必须检查是否残留未闭合左括号。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '空栈直接弹栈崩溃',
      detail: '遇到 `"]"` 或 `")("` 时栈为空，必须先检查 `len(stack) == 0` 再读取栈顶。',
    },
    {
      label: '漏检扫描结束栈非空',
      detail: '输入 `"(("` 全程不触发右括号分支，若循环后直接返回 `true` 会误判，必须返回 `len(stack) == 0`。',
    },
    {
      label: '映射方向写反',
      detail: '哈希表以右括号为键、左括号为值，可在遇到右括号时一步判断是否为右括号并核对栈顶。',
    },
  ],
  statement: {
    description: [
      '给定一个只包括 `\'(\'`、`\' )\'`、`\'{\'`、`\'}\'`、`\'[\'`、`\' ]\'` 的字符串 $s$，判断字符串是否有效。',
      '有效字符串需满足：左括号必须用相同类型的右括号闭合，且以正确的顺序闭合；每个右括号都有对应的同类型左括号。',
    ],
    examples: [
      { input: 's = "()"', output: 'true' },
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "([)]"', output: 'false', explanation: '右括号 `)` 到达时，最近未闭合的左括号是 `[` 而非 `(`，交叉嵌套非法。' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 10^4$', '$s$ 仅由括号 `()[]{}` 组成'],
  },
  engine: 'stack',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: '()[]{}', maxLength: 12 },
  ],
  presets: [
    { id: 'ex1', label: '"()"', inputs: { s: '()' }, expectedReturn: 'true' },
    { id: 'ex2', label: '"()[]{}"', inputs: { s: '()[]{}' }, expectedReturn: 'true' },
    { id: 'edge', label: '"([)]"', inputs: { s: '([)]' }, expectedReturn: 'false' },
  ],
  invalidMessage: '请输入 1~12 个仅含 ()[]{} 的括号字符。',
  codeSpecs: CODE_SPECS_20,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 1 || s.length > 12 || !/^[()[\]{}]+$/.test(s)) {
      return invalidFrame('请输入 $1 \\sim 12$ 个仅由 `()[]{}` 组成的括号串。');
    }
    const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
    const frames: V2TraceFrame[] = [];
    const st: number[] = [];
    const stackChars = () => `[${st.map((idx) => `'${s[idx]}'`).join(', ')}]`;

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}" (n = ${s.length})`,
          caption: `传入括号串 "${s}"（长度 $${s.length}$），准备使用显式栈检验括号类型与嵌套顺序。`,
          vars: [
            { name: 's', value: `"${s}"`, changed: true, tone: 'sky' },
            { name: 'len(s)', value: String(s.length) },
          ],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_20, badges: [{ label: '栈深', value: '0', tone: 'sky' }] }
      )
    );

    if (s.length % 2 === 1) {
      frames.push(
        stackFrame(
          {
            stage: 'RETURN',
            stageLabel: '奇偶剪枝',
            lineKey: 'oddFail',
            inlay: `len(s) = ${s.length} 为奇数 → return false`,
            caption: `字符串长度 $${s.length}$ 为奇数，不可能两两配对，直接剪枝返回 \`false\`。`,
            vars: [{ name: 'len(s) % 2', value: '1', changed: true, tone: 'pink' }],
            returnValue: 'false',
          },
          { s, activeIdx: 0, stack: [], boundaryIdx: s.length - 1, isReturn: true },
          { legend: LEGEND_20, badges: [{ label: '结果', value: 'false', tone: 'pink' }] }
        )
      );
      return frames;
    }

    frames.push(
      stackFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'stack = [], pairs = {")":"(", "]":"[", "}":"{"}',
          caption: '建立右括号到左括号的配对表 $\\text{pairs}$，初始化空栈准备逐字符扫描。',
          vars: [{ name: 'stack', value: '[]', changed: true, tone: 'sky' }],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_20, badges: [{ label: '栈深', value: '0', tone: 'sky' }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch in pairs) {
        const expected = pairs[ch];
        if (st.length === 0 || s[st[st.length - 1]] !== expected) {
          const reason =
            st.length === 0
              ? `栈已空，右括号 \`${ch}\` 找不到配对左括号`
              : `栈顶为 \`${s[st[st.length - 1]]}\` 而非 \`${expected}\`，与 \`${ch}\` 类型冲突`;
          frames.push(
            stackFrame(
              {
                stage: 'RETURN',
                stageLabel: '匹配失败',
                lineKey: 'checkMismatch',
                inlay: `s[${i}]='${ch}' 冲突 → return false`,
                caption: `扫描到 $s[${i}] = \\text{'${ch}'}$：${reason}，立即返回 \`false\`。`,
                vars: [
                  { name: 'i', value: String(i), changed: true, tone: 'pink' },
                  { name: 'c', value: `'${ch}'`, tone: 'pink' },
                  { name: 'stack', value: stackChars(), tone: 'pink' },
                ],
                returnValue: 'false',
              },
              { s, activeIdx: i, stack: st, boundaryIdx: i, isReturn: true },
              {
                legend: LEGEND_20,
                badges: [
                  { label: '栈深', value: String(st.length), tone: 'pink' },
                  { label: '结果', value: 'false', tone: 'pink' },
                ],
              }
            )
          );
          return frames;
        }
        const popped = st.pop()!;
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: `配对弹出`,
              lineKey: 'pop',
              inlay: `s[${popped}]='${s[popped]}' ↔ s[${i}]='${ch}'`,
              caption: `读到右括号 $s[${i}] = \\text{'${ch}'}$，与栈顶 $s[${popped}] = \\text{'${s[popped]}'}$ 完美配对并弹栈。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'c', value: `'${ch}'`, tone: 'emerald' },
                { name: 'stack', value: stackChars(), changed: true, tone: 'sky' },
              ],
            },
            { s, activeIdx: i, stack: st, activeSpan: [popped, i], poppedIdx: popped },
            { legend: LEGEND_20, badges: [{ label: '栈深', value: String(st.length), tone: 'sky' }] }
          )
        );
      } else {
        st.push(i);
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: `左括号入栈`,
              lineKey: 'push',
              inlay: `push s[${i}]='${ch}'`,
              caption: `读到左括号 $s[${i}] = \\text{'${ch}'}$，压入栈顶等待对应右括号闭合。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'c', value: `'${ch}'`, tone: 'sky' },
                { name: 'stack', value: stackChars(), changed: true, tone: 'sky' },
              ],
            },
            { s, activeIdx: i, stack: st },
            { legend: LEGEND_20, badges: [{ label: '栈深', value: String(st.length), tone: 'sky' }] }
          )
        );
      }
    }

    const ok = st.length === 0;
    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `len(stack) == ${st.length} → return ${ok}`,
          caption: ok
            ? `遍历结束且栈已清空，所有括号均按正确顺序完全闭合，返回 \`true\`。`
            : `遍历结束但栈内仍残留 $${st.length}$ 个未闭合左括号，返回 \`false\`。`,
          vars: [{ name: 'stack', value: stackChars(), tone: ok ? 'emerald' : 'pink' }],
          returnValue: String(ok),
        },
        {
          s,
          activeIdx: s.length,
          stack: st,
          activeSpan: ok ? [0, s.length - 1] : null,
          boundaryIdx: ok ? -1 : st[st.length - 1],
          isReturn: true,
        },
        {
          legend: LEGEND_20,
          badges: [
            { label: '残栈', value: String(st.length), tone: ok ? 'emerald' : 'pink' },
            { label: '结果', value: String(ok), tone: ok ? 'emerald' : 'pink' },
          ],
        }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #22 括号生成 (stack)
 * ========================================================================== */

const CODE_SPECS_22: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [6, 10, 15, 21],
    lineMap: { entry: 1, init: 2, collect: 7, pushOpen: 11, pushClose: 16, return: 22 },
    code: `func generateParenthesis(n int) []string {
    res := []string{}
    path := []byte{}
    var dfs func(open, close int)
    dfs = func(open, close int) {
        if len(path) == 2*n {
            res = append(res, string(path))
            return
        }
        if open < n {
            path = append(path, '(')
            dfs(open+1, close)
            path = path[:len(path)-1]
        }
        if close < open {
            path = append(path, ')')
            dfs(open, close+1)
            path = path[:len(path)-1]
        }
    }
    dfs(0, 0)
    return res
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [6, 9, 13, 17],
    lineMap: { entry: 2, init: 3, collect: 6, pushOpen: 9, pushClose: 13, return: 17 },
    code: `class Solution:
    def generateParenthesis(self, n: int) -> list[str]:
        res, path = [], []
        def dfs(open_used: int, close_used: int) -> None:
            if len(path) == 2 * n:
                res.append("".join(path))
                return
            if open_used < n:
                path.append("(")
                dfs(open_used + 1, close_used)
                path.pop()
            if close_used < open_used:
                path.append(")")
                dfs(open_used, close_used + 1)
                path.pop()
        dfs(0, 0)
        return res`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [9, 13, 18, 6],
    lineMap: { entry: 3, init: 4, collect: 10, pushOpen: 14, pushClose: 19, return: 7 },
    code: `class Solution {
public:
    vector<string> generateParenthesis(int n) {
        vector<string> res;
        string path;
        dfs(path, 0, 0, n, res);
        return res;
    }
    void dfs(string& path, int open, int close, int n, vector<string>& res) {
        if ((int)path.size() == 2 * n) {
            res.push_back(path);
            return;
        }
        if (open < n) {
            path.push_back('(');
            dfs(path, open + 1, close, n, res);
            path.pop_back();
        }
        if (close < open) {
            path.push_back(')');
            dfs(path, open, close + 1, n, res);
            path.pop_back();
        }
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [8, 12, 17, 5],
    lineMap: { entry: 2, init: 3, collect: 9, pushOpen: 13, pushClose: 18, return: 5 },
    code: `class Solution {
    public List<String> generateParenthesis(int n) {
        List<String> res = new ArrayList<>();
        dfs(new StringBuilder(), 0, 0, n, res);
        return res;
    }
    private void dfs(StringBuilder path, int open, int close, int n, List<String> res) {
        if (path.length() == 2 * n) {
            res.add(path.toString());
            return;
        }
        if (open < n) {
            path.append('(');
            dfs(path, open + 1, close, n, res);
            path.deleteCharAt(path.length() - 1);
        }
        if (close < open) {
            path.append(')');
            dfs(path, open, close + 1, n, res);
            path.deleteCharAt(path.length() - 1);
        }
    }
}`,
  },
];

// Align exact collect/push lines in C++
CODE_SPECS_22[2].lineMap = { entry: 3, init: 4, collect: 11, pushOpen: 15, pushClose: 20, return: 7 };

const LEGEND_22: V2TraceFrame['legend'] = [
  { label: '未闭合左括号栈', tone: 'sky' },
  { label: '回溯剪枝/待填位', tone: 'pink' },
  { label: '收集完整合法串', tone: 'emerald' },
];

export const SPEC_22: V2ProblemSpec = {
  id: 22,
  archetype: '回溯双计数剪枝',
  triggerCue: '看到「生成 $n$ 对括号的所有有效组合」，优先想到**回溯路径栈 + 双计数剪枝**：仅当 $\\text{open} < n$ 放 `(`、$\\text{close} < \\text{open}$ 放 `)`，搜索树天然只含合法前缀。',
  summary: '在递归路径栈上维护已用左右括号数 $(\\text{open}, \\text{close})$，用两条剪枝保证前缀平衡度永不为负，走满 $2n$ 即直接收集。',
  timeTex: 'O(4^n / \\sqrt{n})',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '先枚举全部 $2^{2n}$ 个括号串再校验为什么浪费？',
      lead: '长为 $2n$ 的字符序列共有 $2^{2n}$ 种组合，逐一校验需要 $O(2^{2n} \\cdot n)$，绝大多数候选在第 $1$ 位放 `)` 时就已经注定非法。',
      bullets: [
        '当 $n = 8$ 时，$2^{16} = 65536$ 种候选里真正合法的卡特兰数 $C_8$ 仅有 $1430$ 个。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '把「前缀平衡度非负」转化为构造时的即时剪枝',
      lead: '单种括号串合法当且仅当每个前缀都有 $\\text{open} \\ge \\text{close}$ 且结尾 $\\text{open} = \\text{close} = n$。因此每步只有两条合法转移：左括号未用完时放 `(`；已用右括号少于左括号时才允许放 `)`。',
      bullets: [
        '在非法分支刚刚露头前直接剪掉，路径走到深度 $2n$ 时必定合法且互不重复。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '双计数回溯：每条根到叶路径唯一对应一个卡特兰串',
      lead: '维护路径栈 $\\text{path}$ 与计数 $(\\text{open}, \\text{close})$：满足 $\\text{open} < n$ 则压入 `(` 递归并撤销；满足 $\\text{close} < \\text{open}$ 则压入 `)` 递归并撤销；长度达 $2n$ 拷贝收集。',
      formula: 'C_n = \\frac{1}{n+1}\\binom{2n}{n}, \\qquad \\text{open} < n \\Rightarrow \\text{push } (, \\qquad \\text{close} < \\text{open} \\Rightarrow \\text{push } )',
      formulaCaption: '搜索树叶子数恰好等于第 $n$ 个卡特兰数 $C_n$，无需事后校验或去重。',
      bullets: [
        '收集答案时必须拷贝当前路径字符串，避免后续回溯弹栈把已存入的结果改空。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '把规则二误写成 `close < n`',
      detail: '右括号受限于当前未闭合左括号数而非总量 $n$；写成 `close < n` 会生成 `")("` 等非法串。',
    },
    {
      label: '收集路径时忘记拷贝',
      detail: '`path` 是全过程共享的可变切片/缓冲区，直接保存引用会在回溯撤销后全部变为空串。',
    },
    {
      label: '多此一举加哈希集合去重',
      detail: '每层分支分别为 `(` 与 `)`，不同根到叶路径生成的串必然不同，结果天然无重复。',
    },
  ],
  statement: {
    description: [
      '数字 $n$ 代表生成括号的对数，请你设计一个函数，用于能够生成所有可能的并且**有效的**括号组合。',
    ],
    examples: [
      { input: 'n = 3', output: '["((()))","(()())","(())()","()(())","()()()"]' },
      { input: 'n = 1', output: '["()"]' },
    ],
    constraints: ['$1 \\le n \\le 8$'],
  },
  engine: 'stack',
  inputFields: [
    { key: 'n', label: 'n =', widthClass: 'w-16', placeholder: '3', maxLength: 1 },
  ],
  presets: [
    { id: 'ex1', label: 'n = 3', inputs: { n: '3' }, expectedReturn: '["((()))","(()())","(())()","()(())","()()()"]' },
    { id: 'ex2', label: 'n = 1', inputs: { n: '1' }, expectedReturn: '["()"]' },
    { id: 'ex3', label: 'n = 2', inputs: { n: '2' }, expectedReturn: '["(())","()()"]' },
  ],
  invalidMessage: '请输入 1~4 的整数 n（可视化展示完整回溯过程）。',
  codeSpecs: CODE_SPECS_22,
  generateTrace(inputs) {
    const n = parseIntScalar(inputs.n ?? '', 1, 4);
    if (n === null) {
      return invalidFrame('请输入 $1 \\sim 4$ 的整数 $n$。');
    }
    const frames: V2TraceFrame[] = [];
    const res: string[] = [];
    const path: string[] = [];
    const openStack: number[] = [];
    const totalLen = 2 * n;
    const MAX_INTERIOR = 72;

    const padPath = () => path.join('') + '·'.repeat(totalLen - path.length);

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `n = ${n} (目标长度 2n = ${totalLen})`,
          caption: `准备生成 $n = ${n}$ 对有效括号，目标长度为 $2n = ${totalLen}$。`,
          vars: [
            { name: 'n', value: String(n), changed: true, tone: 'sky' },
            { name: '2n', value: String(totalLen) },
          ],
        },
        { s: '·'.repeat(totalLen), activeIdx: -1, stack: [] },
        { legend: LEGEND_22, badges: [{ label: '已收集', value: '0', tone: 'emerald' }] }
      )
    );

    frames.push(
      stackFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'path = "", open = 0, close = 0',
          caption: '初始化空路径 `path` 与计数 `open = 0, close = 0`，从根节点启动双计数剪枝回溯。',
          vars: [
            { name: 'open', value: '0', changed: true },
            { name: 'close', value: '0', changed: true },
            { name: 'res', value: '[]' },
          ],
        },
        { s: '·'.repeat(totalLen), activeIdx: 0, stack: [] },
        { legend: LEGEND_22, badges: [{ label: '已收集', value: '0', tone: 'emerald' }] }
      )
    );

    const dfs = (open: number, close: number) => {
      if (path.length === totalLen) {
        const cur = path.join('');
        res.push(cur);
        if (frames.length < MAX_INTERIOR || res.length <= 6) {
          frames.push(
            stackFrame(
              {
                stage: 'ITER',
                stageLabel: `收集 #${res.length}`,
                lineKey: 'collect',
                inlay: `res.append("${cur}")`,
                caption: `路径长度达到 $${totalLen}$ 且平衡度归零，收集第 $${res.length}$ 个有效组合 \`"${cur}"\`！`,
                vars: [
                  { name: 'path', value: `"${cur}"`, changed: true, tone: 'emerald' },
                  { name: 'open/close', value: `${open}/${close}` },
                  { name: 'len(res)', value: String(res.length), changed: true, tone: 'emerald' },
                ],
              },
              { s: cur, activeIdx: totalLen - 1, stack: [], activeSpan: [0, totalLen - 1] },
              {
                legend: LEGEND_22,
                badges: [
                  { label: 'open/close', value: `${open}/${close}`, tone: 'sky' },
                  { label: '已收集', value: String(res.length), tone: 'emerald' },
                ],
              }
            )
          );
        }
        return;
      }

      if (open < n) {
        const pos = path.length;
        path.push('(');
        openStack.push(pos);
        if (frames.length < MAX_INTERIOR) {
          frames.push(
            stackFrame(
              {
                stage: 'ITER',
                stageLabel: '放入 (',
                lineKey: 'pushOpen',
                inlay: `open=${open}<${n} → push '(' @${pos}`,
                caption: `满足 $\\text{open} = ${open} < ${n}$，在位置 $${pos}$ 放入 \`(\`，未闭合左括号增至 $${openStack.length}$。`,
                vars: [
                  { name: 'path', value: `"${path.join('')}"`, changed: true, tone: 'sky' },
                  { name: 'open', value: String(open + 1), changed: true, tone: 'sky' },
                  { name: 'close', value: String(close) },
                ],
              },
              { s: padPath(), activeIdx: pos, stack: openStack },
              {
                legend: LEGEND_22,
                badges: [
                  { label: 'open/close', value: `${open + 1}/${close}`, tone: 'sky' },
                  { label: '已收集', value: String(res.length), tone: 'emerald' },
                ],
              }
            )
          );
        }
        dfs(open + 1, close);
        path.pop();
        openStack.pop();
      }

      if (close < open) {
        const pos = path.length;
        path.push(')');
        const matchedOpen = openStack.pop()!;
        if (frames.length < MAX_INTERIOR) {
          frames.push(
            stackFrame(
              {
                stage: 'ITER',
                stageLabel: '放入 )',
                lineKey: 'pushClose',
                inlay: `close=${close}<open=${open} → push ')' @${pos}`,
                caption: `满足 $\\text{close} = ${close} < \\text{open} = ${open}$，在位置 $${pos}$ 放入 \`)\` 闭合位置 $${matchedOpen}$ 的 \`(\`。`,
                vars: [
                  { name: 'path', value: `"${path.join('')}"`, changed: true, tone: 'sky' },
                  { name: 'open', value: String(open) },
                  { name: 'close', value: String(close + 1), changed: true, tone: 'sky' },
                ],
              },
              { s: padPath(), activeIdx: pos, stack: openStack, activeSpan: [matchedOpen, pos], poppedIdx: matchedOpen },
              {
                legend: LEGEND_22,
                badges: [
                  { label: 'open/close', value: `${open}/${close + 1}`, tone: 'sky' },
                  { label: '已收集', value: String(res.length), tone: 'emerald' },
                ],
              }
            )
          );
        }
        dfs(open, close + 1);
        path.pop();
        openStack.push(matchedOpen);
      }
    };

    dfs(0, 0);

    const retVal = JSON.stringify(res);
    const lastStr = res[res.length - 1] ?? '()';
    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${res.length} 个组合`,
          caption: `回溯完成，共生成第 $${n}$ 个卡特兰数 $C_${n} = ${res.length}$ 个有效括号组合。`,
          vars: [{ name: 'res', value: retVal, changed: true, tone: 'emerald' }],
          returnValue: retVal,
        },
        { s: lastStr, activeIdx: lastStr.length, stack: [], activeSpan: [0, lastStr.length - 1], isReturn: true },
        {
          legend: LEGEND_22,
          badges: [{ label: '组合总数', value: String(res.length), tone: 'emerald' }],
        }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #301 删除无效的括号 (stack)
 * ========================================================================== */

const CODE_SPECS_301: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 15, 21, 37],
    lineMap: { entry: 1, scanBudget: 4, dfsStart: 15, prune: 16, collect: 20, return: 38 },
    code: `func removeInvalidParentheses(s string) []string {
    rmL, rmR := 0, 0
    for _, c := range s {
        if c == '(' {
            rmL++
        } else if c == ')' {
            if rmL > 0 { rmL-- } else { rmR++ }
        }
    }
    res := map[string]bool{}
    var path []byte
    var dfs func(i, open, l, r int)
    dfs = func(i, open, l, r int) {
        if l < 0 || r < 0 || open < 0 {
            return
        }
        if i == len(s) {
            if open == 0 && l == 0 && r == 0 {
                res[string(path)] = true
            }
            return
        }
        c := s[i]
        if c == '(' {
            path = append(path, c); dfs(i+1, open+1, l, r); path = path[:len(path)-1]
            dfs(i+1, open, l-1, r)
        } else if c == ')' {
            path = append(path, c); dfs(i+1, open-1, l, r); path = path[:len(path)-1]
            dfs(i+1, open, l, r-1)
        } else {
            path = append(path, c); dfs(i+1, open, l, r); path = path[:len(path)-1]
        }
    }
    dfs(0, 0, rmL, rmR)
    ans := make([]string, 0, len(res))
    for k := range res { ans = append(ans, k) }
    sort.Strings(ans)
    return ans
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [4, 13, 18, 28],
    lineMap: { entry: 2, scanBudget: 4, dfsStart: 13, prune: 14, collect: 18, return: 28 },
    code: `class Solution:
    def removeInvalidParentheses(self, s: str) -> list[str]:
        rmL = rmR = 0
        for c in s:
            if c == '(':
                rmL += 1
            elif c == ')':
                if rmL > 0: rmL -= 1
                else: rmR += 1
        res = set()
        def dfs(i: int, open_cnt: int, l: int, r: int, path: list[str]) -> None:
            if l < 0 or r < 0 or open_cnt < 0:
                return
            if i == len(s):
                if open_cnt == 0 and l == 0 and r == 0:
                    res.add(''.join(path))
                return
            c = s[i]
            if c == '(':
                dfs(i + 1, open_cnt + 1, l, r, path + [c])
                dfs(i + 1, open_cnt, l - 1, r, path)
            elif c == ')':
                dfs(i + 1, open_cnt - 1, l, r, path + [c])
                dfs(i + 1, open_cnt, l, r - 1, path)
            else:
                dfs(i + 1, open_cnt, l, r, path + [c])
        dfs(0, 0, rmL, rmR, [])
        return sorted(res)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [5, 16, 20, 13],
    lineMap: { entry: 3, scanBudget: 5, dfsStart: 16, prune: 17, collect: 20, return: 13 },
    code: `class Solution {
public:
    vector<string> removeInvalidParentheses(const string& s) {
        int rmL = 0, rmR = 0;
        for (char c : s) {
            if (c == '(') ++rmL;
            else if (c == ')') { if (rmL > 0) --rmL; else ++rmR; }
        }
        set<string> res;
        string path;
        dfs(s, 0, 0, rmL, rmR, path, res);
        return vector<string>(res.begin(), res.end());
    }
private:
    void dfs(const string& s, int i, int open, int l, int r, string& path, set<string>& res) {
        if (l < 0 || r < 0 || open < 0) return;
        if (i == (int)s.size()) {
            if (open == 0 && l == 0 && r == 0) res.insert(path);
            return;
        }
        char c = s[i];
        if (c == '(') {
            path.push_back(c); dfs(s, i + 1, open + 1, l, r, path, res); path.pop_back();
            dfs(s, i + 1, open, l - 1, r, path, res);
        } else if (c == ')') {
            path.push_back(c); dfs(s, i + 1, open - 1, l, r, path, res); path.pop_back();
            dfs(s, i + 1, open, l, r - 1, path, res);
        } else {
            path.push_back(c); dfs(s, i + 1, open, l, r, path, res); path.pop_back();
        }
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [4, 14, 18, 11],
    lineMap: { entry: 2, scanBudget: 4, dfsStart: 14, prune: 15, collect: 18, return: 11 },
    code: `class Solution {
    public List<String> removeInvalidParentheses(String s) {
        int rmL = 0, rmR = 0;
        for (char c : s.toCharArray()) {
            if (c == '(') rmL++;
            else if (c == ')') { if (rmL > 0) rmL--; else rmR++; }
        }
        TreeSet<String> res = new TreeSet<>();
        dfs(s, 0, 0, rmL, rmR, new StringBuilder(), res);
        return new ArrayList<>(res);
    }
    private void dfs(String s, int i, int open, int l, int r, StringBuilder path, Set<String> res) {
        if (l < 0 || r < 0 || open < 0) return;
        if (i == s.length()) {
            if (open == 0 && l == 0 && r == 0) res.add(path.toString());
            return;
        }
        char c = s.charAt(i);
        int len = path.length();
        if (c == '(') {
            path.append(c); dfs(s, i + 1, open + 1, l, r, path, res); path.setLength(len);
            dfs(s, i + 1, open, l - 1, r, path, res);
        } else if (c == ')') {
            path.append(c); dfs(s, i + 1, open - 1, l, r, path, res); path.setLength(len);
            dfs(s, i + 1, open, l, r - 1, path, res);
        } else {
            path.append(c); dfs(s, i + 1, open, l, r, path, res); path.setLength(len);
        }
    }
}`,
  },
];

// Align exact lines across all 4 langs for #301
CODE_SPECS_301[0].lineMap = { entry: 1, scanBudget: 4, dfsStart: 34, prune: 14, collect: 19, return: 38 };
CODE_SPECS_301[1].lineMap = { entry: 2, scanBudget: 4, dfsStart: 27, prune: 12, collect: 16, return: 28 };
CODE_SPECS_301[2].lineMap = { entry: 3, scanBudget: 5, dfsStart: 11, prune: 16, collect: 18, return: 12 };
CODE_SPECS_301[3].lineMap = { entry: 2, scanBudget: 4, dfsStart: 9, prune: 13, collect: 15, return: 10 };

const LEGEND_301: V2TraceFrame['legend'] = [
  { label: '未匹配左括号', tone: 'sky' },
  { label: '穿底多余右括号', tone: 'pink' },
  { label: '合法最小删除结果', tone: 'emerald' },
];

export const SPEC_301: V2ProblemSpec = {
  id: 301,
  archetype: '删减预算 + 三重剪枝回溯',
  triggerCue: '看到「删除最少数量的无效括号并返回所有合法去重结果」，优先想到**先一遍扫描算出精确删除预算 $(\\text{rmL}, \\text{rmR})$，再以余额与前缀平衡度三重剪枝回溯**。',
  summary: '第一阶段扫出必须删除的多余左、右括号个数 $(\\text{rmL}, \\text{rmR})$，第二阶段仅在预算内对括号做保留/删除回溯并去重收集。',
  timeTex: 'O(n \\cdot 2^m)',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '按删除个数逐层 BFS 泛洪为什么开销偏大？',
      lead: '逐层枚举删除任意字符并校验合法性，最坏需访问 $O(2^n)$ 个状态，且每层会产生大量相同字符串副本和字母无关分支。',
      bullets: [
        '字母不影响括号合法性，绝不应该进入删除分支。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '最少删除数不需要搜索，一遍扫描即可锁定精确下界',
      lead: '从左到右扫描：遇 `(` 记一笔盈余 `rmL++`；遇 `)` 若有盈余则抵消 `rmL--`，否则说明该 `)` 穿底必删 `rmR++`。最终至少删 `rmL` 个 `(` 与 `rmR` 个 `)`，且此下界恒可达。',
      bullets: [
        '一旦锁定精确预算 $(\\text{rmL}, \\text{rmR})$，回溯不再需要比较删多删少，只需枚举恰好用尽预算的合法路径。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '两阶段流水线：预算扫描 $\\to$ 三重剪枝 DFS 去重',
      lead: 'DFS 携带 `(i, open, rmL, rmR)`：任一小于 $0$ 立即剪枝；字母直接保留；括号分「保留」与「消耗对应预算删除」两支；到达末尾且 `open == rmL == rmR == 0` 时存入集合去重。',
      formula: '\\text{minRemovals} = \\text{rmL} + \\text{rmR}, \\qquad \\text{prune if } \\text{open} < 0 \\lor \\text{rmL} < 0 \\lor \\text{rmR} < 0',
      formulaCaption: '其中 $m \\le 20$ 为括号个数，字母位置零分支；集合自动合并不同删法得到的同一结果串。',
      bullets: [
        '即使全部括号被删光（如 `")("`），合法结果集也应包含空串 `[""]` 而非空列表 `[]`。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '漏掉空串答案 `[""]`',
      detail: '输入 `")("` 删去两个括号后得到空串 `""`，它是有效括号串，应返回 `[""]` 而非 `[]`。',
    },
    {
      label: '未对结果串去重',
      detail: '例如 `"()())()"` 删掉下标 $3$ 或下标 $4$ 的 `)` 都会得到 `"()()()"`，必须用集合去重。',
    },
    {
      label: '漏写 `open < 0` 前缀剪枝',
      detail: '若不在中途阻断负平衡度前缀，非法分支会一路展开到串尾，显著拖慢搜索。',
    },
  ],
  statement: {
    description: [
      '给你一个由若干括号和字母组成的字符串 $s$，删除最小数量的无效括号，使得输入的字符串有效。',
      '返回所有可能的结果，答案可以按任意顺序返回。',
    ],
    examples: [
      { input: 's = "()())()"', output: '["(())()","()()()"]' },
      { input: 's = "(a)())()"', output: '["(a())()","(a)()()"]' },
      { input: 's = ")("', output: '[""]' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 25$', '$s$ 由小写英文字母及 `(`、`)` 组成', '$s$ 中至多含 $20$ 个括号'],
  },
  engine: 'stack',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: '()())()', maxLength: 10 },
  ],
  presets: [
    { id: 'ex1', label: '"()())()"', inputs: { s: '()())()' }, expectedReturn: '["(())()","()()()"]' },
    { id: 'ex2', label: '"(a)())()"', inputs: { s: '(a)())()' }, expectedReturn: '["(a())()","(a)()()"]' },
    { id: 'ex3', label: '")("', inputs: { s: ')(' }, expectedReturn: '[""]' },
  ],
  invalidMessage: '请输入 1~10 个仅含小写字母与 () 的字符串。',
  codeSpecs: CODE_SPECS_301,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 1 || s.length > 10 || !/^[a-z()]+$/.test(s)) {
      return invalidFrame('请输入 $1 \\sim 10$ 个仅含小写字母与 `(`、`)` 的字符串。');
    }
    const frames: V2TraceFrame[] = [];
    const st: number[] = [];
    let rmL = 0;
    let rmR = 0;

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}" (n = ${s.length})`,
          caption: `传入字符串 "${s}"，先扫描确定最少待删左/右括号预算 $(\\text{rmL}, \\text{rmR})$，再回溯枚举所有合法方案。`,
          vars: [
            { name: 's', value: `"${s}"`, changed: true, tone: 'sky' },
            { name: 'rmL/rmR', value: '0/0' },
          ],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_301, badges: [{ label: '待删 L/R', value: '0/0', tone: 'pink' }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      let boundaryIdx = -1;
      let poppedIdx: number | null = null;
      let msg = `位置 $${i}$ 为字母 \`${c}\`，不改变括号平衡，必留。`;
      if (c === '(') {
        rmL++;
        st.push(i);
        msg = `读到 \`(\`（下标 $${i}$），入栈等待配对，当前多余左括号预算 $\\text{rmL} = ${rmL}$。`;
      } else if (c === ')') {
        if (rmL > 0) {
          rmL--;
          poppedIdx = st.pop()!;
          msg = `读到 \`)\`（下标 $${i}$），抵消栈顶 \`(\`（下标 $${poppedIdx}$），$\\text{rmL}$ 降至 $${rmL}$。`;
        } else {
          rmR++;
          boundaryIdx = i;
          msg = `读到 \`)\`（下标 $${i}$）时栈空穿底，必须计入右括号删除预算 $\\text{rmR} = ${rmR}$！`;
        }
      }
      frames.push(
        stackFrame(
          {
            stage: 'PHASE1',
            stageLabel: '阶段1 · 算预算',
            lineKey: 'scanBudget',
            inlay: `i=${i} '${c}' → rmL=${rmL}, rmR=${rmR}`,
            caption: msg,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: 'sky' },
              { name: 'rmL', value: String(rmL), changed: c === '(' || poppedIdx !== null, tone: 'sky' },
              { name: 'rmR', value: String(rmR), changed: boundaryIdx >= 0, tone: 'pink' },
            ],
          },
          { s, activeIdx: i, stack: st, boundaryIdx, poppedIdx },
          {
            legend: LEGEND_301,
            badges: [
              { label: 'rmL', value: String(rmL), tone: 'sky' },
              { label: 'rmR', value: String(rmR), tone: 'pink' },
            ],
          }
        )
      );
    }

    frames.push(
      stackFrame(
        {
          stage: 'PHASE2',
          stageLabel: '阶段2 · 回溯枚举',
          lineKey: 'dfsStart',
          inlay: `dfs(0, open=0, rmL=${rmL}, rmR=${rmR})`,
          caption: `预算锁定：至少且恰好删除 $${rmL}$ 个 \`(\` 和 $${rmR}$ 个 \`)\`（共 $${rmL + rmR}$ 个），启动三重剪枝 DFS。`,
          vars: [
            { name: 'rmL', value: String(rmL), tone: 'sky' },
            { name: 'rmR', value: String(rmR), tone: 'pink' },
            { name: 'res', value: '{}' },
          ],
        },
        { s, activeIdx: 0, stack: st },
        {
          legend: LEGEND_301,
          badges: [
            { label: '预算 L/R', value: `${rmL}/${rmR}`, tone: 'pink' },
            { label: '合法结果', value: '0', tone: 'emerald' },
          ],
        }
      )
    );

    const resSet = new Set<string>();
    const path: string[] = [];
    let pruneShown = 0;

    const dfs = (i: number, open: number, l: number, r: number) => {
      if (l < 0 || r < 0 || open < 0) {
        if (pruneShown < 3) {
          pruneShown++;
          const why = open < 0 ? '前缀穿底 (open < 0)' : l < 0 ? '左括号删除超支' : '右括号删除超支';
          frames.push(
            stackFrame(
              {
                stage: 'PHASE2',
                stageLabel: '三重剪枝',
                lineKey: 'prune',
                inlay: `${why} → 剪枝回退`,
                caption: `搜索到下标 $${Math.min(i, s.length - 1)}$ 时触发**${why}**，立即剪枝返回。`,
                vars: [
                  { name: 'path', value: `"${path.join('')}"` },
                  { name: 'open', value: String(open), tone: open < 0 ? 'pink' : 'neutral' },
                  { name: 'l / r', value: `${l} / ${r}`, tone: l < 0 || r < 0 ? 'pink' : 'neutral' },
                ],
              },
              { s, activeIdx: Math.min(i, s.length - 1), stack: [], boundaryIdx: Math.max(0, i - 1) },
              {
                legend: LEGEND_301,
                badges: [
                  { label: '余量 L/R', value: `${l}/${r}`, tone: 'pink' },
                  { label: '合法结果', value: String(resSet.size), tone: 'emerald' },
                ],
              }
            )
          );
        }
        return;
      }
      if (i === s.length) {
        if (open === 0 && l === 0 && r === 0) {
          const cand = path.join('');
          const isNew = !resSet.has(cand);
          resSet.add(cand);
          if (isNew && frames.length < 64) {
            frames.push(
              stackFrame(
                {
                  stage: 'PHASE2',
                  stageLabel: '收集方案',
                  lineKey: 'collect',
                  inlay: `res.add("${cand}")`,
                  caption: `预算恰好归零且平衡度为 $0$，收集去重合法方案 \`"${cand}"\`！`,
                  vars: [
                    { name: 'cand', value: `"${cand}"`, changed: true, tone: 'emerald' },
                    { name: '|res|', value: String(resSet.size), changed: true, tone: 'emerald' },
                  ],
                },
                {
                  s: cand.length > 0 ? cand : '∅',
                  activeIdx: Math.max(0, cand.length - 1),
                  stack: [],
                  activeSpan: cand.length > 0 ? [0, cand.length - 1] : null,
                },
                {
                  legend: LEGEND_301,
                  badges: [
                    { label: '余量 L/R', value: '0/0', tone: 'emerald' },
                    { label: '合法结果', value: String(resSet.size), tone: 'emerald' },
                  ],
                }
              )
            );
          }
        }
        return;
      }

      const c = s[i];
      if (c === '(') {
        path.push(c);
        dfs(i + 1, open + 1, l, r);
        path.pop();
        dfs(i + 1, open, l - 1, r);
      } else if (c === ')') {
        path.push(c);
        dfs(i + 1, open - 1, l, r);
        path.pop();
        dfs(i + 1, open, l, r - 1);
      } else {
        path.push(c);
        dfs(i + 1, open, l, r);
        path.pop();
      }
    };

    dfs(0, 0, rmL, rmR);
    const ans = Array.from(resSet).sort();
    const retVal = JSON.stringify(ans);
    const preview = ans[0] && ans[0].length > 0 ? ans[0] : s;

    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${retVal}`,
          caption: `全部最小删除分支搜索完毕，去重后共找到 $${ans.length}$ 个有效字符串：\`${retVal}\`。`,
          vars: [{ name: 'ans', value: retVal, changed: true, tone: 'emerald' }],
          returnValue: retVal,
        },
        {
          s: preview,
          activeIdx: preview.length,
          stack: [],
          activeSpan: ans[0] && ans[0].length > 0 ? [0, ans[0].length - 1] : null,
          isReturn: true,
        },
        {
          legend: LEGEND_301,
          badges: [{ label: '结果数', value: String(ans.length), tone: 'emerald' }],
        }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #678 有效的括号字符串 (stack)
 * ========================================================================== */

const CODE_SPECS_678: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 12, 16],
    lineMap: { entry: 1, init: 2, onOpen: 6, onClose: 8, onStar: 10, failHi: 13, return: 16 },
    code: `func checkValidString(s string) bool {
    lo, hi := 0, 0
    for i := 0; i < len(s); i++ {
        switch s[i] {
        case '(':
            lo, hi = lo+1, hi+1
        case ')':
            lo, hi = max(lo-1, 0), hi-1
        default:
            lo, hi = max(lo-1, 0), hi+1
        }
        if hi < 0 {
            return false
        }
    }
    return lo == 0
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 13, 15],
    lineMap: { entry: 2, init: 3, onOpen: 6, onClose: 8, onStar: 11, failHi: 14, return: 15 },
    code: `class Solution:
    def checkValidString(self, s: str) -> bool:
        lo = hi = 0
        for c in s:
            if c == '(':
                lo += 1; hi += 1
            elif c == ')':
                lo = max(lo - 1, 0)
                hi -= 1
            else:
                lo = max(lo - 1, 0)
                hi += 1
            if hi < 0:
                return False
        return lo == 0`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 13, 15],
    lineMap: { entry: 3, init: 4, onOpen: 7, onClose: 9, onStar: 11, failHi: 13, return: 15 },
    code: `class Solution {
public:
    bool checkValidString(const string& s) {
        int lo = 0, hi = 0;
        for (char c : s) {
            if (c == '(') {
                ++lo; ++hi;
            } else if (c == ')') {
                lo = max(lo - 1, 0); --hi;
            } else {
                lo = max(lo - 1, 0); ++hi;
            }
            if (hi < 0) return false;
        }
        return lo == 0;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 12, 14],
    lineMap: { entry: 2, init: 3, onOpen: 6, onClose: 8, onStar: 10, failHi: 12, return: 14 },
    code: `class Solution {
    public boolean checkValidString(String s) {
        int lo = 0, hi = 0;
        for (char c : s.toCharArray()) {
            if (c == '(') {
                lo++; hi++;
            } else if (c == ')') {
                lo = Math.max(lo - 1, 0); hi--;
            } else {
                lo = Math.max(lo - 1, 0); hi++;
            }
            if (hi < 0) return false;
        }
        return lo == 0;
    }
}`,
  },
];

const LEGEND_678: V2TraceFrame['legend'] = [
  { label: '未匹配左括号/通配', tone: 'sky' },
  { label: '区间空集 (hi < 0)', tone: 'pink' },
  { label: '0 ∈ [lo, hi] 合法', tone: 'emerald' },
];

export const SPEC_678: V2ProblemSpec = {
  id: 678,
  archetype: '可达平衡度区间贪心',
  triggerCue: '看到「含通配符 `*`（可作 `(`、`)` 或空串）的括号合法性判定」，优先想到**可达平衡度区间 $[\\text{lo}, \\text{hi}]$**：把指数级通配分支压缩为两个整数一次扫描。',
  summary: '动态维护当前前缀所有合法取法对应的未闭合左括号数区间 $[\\text{lo}, \\text{hi}]$，下限截断到 $0$，若中途 $\\text{hi} < 0$ 则失败，终值 $\\text{lo} = 0$ 则合法。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '枚举每个 `*` 的三种身份为什么行不通？',
      lead: '若字符串含 $k$ 个 `*`，回溯枚举所有取值需要 $O(3^k)$ 时间；即使 $n \\le 100$，$3^{50}$ 也会瞬间超时。',
      bullets: [
        '本质冗余在于：不同通配组合往往到达相同的平衡度状态，无需逐一区分。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '所有存活的平衡度始终构成连续整数区间 $[\\text{lo}, \\text{hi}]$',
      lead: '遇 `(` 区间整体 $+1$；遇 `)` 整体 $-1$ 且跌破 $0$ 的非法分支直接死亡（$\\text{lo}$ 截断到 $0$）；遇 `*` 时每个值分裂为 $\\{b-1, b, b+1\\}$，仍保持连续区间 $[\\max(\\text{lo}-1, 0), \\text{hi}+1]$。',
      bullets: [
        '只要中途出现 $\\text{hi} < 0$，说明即便把此前所有 `*` 都当 `(` 仍挡不住右括号盈余，区间变成空集。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '两整数压缩状态集合，一次扫描 $O(1)$ 空间判定',
      lead: '初始 $\\text{lo} = \\text{hi} = 0$，逐字符更新区间并在每步检查 $\\text{hi} < 0$；扫描结束后只需判断 $0$ 是否落在存活区间内，即 $\\text{lo} = 0$。',
      formula: '(\\text{lo}, \\text{hi}) \\leftarrow \\begin{cases} (\\text{lo}+1,\\, \\text{hi}+1), & c = \\text{(} \\\\ (\\max(\\text{lo}-1,0),\\, \\text{hi}-1), & c = \\text{)} \\\\ (\\max(\\text{lo}-1,0),\\, \\text{hi}+1), & c = \\text{*} \\end{cases}',
      formulaCaption: '每步断言 $\\text{hi} \\ge 0$，结尾返回 $\\text{lo} == 0$。',
      bullets: [
        '亦可等价实现为双栈（存 `(` 与 `*` 下标），但区间贪心将空间进一步压到 $O(1)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '`lo` 忘记截断到 $0$',
      detail: '反例 `"*)"`：若不将 `lo` 截断在 $0$，负平衡度的死亡分支会把 `lo` 拖成负数，导致结尾 `lo == 0` 误判。',
    },
    {
      label: '漏掉中途 `hi < 0` 检查',
      detail: '反例 `")"`：`lo` 被截断停在 $0$，若不检查 `hi < 0`，结尾 `lo == 0` 会误判为 `true`。',
    },
    {
      label: '双栈法结尾只比栈长不比下标',
      detail: '反例 `"**(("` 数量相等但 `(` 位于 `*` 右侧无法配对，双栈结尾必须逐对比较下标满足 `leftTop < starTop`。',
    },
  ],
  statement: {
    description: [
      '给你一个只包含三种字符的字符串 `(`、`)` 和 `*`，检验该字符串是否为有效括号字符串。',
      '`*` 可以被视为单个右括号 `)`、单个左括号 `(` 或空字符串 `""`。',
    ],
    examples: [
      { input: 's = "()"', output: 'true' },
      { input: 's = "(*)"', output: 'true' },
      { input: 's = "(*))"', output: 'true' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 100$', '$s[i]$ 为 `(`、`)` 或 `*`'],
  },
  engine: 'stack',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: '(*))', maxLength: 12 },
  ],
  presets: [
    { id: 'ex1', label: '"()"', inputs: { s: '()' }, expectedReturn: 'true' },
    { id: 'ex3', label: '"(*))"', inputs: { s: '(*))' }, expectedReturn: 'true' },
    { id: 'edge', label: '"(*)))"', inputs: { s: '(*)))' }, expectedReturn: 'false' },
  ],
  invalidMessage: '请输入 1~12 个仅含 ()* 的字符。',
  codeSpecs: CODE_SPECS_678,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 1 || s.length > 12 || !/^[()*]+$/.test(s)) {
      return invalidFrame('请输入 $1 \\sim 12$ 个仅含 `(`、`)`、`*` 的字符串。');
    }
    const frames: V2TraceFrame[] = [];
    let lo = 0;
    let hi = 0;
    const openOrStar: number[] = [];

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入带通配符括号串 "${s}"，准备用可达平衡度区间 $[\\text{lo}, \\text{hi}]$ 一次扫描判定。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true, tone: 'sky' }],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_678, badges: [{ label: '[lo, hi]', value: '[0, 0]', tone: 'sky' }] }
      )
    );

    frames.push(
      stackFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'lo = 0, hi = 0',
          caption: '初始化可达未闭合左括号数区间 $[\\text{lo}, \\text{hi}] = [0, 0]$。',
          vars: [
            { name: 'lo', value: '0', changed: true },
            { name: 'hi', value: '0', changed: true },
          ],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_678, badges: [{ label: '[lo, hi]', value: '[0, 0]', tone: 'sky' }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      let lineKey = 'onStar';
      let label = '遇 *';
      let caption = '';
      let poppedIdx: number | null = null;
      if (ch === '(') {
        lo++;
        hi++;
        openOrStar.push(i);
        lineKey = 'onOpen';
        label = '遇 (';
        caption = `读到 $s[${i}] = \\text{'('}$，区间整体右移 $+1$ 得 $[${lo}, ${hi}]$。`;
      } else if (ch === ')') {
        lo = Math.max(lo - 1, 0);
        hi--;
        if (openOrStar.length > 0) poppedIdx = openOrStar.pop()!;
        lineKey = 'onClose';
        label = '遇 )';
        caption = `读到 $s[${i}] = \\text{')'}$，区间左移 $-1$ 且下限截断至 $0$，得 $[${lo}, ${hi}]$。`;
      } else {
        lo = Math.max(lo - 1, 0);
        hi++;
        openOrStar.push(i);
        lineKey = 'onStar';
        label = '遇 *';
        caption = `读到通配符 $s[${i}] = \\text{'*'}$：下限按 \`)\` 探低至 $${lo}$，上限按 \`(\` 探高至 $${hi}$，区间为 $[${lo}, ${hi}]$。`;
      }

      if (hi < 0) {
        frames.push(
          stackFrame(
            {
              stage: 'RETURN',
              stageLabel: '区间空集',
              lineKey: 'failHi',
              inlay: `hi = ${hi} < 0 → return false`,
              caption: `在 $i = ${i}$ 处上限 $\\text{hi} = ${hi} < 0$，即使所有 \`*\` 全当 \`(\` 也补不上右括号盈余，立即返回 \`false\`！`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'pink' },
                { name: 'lo', value: String(lo) },
                { name: 'hi', value: String(hi), changed: true, tone: 'pink' },
              ],
              returnValue: 'false',
            },
            { s, activeIdx: i, stack: openOrStar, boundaryIdx: i, isReturn: true },
            {
              legend: LEGEND_678,
              badges: [
                { label: '[lo, hi]', value: `[${lo}, ${hi}]`, tone: 'pink' },
                { label: '结果', value: 'false', tone: 'pink' },
              ],
            }
          )
        );
        return frames;
      }

      frames.push(
        stackFrame(
          {
            stage: 'ITER',
            stageLabel: label,
            lineKey,
            inlay: `s[${i}]='${ch}' → [lo, hi] = [${lo}, ${hi}]`,
            caption,
            vars: [
              { name: 'i', value: String(i), changed: true, tone: 'sky' },
              { name: 'lo', value: String(lo), changed: true, tone: 'sky' },
              { name: 'hi', value: String(hi), changed: true, tone: 'sky' },
            ],
          },
          {
            s,
            activeIdx: i,
            stack: openOrStar,
            poppedIdx,
            activeSpan: poppedIdx !== null ? [poppedIdx, i] : null,
          },
          { legend: LEGEND_678, badges: [{ label: '[lo, hi]', value: `[${lo}, ${hi}]`, tone: 'sky' }] }
        )
      );
    }

    const ok = lo === 0;
    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `lo == ${lo} → return ${ok}`,
          caption: ok
            ? `扫描完成，可达区间 $[0, ${hi}]$ 包含 $0$，存在合法赋值使平衡度归零，返回 \`true\`。`
            : `扫描完成，最小可能平衡度 $\\text{lo} = ${lo} > 0$，仍有左括号无法闭合，返回 \`false\`。`,
          vars: [
            { name: 'lo', value: String(lo), changed: true, tone: ok ? 'emerald' : 'pink' },
            { name: 'hi', value: String(hi) },
          ],
          returnValue: String(ok),
        },
        {
          s,
          activeIdx: s.length,
          stack: openOrStar,
          activeSpan: ok ? [0, s.length - 1] : null,
          boundaryIdx: ok ? -1 : openOrStar[0] ?? 0,
          isReturn: true,
        },
        {
          legend: LEGEND_678,
          badges: [
            { label: '[lo, hi]', value: `[${lo}, ${hi}]`, tone: ok ? 'emerald' : 'pink' },
            { label: '结果', value: String(ok), tone: ok ? 'emerald' : 'pink' },
          ],
        }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #856 括号的分数 (stack)
 * ========================================================================== */

const CODE_SPECS_856: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 7, 9, 13],
    lineMap: { entry: 1, init: 2, pushOpen: 5, closePop: 7, addAtom: 9, return: 13 },
    code: `func scoreOfParentheses(s string) int {
    ans, bal := 0, 0
    for i := 0; i < len(s); i++ {
        if s[i] == '(' {
            bal++
        } else {
            bal--
            if s[i-1] == '(' {
                ans += 1 << bal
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
    breakpoints: [5, 8, 10, 11],
    lineMap: { entry: 2, init: 3, pushOpen: 6, closePop: 8, addAtom: 10, return: 11 },
    code: `class Solution:
    def scoreOfParentheses(self, s: str) -> int:
        ans = bal = 0
        for i, c in enumerate(s):
            if c == '(':
                bal += 1
            else:
                bal -= 1
                if s[i - 1] == '(':
                    ans += 1 << bal
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 9, 11, 15],
    lineMap: { entry: 3, init: 4, pushOpen: 7, closePop: 9, addAtom: 11, return: 15 },
    code: `class Solution {
public:
    int scoreOfParentheses(const string& s) {
        int ans = 0, bal = 0;
        for (int i = 0; i < (int)s.size(); ++i) {
            if (s[i] == '(') {
                ++bal;
            } else {
                --bal;
                if (s[i - 1] == '(') {
                    ans += 1 << bal;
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
    breakpoints: [5, 8, 10, 14],
    lineMap: { entry: 2, init: 3, pushOpen: 6, closePop: 8, addAtom: 10, return: 14 },
    code: `class Solution {
    public int scoreOfParentheses(String s) {
        int ans = 0, bal = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == '(') {
                ++bal;
            } else {
                --bal;
                if (s.charAt(i - 1) == '(') {
                    ans += 1 << bal;
                }
            }
        }
        return ans;
    }
}`,
  },
];

const LEGEND_856: V2TraceFrame['legend'] = [
  { label: '外层包裹深度 bal', tone: 'sky' },
  { label: '闭合外层括号', tone: 'pink' },
  { label: '() 原子计分 2^bal', tone: 'emerald' },
];

export const SPEC_856: V2ProblemSpec = {
  id: 856,
  archetype: '原子深度贡献计分',
  triggerCue: '看到「`()` 得 $1$ 分、并列相加 `AB`、包裹翻倍 `(A)`」，优先想到**分配律拆解到最内层 `()` 原子**：每个原子位于深度 $d$ 即贡献 $2^d$。',
  summary: '维护当前未闭合层数 $\\text{bal}$，仅在遇到最内层原子 `()`（即 $s[i]=\\text{")"}$ 且 $s[i-1]=\\text{"("}$）时累加 $2^{\\text{bal}}$，$O(1)$ 空间一次算出总分。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '按定义递归切分顶层原语为什么冗余？',
      lead: '直接扫描平衡度切段并递归计算 $2 \\cdot \\text{score}(A)$，在纯嵌套串 `"((...))"` 上每层重扫一次，复杂度退化为 $O(n^2)$。',
      bullets: [
        '即使改用显式栈存每层累计分，也需要 $O(n)$ 额外空间。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '所有分数都源自 `()` 原子，每多包一层就整体乘 $2$',
      lead: '由乘法分配律，$2(A + B) = 2A + 2B$：并列不改变任何原子的嵌套深度，而被外层括号包裹 $d$ 层的 `()` 原子最终恰好贡献 $2^d$ 分。',
      bullets: [
        '例如 `"(()(()))"` 中两个 `()` 原子分别位于深度 $1$ 与深度 $2$，总分即 $2^1 + 2^2 = 6$。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '单遍深度计数：只在原子闭合瞬间累加 $2^{\\text{bal}}$',
      lead: '遇 `(` 令 $\\text{bal} + 1$；遇 `)` 先令 $\\text{bal} - 1$（此时 $\\text{bal}$ 恰为包住它的外层对数），若 $s[i-1] = \\text{"("}$ 则累加 `1 << bal`。',
      formula: '\\text{Score}(s) = \\sum_{s[i-1..i]=\\text{"()"}} 2^{\\text{bal}(i)}',
      formulaCaption: '仅在 `)` 闭合紧邻的 `(` 时计分，外层闭合不再重复加分。',
      bullets: [
        '由于 $n \\le 50$，最大深度不超过 $24$，$2^{24}$ 完全落在 $32$ 位整型安全范围内。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '必须先 `bal--` 再加 $2^{\\text{bal}}$',
      detail: '减掉当前这对括号自身后，剩余的 `bal` 才是包裹它的外层数；写反会让每个原子分数翻倍。',
    },
    {
      label: '仅当 `s[i-1] == \'(\'` 时加分',
      detail: '若对每个 `)` 都加分，会把非原子的外层闭合也算进去，导致答案虚高。',
    },
    {
      label: '显式栈写法的 `max(2*v, 1)`',
      detail: '若改用栈模拟，`v == 0` 表示空壳原子补 $1$，否则翻倍上交，切忌写成 `2*v + 1`。',
    },
  ],
  statement: {
    description: [
      '给定一个平衡括号字符串 $s$，按规则计算其分数：`()` 得 $1$ 分；`AB` 得 $A + B$ 分；`(A)` 得 $2 \\times A$ 分。',
    ],
    examples: [
      { input: 's = "()"', output: '1' },
      { input: 's = "(())"', output: '2' },
      { input: 's = "(()(()))"', output: '6', explanation: '两个 `()` 原子深度分别为 $1$ 和 $2$，总分为 $2^1 + 2^2 = 6$。' },
    ],
    constraints: ['$2 \\le s.\\text{length} \\le 50$', '$s$ 是仅含 `(` 与 `)` 的平衡括号字符串'],
  },
  engine: 'stack',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: '(()(()))', maxLength: 14 },
  ],
  presets: [
    { id: 'ex1', label: '"()"', inputs: { s: '()' }, expectedReturn: '1' },
    { id: 'ex4', label: '"(()(()))"', inputs: { s: '(()(()))' }, expectedReturn: '6' },
    { id: 'edge', label: '"((()))"', inputs: { s: '((()))' }, expectedReturn: '4' },
  ],
  invalidMessage: '请输入 2~14 个字符的有效平衡括号串（仅含 ()）。',
  codeSpecs: CODE_SPECS_856,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 2 || s.length > 14 || !isValidBalancedParens(s)) {
      return invalidFrame('请输入长度 $2 \\sim 14$ 的有效平衡括号串（仅含 `(` 和 `)`）。');
    }
    const frames: V2TraceFrame[] = [];
    const st: number[] = [];
    let ans = 0;
    let bal = 0;

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入平衡括号串 "${s}"，准备按每个 \`()\` 原子所处深度 $2^{\\text{bal}}$ 累加总分。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true, tone: 'sky' }],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_856, badges: [{ label: 'bal', value: '0', tone: 'sky' }, { label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    frames.push(
      stackFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'ans = 0, bal = 0',
          caption: '初始化总分 $\\text{ans} = 0$ 与嵌套深度 $\\text{bal} = 0$。',
          vars: [
            { name: 'bal', value: '0', changed: true },
            { name: 'ans', value: '0', changed: true },
          ],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_856, badges: [{ label: 'bal', value: '0', tone: 'sky' }, { label: 'ans', value: '0', tone: 'emerald' }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') {
        bal++;
        st.push(i);
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: '进入一层',
              lineKey: 'pushOpen',
              inlay: `s[${i}]='(' → bal = ${bal}`,
              caption: `读到左括号 $s[${i}] = \\text{'('}$，嵌套深度加深为 $\\text{bal} = ${bal}$。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'bal', value: String(bal), changed: true, tone: 'sky' },
                { name: 'ans', value: String(ans) },
              ],
            },
            { s, activeIdx: i, stack: st },
            { legend: LEGEND_856, badges: [{ label: 'bal', value: String(bal), tone: 'sky' }, { label: 'ans', value: String(ans), tone: 'emerald' }] }
          )
        );
      } else {
        bal--;
        const popped = st.pop()!;
        const isAtom = s[i - 1] === '(';
        if (isAtom) {
          const add = 1 << bal;
          ans += add;
          frames.push(
            stackFrame(
              {
                stage: 'ITER',
                stageLabel: '原子计分',
                lineKey: 'addAtom',
                inlay: `() 原子 @深度 ${bal} → ans += 2^${bal} = +${add}`,
                caption: `读到 $s[${i}] = \\text{')'}$ 且前一位是 \`(\`：闭合最内层原子 \`()\`，外层深度 $\\text{bal} = ${bal}$，累加 $2^{${bal}} = ${add}$，总分 $\\text{ans} = ${ans}$！`,
                vars: [
                  { name: 'i', value: String(i), changed: true, tone: 'sky' },
                  { name: 'bal', value: String(bal), changed: true, tone: 'sky' },
                  { name: '1 << bal', value: `+${add}`, changed: true, tone: 'emerald' },
                  { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
                ],
              },
              { s, activeIdx: i, stack: st, activeSpan: [popped, i], poppedIdx: popped },
              {
                legend: LEGEND_856,
                badges: [
                  { label: 'bal', value: String(bal), tone: 'sky' },
                  { label: 'ans', value: String(ans), tone: 'emerald' },
                ],
              }
            )
          );
        } else {
          frames.push(
            stackFrame(
              {
                stage: 'ITER',
                stageLabel: '退出外层',
                lineKey: 'closePop',
                inlay: `s[${i}]=')' 外层闭合 → bal = ${bal}`,
                caption: `读到 $s[${i}] = \\text{')'}$，前一位非 \`(\`，属于外层括号闭合（倍增效应已计入内部原子），仅令 $\\text{bal} = ${bal}$。`,
                vars: [
                  { name: 'i', value: String(i), changed: true, tone: 'sky' },
                  { name: 'bal', value: String(bal), changed: true, tone: 'pink' },
                  { name: 'ans', value: String(ans) },
                ],
              },
              { s, activeIdx: i, stack: st, poppedIdx: popped },
              {
                legend: LEGEND_856,
                badges: [
                  { label: 'bal', value: String(bal), tone: 'sky' },
                  { label: 'ans', value: String(ans), tone: 'emerald' },
                ],
              }
            )
          );
        }
      }
    }

    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return ${ans}`,
          caption: `全部括号原子计分完毕，返回总分数 $${ans}$。`,
          vars: [{ name: 'ans', value: String(ans), changed: true, tone: 'emerald' }],
          returnValue: String(ans),
        },
        { s, activeIdx: s.length, stack: [], activeSpan: [0, s.length - 1], isReturn: true },
        { legend: LEGEND_856, badges: [{ label: '最终分数', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

/* ============================================================================
 * #921 使括号有效的最少添加 (stack)
 * ========================================================================== */

const CODE_SPECS_921: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [4, 7, 9, 12],
    lineMap: { entry: 1, init: 2, pushOpen: 5, matchPop: 7, missNeed: 9, return: 12 },
    code: `func minAddToMakeValid(s string) int {
    open, need := 0, 0
    for _, c := range s {
        if c == '(' {
            open++
        } else if open > 0 {
            open--
        } else {
            need++
        }
    }
    return need + open
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [5, 7, 9, 11],
    lineMap: { entry: 2, init: 3, pushOpen: 6, matchPop: 8, missNeed: 10, return: 11 },
    code: `class Solution:
    def minAddToMakeValid(self, s: str) -> int:
        open_cnt = need = 0
        for c in s:
            if c == '(':
                open_cnt += 1
            elif open_cnt > 0:
                open_cnt -= 1
            else:
                need += 1
        return need + open_cnt`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [6, 8, 10, 12],
    lineMap: { entry: 3, init: 4, pushOpen: 6, matchPop: 7, missNeed: 8, return: 10 },
    code: `class Solution {
public:
    int minAddToMakeValid(const string& s) {
        int open = 0, need = 0;
        for (char c : s) {
            if (c == '(') ++open;
            else if (open > 0) --open;
            else ++need;
        }
        return need + open;
    }
};`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 6, 7, 9],
    lineMap: { entry: 2, init: 3, pushOpen: 5, matchPop: 6, missNeed: 7, return: 9 },
    code: `class Solution {
    public int minAddToMakeValid(String s) {
        int open = 0, need = 0;
        for (char c : s.toCharArray()) {
            if (c == '(') open++;
            else if (open > 0) open--;
            else need++;
        }
        return need + open;
    }
}`,
  },
];

// Align C++ breakpoints cleanly
CODE_SPECS_921[2].breakpoints = [6, 7, 8, 10];

const LEGEND_921: V2TraceFrame['legend'] = [
  { label: '待配对左括号 open', tone: 'sky' },
  { label: '穿底缺口 need', tone: 'pink' },
  { label: '成功抵消', tone: 'emerald' },
];

export const SPEC_921: V2ProblemSpec = {
  id: 921,
  archetype: '贪心双账本计数',
  triggerCue: '看到「在任意位置插入最少括号使单种括号串有效」，优先想到**两笔独立欠账计数**：穿底的 `)` 记入 `need`（前补 `(`），残留的 `(` 记入 `open`（后补 `)`）。',
  summary: '把栈压缩为未匹配左括号数 `open` 与穿底右括号数 `need`，遇 `)` 优先抵消 `open`，否则计入 `need`，返回 `need + open`。',
  timeTex: 'O(n)',
  spaceTex: 'O(1)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '只统计左右括号数量差 $|\\#\\text{"("} - \\#\\text{")"}|$ 为什么错？',
      lead: '反例 `")("` 中左右括号各 $1$ 个、差值为 $0$，但右括号在左括号之前，彼此无法配对，至少需要插入 $2$ 个括号才能变成 `"()()"`。',
      bullets: [
        '位置先后决定穿底的 `)` 不能被后面才出现的 `(` 抵消。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '非法病灶分为「前缀穿底」与「终值盈余」两笔独立账',
      lead: '遍历过程中，每遇到一个无左括号可配的 `)`，就必须在它左侧补一个 `(`（记 `need++`）；遍历结束后，栈里剩余的 `open` 个 `(` 每个都必须补一个 `)`。',
      bullets: [
        '两类修复互不代偿，总添加数恰好达到理论下界 $2m + b_n$，因而贪心必最优。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '用计数 `open` 压缩单类型栈，$O(1)$ 空间一次结账',
      lead: '栈中只有同一种字符 `(`，只需整数 `open` 记录栈高：遇 `(` 则 `open++`；遇 `)` 若 `open > 0` 则 `open--`，否则 `need++`；最终返回 `need + open`。',
      formula: '\\text{Ans} = \\text{need} + \\text{open}_{\\text{end}}',
      formulaCaption: '`need` 记录必须前补的 `(` 个数，`open` 记录必须后补的 `)` 个数。',
      bullets: [
        '这正是 #301 删除无效括号第一阶段预算扫描 $(\\text{rmR}, \\text{rmL})$ 的插入版镜像。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '允许 `open` 跌为负数',
      detail: '若 `open` 跌成负值再与后续 `(` 抵消，会把 `")("` 误算成 $0$；必须在 `open == 0` 时单独计入 `need`。',
    },
    {
      label: '结尾忘记加 `open`',
      detail: '对于 `"((("`，`need` 始终为 $0$，全部待补次数都在残留的 `open` 里。',
    },
    {
      label: '过度使用显式栈',
      detail: '单种括号不需要存字符类型，用整型 `open` 即可将空间从 $O(n)$ 降至 $O(1)$。',
    },
  ],
  statement: {
    description: [
      '给你一个仅包含 `(` 和 `)` 的括号字符串 $s$，你可以在任意位置插入一个括号。',
      '返回为使结果字符串 $s$ 有效而必须添加的最少括号数。',
    ],
    examples: [
      { input: 's = "())"', output: '1' },
      { input: 's = "((("', output: '3' },
    ],
    constraints: ['$1 \\le s.\\text{length} \\le 1000$', '$s[i]$ 只包含 `(` 和 `)`'],
  },
  engine: 'stack',
  inputFields: [
    { key: 's', label: 's =', widthClass: 'w-36', placeholder: '())', maxLength: 12 },
  ],
  presets: [
    { id: 'ex1', label: '"())"', inputs: { s: '())' }, expectedReturn: '1' },
    { id: 'ex2', label: '"((("', inputs: { s: '(((' }, expectedReturn: '3' },
    { id: 'edge', label: '")("', inputs: { s: ')(' }, expectedReturn: '2' },
  ],
  invalidMessage: '请输入 1~12 个仅含 () 的字符。',
  codeSpecs: CODE_SPECS_921,
  generateTrace(inputs) {
    const s = (inputs.s ?? '').trim();
    if (s.length < 1 || s.length > 12 || !/^[()]+$/.test(s)) {
      return invalidFrame('请输入 $1 \\sim 12$ 个仅含 `(` 和 `)` 的字符串。');
    }
    const frames: V2TraceFrame[] = [];
    const st: number[] = [];
    let open = 0;
    let need = 0;

    frames.push(
      stackFrame(
        {
          stage: 'ENTRY',
          stageLabel: '入口',
          lineKey: 'entry',
          inlay: `s = "${s}"`,
          caption: `传入括号串 "${s}"，分别统计穿底缺口 \`need\` 与残留左括号 \`open\`。`,
          vars: [{ name: 's', value: `"${s}"`, changed: true, tone: 'sky' }],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_921, badges: [{ label: 'open', value: '0', tone: 'sky' }, { label: 'need', value: '0', tone: 'pink' }] }
      )
    );

    frames.push(
      stackFrame(
        {
          stage: 'INIT',
          stageLabel: '初始化',
          lineKey: 'init',
          inlay: 'open = 0, need = 0',
          caption: '初始化虚拟栈深 $\\text{open} = 0$ 与穿底计数 $\\text{need} = 0$。',
          vars: [
            { name: 'open', value: '0', changed: true },
            { name: 'need', value: '0', changed: true },
          ],
        },
        { s, activeIdx: -1, stack: [] },
        { legend: LEGEND_921, badges: [{ label: 'open', value: '0', tone: 'sky' }, { label: 'need', value: '0', tone: 'pink' }] }
      )
    );

    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') {
        open++;
        st.push(i);
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: '左括号入账',
              lineKey: 'pushOpen',
              inlay: `s[${i}]='(' → open = ${open}`,
              caption: `读到 $s[${i}] = \\text{'('}$，未匹配左括号数增至 $\\text{open} = ${open}$。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'open', value: String(open), changed: true, tone: 'sky' },
                { name: 'need', value: String(need) },
              ],
            },
            { s, activeIdx: i, stack: st },
            { legend: LEGEND_921, badges: [{ label: 'open', value: String(open), tone: 'sky' }, { label: 'need', value: String(need), tone: 'pink' }] }
          )
        );
      } else if (open > 0) {
        open--;
        const popped = st.pop()!;
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: '抵消配对',
              lineKey: 'matchPop',
              inlay: `s[${i}]=')' 配对 s[${popped}] → open = ${open}`,
              caption: `读到 $s[${i}] = \\text{')'}$，优先抵消最近未配对的 $s[${popped}] = \\text{'('}$，$\\text{open}$ 降至 $${open}$。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'sky' },
                { name: 'open', value: String(open), changed: true, tone: 'emerald' },
                { name: 'need', value: String(need) },
              ],
            },
            { s, activeIdx: i, stack: st, activeSpan: [popped, i], poppedIdx: popped },
            { legend: LEGEND_921, badges: [{ label: 'open', value: String(open), tone: 'sky' }, { label: 'need', value: String(need), tone: 'pink' }] }
          )
        );
      } else {
        need++;
        frames.push(
          stackFrame(
            {
              stage: 'ITER',
              stageLabel: '穿底计费',
              lineKey: 'missNeed',
              inlay: `s[${i}]=')' 无 '(' 可配 → need = ${need}`,
              caption: `读到 $s[${i}] = \\text{')'}$ 时 $\\text{open} = 0$，必须在其左侧补 $1$ 个 \`(\`，穿底计数 $\\text{need} = ${need}$。`,
              vars: [
                { name: 'i', value: String(i), changed: true, tone: 'pink' },
                { name: 'open', value: '0' },
                { name: 'need', value: String(need), changed: true, tone: 'pink' },
              ],
            },
            { s, activeIdx: i, stack: st, boundaryIdx: i },
            { legend: LEGEND_921, badges: [{ label: 'open', value: String(open), tone: 'sky' }, { label: 'need', value: String(need), tone: 'pink' }] }
          )
        );
      }
    }

    const ans = need + open;
    frames.push(
      stackFrame(
        {
          stage: 'RETURN',
          stageLabel: '返回',
          lineKey: 'return',
          inlay: `return need(${need}) + open(${open}) = ${ans}`,
          caption: `扫描完成：需补 $${need}$ 个 \`(\` 救穿底，补 $${open}$ 个 \`)\` 闭合残栈，最少共需添加 $${ans}$ 个括号。`,
          vars: [
            { name: 'need', value: String(need), tone: 'pink' },
            { name: 'open', value: String(open), tone: 'sky' },
            { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
          ],
          returnValue: String(ans),
        },
        { s, activeIdx: s.length, stack: st, isReturn: true },
        { legend: LEGEND_921, badges: [{ label: '最少添加', value: String(ans), tone: 'emerald' }] }
      )
    );

    return frames;
  },
};

export const STACK_PARENS_A_SPECS: V2ProblemSpec[] = [
  SPEC_20,
  SPEC_22,
  SPEC_301,
  SPEC_678,
  SPEC_856,
  SPEC_921,
];
