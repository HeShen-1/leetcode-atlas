import type { V2ProblemSpec, V2TraceFrame } from '../../types';
import type { ComponentBucket } from '../../../traces/trace1202';
import type { DagMaskEntry } from '../../../traces/trace3530';
import type {
  BitStripRow,
  LinearChipItem,
} from '../../../../components/flagships/engines/MathStateStage';
import {
  fmtBoolArray,
  fmtIntArray,
  fmtMatrix,
  makeInvalidFrame,
  mathVisual,
  parsePairs,
} from './helpers.ts';

// ============================================================================
// #2076 处理含限制条件的好友请求
// ============================================================================

export const spec2076: V2ProblemSpec = {
  id: 2076,
  archetype: '带禁边的在线并查集',
  triggerCue:
    '看到「按顺序处理好友合并请求，且若干限制对不能直接或间接成为朋友」，优先想到**在线并查集 + 逐请求扫描跨块禁边**：仅合并两块时检查 `{find(x), find(y)} == {ru, rv}`。',
  summary:
    '用并查集维护当前朋友圈连通块；处理请求 `(u, v)` 时若已同块直接返回 `true`，否则检查全部限制对是否恰好一端在 `ru`、另一端在 `rv`，无冲突才合并。',
  timeTex: 'O((n + R \\cdot F)\\alpha(n))',
  spaceTex: 'O(n)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '每来一条请求就试探加边再全图 BFS 检验为什么超时？',
      lead: '请求数 $R$ 与限制数 $F$ 均达 $10^3$：若每次试探加边后对每条限制都跑一遍全图 BFS 判断连通性，总耗时高达 $O(R \\cdot F \\cdot (n + R)) \\approx 10^9$。',
      bullets: [
        '一次合并只会把 `ru` 与 `rv` 两个连通块并成一块，其余连通块根本没有发生任何变化。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '连通性不变量：只需排查恰好跨在 $r_u$ 与 $r_v$ 之间的限制对',
      lead: '因为此前所有已批准请求都维持着「任意限制对两端不同块」的不变量，新请求 `(u, v)` 仅当某条限制 `[x, y]` 满足 `{find(x), find(y)} == {ru, rv}` 时才会导致冲突。',
      bullets: [
        '若 `find(u) == find(v)`，合并是空操作，不改变任何结构，必然安全返回 `true`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '先查全表禁边再决定是否 `union`，冲突时零副作用拒绝',
      lead: '逐条处理请求：取根 `ru = find(u), rv = find(v)`；不同块时扫描全部限制检查双向相等 `(fx==ru && fy==rv) || (fx==rv && fy==ru)`，全部通过才按秩合并并记录 `true`，否则拒绝且不改动并查集。',
      formula:
        '\\text{reject}(u,v) \\iff r_u \\ne r_v \\land \\exists (x,y) \\in \\text{restrictions},\\; \\{\\text{find}(x), \\text{find}(y)\\} = \\{r_u, r_v\\}',
      formulaCaption:
        '在 $R, F \\le 10^3$ 规模下，$O((n + R \\cdot F)\\alpha(n)) \\approx 10^6$，简洁且无回滚开销。',
      bullets: [
        '拒绝请求时不修改 `parent` 数组，因此完全省去可撤销并查集的回滚复杂度。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '漏掉限制对的对称方向检查',
      detail:
        '限制 `[x, y]` 无方向性，必须同时判断 `(fx == ru && fy == rv) || (fx == rv && fy == ru)`，且两侧都必须调用 `find` 比较根节点而非原编号。',
    },
    {
      label: '对已同块好友重复触发限制检查或误判失败',
      detail:
        '当 `ru == rv` 时两人本就属于同一朋友圈，合并为空操作，题面明确此时请求仍为 `true`。',
    },
    {
      label: '先合并再检验导致脏状态难以回滚',
      detail:
        '必须先完整扫完所有限制确认 `ok == true` 后才执行 `union(ru, rv)`。',
    },
  ],
  statement: {
    description: [
      '给你用户数 $n$（编号 $0 \\sim n-1$）、禁为好友的限制列表 `restrictions` 与按顺序到达的好友请求 `requests`。',
      '若接受请求 `[u, v]` 不会导致任何限制对成为直接或间接朋友，则请求成功并永久生效；否则拒绝。返回布尔结果数组。',
    ],
    examples: [
      { input: 'n = 3, restrictions = [[0,1]], requests = [[0,2],[2,1]]', output: '[true,false]', explanation: '批准 `(0,2)` 后，若再批准 `(2,1)` 会让 `0` 与 `1` 间接相连，故拒绝。' },
      { input: 'n = 5, restrictions = [[0,1],[1,2],[2,3]], requests = [[0,4],[1,2],[3,1],[3,4]]', output: '[true,false,true,false]', explanation: '请求 `(3,4)` 会把 `{0,4}` 与 `{1,3}` 合并，触发限制 `[0,1]`。' },
    ],
    constraints: ['$2 \\le n \\le 1000$', '$0 \\le \\text{restrictions.length} \\le 1000$', '$1 \\le \\text{requests.length} \\le 1000$'],
  },
  engine: 'graph-dsu',
  inputFields: [
    { key: 'n', label: 'n', widthClass: 'w-14', placeholder: '3', maxLength: 2 },
    { key: 'restrictions', label: '禁边', widthClass: 'w-40', placeholder: '0-1', maxLength: 40 },
    { key: 'requests', label: '请求', widthClass: 'w-44', placeholder: '0-2, 2-1', maxLength: 50 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 间接冲突', inputs: { n: '3', restrictions: '0-1', requests: '0-2, 2-1' }, expectedReturn: '[true,false]' },
    { id: 'ex2', label: '示例 2 · 反向传递', inputs: { n: '3', restrictions: '0-1', requests: '1-2, 0-2' }, expectedReturn: '[true,false]' },
    { id: 'ex3', label: '示例 3 · 5人多限制', inputs: { n: '5', restrictions: '0-1, 1-2, 2-3', requests: '0-4, 1-2, 3-1, 3-4' }, expectedReturn: '[true,false,true,false]' },
  ],
  invalidMessage: '请输入 2..7 的人数 n，以及合法边表（如 0-1, 1-2）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 13, 20, 25, 30],
      lineMap: {
        entry: 1,
        init: 3,
        sameRoot: 13,
        checkRestrict: 20,
        merge: 25,
        return: 30,
      },
      code: `func friendRequests(n int, restrictions [][]int, requests [][]int) []bool {
    parent, rnk := make([]int, n), make([]int, n)
    for i := range parent { parent[i] = i }
    var find func(int) int
    find = func(x int) int {
        for parent[x] != x { parent[x] = parent[parent[x]]; x = parent[x] }
        return x
    }
    ans := make([]bool, 0, len(requests))
    for _, req := range requests {
        ru, rv := find(req[0]), find(req[1])
        if ru == rv {
            ans = append(ans, true)
            continue
        }
        ok := true
        for _, rst := range restrictions {
            fx, fy := find(rst[0]), find(rst[1])
            if (fx == ru && fy == rv) || (fx == rv && fy == ru) {
                ok = false; break
            }
        }
        if ok {
            if rnk[ru] < rnk[rv] { ru, rv = rv, ru }
            parent[rv] = ru
            if rnk[ru] == rnk[rv] { rnk[ru]++ }
        }
        ans = append(ans, ok)
    }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [3, 12, 17, 20, 22],
      lineMap: {
        entry: 2,
        init: 3,
        sameRoot: 12,
        checkRestrict: 17,
        merge: 20,
        return: 22,
      },
      code: `class Solution:
    def friendRequests(self, n: int, restrictions: List[List[int]], requests: List[List[int]]) -> List[bool]:
        parent, rank = list(range(n)), [0] * n
        def find(x: int) -> int:
            while parent[x] != x:
                parent[x] = parent[parent[x]]; x = parent[x]
            return x
        ans = []
        for u, v in requests:
            ru, rv = find(u), find(v)
            if ru == rv:
                ans.append(True); continue
            ok = True
            for x, y in restrictions:
                fx, fy = find(x), find(y)
                if (fx == ru and fy == rv) or (fx == rv and fy == ru):
                    ok = False; break
            if ok:
                if rank[ru] < rank[rv]: ru, rv = rv, ru
                parent[rv] = ru; rank[ru] += (rank[ru] == rank[rv])
            ans.append(ok)
        return ans`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 13, 18, 23, 27],
      lineMap: {
        entry: 3,
        init: 5,
        sameRoot: 13,
        checkRestrict: 18,
        merge: 23,
        return: 27,
      },
      code: `class Solution {
public:
    vector<bool> friendRequests(int n, vector<vector<int>>& restrictions, vector<vector<int>>& requests) {
        vector<int> parent(n), rnk(n, 0);
        iota(parent.begin(), parent.end(), 0);
        auto find = [&](int x) {
            while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
            return x;
        };
        vector<bool> ans;
        for (auto& req : requests) {
            int ru = find(req[0]), rv = find(req[1]);
            if (ru == rv) { ans.push_back(true); continue; }
            bool ok = true;
            for (auto& rst : restrictions) {
                int fx = find(rst[0]), fy = find(rst[1]);
                if ((fx == ru && fy == rv) || (fx == rv && fy == ru)) {
                    ok = false; break;
                }
            }
            if (ok) {
                if (rnk[ru] < rnk[rv]) swap(ru, rv);
                parent[rv] = ru; if (rnk[ru] == rnk[rv]) ++rnk[ru];
            }
            ans.push_back(ok);
        }
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [4, 9, 15, 20, 24],
      lineMap: {
        entry: 2,
        init: 4,
        sameRoot: 9,
        checkRestrict: 15,
        merge: 20,
        return: 24,
      },
      code: `class Solution {
    public boolean[] friendRequests(int n, int[][] restrictions, int[][] requests) {
        int[] parent = new int[n], rank = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
        boolean[] ans = new boolean[requests.length];
        for (int j = 0; j < requests.length; j++) {
            int ru = find(parent, requests[j][0]), rv = find(parent, requests[j][1]);
            if (ru == rv) {
                ans[j] = true; continue;
            }
            boolean ok = true;
            for (int[] r : restrictions) {
                int fx = find(parent, r[0]), fy = find(parent, r[1]);
                if ((fx == ru && fy == rv) || (fx == rv && fy == ru)) {
                    ok = false; break;
                }
            }
            if (ok) {
                if (rank[ru] < rank[rv]) { int t = ru; ru = rv; rv = t; }
                parent[rv] = ru; if (rank[ru] == rank[rv]) rank[ru]++;
                ans[j] = true;
            }
        }
        return ans;
    }
    private int find(int[] p, int x) {
        while (p[x] != x) { p[x] = p[p[x]]; x = p[x]; }
        return x;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nRaw = (inputs.n ?? '').trim();
    if (!/^\d+$/.test(nRaw)) return makeInvalidFrame('请输入 $2 \\sim 7$ 的用户数 $n$。');
    const n = Number(nRaw);
    if (n < 2 || n > 7) return makeInvalidFrame('用户数 $n$ 需在 $2 \\sim 7$ 之间。');

    const restrictions = parsePairs(inputs.restrictions ?? '', { allowEmpty: true, maxPairs: 10, minVal: 0, maxVal: n - 1 });
    const requests = parsePairs(inputs.requests ?? '', { allowEmpty: false, maxPairs: 10, minVal: 0, maxVal: n - 1 });
    if (!restrictions || !requests) {
      return makeInvalidFrame('请输入合法的限制边与请求边（端点范围 $0 \\sim n-1$，如 `0-2, 2-1`）。');
    }

    const s = Array.from({ length: n }, (_, i) => String(i)).join('');
    const parent = Array.from({ length: n }, (_, i) => i);
    const rnk = Array(n).fill(0);
    const find = (x: number): number => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };
    const snapRoots = () => Array.from({ length: n }, (_, i) => find(i));
    const snapBuckets = (): ComponentBucket[] => {
      const m = new Map<number, number[]>();
      const roots = snapRoots();
      for (let i = 0; i < n; i++) {
        if (!m.has(roots[i])) m.set(roots[i], []);
        m.get(roots[i])!.push(i);
      }
      return Array.from(m.entries()).map(([root, indices]) => ({
        root,
        indices,
        chars: indices.map((i) => String(i)),
        sorted: true,
      }));
    };

    const acceptedPairs: [number, number][] = [];
    const ans: boolean[] = [];
    const rstLabel = restrictions.length ? restrictions.map(([x, y]) => `${x}≠${y}`).join(', ') : '无';
    const steps: V2TraceFrame[] = [];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n=${n}, 禁边 ${restrictions.length} 条, 请求 ${requests.length} 条`,
        caption: `读入 $${n}$ 位用户、$${restrictions.length}$ 条禁止关系（${rstLabel}）与 $${requests.length}$ 条顺序到达的好友请求。`,
        vars: [
          { name: 'n', value: String(n), changed: true },
          { name: 'restrictions', value: rstLabel },
          { name: 'requests', value: `${requests.length} 条` },
        ],
      },
      visual: {
        engine: 'graph-dsu',
        props: {
          s,
          pairs: [],
          phase: 'init',
          activeEdgeIdx: -1,
          parent: [...parent],
          roots: snapRoots(),
          buckets: snapBuckets(),
          activeRoot: null,
          resultChars: Array(n).fill(''),
          isReturn: false,
        },
      },
      badges: [{ label: '禁边', value: rstLabel, tone: 'pink' }],
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '初始化并查集',
        lineKey: 'init',
        inlay: `parent = [${parent.join(', ')}]`,
        caption: `初始化并查集：每位用户 $0 \\dots ${n - 1}$ 独立成块，任何限制对两端目前均分属不同连通块。`,
        vars: [{ name: 'parent', value: `[${parent.join(',')}]`, changed: true, tone: 'sky' }],
      },
      visual: {
        engine: 'graph-dsu',
        props: {
          s,
          pairs: [],
          phase: 'init',
          activeEdgeIdx: -1,
          parent: [...parent],
          roots: snapRoots(),
          buckets: snapBuckets(),
          activeRoot: null,
          resultChars: Array(n).fill(''),
          isReturn: false,
        },
      },
      badges: [
        { label: '禁边', value: rstLabel, tone: 'pink' },
        { label: 'ans', value: '[]', tone: 'neutral' },
      ],
    });

    for (let idx = 0; idx < requests.length; idx++) {
      const [u, v] = requests[idx];
      let ru = find(u);
      let rv = find(v);

      if (ru === rv) {
        ans.push(true);
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `请求 #${idx}: (${u},${v}) 已同块`,
            lineKey: 'sameRoot',
            inlay: `find(${u})=find(${v})=${ru} → true`,
            caption: `请求 #${idx} $(${u}, ${v})$：二者已在同一朋友圈（根 $${ru}$），合并为空操作，直接批准 \`true\`。`,
            vars: [
              { name: 'req', value: `(${u}, ${v})`, changed: true, tone: 'emerald' },
              { name: 'ru, rv', value: `${ru}, ${rv}` },
              { name: 'ans', value: fmtBoolArray(ans), changed: true, tone: 'emerald' },
            ],
          },
          visual: {
            engine: 'graph-dsu',
            props: {
              s,
              pairs: [...acceptedPairs],
              phase: 'group',
              activeEdgeIdx: acceptedPairs.length - 1,
              parent: [...parent],
              roots: snapRoots(),
              buckets: snapBuckets(),
              activeRoot: ru,
              resultChars: Array(n).fill(''),
              isReturn: false,
            },
          },
          badges: [
            { label: '禁边', value: rstLabel, tone: 'pink' },
            { label: 'ans', value: fmtBoolArray(ans), tone: 'emerald' },
          ],
        });
        continue;
      }

      let conflict: [number, number] | null = null;
      for (const [x, y] of restrictions) {
        const fx = find(x);
        const fy = find(y);
        if ((fx === ru && fy === rv) || (fx === rv && fy === ru)) {
          conflict = [x, y];
          break;
        }
      }

      if (conflict) {
        ans.push(false);
        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `请求 #${idx}: (${u},${v}) 拒绝 ✗`,
            lineKey: 'checkRestrict',
            inlay: `违反禁边 [${conflict[0]},${conflict[1]}] → false`,
            caption: `请求 #${idx} $(${u}, ${v})$（根 $${ru}$ 与 $${rv}$）：若合并会使限制对 $[${conflict[0]}, ${conflict[1]}]$ 落入同一连通块，拒绝并保持并查集不变。`,
            vars: [
              { name: 'req', value: `(${u}, ${v})`, changed: true, tone: 'pink' },
              { name: 'conflict', value: `[${conflict[0]}, ${conflict[1]}]`, changed: true, tone: 'pink' },
              { name: 'ans', value: fmtBoolArray(ans), changed: true, tone: 'pink' },
            ],
          },
          visual: {
            engine: 'graph-dsu',
            props: {
              s,
              pairs: [...acceptedPairs, [u, v]],
              phase: 'union',
              activeEdgeIdx: acceptedPairs.length,
              parent: [...parent],
              roots: snapRoots(),
              buckets: snapBuckets(),
              activeRoot: null,
              resultChars: Array(n).fill(''),
              isReturn: false,
            },
          },
          badges: [
            { label: '冲突禁边', value: `[${conflict[0]},${conflict[1]}]`, tone: 'pink' },
            { label: 'ans', value: fmtBoolArray(ans), tone: 'pink' },
          ],
        });
      } else {
        if (rnk[ru] < rnk[rv]) {
          const tmp = ru;
          ru = rv;
          rv = tmp;
        }
        parent[rv] = ru;
        if (rnk[ru] === rnk[rv]) rnk[ru]++;
        acceptedPairs.push([u, v]);
        ans.push(true);

        steps.push({
          debug: {
            stage: 'ITER',
            stageLabel: `请求 #${idx}: (${u},${v}) 批准 ✓`,
            lineKey: 'merge',
            inlay: `无跨块禁边 → union(${ru},${rv}), true`,
            caption: `请求 #${idx} $(${u}, ${v})$：遍历全部禁边均未横跨两块，安全执行按秩合并（根 $${rv} \\to ${ru}$）并记录 \`true\`。`,
            vars: [
              { name: 'req', value: `(${u}, ${v})`, changed: true, tone: 'emerald' },
              { name: 'parent', value: `[${parent.join(',')}]`, changed: true, tone: 'sky' },
              { name: 'ans', value: fmtBoolArray(ans), changed: true, tone: 'emerald' },
            ],
          },
          visual: {
            engine: 'graph-dsu',
            props: {
              s,
              pairs: [...acceptedPairs],
              phase: 'union',
              activeEdgeIdx: acceptedPairs.length - 1,
              parent: [...parent],
              roots: snapRoots(),
              buckets: snapBuckets(),
              activeRoot: ru,
              resultChars: Array(n).fill(''),
              isReturn: false,
            },
          },
          badges: [
            { label: '禁边', value: rstLabel, tone: 'pink' },
            { label: 'ans', value: fmtBoolArray(ans), tone: 'emerald' },
          ],
        });
      }
    }

    const ret = fmtBoolArray(ans);
    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回结果',
        lineKey: 'return',
        inlay: `return ${ret}`,
        caption: `全部 $${requests.length}$ 条好友请求处理完毕，最终判定结果为 \`${ret}\`。`,
        returnValue: ret,
        vars: [{ name: 'ans', value: ret, changed: true, tone: 'emerald' }],
      },
      visual: {
        engine: 'graph-dsu',
        props: {
          s,
          pairs: [...acceptedPairs],
          phase: 'return',
          activeEdgeIdx: acceptedPairs.length - 1,
          parent: [...parent],
          roots: snapRoots(),
          buckets: snapBuckets(),
          activeRoot: null,
          resultChars: s.split(''),
          isReturn: true,
        },
      },
      badges: [{ label: 'return', value: ret, tone: 'emerald' }],
    });

    return steps;
  },
};

// ============================================================================
// #2097 合法重新排列数对
// ============================================================================

export const spec2097: V2ProblemSpec = {
  id: 2097,
  archetype: '有向图欧拉路径（Hierholzer）',
  triggerCue:
    '看到「重排所有数对 `[u, v]` 使前一对终点等于后一对起点，且保证有解」，优先想到**数对即有向边 $\\implies$ 度数定起点 + 迭代 Hierholzer 后序逆转求欧拉路径**。',
  summary:
    '将每个 `[u, v]` 视作有向边 $u \\to v$，用哈希邻接表建图并找唯一满足 `out[u] == in[u] + 1` 的起点（欧拉回路则任取一点），以显式栈迭代删边做后序遍历，反转节点序列即得答案。',
  timeTex: 'O(E)',
  spaceTex: 'O(E)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '回溯全排列或随手贪心选边为什么会走入死胡同？',
      lead: '数对总数高达 $10^5$，全排列回溯是指数级 $O(E!)$；而贪心随便走可能提前钻进终点死胡同，把中间的环路孤立在后面无法补救。',
      bullets: [
        '例如 `[[1,2],[1,3],[2,1]]` 中若从 `1` 先走 `1→3`，就会在 `3` 处提前卡死，漏掉回路 `1→2→1`。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '翻译为欧拉路径：由出度减入度锁定唯一合法起点',
      lead: '把每个 `[u, v]` 看作有向边 $u \\to v$，合法重排等价于每条边恰好经过一次的**有向欧拉路径**。中间点一进一出必有 `out == in`，起点满足 `out == in + 1`（若全部相等则是欧拉回路，起点任取）。',
      bullets: [
        '数值上限 $10^9$ 但点数 $\\le 2E$，直接用哈希表建邻接表与度数表即可，无需离散化。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '迭代 Hierholzer：走边即删边，出边耗尽再后序入表并反转',
      lead: '维护显式栈 `stack = [start]`：若栈顶 `u` 仍有未走出的邻接边，表尾 $O(1)$ 弹出目标 `v` 入栈；若 `u` 出边耗尽则出栈写入 `path`。最终把 `path` 反转，相邻两点即构成合法数对序列。',
      formula:
        '\\text{start}:\\; \\text{out}(u) - \\text{in}(u) = 1 \\;(\\text{若无则任取}), \\qquad \\text{EulerPath} = \\text{reverse}(\\text{postOrder})',
      formulaCaption:
        '先撞到的死胡同最先进入后序数组，反转后恰好落到整条路径最末尾，中途分支回路自动无损焊接。',
      bullets: [
        '每条边入栈一次、出栈一次，显式迭代彻底规避 $10^5$ 链状图递归爆栈，时空均严格 $O(E)$。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '把 `pairs[0][0]` 直接当作起点',
      detail:
        '示例 1 中 `pairs[0] = [5, 1]` 而真正起点是 `11`（`out - in == 1`），跳过度数找起点会直接断链。',
    },
    {
      label: '递归 DFS 在 $10^5$ 链图上爆栈',
      detail:
        '必须使用显式栈实现迭代 Hierholzer，并从邻接表尾部 $O(1)$ 弹出删边。',
    },
    {
      label: '忘记反转 `path`',
      detail:
        '出边耗尽时记录的是逆序后序序列，返回前必须先反转 `path`，再两两配对 `[path[i], path[i+1]]`。',
    },
  ],
  statement: {
    description: [
      '给你一个下标从 $0$ 开始的二维整数数组 `pairs`，其中 `pairs[i] = [start_i, end_i]`。',
      '请重新排列 `pairs`，使对任意 $1 \\le i < \\text{pairs.length}$ 都满足 `end_{i-1} == start_i`（题目保证至少存在一个合法排列）。',
    ],
    examples: [
      { input: 'pairs = [[5,1],[4,5],[11,9],[9,4]]', output: '[[11,9],[9,4],[4,5],[5,1]]', explanation: '唯一起点 `11` 出度比入度多 $1$，串联成链 $11 \\to 9 \\to 4 \\to 5 \\to 1$。' },
      { input: 'pairs = [[1,2],[1,3],[2,1]]', output: '[[1,2],[2,1],[1,3]]', explanation: 'Hierholzer 先把死胡同 `3` 留在尾部，再把回路 `1→2→1` 焊到前面。' },
    ],
    constraints: ['$1 \\le \\text{pairs.length} \\le 10^5$', '$0 \\le \\text{start}_i, \\text{end}_i < 10^9$', '保证存在合法重排'],
  },
  engine: 'graph-dsu',
  inputFields: [
    { key: 'pairs', label: 'pairs', widthClass: 'w-72', placeholder: '5-1, 4-5, 11-9, 9-4', maxLength: 80 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 链式路径', inputs: { pairs: '5-1, 4-5, 11-9, 9-4' }, expectedReturn: '[[11,9],[9,4],[4,5],[5,1]]' },
    { id: 'ex2', label: '示例 2 · 欧拉回路', inputs: { pairs: '1-3, 3-2, 2-1' }, expectedReturn: '[[1,3],[3,2],[2,1]]' },
    { id: 'ex3', label: '示例 3 · 环+死胡同', inputs: { pairs: '1-2, 1-3, 2-1' }, expectedReturn: '[[1,2],[2,1],[1,3]]' },
  ],
  invalidMessage: '请输入 1..8 条合法有向数对（如 5-1, 4-5, 11-9, 9-4），且图须存在欧拉路径。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [5, 11, 18, 21, 28],
      lineMap: {
        entry: 1,
        build: 5,
        findStart: 11,
        pushEdge: 18,
        popNode: 21,
        return: 28,
      },
      code: `func validArrangement(pairs [][]int) [][]int {
    g := map[int][]int{}
    indeg, outdeg := map[int]int{}, map[int]int{}
    for _, p := range pairs {
        g[p[0]] = append(g[p[0]], p[1])
        outdeg[p[0]]++; indeg[p[1]]++
    }
    start := pairs[0][0]
    for u := range g {
        if outdeg[u] == indeg[u]+1 {
            start = u; break
        }
    }
    stack, path := []int{start}, []int{}
    for len(stack) > 0 {
        u := stack[len(stack)-1]
        if outs := g[u]; len(outs) > 0 {
            stack = append(stack, outs[len(outs)-1])
            g[u] = outs[:len(outs)-1]
        } else {
            path = append(path, u)
            stack = stack[:len(stack)-1]
        }
    }
    for i, j := 0, len(path)-1; i < j; i, j = i+1, j-1 { path[i], path[j] = path[j], path[i] }
    ans := make([][]int, 0, len(pairs))
    for i := 0; i+1 < len(path); i++ { ans = append(ans, []int{path[i], path[i+1]}) }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [5, 9, 14, 16, 18],
      lineMap: {
        entry: 2,
        build: 5,
        findStart: 9,
        pushEdge: 14,
        popNode: 16,
        return: 18,
      },
      code: `class Solution:
    def validArrangement(self, pairs: List[List[int]]) -> List[List[int]]:
        g, indeg, outdeg = defaultdict(list), defaultdict(int), defaultdict(int)
        for u, v in pairs:
            g[u].append(v); outdeg[u] += 1; indeg[v] += 1
        start = pairs[0][0]
        for u in g:
            if outdeg[u] == indeg[u] + 1:
                start = u; break
        stack, path = [start], []
        while stack:
            u = stack[-1]
            if g[u]:
                stack.append(g[u].pop())
            else:
                path.append(stack.pop())
        path.reverse()
        return [[path[i], path[i + 1]] for i in range(len(path) - 1)]`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [6, 9, 15, 18, 25],
      lineMap: {
        entry: 3,
        build: 6,
        findStart: 9,
        pushEdge: 15,
        popNode: 18,
        return: 25,
      },
      code: `class Solution {
public:
    vector<vector<int>> validArrangement(vector<vector<int>>& pairs) {
        unordered_map<int, vector<int>> g;
        unordered_map<int, int> indeg, outdeg;
        for (auto& p : pairs) { g[p[0]].push_back(p[1]); ++outdeg[p[0]]; ++indeg[p[1]]; }
        int start = pairs[0][0];
        for (auto& [u, _] : g)
            if (outdeg[u] == indeg[u] + 1) { start = u; break; }
        vector<int> st{start}, path;
        while (!st.empty()) {
            int u = st.back();
            auto it = g.find(u);
            if (it != g.end() && !it->second.empty()) {
                st.push_back(it->second.back());
                it->second.pop_back();
            } else {
                path.push_back(u);
                st.pop_back();
            }
        }
        reverse(path.begin(), path.end());
        vector<vector<int>> ans;
        for (size_t i = 0; i + 1 < path.size(); ++i) ans.push_back({path[i], path[i + 1]});
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [6, 11, 17, 19, 24],
      lineMap: {
        entry: 2,
        build: 6,
        findStart: 11,
        pushEdge: 17,
        popNode: 19,
        return: 24,
      },
      code: `class Solution {
    public int[][] validArrangement(int[][] pairs) {
        Map<Integer, Deque<Integer>> g = new HashMap<>();
        Map<Integer, Integer> indeg = new HashMap<>(), outdeg = new HashMap<>();
        for (int[] p : pairs) {
            g.computeIfAbsent(p[0], k -> new ArrayDeque<>()).push(p[1]);
            outdeg.merge(p[0], 1, Integer::sum); indeg.merge(p[1], 1, Integer::sum);
        }
        int start = pairs[0][0];
        for (int u : g.keySet())
            if (outdeg.get(u) == indeg.getOrDefault(u, 0) + 1) { start = u; break; }
        Deque<Integer> st = new ArrayDeque<>(); st.push(start);
        List<Integer> path = new ArrayList<>();
        while (!st.isEmpty()) {
            int u = st.peek();
            Deque<Integer> outs = g.get(u);
            if (outs != null && !outs.isEmpty()) st.push(outs.pop());
            else
                path.add(st.pop());
        }
        Collections.reverse(path);
        int[][] ans = new int[pairs.length][2];
        for (int i = 0; i + 1 < path.size(); i++) { ans[i][0] = path.get(i); ans[i][1] = path.get(i + 1); }
        return ans;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const pairs = parsePairs(inputs.pairs ?? '', { allowEmpty: false, maxPairs: 8, minVal: 0, maxVal: 999 });
    if (!pairs) return makeInvalidFrame('请输入 1..8 条合法有向边（如 `5-1, 4-5, 11-9, 9-4`）。');

    const g = new Map<number, number[]>();
    const indeg = new Map<number, number>();
    const outdeg = new Map<number, number>();
    const nodesSet = new Set<number>();
    for (const [u, v] of pairs) {
      if (!g.has(u)) g.set(u, []);
      g.get(u)!.push(v);
      outdeg.set(u, (outdeg.get(u) ?? 0) + 1);
      indeg.set(v, (indeg.get(v) ?? 0) + 1);
      nodesSet.add(u);
      nodesSet.add(v);
    }

    // Validate Eulerian path condition so invalid user inputs show error
    let startCandidates = 0;
    let endCandidates = 0;
    let start = pairs[0][0];
    for (const u of nodesSet) {
      const diff = (outdeg.get(u) ?? 0) - (indeg.get(u) ?? 0);
      if (diff === 1) {
        startCandidates++;
        start = u;
      } else if (diff === -1) {
        endCandidates++;
      } else if (diff !== 0) {
        return makeInvalidFrame('该有向图不满足欧拉路径度数条件，请调整数对。');
      }
    }
    if (!((startCandidates === 0 && endCandidates === 0) || (startCandidates === 1 && endCandidates === 1))) {
      return makeInvalidFrame('该有向图不满足欧拉路径度数条件，请调整数对。');
    }

    const steps: V2TraceFrame[] = [];
    const degSummary = Array.from(nodesSet)
      .sort((a, b) => a - b)
      .map((u) => `${u}:(${outdeg.get(u) ?? 0}-${indeg.get(u) ?? 0})`)
      .join(' ');

    const remEdgeSummary = () => {
      const list: string[] = [];
      for (const [u, outs] of g.entries()) {
        for (const v of outs) list.push(`${u}→${v}`);
      }
      return list.length > 0 ? list.join(', ') : '空';
    };

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `pairs: ${pairs.length} 条有向边`,
        caption: `读入 $${pairs.length}$ 条数对，将每个 $[u, v]$ 建模为有向边 $u \\to v$，目标寻找经过全部边的欧拉路径。`,
        vars: [{ name: 'E', value: String(pairs.length), changed: true, tone: 'sky' }],
      },
      visual: mathVisual({
        equationLabel: '有向边输入',
        equationTex: `E = ${pairs.length}, \\quad |V| = ${nodesSet.size}`,
        sequence: pairs.map(([u, v], i) => ({ value: `${u}→${v}`, sub: `#${i}`, tone: 'sky' })),
      }),
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '建图与统计出入度',
        lineKey: 'build',
        inlay: `out-in: ${degSummary}`,
        caption: `构建哈希邻接表并计算每个节点的出度与入度差 $d(u) = \\text{out}(u) - \\text{in}(u)$。`,
        vars: [
          { name: 'nodes', value: String(nodesSet.size), changed: true },
          { name: 'out-in', value: degSummary, changed: true, tone: 'sky' },
        ],
      },
      visual: mathVisual({
        equationLabel: '节点度数差 d(u) = out - in',
        equationTex: 'd(u) = \\text{out}(u) - \\text{in}(u)',
        sequence: Array.from(nodesSet)
          .sort((a, b) => a - b)
          .map((u) => {
            const d = (outdeg.get(u) ?? 0) - (indeg.get(u) ?? 0);
            return {
              value: String(u),
              sub: `d=${d > 0 ? '+' + d : d}`,
              tone: d === 1 ? 'emerald' : d === -1 ? 'pink' : 'neutral',
              pointer: d === 1 ? '起点' : d === -1 ? '终点' : undefined,
            };
          }),
        cards: [{ label: '剩余边', value: remEdgeSummary(), tone: 'sky' }],
      }),
    });

    steps.push({
      debug: {
        stage: 'PHASE1',
        stageLabel: '锁定欧拉起点',
        lineKey: 'findStart',
        inlay: `start = ${start}`,
        caption:
          startCandidates === 1
            ? `发现唯一满足 $\\text{out}(u) = \\text{in}(u) + 1$ 的节点 $${start}$，锁定为欧拉路径起点并压入显式栈。`
            : `所有节点出入度完全平衡（欧拉回路），任选首个出边起点 $${start}$ 压入显式栈。`,
        vars: [
          { name: 'start', value: String(start), changed: true, tone: 'emerald' },
          { name: 'stack', value: `[${start}]`, changed: true, tone: 'sky' },
        ],
      },
      visual: mathVisual({
        equationLabel: '锁定起点并初始化栈',
        equationTex: `\\text{start} = ${start}, \\quad \\text{stack} = [${start}]`,
        sequence: [{ value: String(start), sub: 'stack[0]', tone: 'emerald', pointer: 'top' }],
        cards: [
          { label: '欧拉形态', value: startCandidates === 1 ? '欧拉路径' : '欧拉回路', tone: 'sky' },
          { label: '剩余边', value: remEdgeSummary(), tone: 'neutral' },
        ],
      }),
    });

    const stack: number[] = [start];
    const path: number[] = [];

    while (stack.length > 0) {
      const u = stack[stack.length - 1];
      const outs = g.get(u);
      if (outs && outs.length > 0) {
        const v = outs.pop()!;
        stack.push(v);
        steps.push({
          debug: {
            stage: 'PHASE2',
            stageLabel: `走边 ${u}→${v}`,
            lineKey: 'pushEdge',
            inlay: `删边 ${u}→${v}, push(${v})`,
            caption: `栈顶 $${u}$ 仍有未走出的边，表尾弹出并删除有向边 $${u} \\to ${v}$，将 $${v}$ 压栈继续深搜。`,
            vars: [
              { name: 'edge', value: `${u} → ${v}`, changed: true, tone: 'sky' },
              { name: 'stack', value: `[${stack.join(',')}]`, changed: true, tone: 'sky' },
              { name: 'path(后序)', value: `[${path.join(',')}]` },
            ],
          },
          visual: mathVisual({
            equationLabel: 'Hierholzer 走边删边',
            equationTex: `\\text{pop } (${u} \\to ${v}),\\quad \\text{stack.push}(${v})`,
            sequence: stack.map((node, i) => ({
              value: String(node),
              sub: `stk[${i}]`,
              tone: i === stack.length - 1 ? 'sky' : 'neutral',
              pointer: i === stack.length - 1 ? 'top' : undefined,
            })),
            cards: [
              { label: '剩余边', value: remEdgeSummary(), tone: 'neutral' },
              { label: '后序 path', value: `[${path.join(', ')}]`, tone: 'emerald' },
            ],
          }),
        });
      } else {
        stack.pop();
        path.push(u);
        steps.push({
          debug: {
            stage: 'PHASE2',
            stageLabel: `后序出栈 ${u}`,
            lineKey: 'popNode',
            inlay: `g[${u}] 空 → path.push(${u})`,
            caption: `栈顶 $${u}$ 的所有出边已耗尽，弹出 $${u}$ 并追加到后序序列 \`path = [${path.join(', ')}]\`。`,
            vars: [
              { name: 'pop', value: String(u), changed: true, tone: 'emerald' },
              { name: 'stack', value: `[${stack.join(',')}]`, changed: true },
              { name: 'path(后序)', value: `[${path.join(',')}]`, changed: true, tone: 'emerald' },
            ],
          },
          visual: mathVisual({
            equationLabel: '出边耗尽 → 后序记录',
            equationTex: `g[${u}] = \\varnothing \\implies \\text{path.push}(${u})`,
            sequence: (stack.length > 0 ? stack : path).map((node, i, arr) => ({
              value: String(node),
              sub: stack.length > 0 ? `stk[${i}]` : `post[${i}]`,
              tone: stack.length > 0 ? (i === arr.length - 1 ? 'sky' : 'neutral') : 'emerald',
              pointer: i === arr.length - 1 ? (stack.length > 0 ? 'top' : '最新') : undefined,
            })),
            cards: [
              { label: '剩余边', value: remEdgeSummary(), tone: 'neutral' },
              { label: '后序 path', value: `[${path.join(', ')}]`, tone: 'emerald' },
            ],
          }),
        });
      }
    }

    if (path.length !== pairs.length + 1) {
      return makeInvalidFrame('输入边集不连通，无法用一条欧拉路径覆盖所有数对。');
    }

    path.reverse();
    const ansPairs: [number, number][] = [];
    for (let i = 0; i + 1 < path.length; i++) ansPairs.push([path[i], path[i + 1]]);
    const ret = fmtMatrix(ansPairs);

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '逆转并返回数对',
        lineKey: 'return',
        inlay: `reverse → [${path.join('→')}]`,
        caption: `将后序序列反转为 $[${path.join(' \\to ')}]$，相邻节点两两配对得合法排列 \`${ret}\`。`,
        returnValue: ret,
        vars: [
          { name: 'order', value: `[${path.join('→')}]`, tone: 'emerald' },
          { name: 'ans', value: ret, changed: true, tone: 'emerald' },
        ],
      },
      visual: mathVisual({
        equationLabel: '逆后序 = 欧拉路径',
        equationTex: `${path.join(' \\to ')}`,
        sequence: ansPairs.map(([u, v], i) => ({
          value: `${u}→${v}`,
          sub: `ans[${i}]`,
          tone: 'emerald',
        })),
        cards: [
          { label: '节点序列', value: path.join(' → '), tone: 'emerald' },
          { label: '边数核验', value: `${ansPairs.length} / ${pairs.length}`, tone: 'emerald' },
        ],
        isReturn: true,
      }),
      badges: [{ label: '边数', value: String(ansPairs.length), tone: 'emerald' }],
    });

    return steps;
  },
};

// ============================================================================
// #3310 移除可疑的方法
// ============================================================================

export const spec3310: V2ProblemSpec = {
  id: 3310,
  archetype: '有向图可达性与入边校验',
  triggerCue:
    '看到「从故障节点 $k$ 出发直接或间接调用的全部节点都可疑，但若存在外部节点调用任意可疑节点则一个都不能删」，优先想到**两步有向图判定：DFS 标记可达集 $S$ + 扫描全边检查外部入边**。',
  summary:
    '构建有向调用图，先从 $k$ 迭代 DFS 标出全部可疑方法集合 $S$；再扫描所有调用边 `[a, b]`，若存在 `a ∉ S && b ∈ S` 则返回全部方法 `[0..n-1]`，否则返回非可疑补集。',
  timeTex: 'O(n + m)',
  spaceTex: 'O(n + m)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '逐个尝试删除可疑方法并检查依赖为什么搞复杂了？',
      lead: '题面规则是「要么**整体移除全部**可疑方法，要么**一个都不移除**」，不需要做增量拓扑剥离或回溯试探，只需一次性算出完整可疑集合再做全局校验。',
      bullets: [
        '用递归 DFS 在 $n \\le 10^5$ 链状调用图上容易爆栈，改用显式栈迭代更安全。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '拆成两个正交子问题：可达传播集 + 外部引用判定',
      lead: '第一步只看从 $k$ 沿出边能到达哪些点，形成可疑集合 $S$；第二步无需反转建图，直接线性遍历原 `invocations` 边表检查是否存在从 $S$ 外指向 $S$ 内的边。',
      bullets: [
        '只要找到任意一条 `a ∉ S` 且 `b ∈ S` 的调用边，就可以立即短路返回全集 `[0, 1, ..., n-1]`。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '线性两次扫描：$O(n + m)$ 精准产出保留列表',
      lead: '建邻接表 `g[a].push(b)`，显式栈 DFS 标记 `suspicious[k..]`；遍历全部边检查 `suspicious[b] && !suspicious[a]`，命中则全保留，否则收集所有 `!suspicious[i]`。',
      formula:
        '\\text{ans} = \\begin{cases} [0, 1, \\dots, n-1], & \\exists (a \\to b):\\; a \\notin S \\land b \\in S \\\\ \\{i \\mid i \\notin S\\}, & \\text{otherwise} \\end{cases}',
      formulaCaption:
        '每个节点与每条边至多访问常数次，总时间与空间复杂度均为 $O(n + m)$。',
      bullets: [
        '当全部 $n$ 个节点都可疑时不存在外部调用者，自然可以全部移除并返回空数组 `[]`。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '把外部调用条件写反成 `suspicious[a] && !suspicious[b]`',
      detail:
        '可疑方法 `a` 调用的任何方法 `b` 必然已被 DFS 标为可疑，不存在 `a ∈ S, b ∉ S`；要拦截的是**外部正常方法 `a ∉ S` 调用可疑方法 `b ∈ S`**。',
    },
    {
      label: '忘记把起点 $k$ 自身标为可疑',
      detail:
        '即使 `k` 没有任何出边，$k$ 本身依然在可疑集合 $S$ 中，初始化时必须置 `suspicious[k] = true`。',
    },
    {
      label: '误把无法移除时返回空数组',
      detail:
        '发现外部调用时「一个都不能移除」，应当返回全部方法 `[0, 1, ..., n-1]`，而不是 `[]`。',
    },
  ],
  statement: {
    description: [
      '项目包含 $n$ 个方法（编号 $0 \\sim n-1$），有向调用列表 `invocations[i] = [a, b]` 表示方法 `a` 调用方法 `b`。',
      '方法 `k` 及其直接或间接调用的全部方法为可疑方法。只有当没有任何非可疑方法调用可疑方法时才可整体移除全部可疑方法。返回剩余方法数组。',
    ],
    examples: [
      { input: 'n = 4, k = 1, invocations = [[1,2],[0,1],[3,2]]', output: '[0,1,2,3]', explanation: '可疑集 `{1, 2}` 被外部方法 `0`、`3` 调用，无法移除任何方法。' },
      { input: 'n = 5, k = 0, invocations = [[1,2],[0,2],[0,1],[3,4]]', output: '[3,4]', explanation: '可疑集 `{0, 1, 2}` 无外部入边，全部移除后剩 `[3, 4]`。' },
    ],
    constraints: ['$1 \\le n \\le 10^5$', '$0 \\le k < n$', '$0 \\le \\text{invocations.length} \\le 2 \\times 10^5$'],
  },
  engine: 'graph-dsu',
  inputFields: [
    { key: 'n', label: 'n', widthClass: 'w-14', placeholder: '4', maxLength: 2 },
    { key: 'k', label: 'k', widthClass: 'w-14', placeholder: '1', maxLength: 2 },
    { key: 'invocations', label: '调用边', widthClass: 'w-56', placeholder: '1-2, 0-1, 3-2', maxLength: 60 },
  ],
  presets: [
    { id: 'ex1', label: '示例 1 · 外部引用阻塞', inputs: { n: '4', k: '1', invocations: '1-2, 0-1, 3-2' }, expectedReturn: '[0,1,2,3]' },
    { id: 'ex2', label: '示例 2 · 孤立可删', inputs: { n: '5', k: '0', invocations: '1-2, 0-2, 0-1, 3-4' }, expectedReturn: '[3,4]' },
    { id: 'ex3', label: '示例 3 · 全部可疑全删', inputs: { n: '3', k: '2', invocations: '1-2, 0-1, 2-0' }, expectedReturn: '[]' },
  ],
  invalidMessage: '请输入合法节点数 n（1..8）、起点 k（0..n-1）及有向调用边（如 1-2, 0-1, 3-2）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [3, 11, 16, 19, 26],
      lineMap: {
        entry: 1,
        build: 3,
        dfs: 11,
        checkEdge: 16,
        returnAll: 19,
        returnFiltered: 26,
      },
      code: `func remainingMethods(n int, k int, invocations [][]int) []int {
    g := make([][]int, n)
    for _, e := range invocations { g[e[0]] = append(g[e[0]], e[1]) }
    susp := make([]bool, n)
    stack := []int{k}
    susp[k] = true
    for len(stack) > 0 {
        u := stack[len(stack)-1]; stack = stack[:len(stack)-1]
        for _, v := range g[u] {
            if !susp[v] {
                susp[v] = true; stack = append(stack, v)
            }
        }
    }
    for _, e := range invocations {
        if susp[e[1]] && !susp[e[0]] {
            all := make([]int, n)
            for i := range all { all[i] = i }
            return all
        }
    }
    res := []int{}
    for i := 0; i < n; i++ {
        if !susp[i] { res = append(res, i) }
    }
    return res
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [4, 11, 13, 14, 15],
      lineMap: {
        entry: 2,
        build: 4,
        dfs: 11,
        checkEdge: 13,
        returnAll: 14,
        returnFiltered: 15,
      },
      code: `class Solution:
    def remainingMethods(self, n: int, k: int, invocations: List[List[int]]) -> List[int]:
        g = [[] for _ in range(n)]
        for a, b in invocations: g[a].append(b)
        susp = [False] * n
        stack, susp[k] = [k], True
        while stack:
            u = stack.pop()
            for v in g[u]:
                if not susp[v]:
                    susp[v] = True; stack.append(v)
        for a, b in invocations:
            if susp[b] and not susp[a]:
                return list(range(n))
        return [i for i in range(n) if not susp[i]]`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 11, 14, 16, 22],
      lineMap: {
        entry: 3,
        build: 5,
        dfs: 11,
        checkEdge: 14,
        returnAll: 16,
        returnFiltered: 22,
      },
      code: `class Solution {
public:
    vector<int> remainingMethods(int n, int k, vector<vector<int>>& invocations) {
        vector<vector<int>> g(n);
        for (auto& e : invocations) g[e[0]].push_back(e[1]);
        vector<char> susp(n, 0);
        vector<int> stk{k}; susp[k] = 1;
        while (!stk.empty()) {
            int u = stk.back(); stk.pop_back();
            for (int v : g[u])
                if (!susp[v]) { susp[v] = 1; stk.push_back(v); }
        }
        for (auto& e : invocations) {
            if (susp[e[1]] && !susp[e[0]]) {
                vector<int> all(n); iota(all.begin(), all.end(), 0);
                return all;
            }
        }
        vector<int> res;
        for (int i = 0; i < n; ++i)
            if (!susp[i]) res.push_back(i);
        return res;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [5, 11, 14, 17, 23],
      lineMap: {
        entry: 2,
        build: 5,
        dfs: 11,
        checkEdge: 14,
        returnAll: 17,
        returnFiltered: 23,
      },
      code: `class Solution {
    public List<Integer> remainingMethods(int n, int k, int[][] invocations) {
        List<List<Integer>> g = new ArrayList<>();
        for (int i = 0; i < n; i++) g.add(new ArrayList<>());
        for (int[] e : invocations) g.get(e[0]).add(e[1]);
        boolean[] susp = new boolean[n];
        Deque<Integer> st = new ArrayDeque<>(); st.push(k); susp[k] = true;
        while (!st.isEmpty()) {
            int u = st.pop();
            for (int v : g.get(u))
                if (!susp[v]) { susp[v] = true; st.push(v); }
        }
        for (int[] e : invocations) {
            if (susp[e[1]] && !susp[e[0]]) {
                List<Integer> all = new ArrayList<>(n);
                for (int i = 0; i < n; i++) all.add(i);
                return all;
            }
        }
        List<Integer> res = new ArrayList<>();
        for (int i = 0; i < n; i++)
            if (!susp[i]) res.add(i);
        return res;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const nRaw = (inputs.n ?? '').trim();
    const kRaw = (inputs.k ?? '').trim();
    if (!/^\d+$/.test(nRaw) || !/^\d+$/.test(kRaw)) return makeInvalidFrame('请输入合法的整数 $n$ 与 $k$。');
    const n = Number(nRaw);
    const k = Number(kRaw);
    if (n < 1 || n > 8 || k < 0 || k >= n) return makeInvalidFrame('要求 $1 \\le n \\le 8$ 且 $0 \\le k < n$。');

    const edges = parsePairs(inputs.invocations ?? '', { allowEmpty: true, maxPairs: 12, minVal: 0, maxVal: n - 1 });
    if (!edges) return makeInvalidFrame('请输入合法有向调用边（端点在 $0 \\sim n-1$，如 `1-2, 0-1, 3-2`）。');

    const g: number[][] = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) g[a].push(b);

    const susp = Array(n).fill(false);
    const steps: V2TraceFrame[] = [];

    const makeSeq = (activeNode: number | null, extEdge: [number, number] | null = null): LinearChipItem[] =>
      Array.from({ length: n }, (_, i) => {
        const isExtSrc = extEdge !== null && extEdge[0] === i;
        const isExtDst = extEdge !== null && extEdge[1] === i;
        return {
          value: String(i),
          sub: isExtSrc ? '外部调用!' : isExtDst ? '被外部引用' : susp[i] ? '可疑' : '正常',
          tone: isExtSrc || isExtDst ? 'pink' : i === activeNode ? 'sky' : susp[i] ? 'pink' : 'emerald',
          pointer: i === activeNode ? (i === k ? '起点 k' : 'u') : isExtSrc ? 'a∉S' : isExtDst ? 'b∈S' : undefined,
        };
      });

    const makeBitRow = (): BitStripRow[] => [
      {
        label: 'susp[]',
        bits: susp.map((v) => (v ? '1' : '0')).join(''),
        highlightIndices: susp.map((v, i) => (v ? i : -1)).filter((i) => i >= 0),
        tone: 'pink',
        note: `|S|=${susp.filter(Boolean).length}`,
      },
    ];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n=${n}, k=${k}, m=${edges.length}`,
        caption: `读入 $${n}$ 个方法、故障起点 $k = ${k}$ 与 $${edges.length}$ 条有向调用边，准备两阶段标记并检验外部入边。`,
        vars: [
          { name: 'n', value: String(n), changed: true },
          { name: 'k', value: String(k), changed: true, tone: 'pink' },
          { name: 'edges', value: `${edges.length} 条` },
        ],
      },
      visual: mathVisual({
        equationLabel: '有向调用图输入',
        equationTex: `n=${n},\\; k=${k},\\; m=${edges.length}`,
        sequence: makeSeq(k),
      }),
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '构建邻接表',
        lineKey: 'build',
        inlay: `g 含 ${edges.length} 条出边`,
        caption: `建立邻接表 \`g\`，并从起点 $k = ${k}$ 出发将 $k$ 标为可疑压入显式栈，开始传播标记。`,
        vars: [
          { name: 'stack', value: `[${k}]`, changed: true, tone: 'sky' },
          { name: `susp[${k}]`, value: 'true', changed: true, tone: 'pink' },
        ],
      },
      visual: mathVisual({
        equationLabel: '阶段 1 · 从 k 传播可疑标记',
        equationTex: `S_0 = \\{${k}\\}, \\quad \\text{沿出边 DFS 扩充可疑集 } S`,
        bitRows: makeBitRow(),
        sequence: makeSeq(k),
        cards: [{ label: '调用边表', value: edges.map(([a, b]) => `${a}→${b}`).join(', ') || '空', tone: 'neutral' }],
      }),
    });

    susp[k] = true;
    const stack = [k];
    while (stack.length > 0) {
      const u = stack.pop()!;
      const newlyMarked: number[] = [];
      for (const v of g[u]) {
        if (!susp[v]) {
          susp[v] = true;
          stack.push(v);
          newlyMarked.push(v);
        }
      }
      steps.push({
        debug: {
          stage: 'PHASE1',
          stageLabel: `DFS 展开方法 ${u}`,
          lineKey: 'dfs',
          inlay: newlyMarked.length > 0 ? `${u} 传染 [${newlyMarked.join(',')}]` : `${u} 无新增可疑后继`,
          caption:
            newlyMarked.length > 0
              ? `出栈可疑方法 $${u}$，沿出边新标记 $[${newlyMarked.join(', ')}]$ 为可疑并入栈。`
              : `出栈可疑方法 $${u}$，其所有调用目标均已标记或无出边。`,
          vars: [
            { name: 'u', value: String(u), changed: true, tone: 'sky' },
            { name: 'newSusp', value: `[${newlyMarked.join(',')}]`, changed: newlyMarked.length > 0, tone: 'pink' },
            { name: 'S', value: `{${susp.map((v, i) => (v ? i : -1)).filter((i) => i >= 0).join(',')}}`, tone: 'pink' },
          ],
        },
        visual: mathVisual({
          equationLabel: `阶段 1 · 展开可疑节点 ${u}`,
          equationTex: `S = \\{${susp.map((v, i) => (v ? i : -1)).filter((i) => i >= 0).join(', ')}\\}`,
          bitRows: makeBitRow(),
          sequence: makeSeq(u),
          cards: [
            { label: '当前节点 u', value: String(u), tone: 'sky' },
            { label: '剩余栈', value: `[${stack.join(', ')}]`, tone: 'neutral' },
            { label: '可疑集 |S|', value: String(susp.filter(Boolean).length), tone: 'pink' },
          ],
        }),
      });
    }

    // Phase 2: check external incoming edges
    let blocker: [number, number] | null = null;
    for (const [a, b] of edges) {
      if (susp[b] && !susp[a]) {
        blocker = [a, b];
        break;
      }
    }

    steps.push({
      debug: {
        stage: 'PHASE2',
        stageLabel: blocker ? '发现外部调用!' : '无外部调用 ✓',
        lineKey: 'checkEdge',
        inlay: blocker ? `阻断边 ${blocker[0]}→${blocker[1]}` : '全边安全，可整体移除 S',
        caption: blocker
          ? `阶段 2 扫描调用边：发现非可疑方法 $${blocker[0]} \\notin S$ 调用了可疑方法 $${blocker[1]} \\in S$，触发阻断，无法移除任何方法！`
          : `阶段 2 扫描全部 $${edges.length}$ 条调用边：没有任何外部方法调用可疑集合 $S$，可以安全整体移除 $S$。`,
        vars: [
          { name: 'blocker', value: blocker ? `${blocker[0]}→${blocker[1]}` : '无', changed: true, tone: blocker ? 'pink' : 'emerald' },
          { name: 'canRemove', value: String(!blocker), changed: true, tone: blocker ? 'pink' : 'emerald' },
        ],
      },
      visual: mathVisual({
        equationLabel: '阶段 2 · 外部入边校验',
        equationTex: blocker
          ? `${blocker[0]} \\notin S \\land ${blocker[1]} \\in S \\implies \\text{不可移除}`
          : '\\forall (a \\to b):\\; b \\in S \\implies a \\in S \\;(\\text{可整体移除})',
        bitRows: makeBitRow(),
        sequence: makeSeq(null, blocker),
        cards: [
          { label: '可疑集 S', value: `{${susp.map((v, i) => (v ? i : -1)).filter((i) => i >= 0).join(',')}}`, tone: 'pink' },
          { label: '外部阻断边', value: blocker ? `${blocker[0]} → ${blocker[1]}` : '无', tone: blocker ? 'pink' : 'emerald' },
        ],
      }),
    });

    const ans = blocker
      ? Array.from({ length: n }, (_, i) => i)
      : Array.from({ length: n }, (_, i) => i).filter((i) => !susp[i]);
    const ret = fmtIntArray(ans);

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: blocker ? '返回全部方法' : '返回剩余方法',
        lineKey: blocker ? 'returnAll' : 'returnFiltered',
        inlay: `return ${ret}`,
        caption: blocker
          ? `因存在外部调用边 $${blocker[0]} \\to ${blocker[1]}$，保留全部方法返回 \`${ret}\`。`
          : `成功移除全部可疑方法，剩余安全方法列表为 \`${ret}\`。`,
        returnValue: ret,
        vars: [{ name: 'ans', value: ret, changed: true, tone: 'emerald' }],
      },
      visual: mathVisual({
        equationLabel: '最终保留方法',
        equationTex: `\\text{return } ${ret}`,
        bitRows: makeBitRow(),
        sequence: Array.from({ length: n }, (_, i) => {
          const kept = ans.includes(i);
          return {
            value: String(i),
            sub: kept ? '保留' : '已移除',
            tone: kept ? 'emerald' : 'pink',
          };
        }),
        cards: [
          { label: '移除状态', value: blocker ? '无法移除 (全保留)' : `已移除 ${n - ans.length} 个`, tone: blocker ? 'pink' : 'emerald' },
          { label: '剩余方法', value: ret, tone: 'emerald' },
        ],
        isReturn: true,
      }),
      badges: [{ label: 'return', value: ret, tone: 'emerald' }],
    });

    return steps;
  },
};

// ============================================================================
// #1203 项目管理
// ============================================================================

interface Preset1203Data {
  n: number;
  m: number;
  group: number[];
  beforeItems: number[][];
}

function parse1203(inputs: Record<string, string>): Preset1203Data | null {
  const mRaw = (inputs.m ?? '').trim();
  const groupRaw = (inputs.group ?? '').trim();
  const beforeRaw = (inputs.before ?? '').trim();
  if (!/^\d+$/.test(mRaw)) return null;
  const m = Number(mRaw);
  if (m < 1 || m > 6) return null;

  const groupTokens = groupRaw
    .split(/[,，\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const n = groupTokens.length;
  if (n < 1 || n > 8) return null;

  const group: number[] = [];
  for (const t of groupTokens) {
    if (!/^-?\d+$/.test(t)) return null;
    const g = Number(t);
    if (g < -1 || g >= m) return null;
    group.push(g);
  }

  const edges = parsePairs(beforeRaw, { allowEmpty: true, maxPairs: 14, minVal: 0, maxVal: n - 1 });
  if (!edges) return null;
  const beforeItems: number[][] = Array.from({ length: n }, () => []);
  const dup = new Set<string>();
  for (const [u, v] of edges) {
    const key = `${u}->${v}`;
    if (dup.has(key)) continue;
    dup.add(key);
    beforeItems[v].push(u);
  }
  return { n, m, group, beforeItems };
}

export const spec1203: V2ProblemSpec = {
  id: 1203,
  archetype: '双层 DAG 拓扑排序',
  triggerCue:
    '看到「项目既有组归属（同组必须相邻）又有前置依赖、求任意合法排列」，优先想到**无组项目分配独立虚拟组 + 组级/项目级双层 Kahn 拓扑排序**。',
  summary:
    '先为每个 `-1` 无组项目分配独立虚拟组号，再同时建立项目依赖图与跨组依赖图；分别跑 Kahn 拓扑排序（任一层有环立即返回 `[]`），最后按项目拓扑序归桶、按组拓扑序拼接。',
  timeTex: 'O(n + m + E)',
  spaceTex: 'O(n + m + E)',
  ladder: [
    {
      number: '01',
      tag: '暴力直觉',
      title: '单层拓扑排序或把所有 `-1` 合成同一组为什么会出错？',
      lead: '普通拓扑排序无法保证同组项目在输出中连续相邻；若把所有无组项目 `-1` 塞进同一个虚拟组，会强行要求原本互不相关的无组项目相邻，进而凭空制造假组级环误判无解。',
      bullets: [
        '每个无组项目必须拥有专属虚拟组编号（`m, m+1, ...`），才能既满足同组相邻又保持摆放自由度。',
      ],
    },
    {
      number: '02',
      tag: '定位瓶颈',
      title: '把「同组相邻 + 依赖先后」拆解为组图与项目图两张 DAG',
      lead: '对于每条依赖 $u \\to v$：它必然是项目图的一条有向边；如果 `gid[u] != gid[v]`，由于同组必须连续成段，组 `gid[u]` 必须整体排在组 `gid[v]` 前面，故在组图追加一条跨组边 `gid[u] → gid[v]`。',
      bullets: [
        '项目级无环但组级成环（如组 0 与组 1 互相交叉依赖）同样无解，两张图都必须独立检环。',
      ],
    },
    {
      number: '03',
      tag: '核心洞察',
      title: '双层 Kahn + 保序归桶拼接，$O(n + m + E)$ 一次出解',
      lead: '分别对组图和项目图跑 Kahn 拓扑得到 `gOrder` 与 `iOrder`（任一出队数不足即返回 `[]`）。按 `iOrder` 把每个项目放进对应组的桶 `members[gid[i]]` 以保留组内依赖顺序，最后按 `gOrder` 依次拼接各桶。',
      formula:
        'u \\in \\text{before}[v] \\implies \\begin{cases} u \\to v & (\\text{项目图}) \\\\ \\text{gid}[u] \\to \\text{gid}[v] & (\\text{当 } \\text{gid}[u] \\ne \\text{gid}[v]) \\end{cases}',
      formulaCaption:
        '组内顺序由 `iOrder` 保证，跨组顺序与连续性由 `gOrder` 整段拼接保证。',
      bullets: [
        '组图重复边无需刻意去重：在 Kahn 算法中入度加几次、出队遍历就减几次，天然自洽。',
      ],
    },
  ],
  pitfalls: [
    {
      label: '把所有 `group[i] == -1` 合并成同一个组',
      detail:
        '这会强行捆绑本无相邻约束的项目并制造假组环；必须给每个 `-1` 递增分配独立虚拟组号 `ng++`。',
    },
    {
      label: '建图边方向写反',
      detail:
        '`beforeItems[v]` 是 `v` 的前置依赖集合，有向边是 `u → v` 且入度加在 `v` 上，写反会导致拓扑序完全颠倒。',
    },
    {
      label: '遗漏组级环检测或组内未按 `iOrder` 归桶',
      detail:
        '项目图无环不代表组图无环（如 `0→2` 与 `2→1` 且 `0,1` 同组、`2` 另组）；拼接时组内必须按项目拓扑序而非节点编号排列。',
    },
  ],
  statement: {
    description: [
      '有 $n$ 个项目分属 $m$ 个小组（`group[i] == -1` 表示无组）及前置依赖 `beforeItems[v]`（其中每个 `u` 必须排在 `v` 左侧）。',
      '请返回满足所有依赖且**同一小组的项目彼此相邻**的任意项目排列；若无解返回空列表 `[]`。',
    ],
    examples: [
      { input: 'n = 8, m = 2, group = [-1,-1,1,0,0,1,0,-1], edges: 6→1, 5→2, 6→3, 3→4, 6→4', output: '[6,3,4,5,2,0,7,1]', explanation: '组 0 `{6,3,4}` 与组 1 `{5,2}` 各自连续，且全部依赖边方向合法。' },
      { input: '同上但增加 4→6 形成项目环 6→3→4→6', output: '[]', explanation: '项目图存在有向环，Kahn 出队数不足，无解返回 `[]`。' },
    ],
    constraints: ['$1 \\le m \\le n \\le 3 \\times 10^4$', '`group.length == beforeItems.length == n`', '无自环与重复前置'],
  },
  engine: 'dag-topo',
  inputFields: [
    { key: 'm', label: 'm', widthClass: 'w-14', placeholder: '2', maxLength: 2 },
    { key: 'group', label: 'group', widthClass: 'w-44', placeholder: '-1,-1,1,0,0,1,0,-1', maxLength: 40 },
    { key: 'before', label: '依赖 u-v', widthClass: 'w-52', placeholder: '6-1, 5-2, 6-3, 3-4, 6-4', maxLength: 64 },
  ],
  presets: [
    {
      id: 'ex1',
      label: '示例 1 · 8项双层合法',
      inputs: { m: '2', group: '-1,-1,1,0,0,1,0,-1', before: '6-1, 5-2, 6-3, 3-4, 6-4' },
      expectedReturn: '[6,3,4,5,2,0,7,1]',
    },
    {
      id: 'ex2',
      label: '示例 2 · 项目环无解',
      inputs: { m: '2', group: '-1,-1,1,0,0,1,0,-1', before: '6-1, 5-2, 6-3, 3-4, 4-6' },
      expectedReturn: '[]',
    },
    {
      id: 'gcycle',
      label: '组级成环 · 项目无环',
      inputs: { m: '2', group: '0,0,1', before: '0-2, 2-1' },
      expectedReturn: '[]',
    },
  ],
  invalidMessage: '请输入组数 m（1..6）、1..8 个组归属（-1..m-1）及依赖边 u-v（表示 u 在 v 前）。',
  codeSpecs: [
    {
      lang: 'go',
      filename: 'solution.go',
      badge: 'GO',
      breakpoints: [4, 12, 25, 26, 27, 32],
      lineMap: {
        entry: 1,
        virtualGroup: 4,
        buildGraph: 12,
        groupTopo: 25,
        itemTopo: 26,
        cycleFail: 27,
        assemble: 31,
        return: 32,
      },
      code: `func sortItems(n, m int, group []int, beforeItems [][]int) []int {
    gid, ng := append([]int(nil), group...), m
    for i := 0; i < n; i++ {
        if gid[i] == -1 { gid[i] = ng; ng++ }
    }
    iAdj, iIndeg := make([][]int, n), make([]int, n)
    gAdj, gIndeg := make([][]int, ng), make([]int, ng)
    for v := 0; v < n; v++ {
        for _, u := range beforeItems[v] {
            iAdj[u] = append(iAdj[u], v); iIndeg[v]++
            if gid[u] != gid[v] {
                gAdj[gid[u]] = append(gAdj[gid[u]], gid[v]); gIndeg[gid[v]]++
            }
        }
    }
    topo := func(cnt int, adj [][]int, indeg []int) []int {
        q, order := []int{}, make([]int, 0, cnt)
        for x := 0; x < cnt; x++ { if indeg[x] == 0 { q = append(q, x) } }
        for len(q) > 0 {
            x := q[0]; q = q[1:]; order = append(order, x)
            for _, y := range adj[x] { indeg[y]--; if indeg[y] == 0 { q = append(q, y) } }
        }
        if len(order) == cnt { return order }; return nil
    }
    gOrder := topo(ng, gAdj, gIndeg)
    iOrder := topo(n, iAdj, iIndeg)
    if gOrder == nil || iOrder == nil { return []int{} }
    members := make([][]int, ng)
    for _, i := range iOrder { members[gid[i]] = append(members[gid[i]], i) }
    ans := make([]int, 0, n)
    for _, g := range gOrder { ans = append(ans, members[g]...) }
    return ans
}`,
    },
    {
      lang: 'python',
      filename: 'solution.py',
      badge: 'PY',
      breakpoints: [5, 12, 22, 23, 24, 27],
      lineMap: {
        entry: 2,
        virtualGroup: 5,
        buildGraph: 12,
        groupTopo: 22,
        itemTopo: 23,
        cycleFail: 24,
        assemble: 26,
        return: 27,
      },
      code: `class Solution:
    def sortItems(self, n: int, m: int, group: List[int], beforeItems: List[List[int]]) -> List[int]:
        gid, ng = group[:], m
        for i in range(n):
            if gid[i] == -1: gid[i] = ng; ng += 1
        i_adj, i_indeg = [[] for _ in range(n)], [0] * n
        g_adj, g_indeg = [[] for _ in range(ng)], [0] * ng
        for v in range(n):
            for u in beforeItems[v]:
                i_adj[u].append(v); i_indeg[v] += 1
                if gid[u] != gid[v]:
                    g_adj[gid[u]].append(gid[v]); g_indeg[gid[v]] += 1
        def topo(cnt, adj, indeg):
            q = deque(x for x in range(cnt) if indeg[x] == 0)
            order = []
            while q:
                x = q.popleft(); order.append(x)
                for y in adj[x]:
                    indeg[y] -= 1
                    if indeg[y] == 0: q.append(y)
            return order if len(order) == cnt else None
        g_order = topo(ng, g_adj, g_indeg)
        i_order = topo(n, i_adj, i_indeg)
        if g_order is None or i_order is None: return []
        members = [[] for _ in range(ng)]
        for i in i_order: members[gid[i]].append(i)
        return [i for g in g_order for i in members[g]]`,
    },
    {
      lang: 'cpp',
      filename: 'solution.cpp',
      badge: 'C++',
      breakpoints: [5, 11, 22, 23, 24, 29],
      lineMap: {
        entry: 3,
        virtualGroup: 5,
        buildGraph: 11,
        groupTopo: 22,
        itemTopo: 23,
        cycleFail: 24,
        assemble: 28,
        return: 29,
      },
      code: `class Solution {
public:
    vector<int> sortItems(int n, int m, vector<int>& group, vector<vector<int>>& beforeItems) {
        vector<int> gid = group; int ng = m;
        for (int i = 0; i < n; ++i) if (gid[i] == -1) gid[i] = ng++;
        vector<vector<int>> iAdj(n), gAdj(ng);
        vector<int> iIndeg(n, 0), gIndeg(ng, 0);
        for (int v = 0; v < n; ++v)
            for (int u : beforeItems[v]) {
                iAdj[u].push_back(v); ++iIndeg[v];
                if (gid[u] != gid[v]) { gAdj[gid[u]].push_back(gid[v]); ++gIndeg[gid[v]]; }
            }
        auto topo = [](int cnt, auto& adj, auto& indeg) {
            queue<int> q; vector<int> order;
            for (int x = 0; x < cnt; ++x) if (indeg[x] == 0) q.push(x);
            while (!q.empty()) {
                int x = q.front(); q.pop(); order.push_back(x);
                for (int y : adj[x]) if (--indeg[y] == 0) q.push(y);
            }
            return (int)order.size() == cnt ? order : vector<int>{};
        };
        auto gOrder = topo(ng, gAdj, gIndeg);
        auto iOrder = topo(n, iAdj, iIndeg);
        if (gOrder.empty() || iOrder.empty()) return {};
        vector<vector<int>> members(ng);
        for (int i : iOrder) members[gid[i]].push_back(i);
        vector<int> ans;
        for (int g : gOrder) for (int i : members[g]) ans.push_back(i);
        return ans;
    }
};`,
    },
    {
      lang: 'java',
      filename: 'Solution.java',
      badge: 'JAVA',
      breakpoints: [5, 13, 15, 16, 17, 23],
      lineMap: {
        entry: 2,
        virtualGroup: 5,
        buildGraph: 13,
        groupTopo: 15,
        itemTopo: 16,
        cycleFail: 17,
        assemble: 22,
        return: 23,
      },
      code: `class Solution {
    public int[] sortItems(int n, int m, int[] group, List<List<Integer>> beforeItems) {
        int[] gid = group.clone(); int ng = m;
        for (int i = 0; i < n; i++)
            if (gid[i] == -1) gid[i] = ng++;
        List<List<Integer>> iAdj = new ArrayList<>(), gAdj = new ArrayList<>();
        int[] iIndeg = new int[n], gIndeg = new int[ng];
        for (int i = 0; i < n; i++) iAdj.add(new ArrayList<>());
        for (int g = 0; g < ng; g++) gAdj.add(new ArrayList<>());
        for (int v = 0; v < n; v++)
            for (int u : beforeItems.get(v)) {
                iAdj.get(u).add(v); iIndeg[v]++;
                if (gid[u] != gid[v]) { gAdj.get(gid[u]).add(gid[v]); gIndeg[gid[v]]++; }
            }
        int[] gOrder = topo(ng, gAdj, gIndeg);
        int[] iOrder = topo(n, iAdj, iIndeg);
        if (gOrder == null || iOrder == null) return new int[0];
        List<List<Integer>> members = new ArrayList<>();
        for (int g = 0; g < ng; g++) members.add(new ArrayList<>());
        for (int i : iOrder) members.get(gid[i]).add(i);
        int[] ans = new int[n]; int p = 0;
        for (int g : gOrder) for (int i : members.get(g)) ans[p++] = i;
        return ans;
    }
    private int[] topo(int cnt, List<List<Integer>> adj, int[] indeg) {
        Deque<Integer> q = new ArrayDeque<>();
        for (int x = 0; x < cnt; x++) if (indeg[x] == 0) q.offer(x);
        int[] order = new int[cnt]; int p = 0;
        while (!q.isEmpty()) {
            int x = q.poll(); order[p++] = x;
            for (int y : adj.get(x)) if (--indeg[y] == 0) q.offer(y);
        }
        return p == cnt ? order : null;
    }
}`,
    },
  ],
  generateTrace(inputs) {
    const parsed = parse1203(inputs);
    if (!parsed) {
      return makeInvalidFrame('请输入合法的组数 $m$（$1 \\sim 6$）、$1 \\sim 8$ 个项目归属 `group` 及依赖边 `u-v`。');
    }

    const { n, m, group, beforeItems } = parsed;
    const gid = [...group];
    let ng = m;
    for (let i = 0; i < n; i++) {
      if (gid[i] === -1) gid[i] = ng++;
    }

    const iEdges: [number, number][] = [];
    const iAdj: number[][] = Array.from({ length: n }, () => []);
    const iIndeg = Array(n).fill(0);
    const gAdj: number[][] = Array.from({ length: ng }, () => []);
    const gIndeg = Array(ng).fill(0);
    const pre = Array(n).fill(0);

    for (let v = 0; v < n; v++) {
      for (const u of beforeItems[v]) {
        iEdges.push([u, v]);
        iAdj[u].push(v);
        iIndeg[v]++;
        pre[v] |= 1 << u;
        if (gid[u] !== gid[v]) {
          gAdj[gid[u]].push(gid[v]);
          gIndeg[gid[v]]++;
        }
      }
    }

    const runKahn = (cnt: number, adj: number[][], indegInit: number[]) => {
      const indeg = [...indegInit];
      const q: number[] = [];
      for (let x = 0; x < cnt; x++) if (indeg[x] === 0) q.push(x);
      const order: number[] = [];
      while (q.length > 0) {
        const x = q.shift()!;
        order.push(x);
        for (const y of adj[x]) {
          indeg[y]--;
          if (indeg[y] === 0) q.push(y);
        }
      }
      return { order, ok: order.length === cnt };
    };

    const unlockedFromMask = (mask: number) => {
      const list: number[] = [];
      for (let u = 0; u < n; u++) {
        if ((mask & (1 << u)) === 0 && (mask & pre[u]) === pre[u]) list.push(u);
      }
      return list;
    };

    const steps: V2TraceFrame[] = [];
    const dpEntries: DagMaskEntry[] = [{ mask: 0, profit: 0, order: [] }];

    steps.push({
      debug: {
        stage: 'ENTRY',
        stageLabel: '函数入口',
        lineKey: 'entry',
        inlay: `n=${n}, m=${m}, 依赖 ${iEdges.length} 条`,
        caption: `读入 $${n}$ 个项目、$${m}$ 个原始小组与 $${iEdges.length}$ 条前置依赖（节点中 \`s=\` 展示最终组编号）。`,
        vars: [
          { name: 'n, m', value: `${n}, ${m}`, changed: true },
          { name: 'group', value: `[${group.join(',')}]` },
          { name: 'edges', value: `${iEdges.length} 条` },
        ],
      },
      visual: {
        engine: 'dag-topo',
        props: {
          n,
          edges: iEdges,
          score: gid,
          pre,
          mask: 0,
          pos: 1,
          candidateNode: null,
          nextMask: null,
          unlockedNodes: unlockedFromMask(0),
          dpEntries: [...dpEntries],
          bestOrder: [],
          isReturn: false,
        },
      },
      badges: [{ label: '原始组数 m', value: String(m), tone: 'sky' }],
    });

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '分配虚拟组编号',
        lineKey: 'virtualGroup',
        inlay: `gid = [${gid.join(',')}], ng = ${ng}`,
        caption: `为每个无组项目（\`-1\`）分配专属虚拟组号，组总数扩展为 $\\text{ng} = ${ng}$，防止无组项目被误捆绑成环。`,
        vars: [
          { name: 'gid', value: `[${gid.join(',')}]`, changed: true, tone: 'sky' },
          { name: 'ng', value: String(ng), changed: true, tone: 'sky' },
        ],
      },
      visual: {
        engine: 'dag-topo',
        props: {
          n,
          edges: iEdges,
          score: gid,
          pre,
          mask: 0,
          pos: 1,
          candidateNode: null,
          nextMask: null,
          unlockedNodes: unlockedFromMask(0),
          dpEntries: [...dpEntries],
          bestOrder: [],
          isReturn: false,
        },
      },
      badges: [
        { label: '实际组数 ng', value: String(ng), tone: 'sky' },
        { label: 'gid', value: `[${gid.join(',')}]`, tone: 'neutral' },
      ],
    });

    const crossEdges: string[] = [];
    for (let g = 0; g < ng; g++) {
      for (const to of gAdj[g]) crossEdges.push(`G${g}→G${to}`);
    }

    steps.push({
      debug: {
        stage: 'INIT',
        stageLabel: '建项目图与组图',
        lineKey: 'buildGraph',
        inlay: `跨组边: ${crossEdges.join(', ') || '无'}`,
        caption: `同时构建项目图（$${iEdges.length}$ 条边）与组图（跨组边：${crossEdges.join(', ') || '无'}），并统计双层入度数组。`,
        vars: [
          { name: 'iIndeg', value: `[${iIndeg.join(',')}]`, changed: true },
          { name: 'gIndeg', value: `[${gIndeg.join(',')}]`, changed: true, tone: 'sky' },
          { name: 'crossEdges', value: crossEdges.join(', ') || '无' },
        ],
      },
      visual: {
        engine: 'dag-topo',
        props: {
          n,
          edges: iEdges,
          score: gid,
          pre,
          mask: 0,
          pos: 1,
          candidateNode: null,
          nextMask: null,
          unlockedNodes: unlockedFromMask(0),
          dpEntries: [...dpEntries],
          bestOrder: [],
          isReturn: false,
        },
      },
      badges: [{ label: '跨组边', value: crossEdges.join(', ') || '无', tone: 'sky' }],
    });

    // Phase 1: Group-level Kahn
    const gRes = runKahn(ng, gAdj, gIndeg);
    steps.push({
      debug: {
        stage: 'PHASE1',
        stageLabel: gRes.ok ? '组级拓扑成功 ✓' : '组级成环 ✗',
        lineKey: 'groupTopo',
        inlay: gRes.ok ? `gOrder = [${gRes.order.join(',')}]` : `仅出队 ${gRes.order.length}/${ng} 组`,
        caption: gRes.ok
          ? `阶段 1 组级 Kahn 拓扑成功：全部 $${ng}$ 个组按 $[${gRes.order.join(' \\to ')}]$ 排定先后顺序。`
          : `阶段 1 组级 Kahn 拓扑失败：仅出队 $${gRes.order.length}/${ng}$ 个组，跨组依赖存在有向环！`,
        vars: [
          { name: 'gOrder', value: `[${gRes.order.join(',')}]`, changed: true, tone: gRes.ok ? 'emerald' : 'pink' },
          { name: 'ok', value: String(gRes.ok), tone: gRes.ok ? 'emerald' : 'pink' },
        ],
      },
      visual: {
        engine: 'dag-topo',
        props: {
          n,
          edges: iEdges,
          score: gid,
          pre,
          mask: 0,
          pos: 1,
          candidateNode: null,
          nextMask: null,
          unlockedNodes: unlockedFromMask(0),
          dpEntries: [...dpEntries],
          bestOrder: [],
          isReturn: false,
        },
      },
      badges: [{ label: 'gOrder', value: gRes.ok ? `[${gRes.order.join(',')}]` : '有环!', tone: gRes.ok ? 'emerald' : 'pink' }],
    });

    // Phase 2: Item-level Kahn step-by-step
    const iIndegWork = [...iIndeg];
    const iQueue: number[] = [];
    for (let x = 0; x < n; x++) if (iIndegWork[x] === 0) iQueue.push(x);
    const iOrder: number[] = [];
    let mask = 0;

    while (iQueue.length > 0) {
      const x = iQueue.shift()!;
      iOrder.push(x);
      const nextMask = mask | (1 << x);
      for (const y of iAdj[x]) {
        iIndegWork[y]--;
        if (iIndegWork[y] === 0) iQueue.push(y);
      }
      dpEntries.push({ mask: nextMask, profit: iOrder.length, order: [...iOrder] });

      steps.push({
        debug: {
          stage: 'PHASE2',
          stageLabel: `项目出队 u=${x}`,
          lineKey: 'itemTopo',
          inlay: `iOrder = [${iOrder.join(',')}]`,
          caption: `项目级 Kahn 弹出入度为 $0$ 的项目 $${x}$（属于组 $${gid[x]}$），已排项目数达到 $${iOrder.length}/${n}$。`,
          vars: [
            { name: 'pop u', value: `${x} (组 ${gid[x]})`, changed: true, tone: 'sky' },
            { name: 'iOrder', value: `[${iOrder.join(',')}]`, changed: true, tone: 'emerald' },
            { name: 'queue', value: `[${iQueue.join(',')}]` },
          ],
        },
        visual: {
          engine: 'dag-topo',
          props: {
            n,
            edges: iEdges,
            score: gid,
            pre,
            mask: nextMask,
            pos: iOrder.length + 1,
            candidateNode: null,
            nextMask,
            unlockedNodes: [...iQueue],
            dpEntries: dpEntries.slice(-6),
            bestOrder: [...iOrder],
            isReturn: false,
          },
        },
        badges: [
          { label: '已排项目', value: `${iOrder.length}/${n}`, tone: 'sky' },
          { label: '就绪队列', value: `[${iQueue.join(',')}]`, tone: 'neutral' },
        ],
      });
      mask = nextMask;
    }

    const iOk = iOrder.length === n;
    if (!gRes.ok || !iOk) {
      const reason = !gRes.ok ? '组图存在有向环' : `项目图存在有向环（仅排完 ${iOrder.length}/${n} 项）`;
      steps.push({
        debug: {
          stage: 'RETURN',
          stageLabel: '检测到环返回空',
          lineKey: 'cycleFail',
          inlay: `${reason} → return []`,
          caption: `拓扑检环失败：${reason}，无法满足全部依赖与同组相邻约束，返回空数组 \`[]\`。`,
          returnValue: '[]',
          vars: [
            { name: 'gOk', value: String(gRes.ok), tone: gRes.ok ? 'emerald' : 'pink' },
            { name: 'iOk', value: String(iOk), tone: iOk ? 'emerald' : 'pink' },
            { name: 'return', value: '[]', changed: true, tone: 'pink' },
          ],
        },
        visual: {
          engine: 'dag-topo',
          props: {
            n,
            edges: iEdges,
            score: gid,
            pre,
            mask,
            pos: iOrder.length,
            candidateNode: null,
            nextMask: null,
            unlockedNodes: [],
            dpEntries: dpEntries.slice(-6),
            bestOrder: [...iOrder],
            isReturn: true,
          },
        },
        badges: [{ label: '检环失败', value: 'return []', tone: 'pink' }],
      });
      return steps;
    }

    const members: number[][] = Array.from({ length: ng }, () => []);
    for (const item of iOrder) members[gid[item]].push(item);
    const ans: number[] = [];
    for (const g of gRes.order) ans.push(...members[g]);
    const ret = fmtIntArray(ans);

    const bucketStr = gRes.order
      .filter((g) => members[g].length > 0)
      .map((g) => `G${g}:[${members[g].join(',')}]`)
      .join(' → ');

    steps.push({
      debug: {
        stage: 'PHASE2',
        stageLabel: '保序归桶并按组拼接',
        lineKey: 'assemble',
        inlay: bucketStr,
        caption: `按项目拓扑序 \`iOrder\` 将项目归入各组桶以保留组内顺序，再按组拓扑序 \`gOrder\` 整段拼接：${bucketStr}。`,
        vars: [
          { name: 'gOrder', value: `[${gRes.order.join(',')}]`, tone: 'sky' },
          { name: 'buckets', value: bucketStr, changed: true, tone: 'emerald' },
        ],
      },
      visual: {
        engine: 'dag-topo',
        props: {
          n,
          edges: iEdges,
          score: gid,
          pre,
          mask,
          pos: n,
          candidateNode: null,
          nextMask: mask,
          unlockedNodes: [],
          dpEntries: dpEntries.slice(-6),
          bestOrder: [...ans],
          isReturn: false,
        },
      },
      badges: [{ label: '按组拼接', value: bucketStr, tone: 'emerald' }],
    });

    steps.push({
      debug: {
        stage: 'RETURN',
        stageLabel: '返回合法排列',
        lineKey: 'return',
        inlay: `return ${ret}`,
        caption: `双层拓扑排序与按组拼接全部完成，返回同时满足所有依赖与同组相邻约束的排列 \`${ret}\`。`,
        returnValue: ret,
        vars: [{ name: 'ans', value: ret, changed: true, tone: 'emerald' }],
      },
      visual: {
        engine: 'dag-topo',
        props: {
          n,
          edges: iEdges,
          score: gid,
          pre,
          mask,
          pos: n,
          candidateNode: null,
          nextMask: null,
          unlockedNodes: [],
          dpEntries: dpEntries.slice(-6),
          bestOrder: [...ans],
          isReturn: true,
        },
      },
      badges: [{ label: 'return', value: ret, tone: 'emerald' }],
    });

    return steps;
  },
};
