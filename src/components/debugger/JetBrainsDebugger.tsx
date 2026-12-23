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
}

const SPEEDS = [0.5, 1, 2] as const;

export default function JetBrainsDebugger({
  files,
  steps,
  stepIndex,
  onStepChange,
}: JetBrainsDebuggerProps) {
  const [activeLang, setActiveLang] = React.useState<DebuggerLang>(
    files[0]?.lang ?? 'go'
  );
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [speedIdx, setSpeedIdx] = React.useState(1);
  const [copied, setCopied] = React.useState(false);
  const codeContainerRef = React.useRef<HTMLDivElement | null>(null);

  const safeIndex = Math.max(0, Math.min(stepIndex, Math.max(0, steps.length - 1)));
  const currentStep = steps[safeIndex] ?? steps[0];
  const activeFile = files.find((f) => f.lang === activeLang) ?? files[0];
  const activeLineNumber =
    (currentStep && activeFile?.lineMap[currentStep.lineKey]) ?? 1;
  const isReturnStep = currentStep?.stage === 'RETURN';
  const speed = SPEEDS[speedIdx];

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

    // Measure both in viewport coordinates and scroll only the editor.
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

  if (!activeFile || !currentStep) return null;

  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-lg border font-mono select-none"
      style={{
        background: '#282c34',
        borderColor: '#181a1f',
        color: '#abb2bf',
      }}
      data-jetbrains-debugger="true"
    >
      {/* Single Slim JetBrains New UI Header Bar (40px) */}
      <div
        className="flex h-10 shrink-0 items-stretch justify-between gap-2 border-b pr-2"
        style={{ background: '#21252b', borderColor: '#181a1f' }}
      >
        {/* Clean Filename Tabs (No Sticker Pills, No Fake Traffic Lights) */}
        <div
          className="flex items-stretch overflow-x-auto"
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
                className="inline-flex items-center px-2.5 text-[12.5px] whitespace-nowrap transition-colors cursor-pointer"
                style={{
                  background: isActive ? '#282c34' : 'transparent',
                  color: isActive ? '#f3f4f6' : '#7f848e',
                  fontWeight: isActive ? 500 : 400,
                  borderBottom: isActive
                    ? '2px solid #61afef'
                    : '2px solid transparent',
                }}
              >
                {file.filename}
              </button>
            );
          })}
        </div>

        {/* Monochrome Lucide Icon Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onStepChange(0);
            }}
            disabled={safeIndex === 0}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-[#9da5b4] hover:bg-white/[0.06] hover:text-[#f3f4f6] transition-colors cursor-pointer disabled:opacity-30"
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
            className="inline-flex h-7 w-7 items-center justify-center rounded text-[#9da5b4] hover:bg-white/[0.06] hover:text-[#f3f4f6] transition-colors cursor-pointer disabled:opacity-30"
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
            className="inline-flex h-7 w-7 items-center justify-center rounded transition-colors cursor-pointer hover:bg-white/[0.06]"
            style={{ color: isPlaying ? '#61afef' : '#dcdfe4' }}
            title={isPlaying ? '暂停 (Space)' : '自动播放 (Space)'}
            aria-label={isPlaying ? 'Pause' : 'Auto'}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onStepChange(Math.min(steps.length - 1, safeIndex + 1));
            }}
            disabled={safeIndex >= steps.length - 1}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-[#9da5b4] hover:bg-white/[0.06] hover:text-[#f3f4f6] transition-colors cursor-pointer disabled:opacity-30"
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
            className="inline-flex h-7 w-7 items-center justify-center rounded text-[#9da5b4] hover:bg-white/[0.06] hover:text-[#98c379] transition-colors cursor-pointer disabled:opacity-30"
            title="跳至返回结果"
            aria-label="Jump to Return"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <span className="mx-1 h-3.5 w-px bg-[#353b45]" aria-hidden="true" />

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-[#9da5b4] hover:bg-white/[0.06] hover:text-[#f3f4f6] transition-colors cursor-pointer"
            style={{ color: copied ? '#98c379' : undefined }}
            title={copied ? '已复制' : '复制代码'}
            aria-label="复制当前语言代码"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Spacious One Dark Pro Code Editor (13.5px / 1.8) */}
      <div
        ref={codeContainerRef}
        className="flex-1 overflow-auto py-3.5 text-[13.5px] leading-[1.8] select-text"
        style={{ background: '#282c34', minHeight: '280px', maxHeight: '460px' }}
      >
        <div className="min-w-max">
          {activeFile.lines.map((tokens, idx) => {
            const lineNum = idx + 1;
            const isActive = lineNum === activeLineNumber;

            return (
              <div
                key={lineNum}
                data-active-line={isActive ? 'true' : undefined}
                className="flex items-baseline pr-4 pl-2 transition-colors duration-100"
                style={{
                  background: isActive
                    ? isReturnStep
                      ? 'rgba(152, 195, 121, 0.14)'
                      : 'rgba(97, 175, 239, 0.12)'
                    : 'transparent',
                  borderLeft: isActive
                    ? `2px solid ${isReturnStep ? '#98c379' : '#61afef'}`
                    : '2px solid transparent',
                }}
              >
                {/* Clean Line-Number Gutter */}
                <span
                  className="mr-4 inline-block w-7 shrink-0 text-right text-[12.5px] tabular-nums select-none"
                  style={{
                    color: isActive
                      ? isReturnStep
                        ? '#98c379'
                        : '#abb2bf'
                      : '#4b5263',
                  }}
                >
                  {lineNum}
                </span>

                {/* Shiki One Dark Pro Syntax Tokens */}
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

                {/* Borderless Ghost Inline Variable Comment (Active Line Only) */}
                {isActive && currentStep.inlay && (
                  <span
                    className="ml-5 text-[12.5px] italic whitespace-nowrap select-none"
                    style={{
                      color: isReturnStep ? '#98c379' : '#7cc4fa',
                      opacity: 0.85,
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

      {/* Integrated Slim Scrubber + Single-Line Monospace Variables Strip */}
      <div
        className="shrink-0 border-t px-3.5 py-2.5 space-y-2"
        style={{ background: '#21252b', borderColor: '#181a1f' }}
        data-variables-drawer="true"
      >
        {/* Slim Scrubber Row */}
        <div className="flex items-center gap-3">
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
          <span className="shrink-0 text-[12.5px] tabular-nums" style={{ color: '#7f848e' }}>
            {safeIndex + 1}/{steps.length}
          </span>
          <button
            type="button"
            onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
            className="shrink-0 rounded px-1.5 py-0.5 text-[12.5px] tabular-nums text-[#7f848e] hover:bg-white/[0.06] hover:text-[#dcdfe4] cursor-pointer transition-colors"
            title="切换播放速度"
          >
            {speed}×
          </button>
        </div>

        {/* Single Clean Monospace Variables Row (No Pill Box Spam) */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] tabular-nums leading-relaxed">
          {currentStep.vars.map((v, idx) => (
            <React.Fragment key={v.name}>
              {idx > 0 && (
                <span style={{ color: '#4b5263' }} aria-hidden="true">
                  ·
                </span>
              )}
              <span
                data-var-name={v.name}
                data-var-changed={v.changed ? 'true' : undefined}
                style={{
                  color: v.changed
                    ? isReturnStep
                      ? '#98c379'
                      : '#61afef'
                    : '#9da5b4',
                  fontWeight: v.changed ? 600 : 400,
                }}
              >
                {v.name} = {v.value}
              </span>
            </React.Fragment>
          ))}

          {currentStep.returnValue !== undefined && (
            <>
              <span style={{ color: '#4b5263' }} aria-hidden="true">
                ·
              </span>
              <span
                className="font-semibold"
                style={{ color: '#98c379' }}
                data-return-pill="true"
              >
                return = {currentStep.returnValue}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
