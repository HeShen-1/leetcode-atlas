import { createHighlighter, type Highlighter } from 'shiki';
import type {
  HighlightedLanguageFile,
  LanguageSourceSpec,
} from '../components/debugger/types';

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['one-dark-pro'],
      langs: ['go', 'python', 'cpp', 'java'],
    });
  }
  return highlighterPromise;
}

export async function highlightLanguageFiles(
  specs: LanguageSourceSpec[]
): Promise<HighlightedLanguageFile[]> {
  const highlighter = await getHighlighter();

  return specs.map((spec) => {
    const { tokens } = highlighter.codeToTokens(spec.code, {
      lang: spec.lang,
      theme: 'one-dark-pro',
    });

    const lines = tokens.map((line) =>
      line.map((t) => ({
        content: t.content,
        color: t.color,
        fontStyle: t.fontStyle,
      }))
    );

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
