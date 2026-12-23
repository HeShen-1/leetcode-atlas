import * as React from 'react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { RotateCcw } from 'lucide-react';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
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
  const [grid, setGrid] = React.useState<number[][]>(() =>
    PRESETS_1254[0].grid.map((row) => [...row])
  );
  const [stepIndex, setStepIndex] = React.useState(0);

  const trace = React.useMemo(() => generateTrace1254(grid), [grid]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const vis = trace[safeIdx].visual;

  const gridRef = React.useRef<HTMLDivElement | null>(null);

  // GSAP wavefront pulse on newly flooded cells
  React.useEffect(() => {
    if (!gridRef.current || vis.pulseCells.length === 0) return;
    const targets = vis.pulseCells
      .map(([r, c]) =>
        gridRef.current?.querySelector(`[data-cell="${r}-${c}"]`)
      )
      .filter((el): el is Element => Boolean(el));
    if (targets.length === 0) return;
    gsap.fromTo(
      targets,
      { scale: 0.84 },
      { scale: 1, duration: 0.34, stagger: 0.03, ease: 'back.out(2.2)' }
    );
  }, [safeIdx, vis.pulseCells]);

  const selectPreset = (id: string) => {
    const found = PRESETS_1254.find((p) => p.id === id) ?? PRESETS_1254[0];
    setPresetId(found.id);
    setGrid(found.grid.map((row) => [...row]));
    setStepIndex(0);
  };

  const toggleCell = (r: number, c: number) => {
    setGrid((prev) =>
      prev.map((row, ri) =>
        row.map((val, ci) => (ri === r && ci === c ? (val === 0 ? 1 : 0) : val))
      )
    );
    setStepIndex(0);
  };

  const finalAnswer = trace[trace.length - 1]?.visual.ans ?? 0;

  return (
    <div className="space-y-4" data-workbench="1254">
      {/* Presets & Interactive Edit Controls */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border px-4 py-3"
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
                className="rounded-full border px-3 py-1 text-xs cursor-pointer transition-colors"
                style={{
                  borderColor: active ? 'var(--ink)' : 'var(--hairline)',
                  background: active ? 'var(--ink)' : 'var(--canvas)',
                  color: active ? 'var(--ink-inverse)' : 'var(--body)',
                }}
              >
                {p.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => selectPreset(presetId)}
            className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs cursor-pointer"
            style={{
              borderColor: 'var(--hairline)',
              background: 'var(--canvas)',
              color: 'var(--muted)',
            }}
            title="重置当前预设网格"
          >
            <RotateCcw className="h-3 w-3" />
            <span>重置</span>
          </button>
        </div>

        <span className="text-xs" style={{ color: 'var(--muted)' }}>
          点击任意格子切换 <strong style={{ color: 'var(--ink)' }}>0 陆地</strong> /{' '}
          <strong style={{ color: 'var(--ink)' }}>1 水域</strong>（实时重算封闭岛 = {finalAnswer}）
        </span>
      </div>

      {/* 2D Wavefront Grid Drafting Stage */}
      <div
        className="drafting-grid border p-5 sm:p-6 space-y-5"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas)' }}
      >
        {/* Phase Legend & Live Counters */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3.5 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[3px] border"
                style={{ background: 'var(--canvas)', borderColor: 'var(--hairline-strong)' }}
              />
              <span style={{ color: 'var(--body)' }}>0 待判陆地</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[3px] border border-dashed"
                style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
              />
              <span style={{ color: 'var(--pink-ink)' }}>触边陆地 · 排除</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[3px] border"
                style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
              />
              <span style={{ color: 'var(--sky-ink)' }}>波前扩散中</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[3px] border"
                style={{ background: 'var(--emerald-surface)', borderColor: 'var(--emerald-border)' }}
              />
              <span style={{ color: 'var(--emerald-ink)' }}>已确认封闭岛</span>
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span
              className="border px-2.5 py-1"
              style={{ borderColor: 'var(--hairline)', background: 'var(--canvas)' }}
            >
              <span style={{ color: 'var(--muted)' }}>触边排除 </span>
              <strong style={{ color: 'var(--pink-ink)' }}>{vis.excludedCount}</strong>
            </span>
            <span
              className="border px-2.5 py-1"
              style={{
                borderColor: vis.phase === 3 ? 'var(--emerald-border)' : 'var(--hairline)',
                background: vis.phase === 3 ? 'var(--emerald-surface)' : 'var(--canvas)',
              }}
            >
              <span style={{ color: 'var(--muted)' }}>封闭岛 ans = </span>
              <strong
                style={{ color: 'var(--emerald-ink)' }}
                data-counter="closed-islands"
              >
                {vis.ans}
              </strong>
            </span>
          </div>
        </div>

        {/* Interactive 2D Grid */}
        <div className="overflow-x-auto py-1">
          <div
            ref={gridRef}
            className="mx-auto grid gap-1.5 w-fit"
            style={{
              gridTemplateColumns: `repeat(${vis.n}, minmax(40px, 48px))`,
            }}
          >
            {vis.states.map((row, r) =>
              row.map((st, c) => {
                const isBorder =
                  r === 0 || r === vis.m - 1 || c === 0 || c === vis.n - 1;
                const isCursor =
                  vis.cursor !== null && vis.cursor[0] === r && vis.cursor[1] === c;
                const islandId = vis.islandIds[r][c];
                const rawVal = grid[r]?.[c] ?? 1;

                let bg = 'var(--canvas-soft)';
                let borderColor = 'var(--hairline)';
                let borderStyle: React.CSSProperties['borderStyle'] = 'solid';
                let textColor = 'var(--ghost)';
                let label = '1';

                if (st === 'land') {
                  bg = 'var(--canvas)';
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
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    data-cell={`${r}-${c}`}
                    data-raw={rawVal}
                    onClick={() => toggleCell(r, c)}
                    title={`(${r}, ${c}) 当前输入值 ${rawVal === 0 ? '0 (陆地)' : '1 (水域)'}，点击切换`}
                    className="relative flex h-11 sm:h-12 flex-col items-center justify-center rounded-[5px] border font-mono text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      background: bg,
                      borderColor,
                      borderStyle,
                      color: textColor,
                    }}
                  >
                    <span>{label}</span>
                    <span
                      className="text-[9px] font-normal tabular-nums leading-none mt-0.5"
                      style={{ color: isBorder ? 'var(--muted)' : 'var(--ghost)', opacity: 0.7 }}
                    >
                      {r},{c}
                    </span>

                    {/* Smooth Sliding Cursor Ring */}
                    {isCursor && (
                      <motion.span
                        layoutId="grid-cursor-1254"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        className="pointer-events-none absolute -inset-[2px] rounded-[6px] border-2"
                        style={{
                          borderColor:
                            vis.phase === 1 ? 'var(--pink-border)' : 'var(--sky-border)',
                        }}
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Live BFS Wavefront Queue Watch */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t pt-3.5 text-xs font-mono"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span style={{ color: 'var(--muted)' }}>wavefront queue:</span>
            {vis.queue.length === 0 ? (
              <span style={{ color: 'var(--ghost)' }}>[ ] (空闲)</span>
            ) : (
              vis.queue.slice(0, 8).map(([qr, qc], idx) => (
                <span
                  key={`${qr}-${qc}-${idx}`}
                  className="rounded border px-1.5 py-0.5 text-[11px] tabular-nums"
                  style={{
                    borderColor:
                      vis.phase === 1 ? 'var(--pink-border)' : 'var(--sky-border)',
                    background:
                      vis.phase === 1 ? 'var(--pink-surface)' : 'var(--sky-surface)',
                    color: vis.phase === 1 ? 'var(--pink-ink)' : 'var(--sky-ink)',
                  }}
                >
                  ({qr},{qc})
                </span>
              ))
            )}
            {vis.queue.length > 8 && (
              <span style={{ color: 'var(--muted)' }}>+{vis.queue.length - 8}</span>
            )}
          </div>
          <span style={{ color: 'var(--ghost)' }}>
            {vis.cursor ? `cursor (${vis.cursor[0]}, ${vis.cursor[1]})` : 'scan idle'}
          </span>
        </div>
      </div>

      {/* Synced JetBrains One Dark Pro Full-Lifecycle Debugger */}
      <JetBrainsDebugger
        files={files}
        steps={debugSteps}
        stepIndex={safeIdx}
        onStepChange={setStepIndex}
        title="1254 · closedIsland(grid)"
      />
    </div>
  );
}
