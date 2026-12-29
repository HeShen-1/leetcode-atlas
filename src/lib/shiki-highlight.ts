import { createHighlighter, type Highlighter } from 'shiki';
import type {
  HighlightedLanguageFile,
  LanguageSourceSpec,
} from '../components/debugger/types';

let highlighterPromise: Promise<Highlighter> | null = null;

const SUPPORTED_LANGS = ['go', 'python', 'cpp', 'java', 'typescript', 'javascript', 'text'] as const;
type SupportedLang = (typeof SUPPORTED_LANGS)[number];

function resolveLang(rawLang: string): SupportedLang {
  const normalized = rawLang.toLowerCase().trim();
  const langMap: Record<string, SupportedLang> = {
    py: 'python',
    python: 'python',
    python3: 'python',
    java: 'java',
    cpp: 'cpp',
    'c++': 'cpp',
    cxx: 'cpp',
    go: 'go',
    golang: 'go',
    ts: 'typescript',
    typescript: 'typescript',
    js: 'javascript',
    javascript: 'javascript',
  };
  return langMap[normalized] ?? 'text';
}

function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-light', 'one-dark-pro'],
      langs: [...SUPPORTED_LANGS],
    });
  }
  return highlighterPromise;
}

export async function highlightLanguageFiles(
  specs: LanguageSourceSpec[]
): Promise<HighlightedLanguageFile[]> {
  const highlighter = await getHighlighter();

  return specs.map((spec) => {
    const lightRes = highlighter.codeToTokens(spec.code, {
      lang: spec.lang,
      theme: 'github-light',
    });
    const darkRes = highlighter.codeToTokens(spec.code, {
      lang: spec.lang,
      theme: 'one-dark-pro',
    });

    const lines = lightRes.tokens.map((line, lineIdx) => {
      const darkLine = darkRes.tokens[lineIdx] ?? [];
      return line.map((t, tokIdx) => {
        const dt = darkLine[tokIdx];
        return {
          content: t.content,
          lightColor: t.color,
          darkColor: dt?.color ?? t.color,
          fontStyle: t.fontStyle,
        };
      });
    });

    return {
      lang: spec.lang,
      filename: spec.filename,
      badge: spec.badge,
      rawCode: spec.code,
      lines,
      breakpoints: spec.breakpoints,
      lineMap: spec.lineMap,
    };
  });
}

export async function highlightDualThemeTokens(
  code: string,
  rawLang: string
): Promise<import('../components/debugger/types').HighlightToken[][]> {
  const highlighter = await getHighlighter();
  const lang = resolveLang(rawLang);
  const lightRes = highlighter.codeToTokens(code, {
    lang,
    theme: 'github-light',
  });
  const darkRes = highlighter.codeToTokens(code, {
    lang,
    theme: 'one-dark-pro',
  });
  return lightRes.tokens.map((line, lineIdx) => {
    const darkLine = darkRes.tokens[lineIdx] ?? [];
    return line.map((t, tokIdx) => ({
      content: t.content,
      lightColor: t.color,
      darkColor: darkLine[tokIdx]?.color ?? t.color,
      fontStyle: t.fontStyle,
    }));
  });
}

export async function highlightDualThemeHtml(code: string, rawLang: string): Promise<string> {
  const highlighter = await getHighlighter();
  const lang = resolveLang(rawLang);
  return highlighter.codeToHtml(code, {
    lang,
    themes: {
      light: 'github-light',
      dark: 'one-dark-pro',
    },
    defaultColor: false,
  });
}
