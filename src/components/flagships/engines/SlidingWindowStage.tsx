import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import gsap from 'gsap';

export interface SlidingWindowStageProps {
  id: string;
  items: string[];
  left: number;
  right: number;
  /** Optional index of colliding previous char (renders pink SVG arc collisionFrom -> right) */
  collisionFrom?: number | null;
  /** Highlight mode for elements outside [left, right]: 'shrink-left' (#3) or 'outer-removed' (#1658) */
  outsideMode: 'shrink-left' | 'outer-removed';
  /** Active window tone ('sky' normal, 'pink' over-target shrinking, 'emerald' hit/return) */
  windowTone: 'sky' | 'pink' | 'emerald';
  /** Optional subtitle inside each active/outside tile */
  getTileSubLabel?: (index: number, zone: 'window' | 'removed' | 'future') => string;
  /** Show L/R cursor pills */
  showPointers?: boolean;
  isReturn?: boolean;
}

export default function SlidingWindowStage({
  id,
  items,
  left,
  right,
  collisionFrom = null,
  outsideMode,
  windowTone,
  getTileSubLabel,
  showPointers = true,
  isReturn = false,
}: SlidingWindowStageProps) {
  const n = items.length;
  const tileW = n <= 5 ? 88 : n <= 7 ? 74 : n <= 8 ? 64 : 56;
  const gap = n <= 6 ? 14 : 8;
  const totalW = n * tileW + Math.max(0, n - 1) * gap;
  const centerX = (idx: number) => idx * (tileW + gap) + tileW / 2;

  const hasWindow = right >= 0 && left <= right && left < n;
  const frameRef = React.useRef<HTMLDivElement | null>(null);
  const arcRef = React.useRef<SVGPathElement | null>(null);

  const frameLeft = hasWindow ? left * (tileW + gap) - 6 : 0;
  const frameWidth = hasWindow ? (right - left + 1) * tileW + Math.max(0, right - left) * gap + 12 : 0;

  React.useEffect(() => {
    if (!frameRef.current || !hasWindow) return;
    gsap.to(frameRef.current, {
      x: frameLeft,
      width: frameWidth,
      duration: 0.34,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }, [frameLeft, frameWidth, hasWindow]);

  const showArc =
    collisionFrom !== null &&
    collisionFrom >= 0 &&
    right >= 0 &&
    right < n &&
    collisionFrom < right;
  const arcX1 = showArc ? centerX(collisionFrom) : 0;
  const arcX2 = showArc ? centerX(right) : 0;
  const arcSpan = Math.abs(arcX2 - arcX1);
  const arcPeakY = Math.max(12, 54 - Math.min(38, arcSpan * 0.14));
  const arcD = showArc
    ? `M ${arcX1} 68 Q ${(arcX1 + arcX2) / 2} ${arcPeakY} ${arcX2} 68`
    : '';

  React.useEffect(() => {
    if (!arcRef.current || !showArc) return;
    const len = arcRef.current.getTotalLength();
    gsap.fromTo(
      arcRef.current,
      { strokeDasharray: len, strokeDashoffset: len },
      { strokeDashoffset: 0, duration: 0.38, ease: 'power2.out', overwrite: 'auto' }
    );
  }, [showArc, collisionFrom, right]);

  const frameBorder =
    windowTone === 'emerald'
      ? 'var(--emerald-border)'
      : windowTone === 'pink'
        ? 'var(--pink-border)'
        : 'var(--sky-border)';
  const frameBg =
    windowTone === 'emerald'
      ? 'var(--emerald-surface)'
      : windowTone === 'pink'
        ? 'var(--pink-surface)'
        : 'var(--sky-surface)';

  return (
    <div className="flex-1 flex items-center overflow-x-auto py-3">
      <div className="mx-auto relative" style={{ width: `${totalW}px` }}>
        {/* Optional Collision Arc SVG */}
        <svg
          width={totalW}
          height={showArc ? 72 : 24}
          viewBox={`0 0 ${totalW} ${showArc ? 72 : 24}`}
          className="block overflow-visible transition-[height] duration-200"
          aria-hidden="true"
        >
          <defs>
            <marker
              id={`sw-arrow-${id}`}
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
          <AnimatePresence mode="wait">
            {showArc && (
              <motion.g
                key={`arc-${collisionFrom}-${right}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <path
                  ref={arcRef}
                  d={arcD}
                  fill="none"
                  stroke="var(--pink-border)"
                  strokeWidth="2.4"
                  strokeDasharray="5 3"
                  markerEnd={`url(#sw-arrow-${id})`}
                  data-collision-arc="true"
                />
                <text
                  x={(arcX1 + arcX2) / 2}
                  y={Math.max(14, arcPeakY - 6)}
                  textAnchor="middle"
                  fontSize="12.5"
                  fontFamily="JetBrains Mono, monospace"
                  fill="var(--pink-ink)"
                  fontWeight="600"
                >
                  重复 {collisionFrom} → {right}
                </text>
              </motion.g>
            )}
          </AnimatePresence>
        </svg>

        {/* Tiles + GSAP Sliding Window Frame */}
        <div className="relative pt-2 pb-2">
          {hasWindow && (
            <div
              ref={frameRef}
              className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-2xl border-2 transition-colors duration-200"
              style={{
                transform: `translateX(${frameLeft}px)`,
                width: `${frameWidth}px`,
                borderColor: frameBorder,
                background: `color-mix(in srgb, ${frameBg} 45%, transparent)`,
              }}
              data-window-frame="true"
            />
          )}

          <div className="relative z-10 flex items-start" style={{ gap: `${gap}px` }}>
            {items.map((label, idx) => {
              const inWindow = hasWindow && idx >= left && idx <= right;
              const isLeftOutside = right >= 0 && idx < left;
              const isRightOutside = right >= 0 && idx > right;
              const isRemoved =
                outsideMode === 'outer-removed'
                  ? right >= 0 && (isLeftOutside || isRightOutside)
                  : isLeftOutside;
              const isFuture = outsideMode === 'shrink-left' && (right < 0 || isRightOutside);
              const zone: 'window' | 'removed' | 'future' = inWindow
                ? 'window'
                : isRemoved
                  ? 'removed'
                  : 'future';

              const isCollision = collisionFrom === idx && showArc;
              let borderColor = 'var(--hairline)';
              let bg = 'var(--surface)';
              let borderStyle: React.CSSProperties['borderStyle'] = 'solid';
              let subColor = 'var(--ghost)';

              if (isCollision) {
                borderColor = 'var(--pink-border)';
                bg = 'var(--pink-surface)';
                borderStyle = 'dashed';
                subColor = 'var(--pink-ink)';
              } else if (inWindow) {
                borderColor = frameBorder;
                bg = frameBg;
                subColor =
                  windowTone === 'emerald'
                    ? 'var(--emerald-ink)'
                    : windowTone === 'pink'
                      ? 'var(--pink-ink)'
                      : 'var(--sky-ink)';
              } else if (isRemoved) {
                borderColor = 'var(--pink-border)';
                bg = 'var(--pink-surface)';
                borderStyle = 'dashed';
                subColor = 'var(--pink-ink)';
              }

              const subText = getTileSubLabel ? getTileSubLabel(idx, zone) : String(idx);

              return (
                <div
                  key={idx}
                  className="flex flex-col items-center"
                  style={{ width: `${tileW}px` }}
                >
                  <motion.div
                    data-sw-zone={zone}
                    animate={{
                      y: inWindow ? -3 : 0,
                      opacity: isFuture ? 0.42 : isRemoved ? 0.78 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="flex h-[82px] w-full flex-col items-center justify-center rounded-xl border-2 transition-colors"
                    style={{ borderColor, borderStyle, background: bg }}
                  >
                    <span
                      className="font-mono text-[22px] font-bold leading-none tabular-nums"
                      style={{ color: 'var(--ink)' }}
                    >
                      {label}
                    </span>
                    <span
                      className="mt-2 font-mono text-[12px] font-medium tabular-nums leading-none"
                      style={{ color: subColor }}
                    >
                      {subText}
                    </span>
                  </motion.div>

                  {showPointers && (
                    <div className="mt-2.5 h-6 flex items-center justify-center gap-1">
                      {hasWindow && idx === left && idx === right ? (
                        <motion.span
                          layoutId={`sw-lr-${id}`}
                          className="rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold leading-none"
                          style={{
                            background: isReturn ? 'var(--emerald-border)' : 'var(--sky-border)',
                            color: '#ffffff',
                          }}
                        >
                          L=R={idx}
                        </motion.span>
                      ) : (
                        <>
                          {hasWindow && idx === left && (
                            <motion.span
                              layoutId={`sw-l-${id}`}
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                              className="rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold leading-none"
                              style={{
                                borderColor: isReturn ? 'var(--emerald-border)' : 'var(--pink-border)',
                                background: isReturn ? 'var(--emerald-surface)' : 'var(--pink-surface)',
                                color: isReturn ? 'var(--emerald-ink)' : 'var(--pink-ink)',
                              }}
                            >
                              L={idx}
                            </motion.span>
                          )}
                          {hasWindow && idx === right && (
                            <motion.span
                              layoutId={`sw-r-${id}`}
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                              className="rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold leading-none"
                              style={{
                                background: isReturn ? 'var(--emerald-border)' : 'var(--sky-border)',
                                color: '#ffffff',
                              }}
                            >
                              R={idx}
                            </motion.span>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
