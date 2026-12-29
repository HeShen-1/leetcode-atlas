import * as React from 'react';

interface MathProps {
  tex: string;
  display?: boolean;
  className?: string;
}

/**
 * Lightweight client-side inline math formatter for interactive workbench captions.
 * Static complex formulas (01->03 ladder, statements, pitfalls) are pre-rendered
 * at build time with full KaTeX in Astro components (0 KB client JS).
 */
function formatLiteTex(tex: string): React.ReactNode[] {
  const cleaned = tex
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\mathrm\{([^}]*)\}/g, '$1')
    .replace(/\\operatorname\{([^}]*)\}/g, '$1')
    .replace(/\\mathbf\{([^}]*)\}/g, '$1')
    .replace(/\\mathcal\{([^}]*)\}/g, '$1')
    .replace(/\\d?frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
    .replace(/\\leftrightarrow\b/g, '↔')
    .replace(/\\leftarrow\b|\\gets\b/g, '←')
    .replace(/\\rightarrow\b|\\to\b/g, '→')
    .replace(/\\iff\b|\\Longleftrightarrow\b/g, '⟺')
    .replace(/\\implies\b|\\Longrightarrow\b|\\Rightarrow\b/g, '⇒')
    .replace(/\\Leftarrow\b/g, '⇐')
    .replace(/\\(?:bigl|bigr|Bigl|Bigr|big|Big|left|right)(?![a-zA-Z])/g, '')
    .replace(/\\le\b|\\leq\b/g, '≤')
    .replace(/\\ge\b|\\geq\b/g, '≥')
    .replace(/\\ne\b|\\neq\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\equiv\b/g, '≡')
    .replace(/\\pm\b/g, '±')
    .replace(/\\mp\b/g, '∓')
    .replace(/\\times\b/g, '×')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\div\b/g, '÷')
    .replace(/\\oplus\b/g, '⊕')
    .replace(/\\land\b/g, '∧')
    .replace(/\\lor\b/g, '∨')
    .replace(/\\neg\b/g, '¬')
    .replace(/\\notin\b/g, '∉')
    .replace(/\\in\b/g, '∈')
    .replace(/\\cup\b/g, '∪')
    .replace(/\\cap\b/g, '∩')
    .replace(/\\setminus\b/g, '∖')
    .replace(/\\subseteq\b/g, '⊆')
    .replace(/\\subset\b/g, '⊂')
    .replace(/\\emptyset\b|\\varnothing\b/g, '∅')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\sum\b/g, '∑')
    .replace(/\\prod\b/g, '∏')
    .replace(/\\lfloor\b/g, '⌊')
    .replace(/\\rfloor\b/g, '⌋')
    .replace(/\\lceil\b/g, '⌈')
    .replace(/\\rceil\b/g, '⌉')
    .replace(/\\ldots\b|\\cdots\b|\\dots\b/g, '…')
    .replace(/\\forall\b/g, '∀')
    .replace(/\\exists\b/g, '∃')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\Sigma\b/g, 'Σ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\bmod\b/g, ' mod ')
    .replace(/\\pmod\{([^}]*)\}/g, ' (mod $1)')
    .replace(/\\(max|min|gcd|lcm|log|ln|abs|mod|xor|popcount|bitcount|len|size)\b/g, '$1')
    .replace(/\\qquad\b/g, '   ')
    .replace(/\\quad\b/g, '  ')
    .replace(/\\[,;:! ]/g, ' ')
    .replace(/\\([{}%&_#])/g, '$1')
    .replace(/\\\|/g, '‖')
    .replace(/\\mid\b/g, '|')
    .replace(/\\mathbin\{([^}]*)\}/g, '$1');

  const nodes: React.ReactNode[] = [];
  const tokenRe = /([A-Za-z]+(?:_[A-Za-z0-9]+)?)|([_^]\{[^}]+\}|[_^][A-Za-z0-9])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;

  while ((m = tokenRe.exec(cleaned)) !== null) {
    if (m.index > last) {
      nodes.push(<React.Fragment key={key++}>{cleaned.slice(last, m.index)}</React.Fragment>);
    }
    const token = m[0];
    if (token.startsWith('^') || token.startsWith('_')) {
      const val = token.slice(1).replace(/^\{|\}$/g, '');
      nodes.push(
        token.startsWith('^') ? (
          <sup key={key++} className="text-[0.75em] leading-none">
            {val}
          </sup>
        ) : (
          <sub key={key++} className="text-[0.75em] leading-none">
            {val}
          </sub>
        )
      );
    } else if (/^(dp|suffix|ending|total|last|piles|grid|ans|max|min)$/.test(token)) {
      nodes.push(
        <span key={key++} className="not-italic">
          {token}
        </span>
      );
    } else if (token.length === 1) {
      nodes.push(
        <i key={key++} className="italic">
          {token}
        </i>
      );
    } else {
      nodes.push(<React.Fragment key={key++}>{token}</React.Fragment>);
    }
    last = tokenRe.lastIndex;
  }

  if (last < cleaned.length) {
    nodes.push(<React.Fragment key={key++}>{cleaned.slice(last)}</React.Fragment>);
  }

  return nodes;
}

export function Math({ tex, display = false, className = '' }: MathProps) {
  const nodes = React.useMemo(() => formatLiteTex(tex), [tex]);

  if (display) {
    return (
      <div className={`math-lite overflow-x-auto text-center py-1 ${className}`}>
        {nodes}
      </div>
    );
  }

  return <span className={`math-lite ${className}`}>{nodes}</span>;
}

interface MathTextProps {
  text: string;
  className?: string;
}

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
