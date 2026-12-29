import * as React from 'react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { Math as KatexMath } from '../../ui/Math';

export interface BinarySearchStageProps {
  nums: number[];
  target: number;
  left: number;
  right: number;
  mid: number | null;
  comparison: 'lt' | 'gt' | 'eq' | null;
  foundIdx: number | null;
  isReturn: boolean;
}

export default function BinarySearchStage({
  nums,
  target,
  left,
  right,
  mid,
  comparison,
  foundIdx,
  isReturn,
}: BinarySearchStageProps) {
  const n = nums.length;
  const tileW = n <= 6 ? 82 : n <= 8 ? 66 : 56;
  const gap = n <= 6 ? 12 : 8;
  const totalW = n * tileW + Math.max(0, n - 1) * gap;

  const hasRange = left <= right && left >= 0 && right < n;
  const rangeLeft = hasRange ? left * (tileW + gap) - 6 : 0;
  const rangeWidth = hasRange
    ? (right - left + 1) * tileW + Math.max(0, right - left) * gap + 12
    : 0;
  const bracketRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!bracketRef.current || !hasRange) return;
    gsap.to(bracketRef.current, {
      x: rangeLeft,
      width: rangeWidth,
      duration: 0.36,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }, [rangeLeft, rangeWidth, hasRange]);

  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      {/* Live Comparison Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--sky-ink)' }}>
            <span
              className="h-2.5 w-2.5 rounded-sm border"
              style={{ background: 'var(--sky-surface)', borderColor: 'var(--sky-border)' }}
            />
            候选区间 <KatexMath tex="[L, R]" />
          </span>
          <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pink-ink)' }}>
            <span
              className="h-2.5 w-2.5 rounded-sm border border-dashed"
              style={{ background: 'var(--pink-surface)', borderColor: 'var(--pink-border)' }}
            />
            已折半淘汰
          </span>
        </div>

        <div className="font-mono text-[13px] tabular-nums">
          {mid !== null && comparison !== null ? (
            <span
              className="rounded-full border px-3 py-0.5 font-medium"
              style={{
                borderColor:
                  comparison === 'eq' ? 'var(--emerald-border)' : 'var(--sky-border)',
                background:
                  comparison === 'eq' ? 'var(--emerald-surface)' : 'var(--sky-surface)',
                color: comparison === 'eq' ? 'var(--emerald-ink)' : 'var(--sky-ink)',
              }}
            >
              nums[{mid}] = {nums[mid]}{' '}
              {comparison === 'eq' ? '==' : comparison === 'lt' ? '<' : '>'} {target}
            </span>
          ) : (
            <span style={{ color: 'var(--muted)' }}>
              {hasRange ? `候选 ${right - left + 1} / ${n} 格` : '候选区间为空'}
            </span>
          )}
        </div>
      </div>

      {/* Sorted Array Strip with Shrinking Search Space Frame */}
      <div className="flex-1 flex items-center overflow-x-auto py-4">
        <div className="mx-auto relative" style={{ width: `${totalW}px` }}>
          <div className="relative pt-2.5 pb-2.5">
            {hasRange && (
              <div
                ref={bracketRef}
                className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-2xl border-2 transition-colors duration-200"
                style={{
                  transform: `translateX(${rangeLeft}px)`,
                  width: `${rangeWidth}px`,
                  borderColor:
                    foundIdx !== null ? 'var(--emerald-border)' : 'var(--sky-border)',
                  background:
                    foundIdx !== null
                      ? 'color-mix(in srgb, var(--emerald-surface) 40%, transparent)'
                      : 'color-mix(in srgb, var(--sky-surface) 40%, transparent)',
                }}
                data-search-space="true"
              />
            )}

            <div className="relative z-10 flex items-start" style={{ gap: `${gap}px` }}>
              {nums.map((val, idx) => {
                const inRange = hasRange && idx >= left && idx <= right;
                const isDiscarded = !inRange;
                const isMid = mid === idx;
                const isFound = foundIdx === idx;

                let borderColor = 'var(--hairline)';
                let bg = 'var(--surface)';
                let borderStyle: React.CSSProperties['borderStyle'] = 'solid';
                let subColor = 'var(--ghost)';

                if (isFound) {
                  borderColor = 'var(--emerald-border)';
                  bg = 'var(--emerald-surface)';
                  subColor = 'var(--emerald-ink)';
                } else if (isMid) {
                  borderColor = 'var(--sky-border)';
                  bg = 'var(--sky-surface)';
                  subColor = 'var(--sky-ink)';
                } else if (inRange) {
                  borderColor = 'var(--hairline-strong)';
                  bg = 'var(--surface)';
                  subColor = 'var(--muted)';
                } else {
                  borderColor = 'var(--pink-border)';
                  bg = 'var(--pink-surface)';
                  borderStyle = 'dashed';
                  subColor = 'var(--pink-ink)';
                }

                return (
                  <div
                    key={idx}
                    className="flex flex-col items-center"
                    style={{ width: `${tileW}px` }}
                  >
                    <motion.div
                      data-bs-zone={isFound ? 'found' : isMid ? 'mid' : inRange ? 'active' : 'discarded'}
                      animate={{
                        y: isFound ? -7 : isMid ? -5 : 0,
                        scale: isFound || isMid ? 1.06 : 1,
                        opacity: isDiscarded ? 0.45 : 1,
                      }}
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                      className="flex h-[84px] w-full flex-col items-center justify-center rounded-xl border-2 transition-colors"
                      style={{ borderColor, borderStyle, background: bg }}
                    >
                      <span
                        className="font-mono text-[20px] font-bold tabular-nums leading-none"
                        style={{ color: 'var(--ink)' }}
                      >
                        {val}
                      </span>
                      <span
                        className="mt-2 font-mono text-[12px] tabular-nums leading-none"
                        style={{ color: subColor }}
                      >
                        [{idx}]
                      </span>
                    </motion.div>

                    {/* Pointer Pills (L / M / R) */}
                    <div className="mt-2.5 h-6 flex items-center justify-center gap-1">
                      {isMid && (
                        <motion.span
                          layoutId="bs-mid-cursor"
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className="rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold leading-none"
                          style={{
                            background: isFound ? 'var(--emerald-border)' : 'var(--sky-border)',
                            color: '#ffffff',
                          }}
                        >
                          M={idx}
                        </motion.span>
                      )}
                      {!isMid && hasRange && idx === left && (
                        <motion.span
                          layoutId="bs-left-cursor"
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className="rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold leading-none"
                          style={{
                            borderColor: 'var(--sky-border)',
                            background: 'var(--surface)',
                            color: 'var(--sky-ink)',
                          }}
                        >
                          L
                        </motion.span>
                      )}
                      {!isMid && hasRange && idx === right && right !== left && (
                        <motion.span
                          layoutId="bs-right-cursor"
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className="rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold leading-none"
                          style={{
                            borderColor: 'var(--sky-border)',
                            background: 'var(--surface)',
                            color: 'var(--sky-ink)',
                          }}
                        >
                          R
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

      {/* Status Footer */}
      {isReturn && foundIdx === null && (
        <div
          className="rounded-lg border border-dashed px-3.5 py-2 font-mono text-[13px]"
          style={{
            borderColor: 'var(--pink-border)',
            background: 'var(--pink-surface)',
            color: 'var(--pink-ink)',
          }}
        >
          left = {left} &gt; right = {right}，搜索空间归零，目标 {target} 不存在（return -1）
        </div>
      )}
    </div>
  );
}
