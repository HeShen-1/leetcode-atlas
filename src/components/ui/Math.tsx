import * as React from 'react';
import katex from 'katex';

interface MathProps {
  tex: string;
  display?: boolean;
  className?: string;
}

export function Math({ tex, display = false, className = '' }: MathProps) {
  const html = React.useMemo(
    () =>
      katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      }),
    [tex, display]
  );

  if (display) {
    return (
      <div
        className={`overflow-x-auto ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

interface MathTextProps {
  text: string;
  className?: string;
}

/**
 * Parses inline `$...$` LaTeX segments inside Chinese/Latin prose and renders
 * every formula via local KaTeX `<Math />`.
 */
export function MathText({ text, className }: MathTextProps) {
  const parts = React.useMemo(() => {
    const out: { type: 'text' | 'math'; value: string }[] = [];
    const regex = /\$([^$]+)\$/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        out.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }
      out.push({ type: 'math', value: match[1] });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      out.push({ type: 'text', value: text.slice(lastIndex) });
    }
    return out;
  }, [text]);

  return (
    <span className={className}>
      {parts.map((part, idx) =>
        part.type === 'math' ? (
          <Math key={idx} tex={part.value} />
        ) : (
          <React.Fragment key={idx}>{part.value}</React.Fragment>
        )
      )}
    </span>
  );
}
