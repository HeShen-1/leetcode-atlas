import * as React from 'react';
import gsap from 'gsap';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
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

  const piles = React.useMemo(() => parsePilesInput1140(rawInput), [rawInput]);
  const trace = React.useMemo(() => generateTrace1140(piles), [piles]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);

  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const current = trace[safeIdx];
  const vis = current?.visual;

  const dpTableRef = React.useRef<HTMLTableElement | null>(null);
  const pilesStripRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!vis) return;
    if (dpTableRef.current && vis.activeI !== null && vis.activeM !== null) {
      const cell = dpTableRef.current.querySelector(
        `[data-dp-cell="${vis.activeI}-${vis.activeM}"]`
      );
      if (cell) {
        gsap.fromTo(
          cell,
          { scale: 0.9 },
          { scale: 1, duration: 0.26, ease: 'back.out(2)', overwrite: 'auto' }
        );
      }
    }
    if (pilesStripRef.current) {
      const takenBars = pilesStripRef.current.querySelectorAll('[data-pile-role="take"]');
      const otherBars = pilesStripRef.current.querySelectorAll('[data-pile-role]:not([data-pile-role="take"])');
      if (otherBars.length > 0) {
        gsap.to(otherBars, { y: 0, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
      }
      if (takenBars.length > 0) {
        gsap.fromTo(
          takenBars,
          { y: 2 },
          { y: -3, duration: 0.26, stagger: 0.04, ease: 'power2.out', overwrite: 'auto' }
        );
      }
    }
  }, [safeIdx, vis?.activeI, vis?.activeM]);

  const handleApplyInput = (text: string) => {
    setRawInput(text);
    setStepIndex(0);
  };

  const n = piles.length;
  const maxPile = Math.max(...piles, 1);

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,13fr)] gap-6 items-stretch"
      data-workbench="1140"
      data-split-stage="true"
    >
      {/* Left: Input + Stone Piles Strip + 2D dp[i][M] Table + Narration */}
      <div className="flex flex-col gap-4 min-w-0">
        {/* Editable Piles Input & Presets */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border px-4 py-2.5"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <label
              htmlFor="input-1140"
              className="shrink-0 type-meta font-mono"
              style={{ color: 'var(--muted)' }}
            >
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
              className="w-48 min-w-0 resize-none rounded-md border px-2.5 py-1 font-mono text-[13.5px] outline-none focus:border-[var(--sky-border)]"
              style={{
                borderColor: 'var(--hairline-strong)',
                background: 'var(--canvas)',
                color: 'var(--ink)',
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS_1140.map((preset) => {
              const active = preset.piles.join(',') === piles.join(',');
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyInput(preset.piles.join(', '))}
                  className="type-meta rounded-full border px-2.5 py-0.5 font-mono cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? 'var(--ink)' : 'var(--hairline)',
                    background: active ? 'var(--ink)' : 'var(--canvas)',
                    color: active ? 'var(--ink-inverse)' : 'var(--body)',
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <p
            id="input-hint-1140"
            role={vis ? undefined : 'alert'}
            className="w-full type-meta"
            style={{ color: vis ? 'var(--muted)' : 'var(--diff-hard-ink)' }}
          >
            {!vis && '输入无效，演示已停止。'}演示支持 1–7 堆，每堆为 1–10000 的整数，用逗号或空白分隔。
          </p>
        </div>

        {/* Visual Stage: Piles + 2D DP Table */}
        {vis && <div
          className="drafting-grid flex flex-1 flex-col justify-between rounded-lg border p-5 space-y-5"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas)' }}
        >
          {/* Stone Piles Strip */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 type-meta">
              <div className="flex items-center gap-3.5">
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--sky-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border"
                    style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
                  />
                  先手拿取
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pink-ink)' }}>
                  <span
                    className="h-2.5 w-2.5 rounded-sm border border-dashed"
                    style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
                  />
                  对手子区间
                </span>
              </div>

              {vis.activeI !== null && vis.activeM !== null && !vis.isReturn && (
                <span style={{ color: 'var(--body)' }}>
                  {vis.takeAll ? (
                    <KatexMath tex={`\\text{dp}[${vis.activeI}][M] = ${vis.suffix[vis.activeI]}`} />
                  ) : (
                    <KatexMath
                      tex={`${vis.suffix[vis.activeI]} - \\text{dp}[${vis.oppI}][${vis.oppM}] = ${vis.candVal}`}
                    />
                  )}
                </span>
              )}
            </div>

            <div
              ref={pilesStripRef}
              className="grid gap-2 pt-1"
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
                const barHeight = Math.max(26, Math.round(26 + ratio * 42));

                let borderColor = 'var(--hairline)';
                let bg = 'var(--canvas-soft)';
                let borderStyle: React.CSSProperties['borderStyle'] = 'solid';

                if (isTake) {
                  borderColor = vis.takeAll ? 'var(--emerald-border)' : 'var(--sky-border)';
                  bg = vis.takeAll ? 'var(--emerald-surface)' : 'var(--sky-surface)';
                } else if (isOpponent) {
                  borderColor = 'var(--pink-border)';
                  bg = 'var(--pink-surface)';
                  borderStyle = 'dashed';
                }

                return (
                  <div
                    key={idx}
                    data-pile-role={isTake ? 'take' : isOpponent ? 'opp' : 'idle'}
                    className="flex flex-col items-center justify-end"
                    style={{ opacity: isBefore ? 0.32 : 1 }}
                  >
                    <div
                      className="flex w-full items-center justify-center rounded-t-[4px] border font-mono text-[13.5px] font-semibold tabular-nums transition-colors"
                      style={{
                        height: `${barHeight}px`,
                        borderColor,
                        borderStyle,
                        background: bg,
                        color: 'var(--ink)',
                      }}
                    >
                      {val}
                    </div>
                    <div
                      className="w-full border-x border-b py-1 text-center font-mono text-[12px] tabular-nums"
                      style={{
                        borderColor: 'var(--hairline)',
                        background: 'var(--canvas)',
                        color: 'var(--muted)',
                      }}
                    >
                      {idx}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live 2D dp[i][M] State Table */}
          <div className="overflow-x-auto border" style={{ borderColor: 'var(--hairline)' }}>
            <table
              ref={dpTableRef}
              className="w-full border-collapse font-mono text-[13px] tabular-nums"
              data-dp-table="true"
            >
              <thead>
                <tr style={{ background: 'var(--canvas-soft)', color: 'var(--muted)' }}>
                  <th
                    className="border-b border-r px-2.5 py-2 text-left font-medium"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    i \ M
                  </th>
                  <th
                    className="border-b border-r px-2 py-2 text-center font-medium"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    suf
                  </th>
                  {Array.from({ length: n }, (_, idx) => idx + 1).map((mCol) => (
                    <th
                      key={mCol}
                      className="border-b border-r last:border-r-0 px-2.5 py-2 text-center font-medium"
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
                      className="border-b border-r px-2.5 py-1.5 font-medium whitespace-nowrap"
                      style={{
                        borderColor: 'var(--hairline)',
                        background:
                          vis.activeI === rIdx ? 'var(--sky-surface)' : 'var(--canvas-soft)',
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

                      let bg = 'var(--canvas)';
                      let color = val === null ? 'var(--ghost)' : 'var(--body)';
                      let boxShadow = 'none';

                      if (isTargetReturn) {
                        bg = 'var(--emerald-surface)';
                        color = 'var(--emerald-ink)';
                        boxShadow = 'inset 0 0 0 2px var(--emerald-border)';
                      } else if (isActiveCell) {
                        bg = 'var(--sky-surface)';
                        color = 'var(--sky-ink)';
                        boxShadow = 'inset 0 0 0 1.5px var(--sky-border)';
                      } else if (isOppCell) {
                        bg = 'var(--pink-surface)';
                        color = 'var(--pink-ink)';
                        boxShadow = 'inset 0 0 0 1.5px var(--pink-border)';
                      }

                      return (
                        <td
                          key={mCol}
                          data-dp-cell={`${rIdx}-${mCol}`}
                          className="border-b border-r last:border-r-0 px-2.5 py-1.5 text-center font-medium transition-colors"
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

          {/* Single Crisp Narration Line */}
          <div className="border-t pt-4" style={{ borderColor: 'var(--hairline)' }}>
            <p
              className="type-body !text-[14.5px] leading-relaxed"
              data-step-narration="true"
            >
              <MathText text={current.debug.caption} />
            </p>
          </div>
        </div>}
      </div>

      {/* Right: JetBrains New UI + One Dark Pro Full-Lifecycle Debugger */}
      {vis && <div className="min-w-0">
        <JetBrainsDebugger
          files={files}
          steps={debugSteps}
          stepIndex={safeIdx}
          onStepChange={setStepIndex}
        />
      </div>}
    </div>
  );
}
