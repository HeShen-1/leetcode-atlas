import { highlightDualThemeTokens } from './shiki-highlight';
import type { HighlightToken } from '../components/debugger/types';

export interface ExtractedCodeTab {
  lang: string;
  display: string;
  filename: string;
  note: string;
  rawCode: string;
  lines: HighlightToken[][];
}

const LANG_META: Record<string, { lang: string; display: string; filename: string }> = {
  python: { lang: 'python', display: 'Python', filename: 'solution.py' },
  py: { lang: 'python', display: 'Python', filename: 'solution.py' },
  java: { lang: 'java', display: 'Java', filename: 'Solution.java' },
  cpp: { lang: 'cpp', display: 'C++', filename: 'solution.cpp' },
  'c++': { lang: 'cpp', display: 'C++', filename: 'solution.cpp' },
  go: { lang: 'go', display: 'Go', filename: 'solution.go' },
  golang: { lang: 'go', display: 'Go', filename: 'solution.go' },
  typescript: { lang: 'typescript', display: 'TypeScript', filename: 'solution.ts' },
  javascript: { lang: 'javascript', display: 'JavaScript', filename: 'solution.js' },
};

function parseHeadingLang(heading: string) {
  const trimmed = heading.trim();
  const match = trimmed.match(/^(Python|Java|C\+\+|Go|TypeScript|JavaScript)(?:\s*[（(](.+)[）)])?$/i);
  if (!match) return null;
  const meta = LANG_META[match[1].toLowerCase()];
  if (!meta) return null;
  return { ...meta, note: match[2]?.trim() ?? '' };
}

export async function extractOptimalCodeTabs(rawMarkdown: string): Promise<ExtractedCodeTab[]> {
  const text = rawMarkdown.replace(/\r\n/g, '\n');
  const h2Match = text.match(/^##\s+代码实现[^\n]*$/m);
  if (!h2Match || h2Match.index === undefined) return [];

  const startIdx = h2Match.index + h2Match[0].length;
  const rest = text.slice(startIdx);
  const nextH2 = rest.search(/\n##\s+/);
  const section = nextH2 === -1 ? rest : rest.slice(0, nextH2);

  const parts = section.split(/(?=^###\s+)/m);
  const rawTabs: { lang: string; display: string; filename: string; note: string; code: string }[] = [];

  for (const part of parts) {
    const headingMatch = part.match(/^###\s+([^\n]+)\n([\s\S]*)$/);
    if (!headingMatch) continue;
    const info = parseHeadingLang(headingMatch[1]);
    if (!info) continue;

    const codeMatches = [...headingMatch[2].matchAll(/```[\w+#-]*\n([\s\S]*?)```/g)];
    if (codeMatches.length === 0) continue;

    const code = codeMatches[0][1].trimEnd();
    rawTabs.push({
      lang: info.lang,
      display: info.display,
      filename: info.filename,
      note: info.note,
      code,
    });
  }

  if (rawTabs.length === 0) {
    const codeMatches = [...section.matchAll(/```([\w+#-]*)\n([\s\S]*?)```/g)];
    for (const m of codeMatches) {
      const fenceLang = (m[1] || 'python').toLowerCase();
      const meta = LANG_META[fenceLang] ?? {
        lang: fenceLang || 'text',
        display: fenceLang.toUpperCase() || 'Code',
        filename: `solution.${fenceLang || 'txt'}`,
      };
      rawTabs.push({
        ...meta,
        note: '',
        code: m[2].trimEnd(),
      });
    }
  }

  const LANG_ORDER: Record<string, number> = {
    go: 0,
    python: 1,
    cpp: 2,
    java: 3,
    typescript: 4,
    javascript: 5,
  };
  rawTabs.sort(
    (a, b) => (LANG_ORDER[a.lang] ?? 99) - (LANG_ORDER[b.lang] ?? 99)
  );

  const results: ExtractedCodeTab[] = [];
  for (const tab of rawTabs) {
    const lines = await highlightDualThemeTokens(tab.code, tab.lang);
    results.push({
      lang: tab.lang,
      display: tab.display,
      filename: tab.filename,
      note: tab.note,
      rawCode: tab.code,
      lines,
    });
  }
  return results;
}
