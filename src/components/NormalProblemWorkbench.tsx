import * as React from 'react';
import {
  ExternalLink,
  RotateCcw,
  ChevronLeft,
  Play,
  Pause,
  StepForward,
  SkipForward,
  Copy,
  Check,
  CircleDot,
  Layers,
  X,
} from 'lucide-react';
import { Slider } from './ui/slider';
import { LANG_STORAGE_KEY } from '../lib/progress';
import {
  buildMicroTimeline,
  normalizeCodeLine,
  resolveMacroActiveLine,
  type MacroFrame,
} from '../lib/micro-steps';
import type { ExtractedCodeTab } from '../lib/extract-problem-code';

interface NormalProblemWorkbenchProps {
  demoUrl: string | null;
  problemTitle: string;
  codeTabs: ExtractedCodeTab[];
}

interface StageTab {
  id: string;
  label: string;
  hasPlayer: boolean;
}

type DebugMode = 'macro' | 'micro';

const SPEEDS = [0.5, 1, 2] as const;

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
  return h2 ? (h2.length <= 8 ? h2 : `${h2.slice(0, 7)}…`) : `扩展视图 ${index + 1}`;
}

function sectionPriority(sec: Element): number {
  const id = sec.id || '';
  if (sec.querySelector('.player')) {
    if (id === 'sec-demo' || id === 'sec-algo' || id === 'sec-demo1') return 0;
    return 1;
  }
  if (id === 'sec-viz') return 2;
  if (id === 'sec-try') return 3;
  return 4;
}

function snapshotIframeFrame(doc: Document): { frame: MacroFrame; total: number } {
  const activeSec =
    doc.querySelector('.sec[data-atlas-active="true"]') ??
    doc.querySelector('#sec-demo, #sec-algo, #sec-demo1');

  const player = activeSec?.querySelector('.player') ?? doc.querySelector('.player');

  let step = 0;
  let total = 1;
  const pinfo = player?.querySelector('.pinfo')?.textContent?.trim() || '';
  const m = pinfo.match(/(\d+)\s*\/\s*(\d+)/);
  if (m) {
    step = Math.max(0, parseInt(m[1], 10) - 1);
    total = Math.max(1, parseInt(m[2], 10));
  }

  const descEl =
    activeSec?.querySelector('.stepdesc, [id$="-desc"]') ??
    doc.querySelector('.stepdesc, #demo-desc');
  const desc = descEl?.textContent?.replace(/\s+/g, ' ').trim() || '';
  const descCodes = descEl
    ? Array.from(descEl.querySelectorAll('code, b, strong'))
        .map((el) => el.textContent?.trim() || '')
        .filter(Boolean)
    : [];

  let hlLineText = '';
  let hlLineRatio: number | null = null;
  const codePre = doc.getElementById('code-pre');
  if (codePre) {
    const allLns = Array.from(codePre.querySelectorAll('.ln'));
    const hlIdx = allLns.findIndex((el) => el.classList.contains('hl'));
    if (hlIdx !== -1) {
      hlLineText = allLns[hlIdx].textContent || '';
      const nonEmpty = allLns
        .map((el, i) => ({ i, txt: normalizeCodeLine(el.textContent || '') }))
        .filter((item) => item.txt && !item.txt.startsWith('from ') && !item.txt.startsWith('import '));
      const pos = nonEmpty.findIndex((item) => item.i === hlIdx);
      if (pos !== -1 && nonEmpty.length > 1) {
        hlLineRatio = pos / (nonEmpty.length - 1);
      }
    }
  }

  return {
    total,
    frame: { step, desc, descCodes, hlLineText, hlLineRatio },
  };
}

function scanAllMacroFrames(doc: Document): MacroFrame[] {
  const activeSec =
    doc.querySelector('.sec[data-atlas-active="true"]') ??
    doc.querySelector('#sec-demo, #sec-algo, #sec-demo1');
  const player = activeSec?.querySelector('.player') ?? doc.querySelector('.player');
  const initial = snapshotIframeFrame(doc);
  if (!player || initial.total <= 1 || initial.total > 60) {
    return [initial.frame];
  }

  const resetBtn = player.querySelector<HTMLButtonElement>('[data-act="reset"]');
  const nextBtn = player.querySelector<HTMLButtonElement>('[data-act="next"]');
  if (!nextBtn) return [initial.frame];

  const savedStep = initial.frame.step;
  if (resetBtn) resetBtn.click();

  const frames: MacroFrame[] = [];
  for (let i = 0; i < initial.total; i++) {
    const snap = snapshotIframeFrame(doc);
    frames.push({ ...snap.frame, step: i });
    if (i < initial.total - 1) nextBtn.click();
  }

  // Restore original frame position silently
  if (resetBtn) resetBtn.click();
  for (let i = 0; i < savedStep; i++) nextBtn.click();

  return frames;
}

const PURE_STAGE_CSS = `
  :root, [data-theme="light"] {
    --bg: #ffffff !important;
    --surface: #ffffff !important;
    --surface-2: #f8fafc !important;
    --surface-3: #eef2f6 !important;
    --border: #e5e7eb !important;
    --border-strong: #cbd5e1 !important;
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
    padding: 12px 18px 18px !important;
    margin: 0 !important;
    gap: 0 !important;
  }
  .main { min-width: 0 !important; }
  .sec {
    display: none !important;
    border-top: 0 !important;
    padding: 4px 0 !important;
    margin: 0 !important;
  }
  .sec[data-atlas-active="true"] { display: block !important; }
  .sec-head { display: none !important; }

  html[data-atlas-pure="true"] .sec-desc,
  html[data-atlas-pure="true"] .player,
  html[data-atlas-pure="true"] .speed,
  html[data-atlas-pure="true"] .stepdesc,
  html[data-atlas-pure="true"] .leg,
  html[data-atlas-pure="true"] .callout,
  html[data-atlas-pure="true"] .sec > table,
  html[data-atlas-pure="true"] .sec > .tblwrap,
  html[data-atlas-pure="true"] .sec > .tbl-wrap,
  html[data-atlas-pure="true"] .sec > .table-wrap,
  html[data-atlas-pure="true"] .stage .tbl,
  html[data-atlas-pure="true"] .stage table.tbl {
    display: none !important;
  }
  html[data-atlas-pure="true"] .stage {
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
    padding: 8px 4px !important;
    margin: 0 !important;
  }

  html[data-atlas-pure="false"] .sec-desc {
    margin-bottom: 12px !important;
    font-size: 13px !important;
    color: var(--text-2) !important;
  }
  html[data-atlas-pure="false"] .stage {
    border-radius: 14px !important;
    padding: 18px !important;
    margin: 6px 0 10px !important;
    border-color: var(--border) !important;
    background: var(--surface-2) !important;
  }

  .stage { overflow-x: auto; }
  .stage > div { min-width: min-content; }
  .sec > :is(.cine, .grid3, .track, #try-layout), .result .mx {
    max-width: 100%;
    overflow-x: auto;
    align-items: safe center;
    justify-content: safe center;
  }
  .result .target-tag { max-width: 100%; flex-wrap: wrap; }
  @media (max-width: 600px) {
    .shell { padding: 8px 10px 12px !important; }
    .sec table { display: block; max-width: 100%; overflow-x: auto; }
    .formula { overflow-wrap: anywhere; }
  }
`;

export default function NormalProblemWorkbench({
  demoUrl,
  problemTitle,
  codeTabs,
}: NormalProblemWorkbenchProps) {
  const [tabs, setTabs] = React.useState<StageTab[]>([]);
  const [primaryTabId, setPrimaryTabId] = React.useState('');
  const [activeTabId, setActiveTabId] = React.useState('');
  const [extraMenuOpen, setExtraMenuOpen] = React.useState(false);
  const [demoReady, setDemoReady] = React.useState(false);

  // Dual Debug Mode: 'macro' (关键步) vs 'micro' (逐行单步 — animation waits for code!)
  const [debugMode, setDebugMode] = React.useState<DebugMode>('macro');
  const [macroFrames, setMacroFrames] = React.useState<MacroFrame[]>([]);
  const [macroStep, setMacroStep] = React.useState(0);
  const [macroTotal, setMacroTotal] = React.useState(1);
  const [liveFrame, setLiveFrame] = React.useState<MacroFrame>({
    step: 0,
    desc: '',
    descCodes: [],
    hlLineText: '',
    hlLineRatio: null,
  });
  const [microIndex, setMicroIndex] = React.useState(0);

  // Debugger UI states
  const [activeLang, setActiveLang] = React.useState<string>(
    codeTabs.find((t) => t.lang === 'go')?.lang ?? codeTabs[0]?.lang ?? 'go'
  );
  const [isDark, setIsDark] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [speedIdx, setSpeedIdx] = React.useState(1);
  const [breakpoints, setBreakpoints] = React.useState<Set<number>>(() => new Set());
  const [hitBreakpoint, setHitBreakpoint] = React.useState<number | null>(null);

  const iframeRef = React.useRef<HTMLIFrameElement | null>(null);
  const activeTabRef = React.useRef('');
  const primaryTabRef = React.useRef('');
  const scanningRef = React.useRef(false);
  const codeContainerRef = React.useRef<HTMLDivElement | null>(null);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const extraMenuRef = React.useRef<HTMLDivElement | null>(null);
  const isInViewRef = React.useRef(false);

  const activeTab = codeTabs.find((t) => t.lang === activeLang) ?? codeTabs[0];
  const speed = SPEEDS[speedIdx];
  const isPrimaryAnimView = !activeTabId || activeTabId === primaryTabId;
  const extraTabs = React.useMemo(
    () => tabs.filter((t) => t.id !== primaryTabId),
    [tabs, primaryTabId]
  );

  // Build fine-grained line-by-line micro timeline whenever macroFrames or language changes
  const microSteps = React.useMemo(() => {
    if (!activeTab || macroFrames.length === 0) return [];
    return buildMicroTimeline(activeTab.rawCode, macroFrames);
  }, [activeTab, macroFrames]);

  const safeMicroIdx = Math.max(0, Math.min(microIndex, Math.max(0, microSteps.length - 1)));
  const currentMicro = microSteps[safeMicroIdx] ?? null;

  // Unified active progress values depending on mode
  const currentStep = debugMode === 'micro' ? safeMicroIdx : macroStep;
  const totalSteps = debugMode === 'micro' ? Math.max(1, microSteps.length) : macroTotal;

  const activeLineNumber = React.useMemo(() => {
    if (!activeTab) return 1;
    if (debugMode === 'micro' && currentMicro) return currentMicro.lineNum;
    return resolveMacroActiveLine(activeTab.rawCode, liveFrame, macroTotal);
  }, [activeTab, debugMode, currentMicro, liveFrame, macroTotal]);

  const isReturnStep =
    debugMode === 'micro'
      ? Boolean(currentMicro?.isReturn)
      : macroTotal > 1 && macroStep >= macroTotal - 1;

  React.useEffect(() => {
    const onTheme = () => setIsDark(document.documentElement.getAttribute('data-theme') === 'dark');
    onTheme();
    window.addEventListener('lc-theme-change', onTheme);
    return () => window.removeEventListener('lc-theme-change', onTheme);
  }, []);

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && codeTabs.some((t) => t.lang === saved)) setActiveLang(saved);
    } catch {}
  }, [codeTabs]);

  React.useEffect(() => {
    if (!extraMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!extraMenuRef.current?.contains(e.target as Node)) setExtraMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExtraMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [extraMenuOpen]);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      isInViewRef.current = true;
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        isInViewRef.current = entry.isIntersecting;
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Move iframe animation to exact macro frame index
  const syncIframeToMacro = React.useCallback((targetMacro: number) => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const activeSec =
      doc.querySelector('.sec[data-atlas-active="true"]') ??
      doc.querySelector('#sec-demo, #sec-algo, #sec-demo1');
    const player = activeSec?.querySelector('.player') ?? doc.querySelector('.player');
    if (!player) return;

    const currentSnap = snapshotIframeFrame(doc);
    const clamped = Math.max(0, Math.min(currentSnap.total - 1, targetMacro));
    let cur = currentSnap.frame.step;
    if (cur === clamped) {
      setLiveFrame(currentSnap.frame);
      setMacroStep(cur);
      setMacroTotal(currentSnap.total);
      return;
    }

    const prevBtn = player.querySelector<HTMLButtonElement>('[data-act="prev"]');
    const nextBtn = player.querySelector<HTMLButtonElement>('[data-act="next"]');
    const resetBtn = player.querySelector<HTMLButtonElement>('[data-act="reset"]');

    scanningRef.current = true;
    try {
      if (clamped === 0 && resetBtn) {
        resetBtn.click();
        cur = 0;
      } else {
        if (clamped < cur && cur - clamped > clamped && resetBtn) {
          resetBtn.click();
          cur = 0;
        }
        let ops = 0;
        while (cur < clamped && nextBtn && ops++ < 120) {
          nextBtn.click();
          cur++;
        }
        while (cur > clamped && prevBtn && ops++ < 120) {
          prevBtn.click();
          cur--;
        }
      }
      const nextSnap = snapshotIframeFrame(doc);
      setLiveFrame(nextSnap.frame);
      setMacroStep(nextSnap.frame.step);
      setMacroTotal(nextSnap.total);
    } finally {
      scanningRef.current = false;
    }
  }, []);

  // Unified step navigation for BOTH macro & micro modes
  const goToStep = React.useCallback(
    (nextStep: number) => {
      if (debugMode === 'micro' && microSteps.length > 0) {
        const clamped = Math.max(0, Math.min(microSteps.length - 1, nextStep));
        setMicroIndex(clamped);
        const targetMacro = microSteps[clamped].macroStep;
        syncIframeToMacro(targetMacro);
      } else {
        syncIframeToMacro(nextStep);
      }
    },
    [debugMode, microSteps, syncIframeToMacro]
  );

  // Switch cleanly between 关键步 and 逐行单步 preserving current visual frame
  const handleSwitchMode = (nextMode: DebugMode) => {
    if (nextMode === debugMode) return;
    setIsPlaying(false);
    setHitBreakpoint(null);
    if (nextMode === 'micro') {
      const idx = microSteps.findIndex((m) => m.macroStep === macroStep);
      setMicroIndex(idx >= 0 ? idx : 0);
    } else if (currentMicro) {
      syncIframeToMacro(currentMicro.macroStep);
    }
    setDebugMode(nextMode);
  };

  // Breakpoint auto-pause in BOTH modes
  const prevStepKeyRef = React.useRef(`${debugMode}:${currentStep}`);
  React.useEffect(() => {
    const key = `${debugMode}:${currentStep}`;
    if (isPlaying && key !== prevStepKeyRef.current && breakpoints.has(activeLineNumber)) {
      setIsPlaying(false);
      setHitBreakpoint(activeLineNumber);
    } else if (key !== prevStepKeyRef.current) {
      setHitBreakpoint(null);
    }
    prevStepKeyRef.current = key;
  }, [debugMode, currentStep, activeLineNumber, breakpoints, isPlaying]);

  // Auto-play timer (slightly brisker in 逐行单步 mode so line-by-line feels crisp!)
  React.useEffect(() => {
    if (!isPlaying) return;
    if (totalSteps <= 1 || currentStep >= totalSteps - 1) {
      setIsPlaying(false);
      return;
    }
    const baseMs = debugMode === 'micro' ? 680 : 940;
    const timer = window.setTimeout(() => goToStep(currentStep + 1), Math.round(baseMs / speed));
    return () => window.clearTimeout(timer);
  }, [isPlaying, debugMode, currentStep, totalSteps, speed, goToStep]);

  // Keyboard shortcuts
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      if (!isInViewRef.current || totalSteps <= 1 || !isPrimaryAnimView) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        goToStep(currentStep + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        goToStep(currentStep - 1);
      } else if (e.key === ' ' && target?.tagName !== 'BUTTON') {
        e.preventDefault();
        if (currentStep >= totalSteps - 1) {
          goToStep(0);
          setIsPlaying(true);
        } else {
          setIsPlaying((p) => !p);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentStep, totalSteps, isPrimaryAnimView, goToStep]);

  // Auto-scroll active line inside code viewport
  React.useLayoutEffect(() => {
    const container = codeContainerRef.current;
    if (!container) return;
    const activeRow = container.querySelector<HTMLElement>('[data-active-line="true"]');
    if (!activeRow) return;
    const row = activeRow.getBoundingClientRect();
    const top = row.top - container.getBoundingClientRect().top - container.clientTop;
    const height = container.clientHeight;
    if (top < 28 || top + row.height > height - 28) {
      container.scrollTop += top + (row.height - height) / 2;
    }
  }, [activeLineNumber, activeLang]);

  const applyActiveTabToDoc = React.useCallback((doc: Document, tabId: string, isPure: boolean) => {
    doc.documentElement.dataset.atlasPure = String(isPure);
    const sections = Array.from(doc.querySelectorAll('.sec'));
    for (const sec of sections) {
      if (sec.id === tabId) sec.setAttribute('data-atlas-active', 'true');
      else sec.removeAttribute('data-atlas-active');
    }

    scanningRef.current = true;
    try {
      const snap = snapshotIframeFrame(doc);
      setLiveFrame(snap.frame);
      setMacroStep(snap.frame.step);
      setMacroTotal(snap.total);
      if (isPure) {
        const allFrames = scanAllMacroFrames(doc);
        setMacroFrames(allFrames);
        setMicroIndex(0);
      }
    } finally {
      scanningRef.current = false;
    }

    const iframe = iframeRef.current;
    if (iframe && doc.body) {
      requestAnimationFrame(() => {
        const h = Math.ceil(doc.body.getBoundingClientRect().height);
        if (h > 40) iframe.height = String(h);
      });
    }
  }, []);

  const selectStageTab = (id: string) => {
    setIsPlaying(false);
    setExtraMenuOpen(false);
    setActiveTabId(id);
    activeTabRef.current = id;
    const isPure = id === primaryTabRef.current;
    const doc = iframeRef.current?.contentDocument;
    if (doc) applyActiveTabToDoc(doc, id, isPure);
  };

  React.useEffect(() => {
    if (!demoUrl) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    let resizeObs: ResizeObserver | undefined;
    let mutObs: MutationObserver | undefined;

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
      resizeObs?.disconnect();
      mutObs?.disconnect();
      const doc = iframe.contentDocument;
      if (!doc?.body) return;

      syncTheme();

      let style = doc.getElementById('atlas-embed-style') as HTMLStyleElement | null;
      if (!style) {
        style = doc.createElement('style');
        style.id = 'atlas-embed-style';
        doc.head.appendChild(style);
      }
      style.textContent = PURE_STAGE_CSS;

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
      chosen.forEach((sec, i) => {
        if (!sec.id) sec.id = `atlas-sec-${i}`;
      });
      chosen.sort((a, b) => sectionPriority(a) - sectionPriority(b));

      const discovered: StageTab[] = chosen.map((sec, idx) => ({
        id: sec.id,
        label: labelForSection(sec, idx),
        hasPlayer: Boolean(sec.querySelector('.player')),
      }));
      const seenLabels = new Map<string, number>();
      const uniqueTabs = discovered.map((t) => {
        const count = seenLabels.get(t.label) ?? 0;
        seenLabels.set(t.label, count + 1);
        return count === 0 ? t : { ...t, label: `${t.label} ${count + 1}` };
      });

      const firstId = uniqueTabs[0]?.id ?? '';
      const initialId = uniqueTabs.find((t) => t.id === activeTabRef.current)?.id ?? firstId;

      setTabs(uniqueTabs);
      setPrimaryTabId(firstId);
      primaryTabRef.current = firstId;
      setActiveTabId(initialId);
      activeTabRef.current = initialId;
      if (initialId) applyActiveTabToDoc(doc, initialId, initialId === firstId);

      let scheduled = false;
      mutObs = new MutationObserver(() => {
        if (scanningRef.current || scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
          scheduled = false;
          if (scanningRef.current) return;
          const snap = snapshotIframeFrame(doc);
          setLiveFrame(snap.frame);
          setMacroStep(snap.frame.step);
          setMacroTotal(snap.total);
        });
      });
      mutObs.observe(doc.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['class'],
      });

      fitContent();
      resizeObs = new ResizeObserver(fitContent);
      resizeObs.observe(doc.body, { box: 'border-box' });
      setDemoReady(true);
    };

    iframe.addEventListener('load', initDoc);
    window.addEventListener('lc-theme-change', syncTheme);
    if (iframe.contentDocument?.readyState === 'complete' && iframe.contentDocument.querySelector('.shell')) {
      initDoc();
    }

    return () => {
      resizeObs?.disconnect();
      mutObs?.disconnect();
      iframe.removeEventListener('load', initDoc);
      window.removeEventListener('lc-theme-change', syncTheme);
    };
  }, [demoUrl, applyActiveTabToDoc]);

  const handleSelectLang = (lang: string) => {
    setActiveLang(lang);
    setBreakpoints(new Set());
    setHitBreakpoint(null);
    setMicroIndex(0);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {}
  };

  const toggleBreakpoint = (lineNum: number) => {
    setHitBreakpoint(null);
    setBreakpoints((prev) => {
      const next = new Set(prev);
      if (next.has(lineNum)) next.delete(lineNum);
      else next.add(lineNum);
      return next;
    });
  };

  const handleCopy = async () => {
    if (!activeTab) return;
    try {
      await navigator.clipboard.writeText(activeTab.rawCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  const hasInteractivePlayer = demoUrl !== null && macroTotal > 1 && isPrimaryAnimView;
  const activeExtraTab = !isPrimaryAnimView ? tabs.find((t) => t.id === activeTabId) : null;
  const animationWaitingForCode =
    debugMode === 'micro' && currentMicro !== null && currentMicro.subTotal > 1;

  return (
    <div
      ref={rootRef}
      className="atlas-stage flex flex-col overflow-hidden xl:min-h-[calc(100vh-8.75rem)]"
      data-normal-workbench="true"
    >
      {/* Tall Viewport-Filling Two-Focus Split Surface */}
      <div
        className={
          !demoUrl || codeTabs.length === 0
            ? 'flex-1 grid grid-cols-1'
            : 'flex-1 grid grid-cols-1 xl:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] divide-y xl:divide-y-0 xl:divide-x divide-[var(--hairline)]'
        }
      >
        {/* LEFT FOCUS: Pure Animation Stage */}
        {demoUrl && (
          <div className="flex flex-col min-w-0" style={{ background: 'var(--surface)' }}>
            <div
              className="flex h-11 shrink-0 items-center justify-between gap-2 border-b px-4"
              style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
            >
              <div className="flex items-center gap-2.5">
                {activeExtraTab ? (
                  <>
                    <button
                      type="button"
                      onClick={() => selectStageTab(primaryTabId)}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[12px] font-medium cursor-pointer transition-colors"
                      style={{
                        borderColor: 'var(--sky-border)',
                        background: 'var(--sky-surface)',
                        color: 'var(--sky-ink)',
                      }}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>返回联动动画</span>
                    </button>
                    <span className="text-[12.5px] font-semibold" style={{ color: 'var(--ink)' }}>
                      {activeExtraTab.label}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
                      动画演示
                    </span>
                    {animationWaitingForCode && currentMicro && (
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11.5px] font-medium"
                        style={{
                          borderColor: 'var(--sky-border)',
                          background: 'var(--sky-surface)',
                          color: 'var(--sky-ink)',
                        }}
                        data-waiting-badge="true"
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--sky-border)' }} />
                        动画帧 {currentMicro.macroStep + 1}/{currentMicro.macroTotal} · 等待代码 ({currentMicro.subIndex + 1}/{currentMicro.subTotal})
                      </span>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {extraTabs.length > 0 && (
                  <div ref={extraMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setExtraMenuOpen((v) => !v)}
                      className="inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium cursor-pointer transition-colors hover:border-[var(--hairline-strong)]"
                      style={{
                        borderColor: extraMenuOpen || activeExtraTab ? 'var(--sky-border)' : 'var(--hairline)',
                        background: activeExtraTab ? 'var(--sky-surface)' : 'var(--surface)',
                        color: activeExtraTab ? 'var(--sky-ink)' : 'var(--muted)',
                      }}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>更多演示</span>
                    </button>

                    {extraMenuOpen && (
                      <div
                        className="absolute right-0 top-full mt-1.5 z-40 min-w-[148px] overflow-hidden rounded-xl border p-1"
                        style={{
                          borderColor: 'var(--hairline-strong)',
                          background: 'var(--surface)',
                          boxShadow: 'var(--shadow-card)',
                        }}
                      >
                        {tabs.map((tab) => {
                          const active = tab.id === activeTabId;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => selectStageTab(tab.id)}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] cursor-pointer transition-colors hover:bg-[var(--canvas-soft)]"
                              style={{
                                color: active ? 'var(--sky-ink)' : 'var(--body)',
                                background: active ? 'var(--sky-surface)' : undefined,
                                fontWeight: active ? 600 : 400,
                              }}
                            >
                              <span className="truncate">{tab.label}</span>
                              {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                        <div className="my-1 border-t" style={{ borderColor: 'var(--hairline)' }} />
                        <a
                          href={demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] no-underline hover:bg-[var(--canvas-soft)]"
                          style={{ color: 'var(--muted)' }}
                        >
                          <span>独立全屏打开</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div
              className={`flex-1 flex flex-col justify-center px-3 py-4 transition-opacity duration-200 ${
                isPrimaryAnimView ? 'min-h-[460px] xl:min-h-[580px]' : ''
              }`}
              style={{ background: 'var(--surface)', opacity: demoReady ? 1 : 0.35 }}
            >
              <iframe
                ref={iframeRef}
                src={demoUrl}
                title={`${problemTitle} 算法联动演示`}
                className="block w-full border-0"
                height={420}
                style={{ background: 'var(--surface)' }}
              />
            </div>
          </div>
        )}

        {/* RIGHT FOCUS: Spacious Dual-Theme Live Synced Code Debugger */}
        {activeTab && (
          <div
            className="flex flex-col font-mono select-none min-w-0"
            style={{ background: 'var(--code-bg)', color: 'var(--code-text)' }}
            data-normal-debugger="true"
            aria-label="同步代码调试区"
          >
            <div
              className="flex h-11 shrink-0 items-center justify-between gap-1.5 border-b px-3"
              style={{ background: 'var(--code-chrome)', borderColor: 'var(--code-border)' }}
            >
              <div className="flex items-center gap-0.5 overflow-x-auto" role="tablist" aria-label="代码语言切换">
                {codeTabs.map((tab) => {
                  const isActive = tab.lang === activeTab.lang;
                  return (
                    <button
                      key={tab.lang}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectLang(tab.lang)}
                      className="inline-flex items-center rounded-lg px-2.5 py-1 text-[12px] whitespace-nowrap transition-colors cursor-pointer"
                      style={{
                        background: isActive ? 'var(--code-bg)' : 'transparent',
                        color: isActive ? 'var(--code-accent)' : 'var(--code-muted)',
                        fontWeight: isActive ? 600 : 500,
                        border: isActive ? '1px solid var(--code-border)' : '1px solid transparent',
                      }}
                    >
                      {tab.filename}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {breakpoints.size > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBreakpoints(new Set());
                      setHitBreakpoint(null);
                    }}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border px-2 font-sans text-[11.5px] font-medium cursor-pointer"
                    style={{
                      borderColor: 'var(--pink-border)',
                      background: 'var(--pink-surface)',
                      color: 'var(--pink-ink)',
                    }}
                    title="点击清除全部断点"
                  >
                    <CircleDot className="h-3 w-3" />
                    <span>{breakpoints.size}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 font-sans text-[12px] font-medium transition-colors cursor-pointer"
                  style={{
                    borderColor: copied ? 'var(--emerald-border)' : 'var(--code-border)',
                    background: 'var(--code-bg)',
                    color: copied ? 'var(--code-return)' : 'var(--code-muted)',
                  }}
                  aria-label="复制当前语言代码"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? '已复制' : '复制'}</span>
                </button>
              </div>
            </div>

            <div
              ref={codeContainerRef}
              className="flex-1 overflow-auto py-4 text-[13.5px] xl:text-[14px] leading-[1.9] select-text min-h-[420px] xl:min-h-[580px] xl:max-h-[calc(100vh-17.5rem)]"
              style={{ background: 'var(--code-bg)' }}
            >
              <div className="min-w-max">
                {activeTab.lines.map((tokens, idx) => {
                  const lineNum = idx + 1;
                  const isActive = hasInteractivePlayer && lineNum === activeLineNumber;
                  const hasBp = breakpoints.has(lineNum);

                  return (
                    <div
                      key={lineNum}
                      data-active-line={isActive ? 'true' : undefined}
                      className="group relative flex items-baseline pr-5 pl-2 transition-colors duration-150"
                      style={{
                        background: isActive
                          ? isReturnStep
                            ? 'var(--code-line-return)'
                            : 'var(--code-line-active)'
                          : 'transparent',
                      }}
                    >
                      {isActive && (
                        <span
                          className="pointer-events-none absolute left-0 top-0 bottom-0 w-[3px] rounded-r-full"
                          style={{
                            background: isReturnStep ? 'var(--code-return)' : 'var(--code-accent)',
                          }}
                        />
                      )}

                      <button
                        type="button"
                        onClick={() => toggleBreakpoint(lineNum)}
                        title={hasBp ? `取消第 ${lineNum} 行断点` : `点击在第 ${lineNum} 行打断点`}
                        aria-label={`第 ${lineNum} 行断点切换`}
                        className="mr-3.5 inline-flex w-11 shrink-0 items-center justify-end gap-1.5 select-none cursor-pointer bg-transparent border-0 p-0"
                      >
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 transition-opacity ${
                            hasBp ? 'opacity-100' : 'opacity-0 group-hover:opacity-45'
                          }`}
                          style={{ background: 'var(--pink-border)' }}
                        />
                        <span
                          className="w-6 text-right text-[12px] tabular-nums"
                          style={{
                            color: isActive
                              ? isReturnStep
                                ? 'var(--code-return)'
                                : 'var(--code-accent)'
                              : 'var(--code-gutter)',
                            fontWeight: isActive ? 600 : 400,
                          }}
                        >
                          {lineNum}
                        </span>
                      </button>

                      <span className="whitespace-pre">
                        {tokens.length === 0
                          ? ' '
                          : tokens.map((tok, tIdx) => (
                              <span
                                key={tIdx}
                                style={{
                                  color: (isDark ? tok.darkColor : tok.lightColor) || 'var(--code-text)',
                                  fontStyle: tok.fontStyle && tok.fontStyle & 1 ? 'italic' : undefined,
                                  fontWeight: tok.fontStyle && tok.fontStyle & 2 ? 600 : undefined,
                                }}
                              >
                                {tok.content}
                              </span>
                            ))}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ONE UNIFIED BOTTOM DOCK: Narration + Mode Switcher (关键步 / 逐行单步) + Playback Scrubber */}
      {hasInteractivePlayer && (
        <div
          className="shrink-0 border-t px-4 sm:px-6 py-3.5 space-y-3"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
          data-normal-debug-controls="true"
        >
          {/* Step Narration Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-[24px]">
            <div className="flex flex-wrap items-baseline gap-2 min-w-0">
              {debugMode === 'micro' && currentMicro && (
                <span
                  className="shrink-0 rounded-md border px-2 py-0.5 font-mono text-[11.5px] font-semibold"
                  style={{
                    borderColor: isReturnStep ? 'var(--emerald-border)' : 'var(--sky-border)',
                    background: isReturnStep ? 'var(--emerald-surface)' : 'var(--sky-surface)',
                    color: isReturnStep ? 'var(--emerald-ink)' : 'var(--sky-ink)',
                  }}
                >
                  第 {currentMicro.lineNum} 行 · {currentMicro.lineNote}
                </span>
              )}
              <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--body)' }}>
                {debugMode === 'micro' && currentMicro ? currentMicro.macroDesc : liveFrame.desc}
              </p>
            </div>

            {hitBreakpoint !== null && (
              <span
                className="shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-semibold"
                style={{
                  borderColor: 'var(--pink-border)',
                  background: 'var(--pink-surface)',
                  color: 'var(--pink-ink)',
                }}
              >
                ● 已命中断点 · 第 {hitBreakpoint} 行
              </span>
            )}
          </div>

          {/* Playback Controls + Mode Switcher + Wide Progress Scrubber */}
          <div className="flex flex-wrap items-center gap-2.5 font-mono select-none">
            {/* Step Granularity Mode Switcher */}
            {microSteps.length > macroTotal && (
              <div
                className="inline-flex items-center rounded-full border p-0.5 font-sans shrink-0"
                style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}
                role="radiogroup"
                aria-label="调试步进模式"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={debugMode === 'macro'}
                  onClick={() => handleSwitchMode('macro')}
                  className="rounded-full px-2.5 py-1 text-[12px] font-medium cursor-pointer transition-colors"
                  style={{
                    background: debugMode === 'macro' ? 'var(--ink)' : 'transparent',
                    color: debugMode === 'macro' ? 'var(--ink-inverse)' : 'var(--muted)',
                  }}
                >
                  关键步
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={debugMode === 'micro'}
                  onClick={() => handleSwitchMode('micro')}
                  className="rounded-full px-2.5 py-1 text-[12px] font-medium cursor-pointer transition-colors"
                  style={{
                    background: debugMode === 'micro' ? 'var(--sky-border)' : 'transparent',
                    color: debugMode === 'micro' ? '#ffffff' : 'var(--muted)',
                  }}
                  title="代码逐行推进，动画在对应帧等待代码执行完毕"
                >
                  逐行单步
                </button>
              </div>
            )}

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setHitBreakpoint(null);
                  goToStep(0);
                }}
                disabled={currentStep === 0}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
                style={{ color: 'var(--muted)' }}
                title="回到第一步"
                aria-label="Restart"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setHitBreakpoint(null);
                  goToStep(currentStep - 1);
                }}
                disabled={currentStep === 0}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
                style={{ color: 'var(--muted)' }}
                title="上一步 (←)"
                aria-label="Back"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setHitBreakpoint(null);
                  if (currentStep >= totalSteps - 1) {
                    goToStep(0);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-transform active:scale-95 cursor-pointer shadow-sm"
                style={{ background: 'var(--sky-border)', color: '#ffffff' }}
                title={isPlaying ? '暂停 (Space)' : '联动自动播放 (Space)'}
                aria-label={isPlaying ? 'Pause' : 'Auto'}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[0.5px]" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setHitBreakpoint(null);
                  goToStep(currentStep + 1);
                }}
                disabled={currentStep >= totalSteps - 1}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
                style={{ color: 'var(--muted)' }}
                title="单步执行 (→)"
                aria-label="Step Over"
              >
                <StepForward className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setHitBreakpoint(null);
                  goToStep(totalSteps - 1);
                }}
                disabled={currentStep >= totalSteps - 1}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
                style={{ color: 'var(--muted)' }}
                title="跳至最终步"
                aria-label="Jump to End"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex-1 min-w-[100px] px-2">
              <Slider
                value={[currentStep]}
                min={0}
                max={Math.max(1, totalSteps - 1)}
                step={1}
                onValueChange={(vals) => {
                  setIsPlaying(false);
                  setHitBreakpoint(null);
                  goToStep(vals[0] ?? 0);
                }}
                aria-label="动画与代码联动进度"
              />
            </div>

            <span className="shrink-0 text-[12.5px] tabular-nums" style={{ color: 'var(--muted)' }}>
              {currentStep + 1} / {totalSteps}
            </span>

            <button
              type="button"
              onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
              className="shrink-0 rounded-md border px-2 py-0.5 text-[12px] tabular-nums cursor-pointer"
              style={{
                borderColor: 'var(--hairline)',
                background: 'var(--surface)',
                color: 'var(--muted)',
              }}
              title="切换播放速度"
            >
              {speed}×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
