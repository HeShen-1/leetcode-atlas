import * as React from 'react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { RotateCcw } from 'lucide-react';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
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
  const [grid, setGrid] = React.useState<number[][]>(() =>
    PRESETS_1254[0].grid.map((row) => [...row])
  );
  const [stepIndex, setStepIndex] = React.useState(0);

  const trace = React.useMemo(() => generateTrace1254(grid), [grid]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const current = trace[safeIdx];
  const vis = current.visual;

  const gridRef = React.useRef<HTMLDivElement | null>(null);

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
      { scale: 0.86 },
      { scale: 1, duration: 0.32, stagger: 0.03, ease: 'back.out(2)', overwrite: 'auto' }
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

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,13fr)] gap-6 items-stretch"
      data-workbench="1254"
      data-split-stage="true"
    >
      {/* Left: Interactive 2D Grid + Controls + Narration */}
      <div className="flex flex-col gap-4 min-w-0">
        {/* Preset Selector & Edit Hint */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-2.5"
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
                  className="type-meta rounded-full border px-3 py-0.5 cursor-pointer transition-colors"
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
              className="type-meta inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 cursor-pointer"
              style={{
                borderColor: 'var(--hairline)',
                background: 'var(--canvas)',
                color: 'var(--muted)',
              }}
              title="重置当前网格"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重置</span>
            </button>
          </div>

          <span className="type-meta" style={{ color: 'var(--muted)' }}>
            点击格子切换陆地 / 水域
          </span>
        </div>

        {/* Interactive 2D Grid Stage */}
        <div
          className="drafting-grid flex flex-1 flex-col justify-between rounded-lg border p-5 space-y-5"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas)' }}
        >
          {/* Legend + Live Island Counter */}
          <div className="flex flex-wrap items-center justify-between gap-3 type-meta">
            <div className="flex flex-wrap items-center gap-3.5">
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pink-ink)' }}>
                <span
                  className="h-2.5 w-2.5 rounded-[3px] border border-dashed"
                  style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
                />
                触边排除
              </span>
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--sky-ink)' }}>
                <span
                  className="h-2.5 w-2.5 rounded-[3px] border"
                  style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
                />
                波前扩散
              </span>
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--emerald-ink)' }}>
                <span
                  className="h-2.5 w-2.5 rounded-[3px] border"
                  style={{ background: 'var(--emerald-surface)', borderColor: 'var(--emerald-border)' }}
                />
                封闭岛
              </span>
            </div>

            <span className="font-mono tabular-nums" style={{ color: 'var(--muted)' }}>
              封闭岛 ={' '}
              <strong
                style={{ color: 'var(--emerald-ink)' }}
                data-counter="closed-islands"
              >
                {vis.ans}
              </strong>
            </span>
          </div>

          {/* 2D Grid Cells */}
          <div className="overflow-x-auto py-1">
            <div
              ref={gridRef}
              className="mx-auto grid gap-1.5 w-fit"
              style={{
                gridTemplateColumns: `repeat(${vis.n}, minmax(38px, 46px))`,
              }}
            >
              {vis.states.map((row, r) =>
                row.map((st, c) => {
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
                      title={`(${r}, ${c}) 点击切换`}
                      className="relative flex h-11 items-center justify-center rounded-[5px] border font-mono text-[13px] font-semibold cursor-pointer transition-colors"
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

          {/* Single Crisp Narration Line */}
          <div className="border-t pt-4" style={{ borderColor: 'var(--hairline)' }}>
            <p
              className="type-body !text-[14.5px] leading-relaxed"
              data-step-narration="true"
            >
              <MathText text={current.debug.caption} />
            </p>
          </div>
        </div>
      </div>

      {/* Right: JetBrains New UI + One Dark Pro Full-Lifecycle Debugger */}
      <div className="min-w-0">
        <JetBrainsDebugger
          files={files}
          steps={debugSteps}
          stepIndex={safeIdx}
          onStepChange={setStepIndex}
        />
      </div>
    </div>
  );
}
