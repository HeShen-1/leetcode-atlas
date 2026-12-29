import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize2, Columns2 } from 'lucide-react';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
import StagePlaybackBar, { useSyncedPlayback } from './StagePlaybackBar';
import { Math as KatexMath, MathText } from '../ui/Math';
import type { HighlightedLanguageFile } from '../debugger/types';
import {
  generateTrace1140,
  parsePilesInput1140,
  PRESETS_1140,
} from '../../lib/traces/trace1140';

interface StoneGame1140WorkbenchProps {
  files: HighlightedLanguageFile[];
}

export default function StoneGame1140Workbench({
  files,
}: StoneGame1140WorkbenchProps) {
  const [rawInput, setRawInput] = React.useState('2, 7, 9, 4, 4');
  const [stepIndex, setStepIndex] = React.useState(0);
  const [fullCanvas, setFullCanvas] = React.useState(false);

  const piles = React.useMemo(() => parsePilesInput1140(rawInput), [rawInput]);
  const trace = React.useMemo(() => generateTrace1140(piles), [piles]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);

  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const current = trace[safeIdx];
  const vis = current?.visual;
  const playback = useSyncedPlayback(trace.length, safeIdx, setStepIndex);

  const handleApplyInput = (text: string) => {
    playback.setIsPlaying(false);
    setRawInput(text);
    setStepIndex(0);
  };

  const n = piles.length;
  const maxPile = Math.max(...piles, 1);

  return (
    <div
      className={
        fullCanvas
          ? 'grid grid-cols-1 gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
          : 'grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] gap-5 items-stretch lg:min-h-[calc(100vh-11.5rem)]'
      }
      data-workbench="1140"
      data-split-stage="true"
    >
      {/* Left: Stone Piles + Live 2D DP Matrix */}
      <div className="atlas-stage flex flex-col overflow-hidden min-w-0">
        {/* Controls Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 border-b px-4 sm:px-5 py-3"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <label htmlFor="input-1140" className="shrink-0 font-mono text-[12.5px] font-medium" style={{ color: 'var(--muted)' }}>
                piles =
              </label>
              <textarea
                id="input-1140"
                rows={1}
                wrap="off"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                aria-invalid={!vis}
                aria-describedby="input-hint-1140"
                value={rawInput}
                onChange={(e) => handleApplyInput(e.target.value)}
                placeholder="2, 7, 9, 4, 4"
                className="w-40 min-w-0 resize-none rounded-lg border px-2.5 py-1 font-mono text-[13px] outline-none focus:border-[var(--sky-border)]"
                style={{
                  borderColor: !vis ? 'var(--pink-border)' : 'var(--hairline-strong)',
                  background: 'var(--surface)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {PRESETS_1140.map((preset) => {
                const active = preset.piles.join(',') === piles.join(',');
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyInput(preset.piles.join(', '))}
                    className="rounded-lg border px-2 py-0.5 font-mono text-[11.5px] cursor-pointer transition-colors"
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
            <p
              id="input-hint-1140"
              role="alert"
              className="w-full text-[12.5px] font-medium"
              style={{ color: 'var(--pink-ink)' }}
            >
              输入无效，演示已停止。支持 1–7 堆，每堆为 1–10000 的整数。
            </p>
          )}
          {vis && (
            <span id="input-hint-1140" className="sr-only">
              支持 1–7 堆，每堆为 1–10000 的整数
            </span>
          )}
        </div>

        {/* Visual Stage Body */}
        {vis && (
          <div className="flex flex-1 flex-col justify-between p-5 sm:p-6 gap-5">
            {/* Stone Piles Strip */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <div className="flex items-center gap-3.5 font-medium">
                  <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--sky-ink)' }}>
                    <span className="h-2.5 w-2.5 rounded-sm border" style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }} />
                    先手拿取
                  </span>
                  <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pink-ink)' }}>
                    <span className="h-2.5 w-2.5 rounded-sm border border-dashed" style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }} />
                    对手子区间
                  </span>
                </div>

                <div className="min-h-[30px] flex items-center">
                  {vis.activeI !== null && vis.activeM !== null && !vis.isReturn && (
                    <span className="rounded-full border px-3 py-0.5 font-medium" style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)', color: 'var(--ink)' }}>
                      {vis.takeAll ? (
                        <KatexMath tex={`\\text{dp}[${vis.activeI}][${vis.activeM}..${n}] = ${vis.suffix[vis.activeI]}`} />
                      ) : (
                        <KatexMath tex={`${vis.suffix[vis.activeI]} - \\text{dp}[${vis.oppI}][${vis.oppM}] = ${vis.candVal}`} />
                      )}
                    </span>
                  )}
                </div>
              </div>

              <div
                className="grid gap-2.5 pt-2"
                style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
              >
                {vis.piles.map((val, idx) => {
                  const isBefore = vis.activeI !== null && idx < vis.activeI;
                  const isTake =
                    vis.activeI !== null &&
                    vis.activeX !== null &&
                    idx >= vis.activeI &&
                    idx < vis.activeI + vis.activeX;
                  const isOpponent = vis.oppI !== null && idx >= vis.oppI;

                  const ratio = Math.log10(val + 1) / Math.log10(maxPile + 1);
                  const barHeight = Math.max(40, Math.round(40 + ratio * 62));

                  let borderColor = 'var(--hairline)';
                  let bg = 'var(--canvas-soft)';
                  let borderStyle: React.CSSProperties['borderStyle'] = 'solid';
                  let textColor = 'var(--ink)';

                  if (isTake) {
                    borderColor = vis.takeAll ? 'var(--emerald-border)' : 'var(--sky-border)';
                    bg = vis.takeAll ? 'var(--emerald-surface)' : 'var(--sky-surface)';
                    textColor = vis.takeAll ? 'var(--emerald-ink)' : 'var(--sky-ink)';
                  } else if (isOpponent) {
                    borderColor = 'var(--pink-border)';
                    bg = 'var(--pink-surface)';
                    borderStyle = 'dashed';
                    textColor = 'var(--pink-ink)';
                  }

                  return (
                    <motion.div
                      key={idx}
                      data-pile-role={isTake ? 'take' : isOpponent ? 'opp' : 'idle'}
                      animate={{
                        y: isTake ? -6 : 0,
                        opacity: isBefore ? 0.3 : 1,
                        scale: isTake ? 1.04 : 1,
                      }}
                      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                      className="flex flex-col items-center justify-end"
                    >
                      <div
                        className="flex w-full items-center justify-center rounded-t-xl border-2 font-mono text-[14px] font-bold tabular-nums transition-colors"
                        style={{
                          height: `${barHeight}px`,
                          borderColor,
                          borderStyle,
                          background: bg,
                          color: textColor,
                        }}
                      >
                        {val}
                      </div>
                      <div
                        className="w-full rounded-b-lg border-x border-b py-1 text-center font-mono text-[11.5px] tabular-nums"
                        style={{
                          borderColor: 'var(--hairline)',
                          background: 'var(--surface)',
                          color: 'var(--muted)',
                        }}
                      >
                        i={idx}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Live 2D dp[i][M] State Table */}
            <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--hairline)' }}>
              <table
                className="w-full border-collapse font-mono text-[14px] tabular-nums"
                data-dp-table="true"
              >
                <thead>
                  <tr style={{ background: 'var(--canvas-soft)', color: 'var(--muted)' }}>
                    <th className="border-b border-r px-2.5 py-2 text-left font-semibold" style={{ borderColor: 'var(--hairline)' }}>
                      i \ M
                    </th>
                    <th className="border-b border-r px-2 py-2 text-center font-semibold" style={{ borderColor: 'var(--hairline)' }}>
                      suf
                    </th>
                    {Array.from({ length: n }, (_, idx) => idx + 1).map((mCol) => (
                      <th
                        key={mCol}
                        className="border-b border-r last:border-r-0 px-2.5 py-2 text-center font-semibold"
                        style={{
                          borderColor: 'var(--hairline)',
                          color: vis.activeM === mCol ? 'var(--sky-ink)' : 'var(--muted)',
                        }}
                      >
                        {mCol}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {vis.dp.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td
                        className="border-b border-r px-2.5 py-1.5 font-semibold whitespace-nowrap"
                        style={{
                          borderColor: 'var(--hairline)',
                          background: vis.activeI === rIdx ? 'var(--sky-surface)' : 'var(--canvas-soft)',
                          color: vis.activeI === rIdx ? 'var(--sky-ink)' : 'var(--ink)',
                        }}
                      >
                        i={rIdx}
                      </td>
                      <td
                        className="border-b border-r px-2 py-1.5 text-center"
                        style={{ borderColor: 'var(--hairline)', color: 'var(--muted)' }}
                      >
                        {vis.suffix[rIdx]}
                      </td>
                      {Array.from({ length: n }, (_, idx) => idx + 1).map((mCol) => {
                        const val = row[mCol];
                        const isTargetReturn = rIdx === 0 && mCol === 1 && vis.isReturn;
                        const isActiveCell =
                          !isTargetReturn &&
                          vis.activeI === rIdx &&
                          ((vis.takeAll && vis.activeM !== null && mCol >= vis.activeM) ||
                            vis.activeM === mCol);
                        const isOppCell = vis.oppI === rIdx && vis.oppM === mCol;

                        let bg = 'var(--surface)';
                        let color = val === null ? 'var(--ghost)' : 'var(--body)';
                        let boxShadow = 'none';

                        if (isTargetReturn) {
                          bg = 'var(--emerald-surface)';
                          color = 'var(--emerald-ink)';
                          boxShadow = 'inset 0 0 0 2px var(--emerald-border)';
                        } else if (isActiveCell) {
                          bg = 'var(--sky-surface)';
                          color = 'var(--sky-ink)';
                          boxShadow = 'inset 0 0 0 2px var(--sky-border)';
                        } else if (isOppCell) {
                          bg = 'var(--pink-surface)';
                          color = 'var(--pink-ink)';
                          boxShadow = 'inset 0 0 0 2px var(--pink-border)';
                        }

                        return (
                          <td
                            key={mCol}
                            data-dp-cell={`${rIdx}-${mCol}`}
                            className="border-b border-r last:border-r-0 px-2.5 py-1.5 text-center font-semibold transition-colors"
                            style={{
                              borderColor: 'var(--hairline)',
                              background: bg,
                              color,
                              boxShadow,
                            }}
                          >
                            {val === null ? '·' : val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Smooth Step Narration */}
            <div className="border-t pt-4 min-h-[5.5rem]" style={{ borderColor: 'var(--hairline)' }}>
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
