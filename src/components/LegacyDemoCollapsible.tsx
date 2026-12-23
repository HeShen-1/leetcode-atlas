import * as React from 'react';
import { Play, ChevronDown, ExternalLink } from 'lucide-react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from './ui/collapsible';

interface LegacyDemoCollapsibleProps {
  demoUrl: string;
  problemTitle: string;
}

export default function LegacyDemoCollapsible({
  demoUrl,
  problemTitle,
}: LegacyDemoCollapsibleProps) {
  const [open, setOpen] = React.useState(false);
  const iframeRef = React.useRef<HTMLIFrameElement | null>(null);

  const syncIframeTheme = React.useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const theme =
      document.documentElement.getAttribute('data-theme') === 'dark'
        ? 'dark'
        : 'light';
    try {
      const doc = iframe.contentDocument;
      if (doc?.documentElement) {
        doc.documentElement.setAttribute('data-theme', theme);
      }
      if (doc?.body) {
        doc.body.setAttribute('data-theme', theme);
      }
    } catch {
      // ignore cross-origin restrictions
    }
  }, []);

  React.useEffect(() => {
    window.addEventListener('lc-theme-change', syncIframeTheme);
    return () => window.removeEventListener('lc-theme-change', syncIframeTheme);
  }, [syncIframeTheme]);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div
        className="rounded-lg border"
        style={{
          borderColor: 'var(--hairline)',
          background: 'var(--canvas-soft)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-3 text-left cursor-pointer"
              data-legacy-demo-toggle="true"
            >
              <span
                className="inline-flex h-6 w-6 items-center justify-center rounded-full shrink-0"
                style={{
                  background: 'var(--ink)',
                  color: 'var(--ink-inverse)',
                }}
              >
                <Play className="h-3 w-3" />
              </span>
              <span className="type-meta font-medium" style={{ color: 'var(--ink)' }}>
                交互式分步演示
              </span>
              <span className="type-meta" style={{ color: 'var(--muted)' }}>
                {open ? '点击收起' : '点击展开'}
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  open ? 'rotate-180' : ''
                }`}
                style={{ color: 'var(--muted)' }}
              />
            </button>
          </CollapsibleTrigger>

          <a
            href={demoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="type-meta inline-flex items-center gap-1.5 rounded-full border px-3 py-1 no-underline transition-colors"
            style={{
              borderColor: 'var(--hairline-strong)',
              background: 'var(--canvas)',
              color: 'var(--body)',
            }}
          >
            <span>新窗口打开</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <CollapsibleContent>
          <div className="border-t" style={{ borderColor: 'var(--hairline)' }}>
            {open && (
              <iframe
                ref={iframeRef}
                src={demoUrl}
                onLoad={syncIframeTheme}
                title={`${problemTitle} 交互式算法演示`}
                className="block w-full border-0"
                style={{ height: '640px', background: 'var(--canvas)' }}
              />
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
