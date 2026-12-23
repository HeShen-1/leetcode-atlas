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

function attachDemo(iframe: HTMLIFrameElement | null) {
  if (!iframe) return;

  let observer: ResizeObserver | undefined;
  const syncTheme = () => {
    const doc = iframe.contentDocument;
    if (!doc?.body) return;
    const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    doc.documentElement.dataset.theme = theme;
    doc.body.dataset.theme = theme;
  };

  const onLoad = () => {
    observer?.disconnect();
    const doc = iframe.contentDocument;
    if (!doc?.body) return;
    syncTheme();
    const style = doc.createElement('style');
    style.id = 'atlas-embed-style';
    style.textContent = `
      body { padding-block: 12px 20px; }
      .shell { padding-bottom: 0; }
      .hero .badges, .hero .sub, .theme-btn, footer { display: none !important; }
      .hero { padding-top: 8px !important; padding-bottom: 12px !important; margin-bottom: 12px !important; }
      /* Keep both ends of centered grids reachable when wider than the column. */
      .stage { overflow-x: auto; }
      .stage > div { min-width: min-content; }
      .sec > :is(.cine, .grid3, .track, #try-layout), .result .mx {
        max-width: 100%; overflow-x: auto;
        align-items: safe center; justify-content: safe center;
      }
      .result .target-tag { max-width: 100%; flex-wrap: wrap; }
      @media (max-width: 600px) {
        .shell, .stage { padding-inline: 12px; }
        .sec table { display: block; max-width: 100%; overflow-x: auto; }
        .formula { overflow-wrap: anywhere; }
      }
      @media (max-width: 320px) {
        .sec > .grid, .svgpair { grid-template-columns: minmax(0, 1fr) !important; }
      }
    `;
    doc.head.appendChild(style);

    // The root scrollHeight is at least the current iframe height and cannot measure shrinkage.
    const fitContent = () => {
      const height = Math.ceil(doc.body.getBoundingClientRect().height);
      if (height > 0 && iframe.height !== String(height)) iframe.height = String(height);
    };
    fitContent();
    observer = new ResizeObserver(fitContent);
    observer.observe(doc.body, { box: 'border-box' });
  };

  iframe.addEventListener('load', onLoad);
  window.addEventListener('lc-theme-change', syncTheme);
  return () => {
    observer?.disconnect();
    iframe.removeEventListener('load', onLoad);
    window.removeEventListener('lc-theme-change', syncTheme);
  };
}

export default function LegacyDemoCollapsible({
  demoUrl,
  problemTitle,
}: LegacyDemoCollapsibleProps) {
  const [open, setOpen] = React.useState(false);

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
                ref={attachDemo}
                src={demoUrl}
                title={`${problemTitle} 交互式算法演示`}
                className="block w-full border-0"
                height={640}
                style={{ background: 'var(--canvas)' }}
              />
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
