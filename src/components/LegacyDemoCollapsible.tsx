import * as React from 'react';
import { ExternalLink, ChevronDown, Sparkles } from 'lucide-react';

interface LegacyDemoCollapsibleProps {
  demoUrl: string;
  problemTitle: string;
}

interface StageTab {
  id: string;
  label: string;
}

const HIDDEN_SECTION_IDS = new Set([
  'sec-insight',
  'sec-edge',
  'sec-know',
  'sec-code',
  'sec-rel',
]);

function labelForSection(sec: Element, index: number): string {
  const id = sec.id || '';
  const h2 = sec.querySelector('h2')?.textContent?.trim() || '';
  if (id === 'sec-viz') return '问题图解';
  if (id === 'sec-try') return '交互试算';
  if (id === 'sec-demo' || id === 'sec-algo' || id === 'sec-demo1') return '逐帧演示';
  if (id === 'sec-demo2') return '进阶演示';
  if (/逐帧|演示|动画/.test(h2)) return h2.length <= 8 ? h2 : '逐帧演示';
  if (/试算|测试|实验/.test(h2)) return '交互试算';
  if (/可视化|图解/.test(h2)) return '问题图解';
  return h2 ? (h2.length <= 8 ? h2 : `${h2.slice(0, 7)}…`) : `演示 ${index + 1}`;
}

function sectionPriority(sec: Element): number {
  const id = sec.id || '';
  if (id === 'sec-demo' || id === 'sec-algo' || id === 'sec-demo1') return 0;
  if (sec.querySelector('.player')) return 1;
  if (id === 'sec-viz') return 2;
  if (id === 'sec-demo2') return 3;
  if (id === 'sec-try') return 4;
  return 5;
}

const RESKIN_CSS = `
  :root, [data-theme="light"] {
    --bg: #ffffff !important;
    --surface: #ffffff !important;
    --surface-2: #f6f7f9 !important;
    --surface-3: #eceef2 !important;
    --border: #e5e7eb !important;
    --border-strong: #d1d5db !important;
    --text: #0f172a !important;
    --text-2: #475569 !important;
    --text-3: #94a3b8 !important;
    --accent: #2563eb !important;
    --accent-2: #3b82f6 !important;
    --accent-contrast: #ffffff !important;
    --accent-soft: #eff6ff !important;
    --accent-line: #bfdbfe !important;
    --ok: #059669 !important;
    --ok-soft: #ecfdf5 !important;
    --ok-line: #a7f3d0 !important;
    --warn: #d97706 !important;
    --warn-soft: #fffbeb !important;
    --warn-line: #fde68a !important;
    --err: #e11d48 !important;
    --err-soft: #fff1f2 !important;
    --err-line: #fecdd3 !important;
    --font-sans: "Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif !important;
    --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace !important;
    --shadow: 0 1px 2px rgba(15, 23, 42, 0.04) !important;
  }
  [data-theme="dark"] {
    --bg: #171c26 !important;
    --surface: #171c26 !important;
    --surface-2: #1d2432 !important;
    --surface-3: #263042 !important;
    --border: #252f42 !important;
    --border-strong: #374661 !important;
    --text: #f1f5f9 !important;
    --text-2: #cbd5e1 !important;
    --text-3: #64748b !important;
    --accent: #38bdf8 !important;
    --accent-2: #7dd3fc !important;
    --accent-contrast: #0f172a !important;
    --accent-soft: rgba(56, 189, 248, 0.14) !important;
    --accent-line: rgba(56, 189, 248, 0.35) !important;
    --ok: #34d399 !important;
    --ok-soft: rgba(52, 211, 153, 0.14) !important;
    --ok-line: rgba(52, 211, 153, 0.35) !important;
    --warn: #fbbf24 !important;
    --warn-soft: rgba(251, 191, 36, 0.14) !important;
    --warn-line: rgba(251, 191, 36, 0.35) !important;
    --err: #fb7185 !important;
    --err-soft: rgba(251, 113, 133, 0.15) !important;
    --err-line: rgba(251, 113, 133, 0.35) !important;
  }
  html, body {
    background: var(--bg) !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow-x: hidden !important;
  }
  .progress, .toc, .head, .hero, .theme-btn, .toggle, #toggle, button[aria-label="切换主题"], footer, nav {
    display: none !important;
  }
  .shell {
    display: block !important;
    grid-template-columns: 1fr !important;
    max-width: 100% !important;
    padding: 8px 20px 20px !important;
    margin: 0 !important;
    gap: 0 !important;
  }
  .main {
    min-width: 0 !important;
  }
  .sec {
    display: none !important;
    border-top: 0 !important;
    padding: 12px 0 6px !important;
    margin: 0 !important;
  }
  .sec[data-atlas-active="true"] {
    display: block !important;
  }
  .sec-head {
    display: none !important;
  }
  .sec-desc {
    margin-bottom: 14px !important;
    font-size: 13.5px !important;
    color: var(--text-2) !important;
  }
  .stage {
    border-radius: 14px !important;
    padding: 20px !important;
    margin: 8px 0 12px !important;
    overflow-x: auto;
    border-color: var(--border) !important;
    background: var(--surface-2) !important;
  }
  .stage > div {
    min-width: min-content;
  }
  .sec > :is(.cine, .grid3, .track, #try-layout), .result .mx {
    max-width: 100%;
    overflow-x: auto;
    align-items: safe center;
    justify-content: safe center;
  }
  .result .target-tag {
    max-width: 100%;
    flex-wrap: wrap;
  }
  @media (max-width: 600px) {
    .shell { padding: 6px 12px 16px !important; }
    .stage { padding: 14px 12px !important; }
    .sec table { display: block; max-width: 100%; overflow-x: auto; }
    .formula { overflow-wrap: anywhere; }
  }
  @media (max-width: 320px) {
    .sec > .grid, .svgpair { grid-template-columns: minmax(0, 1fr) !important; }
  }
`;

export default function LegacyDemoCollapsible({
  demoUrl,
  problemTitle,
}: LegacyDemoCollapsibleProps) {
  const [open, setOpen] = React.useState(true);
  const [tabs, setTabs] = React.useState<StageTab[]>([]);
  const [activeTabId, setActiveTabId] = React.useState<string>('');
  const [ready, setReady] = React.useState(false);
  const iframeRef = React.useRef<HTMLIFrameElement | null>(null);
  const activeTabRef = React.useRef<string>('');

  const applyActiveTabToDoc = React.useCallback((doc: Document, tabId: string) => {
    const sections = Array.from(doc.querySelectorAll('.sec'));
    for (const sec of sections) {
      if (sec.id === tabId) {
        sec.setAttribute('data-atlas-active', 'true');
      } else {
        sec.removeAttribute('data-atlas-active');
      }
    }
    const iframe = iframeRef.current;
    if (iframe && doc.body) {
      requestAnimationFrame(() => {
        const h = Math.ceil(doc.body.getBoundingClientRect().height);
        if (h > 40) iframe.height = String(h);
      });
    }
  }, []);

  const handleSelectTab = (id: string) => {
    setActiveTabId(id);
    activeTabRef.current = id;
    const doc = iframeRef.current?.contentDocument;
    if (doc) applyActiveTabToDoc(doc, id);
  };

  React.useEffect(() => {
    if (!open) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    let observer: ResizeObserver | undefined;

    const syncTheme = () => {
      const doc = iframe.contentDocument;
      if (!doc?.body) return;
      const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      doc.documentElement.dataset.theme = theme;
      doc.body.dataset.theme = theme;
    };

    const fitContent = () => {
      const doc = iframe.contentDocument;
      if (!doc?.body) return;
      const height = Math.ceil(doc.body.getBoundingClientRect().height);
      if (height > 40 && iframe.height !== String(height)) {
        iframe.height = String(height);
      }
    };

    const initDoc = () => {
      observer?.disconnect();
      const doc = iframe.contentDocument;
      if (!doc?.body) return;

      syncTheme();

      let style = doc.getElementById('atlas-embed-style') as HTMLStyleElement | null;
      if (!style) {
        style = doc.createElement('style');
        style.id = 'atlas-embed-style';
        doc.head.appendChild(style);
      }
      style.textContent = RESKIN_CSS;

      const allSections = Array.from(doc.querySelectorAll('.sec'));
      const interactiveSections = allSections.filter((sec) => {
        if (sec.id && HIDDEN_SECTION_IDS.has(sec.id)) return false;
        const h2 = sec.querySelector('h2')?.textContent?.trim() || '';
        if (/^(多语言|代码实现|知识点总结|知识总结|相关题目|边界情况)/.test(h2)) return false;
        return Boolean(
          sec.id === 'sec-viz' ||
            sec.id === 'sec-try' ||
            sec.id?.startsWith('sec-demo') ||
            sec.id === 'sec-algo' ||
            sec.querySelector('.stage, .player, svg, canvas, input, button')
        );
      });

      const chosen = interactiveSections.length > 0 ? interactiveSections : allSections.slice(0, 1);

      // Assign stable ids & sort so step-by-step animation comes first
      chosen.forEach((sec, i) => {
        if (!sec.id) sec.id = `atlas-sec-${i}`;
      });
      chosen.sort((a, b) => sectionPriority(a) - sectionPriority(b));

      const discoveredTabs: StageTab[] = chosen.map((sec, idx) => ({
        id: sec.id,
        label: labelForSection(sec, idx),
      }));

      // Deduplicate labels if two sections got the same name
      const seenLabels = new Map<string, number>();
      const uniqueTabs = discoveredTabs.map((t) => {
        const count = seenLabels.get(t.label) ?? 0;
        seenLabels.set(t.label, count + 1);
        return count === 0 ? t : { ...t, label: `${t.label} ${count + 1}` };
      });

      const initialId =
        uniqueTabs.find((t) => t.id === activeTabRef.current)?.id ??
        uniqueTabs[0]?.id ??
        '';

      setTabs(uniqueTabs);
      setActiveTabId(initialId);
      activeTabRef.current = initialId;
      if (initialId) applyActiveTabToDoc(doc, initialId);

      fitContent();
      observer = new ResizeObserver(fitContent);
      observer.observe(doc.body, { box: 'border-box' });
      setReady(true);
    };

    iframe.addEventListener('load', initDoc);
    window.addEventListener('lc-theme-change', syncTheme);

    if (iframe.contentDocument?.readyState === 'complete' && iframe.contentDocument.querySelector('.shell')) {
      initDoc();
    }

    return () => {
      observer?.disconnect();
      iframe.removeEventListener('load', initDoc);
      window.removeEventListener('lc-theme-change', syncTheme);
    };
  }, [open, demoUrl, applyActiveTabToDoc]);

  return (
    <section className="atlas-stage overflow-hidden" aria-label="互动算法演示舞台">
      {/* Clean Stage Header with Segmented View Switcher */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5 border-b px-4 sm:px-5 py-3"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-lg shrink-0"
            style={{ background: 'var(--sky-surface)', color: 'var(--sky-ink)' }}
            aria-hidden="true"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </span>

          {tabs.length > 0 ? (
            <div
              className="inline-flex flex-wrap items-center gap-1 rounded-xl border p-0.5"
              style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}
              role="tablist"
              aria-label="演示视图切换"
            >
              {tabs.map((tab) => {
                const active = tab.id === activeTabId;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      if (!open) setOpen(true);
                      handleSelectTab(tab.id);
                    }}
                    className="rounded-lg px-3 py-1 text-[12.5px] font-medium cursor-pointer transition-colors"
                    style={{
                      background: active ? 'var(--sky-surface)' : 'transparent',
                      color: active ? 'var(--sky-ink)' : 'var(--muted)',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-[13.5px] font-semibold" style={{ color: 'var(--ink)' }}>
              互动演示舞台
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <a
            href={demoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="type-meta inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 no-underline transition-colors hover:border-[var(--hairline-strong)]"
            style={{
              borderColor: 'var(--hairline)',
              background: 'var(--surface)',
              color: 'var(--muted)',
            }}
          >
            <span>独立全屏</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            data-legacy-demo-toggle="true"
            className="type-meta inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 cursor-pointer transition-colors hover:border-[var(--hairline-strong)]"
            style={{
              borderColor: 'var(--hairline)',
              background: 'var(--surface)',
              color: 'var(--muted)',
            }}
            aria-expanded={open}
          >
            <span>{open ? '收起' : '展开'}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Seamless Interactive Stage Body */}
      {open && (
        <div
          className="relative transition-opacity duration-200"
          style={{
            background: 'var(--surface)',
            opacity: ready ? 1 : 0.35,
          }}
        >
          <iframe
            ref={iframeRef}
            src={demoUrl}
            title={`${problemTitle} 交互式算法演示`}
            className="block w-full border-0"
            height={420}
            style={{ background: 'var(--surface)' }}
          />
        </div>
      )}
    </section>
  );
}
