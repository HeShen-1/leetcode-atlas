import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import gsap from 'gsap';

export interface MonotonicStackStageProps {
  id: string;
  nums: number[];
  pass: 'init' | 'max' | 'min' | 'return';
  scanIndex: number;
  stack: number[];
  poppedIdx: number | null;
  leftBound: number | null;
  rightBound: number | null;
  spanCount: number | null;
  delta: number | null;
}

export default function MonotonicStackStage({
  id,
  nums,
  pass,
  scanIndex,
  stack,
  poppedIdx,
  leftBound,
  rightBound,
  spanCount,
  delta,
}: MonotonicStackStageProps) {
  const n = nums.length;
  const tileW = n <= 5 ? 82 : n <= 6 ? 72 : 62;
  const gap = n <= 5 ? 12 : 8;
  const totalW = n * tileW + Math.max(0, n - 1) * gap;

  const hasSpan = poppedIdx !== null && leftBound !== null && rightBound !== null;
  const spanStart = hasSpan ? leftBound + 1 : 0;
  const spanEnd = hasSpan ? rightBound - 1 : -1;

  const spanFrameRef = React.useRef<HTMLDivElement | null>(null);
  const frameLeft = hasSpan ? spanStart * (tileW + gap) - 6 : 0;
  const frameWidth =
    hasSpan && spanEnd >= spanStart
      ? (spanEnd - spanStart + 1) * tileW + (spanEnd - spanStart) * gap + 12
      : 0;

  React.useEffect(() => {
    if (!spanFrameRef.current || !hasSpan) return;
    gsap.fromTo(
      spanFrameRef.current,
      { opacity: 0.35, x: frameLeft, width: frameWidth },
      { opacity: 1, x: frameLeft, width: frameWidth, duration: 0.3, ease: 'power3.out', overwrite: 'auto' }
    );
  }, [hasSpan, frameLeft, frameWidth, poppedIdx]);

  const stackSet = React.useMemo(() => new Set(stack), [stack]);
  const stackTopToBottom = React.useMemo(() => [...stack].reverse(), [stack]);

  return (
    <div className="flex-1 flex flex-col justify-center gap-5">
      {/* Top Array Strip with Influence Span Frame */}
      <div className="overflow-x-auto py-2">
        <div className="mx-auto relative" style={{ width: `${totalW}px` }}>
          <div className="relative pt-2 pb-2">
            {hasSpan && frameWidth > 0 && (
              <div
                ref={spanFrameRef}
                className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-2xl border-2"
                style={{
                  transform: `translateX(${frameLeft}px)`,
                  width: `${frameWidth}px`,
                  borderColor: 'var(--sky-border)',
                  background: 'color-mix(in srgb, var(--sky-surface) 42%, transparent)',
                }}
                data-influence-span="true"
              />
            )}

            <div className="relative z-10 flex items-start" style={{ gap: `${gap}px` }}>
              {nums.map((val, idx) => {
                const isPopped = poppedIdx === idx;
                const isBlocker =
                  hasSpan && (idx === leftBound || idx === rightBound);
                const inInfluence =
                  hasSpan && idx > (leftBound ?? -1) && idx < (rightBound ?? n) && !isPopped;
                const inStack = stackSet.has(idx);
                const isCurrentScan = idx === scanIndex && !hasSpan;

                let borderColor = 'var(--hairline)';
                let bg = 'var(--surface)';
                let borderStyle: React.CSSProperties['borderStyle'] = 'solid';
                let subColor = 'var(--ghost)';
                let subText = `[${idx}]`;

                if (isPopped) {
                  borderColor = 'var(--emerald-border)';
                  bg = 'var(--emerald-surface)';
                  subColor = 'var(--emerald-ink)';
                  subText = `k=${idx}`;
                } else if (isBlocker) {
                  borderColor = 'var(--pink-border)';
                  bg = 'var(--pink-surface)';
                  borderStyle = 'dashed';
                  subColor = 'var(--pink-ink)';
                  subText = idx === leftBound ? 'L阻挡' : 'R阻挡';
                } else if (inInfluence) {
                  borderColor = 'var(--sky-border)';
                  bg = 'var(--sky-surface)';
                  subColor = 'var(--sky-ink)';
                  subText = '管辖内';
                } else if (isCurrentScan) {
                  borderColor = 'var(--sky-border)';
                  bg = 'var(--sky-surface)';
                  subColor = 'var(--sky-ink)';
                  subText = `i=${idx}`;
                } else if (inStack) {
                  borderColor = 'var(--hairline-strong)';
                  bg = 'var(--canvas-soft)';
                  subColor = 'var(--muted)';
                  subText = '栈中';
                }

                return (
                  <div
                    key={idx}
                    className="flex flex-col items-center"
                    style={{ width: `${tileW}px` }}
                  >
                    <motion.div
                      animate={{
                        y: isPopped ? -5 : inInfluence || isCurrentScan ? -2 : 0,
                        scale: isPopped ? 1.03 : 1,
                      }}
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                      className="flex h-[78px] w-full flex-col items-center justify-center rounded-xl border-2 transition-colors"
                      style={{ borderColor, borderStyle, background: bg }}
                    >
                      <span
                        className="font-mono text-[20px] font-bold tabular-nums leading-none"
                        style={{ color: 'var(--ink)' }}
                      >
                        {val}
                      </span>
                      <span
                        className="mt-2 font-mono text-[11.5px] font-medium tabular-nums leading-none"
                        style={{ color: subColor }}
                      >
                        {subText}
                      </span>
                    </motion.div>

                    <div className="mt-2 h-5 flex items-center justify-center">
                      {idx === scanIndex && (
                        <motion.span
                          layoutId={`ms-scan-${id}`}
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className="rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold leading-none"
                          style={{
                            background: hasSpan ? 'var(--pink-border)' : 'var(--sky-border)',
                            color: '#ffffff',
                          }}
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
        </div>
      </div>

      {/* Bottom Dual Panel: Monotonic Stack Column + Live Contribution Settlement Card */}
      <div className="grid grid-cols-1 sm:grid-cols-[175px_minmax(0,1fr)] gap-4 items-stretch">
        {/* Monotonic Stack Column */}
        <div
          className="rounded-xl border p-3 flex flex-col justify-between min-h-[136px]"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        >
          <div className="flex items-center justify-between text-[12px] font-mono mb-2" style={{ color: 'var(--muted)' }}>
            <span>{pass === 'min' ? '递增栈' : '递减栈'} (顶→底)</span>
            <span>size={stack.length}</span>
          </div>

          <div className="flex flex-col gap-1.5 flex-1 justify-end">
            <AnimatePresence initial={false}>
              {stackTopToBottom.length === 0 ? (
                <motion.div
                  key="empty-stack"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-lg border border-dashed py-3 text-center font-mono text-[12px]"
                  style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ghost)' }}
                >
                  空栈
                </motion.div>
              ) : (
                stackTopToBottom.map((idx, pos) => {
                  const isTop = pos === 0;
                  return (
                    <motion.div
                      key={`st-${idx}`}
                      layout
                      initial={{ opacity: 0, y: -10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 14, scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                      className="flex items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-[12.5px] tabular-nums"
                      style={{
                        borderColor: isTop ? 'var(--sky-border)' : 'var(--hairline-strong)',
                        background: isTop ? 'var(--sky-surface)' : 'var(--surface)',
                        color: isTop ? 'var(--sky-ink)' : 'var(--body)',
                      }}
                    >
                      <span className="font-semibold">
                        [{idx}] = {nums[idx]}
                      </span>
                      <span className="text-[11px]">{isTop ? '栈顶' : ''}</span>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Settlement Formula Readout */}
        <div
          className="rounded-xl border p-4 flex flex-col justify-center gap-2.5 text-[13px]"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}
        >
          {hasSpan && poppedIdx !== null && leftBound !== null && rightBound !== null && spanCount !== null && delta !== null ? (
            <>
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--muted)' }}>弹出结算基准</span>
                <span
                  className="font-mono font-semibold tabular-nums"
                  style={{ color: 'var(--emerald-ink)' }}
                >
                  nums[{poppedIdx}] = {nums[poppedIdx]}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--muted)' }}>开区间管辖范围 (L, R)</span>
                <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--sky-ink)' }}>
                  ({leftBound}, {rightBound}) → 含 {spanCount} 段子数组
                </span>
              </div>
              <div className="flex items-center justify-between border-t pt-2" style={{ borderColor: 'var(--hairline)' }}>
                <span style={{ color: 'var(--muted)' }}>本次贡献</span>
                <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--ink)' }}>
                  {nums[poppedIdx]} × ({poppedIdx - leftBound}) × ({rightBound - poppedIdx}) ={' '}
                  <span style={{ color: 'var(--emerald-ink)' }}>{delta >= 0 ? `+${delta}` : delta}</span>
                </span>
              </div>
            </>
          ) : (
            <div className="text-center font-mono text-[13px]" style={{ color: 'var(--muted)' }}>
              {pass === 'return'
                ? '两遍单调栈全部结算完成'
                : '当前元素入栈，等待右侧更强极值触发弹出结算'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
