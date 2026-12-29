import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export const CODE_SPECS_32: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [5, 8, 12, 16],
    lineMap: {
      entry: 1,
      init: 2,
      pushOpen: 5,
      pop: 8,
      pushBoundary: 10,
      updateAns: 12,
      return: 16,
    },
    code: `func longestValidParentheses(s string) int {
    stack := []int{-1}
    ans := 0
    for i := 0; i < len(s); i++ {
        if s[i] == '(' {
            stack = append(stack, i)
        } else {
            stack = stack[:len(stack)-1]
            if len(stack) == 0 {
                stack = append(stack, i)
            } else {
                ans = max(ans, i-stack[len(stack)-1])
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
    breakpoints: [6, 8, 12, 13],
    lineMap: {
      entry: 2,
      init: 3,
      pushOpen: 6,
      pop: 8,
      pushBoundary: 10,
      updateAns: 12,
      return: 13,
    },
    code: `class Solution:
    def longestValidParentheses(self, s: str) -> int:
        stack = [-1]
        ans = 0
        for i, ch in enumerate(s):
            if ch == '(':
                stack.append(i)
            else:
                stack.pop()
                if not stack:
                    stack.append(i)
                else:
                    ans = max(ans, i - stack[-1])
        return ans`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [7, 10, 14, 17],
    lineMap: {
      entry: 3,
      init: 4,
      pushOpen: 7,
      pop: 10,
      pushBoundary: 12,
      updateAns: 14,
      return: 17,
    },
    code: `class Solution {
public:
    int longestValidParentheses(const string& s) {
        vector<int> st = {-1};
        int ans = 0;
        for (int i = 0; i < (int)s.size(); ++i) {
            if (s[i] == '(') {
                st.push_back(i);
            } else {
                st.pop_back();
                if (st.empty()) {
                    st.push_back(i);
                } else {
                    ans = max(ans, i - st.back());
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
    breakpoints: [7, 10, 14, 17],
    lineMap: {
      entry: 2,
      init: 3,
      pushOpen: 7,
      pop: 10,
      pushBoundary: 12,
      updateAns: 14,
      return: 17,
    },
    code: `class Solution {
    public int longestValidParentheses(String s) {
        Deque<Integer> st = new ArrayDeque<>();
        st.push(-1);
        int ans = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == '(') {
                st.push(i);
            } else {
                st.pop();
                if (st.isEmpty()) {
                    st.push(i);
                } else {
                    ans = Math.max(ans, i - st.peek());
                }
            }
        }
        return ans;
    }
}`,
  },
];

// Align exact pushOpen/pop lines across all 4 langs
CODE_SPECS_32[0].lineMap = { entry: 1, init: 2, pushOpen: 6, pop: 8, pushBoundary: 10, updateAns: 12, return: 16 };
CODE_SPECS_32[1].lineMap = { entry: 2, init: 3, pushOpen: 7, pop: 9, pushBoundary: 11, updateAns: 13, return: 14 };
CODE_SPECS_32[2].lineMap = { entry: 3, init: 4, pushOpen: 8, pop: 10, pushBoundary: 12, updateAns: 14, return: 17 };
CODE_SPECS_32[3].lineMap = { entry: 2, init: 4, pushOpen: 8, pop: 10, pushBoundary: 12, updateAns: 14, return: 17 };

export const PRESETS_32 = [')()())', '(()', '(()())', ')(()())('];

export interface Trace32Visual {
  s: string;
  i: number;
  stack: number[]; // bottom -> top; stack[0] is always the unmatched boundary sentinel
  activeSpan: [number, number] | null; // inclusive matched span (stackTop+1 .. i)
  bestSpan: [number, number] | null;
  boundaryIdx: number;
  ans: number;
  poppedIdx: number | null;
  action: 'idle' | 'push' | 'pop' | 'boundary' | 'match' | 'return';
  isReturn: boolean;
}

export interface Trace32Step {
  debug: DebuggerStep;
  visual: Trace32Visual;
}

export function isValidInput32(raw: string): boolean {
  return raw.length >= 1 && raw.length <= 10 && /^[()]+$/.test(raw);
}

export function generateTrace32(raw: string): Trace32Step[] {
  if (!isValidInput32(raw)) return [];
  const s = raw;
  const steps: Trace32Step[] = [];
  const stack: number[] = [-1];
  let ans = 0;
  let bestSpan: [number, number] | null = null;

  const fmtStack = () => `[${stack.join(', ')}]`;

  steps.push({
    debug: {
      stage: 'ENTRY',
      stageLabel: '入口',
      lineKey: 'entry',
      inlay: `s = "${s}" (n = ${s.length})`,
      caption: `传入括号串 "${s}"，准备用下标栈维护「最后一个未匹配右括号的边界位置」。`,
      vars: [
        { name: 's', value: `"${s}"`, changed: true, tone: 'sky' },
        { name: 'n', value: String(s.length) },
      ],
    },
    visual: {
      s,
      i: -1,
      stack: [...stack],
      activeSpan: null,
      bestSpan: null,
      boundaryIdx: -1,
      ans: 0,
      poppedIdx: null,
      action: 'idle',
      isReturn: false,
    },
  });

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '哨兵入栈',
      lineKey: 'init',
      inlay: 'stack = [-1], ans = 0',
      caption: '栈底压入虚拟边界哨兵 $-1$，保证开局完整匹配时长度公式 $i - \\text{stackTop}$ 统一成立。',
      vars: [
        { name: 'stack', value: '[-1]', changed: true, tone: 'pink' },
        { name: 'ans', value: '0', changed: true },
      ],
    },
    visual: {
      s,
      i: -1,
      stack: [...stack],
      activeSpan: null,
      bestSpan: null,
      boundaryIdx: -1,
      ans: 0,
      poppedIdx: null,
      action: 'idle',
      isReturn: false,
    },
  });

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') {
      stack.push(i);
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `i = ${i}`,
          lineKey: 'pushOpen',
          inlay: `s[${i}] == '(' → push(${i})`,
          caption: `读到左括号 $s[${i}] = \\text{'('}$，将其下标 $${i}$ 入栈等待后续右括号配对。`,
          vars: [
            { name: 'i', value: String(i), changed: true, tone: 'sky' },
            { name: 'stack', value: fmtStack(), changed: true, tone: 'sky' },
            { name: 'ans', value: String(ans) },
          ],
        },
        visual: {
          s,
          i,
          stack: [...stack],
          activeSpan: null,
          bestSpan: bestSpan ? [...bestSpan] : null,
          boundaryIdx: stack[0],
          ans,
          poppedIdx: null,
          action: 'push',
          isReturn: false,
        },
      });
    } else {
      const popped = stack.pop()!;
      steps.push({
        debug: {
          stage: 'ITER',
          stageLabel: `i = ${i}`,
          lineKey: 'pop',
          inlay: `s[${i}] == ')' → pop() = ${popped}`,
          caption: `读到右括号 $s[${i}] = \\text{')'}$，弹出栈顶下标 $${popped}$ 尝试完成配对。`,
          vars: [
            { name: 'i', value: String(i), changed: true, tone: 'sky' },
            { name: 'popped', value: String(popped), changed: true, tone: stack.length === 0 ? 'pink' : 'sky' },
            { name: 'stack', value: fmtStack(), changed: true },
            { name: 'ans', value: String(ans) },
          ],
        },
        visual: {
          s,
          i,
          stack: [...stack],
          activeSpan: null,
          bestSpan: bestSpan ? [...bestSpan] : null,
          boundaryIdx: stack.length > 0 ? stack[0] : i,
          ans,
          poppedIdx: popped,
          action: 'pop',
          isReturn: false,
        },
      });

      if (stack.length === 0) {
        stack.push(i);
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: '新边界',
            lineKey: 'pushBoundary',
            inlay: `栈空 → 压入新断点哨兵 ${i}`,
            caption: `刚才弹出的其实是旧边界哨兵，说明 $s[${i}] = \\text{')'}$ 无法匹配，压入 $${i}$ 作为新的断层哨兵！`,
            vars: [
              { name: 'i', value: String(i) },
              { name: 'stack', value: fmtStack(), changed: true, tone: 'pink' },
              { name: 'ans', value: String(ans) },
            ],
          },
          visual: {
            s,
            i,
            stack: [...stack],
            activeSpan: null,
            bestSpan: bestSpan ? [...bestSpan] : null,
            boundaryIdx: i,
            ans,
            poppedIdx: null,
            action: 'boundary',
            isReturn: false,
          },
        });
      } else {
        const top = stack[stack.length - 1];
        const span = i - top;
        const improved = span > ans;
        if (improved) {
          ans = span;
          bestSpan = [top + 1, i];
        }
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: '配对成功',
            lineKey: 'updateAns',
            inlay: `span = ${i} - (${top}) = ${span}${improved ? ' → 新最优' : ''}`,
            caption: improved
              ? `配对成功！以 $i = ${i}$ 结尾的最长合法区间为 $(${top}, ${i}]$，长度 $${span}$ 刷新最优解！`
              : `配对成功！区间 $(${top}, ${i}]$ 长度为 $${span} \\le ${ans}$，保持原最优。`,
            vars: [
              { name: 'i', value: String(i) },
              { name: 'top', value: String(top), tone: 'sky' },
              { name: 'span', value: String(span), changed: true, tone: 'sky' },
              { name: 'ans', value: String(ans), changed: improved, tone: 'emerald' },
            ],
          },
          visual: {
            s,
            i,
            stack: [...stack],
            activeSpan: [top + 1, i],
            bestSpan: bestSpan ? [...bestSpan] : null,
            boundaryIdx: stack[0],
            ans,
            poppedIdx: null,
            action: 'match',
            isReturn: false,
          },
        });
      }
    }
  }

  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回',
      lineKey: 'return',
      inlay: `return ${ans}`,
      caption: `扫描完成，最长有效括号子串长度为 $${ans}$。`,
      vars: [
        { name: 'stack', value: fmtStack() },
        { name: 'ans', value: String(ans), changed: true, tone: 'emerald' },
      ],
      returnValue: String(ans),
    },
    visual: {
      s,
      i: s.length,
      stack: [...stack],
      activeSpan: bestSpan ? [...bestSpan] : null,
      bestSpan: bestSpan ? [...bestSpan] : null,
      boundaryIdx: stack[0],
      ans,
      poppedIdx: null,
      action: 'return',
      isReturn: true,
    },
  });

  return steps;
}
