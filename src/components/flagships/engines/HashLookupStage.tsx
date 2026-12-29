import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import gsap from 'gsap';
import { Math as KatexMath } from '../../ui/Math';

export interface HashLookupStageProps {
  nums: number[];
  target: number;
  activeIdx: number;
  need: number | null;
  seen: { val: number; idx: number }[];
  matchedPair: [number, number] | null;
  lookupVal: number | null;
  insertedVal: number | null;
  isReturn: boolean;
}

export default function HashLookupStage({
  nums,
  target,
  activeIdx,
  need,
  seen,
  matchedPair,
  lookupVal,
  insertedVal,
  isReturn,
}: HashLookupStageProps) {
  const n = nums.length;
  const tileW = n <= 5 ? 88 : n <= 7 ? 74 : 62;
  const gap = n <= 6 ? 14 : 8;
  const totalW = n * tileW + Math.max(0, n - 1) * gap;
  const centerX = (idx: number) => idx * (tileW + gap) + tileW / 2;

  const arcRef = React.useRef<SVGPathElement | null>(null);
  const showArc = matchedPair !== null;
  const arcX1 = showArc ? centerX(matchedPair[0]) : 0;
  const arcX2 = showArc ? centerX(matchedPair[1]) : 0;
  const arcSpan = Math.abs(arcX2 - arcX1);
  const arcPeakY = Math.max(12, 56 - Math.min(38, arcSpan * 0.14));
  const arcD = showArc
    ? `M ${arcX1} 70 Q ${(arcX1 + arcX2) / 2} ${arcPeakY} ${arcX2} 70`
    : '';

  React.useEffect(() => {
    if (!arcRef.current || !showArc) return;
    const len = arcRef.current.getTotalLength();
    gsap.fromTo(
      arcRef.current,
      { strokeDasharray: len, strokeDashoffset: len },
      { strokeDashoffset: 0, duration: 0.4, ease: 'power2.out', overwrite: 'auto' }
    );
  }, [showArc, matchedPair]);

  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      {/* Array Strip + Hit Arc */}
      <div className="flex-1 flex items-center overflow-x-auto py-2">
        <div className="mx-auto" style={{ width: `${totalW}px` }}>
          <svg
            width={totalW}
            height={76}
            viewBox={`0 0 ${totalW} 76`}
            className="block overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="emerald-arrow-1"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--emerald-border)" />
              </marker>
            </defs>
            <AnimatePresence mode="wait">
              {showArc && matchedPair && (
                <motion.g
                  key={`hit-${matchedPair[0]}-${matchedPair[1]}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <path
                    ref={arcRef}
                    d={arcD}
                    fill="none"
                    stroke="var(--emerald-border)"
                    strokeWidth="2.5"
                    markerEnd="url(#emerald-arrow-1)"
                    data-hit-arc="true"
                  />
                  <text
                    x={(arcX1 + arcX2) / 2}
                    y={Math.max(14, arcPeakY - 6)}
                    textAnchor="middle"
                    fontSize="13"
                    fontFamily="JetBrains Mono, monospace"
                    fill="var(--emerald-ink)"
                    fontWeight="600"
                  >
                    {nums[matchedPair[0]]} + {nums[matchedPair[1]]} = {target}
                  </text>
                </motion.g>
              )}
            </AnimatePresence>
          </svg>

          <div className="flex items-start" style={{ gap: `${gap}px` }}>
            {nums.map((val, idx) => {
              const isMatched =
                matchedPair !== null && (idx === matchedPair[0] || idx === matchedPair[1]);
              const isCurrent = idx === activeIdx && !isReturn;
              const isVisited = activeIdx >= 0 && idx < activeIdx;

              let borderColor = 'var(--hairline)';
              let bg = 'var(--surface)';
              let subColor = 'var(--ghost)';

              if (isMatched) {
                borderColor = 'var(--emerald-border)';
                bg = 'var(--emerald-surface)';
                subColor = 'var(--emerald-ink)';
              } else if (isCurrent) {
                borderColor = 'var(--sky-border)';
                bg = 'var(--sky-surface)';
                subColor = 'var(--sky-ink)';
              } else if (isVisited) {
                borderColor = 'var(--hairline-strong)';
                bg = 'var(--canvas-soft)';
                subColor = 'var(--muted)';
              }

              return (
                <div
                  key={idx}
                  className="flex flex-col items-center"
                  style={{ width: `${tileW}px` }}
                >
                  <motion.div
                    animate={{
                      y: isMatched ? -6 : isCurrent ? -4 : 0,
                      scale: isMatched || isCurrent ? 1.04 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                    className="flex h-[84px] w-full flex-col items-center justify-center rounded-2xl border-2 transition-colors"
                    style={{ borderColor, background: bg }}
                  >
                    <span
                      className="font-mono text-[22px] font-bold tabular-nums leading-none"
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

                  <div className="mt-2.5 h-6 flex items-center justify-center">
                    {isCurrent && (
                      <motion.span
                        layoutId="hash-cursor-i"
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className="rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-semibold leading-none"
                        style={{
                          background: isMatched ? 'var(--emerald-border)' : 'var(--sky-border)',
                          color: '#ffffff',
                        }}
                      >
                        i={idx}
                      </motion.span>
                    )}
                    {!isCurrent && isMatched && matchedPair && idx === matchedPair[0] && (
                      <span
                        className="rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-semibold leading-none"
                        style={{ background: 'var(--emerald-border)', color: '#ffffff' }}
                      >
                        j={idx}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Hash Table (`seen`: value -> index) */}
      <div
        className="rounded-xl border p-4 space-y-2.5"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        data-hash-table="true"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className="font-mono font-medium" style={{ color: 'var(--ink)' }}>
            哈希表 seen（值 → 下标）
          </span>
          {need !== null && !isReturn && (
            <span className="font-medium" style={{ color: matchedPair ? 'var(--emerald-ink)' : 'var(--sky-ink)' }}>
              查询补数 <KatexMath tex={`${target} - (${nums[activeIdx]}) = ${need}`} />
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 min-h-[34px] font-mono text-[13px] tabular-nums">
          {seen.length === 0 ? (
            <span style={{ color: 'var(--ghost)' }}>空表（尚未存入元素）</span>
          ) : (
            seen.map((entry) => {
              const isHit = matchedPair !== null && entry.idx === matchedPair[0];
              const isInserted = insertedVal === entry.val;
              const isQueried = lookupVal === entry.val;
              return (
                <motion.span
                  key={`${entry.val}-${entry.idx}`}
                  initial={{ scale: 0.88, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1"
                  style={{
                    borderColor: isHit
                      ? 'var(--emerald-border)'
                      : isInserted || isQueried
                        ? 'var(--sky-border)'
                        : 'var(--hairline-strong)',
                    background: isHit
                      ? 'var(--emerald-surface)'
                      : isInserted
                        ? 'var(--sky-surface)'
                        : 'var(--surface)',
                    color: isHit
                      ? 'var(--emerald-ink)'
                      : isInserted
                        ? 'var(--sky-ink)'
                        : 'var(--ink)',
                    fontWeight: isHit || isInserted ? 600 : 400,
                  }}
                >
                  <span>{entry.val}</span>
                  <span style={{ color: 'var(--ghost)' }}>→</span>
                  <span>{entry.idx}</span>
                </motion.span>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
