import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize2, Columns2 } from 'lucide-react';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
import StagePlaybackBar, { useSyncedPlayback } from './StagePlaybackBar';
import { Math as KatexMath, MathText } from '../ui/Math';
import type { HighlightedLanguageFile } from '../debugger/types';
import { generateTrace2262 } from '../../lib/traces/trace2262';

interface Appeal2262WorkbenchProps {
  files: HighlightedLanguageFile[];
}

const PRESETS = ['abbca', 'ababa', 'code', 'aaa'];

export default function Appeal2262Workbench({ files }: Appeal2262WorkbenchProps) {
  const [rawInput, setRawInput] = React.useState('abbca');
  const [stepIndex, setStepIndex] = React.useState(0);
  const [fullCanvas, setFullCanvas] = React.useState(false);

  const trace = React.useMemo(() => generateTrace2262(rawInput), [rawInput]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);

  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const current = trace[safeIdx];
  const vis = current?.visual;
  const playback = useSyncedPlayback(trace.length, safeIdx, setStepIndex);

  const handleSelectInput = (val: string) => {
    playback.setIsPlaying(false);
    setRawInput(val);
    setStepIndex(0);
  };

  const n = rawInput.length;
  const tileW = n <= 5 ? 96 : n <= 7 ? 78 : 62;
  const gap = n <= 6 ? 16 : 10;
  const totalW = n * tileW + Math.max(0, n - 1) * gap;
  const centerX = (idx: number) => idx * (tileW + gap) + tileW / 2;

  const showArc =
    vis?.highlightArc && vis.p !== null && vis.p >= 0 && vis.r >= 0 && vis.r < n;
  const arcX1 = showArc && vis.p !== null ? centerX(vis.p) : 0;
  const arcX2 = showArc ? centerX(vis.r) : 0;
  const arcSpan = Math.abs(arcX2 - arcX1);
  const arcPeakY = Math.max(14, 64 - Math.min(44, arcSpan * 0.14));
  const arcPathD = showArc
    ? `M ${arcX1} 80 Q ${(arcX1 + arcX2) / 2} ${arcPeakY} ${arcX2} 80`
    : '';

  const seenChars = Object.keys(vis?.lastMap ?? {}).sort();

  return (
    <div
      className={
        fullCanvas
          ? 'grid grid-cols-1 gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
          : 'grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
      }
      data-workbench="2262"
      data-split-stage="true"
    >
      {/* Left: Spacious Interactive Animation Stage */}
      <div className="atlas-stage flex flex-col overflow-hidden min-w-0">
        {/* Clean Controls Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 border-b px-4 sm:px-5 py-3"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <label htmlFor="input-2262" className="font-mono text-[12.5px] font-medium" style={{ color: 'var(--muted)' }}>
                s =
              </label>
              <textarea
                id="input-2262"
                rows={1}
                wrap="off"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                aria-invalid={!vis}
                aria-describedby="input-hint-2262"
                value={rawInput}
                onChange={(e) => handleSelectInput(e.target.value)}
                placeholder="小写字母"
                className="w-28 resize-none rounded-lg border px-2.5 py-1 font-mono text-[13px] outline-none focus:border-[var(--sky-border)]"
                style={{
                  borderColor: !vis ? 'var(--pink-border)' : 'var(--hairline-strong)',
                  background: 'var(--surface)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {PRESETS.map((preset) => {
                const active = rawInput === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSelectInput(preset)}
                    className="rounded-lg border px-2.5 py-0.5 font-mono text-[12px] cursor-pointer transition-colors"
                    style={{
                      borderColor: active ? 'var(--sky-border)' : 'var(--hairline)',
                      background: active ? 'var(--sky-surface)' : 'var(--surface)',
                      color: active ? 'var(--sky-ink)' : 'var(--muted)',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    "{preset}"
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFullCanvas((v) => !v)}
            className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] font-medium cursor-pointer transition-colors hover:border-[var(--hairline-strong)]"
            style={{
              borderColor: 'var(--hairline)',
              background: 'var(--surface)',
              color: 'var(--muted)',
            }}
            title={fullCanvas ? '恢复左右对照' : '全宽专注画布'}
          >
            {fullCanvas ? <Columns2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{fullCanvas ? '对照代码' : '宽画布'}</span>
          </button>

          {!vis && (
            <p
              id="input-hint-2262"
              role="alert"
              className="w-full text-[12.5px] font-medium"
              style={{ color: 'var(--pink-ink)' }}
            >
              输入无效，演示已停止。支持 1–9 个小写英文字母（a–z）。
            </p>
          )}
          {vis && (
            <span id="input-hint-2262" className="sr-only">
              支持 1–9 个小写英文字母（a–z）
            </span>
          )}
        </div>

        {/* Main Interactive Canvas */}
        {vis && (
          <div className="flex flex-1 flex-col justify-between p-5 sm:p-7 gap-6">
            {/* Top Status: Legend + Animated Live Counters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-[12.5px] font-medium">
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pink-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border border-dashed"
                    style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
                  />
                  <KatexMath tex="[0, p]" /> 冲突 +0
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--sky-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border"
                    style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
                  />
                  <KatexMath tex="(p, r]" /> 增益 +1
                </span>
              </div>

              <div className="flex items-center gap-2 font-mono text-[13px] tabular-nums">
                <motion.span
                  key={`end-${vis.ending}`}
                  initial={{ scale: 0.92 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                  className="rounded-full border px-3 py-0.5"
                  style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)', color: 'var(--muted)' }}
                >
                  ending = <strong style={{ color: 'var(--sky-ink)' }} data-counter="ending">{vis.ending}</strong>
                </motion.span>
                <motion.span
                  key={`tot-${vis.total}`}
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                  className="rounded-full border px-3 py-0.5"
                  style={{
                    borderColor: vis.isReturn ? 'var(--emerald-border)' : 'var(--hairline)',
                    background: vis.isReturn ? 'var(--emerald-surface)' : 'var(--canvas-soft)',
                    color: vis.isReturn ? 'var(--emerald-ink)' : 'var(--muted)',
                  }}
                >
                  total = <strong style={{ color: vis.isReturn ? 'var(--emerald-ink)' : 'var(--ink)' }} data-counter="total">{vis.total}</strong>
                </motion.span>
              </div>
            </div>

            {/* Hero Character Strip + Animated SVG Collision Arc */}
            <div className="flex-1 flex items-center overflow-x-auto py-4">
              <div className="mx-auto" style={{ width: `${totalW}px` }}>
                <svg
                  width={totalW}
                  height={86}
                  viewBox={`0 0 ${totalW} 86`}
                  className="block overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <marker
                      id="pink-arrow-2262"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6.5"
                      markerHeight="6.5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--pink-border)" />
                    </marker>
                  </defs>
                  <AnimatePresence mode="wait">
                    {showArc && (
                      <motion.g
                        key={`arc-${vis.p}-${vis.r}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                      >
                        <motion.path
                          d={arcPathD}
                          fill="none"
                          stroke="var(--pink-border)"
                          strokeWidth="2.6"
                          strokeDasharray="6 3.5"
                          markerEnd="url(#pink-arrow-2262)"
                          data-collision-arc="true"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.38, ease: 'easeOut' }}
                        />
                        <text
                          x={(arcX1 + arcX2) / 2}
                          y={Math.max(16, arcPeakY - 6)}
                          textAnchor="middle"
                          fontSize="13.5"
                          fontFamily="JetBrains Mono, monospace"
                          fill="var(--pink-ink)"
                          fontWeight="600"
                        >
                          p={vis.p} → r={vis.r}
                        </text>
                      </motion.g>
                    )}
                  </AnimatePresence>
                </svg>

                <div className="flex items-start" style={{ gap: `${gap}px` }}>
                  {vis.s.split('').map((char, idx) => {
                    const isActiveR = idx === vis.r;
                    const isPrevP =
                      vis.p !== null && vis.p >= 0 && idx === vis.p && vis.r >= 0 && vis.r < n;
                    const inExcluded =
                      vis.r >= 0 && vis.r < n && vis.p !== null && vis.p >= 0 && idx <= vis.p;
                    const inGained =
                      vis.r >= 0 &&
                      vis.r < n &&
                      vis.p !== null &&
                      idx > vis.p &&
                      idx <= vis.r;
                    const isFuture = vis.r >= 0 && idx > vis.r;

                    let borderColor = 'var(--hairline)';
                    let bg = 'var(--surface)';
                    let borderStyle: React.CSSProperties['borderStyle'] = 'solid';
                    let zoneTag: string | null = null;
                    let zoneColor = 'var(--ghost)';

                    if (inExcluded) {
                      borderColor = 'var(--pink-border)';
                      bg = 'var(--pink-surface)';
                      borderStyle = 'dashed';
                      zoneTag = '+0';
                      zoneColor = 'var(--pink-ink)';
                    } else if (inGained) {
                      borderColor = 'var(--sky-border)';
                      bg = 'var(--sky-surface)';
                      zoneTag = '+1';
                      zoneColor = 'var(--sky-ink)';
                    } else if (vis.isReturn) {
                      borderColor = 'var(--emerald-border)';
                      bg = 'var(--emerald-surface)';
                    }

                    return (
                      <div
                        key={idx}
                        className="relative flex flex-col items-center"
                        style={{ width: `${tileW}px` }}
                      >
                        <motion.div
                          data-zone={inGained ? 'gained' : inExcluded ? 'excluded' : 'idle'}
                          animate={{
                            y: vis.highlightGain && inGained ? -7 : isActiveR ? -3 : 0,
                            scale: isActiveR ? 1.06 : 1,
                            opacity: isFuture ? 0.36 : 1,
                          }}
                          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                          className="flex h-[94px] w-full flex-col items-center justify-center rounded-2xl border-2 transition-colors"
                          style={{
                            borderColor,
                            borderStyle,
                            background: bg,
                            boxShadow:
                              vis.highlightGain && inGained
                                ? '0 10px 22px -10px rgba(37, 99, 235, 0.35)'
                                : 'none',
                          }}
                        >
                          <span className="font-mono text-[28px] font-bold leading-none" style={{ color: 'var(--ink)' }}>
                            {char}
                          </span>
                          <span
                            className="mt-2 font-mono text-[13px] font-semibold tabular-nums leading-none"
                            style={{ color: zoneTag ? zoneColor : 'var(--ghost)' }}
                          >
                            {zoneTag ?? idx}
                          </span>
                        </motion.div>

                        <div className="mt-2.5 h-6 flex items-center justify-center">
                          {isActiveR && (
                            <motion.span
                              layoutId="pointer-r-2262"
                              transition={{ type: 'spring', stiffness: 480, damping: 32 }}
                              className="rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-semibold leading-none shadow-sm"
                              style={{ background: 'var(--sky-border)', color: '#ffffff' }}
                            >
                              r={idx}
                            </motion.span>
                          )}
                          {!isActiveR && isPrevP && (
                            <motion.span
                              layoutId="pointer-p-2262"
                              transition={{ type: 'spring', stiffness: 480, damping: 32 }}
                              className="rounded-full border border-dashed px-2 py-0.5 font-mono text-[11.5px] font-semibold leading-none"
                              style={{
                                borderColor: 'var(--pink-border)',
                                color: 'var(--pink-ink)',
                                background: 'var(--pink-surface)',
                              }}
                            >
                              p={idx}
                            </motion.span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Strip: Compact last[] Map + Smooth Step Narration */}
            <div className="space-y-3 border-t pt-4 min-h-[10rem] sm:min-h-[7.5rem]" style={{ borderColor: 'var(--hairline)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-mono">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span style={{ color: 'var(--muted)' }}>last:</span>
                  {seenChars.length === 0 ? (
                    <span style={{ color: 'var(--ghost)' }}>全为 -1</span>
                  ) : (
                    seenChars.map((ch) => {
                      const isUpdated = vis.updatedChar === ch;
                      const isCurrentRead = !isUpdated && vis.ch === ch;
                      return (
                        <motion.span
                          key={`${ch}-${vis.lastMap[ch]}`}
                          initial={isUpdated ? { scale: 0.88 } : false}
                          animate={{ scale: 1 }}
                          className="rounded-md border px-2 py-0.5 tabular-nums"
                          style={{
                            borderColor: isUpdated
                              ? 'var(--sky-border)'
                              : isCurrentRead
                                ? 'var(--pink-border)'
                                : 'var(--hairline)',
                            background: isUpdated
                              ? 'var(--sky-surface)'
                              : isCurrentRead
                                ? 'var(--pink-surface)'
                                : 'var(--canvas-soft)',
                            color: isUpdated
                              ? 'var(--sky-ink)'
                              : isCurrentRead
                                ? 'var(--pink-ink)'
                                : 'var(--body)',
                            fontWeight: isUpdated || isCurrentRead ? 600 : 400,
                          }}
                        >
                          {ch}→{vis.lastMap[ch]}
                        </motion.span>
                      );
                    })
                  )}
                </div>

                {vis.delta !== null && !vis.isReturn && (
                  <span className="font-semibold" style={{ color: 'var(--sky-ink)' }}>
                    <KatexMath tex={`r - p = ${vis.r} - (${vis.p}) = +${vis.delta}`} />
                  </span>
                )}
              </div>

              <AnimatePresence mode="wait">
                <motion.p
                  key={safeIdx}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="text-[14.5px] leading-relaxed"
                  style={{ color: 'var(--body)' }}
                  data-step-narration="true"
                >
                  <MathText text={current.debug.caption} />
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        )}

        {vis && (
          <StagePlaybackBar
            stepIndex={safeIdx}
            stepCount={trace.length}
            onStepChange={setStepIndex}
            isPlaying={playback.isPlaying}
            onPlayingChange={playback.setIsPlaying}
            speed={playback.speed}
            onCycleSpeed={playback.cycleSpeed}
          />
        )}
      </div>

      {/* Right: Theme-Adaptive Synchronized Code Debugger */}
      {vis && (
        <div className="min-w-0">
          <JetBrainsDebugger
            files={files}
            steps={debugSteps}
            stepIndex={safeIdx}
            onStepChange={setStepIndex}
            isPlaying={playback.isPlaying}
            onPlayingChange={playback.setIsPlaying}
            speed={playback.speed}
            onCycleSpeed={playback.cycleSpeed}
          />
        </div>
      )}
    </div>
  );
}
