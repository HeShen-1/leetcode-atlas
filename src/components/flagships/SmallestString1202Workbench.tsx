import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize2, Columns2 } from 'lucide-react';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
import StagePlaybackBar, { useSyncedPlayback } from './StagePlaybackBar';
import GraphComponentStage from './engines/GraphComponentStage';
import { MathText } from '../ui/Math';
import type { HighlightedLanguageFile } from '../debugger/types';
import { generateTrace1202, PRESETS_1202 } from '../../lib/traces/trace1202';

interface SmallestString1202WorkbenchProps {
  files: HighlightedLanguageFile[];
}

export default function SmallestString1202Workbench({
  files,
}: SmallestString1202WorkbenchProps) {
  const [sRaw, setSRaw] = React.useState(PRESETS_1202[0].s);
  const [pairsRaw, setPairsRaw] = React.useState(PRESETS_1202[0].pairsText);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [fullCanvas, setFullCanvas] = React.useState(false);

  const trace = React.useMemo(() => generateTrace1202(sRaw, pairsRaw), [sRaw, pairsRaw]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const current = trace[safeIdx];
  const vis = current?.visual;
  const playback = useSyncedPlayback(trace.length, safeIdx, setStepIndex);

  const applyInput = (nextS: string, nextPairs: string) => {
    playback.setIsPlaying(false);
    setSRaw(nextS);
    setPairsRaw(nextPairs);
    setStepIndex(0);
  };

  return (
    <div
      className={
        fullCanvas
          ? 'grid grid-cols-1 gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
          : 'grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
      }
      data-workbench="1202"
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
                htmlFor="input-1202-s"
                className="font-mono text-[12.5px]"
                style={{ color: 'var(--muted)' }}
              >
                s =
              </label>
              <input
                id="input-1202-s"
                type="text"
                maxLength={7}
                value={sRaw}
                onChange={(e) => applyInput(e.target.value, pairsRaw)}
                className="w-20 rounded-lg border px-2.5 py-1 font-mono text-[13px] outline-none focus:border-[var(--sky-border)]"
                style={{
                  borderColor: !vis ? 'var(--pink-border)' : 'var(--hairline-strong)',
                  background: 'var(--surface)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="input-1202-pairs"
                className="font-mono text-[12.5px]"
                style={{ color: 'var(--muted)' }}
              >
                pairs =
              </label>
              <input
                id="input-1202-pairs"
                type="text"
                value={pairsRaw}
                onChange={(e) => applyInput(sRaw, e.target.value)}
                className="w-36 rounded-lg border px-2.5 py-1 font-mono text-[13px] outline-none focus:border-[var(--sky-border)]"
                style={{
                  borderColor: !vis ? 'var(--pink-border)' : 'var(--hairline-strong)',
                  background: 'var(--surface)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {PRESETS_1202.map((preset) => {
                const active =
                  sRaw.trim().toLowerCase() === preset.s && pairsRaw.trim() === preset.pairsText;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyInput(preset.s, preset.pairsText)}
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
              输入无效：请输入 2–7 个小写字母及有效下标边（如 0-3, 1-2）。
            </p>
          )}
        </div>

        {vis && (
          <div className="flex flex-1 flex-col justify-between p-5 sm:p-6 gap-4">
            {/* Phase Indicator Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <div className="flex items-center gap-3">
                <span
                  className="rounded-full border px-2.5 py-0.5 text-[12px] font-medium"
                  style={{
                    borderColor: vis.phase === 'union' ? 'var(--sky-border)' : 'var(--hairline)',
                    background: vis.phase === 'union' ? 'var(--sky-surface)' : 'var(--canvas-soft)',
                    color: vis.phase === 'union' ? 'var(--sky-ink)' : 'var(--muted)',
                  }}
                >
                  阶段 1 · 并查集连通
                </span>
                <span
                  className="rounded-full border px-2.5 py-0.5 text-[12px] font-medium"
                  style={{
                    borderColor:
                      vis.phase === 'group' || vis.phase === 'place'
                        ? 'var(--sky-border)'
                        : vis.isReturn
                          ? 'var(--emerald-border)'
                          : 'var(--hairline)',
                    background:
                      vis.phase === 'group' || vis.phase === 'place'
                        ? 'var(--sky-surface)'
                        : vis.isReturn
                          ? 'var(--emerald-surface)'
                          : 'var(--canvas-soft)',
                    color:
                      vis.phase === 'group' || vis.phase === 'place'
                        ? 'var(--sky-ink)'
                        : vis.isReturn
                          ? 'var(--emerald-ink)'
                          : 'var(--muted)',
                  }}
                >
                  阶段 2 · 组内排序回填
                </span>
              </div>

              <span
                className="rounded-full border px-3 py-0.5 font-mono text-[12.5px]"
                style={{
                  borderColor: vis.isReturn ? 'var(--emerald-border)' : 'var(--hairline)',
                  background: vis.isReturn ? 'var(--emerald-surface)' : 'var(--canvas-soft)',
                  color: vis.isReturn ? 'var(--emerald-ink)' : 'var(--ink)',
                }}
              >
                连通块 = <strong>{new Set(vis.roots).size}</strong>
              </span>
            </div>

            <GraphComponentStage
              s={vis.s}
              pairs={vis.pairs}
              phase={vis.phase}
              activeEdgeIdx={vis.activeEdgeIdx}
              parent={vis.parent}
              roots={vis.roots}
              buckets={vis.buckets}
              activeRoot={vis.activeRoot}
              resultChars={vis.resultChars}
              isReturn={vis.isReturn}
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
