import type { DebuggerStep, LanguageSourceSpec } from '../../components/debugger/types';

export interface ComponentBucket {
  root: number;
  indices: number[];
  chars: string[];
  sorted: boolean;
}

export interface SmallestString1202Visual {
  s: string;
  pairs: [number, number][];
  phase: 'init' | 'union' | 'group' | 'place' | 'return';
  activeEdgeIdx: number;
  parent: number[];
  roots: number[];
  buckets: ComponentBucket[];
  activeRoot: number | null;
  resultChars: string[];
  answer: string | null;
  isReturn: boolean;
}

export interface Trace1202Step {
  debug: DebuggerStep;
  visual: SmallestString1202Visual | null;
}

export interface Preset1202 {
  id: string;
  label: string;
  s: string;
  pairsText: string;
}

export const PRESETS_1202: Preset1202[] = [
  { id: 'ex1', label: '"dcab", [0,3],[1,2]', s: 'dcab', pairsText: '0-3, 1-2' },
  { id: 'ex2', label: '"dcab", 全连通', s: 'dcab', pairsText: '0-3, 1-2, 0-2' },
  { id: 'ex3', label: '"cba", [0,1],[1,2]', s: 'cba', pairsText: '0-1, 1-2' },
];

export const CODE_SPECS_1202: LanguageSourceSpec[] = [
  {
    lang: 'go',
    filename: 'solution.go',
    badge: 'GO',
    breakpoints: [11, 14, 19, 22],
    lineMap: {
      entry: 1,
      init: 4,
      union: 11,
      group: 14,
      place: 19,
      return: 22,
    },
    code: `func smallestStringWithSwaps(s string, pairs [][]int) string {
    n := len(s)
    parent := make([]int, n)
    for i := range parent { parent[i] = i }
    var find func(int) int
    find = func(x int) int {
        if parent[x] != x { parent[x] = find(parent[x]) }
        return parent[x]
    }
    for _, p := range pairs {
        parent[find(p[0])] = find(p[1])
    }
    groups := map[int][]int{}
    for i := 0; i < n; i++ { groups[find(i)] = append(groups[find(i)], i) }
    res := make([]byte, n)
    for _, idxs := range groups {
        chars := make([]byte, len(idxs))
        for k, idx := range idxs { chars[k] = s[idx] }
        sort.Slice(chars, func(i, j int) bool { return chars[i] < chars[j] })
        for k, idx := range idxs { res[idx] = chars[k] }
    }
    return string(res)
}`,
  },
  {
    lang: 'python',
    filename: 'solution.py',
    badge: 'PY',
    breakpoints: [7, 10, 14, 16],
    lineMap: {
      entry: 1,
      init: 2,
      union: 7,
      group: 10,
      place: 14,
      return: 16,
    },
    code: `def smallestStringWithSwaps(s: str, pairs: list[list[int]]) -> str:
    parent = list(range(len(s)))
    def find(x: int) -> int:
        if parent[x] != x: parent[x] = find(parent[x])
        return parent[x]
    for u, v in pairs:
        parent[find(u)] = find(v)
    groups = defaultdict(list)
    for i in range(len(s)):
        groups[find(i)].append(i)
    res = list(s)
    for idxs in groups.values():
        chars = sorted(s[i] for i in idxs)
        for idx, ch in zip(idxs, chars):
            res[idx] = ch
    return "".join(res)`,
  },
  {
    lang: 'cpp',
    filename: 'solution.cpp',
    badge: 'C++',
    breakpoints: [8, 10, 15, 18],
    lineMap: {
      entry: 1,
      init: 4,
      union: 8,
      group: 10,
      place: 15,
      return: 18,
    },
    code: `string smallestStringWithSwaps(string s, vector<vector<int>>& pairs) {
    int n = s.size();
    vector<int> parent(n);
    iota(parent.begin(), parent.end(), 0);
    function<int(int)> find = [&](int x) {
        return parent[x] == x ? x : parent[x] = find(parent[x]);
    };
    for (auto& p : pairs) parent[find(p[0])] = find(p[1]);
    unordered_map<int, vector<int>> groups;
    for (int i = 0; i < n; ++i) groups[find(i)].push_back(i);
    string res(n, ' ');
    for (auto& [root, idxs] : groups) {
        string chars;
        for (int idx : idxs) chars.push_back(s[idx]);
        sort(chars.begin(), chars.end());
        for (int k = 0; k < (int)idxs.size(); ++k) res[idxs[k]] = chars[k];
    }
    return res;
}`,
  },
  {
    lang: 'java',
    filename: 'Solution.java',
    badge: 'JAVA',
    breakpoints: [5, 8, 13, 16],
    lineMap: {
      entry: 1,
      init: 4,
      union: 5,
      group: 8,
      place: 13,
      return: 16,
    },
    code: `public String smallestStringWithSwaps(String s, List<List<Integer>> pairs) {
    int n = s.length();
    int[] parent = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i;
    for (List<Integer> p : pairs) parent[find(parent, p.get(0))] = find(parent, p.get(1));
    Map<Integer, List<Integer>> groups = new HashMap<>();
    for (int i = 0; i < n; i++)
        groups.computeIfAbsent(find(parent, i), k -> new ArrayList<>()).add(i);
    char[] res = new char[n];
    for (List<Integer> idxs : groups.values()) {
        char[] chars = new char[idxs.size()];
        for (int k = 0; k < idxs.size(); k++) chars[k] = s.charAt(idxs.get(k));
        Arrays.sort(chars);
        for (int k = 0; k < idxs.size(); k++) res[idxs.get(k)] = chars[k];
    }
    return new String(res);
}`,
  },
];

export function parseInput1202(
  sRaw: string,
  pairsRaw: string
): { s: string; pairs: [number, number][] } | null {
  const s = sRaw.trim().toLowerCase();
  if (!/^[a-z]{2,7}$/.test(s)) return null;
  const n = s.length;
  const trimmed = pairsRaw.trim();
  const pairs: [number, number][] = [];
  if (trimmed.length > 0) {
    const tokens = trimmed.split(/[,，;；]+/).map((t) => t.trim()).filter(Boolean);
    if (tokens.length > 8) return null;
    for (const tok of tokens) {
      const m = tok.match(/^(\d+)\s*[-:\s]\s*(\d+)$/);
      if (!m) return null;
      const u = Number(m[1]);
      const v = Number(m[2]);
      if (u < 0 || u >= n || v < 0 || v >= n || u === v) return null;
      pairs.push([u, v]);
    }
  }
  return { s, pairs };
}

export function generateTrace1202(sRaw: string, pairsRaw: string): Trace1202Step[] {
  const parsed = parseInput1202(sRaw, pairsRaw);
  if (!parsed) {
    return [
      {
        debug: {
          stage: 'ENTRY',
          stageLabel: '输入校验',
          lineKey: 'entry',
          caption: '请输入 $2 \\sim 7$ 个小写字母及合法下标边（如 `0-3, 1-2`）。',
          vars: [],
        },
        visual: null,
      },
    ];
  }

  const { s, pairs } = parsed;
  const n = s.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  };
  const snapshotRoots = () => Array.from({ length: n }, (_, i) => find(i));

  const steps: Trace1202Step[] = [];

  steps.push({
    debug: {
      stage: 'INIT',
      stageLabel: '初始化并查集',
      lineKey: 'init',
      inlay: `parent = [${parent.join(', ')}]`,
      caption: `初始化并查集：每个下标 $0 \\dots ${n - 1}$ 各自独立成组，准备合并 $${pairs.length}$ 条可交换边。`,
      vars: [
        { name: 's', value: `"${s}"` },
        { name: 'pairs', value: `${pairs.length} 条` },
        { name: 'parent', value: `[${parent.join(',')}]`, changed: true, tone: 'sky' },
      ],
    },
    visual: {
      s,
      pairs,
      phase: 'init',
      activeEdgeIdx: -1,
      parent: [...parent],
      roots: snapshotRoots(),
      buckets: [],
      activeRoot: null,
      resultChars: Array(n).fill(''),
      answer: null,
      isReturn: false,
    },
  });

  for (let ei = 0; ei < pairs.length; ei++) {
    const [u, v] = pairs[ei];
    const ru = find(u);
    const rv = find(v);
    const merged = ru !== rv;
    if (merged) {
      parent[ru] = rv;
    }
    const roots = snapshotRoots();

    steps.push({
      debug: {
        stage: 'PHASE1',
        stageLabel: '合并连通边',
        lineKey: 'union',
        inlay: merged ? `union(${u}, ${v}): root ${ru} → ${rv}` : `(${u}, ${v}) 已同属 root ${ru}`,
        caption: merged
          ? `合并边 $(${u}, ${v})$：将根节点 $${ru}$ 挂到 $${rv}$ 下，使连通分量内的所有字符均可互相到达。`
          : `检查边 $(${u}, ${v})$：二者已处于同一连通分量（根 $${ru}$），无需再次合并。`,
        vars: [
          { name: 'edge', value: `(${u}, ${v})`, changed: true, tone: 'sky' },
          { name: 'roots', value: `${ru}, ${rv}` },
          { name: 'parent', value: `[${parent.join(',')}]`, changed: merged, tone: merged ? 'sky' : 'neutral' },
        ],
      },
      visual: {
        s,
        pairs,
        phase: 'union',
        activeEdgeIdx: ei,
        parent: [...parent],
        roots,
        buckets: [],
        activeRoot: null,
        resultChars: Array(n).fill(''),
        answer: null,
        isReturn: false,
      },
    });
  }

  const groupsMap = new Map<number, number[]>();
  const finalRoots = snapshotRoots();
  for (let i = 0; i < n; i++) {
    const r = finalRoots[i];
    if (!groupsMap.has(r)) groupsMap.set(r, []);
    groupsMap.get(r)!.push(i);
  }

  const buckets: ComponentBucket[] = Array.from(groupsMap.entries()).map(([root, indices]) => ({
    root,
    indices,
    chars: indices.map((idx) => s[idx]),
    sorted: false,
  }));

  steps.push({
    debug: {
      stage: 'PHASE2',
      stageLabel: '按根分组',
      lineKey: 'group',
      inlay: `${buckets.length} 个连通分量`,
      caption: `按根节点收集全部连通分量，共得到 $${buckets.length}$ 个独立组；同一组内的字符可以任意重排。`,
      vars: [
        { name: 'components', value: String(buckets.length), changed: true, tone: 'sky' },
        { name: 'roots', value: `[${finalRoots.join(',')}]` },
      ],
    },
    visual: {
      s,
      pairs,
      phase: 'group',
      activeEdgeIdx: pairs.length - 1,
      parent: [...parent],
      roots: finalRoots,
      buckets: buckets.map((b) => ({ ...b, indices: [...b.indices], chars: [...b.chars] })),
      activeRoot: null,
      resultChars: Array(n).fill(''),
      answer: null,
      isReturn: false,
    },
  });

  const resChars = Array(n).fill('');
  for (let bi = 0; bi < buckets.length; bi++) {
    const b = buckets[bi];
    const before = b.chars.join('');
    b.chars = [...b.chars].sort();
    b.sorted = true;
    for (let k = 0; k < b.indices.length; k++) {
      resChars[b.indices[k]] = b.chars[k];
    }

    steps.push({
      debug: {
        stage: 'PHASE2',
        stageLabel: '组内排序回填',
        lineKey: 'place',
        inlay: `[${b.indices.join(',')}] : "${before}" → "${b.chars.join('')}"`,
        caption: `连通分量（下标 $[${b.indices.join(', ')}]$）内字符排序 $\\text{"${before}"} \\to \\text{"${b.chars.join('')}"}$，按原下标递增写回结果。`,
        vars: [
          { name: 'root', value: String(b.root), changed: true, tone: 'sky' },
          { name: 'idxs', value: `[${b.indices.join(',')}]` },
          { name: 'sorted', value: `"${b.chars.join('')}"`, changed: true, tone: 'emerald' },
          { name: 'res', value: `"${resChars.map((c) => c || '_').join('')}"`, changed: true, tone: 'emerald' },
        ],
      },
      visual: {
        s,
        pairs,
        phase: 'place',
        activeEdgeIdx: pairs.length - 1,
        parent: [...parent],
        roots: finalRoots,
        buckets: buckets.map((x) => ({ ...x, indices: [...x.indices], chars: [...x.chars] })),
        activeRoot: b.root,
        resultChars: [...resChars],
        answer: null,
        isReturn: false,
      },
    });
  }

  const ans = resChars.join('');
  steps.push({
    debug: {
      stage: 'RETURN',
      stageLabel: '返回结果',
      lineKey: 'return',
      inlay: `return "${ans}"`,
      caption: `全部分量组内排序回填完成，字典序最小字符串为 $\\text{"${ans}"}$。`,
      returnValue: `"${ans}"`,
      vars: [
        { name: 's', value: `"${s}"` },
        { name: 'res', value: `"${ans}"`, changed: true, tone: 'emerald' },
      ],
    },
    visual: {
      s,
      pairs,
      phase: 'return',
      activeEdgeIdx: pairs.length - 1,
      parent: [...parent],
      roots: finalRoots,
      buckets: buckets.map((x) => ({ ...x, indices: [...x.indices], chars: [...x.chars] })),
      activeRoot: null,
      resultChars: [...resChars],
      answer: ans,
      isReturn: true,
    },
  });

  return steps;
}
