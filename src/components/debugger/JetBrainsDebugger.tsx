import * as React from 'react';
import { motion } from 'motion/react';
import {
  RotateCcw,
  ChevronLeft,
  Play,
  Pause,
  StepForward,
  SkipForward,
  Copy,
  Check,
} from 'lucide-react';
import { Slider } from '../ui/slider';
import { LANG_STORAGE_KEY } from '../../lib/progress';
import type {
  DebuggerLang,
  DebuggerStep,
  HighlightedLanguageFile,
} from './types';

interface JetBrainsDebuggerProps {
  files: HighlightedLanguageFile[];
  steps: DebuggerStep[];
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  isPlaying?: boolean;
  onPlayingChange?: (next: boolean) => void;
  speed?: number;
  onCycleSpeed?: () => void;
}

const SPEEDS = [0.5, 1, 2] as const;

export default function JetBrainsDebugger({
  files,
  steps,
  stepIndex,
  onStepChange,
  isPlaying: controlledPlaying,
  onPlayingChange,
  speed: controlledSpeed,
  onCycleSpeed,
}: JetBrainsDebuggerProps) {
  const [activeLang, setActiveLang] = React.useState<DebuggerLang>(
    files.find((f) => f.lang === 'go')?.lang ?? files[0]?.lang ?? 'go'
  );
  const [internalPlaying, setInternalPlaying] = React.useState(false);
  const [speedIdx, setSpeedIdx] = React.useState(1);
  const isControlledPlayback = controlledPlaying !== undefined && onPlayingChange !== undefined;
  const isPlaying = isControlledPlayback ? controlledPlaying : internalPlaying;
  const setIsPlaying = React.useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved = typeof next === 'function' ? next(isPlaying) : next;
      if (isControlledPlayback) onPlayingChange(resolved);
      else setInternalPlaying(resolved);
    },
    [isControlledPlayback, isPlaying, onPlayingChange]
  );
  const [copied, setCopied] = React.useState(false);
  const [isDark, setIsDark] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const codeContainerRef = React.useRef<HTMLDivElement | null>(null);
  const isInViewRef = React.useRef(false);

  React.useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.documentElement.getAttribute('data-theme') === 'dark');
    };
    syncTheme();
    window.addEventListener('lc-theme-change', syncTheme);
    return () => window.removeEventListener('lc-theme-change', syncTheme);
  }, []);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      isInViewRef.current = true;
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        isInViewRef.current = entry.isIntersecting;
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const safeIndex = Math.max(0, Math.min(stepIndex, Math.max(0, steps.length - 1)));
  const currentStep = steps[safeIndex] ?? steps[0];
  const activeFile = files.find((f) => f.lang === activeLang) ?? files[0];
  const activeLineNumber =
    (currentStep && activeFile?.lineMap[currentStep.lineKey]) ?? 1;
  const isReturnStep = currentStep?.stage === 'RETURN';
  const speed = controlledSpeed ?? SPEEDS[speedIdx];

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY) as DebuggerLang | null;
      if (saved && files.some((f) => f.lang === saved)) {
        setActiveLang(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, [files]);

  const handleSelectLang = (lang: DebuggerLang) => {
    setActiveLang(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  };

  React.useEffect(() => {
    if (isControlledPlayback || !isPlaying) return;
    if (safeIndex >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const intervalMs = Math.round(900 / speed);
    const timer = window.setTimeout(() => {
      onStepChange(Math.min(steps.length - 1, safeIndex + 1));
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [isControlledPlayback, isPlaying, safeIndex, steps.length, speed, onStepChange, setIsPlaying]);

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
      if (!isInViewRef.current) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        onStepChange(Math.min(steps.length - 1, safeIndex + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        onStepChange(Math.max(0, safeIndex - 1));
      } else if (e.key === ' ' && target?.tagName !== 'BUTTON') {
        e.preventDefault();
        if (safeIndex >= steps.length - 1) {
          onStepChange(0);
          setIsPlaying(true);
        } else {
          setIsPlaying((prev) => !prev);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, steps.length, onStepChange]);

  React.useLayoutEffect(() => {
    const container = codeContainerRef.current;
    if (!container) return;
    const activeRow = container.querySelector<HTMLElement>('[data-active-line="true"]');
    if (!activeRow) return;

    const followLine = () => {
      const row = activeRow.getBoundingClientRect();
      const top = row.top - container.getBoundingClientRect().top - container.clientTop;
      const height = container.clientHeight;
      if (top < 28 || top + row.height > height - 28) {
        container.scrollTop += top + (row.height - height) / 2;
      }
    };
    followLine();
    const observer = new ResizeObserver(followLine);
    observer.observe(container);
    return () => observer.disconnect();
  }, [activeLineNumber, activeLang, safeIndex]);

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.rawCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const breakpointSet = React.useMemo(
    () => new Set(activeFile?.breakpoints ?? []),
    [activeFile]
  );

  if (!activeFile || !currentStep) return null;

  return (
    <div
      ref={rootRef}
      className="flex h-full flex-col overflow-hidden rounded-2xl border font-mono select-none"
      style={{
        background: 'var(--code-bg)',
        borderColor: 'var(--code-border)',
        color: 'var(--code-text)',
        boxShadow: 'var(--shadow-card)',
      }}
      data-jetbrains-debugger="true"
    >
      {/* Clean Minimal Top Bar: Language Tabs + Copy Only */}
      <div
        className="flex h-11 shrink-0 items-center justify-between gap-1.5 border-b px-2.5"
        style={{ background: 'var(--code-chrome)', borderColor: 'var(--code-border)' }}
      >
        <div
          className="flex items-center gap-0.5 overflow-x-auto"
          role="tablist"
          aria-label="代码语言切换"
        >
          {files.map((file) => {
            const isActive = file.lang === activeFile.lang;
            return (
              <button
                key={file.lang}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectLang(file.lang)}
                className="relative inline-flex items-center rounded-lg px-2 py-1 text-[12px] whitespace-nowrap transition-colors cursor-pointer"
                style={{
                  background: isActive ? 'var(--code-bg)' : 'transparent',
                  color: isActive ? 'var(--code-accent)' : 'var(--code-muted)',
                  fontWeight: isActive ? 600 : 500,
                  border: isActive
                    ? '1px solid var(--code-border)'
                    : '1px solid transparent',
                }}
              >
                {file.filename}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-7 items-center gap-1 rounded-lg border px-2 font-sans text-[12px] font-medium transition-colors cursor-pointer shrink-0"
          style={{
            borderColor: copied ? 'var(--emerald-border)' : 'var(--code-border)',
            background: 'var(--code-bg)',
            color: copied ? 'var(--code-return)' : 'var(--code-muted)',
          }}
          title={copied ? '已复制' : '复制代码'}
          aria-label="复制当前语言代码"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? '已复制' : '复制'}</span>
        </button>
      </div>

      {/* Airy Theme-Adaptive Code Viewport */}
      <div
        ref={codeContainerRef}
        className="flex-none h-[420px] lg:flex-1 lg:h-auto lg:min-h-[460px] lg:max-h-[680px] overflow-auto py-4 text-[13.5px] xl:text-[14.5px] leading-[1.9] select-text"
        style={{ background: 'var(--code-bg)' }}
      >
        <div className="min-w-max">
          {activeFile.lines.map((tokens, idx) => {
            const lineNum = idx + 1;
            const isActive = lineNum === activeLineNumber;
            const hasBreakpoint = breakpointSet.has(lineNum);

            return (
              <div
                key={lineNum}
                data-active-line={isActive ? 'true' : undefined}
                className="relative flex items-baseline pr-4 pl-2 transition-colors duration-150"
                style={{
                  background: isActive
                    ? isReturnStep
                      ? 'var(--code-line-return)'
                      : 'var(--code-line-active)'
                    : 'transparent',
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId={`active-line-bar-${activeFile.lang}`}
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="pointer-events-none absolute left-0 top-0 bottom-0 w-[3px] rounded-r-full"
                    style={{
                      background: isReturnStep ? 'var(--code-return)' : 'var(--code-accent)',
                    }}
                  />
                )}

                {/* Gutter: Breakpoint Dot + Crisp Line Number */}
                <span className="mr-3.5 inline-flex w-10 shrink-0 items-center justify-end gap-1.5 select-none">
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0 transition-opacity"
                    style={{
                      background: 'var(--pink-border)',
                      opacity: hasBreakpoint ? (isActive ? 1 : 0.45) : 0,
                    }}
                    aria-hidden="true"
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
                </span>

                {/* Dual-Theme Shiki Tokens */}
                <span className="whitespace-pre">
                  {tokens.length === 0 ? (
                    ' '
                  ) : (
                    tokens.map((tok, tIdx) => (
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
                    ))
                  )}
                </span>

                {/* Ghost Inline Variable Annotation (Active Line Only) */}
                {isActive && currentStep.inlay && (
                  <span
                    className="ml-4 inline-flex items-center rounded-md px-2 text-[11.5px] leading-[1.4] font-medium whitespace-nowrap select-none"
                    style={{
                      background: isReturnStep ? 'var(--emerald-surface)' : 'var(--sky-surface)',
                      color: isReturnStep ? 'var(--emerald-ink)' : 'var(--sky-ink)',
                    }}
                    data-inlay-hint="true"
                  >
                    {currentStep.inlay}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Unified Clean Bottom Dock: Playback Controls + Scrubber + Live Variable Capsules */}
      <div
        className="shrink-0 border-t px-4 py-3 space-y-3"
        style={{ background: 'var(--code-chrome)', borderColor: 'var(--code-border)' }}
        data-variables-drawer="true"
      >
        {/* Row 1: Playback Controls + Scrubber */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onStepChange(0);
              }}
              disabled={safeIndex === 0}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
              style={{ color: 'var(--code-muted)' }}
              title="回到入口"
              aria-label="Restart"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onStepChange(Math.max(0, safeIndex - 1));
              }}
              disabled={safeIndex === 0}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
              style={{ color: 'var(--code-muted)' }}
              title="上一步 (←)"
              aria-label="Back"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (safeIndex >= steps.length - 1) {
                  onStepChange(0);
                  setIsPlaying(true);
                } else {
                  setIsPlaying((prev) => !prev);
                }
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-transform active:scale-95 cursor-pointer shadow-sm"
              style={{
                background: 'var(--sky-border)',
                color: '#ffffff',
              }}
              title={isPlaying ? '暂停 (Space)' : '自动播放 (Space)'}
              aria-label={isPlaying ? 'Pause' : 'Auto'}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onStepChange(Math.min(steps.length - 1, safeIndex + 1));
              }}
              disabled={safeIndex >= steps.length - 1}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
              style={{ color: 'var(--code-muted)' }}
              title="单步执行 (→)"
              aria-label="Step Over"
            >
              <StepForward className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onStepChange(steps.length - 1);
              }}
              disabled={safeIndex >= steps.length - 1}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
              style={{ color: 'var(--code-muted)' }}
              title="跳至返回结果"
              aria-label="Jump to Return"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 min-w-[70px] px-1">
            <Slider
              value={[safeIndex]}
              min={0}
              max={Math.max(0, steps.length - 1)}
              step={1}
              onValueChange={(vals) => {
                setIsPlaying(false);
                onStepChange(vals[0] ?? 0);
              }}
              aria-label="调试步骤进度"
            />
          </div>

          <span className="shrink-0 text-[12px] tabular-nums" style={{ color: 'var(--code-muted)' }}>
            {safeIndex + 1}/{steps.length}
          </span>

          <button
            type="button"
            onClick={() => (onCycleSpeed ? onCycleSpeed() : setSpeedIdx((i) => (i + 1) % SPEEDS.length))}
            className="shrink-0 rounded-md border px-1.5 py-0.5 text-[11.5px] tabular-nums cursor-pointer transition-colors"
            style={{
              borderColor: 'var(--code-border)',
              background: 'var(--code-bg)',
              color: 'var(--code-muted)',
            }}
            title="切换播放速度"
          >
            {speed}×
          </button>
        </div>

        {/* Row 2: Live Variable Capsules */}
        <div className="flex flex-wrap items-center content-start gap-1.5 text-[12px] tabular-nums min-h-[4.25rem] sm:min-h-[2rem]">
          {currentStep.vars.map((v) => {
            const changedTone =
              v.tone === 'pink'
                ? { bg: 'var(--pink-surface)', border: 'var(--pink-border)', ink: 'var(--pink-ink)' }
                : v.tone === 'emerald'
                  ? { bg: 'var(--emerald-surface)', border: 'var(--emerald-border)', ink: 'var(--emerald-ink)' }
                  : { bg: 'var(--sky-surface)', border: 'var(--sky-border)', ink: 'var(--sky-ink)' };
            return (
              <motion.span
                key={`${v.name}-${v.value}-${v.changed ? '1' : '0'}`}
                initial={v.changed ? { scale: 0.92 } : false}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                data-var-name={v.name}
                data-var-changed={v.changed ? 'true' : undefined}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5"
                style={{
                  background: v.changed ? changedTone.bg : 'var(--code-bg)',
                  borderColor: v.changed ? changedTone.border : 'var(--code-border)',
                  color: v.changed ? changedTone.ink : 'var(--code-muted)',
                  fontWeight: v.changed ? 600 : 400,
                }}
              >
                <span style={{ opacity: 0.78 }}>{v.name}</span>
                <span>=</span>
                <span style={{ color: v.changed ? changedTone.ink : 'var(--ink)' }}>{v.value}</span>
              </motion.span>
            );
          })}

          {currentStep.returnValue !== undefined && (
            <motion.span
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold"
              style={{
                background: 'var(--emerald-surface)',
                borderColor: 'var(--emerald-border)',
                color: 'var(--emerald-ink)',
              }}
              data-return-pill="true"
            >
              return = {currentStep.returnValue}
            </motion.span>
          )}
        </div>
      </div>
    </div>
  );
}
