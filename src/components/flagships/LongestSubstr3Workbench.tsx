import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize2, Columns2 } from 'lucide-react';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
import StagePlaybackBar, { useSyncedPlayback } from './StagePlaybackBar';
import SlidingWindowStage from './engines/SlidingWindowStage';
import { MathText } from '../ui/Math';
import type { HighlightedLanguageFile } from '../debugger/types';
import { generateTrace3, PRESETS_3 } from '../../lib/traces/trace3';

interface LongestSubstr3WorkbenchProps {
  files: HighlightedLanguageFile[];
}

export default function LongestSubstr3Workbench({ files }: LongestSubstr3WorkbenchProps) {
  const [rawInput, setRawInput] = React.useState(PRESETS_3[0]);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [fullCanvas, setFullCanvas] = React.useState(false);

  const trace = React.useMemo(() => generateTrace3(rawInput), [rawInput]);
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

  const seenChars = Object.keys(vis?.lastMap ?? {}).sort();

  return (
    <div
      className={
        fullCanvas
          ? 'grid grid-cols-1 gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
          : 'grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
      }
      data-workbench="3"
      data-split-stage="true"
    >
      <div className="atlas-stage flex flex-col overflow-hidden min-w-0">
        {/* Editable String Input & Presets */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 border-b px-4 sm:px-5 py-3"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <label htmlFor="input-3" className="font-mono text-[12.5px]" style={{ color: 'var(--muted)' }}>
                s =
              </label>
              <input
                id="input-3"
                type="text"
                maxLength={10}
                value={rawInput}
                onChange={(e) => handleSelectInput(e.target.value)}
                placeholder="字母或数字"
                className="w-32 rounded-lg border px-2.5 py-1 font-mono text-[13px] outline-none focus:border-[var(--sky-border)]"
                style={{
                  borderColor: !vis ? 'var(--pink-border)' : 'var(--hairline-strong)',
                  background: 'var(--surface)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {PRESETS_3.map((preset) => {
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
            style={{ borderColor: 'var(--hairline)', background: 'var(--surface)', color: 'var(--muted)' }}
          >
            {fullCanvas ? <Columns2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{fullCanvas ? '对照代码' : '宽画布'}</span>
          </button>

          {!vis && (
            <p role="alert" className="w-full text-[12.5px] font-medium" style={{ color: 'var(--pink-ink)' }}>
              输入无效：请输入 1–10 位英文字母或数字。
            </p>
          )}
        </div>

        {vis && (
          <div className="flex flex-1 flex-col justify-between p-5 sm:p-7 gap-5">
            {/* Legend + Optimal Length Counter */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--sky-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border"
                    style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
                  />
                  当前无重复窗口
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pink-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border border-dashed"
                    style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
                  />
                  已收缩移出
                </span>
              </div>

              <span
                className="rounded-full border px-3 py-0.5 font-mono text-[13px] tabular-nums"
                style={{
                  borderColor: vis.isReturn ? 'var(--emerald-border)' : 'var(--hairline)',
                  background: vis.isReturn ? 'var(--emerald-surface)' : 'var(--canvas-soft)',
                  color: vis.isReturn ? 'var(--emerald-ink)' : 'var(--ink)',
                }}
                data-counter="ans-3"
              >
                最长长度 ans = <strong>{vis.ans}</strong>
              </span>
            </div>

            {/* Reusable Sliding Window Engine */}
            <SlidingWindowStage
              id="3"
              items={vis.s.split('')}
              left={vis.left}
              right={vis.right}
              collisionFrom={vis.dupPrev}
              outsideMode="shrink-left"
              windowTone={vis.isReturn ? 'emerald' : vis.dupPrev !== null ? 'pink' : 'sky'}
              isReturn={vis.isReturn}
            />

            {/* Bottom Strip: last[ch] + Step Narration */}
            <div className="space-y-3 border-t pt-4 min-h-[7rem]" style={{ borderColor: 'var(--hairline)' }}>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[12.5px]">
                <span style={{ color: 'var(--muted)' }}>last[ch]:</span>
                {seenChars.length === 0 ? (
                  <span style={{ color: 'var(--ghost)' }}>空表</span>
                ) : (
                  seenChars.map((ch) => {
                    const isUpdated = vis.updatedChar === ch;
                    const pos = vis.lastMap[ch];
                    const inWindow = !vis.isReturn && pos >= vis.left;
                    return (
                      <span
                        key={ch}
                        className="rounded-md border px-2 py-0.5 tabular-nums"
                        style={{
                          borderColor: isUpdated
                            ? 'var(--sky-border)'
                            : inWindow
                              ? 'var(--hairline-strong)'
                              : 'var(--hairline)',
                          background: isUpdated ? 'var(--sky-surface)' : 'var(--canvas-soft)',
                          color: isUpdated
                            ? 'var(--sky-ink)'
                            : inWindow
                              ? 'var(--ink)'
                              : 'var(--ghost)',
                          fontWeight: isUpdated ? 600 : 400,
                        }}
                      >
                        {ch}→{pos}
                      </span>
                    );
                  })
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
