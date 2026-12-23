import * as React from 'react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import JetBrainsDebugger from '../debugger/JetBrainsDebugger';
import type { HighlightedLanguageFile } from '../debugger/types';
import {
  generateTrace2262,
  sanitizeInput2262,
} from '../../lib/traces/trace2262';

interface Appeal2262WorkbenchProps {
  files: HighlightedLanguageFile[];
}

const PRESETS = ['abbca', 'ababa', 'code', 'aaa'];

export default function Appeal2262Workbench({ files }: Appeal2262WorkbenchProps) {
  const [rawInput, setRawInput] = React.useState('abbca');
  const [stepIndex, setStepIndex] = React.useState(0);

  const sanitized = React.useMemo(() => sanitizeInput2262(rawInput), [rawInput]);
  const trace = React.useMemo(() => generateTrace2262(sanitized), [sanitized]);
  const debugSteps = React.useMemo(() => trace.map((t) => t.debug), [trace]);

  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const vis = trace[safeIdx].visual;

  // Refs for GSAP choreography (SVG Bézier collision arc, gained tile stagger, rolling counters)
  const arcPathRef = React.useRef<SVGPathElement | null>(null);
  const tilesRowRef = React.useRef<HTMLDivElement | null>(null);
  const endingValRef = React.useRef<HTMLSpanElement | null>(null);
  const totalValRef = React.useRef<HTMLSpanElement | null>(null);
  const counterState = React.useRef({ ending: 0, total: 0 });

  // Reset step when input string changes
  const handleSelectInput = (val: string) => {
    setRawInput(val);
    setStepIndex(0);
  };

  // GSAP: Rolling numbers for ending & total
  React.useEffect(() => {
    const obj = counterState.current;
    gsap.to(obj, {
      ending: vis.ending,
      total: vis.total,
      duration: 0.32,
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
  }, [vis.ending, vis.total]);

  // GSAP: Dynamically draw Pink SVG Bézier collision arc p -> r
  React.useEffect(() => {
    const pathEl = arcPathRef.current;
    if (!pathEl || !vis.highlightArc || vis.p === null || vis.p < 0) return;
    const len = pathEl.getTotalLength();
    gsap.fromTo(
      pathEl,
      { strokeDasharray: len, strokeDashoffset: len, opacity: 0.35 },
      { strokeDashoffset: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }
    );
  }, [safeIdx, vis.highlightArc, vis.p, vis.r]);

  // GSAP: Stagger lift on gained range (p..r] tiles, reset others to y=0
  React.useEffect(() => {
    if (!tilesRowRef.current) return;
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
  }, [safeIdx, vis.highlightGain]);

  // SVG arc geometry over uniform slot coordinates
  const n = vis.s.length;
  const tileW = 64;
  const gap = 8;
  const totalW = n * tileW + Math.max(0, n - 1) * gap;
  const centerX = (idx: number) => idx * (tileW + gap) + tileW / 2;

  const showArc =
    vis.highlightArc && vis.p !== null && vis.p >= 0 && vis.r >= 0 && vis.r < n;
  const arcX1 = showArc && vis.p !== null ? centerX(vis.p) : 0;
  const arcX2 = showArc ? centerX(vis.r) : 0;
  const arcSpan = Math.abs(arcX2 - arcX1);
  const arcPeakY = Math.max(8, 42 - Math.min(30, arcSpan * 0.12));
  const arcPathD = showArc
    ? `M ${arcX1} 52 Q ${(arcX1 + arcX2) / 2} ${arcPeakY} ${arcX2} 52`
    : '';

  const seenChars = Object.keys(vis.lastMap).sort();

  return (
    <div className="space-y-4" data-workbench="2262">
      {/* Editable Input & Presets Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border px-4 py-3"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="input-2262"
            className="font-mono text-xs font-medium"
            style={{ color: 'var(--muted)' }}
          >
            s =
          </label>
          <input
            id="input-2262"
            type="text"
            value={rawInput}
            maxLength={9}
            onChange={(e) => handleSelectInput(e.target.value)}
            placeholder="输入小写字母 (≤9位)"
            className="w-36 rounded-md border px-2.5 py-1 font-mono text-sm outline-none focus:border-[var(--sky-border)]"
            style={{
              borderColor: 'var(--hairline-strong)',
              background: 'var(--canvas)',
              color: 'var(--ink)',
            }}
          />
          <span className="text-[11px]" style={{ color: 'var(--ghost)' }}>
            实时生效（仅 a-z，最多 9 位）
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => {
            const active = sanitized === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => handleSelectInput(preset)}
                className="rounded-full border px-2.5 py-0.5 font-mono text-xs cursor-pointer transition-colors"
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
      </div>

      {/* GSAP Choreographed Drafting Stage */}
      <div
        className="drafting-grid border p-5 sm:p-6 space-y-5"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas)' }}
      >
        {/* Top Counters & Formula Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm border border-dashed"
                style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
              />
              <span style={{ color: 'var(--pink-ink)' }}>[0..p] 已含 s[r] (+0 冲突区)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm border"
                style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
              />
              <span style={{ color: 'var(--sky-ink)' }}>(p..r] 新获引力 (+1 增益区)</span>
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono tabular-nums">
            <div
              className="border px-3 py-1.5 text-xs"
              style={{ borderColor: 'var(--hairline)', background: 'var(--canvas)' }}
            >
              <span style={{ color: 'var(--muted)' }}>ending = </span>
              <span
                ref={endingValRef}
                className="text-sm font-bold"
                style={{ color: 'var(--sky-ink)' }}
                data-counter="ending"
              >
                {vis.ending}
              </span>
            </div>
            <div
              className="border px-3 py-1.5 text-xs"
              style={{
                borderColor: vis.isReturn ? 'var(--emerald-border)' : 'var(--hairline)',
                background: vis.isReturn ? 'var(--emerald-surface)' : 'var(--canvas)',
              }}
            >
              <span style={{ color: 'var(--muted)' }}>total = </span>
              <span
                ref={totalValRef}
                className="text-sm font-bold"
                style={{ color: vis.isReturn ? 'var(--emerald-ink)' : 'var(--ink)' }}
                data-counter="total"
              >
                {vis.total}
              </span>
            </div>
          </div>
        </div>

        {/* Character Strip + Dynamic Pink SVG Collision Arc */}
        <div className="overflow-x-auto pb-2">
          <div className="mx-auto" style={{ width: `${totalW}px` }}>
            {/* SVG Collision Arc Layer */}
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
                    y={Math.max(12, arcPeakY - 4)}
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                    fill="var(--pink-ink)"
                    fontWeight="600"
                  >
                    碰撞 p={vis.p} → r={vis.r}
                  </text>
                </>
              )}
            </svg>

            {/* Character Tiles Row */}
            <div ref={tilesRowRef} className="flex items-start" style={{ gap: `${gap}px` }}>
              {vis.s.split('').map((char, idx) => {
                const isActiveR = idx === vis.r;
                const isPrevP = vis.p !== null && vis.p >= 0 && idx === vis.p && vis.r >= 0 && vis.r < n;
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
                        className="font-mono text-lg font-bold leading-none"
                        style={{ color: 'var(--ink)' }}
                      >
                        {char}
                      </span>
                      <span
                        className="mt-1.5 font-mono text-[10px] tabular-nums"
                        style={{ color: zoneTag ? zoneColor : 'var(--ghost)' }}
                      >
                        {zoneTag ? `l=${idx} ${zoneTag}` : `[${idx}]`}
                      </span>
                    </div>

                    {/* Pointer Label Row */}
                    <div className="mt-2 h-5 flex items-center justify-center">
                      {isActiveR && (
                        <motion.span
                          layoutId="appeal-r-cursor"
                          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                          className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold"
                          style={{ background: 'var(--sky-border)', color: '#ffffff' }}
                        >
                          r={idx}
                        </motion.span>
                      )}
                      {!isActiveR && isPrevP && (
                        <span
                          className="rounded-full border border-dashed px-1.5 py-0.5 font-mono text-[10px] font-semibold"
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

        {/* Live last[ch] Table Chips */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-3.5 text-xs"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] mr-1" style={{ color: 'var(--muted)' }}>
              last[ch]:
            </span>
            {seenChars.length === 0 ? (
              <span className="font-mono text-[11px]" style={{ color: 'var(--ghost)' }}>
                全部字符均为初始哨兵 -1
              </span>
            ) : (
              seenChars.map((ch) => {
                const isUpdated = vis.updatedChar === ch;
                const isCurrentRead = !isUpdated && vis.ch === ch;
                return (
                  <span
                    key={ch}
                    className="inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] tabular-nums transition-colors"
                    style={{
                      borderColor: isUpdated
                        ? 'var(--sky-border)'
                        : isCurrentRead
                          ? 'var(--pink-border)'
                          : 'var(--hairline)',
                      background: isUpdated
                        ? 'var(--sky-surface)'
                        : isCurrentRead
                          ? 'var(--pink-surface)'
                          : 'var(--canvas-soft)',
                      color: 'var(--ink)',
                    }}
                  >
                    <span style={{ color: 'var(--muted)' }}>'{ch}'</span>
                    <span>→</span>
                    <span className="font-semibold">{vis.lastMap[ch]}</span>
                  </span>
                );
              })
            )}
          </div>

          {vis.delta !== null && !vis.isReturn && (
            <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--sky-ink)' }}>
              本步增量 r - p = {vis.r} - ({vis.p}) = +{vis.delta}
            </span>
          )}
        </div>
      </div>

      {/* Synced JetBrains One Dark Pro Full-Lifecycle Debugger */}
      <JetBrainsDebugger
        files={files}
        steps={debugSteps}
        stepIndex={safeIdx}
        onStepChange={setStepIndex}
        title="2262 · appealSum(s)"
      />
    </div>
  );
}
