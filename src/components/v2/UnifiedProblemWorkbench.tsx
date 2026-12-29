import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize2, Columns2 } from 'lucide-react';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
import StagePlaybackBar, { useSyncedPlayback } from '../flagships/StagePlaybackBar';
import SlidingWindowStage from '../flagships/engines/SlidingWindowStage';
import HashLookupStage from '../flagships/engines/HashLookupStage';
import StackEngineStage from '../flagships/engines/StackEngineStage';
import MonotonicStackStage from '../flagships/engines/MonotonicStackStage';
import BinarySearchStage from '../flagships/engines/BinarySearchStage';
import SequenceDP2DStage from '../flagships/engines/SequenceDP2DStage';
import GraphComponentStage from '../flagships/engines/GraphComponentStage';
import DagTopoStage from '../flagships/engines/DagTopoStage';
import MathStateStage from '../flagships/engines/MathStateStage';
import TreeHeapStage from '../flagships/engines/TreeHeapStage';
import { MathText } from '../ui/Math';
import type { HighlightedLanguageFile } from '../debugger/types';
import { getDeclarativeV2Spec } from '../../lib/v2/registry';
import type { V2VisualPayload } from '../../lib/v2/types';

interface UnifiedProblemWorkbenchProps {
  problemId: number;
  files: HighlightedLanguageFile[];
}

function renderEngineStage(problemId: number, visual: V2VisualPayload) {
  const id = String(problemId);
  switch (visual.engine) {
    case 'sliding-window':
      return <SlidingWindowStage id={id} {...visual.props} />;
    case 'hash-lookup':
      return <HashLookupStage {...visual.props} />;
    case 'stack':
      return <StackEngineStage {...visual.props} />;
    case 'monotonic-stack':
      return <MonotonicStackStage id={id} {...visual.props} />;
    case 'binary-search':
      return <BinarySearchStage {...visual.props} />;
    case 'dp-2d':
      return <SequenceDP2DStage {...visual.props} />;
    case 'graph-dsu':
      return <GraphComponentStage {...visual.props} />;
    case 'dag-topo':
      return <DagTopoStage id={id} {...visual.props} />;
    case 'tree-heap':
      return <TreeHeapStage id={id} {...visual.props} />;
    case 'math-state':
    case 'array-linear':
    case 'grid-2d':
    case 'interval-game':
      return <MathStateStage {...visual.props} />;
  }
}

export default function UnifiedProblemWorkbench({
  problemId,
  files,
}: UnifiedProblemWorkbenchProps) {
  const spec = React.useMemo(() => getDeclarativeV2Spec(problemId), [problemId]);
  const [inputs, setInputs] = React.useState<Record<string, string>>(
    () => ({ ...(spec?.presets[0]?.inputs ?? {}) })
  );
  const [stepIndex, setStepIndex] = React.useState(0);
  const [fullCanvas, setFullCanvas] = React.useState(false);

  const trace = React.useMemo(
    () => (spec ? spec.generateTrace(inputs) : []),
    [spec, inputs]
  );
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const current = trace[safeIdx];
  const vis = current?.visual ?? null;
  const playback = useSyncedPlayback(trace.length, safeIdx, setStepIndex);

  if (!spec) return null;

  const updateInput = (key: string, value: string) => {
    playback.setIsPlaying(false);
    setInputs((prev) => ({ ...prev, [key]: value }));
    setStepIndex(0);
  };

  const applyPreset = (nextInputs: Record<string, string>) => {
    playback.setIsPlaying(false);
    setInputs({ ...nextInputs });
    setStepIndex(0);
  };

  return (
    <div
      className={
        fullCanvas
          ? 'grid grid-cols-1 gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
          : 'grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
      }
      data-workbench={String(problemId)}
      data-split-stage="true"
    >
      <div className="atlas-stage flex flex-col overflow-hidden min-w-0">
        {/* Editable Inputs + Presets */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 border-b px-4 sm:px-5 py-3"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {spec.inputFields.map((field) => (
              <div key={field.key} className="flex items-center gap-1.5">
                <label
                  htmlFor={`input-${problemId}-${field.key}`}
                  className="font-mono text-[12.5px]"
                  style={{ color: 'var(--muted)' }}
                >
                  {field.label}
                </label>
                <input
                  id={`input-${problemId}-${field.key}`}
                  type="text"
                  maxLength={field.maxLength}
                  placeholder={field.placeholder}
                  value={inputs[field.key] ?? ''}
                  onChange={(e) => updateInput(field.key, e.target.value)}
                  className={`${field.widthClass ?? 'w-32'} rounded-lg border px-2.5 py-1 font-mono text-[13px] outline-none focus:border-[var(--sky-border)]`}
                  style={{
                    borderColor: !vis ? 'var(--pink-border)' : 'var(--hairline-strong)',
                    background: 'var(--surface)',
                    color: 'var(--ink)',
                  }}
                />
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-1">
              {spec.presets.map((preset) => {
                const active = Object.entries(preset.inputs).every(
                  ([k, v]) => (inputs[k] ?? '').trim() === v.trim()
                );
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.inputs)}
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
              {spec.invalidMessage}
            </p>
          )}
        </div>

        {vis && current && (
          <div className="flex flex-1 flex-col justify-between p-5 sm:p-6 gap-4">
            {/* Optional Legend + Live Badges */}
            {(current.legend?.length || current.badges?.length) && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
                <div className="flex flex-wrap items-center gap-4">
                  {(current.legend ?? []).map((item, idx) => {
                    const ink =
                      item.tone === 'emerald'
                        ? 'var(--emerald-ink)'
                        : item.tone === 'pink'
                          ? 'var(--pink-ink)'
                          : 'var(--sky-ink)';
                    const border =
                      item.tone === 'emerald'
                        ? 'var(--emerald-border)'
                        : item.tone === 'pink'
                          ? 'var(--pink-border)'
                          : 'var(--sky-border)';
                    const bg =
                      item.tone === 'emerald'
                        ? 'var(--emerald-surface)'
                        : item.tone === 'pink'
                          ? 'var(--pink-surface)'
                          : 'var(--sky-surface)';
                    return (
                      <span key={idx} className="inline-flex items-center gap-1.5" style={{ color: ink }}>
                        <span
                          className={`h-2.5 w-2.5 rounded-sm border ${item.tone === 'pink' ? 'border-dashed' : ''}`}
                          style={{ background: bg, borderColor: border }}
                        />
                        {item.label}
                      </span>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 font-mono text-[12.5px] tabular-nums">
                  {(current.badges ?? []).map((b, idx) => {
                    const tone = b.tone ?? 'neutral';
                    const border =
                      tone === 'emerald'
                        ? 'var(--emerald-border)'
                        : tone === 'pink'
                          ? 'var(--pink-border)'
                          : tone === 'sky'
                            ? 'var(--sky-border)'
                            : 'var(--hairline)';
                    const bg =
                      tone === 'emerald'
                        ? 'var(--emerald-surface)'
                        : tone === 'pink'
                          ? 'var(--pink-surface)'
                          : tone === 'sky'
                            ? 'var(--sky-surface)'
                            : 'var(--canvas-soft)';
                    const color =
                      tone === 'emerald'
                        ? 'var(--emerald-ink)'
                        : tone === 'pink'
                          ? 'var(--pink-ink)'
                          : tone === 'sky'
                            ? 'var(--sky-ink)'
                            : 'var(--ink)';
                    return (
                      <span
                        key={idx}
                        className="rounded-full border px-2.5 py-0.5"
                        style={{ borderColor: border, background: bg, color }}
                      >
                        {b.label} = <strong>{b.value}</strong>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Dispatched Engine Stage */}
            {renderEngineStage(problemId, vis)}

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
