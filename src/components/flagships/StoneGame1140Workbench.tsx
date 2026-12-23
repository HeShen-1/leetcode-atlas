import * as React from 'react';
import gsap from 'gsap';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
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
  const vis = trace[safeIdx].visual;

  const dpTableRef = React.useRef<HTMLTableElement | null>(null);
  const pilesStripRef = React.useRef<HTMLDivElement | null>(null);

  // GSAP pulse on active DP cell & taken pile bars
  React.useEffect(() => {
    if (dpTableRef.current && vis.activeI !== null && vis.activeM !== null) {
      const cell = dpTableRef.current.querySelector(
        `[data-dp-cell="${vis.activeI}-${vis.activeM}"]`
      );
      if (cell) {
        gsap.fromTo(
          cell,
          { scale: 0.9 },
          { scale: 1, duration: 0.28, ease: 'back.out(2)' }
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
  }, [safeIdx, vis.activeI, vis.activeM]);

  const handleApplyInput = (text: string) => {
    setRawInput(text);
    setStepIndex(0);
  };

  const n = vis.piles.length;
  const maxPile = Math.max(...vis.piles, 1);

  return (
    <div className="space-y-4" data-workbench="1140">
      {/* Editable Piles Input & Presets */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border px-4 py-3"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="input-1140"
            className="font-mono text-xs font-medium"
            style={{ color: 'var(--muted)' }}
          >
            piles =
          </label>
          <input
            id="input-1140"
            type="text"
            value={rawInput}
            onChange={(e) => handleApplyInput(e.target.value)}
            placeholder="2, 7, 9, 4, 4"
            className="w-48 rounded-md border px-2.5 py-1 font-mono text-sm outline-none focus:border-[var(--sky-border)]"
            style={{
              borderColor: 'var(--hairline-strong)',
              background: 'var(--canvas)',
              color: 'var(--ink)',
            }}
          />
          <span className="text-[11px]" style={{ color: 'var(--ghost)' }}>
            逗号分隔正整数（最多 7 堆）
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS_1140.map((preset) => {
            const active = preset.piles.join(',') === piles.join(',');
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyInput(preset.piles.join(', '))}
                className="rounded-full border px-2.5 py-0.5 font-mono text-xs cursor-pointer transition-colors"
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
      </div>

      {/* Dual-Panel Drafting Stage: (1) Stone Piles Strip + (2) Live 2D dp[i][M] Table */}
      <div
        className="drafting-grid border p-5 sm:p-6 space-y-6"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas)' }}
      >
        {/* Panel 1: Stone Piles Interval Strip */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-mono font-semibold" style={{ color: 'var(--ink)' }}>
                1. 石子堆区间视图
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm border"
                  style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
                />
                <span style={{ color: 'var(--sky-ink)' }}>当前先手拿取 x 堆</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm border border-dashed"
                  style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
                />
                <span style={{ color: 'var(--pink-ink)' }}>对手最优子区间 [i+x..n-1]</span>
              </span>
            </div>

            {/* Transition Readout */}
            <div className="font-mono text-xs tabular-nums">
              {vis.isReturn ? (
                <span
                  className="rounded border px-2.5 py-1 font-semibold"
                  style={{
                    borderColor: 'var(--emerald-border)',
                    background: 'var(--emerald-surface)',
                    color: 'var(--emerald-ink)',
                  }}
                >
                  最终最优 dp[0][1] = {vis.candVal}
                </span>
              ) : vis.activeI !== null && vis.activeM !== null ? (
                vis.takeAll ? (
                  <span style={{ color: 'var(--emerald-ink)' }}>
                    i+2M ≥ {n}：全拿剩余 = suffix[{vis.activeI}] = {vis.suffix[vis.activeI]}
                  </span>
                ) : (
                  <span>
                    <span style={{ color: 'var(--sky-ink)' }}>
                      suffix[{vis.activeI}]({vis.suffix[vis.activeI]})
                    </span>
                    <span style={{ color: 'var(--muted)' }}> − </span>
                    <span style={{ color: 'var(--pink-ink)' }}>
                      dp[{vis.oppI}][{vis.oppM}]({vis.oppVal})
                    </span>
                    <span style={{ color: 'var(--muted)' }}> = </span>
                    <strong style={{ color: 'var(--ink)' }}>{vis.candVal}</strong>
                  </span>
                )
              ) : (
                <span style={{ color: 'var(--ghost)' }}>等待状态转移...</span>
              )}
            </div>
          </div>

          <div
            ref={pilesStripRef}
            className="grid gap-2 pt-2"
            style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
          >
            {vis.piles.map((val, idx) => {
              const isBefore = vis.activeI !== null && idx < vis.activeI;
              const isTake =
                vis.activeI !== null &&
                vis.activeX !== null &&
                idx >= vis.activeI &&
                idx < vis.activeI + vis.activeX;
              const isOpponent =
                vis.oppI !== null && idx >= vis.oppI;

              // Visual bar height scaled gently (log-blended so [1,2,3,4,5,100] stays readable)
              const ratio = Math.log10(val + 1) / Math.log10(maxPile + 1);
              const barHeight = Math.max(24, Math.round(24 + ratio * 52));

              let borderColor = 'var(--hairline)';
              let bg = 'var(--canvas-soft)';
              let borderStyle: React.CSSProperties['borderStyle'] = 'solid';
              let tag = '';
              let tagColor = 'var(--ghost)';

              if (isTake) {
                borderColor = vis.takeAll ? 'var(--emerald-border)' : 'var(--sky-border)';
                bg = vis.takeAll ? 'var(--emerald-surface)' : 'var(--sky-surface)';
                tag = vis.takeAll ? '全拿' : '先手拿';
                tagColor = vis.takeAll ? 'var(--emerald-ink)' : 'var(--sky-ink)';
              } else if (isOpponent) {
                borderColor = 'var(--pink-border)';
                bg = 'var(--pink-surface)';
                borderStyle = 'dashed';
                tag = '对手局';
                tagColor = 'var(--pink-ink)';
              }

              return (
                <div
                  key={idx}
                  data-pile-role={isTake ? 'take' : isOpponent ? 'opp' : 'idle'}
                  className="flex flex-col items-center justify-end"
                  style={{ opacity: isBefore ? 0.35 : 1 }}
                >
                  <span
                    className="mb-1 h-4 font-mono text-[10px] font-medium"
                    style={{ color: tagColor }}
                  >
                    {tag}
                  </span>
                  <div
                    className="flex w-full items-center justify-center rounded-t-[4px] border font-mono text-sm font-bold tabular-nums transition-colors"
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
                    className="w-full border-x border-b py-1 text-center font-mono text-[10px] tabular-nums"
                    style={{
                      borderColor: 'var(--hairline)',
                      background: 'var(--canvas)',
                      color: 'var(--muted)',
                    }}
                  >
                    <div>i={idx}</div>
                    <div style={{ color: 'var(--ghost)' }}>
                      suf={vis.suffix[idx]}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Panel 2: Live 2D dp[i][M] State Table */}
        <div className="space-y-2.5 border-t pt-5" style={{ borderColor: 'var(--hairline)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono font-semibold" style={{ color: 'var(--ink)' }}>
              2. 二维状态表 dp[i][M]（行 i 倒序 n-1 → 0）
            </span>
            <span style={{ color: 'var(--muted)' }}>
              天蓝 = 当前填写 · 粉色 = 引用的对手子状态 · 翠绿 = 答案 dp[0][1]
            </span>
          </div>

          <div className="overflow-x-auto border" style={{ borderColor: 'var(--hairline)' }}>
            <table
              ref={dpTableRef}
              className="w-full border-collapse font-mono text-xs tabular-nums"
              data-dp-table="true"
            >
              <thead>
                <tr style={{ background: 'var(--canvas-soft)', color: 'var(--muted)' }}>
                  <th
                    className="border-b border-r px-3 py-2 text-left font-semibold"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    i \ M
                  </th>
                  <th
                    className="border-b border-r px-2.5 py-2 text-center font-semibold"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    suffix[i]
                  </th>
                  {Array.from({ length: n }, (_, idx) => idx + 1).map((mCol) => (
                    <th
                      key={mCol}
                      className="border-b border-r last:border-r-0 px-3 py-2 text-center font-semibold"
                      style={{
                        borderColor: 'var(--hairline)',
                        color: vis.activeM === mCol ? 'var(--sky-ink)' : 'var(--muted)',
                      }}
                    >
                      M={mCol}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {vis.dp.map((row, rIdx) => (
                  <tr key={rIdx}>
                    <td
                      className="border-b border-r px-3 py-2 font-semibold"
                      style={{
                        borderColor: 'var(--hairline)',
                        background:
                          vis.activeI === rIdx ? 'var(--sky-surface)' : 'var(--canvas-soft)',
                        color: vis.activeI === rIdx ? 'var(--sky-ink)' : 'var(--ink)',
                      }}
                    >
                      i={rIdx} ({vis.piles[rIdx]})
                    </td>
                    <td
                      className="border-b border-r px-2.5 py-2 text-center"
                      style={{
                        borderColor: 'var(--hairline)',
                        color: 'var(--muted)',
                      }}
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
                          className="border-b border-r last:border-r-0 px-3 py-2 text-center font-semibold transition-colors"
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
        </div>
      </div>

      {/* Synced JetBrains One Dark Pro Full-Lifecycle Debugger */}
      <JetBrainsDebugger
        files={files}
        steps={debugSteps}
        stepIndex={safeIdx}
        onStepChange={setStepIndex}
        title="1140 · stoneGameII(piles)"
      />
    </div>
  );
}
