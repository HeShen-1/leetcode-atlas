import * as React from 'react';
import {
  RotateCcw,
  ChevronLeft,
  Play,
  Pause,
  StepForward,
  SkipForward,
  Copy,
  Check,
  Terminal,
} from 'lucide-react';
import { Slider } from '../ui/slider';
import { LANG_STORAGE_KEY } from '../../lib/progress';
import type {
  DebuggerLang,
  DebuggerStep,
  HighlightedLanguageFile,
  WatchVar,
} from './types';

interface JetBrainsDebuggerProps {
  files: HighlightedLanguageFile[];
  steps: DebuggerStep[];
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  title?: string;
}

const SPEEDS = [0.5, 1, 2] as const;

const BADGE_COLORS: Record<DebuggerLang, string> = {
  go: '#38bdf8',
  python: '#e5c07b',
  cpp: '#c678dd',
  java: '#e06c75',
};

function stageBadgeStyle(stage: DebuggerStep['stage']): React.CSSProperties {
  if (stage === 'RETURN') {
    return {
      background: 'rgba(16, 185, 129, 0.16)',
      color: '#34d399',
      borderColor: 'rgba(52, 211, 153, 0.35)',
    };
  }
  if (stage === 'PHASE1') {
    return {
      background: 'rgba(219, 39, 119, 0.16)',
      color: '#f472b6',
      borderColor: 'rgba(244, 114, 182, 0.35)',
    };
  }
  if (stage === 'ENTRY' || stage === 'INIT') {
    return {
      background: 'rgba(171, 178, 191, 0.12)',
      color: '#abb2bf',
      borderColor: 'rgba(171, 178, 191, 0.25)',
    };
  }
  return {
    background: 'rgba(0, 166, 244, 0.16)',
    color: '#38bdf8',
    borderColor: 'rgba(56, 189, 248, 0.35)',
  };
}

function watchPillStyle(v: WatchVar): React.CSSProperties {
  if (v.changed) {
    if (v.tone === 'pink') {
      return {
        background: 'rgba(219, 39, 119, 0.22)',
        borderColor: 'rgba(244, 114, 182, 0.6)',
        color: '#fce7f3',
      };
    }
    if (v.tone === 'emerald') {
      return {
        background: 'rgba(16, 185, 129, 0.22)',
        borderColor: 'rgba(52, 211, 153, 0.6)',
        color: '#d1fae5',
      };
    }
    return {
      background: 'rgba(0, 166, 244, 0.2)',
      borderColor: 'rgba(56, 189, 248, 0.6)',
      color: '#e0f2fe',
    };
  }
  return {
    background: '#282c34',
    borderColor: '#353b45',
    color: '#abb2bf',
  };
}

export default function JetBrainsDebugger({
  files,
  steps,
  stepIndex,
  onStepChange,
  title = 'Debugger · One Dark Pro',
}: JetBrainsDebuggerProps) {
  const [activeLang, setActiveLang] = React.useState<DebuggerLang>(
    files[0]?.lang ?? 'go'
  );
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [speedIdx, setSpeedIdx] = React.useState(1); // 1x default
  const [copied, setCopied] = React.useState(false);
  const codeContainerRef = React.useRef<HTMLDivElement | null>(null);

  const safeIndex = Math.max(0, Math.min(stepIndex, Math.max(0, steps.length - 1)));
  const currentStep = steps[safeIndex] ?? steps[0];
  const activeFile = files.find((f) => f.lang === activeLang) ?? files[0];
  const activeLineNumber =
    (currentStep && activeFile?.lineMap[currentStep.lineKey]) ?? 1;
  const isReturnStep = currentStep?.stage === 'RETURN';
  const speed = SPEEDS[speedIdx];

  // Hydrate preferred language from localStorage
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

  // Stop autoplay if trace resets or reaches the end
  React.useEffect(() => {
    if (!isPlaying) return;
    if (safeIndex >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const intervalMs = Math.round(920 / speed);
    const timer = window.setTimeout(() => {
      onStepChange(Math.min(steps.length - 1, safeIndex + 1));
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIndex, steps.length, speed, onStepChange]);

  // Keyboard shortcuts: Left / Right / Space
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
      // Do not intercept if a Radix dialog (like CommandPalette) is open
      if (document.querySelector('[role="dialog"]')) return;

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

  // Gently keep active line visible inside code scroller
  React.useEffect(() => {
    const container = codeContainerRef.current;
    if (!container) return;
    const activeRow = container.querySelector<HTMLElement>('[data-active-line="true"]');
    if (!activeRow) return;
    const rowTop = activeRow.offsetTop;
    const rowBottom = rowTop + activeRow.offsetHeight;
    const viewTop = container.scrollTop;
    const viewBottom = viewTop + container.clientHeight;
    if (rowTop < viewTop + 28 || rowBottom > viewBottom - 28) {
      container.scrollTo({
        top: Math.max(0, rowTop - container.clientHeight / 2 + activeRow.offsetHeight / 2),
        behavior: 'smooth',
      });
    }
  }, [activeLineNumber, activeLang]);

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

  if (!activeFile || !currentStep) return null;

  return (
    <div
      className="overflow-hidden rounded-lg border font-mono text-[13px] select-none"
      style={{
        background: '#282c34',
        borderColor: '#181a1f',
        color: '#abb2bf',
      }}
      data-jetbrains-debugger="true"
    >
      {/* Top IDE File Tab Strip */}
      <div
        className="flex items-center justify-between gap-2 border-b pr-2.5 overflow-x-auto"
        style={{ background: '#21252b', borderColor: '#181a1f' }}
      >
        <div className="flex items-stretch shrink-0" role="tablist" aria-label="代码语言切换">
          {files.map((file) => {
            const isActive = file.lang === activeFile.lang;
            return (
              <button
                key={file.lang}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectLang(file.lang)}
                className="inline-flex items-center gap-1.5 border-r px-3 py-2 text-xs transition-colors cursor-pointer"
                style={{
                  borderColor: '#181a1f',
                  background: isActive ? '#282c34' : 'transparent',
                  color: isActive ? '#f3f4f6' : '#7f848e',
                  borderBottom: isActive ? '2px solid #00a6f4' : '2px solid transparent',
                }}
              >
                <span
                  className="rounded px-1 py-0.5 text-[10px] font-bold tracking-wider"
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    color: BADGE_COLORS[file.lang],
                  }}
                >
                  {file.badge}
                </span>
                <span>{file.filename}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden lg:inline text-[11px]" style={{ color: '#5c6370' }}>
            {title}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-sans transition-colors cursor-pointer"
            style={{
              borderColor: '#353b45',
              background: '#282c34',
              color: copied ? '#34d399' : '#abb2bf',
            }}
            aria-label="复制当前语言代码"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? '已复制' : '复制'}</span>
          </button>
        </div>
      </div>

      {/* Debug Controls & Scrubbable Timeline Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5 border-b px-3 py-2"
        style={{ background: '#21252b', borderColor: '#181a1f' }}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onStepChange(0);
            }}
            disabled={safeIndex === 0}
            className="inline-flex h-7 w-7 items-center justify-center rounded border transition-colors cursor-pointer disabled:opacity-35"
            style={{ borderColor: '#353b45', background: '#282c34', color: '#abb2bf' }}
            title="回到入口 (Restart)"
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
            className="inline-flex h-7 w-7 items-center justify-center rounded border transition-colors cursor-pointer disabled:opacity-35"
            style={{ borderColor: '#353b45', background: '#282c34', color: '#abb2bf' }}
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
            className="inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-sans font-medium transition-colors cursor-pointer"
            style={{
              background: isPlaying ? '#db2777' : '#00a6f4',
              color: '#ffffff',
            }}
            title="自动单步 / 暂停 (Space)"
            aria-label={isPlaying ? 'Pause' : 'Auto'}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? '暂停' : '自动'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onStepChange(Math.min(steps.length - 1, safeIndex + 1));
            }}
            disabled={safeIndex >= steps.length - 1}
            className="inline-flex h-7 items-center gap-1 rounded border px-2 text-xs font-sans transition-colors cursor-pointer disabled:opacity-35"
            style={{ borderColor: '#353b45', background: '#282c34', color: '#e5e7eb' }}
            title="单步跳过 (→)"
            aria-label="Step Over"
          >
            <StepForward className="h-3.5 w-3.5" style={{ color: '#38bdf8' }} />
            <span className="hidden sm:inline">单步</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onStepChange(steps.length - 1);
            }}
            disabled={safeIndex >= steps.length - 1}
            className="inline-flex h-7 items-center gap-1 rounded border px-2 text-xs font-sans transition-colors cursor-pointer disabled:opacity-35"
            style={{ borderColor: '#353b45', background: '#282c34', color: '#34d399' }}
            title="直达 Return 输出"
            aria-label="Jump to Return"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Return</span>
          </button>
        </div>

        {/* Scrubbable Radix Slider + Speed */}
        <div className="flex flex-1 items-center gap-3 min-w-[160px] max-w-md">
          <Slider
            value={[safeIndex]}
            min={0}
            max={Math.max(0, steps.length - 1)}
            step={1}
            onValueChange={(vals) => {
              setIsPlaying(false);
              onStepChange(vals[0] ?? 0);
            }}
            aria-label="调试时间轴进度"
          />
          <span className="shrink-0 text-[11px] tabular-nums" style={{ color: '#7f848e' }}>
            {safeIndex + 1}/{steps.length}
          </span>
          <button
            type="button"
            onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
            className="shrink-0 rounded border px-1.5 py-0.5 text-[11px] tabular-nums cursor-pointer"
            style={{ borderColor: '#353b45', background: '#282c34', color: '#abb2bf' }}
            title="切换播放速度"
          >
            {speed}×
          </button>
        </div>
      </div>

      {/* Shiki One Dark Pro Code Editor with Gutter, Breakpoints & Inlay Hints */}
      <div
        ref={codeContainerRef}
        className="max-h-[340px] overflow-auto py-2.5 text-[12.5px] leading-[1.68] select-text"
        style={{ background: '#282c34' }}
      >
        <div className="min-w-max">
          {activeFile.lines.map((tokens, idx) => {
            const lineNum = idx + 1;
            const isActive = lineNum === activeLineNumber;
            const hasBreakpoint = activeFile.breakpoints.includes(lineNum);

            return (
              <div
                key={lineNum}
                data-active-line={isActive ? 'true' : undefined}
                className="flex items-baseline px-3 transition-colors duration-100"
                style={{
                  background: isActive
                    ? isReturnStep
                      ? 'rgba(16, 185, 129, 0.16)'
                      : '#2c313c'
                    : 'transparent',
                  borderLeft: isActive
                    ? `2px solid ${isReturnStep ? '#10b981' : '#00a6f4'}`
                    : '2px solid transparent',
                }}
              >
                {/* Gutter: Breakpoint + Active Arrow + Line Number */}
                <span className="mr-3 inline-flex w-12 shrink-0 items-center justify-end gap-1.5 select-none">
                  <span className="inline-flex w-3 items-center justify-center">
                    {isActive ? (
                      <span
                        className="text-[10px] leading-none"
                        style={{ color: isReturnStep ? '#10b981' : '#00a6f4' }}
                        aria-label="当前执行行"
                      >
                        ▶
                      </span>
                    ) : hasBreakpoint ? (
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: '#e06c75' }}
                        title="关键断点"
                      />
                    ) : null}
                  </span>
                  <span
                    className="w-5 text-right text-[11px] tabular-nums"
                    style={{ color: isActive ? '#abb2bf' : '#545d6e' }}
                  >
                    {lineNum}
                  </span>
                </span>

                {/* Shiki One Dark Pro Tokens */}
                <span className="whitespace-pre">
                  {tokens.length === 0 ? (
                    ' '
                  ) : (
                    tokens.map((tok, tIdx) => (
                      <span
                        key={tIdx}
                        style={{
                          color: tok.color || '#abb2bf',
                          fontStyle: tok.fontStyle && tok.fontStyle & 1 ? 'italic' : undefined,
                          fontWeight: tok.fontStyle && tok.fontStyle & 2 ? 600 : undefined,
                        }}
                      >
                        {tok.content}
                      </span>
                    ))
                  )}
                </span>

                {/* JetBrains Inline Inlay Variable Hint */}
                {isActive && currentStep.inlay && (
                  <span
                    className="ml-4 inline-flex items-center rounded px-1.5 py-0.5 text-[11px] leading-tight whitespace-nowrap"
                    style={{
                      background: isReturnStep
                        ? 'rgba(16, 185, 129, 0.18)'
                        : 'rgba(0, 166, 244, 0.14)',
                      color: isReturnStep ? '#6ee7b7' : '#7dd3fc',
                      border: `1px solid ${
                        isReturnStep
                          ? 'rgba(52, 211, 153, 0.35)'
                          : 'rgba(56, 189, 248, 0.28)'
                      }`,
                    }}
                    data-inlay-hint="true"
                  >
                    // {currentStep.inlay}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom JetBrains Variables & Watch Drawer */}
      <div
        className="border-t px-3.5 py-3 space-y-2.5"
        style={{ background: '#21252b', borderColor: '#181a1f' }}
        data-variables-drawer="true"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="h-3.5 w-3.5 shrink-0" style={{ color: '#7f848e' }} />
            <span
              className="rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide shrink-0"
              style={stageBadgeStyle(currentStep.stage)}
              data-stage-badge="true"
            >
              {currentStep.stageLabel}
            </span>
            <span className="font-sans text-xs truncate" style={{ color: '#d1d5db' }}>
              {currentStep.caption}
            </span>
          </div>
          <span className="hidden sm:inline text-[10px]" style={{ color: '#5c6370' }}>
            ← / → 单步 · Space 播放
          </span>
        </div>

        {/* Watch Variable Chips + Final Emerald Return Output */}
        <div className="flex flex-wrap items-center gap-1.5">
          {currentStep.vars.map((v) => (
            <span
              key={v.name}
              className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11.5px] transition-colors tabular-nums"
              style={watchPillStyle(v)}
              data-var-name={v.name}
              data-var-changed={v.changed ? 'true' : undefined}
            >
              <span style={{ color: '#e06c75' }}>{v.name}</span>
              <span style={{ color: '#5c6370' }}>=</span>
              <span style={{ color: v.changed ? '#ffffff' : '#e5c07b' }}>{v.value}</span>
            </span>
          ))}

          {currentStep.returnValue !== undefined && (
            <span
              className="inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums"
              style={{
                background: 'rgba(16, 185, 129, 0.2)',
                borderColor: 'rgba(52, 211, 153, 0.65)',
                color: '#6ee7b7',
              }}
              data-return-pill="true"
            >
              <span>Return</span>
              <span>→</span>
              <span>{currentStep.returnValue}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
