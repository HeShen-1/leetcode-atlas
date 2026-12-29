import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize2, Columns2 } from 'lucide-react';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
import StagePlaybackBar, { useSyncedPlayback } from './StagePlaybackBar';
import MonotonicStackStage from './engines/MonotonicStackStage';
import { MathText } from '../ui/Math';
import type { HighlightedLanguageFile } from '../debugger/types';
import { generateTrace2104, PRESETS_2104 } from '../../lib/traces/trace2104';

interface SubarrayRanges2104WorkbenchProps {
  files: HighlightedLanguageFile[];
}

export default function SubarrayRanges2104Workbench({
  files,
}: SubarrayRanges2104WorkbenchProps) {
  const [numsRaw, setNumsRaw] = React.useState(PRESETS_2104[0].numsText);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [fullCanvas, setFullCanvas] = React.useState(false);

  const trace = React.useMemo(() => generateTrace2104(numsRaw), [numsRaw]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const current = trace[safeIdx];
  const vis = current?.visual;
  const playback = useSyncedPlayback(trace.length, safeIdx, setStepIndex);

  const applyInput = (nextNums: string) => {
    playback.setIsPlaying(false);
    setNumsRaw(nextNums);
    setStepIndex(0);
  };

  return (
    <div
      className={
        fullCanvas
          ? 'grid grid-cols-1 gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
          : 'grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
      }
      data-workbench="2104"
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
              <label
                htmlFor="input-2104-nums"
                className="font-mono text-[12.5px]"
                style={{ color: 'var(--muted)' }}
              >
                nums =
              </label>
              <input
                id="input-2104-nums"
                type="text"
                value={numsRaw}
                onChange={(e) => applyInput(e.target.value)}
                className="w-40 rounded-lg border px-2.5 py-1 font-mono text-[13px] outline-none focus:border-[var(--sky-border)]"
                style={{
                  borderColor: !vis ? 'var(--pink-border)' : 'var(--hairline-strong)',
                  background: 'var(--surface)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {PRESETS_2104.map((preset) => {
                const active = numsRaw.trim() === preset.numsText;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyInput(preset.numsText)}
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
            style={{
              borderColor: 'var(--hairline)',
              background: 'var(--surface)',
              color: 'var(--muted)',
            }}
          >
            {fullCanvas ? <Columns2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{fullCanvas ? '对照代码' : '宽画布'}</span>
          </button>

          {!vis && (
            <p role="alert" className="w-full text-[12.5px] font-medium" style={{ color: 'var(--pink-ink)' }}>
              输入无效：请输入 1–7 个整数（范围 -999 到 999）。
            </p>
          )}
        </div>

        {vis && (
          <div className="flex flex-1 flex-col justify-between p-5 sm:p-6 gap-4">
            {/* Legend + Dual Running Sums */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--emerald-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border"
                    style={{ background: 'var(--emerald-surface)', borderColor: 'var(--emerald-border)' }}
                  />
                  弹出基准 k
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--sky-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border"
                    style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
                  />
                  管辖区间 (L, R)
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pink-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border border-dashed"
                    style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
                  />
                  左右阻挡
                </span>
              </div>

              <div className="flex items-center gap-2 font-mono text-[12.5px] tabular-nums">
                <span
                  className="rounded-full border px-2.5 py-0.5"
                  style={{
                    borderColor: vis.pass === 'max' ? 'var(--sky-border)' : 'var(--hairline)',
                    background: vis.pass === 'max' ? 'var(--sky-surface)' : 'var(--canvas-soft)',
                    color: vis.pass === 'max' ? 'var(--sky-ink)' : 'var(--ink)',
                  }}
                >
                  maxSum = <strong>{vis.maxSum}</strong>
                </span>
                <span
                  className="rounded-full border px-2.5 py-0.5"
                  style={{
                    borderColor: vis.pass === 'min' ? 'var(--sky-border)' : 'var(--hairline)',
                    background: vis.pass === 'min' ? 'var(--sky-surface)' : 'var(--canvas-soft)',
                    color: vis.pass === 'min' ? 'var(--sky-ink)' : 'var(--ink)',
                  }}
                >
                  minSum = <strong>{vis.minSum}</strong>
                </span>
                {vis.isReturn && vis.answer !== null && (
                  <span
                    className="rounded-full border px-2.5 py-0.5 font-semibold"
                    style={{
                      borderColor: 'var(--emerald-border)',
                      background: 'var(--emerald-surface)',
                      color: 'var(--emerald-ink)',
                    }}
                  >
                    差 = {vis.answer}
                  </span>
                )}
              </div>
            </div>

            <MonotonicStackStage
              id="2104"
              nums={vis.nums}
              pass={vis.pass}
              scanIndex={vis.scanIndex}
              stack={vis.stack}
              poppedIdx={vis.poppedIdx}
              leftBound={vis.leftBound}
              rightBound={vis.rightBound}
              spanCount={vis.spanCount}
              delta={vis.delta}
            />

            {/* Step Narration */}
            <div className="border-t pt-4 min-h-[4.25rem]" style={{ borderColor: 'var(--hairline)' }}>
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
