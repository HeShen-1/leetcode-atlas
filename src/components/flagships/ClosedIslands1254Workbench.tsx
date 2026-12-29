import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Maximize2, Columns2 } from 'lucide-react';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
import StagePlaybackBar, { useSyncedPlayback } from './StagePlaybackBar';
import { MathText } from '../ui/Math';
import type { HighlightedLanguageFile } from '../debugger/types';
import {
  generateTrace1254,
  PRESETS_1254,
} from '../../lib/traces/trace1254';

interface ClosedIslands1254WorkbenchProps {
  files: HighlightedLanguageFile[];
}

export default function ClosedIslands1254Workbench({
  files,
}: ClosedIslands1254WorkbenchProps) {
  const [presetId, setPresetId] = React.useState<string>(PRESETS_1254[0].id);
  const [lastPresetId, setLastPresetId] = React.useState<string>(PRESETS_1254[0].id);
  const [grid, setGrid] = React.useState<number[][]>(() =>
    PRESETS_1254[0].grid.map((row) => [...row])
  );
  const [stepIndex, setStepIndex] = React.useState(0);
  const [fullCanvas, setFullCanvas] = React.useState(false);

  const trace = React.useMemo(() => generateTrace1254(grid), [grid]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const current = trace[safeIdx];
  const vis = current.visual;
  const playback = useSyncedPlayback(trace.length, safeIdx, setStepIndex);

  const pulseSet = React.useMemo(
    () => new Set(vis.pulseCells.map(([r, c]) => `${r}-${c}`)),
    [vis.pulseCells]
  );

  const selectPreset = (id: string) => {
    playback.setIsPlaying(false);
    const found = PRESETS_1254.find((p) => p.id === id) ?? PRESETS_1254[0];
    setPresetId(found.id);
    setLastPresetId(found.id);
    setGrid(found.grid.map((row) => [...row]));
    setStepIndex(0);
  };

  const toggleCell = (r: number, c: number) => {
    playback.setIsPlaying(false);
    setPresetId('');
    setGrid((prev) =>
      prev.map((row, ri) =>
        row.map((val, ci) => (ri === r && ci === c ? (val === 0 ? 1 : 0) : val))
      )
    );
    setStepIndex(0);
  };

  return (
    <div
      className={
        fullCanvas
          ? 'grid grid-cols-1 gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
          : 'grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
      }
      data-workbench="1254"
      data-split-stage="true"
    >
      {/* Left: Interactive 2D Grid Canvas */}
      <div className="atlas-stage flex flex-col overflow-hidden min-w-0">
        {/* Controls Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 border-b px-4 sm:px-5 py-3"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS_1254.map((p) => {
              const active = presetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPreset(p.id)}
                  className="rounded-lg border px-2.5 py-0.5 text-[12.5px] cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? 'var(--sky-border)' : 'var(--hairline)',
                    background: active ? 'var(--sky-surface)' : 'var(--surface)',
                    color: active ? 'var(--sky-ink)' : 'var(--muted)',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {p.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => selectPreset(lastPresetId)}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[12px] cursor-pointer transition-colors hover:border-[var(--hairline-strong)]"
              style={{
                borderColor: 'var(--hairline)',
                background: 'var(--surface)',
                color: 'var(--muted)',
              }}
              title="重置当前网格"
            >
              <RotateCcw className="h-3 w-3" />
              <span>重置</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[12px] hidden sm:inline" style={{ color: 'var(--muted)' }}>
              点击格子可自定义地形
            </span>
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
          </div>
        </div>

        {/* Main 2D Grid Stage */}
        <div className="flex flex-1 flex-col justify-between p-5 sm:p-7 gap-6">
          {/* Legend + Phase Badge + Counter */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
            <div className="flex flex-wrap items-center gap-3.5 font-medium">
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pink-ink)' }}>
                <span
                  className="h-2.5 w-2.5 rounded-sm border border-dashed"
                  style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
                />
                触边排除
              </span>
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--sky-ink)' }}>
                <span
                  className="h-2.5 w-2.5 rounded-sm border"
                  style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
                />
                波前扩散
              </span>
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--emerald-ink)' }}>
                <span
                  className="h-2.5 w-2.5 rounded-sm border"
                  style={{ background: 'var(--emerald-surface)', borderColor: 'var(--emerald-border)' }}
                />
                封闭岛
              </span>
            </div>

            <motion.span
              key={`ans-${vis.ans}`}
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              className="rounded-full border px-3 py-0.5 font-mono text-[13px] tabular-nums"
              style={{
                borderColor: 'var(--emerald-border)',
                background: 'var(--emerald-surface)',
                color: 'var(--emerald-ink)',
              }}
            >
              封闭岛 = <strong data-counter="closed-islands">{vis.ans}</strong>
            </motion.span>
          </div>

          {/* Spacious 2D Grid with Spring Gliding Cursor */}
          <div className="flex-1 flex items-center overflow-x-auto py-3">
            <div
              className="mx-auto grid gap-2.5 w-fit"
              style={{
                gridTemplateColumns: `repeat(${vis.n}, minmax(52px, 66px))`,
              }}
            >
              {vis.states.map((row, r) =>
                row.map((st, c) => {
                  const key = `${r}-${c}`;
                  const isCursor =
                    vis.cursor !== null && vis.cursor[0] === r && vis.cursor[1] === c;
                  const isPulsing = pulseSet.has(key);
                  const islandId = vis.islandIds[r][c];
                  const rawVal = grid[r]?.[c] ?? 1;

                  let bg = 'var(--canvas-soft)';
                  let borderColor = 'var(--hairline)';
                  let borderStyle: React.CSSProperties['borderStyle'] = 'solid';
                  let textColor = 'var(--ghost)';
                  let label = '1';

                  if (st === 'land') {
                    bg = 'var(--surface)';
                    borderColor = 'var(--hairline-strong)';
                    textColor = 'var(--ink)';
                    label = '0';
                  } else if (st === 'border_flooded') {
                    bg = 'var(--pink-surface)';
                    borderColor = 'var(--pink-border)';
                    borderStyle = 'dashed';
                    textColor = 'var(--pink-ink)';
                    label = '×';
                  } else if (st === 'closed_active') {
                    bg = 'var(--sky-surface)';
                    borderColor = 'var(--sky-border)';
                    textColor = 'var(--sky-ink)';
                    label = `#${islandId}`;
                  } else if (st === 'closed_done') {
                    bg = 'var(--emerald-surface)';
                    borderColor = 'var(--emerald-border)';
                    textColor = 'var(--emerald-ink)';
                    label = `#${islandId}`;
                  }

                  return (
                    <motion.button
                      key={key}
                      type="button"
                      data-cell={key}
                      data-raw={rawVal}
                      onClick={() => toggleCell(r, c)}
                      title={`(${r}, ${c}) 点击切换`}
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.9 }}
                      animate={{
                        scale: isPulsing ? [0.84, 1.1, 1] : 1,
                      }}
                      transition={{ duration: 0.28, ease: 'easeOut' }}
                      className="relative flex h-14 xl:h-16 items-center justify-center rounded-xl border-2 font-mono text-[15px] font-bold cursor-pointer transition-colors"
                      style={{
                        background: bg,
                        borderColor,
                        borderStyle,
                        color: textColor,
                      }}
                    >
                      <span>{label}</span>

                      {isCursor && (
                        <motion.span
                          layoutId="cursor-1254"
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className="pointer-events-none absolute -inset-[3px] rounded-[14px] border-2"
                          style={{
                            borderColor:
                              vis.phase === 1 ? 'var(--pink-border)' : 'var(--sky-border)',
                            boxShadow:
                              vis.phase === 1
                                ? '0 0 0 3px var(--pink-surface)'
                                : '0 0 0 3px var(--sky-surface)',
                          }}
                        />
                      )}
                    </motion.button>
                  );
                })
              )}
            </div>
          </div>

          {/* Smooth Step Narration */}
          <div className="border-t pt-4 min-h-[5rem]" style={{ borderColor: 'var(--hairline)' }}>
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

        <StagePlaybackBar
          stepIndex={safeIdx}
          stepCount={trace.length}
          onStepChange={setStepIndex}
          isPlaying={playback.isPlaying}
          onPlayingChange={playback.setIsPlaying}
          speed={playback.speed}
          onCycleSpeed={playback.cycleSpeed}
        />
      </div>

      {/* Right: Theme-Adaptive Synchronized Code Debugger */}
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
    </div>
  );
}
