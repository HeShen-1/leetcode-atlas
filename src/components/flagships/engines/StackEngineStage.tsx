import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';

export interface StackEngineStageProps {
  s: string;
  activeIdx: number;
  stack: number[];
  activeSpan: [number, number] | null;
  boundaryIdx: number;
  poppedIdx: number | null;
  isReturn: boolean;
}

export default function StackEngineStage({
  s,
  activeIdx,
  stack,
  activeSpan,
  boundaryIdx,
  poppedIdx,
  isReturn,
}: StackEngineStageProps) {
  const n = s.length;
  const tileW = n <= 6 ? 64 : n <= 8 ? 54 : 46;
  const gap = n <= 6 ? 10 : 6;
  const topVal = stack.length > 0 ? stack[stack.length - 1] : null;
  const stackTopToBottom = [...stack].reverse();

  return (
    <div className="flex flex-1 flex-col gap-5 justify-between">
      {/* Top Character Strip + Matched Span Highlight */}
      <div className="overflow-x-auto py-2">
        <div className="mx-auto flex items-start justify-center" style={{ gap: `${gap}px`, width: 'fit-content' }}>
          {s.split('').map((ch, idx) => {
            const inSpan =
              activeSpan !== null && idx >= activeSpan[0] && idx <= activeSpan[1];
            const isBoundary = idx === boundaryIdx;
            const isCurrent = idx === activeIdx && !isReturn;
            const inStack = stack.includes(idx) && idx !== boundaryIdx;
            const isFuture = activeIdx >= 0 && idx > activeIdx && !isReturn;

            let borderColor = 'var(--hairline)';
            let bg = 'var(--surface)';
            let borderStyle: React.CSSProperties['borderStyle'] = 'solid';
            let subColor = 'var(--ghost)';

            if (inSpan) {
              borderColor = isReturn ? 'var(--emerald-border)' : 'var(--sky-border)';
              bg = isReturn ? 'var(--emerald-surface)' : 'var(--sky-surface)';
              subColor = isReturn ? 'var(--emerald-ink)' : 'var(--sky-ink)';
            } else if (isBoundary) {
              borderColor = 'var(--pink-border)';
              bg = 'var(--pink-surface)';
              borderStyle = 'dashed';
              subColor = 'var(--pink-ink)';
            } else if (inStack) {
              borderColor = 'var(--sky-border)';
              bg = 'var(--canvas-soft)';
              subColor = 'var(--sky-ink)';
            }

            return (
              <div
                key={idx}
                className="flex flex-col items-center"
                style={{ width: `${tileW}px` }}
              >
                <motion.div
                  animate={{
                    y: inSpan ? -4 : isCurrent ? -3 : 0,
                    opacity: isFuture ? 0.42 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className="flex h-[72px] w-full flex-col items-center justify-center rounded-xl border-2 transition-colors"
                  style={{ borderColor, borderStyle, background: bg }}
                >
                  <span
                    className="font-mono text-[22px] font-bold leading-none"
                    style={{ color: 'var(--ink)' }}
                  >
                    {ch}
                  </span>
                  <span
                    className="mt-1.5 font-mono text-[12px] tabular-nums leading-none"
                    style={{ color: subColor }}
                  >
                    {isBoundary ? '断' : idx}
                  </span>
                </motion.div>

                <div className="mt-2 h-6 flex items-center justify-center">
                  {isCurrent && (
                    <motion.span
                      layoutId="stack-cursor-i"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold leading-none"
                      style={{ background: 'var(--sky-border)', color: '#ffffff' }}
                    >
                      i={idx}
                    </motion.span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Animated Index Stack Column + Span Formula Readout */}
      <div className="grid grid-cols-1 sm:grid-cols-[210px_minmax(0,1fr)] gap-4 items-stretch">
        <div
          className="rounded-xl border p-3.5 flex flex-col justify-between gap-2"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
          data-stack-column="true"
        >
          <div className="flex items-center justify-between text-[12.5px] font-mono" style={{ color: 'var(--muted)' }}>
            <span>下标栈 (顶→底)</span>
            <span className="tabular-nums">size={stack.length}</span>
          </div>

          <div className="flex flex-col gap-1.5 min-h-[126px] justify-end">
            <AnimatePresence initial={false}>
              {stackTopToBottom.map((val, pos) => {
                const isSentinel = pos === stackTopToBottom.length - 1;
                const isTop = pos === 0;
                return (
                  <motion.div
                    key={`frame-${val}`}
                    layout
                    initial={{ opacity: 0, y: -14, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 18, scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="flex items-center justify-between rounded-lg border px-3 py-1.5 font-mono text-[13px] tabular-nums"
                    style={{
                      borderColor: isSentinel
                        ? 'var(--pink-border)'
                        : isTop
                          ? 'var(--sky-border)'
                          : 'var(--hairline-strong)',
                      borderStyle: isSentinel ? 'dashed' : 'solid',
                      background: isSentinel
                        ? 'var(--pink-surface)'
                        : isTop
                          ? 'var(--sky-surface)'
                          : 'var(--surface)',
                      color: isSentinel
                        ? 'var(--pink-ink)'
                        : isTop
                          ? 'var(--sky-ink)'
                          : 'var(--ink)',
                      fontWeight: isTop || isSentinel ? 600 : 400,
                    }}
                  >
                    <span>idx = {val}</span>
                    <span className="text-[11.5px] font-sans">
                      {isSentinel ? '断层哨兵' : `s[${val}]='('`}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Current Span / Boundary Status Box */}
        <div
          className="rounded-xl border p-4 flex flex-col justify-center gap-2.5 text-[13.5px]"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}
        >
          <div className="flex items-center justify-between font-mono text-[13px]">
            <span style={{ color: 'var(--muted)' }}>栈底哨兵边界</span>
            <strong style={{ color: 'var(--pink-ink)' }}>{boundaryIdx}</strong>
          </div>
          <div className="flex items-center justify-between font-mono text-[13px]">
            <span style={{ color: 'var(--muted)' }}>当前栈顶 stackTop</span>
            <strong style={{ color: 'var(--sky-ink)' }}>{topVal ?? '空'}</strong>
          </div>
          <div className="flex items-center justify-between font-mono text-[13px]">
            <span style={{ color: 'var(--muted)' }}>有效区间</span>
            <strong style={{ color: isReturn ? 'var(--emerald-ink)' : 'var(--ink)' }}>
              {activeSpan
                ? `[${activeSpan[0]}, ${activeSpan[1]}] (长 ${activeSpan[1] - activeSpan[0] + 1})`
                : poppedIdx !== null
                  ? `弹出 ${poppedIdx}`
                  : '等待配对'}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
