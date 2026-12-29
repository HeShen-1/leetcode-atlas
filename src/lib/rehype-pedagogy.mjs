import { visit } from 'unist-util-visit';

function getText(node) {
  if (!node) return '';
  if (node.type === 'text') return node.value || '';
  if (Array.isArray(node.children)) {
    return node.children.map(getText).join('');
  }
  return '';
}

function isWhitespaceText(node) {
  return node && node.type === 'text' && /^\s*$/.test(node.value || '');
}

function parseCodeLangHeading(text) {
  const trimmed = text.trim();
  const match = trimmed.match(/^(Python|Java|C\+\+|Go)(?:\s*[（(](.+)[）)])?$/i);
  if (!match) return null;
  const rawLang = match[1];
  const normalized =
    rawLang.toLowerCase() === 'c++'
      ? 'cpp'
      : rawLang.toLowerCase();
  const meta = {
    python: { display: 'Python', filename: 'solution.py' },
    java: { display: 'Java', filename: 'Solution.java' },
    cpp: { display: 'C++', filename: 'solution.cpp' },
    go: { display: 'Go', filename: 'solution.go' },
  }[normalized];
  const note = match[2] ? match[2].trim() : '';
  return { lang: normalized, ...meta, note };
}

function el(tagName, properties = {}, children = []) {
  return {
    type: 'element',
    tagName,
    properties,
    children,
  };
}

function groupCodeTabs(tree) {
  const children = tree.children || [];
  const next = [];
  let i = 0;

  while (i < children.length) {
    const node = children[i];
    if (node.type === 'element' && node.tagName === 'h3') {
      const langInfo = parseCodeLangHeading(getText(node));
      if (langInfo) {
        const group = [];
        let cursor = i;

        while (cursor < children.length) {
          let wsEnd = cursor;
          while (wsEnd < children.length && isWhitespaceText(children[wsEnd])) {
            wsEnd++;
          }
          const hNode = children[wsEnd];
          if (!hNode || hNode.type !== 'element' || hNode.tagName !== 'h3') break;
          const info = parseCodeLangHeading(getText(hNode));
          if (!info) break;

          const bodyNodes = [];
          let hasPre = false;
          let scan = wsEnd + 1;
          while (scan < children.length) {
            const curr = children[scan];
            if (curr.type === 'element' && (curr.tagName === 'h2' || curr.tagName === 'h3')) {
              break;
            }
            if (curr.type === 'element' && curr.tagName === 'pre') {
              hasPre = true;
            }
            if (!isWhitespaceText(curr)) {
              bodyNodes.push(curr);
            }
            scan++;
          }

          if (!hasPre) break;

          group.push({ ...info, bodyNodes });
          cursor = scan;
        }

        if (group.length >= 2) {
          const LANG_ORDER = { go: 0, python: 1, cpp: 2, java: 3 };
          group.sort(
            (a, b) => (LANG_ORDER[a.lang] ?? 99) - (LANG_ORDER[b.lang] ?? 99)
          );

          const tabButtons = group.map((item, idx) =>
            el(
              'button',
              {
                type: 'button',
                role: 'tab',
                className: ['code-tab-btn', ...(idx === 0 ? ['is-active'] : [])],
                'aria-selected': idx === 0 ? 'true' : 'false',
                'data-lang': item.lang,
              },
              [{ type: 'text', value: item.filename }]
            )
          );

          const copyBtn = el(
            'button',
            {
              type: 'button',
              className: ['code-copy-btn'],
              'data-copy-code': 'true',
              'aria-label': '复制当前语言代码',
            },
            [{ type: 'text', value: '复制' }]
          );

          const tabBar = el('div', { className: ['code-tabs-bar'], role: 'tablist' }, [
            el('div', { className: ['code-tabs-list'] }, tabButtons),
            copyBtn,
          ]);

          const panels = group.map((item, idx) => {
            const panelChildren = [];
            if (item.note) {
              panelChildren.push(
                el('div', { className: ['code-tab-note'] }, [{ type: 'text', value: item.note }])
              );
            }
            panelChildren.push(...item.bodyNodes);
            return el(
              'div',
              {
                role: 'tabpanel',
                className: ['code-tab-panel', ...(idx === 0 ? ['is-active'] : [])],
                'data-lang': item.lang,
              },
              panelChildren
            );
          });

          next.push(
            el('div', { className: ['code-tabs'], 'data-code-tabs': 'true' }, [
              tabBar,
              el('div', { className: ['code-tabs-panels'] }, panels),
            ])
          );
          i = cursor;
          continue;
        }
      }
    }

    next.push(node);
    i++;
  }

  tree.children = next;
}

const PITFALL_RE = /易错点|边界情况|边界与易错点|边界验证|注意事项/;

function wrapNestedPitfalls(nodes) {
  const wrapped = [];
  let j = 0;
  while (j < nodes.length) {
    const c = nodes[j];
    if (c.type === 'element' && c.tagName === 'h3' && PITFALL_RE.test(getText(c))) {
      const callout = [c];
      let k = j + 1;
      while (k < nodes.length) {
        if (nodes[k].type === 'element' && (nodes[k].tagName === 'h2' || nodes[k].tagName === 'h3')) {
          break;
        }
        callout.push(nodes[k]);
        k++;
      }
      wrapped.push(
        el(
          'aside',
          { className: ['pedagogy-callout', 'pedagogy-pitfall'], 'data-pedagogy': 'pitfall' },
          callout
        )
      );
      j = k;
      continue;
    }
    wrapped.push(c);
    j++;
  }
  return wrapped;
}

function wrapPedagogicalSections(tree) {
  const children = tree.children || [];
  const next = [];
  let i = 0;

  while (i < children.length) {
    const node = children[i];

    if (node.type === 'element' && node.tagName === 'h2' && getText(node).includes('核心思路')) {
      const sectionNodes = [node];
      let cursor = i + 1;
      while (cursor < children.length) {
        const curr = children[cursor];
        if (curr.type === 'element' && curr.tagName === 'h2') break;
        sectionNodes.push(curr);
        cursor++;
      }
      next.push(
        el(
          'section',
          { className: ['pedagogy-section', 'pedagogy-insight'], 'data-pedagogy': 'insight' },
          wrapNestedPitfalls(sectionNodes)
        )
      );
      i = cursor;
      continue;
    }

    if (
      node.type === 'element' &&
      (node.tagName === 'h2' || node.tagName === 'h3') &&
      PITFALL_RE.test(getText(node))
    ) {
      const stopTags = node.tagName === 'h2' ? new Set(['h2']) : new Set(['h2', 'h3']);
      const calloutNodes = [node];
      let cursor = i + 1;
      while (cursor < children.length) {
        const curr = children[cursor];
        if (curr.type === 'element' && stopTags.has(curr.tagName)) break;
        calloutNodes.push(curr);
        cursor++;
      }
      next.push(
        el(
          'aside',
          { className: ['pedagogy-callout', 'pedagogy-pitfall'], 'data-pedagogy': 'pitfall' },
          calloutNodes
        )
      );
      i = cursor;
      continue;
    }

    next.push(node);
    i++;
  }

  tree.children = next;
}

function enhanceTablesAndImages(tree) {
  visit(tree, 'element', (node, index, parent) => {
    if (!parent || typeof index !== 'number') return;

    if (node.tagName === 'table') {
      const parentClasses = parent.properties?.className;
      const alreadyWrapped =
        Array.isArray(parentClasses) && parentClasses.includes('table-scroll');
      if (!alreadyWrapped) {
        parent.children[index] = el('div', { className: ['table-scroll'] }, [node]);
      }
    }

    if (node.tagName === 'img') {
      node.properties = {
        ...node.properties,
        loading: 'lazy',
        decoding: 'async',
        className: [...(Array.isArray(node.properties?.className) ? node.properties.className : []), 'note-img'],
      };
    }
  });
}

const STATEMENT_H2_RE = /^(题目描述|示例|约束条件)$/;
const CODE_H2_RE = /^代码实现/;

function classifyTopLevelPart(node) {
  if (!node || node.type !== 'element') return null;
  let headingNode = null;
  if (node.tagName === 'h2') {
    headingNode = node;
  } else if (
    (node.tagName === 'section' || node.tagName === 'aside') &&
    Array.isArray(node.children)
  ) {
    headingNode = node.children.find((c) => c.type === 'element' && c.tagName === 'h2') || null;
  }
  if (!headingNode) return null;
  const text = getText(headingNode).trim();
  if (STATEMENT_H2_RE.test(text)) return 'statement';
  if (CODE_H2_RE.test(text)) return 'code';
  return 'insight';
}

function tagTopLevelNoteParts(tree) {
  const children = tree.children || [];
  if (children.length === 0) return;

  const grouped = [];
  let currentPart = 'insight';
  let bucket = [];

  const flush = () => {
    if (bucket.length === 0) return;
    grouped.push(
      el('div', { className: ['note-part'], 'data-note-part': currentPart }, bucket)
    );
    bucket = [];
  };

  for (const node of children) {
    const nextPart = classifyTopLevelPart(node);
    if (nextPart && nextPart !== currentPart) {
      flush();
      currentPart = nextPart;
    }
    bucket.push(node);
  }
  flush();

  tree.children = grouped;
}

export function rehypePedagogy() {
  return (tree) => {
    groupCodeTabs(tree);
    wrapPedagogicalSections(tree);
    enhanceTablesAndImages(tree);
    tagTopLevelNoteParts(tree);
  };
}
