import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize2, Columns2 } from 'lucide-react';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
import StagePlaybackBar, { useSyncedPlayback } from './StagePlaybackBar';
import SlidingWindowStage from './engines/SlidingWindowStage';
import { Math as KatexMath, MathText } from '../ui/Math';
import type { HighlightedLanguageFile } from '../debugger/types';
import { generateTrace1658, PRESETS_1658 } from '../../lib/traces/trace1658';

interface MinOps1658WorkbenchProps {
  files: HighlightedLanguageFile[];
}

export default function MinOps1658Workbench({ files }: MinOps1658WorkbenchProps) {
  const [numsRaw, setNumsRaw] = React.useState(PRESETS_1658[0].numsText);
  const [xRaw, setXRaw] = React.useState(PRESETS_1658[0].xText);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [fullCanvas, setFullCanvas] = React.useState(false);

  const trace = React.useMemo(() => generateTrace1658(numsRaw, xRaw), [numsRaw, xRaw]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const current = trace[safeIdx];
  const vis = current?.visual;
  const playback = useSyncedPlayback(trace.length, safeIdx, setStepIndex);

  const applyInput = (nextNums: string, nextX: string) => {
    playback.setIsPlaying(false);
    setNumsRaw(nextNums);
    setXRaw(nextX);
    setStepIndex(0);
  };

  return (
    <div
      className={
        fullCanvas
          ? 'grid grid-cols-1 gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
          : 'grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
      }
      data-workbench="1658"
      data-split-stage="true"
    >
      <div className="atlas-stage flex flex-col overflow-hidden min-w-0">
        {/* Editable Inputs + Presets */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 border-b px-4 sm:px-5 py-3"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <label htmlFor="input-1658-nums" className="font-mono text-[12.5px]" style={{ color: 'var(--muted)' }}>
                nums =
              </label>
              <input
                id="input-1658-nums"
                type="text"
                value={numsRaw}
                onChange={(e) => applyInput(e.target.value, xRaw)}
                className="w-36 rounded-lg border px-2.5 py-1 font-mono text-[13px] outline-none focus:border-[var(--sky-border)]"
                style={{
                  borderColor: !vis ? 'var(--pink-border)' : 'var(--hairline-strong)',
                  background: 'var(--surface)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <label htmlFor="input-1658-x" className="font-mono text-[12.5px]" style={{ color: 'var(--muted)' }}>
                x =
              </label>
              <input
                id="input-1658-x"
                type="text"
                value={xRaw}
                onChange={(e) => applyInput(numsRaw, e.target.value)}
                className="w-14 rounded-lg border px-2 py-1 font-mono text-[13px] outline-none focus:border-[var(--sky-border)]"
                style={{
                  borderColor: !vis ? 'var(--pink-border)' : 'var(--hairline-strong)',
                  background: 'var(--surface)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {PRESETS_1658.map((preset) => {
                const active =
                  numsRaw.trim() === preset.numsText && xRaw.trim() === preset.xText;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyInput(preset.numsText, preset.xText)}
                    className="rounded-lg border px-2 py-0.5 font-mono text-[12px] cursor-pointer transition-colors"
                    style={{
                      borderColor: active ? 'var(--sky-border)' : 'var(--hairline)',
                      background: active ? 'var(--sky-surface)' : 'var(--surface)',
                      color: active ? 'var(--sky-ink)' : 'var(--muted)',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFullCanvas((v) => !v)}
            className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] font-medium cursor-pointer transition-colors hover:border-[var(--hairline-strong)]"
            style={{ borderColor: 'var(--hairline)', background: 'var(--surface)', color: 'var(--muted)' }}
          >
            {fullCanvas ? <Columns2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{fullCanvas ? '对照代码' : '宽画布'}</span>
          </button>

          {!vis && (
            <p role="alert" className="w-full text-[12.5px] font-medium" style={{ color: 'var(--pink-ink)' }}>
              输入无效：请输入 1–9 个正整数与正整数 x。
            </p>
          )}
        </div>

        {vis && (
          <div className="flex flex-1 flex-col justify-between p-5 sm:p-7 gap-5">
            {/* Reverse-Thinking Contrast Legend + Live Window Sum vs Target */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pink-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border border-dashed"
                    style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
                  />
                  两端移除（和 <KatexMath tex={`x=${vis.x}`} />）
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--sky-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border"
                    style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
                  />
                  中间保留（目标 <KatexMath tex={`\\text{total}-x=${vis.target}`} />）
                </span>
              </div>

              <div className="flex items-center gap-2 font-mono text-[13px] tabular-nums">
                <span
                  className="rounded-full border px-3 py-0.5"
                  style={{
                    borderColor: vis.hitNow
                      ? 'var(--emerald-border)'
                      : vis.windowSum > vis.target
                        ? 'var(--pink-border)'
                        : 'var(--hairline)',
                    background: vis.hitNow
                      ? 'var(--emerald-surface)'
                      : vis.windowSum > vis.target
                        ? 'var(--pink-surface)'
                        : 'var(--canvas-soft)',
                    color: vis.hitNow
                      ? 'var(--emerald-ink)'
                      : vis.windowSum > vis.target
                        ? 'var(--pink-ink)'
                        : 'var(--ink)',
                  }}
                >
                  sum = <strong>{vis.windowSum}</strong> / {vis.target}
                </span>
                <span
                  className="rounded-full border px-3 py-0.5"
                  style={{
                    borderColor: vis.isReturn && vis.answer !== -1 ? 'var(--emerald-border)' : 'var(--hairline)',
                    background: vis.isReturn && vis.answer !== -1 ? 'var(--emerald-surface)' : 'var(--canvas-soft)',
                    color: vis.isReturn && vis.answer !== -1 ? 'var(--emerald-ink)' : 'var(--muted)',
                  }}
                  data-counter="ops-1658"
                >
                  最少移除 = <strong>{vis.maxLen >= 0 ? vis.nums.length - vis.maxLen : (vis.isReturn ? -1 : '∞')}</strong>
                </span>
              </div>
            </div>

            {/* Reused Sliding Window Engine configured for Outer-Removed Reverse Thinking */}
            <SlidingWindowStage
              id="1658"
              items={vis.nums.map(String)}
              left={vis.left}
              right={vis.right}
              outsideMode="outer-removed"
              windowTone={
                vis.hitNow
                  ? 'emerald'
                  : vis.windowSum > vis.target
                    ? 'pink'
                    : 'sky'
              }
              getTileSubLabel={(_, zone) =>
                zone === 'window' ? '保留' : zone === 'removed' ? '移除' : '待扫'
              }
              isReturn={vis.isReturn && vis.answer !== -1}
            />

            {/* Step Narration */}
            <div className="border-t pt-4 min-h-[4.5rem]" style={{ borderColor: 'var(--hairline)' }}>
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
