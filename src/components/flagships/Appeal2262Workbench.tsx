import * as React from 'react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
import { Math as KatexMath, MathText } from '../ui/Math';
import type { HighlightedLanguageFile } from '../debugger/types';
import { generateTrace2262 } from '../../lib/traces/trace2262';

interface Appeal2262WorkbenchProps {
  files: HighlightedLanguageFile[];
}

const PRESETS = ['abbca', 'ababa', 'code', 'aaa'];

export default function Appeal2262Workbench({ files }: Appeal2262WorkbenchProps) {
  const [rawInput, setRawInput] = React.useState('abbca');
  const [stepIndex, setStepIndex] = React.useState(0);

  const trace = React.useMemo(() => generateTrace2262(rawInput), [rawInput]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);

  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const current = trace[safeIdx];
  const vis = current?.visual;

  const arcPathRef = React.useRef<SVGPathElement | null>(null);
  const tilesRowRef = React.useRef<HTMLDivElement | null>(null);
  const endingValRef = React.useRef<HTMLSpanElement | null>(null);
  const totalValRef = React.useRef<HTMLSpanElement | null>(null);
  const counterState = React.useRef({ ending: 0, total: 0 });

  const handleSelectInput = (val: string) => {
    setRawInput(val);
    setStepIndex(0);
  };

  React.useEffect(() => {
    if (!vis) return;
    const obj = counterState.current;
    gsap.to(obj, {
      ending: vis.ending,
      total: vis.total,
      duration: 0.3,
      ease: 'power2.out',
      onUpdate: () => {
        if (endingValRef.current) {
          endingValRef.current.textContent = String(Math.round(obj.ending));
        }
        if (totalValRef.current) {
          totalValRef.current.textContent = String(Math.round(obj.total));
        }
      },
    });
  }, [vis?.ending, vis?.total]);

  React.useEffect(() => {
    const pathEl = arcPathRef.current;
    if (!pathEl || !vis?.highlightArc || vis.p === null || vis.p < 0) return;
    const len = pathEl.getTotalLength();
    gsap.fromTo(
      pathEl,
      { strokeDasharray: len, strokeDashoffset: len, opacity: 0.35 },
      { strokeDashoffset: 0, opacity: 1, duration: 0.42, ease: 'power2.out' }
    );
  }, [safeIdx, vis?.highlightArc, vis?.p, vis?.r]);

  React.useEffect(() => {
    if (!tilesRowRef.current || !vis) return;
    const allTiles = tilesRowRef.current.querySelectorAll('[data-zone]');
    if (!vis.highlightGain) {
      gsap.to(allTiles, { y: 0, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
      return;
    }
    const gainedEls = tilesRowRef.current.querySelectorAll('[data-zone="gained"]');
    const otherEls = tilesRowRef.current.querySelectorAll('[data-zone]:not([data-zone="gained"])');
    if (otherEls.length > 0) {
      gsap.to(otherEls, { y: 0, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
    }
    if (gainedEls.length > 0) {
      gsap.fromTo(
        gainedEls,
        { y: 3 },
        { y: -4, duration: 0.28, stagger: 0.035, ease: 'back.out(2)', overwrite: 'auto' }
      );
    }
  }, [safeIdx, vis?.highlightGain]);

  const n = rawInput.length;
  const tileW = n <= 6 ? 62 : 52;
  const gap = 8;
  const totalW = n * tileW + Math.max(0, n - 1) * gap;
  const centerX = (idx: number) => idx * (tileW + gap) + tileW / 2;

  const showArc =
    vis?.highlightArc && vis.p !== null && vis.p >= 0 && vis.r >= 0 && vis.r < n;
  const arcX1 = showArc && vis.p !== null ? centerX(vis.p) : 0;
  const arcX2 = showArc ? centerX(vis.r) : 0;
  const arcSpan = Math.abs(arcX2 - arcX1);
  const arcPeakY = Math.max(10, 42 - Math.min(28, arcSpan * 0.12));
  const arcPathD = showArc
    ? `M ${arcX1} 52 Q ${(arcX1 + arcX2) / 2} ${arcPeakY} ${arcX2} 52`
    : '';

  const seenChars = Object.keys(vis?.lastMap ?? {}).sort();

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,13fr)] gap-6 items-stretch"
      data-workbench="2262"
      data-split-stage="true"
    >
      {/* Left: Input Controls + Animation Stage + 1-Line Step Narration */}
      <div className="flex flex-col gap-4 min-w-0">
        {/* Compact Editable Input & Presets */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-2.5"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        >
          <div className="flex items-center gap-2">
            <label
              htmlFor="input-2262"
              className="type-meta font-mono"
              style={{ color: 'var(--muted)' }}
            >
              s =
            </label>
            <textarea
              id="input-2262"
              rows={1}
              wrap="off"
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              aria-invalid={!vis}
              aria-describedby="input-hint-2262"
              value={rawInput}
              onChange={(e) => handleSelectInput(e.target.value)}
              placeholder="输入小写字母"
              className="w-32 resize-none rounded-md border px-2.5 py-1 font-mono text-[13.5px] outline-none focus:border-[var(--sky-border)]"
              style={{
                borderColor: 'var(--hairline-strong)',
                background: 'var(--canvas)',
                color: 'var(--ink)',
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS.map((preset) => {
              const active = rawInput === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleSelectInput(preset)}
                  className="type-meta rounded-full border px-2.5 py-0.5 font-mono cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? 'var(--ink)' : 'var(--hairline)',
                    background: active ? 'var(--ink)' : 'var(--canvas)',
                    color: active ? 'var(--ink-inverse)' : 'var(--body)',
                  }}
                >
                  "{preset}"
                </button>
              );
            })}
          </div>
          <p
            id="input-hint-2262"
            role={vis ? undefined : 'alert'}
            className="w-full type-meta"
            style={{ color: vis ? 'var(--muted)' : 'var(--diff-hard-ink)' }}
          >
            {!vis && '输入无效，演示已停止。'}演示支持 1–9 个小写英文字母（a–z）。
          </p>
        </div>

        {/* Main Animation Canvas */}
        {vis && <div
          className="drafting-grid flex flex-1 flex-col justify-between rounded-lg border p-5 space-y-5"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas)' }}
        >
          {/* Legend + Rolling Counters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 type-meta">
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pink-ink)' }}>
                <span
                  className="h-2.5 w-2.5 rounded-sm border border-dashed"
                  style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
                />
                <KatexMath tex="[0, p]" /> 冲突 <KatexMath tex="+0" />
              </span>
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--sky-ink)' }}>
                <span
                  className="h-2.5 w-2.5 rounded-sm border"
                  style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
                />
                <KatexMath tex="(p, r]" /> 增益 <KatexMath tex="+1" />
              </span>
            </div>

            <div className="flex items-center gap-3 font-mono type-meta tabular-nums">
              <span style={{ color: 'var(--muted)' }}>
                ending ={' '}
                <strong
                  ref={endingValRef}
                  style={{ color: 'var(--sky-ink)' }}
                  data-counter="ending"
                >
                  {vis.ending}
                </strong>
              </span>
              <span style={{ color: 'var(--hairline-strong)' }}>·</span>
              <span style={{ color: 'var(--muted)' }}>
                total ={' '}
                <strong
                  ref={totalValRef}
                  style={{ color: vis.isReturn ? 'var(--emerald-ink)' : 'var(--ink)' }}
                  data-counter="total"
                >
                  {vis.total}
                </strong>
              </span>
            </div>
          </div>

          {/* Character Strip + Dynamic Pink SVG Collision Arc */}
          <div className="overflow-x-auto py-2">
            <div className="mx-auto" style={{ width: `${totalW}px` }}>
              <svg
                width={totalW}
                height={58}
                viewBox={`0 0 ${totalW} 58`}
                className="block overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="pink-arrow-2262"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--pink-border)" />
                  </marker>
                </defs>
                {showArc && (
                  <>
                    <path
                      ref={arcPathRef}
                      d={arcPathD}
                      fill="none"
                      stroke="var(--pink-border)"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                      markerEnd="url(#pink-arrow-2262)"
                      data-collision-arc="true"
                    />
                    <text
                      x={(arcX1 + arcX2) / 2}
                      y={Math.max(14, arcPeakY - 4)}
                      textAnchor="middle"
                      fontSize="12"
                      fontFamily="JetBrains Mono, monospace"
                      fill="var(--pink-ink)"
                      fontWeight="500"
                    >
                      p={vis.p} → r={vis.r}
                    </text>
                  </>
                )}
              </svg>

              <div ref={tilesRowRef} className="flex items-start" style={{ gap: `${gap}px` }}>
                {vis.s.split('').map((char, idx) => {
                  const isActiveR = idx === vis.r;
                  const isPrevP =
                    vis.p !== null && vis.p >= 0 && idx === vis.p && vis.r >= 0 && vis.r < n;
                  const inExcluded =
                    vis.r >= 0 && vis.r < n && vis.p !== null && vis.p >= 0 && idx <= vis.p;
                  const inGained =
                    vis.r >= 0 &&
                    vis.r < n &&
                    vis.p !== null &&
                    idx > vis.p &&
                    idx <= vis.r;
                  const isFuture = vis.r >= 0 && idx > vis.r;

                  let borderColor = 'var(--hairline)';
                  let bg = 'var(--canvas)';
                  let borderStyle: React.CSSProperties['borderStyle'] = 'solid';
                  let zoneTag: string | null = null;
                  let zoneColor = 'var(--ghost)';

                  if (inExcluded) {
                    borderColor = 'var(--pink-border)';
                    bg = 'var(--pink-surface)';
                    borderStyle = 'dashed';
                    zoneTag = '+0';
                    zoneColor = 'var(--pink-ink)';
                  } else if (inGained) {
                    borderColor = 'var(--sky-border)';
                    bg = 'var(--sky-surface)';
                    zoneTag = '+1';
                    zoneColor = 'var(--sky-ink)';
                  } else if (vis.isReturn) {
                    borderColor = 'var(--emerald-border)';
                    bg = 'var(--emerald-surface)';
                  }

                  return (
                    <div
                      key={idx}
                      className="relative flex flex-col items-center"
                      style={{ width: `${tileW}px` }}
                    >
                      <div
                        data-zone={inGained ? 'gained' : inExcluded ? 'excluded' : 'idle'}
                        className="flex h-16 w-full flex-col items-center justify-center rounded-md border transition-colors"
                        style={{
                          borderColor,
                          borderStyle,
                          background: bg,
                          opacity: isFuture ? 0.45 : 1,
                        }}
                      >
                        <span
                          className="font-mono text-lg font-semibold leading-none"
                          style={{ color: 'var(--ink)' }}
                        >
                          {char}
                        </span>
                        <span
                          className="mt-1.5 font-mono text-[12px] tabular-nums leading-none"
                          style={{ color: zoneTag ? zoneColor : 'var(--ghost)' }}
                        >
                          {zoneTag ?? idx}
                        </span>
                      </div>

                      <div className="mt-2 h-6 flex items-center justify-center">
                        {isActiveR && (
                          <motion.span
                            layoutId="appeal-r-cursor"
                            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                            className="rounded-full px-2 py-0.5 font-mono text-[12px] font-medium leading-none"
                            style={{ background: 'var(--sky-border)', color: '#ffffff' }}
                          >
                            r={idx}
                          </motion.span>
                        )}
                        {!isActiveR && isPrevP && (
                          <span
                            className="rounded-full border border-dashed px-1.5 py-0.5 font-mono text-[12px] font-medium leading-none"
                            style={{
                              borderColor: 'var(--pink-border)',
                              color: 'var(--pink-ink)',
                              background: 'var(--pink-surface)',
                            }}
                          >
                            p={idx}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live last[ch] + Single Narration Line */}
          <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--hairline)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2 type-meta font-mono">
              <div className="flex flex-wrap items-center gap-2">
                <span style={{ color: 'var(--muted)' }}>last:</span>
                {seenChars.length === 0 ? (
                  <span style={{ color: 'var(--ghost)' }}>全部为 -1</span>
                ) : (
                  seenChars.map((ch) => {
                    const isUpdated = vis.updatedChar === ch;
                    const isCurrentRead = !isUpdated && vis.ch === ch;
                    return (
                      <span
                        key={ch}
                        className="tabular-nums"
                        style={{
                          color: isUpdated
                            ? 'var(--sky-ink)'
                            : isCurrentRead
                              ? 'var(--pink-ink)'
                              : 'var(--body)',
                          fontWeight: isUpdated || isCurrentRead ? 600 : 400,
                        }}
                      >
                        '{ch}'→{vis.lastMap[ch]}
                      </span>
                    );
                  })
                )}
              </div>

              {vis.delta !== null && !vis.isReturn && (
                <span style={{ color: 'var(--sky-ink)' }}>
                  <KatexMath tex={`r - p = ${vis.r} - (${vis.p}) = +${vis.delta}`} />
                </span>
              )}
            </div>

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
